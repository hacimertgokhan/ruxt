const field = document.querySelector("#draft");
const status = document.querySelector("output");
const key = "ruxt.notes.v1";
try {
  field.value = localStorage.getItem(key) ?? "";
} catch {
  status.textContent = "Local storage unavailable";
}
field.addEventListener("input", () => {
  try {
    localStorage.setItem(key, field.value);
    status.textContent = "Saved on this device";
  } catch {
    status.textContent = "Save failed. Copy your text before closing.";
  }
});
