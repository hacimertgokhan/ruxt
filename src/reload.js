// Compare against the document's own build, even if a save happens during initial load.
(() => {
  const baseline = document.currentScript.dataset.revision;
  async function poll() {
    if (!document.hidden) {
      try {
        const response = await fetch("/__ruxt/revision", {
          cache: "no-store", credentials: "omit", mode: "same-origin", redirect: "error"
        });
        if (response.ok) {
          const next = await response.text();
          if (/^[0-9a-f]{16}$/.test(next) && next !== baseline) {
            location.reload();
            return;
          }
        }
      } catch {
        // Keep the open page while the server restarts or a save is in progress.
      }
    }
    setTimeout(poll, 1000);
  }
  setTimeout(poll, 1000);
})();
