export const client = true;
export const title = "Field notes";
export default function Notes() {
  return <main>
    <p>RUXT / FIELD NOTES</p>
    <h1>Notebook</h1>
    <label htmlFor="draft">What did you notice today?</label>
    <textarea id="draft" rows="10" maxlength="12000" placeholder="Write here…" />
    <output aria-live="polite">Stored on this device</output>
  </main>;
}
