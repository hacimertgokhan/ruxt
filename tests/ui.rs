use axum::{
    Router,
    body::{Body, to_bytes},
    extract::{Path, Request},
    http::{StatusCode, header},
    response::Html,
    routing::get,
};
use ruxt::ui::{a, h1, li, main, p, page, page_with_lang, ul};
use tower::ServiceExt;

#[test]
fn text_and_attributes_cannot_break_out_of_their_contexts() {
    let input = "<script>alert(\"x\")</script>&'";
    let escaped = "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;&amp;&#39;";
    let html = page_with_lang(
        "en\" onload=\"alert(1)",
        input,
        main().child(p().attr("title", input).text(input)),
    )
    .0;
    assert!(html.contains("lang=\"en&quot; onload=&quot;alert(1)\""));
    assert!(html.contains(&format!("<title>{escaped}</title>")));
    assert!(html.contains(&format!("<p title=\"{escaped}\">{escaped}</p>")));
    assert!(!html.contains("<script>"));
}

#[test]
fn mixed_content_and_repeated_attributes_are_deterministic() {
    let body = main()
        .id("posts")
        .class("first")
        .class("latest")
        .child(
            p().text("Read ")
                .child(a().href("/").text("more"))
                .text("."),
        )
        .child(ul().children(["A", "B"].map(|s| li().text(s))));
    assert_eq!(
        body.to_string(),
        r#"<main class="latest" id="posts"><p>Read <a href="/">more</a>.</p><ul><li>A</li><li>B</li></ul></main>"#
    );
}

#[test]
fn untrusted_names_do_not_enable_active_attributes() {
    let mut tag = a().attr("ARIA-Label", "link").attr("data-post-id", "1");
    for name in [
        "onclick",
        "OnLoad",
        "ONFOCUS",
        "style",
        "ping",
        "srcdoc",
        "src",
        "data-id onmouseover",
        "aria-label\" onclick",
        "xmlns:xlink",
        "href\t",
    ] {
        tag = tag.attr(name, "alert(1)");
    }
    assert_eq!(
        tag.to_string(),
        r#"<a aria-label="link" data-post-id="1"></a>"#
    );
}

#[test]
fn unsafe_links_are_omitted_on_every_api_path() {
    for url in [
        "javascript:alert(1)",
        "javascript&colon;alert(1)",
        "JaVaScRiPt:alert(1)",
        "java\nscript:alert(1)",
        "data:text/html,x",
        "//example.net",
        "/\\example.net",
        "file:///tmp/test",
        " https://example.com",
        "https://user:pass@example.org",
        "vbscript:foo",
    ] {
        assert_eq!(a().href(url).to_string(), "<a></a>", "{url}");
        assert_eq!(a().href("/ok").attr("HREF", url).to_string(), "<a></a>");
    }
    for url in [
        "/",
        "/posts/z",
        "#section",
        "?q=abc",
        "https://example.org/news",
        "http://127.0.0.1:3000/",
    ] {
        assert_eq!(a().href(url).to_string(), format!("<a href=\"{url}\"></a>"));
    }
    assert_eq!(
        a().href("/?q=<x>&value=1").to_string(),
        r#"<a href="/?q=&lt;x&gt;&amp;value=1"></a>"#
    );
}

#[tokio::test]
async fn axum_handler_renders_a_dynamic_document_without_templates() {
    async fn post(Path(slug): Path<String>) -> Html<String> {
        page(&slug, main().child(h1().text(&slug)))
    }
    let response = Router::new()
        .route("/posts/{slug}", get(post))
        .oneshot(
            Request::get("/posts/%3Cscript%3E")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        response.headers()[header::CONTENT_TYPE],
        "text/html; charset=utf-8"
    );
    let body =
        String::from_utf8(to_bytes(response.into_body(), 4096).await.unwrap().to_vec()).unwrap();
    assert!(body.starts_with("<!doctype html>"));
    assert!(body.contains("<h1>&lt;script&gt;</h1>"));
}
