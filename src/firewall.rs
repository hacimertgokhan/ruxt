//! In-process HTTP boundary. Apply after registering every route and layer.
use anyhow::{Result, ensure};
use axum::{
    Router,
    body::{Body, to_bytes},
    extract::{Request, State},
    http::{StatusCode, header},
    middleware::{Next, from_fn_with_state},
    response::{IntoResponse, Response},
};
use serde::Deserialize;
use std::{path::Path, sync::Arc, time::Duration};
use subtle::ConstantTimeEq;
#[derive(Deserialize, Default, Clone, PartialEq, Eq)]
#[serde(default, deny_unknown_fields)]
struct Policy {
    #[serde(rename = "agentIndex")]
    agent_index: bool,
    #[serde(rename = "checkPaths")]
    check_paths: Vec<String>,
    deny: Vec<String>,
    protected: Vec<String>,
    #[serde(rename = "staticRoutes")]
    pub(crate) static_routes: Vec<String>,
}
#[derive(Clone)]
pub struct Firewall {
    policy: Arc<Policy>,
    token: Option<Arc<String>>,
    active: Arc<tokio::sync::Semaphore>,
}
fn matches(path: &str, patterns: &[String]) -> bool {
    patterns.iter().any(|prefix| {
        prefix == "/"
            || path == prefix
            || path
                .strip_prefix(prefix)
                .is_some_and(|rest| rest.starts_with('/'))
    })
}
fn canonical(path: &str) -> bool {
    if !path.starts_with('/') || path.contains("//") || path.contains('\\') {
        return false;
    }
    path.split('/').all(|part| {
        if part == "." || part == ".." {
            return false;
        }
        let mut bytes = part.bytes();
        while let Some(x) = bytes.next() {
            if x == b'%' {
                let Some(a) = bytes.next().and_then(|c| (c as char).to_digit(16)) else {
                    return false;
                };
                let Some(b) = bytes.next().and_then(|c| (c as char).to_digit(16)) else {
                    return false;
                };
                let val = a * 16 + b;
                if val < 128
                    && (val < 32
                        || val == 127
                        || (val as u8).is_ascii_alphanumeric()
                        || b"\\/.%?#-_~".contains(&(val as u8)))
                {
                    return false;
                }
            }
        }
        percent_encoding::percent_decode_str(part)
            .decode_utf8()
            .is_ok()
    })
}
impl Default for Firewall {
    fn default() -> Self {
        Self {
            policy: Default::default(),
            token: None,
            active: Arc::new(tokio::sync::Semaphore::new(32)),
        }
    }
}
impl Firewall {
    pub fn load(root: &Path) -> Result<Self> {
        let file = root.join("ruxt.config.json");
        if !file.try_exists()? {
            return Ok(Self::default());
        }
        ensure!(
            file.symlink_metadata()?.is_file(),
            "expected a regular config file"
        );
        let policy: Policy = serde_json::from_slice(&std::fs::read(file)?)?;
        for path in policy
            .deny
            .iter()
            .chain(&policy.protected)
            .chain(&policy.static_routes)
            .chain(&policy.check_paths)
        {
            ensure!(
                canonical(path)
                    && path
                        .bytes()
                        .all(|x| x.is_ascii_alphanumeric() || b"/-._~".contains(&x))
                    && !path.contains(['?', '#', '%'])
                    && (path == "/" || !path.ends_with('/')),
                "expected a canonical path: {path}"
            );
        }
        let token = std::env::var("RUXT_ACCESS_TOKEN")
            .ok()
            .filter(|s| s.len() >= 32 && s.bytes().all(|x| x.is_ascii_graphic()))
            .map(Arc::new);
        Ok(Self {
            policy: Arc::new(policy),
            token,
            ..Self::default()
        })
    }
    pub fn wrap(self, router: Router) -> Router {
        router.layer(from_fn_with_state(self, inspect))
    }
    pub(crate) fn hidden(&self, path: &str) -> bool {
        matches(path, &self.policy.deny) || matches(path, &self.policy.protected)
    }
    pub(crate) fn agent_index(&self) -> bool {
        self.policy.agent_index
    }
    /// Compare the configured rules, excluding runtime admission state.
    pub fn same_policy(&self, other: &Self) -> bool {
        self.policy == other.policy && self.token == other.token
    }
    pub fn check_paths(&self) -> &[String] {
        &self.policy.check_paths
    }
    pub(crate) fn static_routes(&self) -> &[String] {
        &self.policy.static_routes
    }
}
async fn inspect(State(fw): State<Firewall>, request: Request, next: Next) -> Response {
    let mut res = admit(&fw, request, next).await.into_response();
    apply_headers(&mut res);
    res
}
async fn admit(fw: &Firewall, request: Request, next: Next) -> Result<Response, StatusCode> {
    let _permit = fw
        .active
        .try_acquire()
        .map_err(|_| StatusCode::SERVICE_UNAVAILABLE)?;
    let path = request.uri().path();
    if request.uri().to_string().len() > 8192 {
        return Err(StatusCode::URI_TOO_LONG);
    }
    if !canonical(path) {
        return Err(StatusCode::BAD_REQUEST);
    }
    if !matches!(
        request.method().as_str(),
        "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS"
    ) {
        return Err(StatusCode::METHOD_NOT_ALLOWED);
    }
    let headers = request.headers();
    if headers.len() > 80
        || headers
            .iter()
            .map(|(k, v)| k.as_str().len() + v.len())
            .sum::<usize>()
            > 16384
    {
        return Err(StatusCode::REQUEST_HEADER_FIELDS_TOO_LARGE);
    }
    for key in [
        header::AUTHORIZATION,
        header::HOST,
        header::CONTENT_TYPE,
        header::ORIGIN,
    ] {
        if headers.get_all(key).iter().count() > 1 {
            return Err(StatusCode::BAD_REQUEST);
        }
    }
    if headers
        .keys()
        .any(|k| k.as_str().starts_with("x-ruxt-") || k.as_str().starts_with("x-middleware-"))
    {
        return Err(StatusCode::BAD_REQUEST);
    }
    if matches(path, &fw.policy.deny) {
        return Err(StatusCode::FORBIDDEN);
    }
    if matches(path, &fw.policy.protected) {
        let Some(token) = fw.token.as_ref() else {
            return Err(StatusCode::FORBIDDEN);
        };
        let presented = headers
            .get(header::AUTHORIZATION)
            .and_then(|v| v.to_str().ok())
            .and_then(|s| s.strip_prefix("Bearer "))
            .unwrap_or("");
        if !bool::from(presented.as_bytes().ct_eq(token.as_bytes())) {
            return Err(StatusCode::UNAUTHORIZED);
        }
    }
    // Only identity-encoded JSON crosses the request boundary.
    if headers.contains_key(header::CONTENT_ENCODING) {
        return Err(StatusCode::UNSUPPORTED_MEDIA_TYPE);
    }
    let (parts, body) = request.into_parts();
    let bytes = tokio::time::timeout(Duration::from_secs(10), to_bytes(body, 1024 * 1024))
        .await
        .map_err(|_| StatusCode::REQUEST_TIMEOUT)?
        .map_err(|_| StatusCode::PAYLOAD_TOO_LARGE)?;
    if !bytes.is_empty() && matches!(parts.method.as_str(), "GET" | "HEAD") {
        return Err(StatusCode::BAD_REQUEST);
    }
    if !bytes.is_empty()
        && !parts
            .headers
            .get(header::CONTENT_TYPE)
            .and_then(|v| v.to_str().ok())
            .is_some_and(|v| {
                v.split(';')
                    .next()
                    .is_some_and(|v| v.trim().eq_ignore_ascii_case("application/json"))
            })
    {
        return Err(StatusCode::UNSUPPORTED_MEDIA_TYPE);
    }
    if !bytes.is_empty() && !crate::payload::valid(&bytes) {
        return Err(StatusCode::BAD_REQUEST);
    }
    let res = next
        .run(Request::from_parts(parts, Body::from(bytes)))
        .await;
    Ok(res)
}
fn apply_headers(res: &mut Response) {
    res.headers_mut()
        .entry(header::X_CONTENT_TYPE_OPTIONS)
        .or_insert("nosniff".parse().unwrap());
    res.headers_mut()
        .entry(header::X_FRAME_OPTIONS)
        .or_insert("DENY".parse().unwrap());
    res.headers_mut()
        .entry(header::REFERRER_POLICY)
        .or_insert("strict-origin-when-cross-origin".parse().unwrap());
    if res
        .headers()
        .get(header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .is_some_and(|s| s.split(';').next() == Some("text/html"))
    {
        res.headers_mut().entry(header::CONTENT_SECURITY_POLICY).or_insert(
            "default-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'".parse().unwrap());
    }
    if res
        .headers()
        .get(header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .split(';')
        .next()
        .unwrap_or("")
        == "application/json"
    {
        res.headers_mut()
            .entry(header::CONTENT_SECURITY_POLICY)
            .or_insert(
                "default-src 'none'; frame-ancestors 'none'"
                    .parse()
                    .unwrap(),
            );
    }
    res.headers_mut()
        .entry(header::CACHE_CONTROL)
        .or_insert("no-store".parse().unwrap());
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::routing::get;
    use tower::ServiceExt;

    #[tokio::test]
    async fn policy_precedes_handlers_for_subtrees() {
        let mut firewall = Firewall::default();
        let policy = Arc::make_mut(&mut firewall.policy);
        policy.deny.push("/closed".into());
        policy.protected.push("/account".into());
        let routes = Router::new().route("/{*path}", get(|| async { "ok" }));
        let closed = firewall.clone().wrap(routes.clone());
        let req = || {
            Request::builder()
                .uri("/account")
                .body(Body::empty())
                .unwrap()
        };
        assert_eq!(closed.oneshot(req()).await.unwrap().status(), 403);
        let token = "x".repeat(40);
        firewall.token = Some(Arc::new(token.clone()));
        let app = firewall.wrap(routes);
        for (path, sent, code) in [
            ("/closed", false, 403),
            ("/closed/child", true, 403),
            ("/account", false, 401),
            ("/account/items", true, 200),
            ("/accounting", false, 200),
        ] {
            let mut builder = Request::builder().uri(path);
            if sent {
                builder = builder.header(header::AUTHORIZATION, format!("Bearer {token}"));
            }
            let r = app
                .clone()
                .oneshot(builder.body(Body::empty()).unwrap())
                .await
                .unwrap();
            assert_eq!(r.status(), code);
        }
    }
    #[tokio::test]
    async fn bounded_json_requests() {
        use axum::routing::post;
        let app = Firewall::default().wrap(Router::new().route("/", post(|| async { "ok" })));
        for (mime, n, code) in [
            ("text/plain", 2, 415),
            ("application/json", 1_048_577, 413),
            ("application/json", 2, 200),
        ] {
            let req = Request::post("/")
                .header(header::CONTENT_TYPE, mime)
                .body(Body::from(if n == 2 { b"{}".to_vec() } else { vec![0; n] }))
                .unwrap();
            assert_eq!(app.clone().oneshot(req).await.unwrap().status(), code);
        }
    }
}
