let audio;
const keys = [...document.querySelectorAll("button")];
async function play(key) {
  try {
    audio ??= new AudioContext();
    await audio.resume();
    const voice = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime;
    voice.type = document.querySelector("input:checked").value;
    voice.frequency.value = 440 * 2 ** ((Number(key.dataset.step) - 9) / 12);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.08, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    voice.connect(gain).connect(audio.destination);
    voice.start(t);
    voice.stop(t + 0.81);
    document.querySelector("output").textContent =
      key.getAttribute("aria-label") +
      " · " +
      Math.round(voice.frequency.value) +
      " Hz";
    key.animate([{ background: "#ff632c" }, { background: "#f8f6ed" }], 300);
  } catch {
    document.querySelector("output").textContent = "Audio unavailable";
  }
}
keys.forEach((key) => (key.onclick = () => play(key)));
document.addEventListener("keydown", (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = keys["asdfghjk".indexOf(event.key.toLowerCase())];
  if (key) play(key);
});
