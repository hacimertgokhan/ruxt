# Field Atlas

[Open the journal](https://ruxt.tech/examples/atlas/) · [Walkthrough](https://ruxt.tech/docs/examples/)

A TSX field journal with one layout, shared notes, three illustrated entries and no browser JavaScript. The SVG illustrations ship with the project.

From the repository root, with stable Rust and a C compiler installed, run

```sh
cargo run --locked -- build examples/atlas
cargo run --locked -- preview examples/atlas
```

Open http://127.0.0.1:4173/. Follow the three entries and check that the last page links back to the first. Edit app/notes.ts to change the text. Add a matching concrete page, public SVG and staticRoutes entry for each new slug. Restart preview after rebuilding. Deploy only dist at the origin root.
