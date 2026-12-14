# Tones

[Play the synth](https://ruxt.tech/examples/tones/) · [Walkthrough](https://ruxt.tech/docs/examples/)

A JSX page exports its keyboard as HTML. A browser module listens for input and generates notes using the Web Audio API. No audio samples or third-party scripts are required.

From the repository root, with stable Rust and a C compiler installed, run

```sh
cargo run --locked -- build examples/tones
cargo run --locked -- preview examples/tones
```

Open http://127.0.0.1:4173/. Tap the keys or press A S D F G H J K. The display should read C4 at 262 Hz for A and C5 at 523 Hz for K. Choose a waveform to change the next note. Adjust the envelope in public/client.js. Restart preview after rebuilding. Deploy only dist at the origin root.
