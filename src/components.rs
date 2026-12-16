//! Optional unstyled HTML components. Enable the Cargo feature `components`.
use crate::ui::{self, Element};

/// Accessible navigation with an explicit current page.
pub fn navigation(label: &str, links: &[(&str, &str)], current: &str) -> Element {
    ui::nav()
        .attr("aria-label", label)
        .class("ruxt-nav")
        .child(ui::ul().children(links.iter().map(|&(href, text)| {
            let link = ui::a().href(href).text(text);
            ui::li().child(if href == current {
                link.attr("aria-current", "page")
            } else {
                link
            })
        })))
}
/// A native disclosure, usable without JavaScript.
pub fn disclosure(label: &str, content: Element) -> Element {
    ui::details()
        .class("ruxt-disclosure")
        .child(ui::summary().text(label))
        .child(content)
}
/// Polite, non-interrupting status announcement.
pub fn status(message: &str) -> Element {
    ui::p()
        .class("ruxt-status")
        .attr("role", "status")
        .text(message)
}
/// A data table with column headers and compile-time row widths.
pub fn table<const N: usize>(label: &str, headers: [&str; N], rows: &[[&str; N]]) -> Element {
    ui::table()
        .class("ruxt-table")
        .attr("aria-label", label)
        .child(ui::thead().child(ui::tr().children(headers.map(|h| ui::th().text(h)))))
        .child(
            ui::tbody().children(
                rows.iter()
                    .map(|r| ui::tr().children(r.map(|v| ui::td().text(v)))),
            ),
        )
}
