export const title = "Tones | Pocket synthesizer";
export const client = true;
export default function Page() {
  return (
    <main>
      <header>
        <strong>◖◗ Tones</strong>
        <a href="https://ruxt.tech/docs/examples/">Ruxt examples</a>
      </header>
      <section>
        <div>
          <h1>Pocket synth</h1>
          <p>Tap a key or play with your keyboard.</p>
        </div>
        <output aria-live="polite">Ready</output>
      </section>
      <fieldset>
        <legend>Waveform</legend>
        {["sine", "triangle", "square"].map((wave, i) => (
          <label>
            <input type="radio" name="wave" value={wave} checked={i === 0} />
            {wave}
          </label>
        ))}
      </fieldset>
      <div class="keys">
        {["C", "D", "E", "F", "G", "A", "B", "C"].map((note, i) => (
          <button
            data-step={[0, 2, 4, 5, 7, 9, 11, 12][i]}
            aria-label={note + (i === 7 ? 5 : 4)}
          >
            {note}
            <kbd>{"ASDFGHJK"[i]}</kbd>
          </button>
        ))}
      </div>
      <noscript>Enable JavaScript to play audio.</noscript>
    </main>
  );
}
