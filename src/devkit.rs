//! In-process HTTP probes and blue-green routing for Axum applications.
use anyhow::{Result, ensure};
use axum::{
    Router,
    body::{Body, to_bytes},
    http::{Request, StatusCode},
    response::Response,
};
use std::{
    sync::{Arc, RwLock},
    time::Duration,
};
use tower::{ServiceExt, service_fn};

/// Send an unauthenticated GET through the complete router without opening a port.
pub async fn get(app: &Router, path: &str) -> Result<Response> {
    let req = Request::get(path)
        .header("host", "localhost")
        .body(Body::empty())?;
    Ok(app.clone().oneshot(req).await?)
}

/// Verify finite public endpoints, including body completion. Never probe streams.
pub async fn check(app: &Router, paths: &[&str]) -> Result<()> {
    ensure!(!paths.is_empty(), "at least one readiness path is required");
    for &path in paths {
        tokio::time::timeout(Duration::from_secs(5), async {
            let res = get(app, path).await?;
            ensure!(
                res.status() == StatusCode::OK,
                "{path} returned {}",
                res.status()
            );
            let body = to_bytes(res.into_body(), 8 * 1024 * 1024).await?;
            ensure!(!body.is_empty(), "empty response for {path}");
            Ok::<_, anyhow::Error>(())
        })
        .await??;
    }
    Ok(())
}

/// One stable listener. Each request clones the current router before awaiting I/O.
#[derive(Clone)]
pub struct BlueGreen(Arc<RwLock<Router>>);
impl BlueGreen {
    pub fn new(active: Router) -> Self {
        Self(Arc::new(RwLock::new(active)))
    }
    pub fn router(&self) -> Router {
        let state = self.clone();
        Router::new().fallback_service(service_fn(move |req| {
            let app = state.0.read().expect("router lock").clone();
            app.oneshot(req)
        }))
    }
    /// Probe the candidate before swapping. The returned router can be promoted again.
    pub async fn promote(&self, candidate: Router, paths: &[&str]) -> Result<Router> {
        check(&candidate, paths).await?;
        Ok(self.replace(candidate))
    }
    /// Swap an already checked router. Use promote for automatic health checks.
    pub fn replace(&self, candidate: Router) -> Router {
        std::mem::replace(&mut *self.0.write().expect("router lock"), candidate)
    }
}
