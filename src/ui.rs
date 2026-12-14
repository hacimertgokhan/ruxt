//! Compose server-rendered HTML from ordinary Rust functions.
//!
//! ```
//! use ruxt::ui::{a, h1, main, page};
//! let home = page("Ruxt", main()
//!     .child(h1().text("Hello, Rust"))
//!     .child(a().href("/posts/first").text("Read the post")));
//! assert!(home.0.contains("<h1>Hello, Rust</h1>"));
//! ```
//!
//! Tag names come from constructors. Text, titles and attribute values are
//! escaped at the HTML boundary. There is deliberately no raw markup slot.
use axum::{http::Uri, response::Html};
use std::{
    collections::BTreeMap,
    fmt::{self, Write},
};

/// An HTML element with ordered content. Compose reusable components by
/// returning this type from a Rust function.
#[must_use]
#[derive(Clone, Debug)]
pub struct Element {
    tag: &'static str,
    attributes: BTreeMap<String, String>,
    content: String,
}

macro_rules! tags {
    ($($name:ident),+ $(,)?) => {$(
        #[doc = concat!("Create an empty `<", stringify!($name), ">` element.")]
        pub fn $name() -> Element {
            Element {
                tag: stringify!($name),
                attributes: BTreeMap::new(),
                content: String::new(),
            }
        }
    )+};
}

tags!(
    main, header, footer, section, nav, article, aside, div, span, h1, h2, h3, h4, h5, h6, p, a, b,
    strong, em, small, pre, code, blockquote, ul, ol, li, details, summary, time, figure,
    figcaption, table, thead, tbody, tr, td, th,
);

fn escape(out: &mut String, value: &str) {
    for c in value.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            _ => out.push(c),
        }
    }
}

fn allowed_link(value: &str) -> bool {
    if value
        .chars()
        .any(|c| c.is_control() || c.is_whitespace() || c == '\\')
    {
        return false;
    }
    if value.starts_with(['/', '#', '?']) {
        return !value.starts_with("//");
    }
    if !(value.starts_with("https://") || value.starts_with("http://")) {
        return false;
    }
    value.parse::<Uri>().is_ok_and(|uri| {
        uri.authority().is_some_and(|authority| {
            !authority.host().is_empty() && !authority.as_str().contains('@')
        })
    })
}

fn passive_attr(name: &str) -> bool {
    matches!(
        name,
        "id" | "class" | "title" | "role" | "lang" | "dir" | "tabindex" | "datetime"
    ) || name
        .strip_prefix("aria-")
        .or_else(|| name.strip_prefix("data-"))
        .is_some_and(|suffix| {
            !suffix.is_empty()
                && suffix
                    .bytes()
                    .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
        })
}

impl Element {
    /// Append plain text. Callers should pass the original, unescaped string.
    pub fn text(mut self, text: impl AsRef<str>) -> Self {
        escape(&mut self.content, text.as_ref());
        self
    }

    /// Append one nested element.
    pub fn child(mut self, child: Element) -> Self {
        write!(self.content, "{child}").expect("writing to String cannot fail");
        self
    }

    /// Append an iterator of elements, for example a list of posts.
    pub fn children(self, children: impl IntoIterator<Item = Element>) -> Self {
        children.into_iter().fold(self, Self::child)
    }

    /// Set a global, accessibility or data attribute. Unsupported attributes,
    /// including scripts and styles, are omitted. Links use the same URL
    /// validation as [Self::href]. Attribute names are ASCII case-insensitive.
    pub fn attr(mut self, name: &str, value: impl AsRef<str>) -> Self {
        let key = name.to_ascii_lowercase();
        let value = value.as_ref();
        if key == "href" && self.tag == "a" {
            if !allowed_link(value) {
                self.attributes.remove("href");
                return self;
            }
        } else if !passive_attr(&key) {
            return self;
        }
        let mut escaped = String::new();
        escape(&mut escaped, value);
        self.attributes.insert(key, escaped);
        self
    }

    /// Set the class attribute.
    pub fn class(self, value: impl AsRef<str>) -> Self {
        self.attr("class", value)
    }

    /// Set the id attribute.
    pub fn id(self, value: impl AsRef<str>) -> Self {
        self.attr("id", value)
    }

    /// Link an anchor to a root-relative path, fragment, query or explicit
    /// HTTP(S) address. Invalid links render as anchors without an href.
    pub fn href(self, url: impl AsRef<str>) -> Self {
        self.attr("href", url)
    }
}

impl fmt::Display for Element {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "<{}", self.tag)?;
        for (name, value) in &self.attributes {
            write!(f, " {name}=\"{value}\"")?;
        }
        write!(f, ">{}</{}>", self.content, self.tag)
    }
}

/// Render an English HTML document ready to return from an Axum handler.
pub fn page(title: impl AsRef<str>, body: Element) -> Html<String> {
    page_with_lang("en", title, body)
}

/// Render a document with a custom language tag, e.g. `"tr"`.
pub fn page_with_lang(lang: &str, title: impl AsRef<str>, body: Element) -> Html<String> {
    let mut out = String::from("<!doctype html><html lang=\"");
    escape(&mut out, lang);
    out.push_str("\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>");
    escape(&mut out, title.as_ref());
    write!(out, "</title></head><body>{body}</body></html>")
        .expect("writing to String cannot fail");
    Html(out)
}
