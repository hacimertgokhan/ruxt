const tr = document.documentElement.lang === "tr";
const dialog = document.querySelector("dialog");
const search = document.querySelector("#search");
const query = dialog.querySelector("input");
const links = Array.from(dialog.querySelectorAll("a"));
search.hidden = false;
search.onclick = () => {
  dialog.showModal();
  query.select();
};
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    search.click();
  }
});
query.oninput = () => {
  const value = query.value.toLowerCase().trim();
  for (const link of links) {
    link.hidden = !(link.textContent + " " + link.dataset.terms)
      .toLowerCase()
      .includes(value);
  }
  dialog.querySelector("p").hidden = links.some((link) => !link.hidden);
};
query.onkeydown = (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    links.find((link) => !link.hidden)?.click();
  }
};
dialog.onclick = (event) => {
  if (event.target === dialog) dialog.close();
};
function copy(button, text) {
  button.hidden = false;
  button.title = text;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      const saved = Array.from(button.childNodes);
      button.disabled = true;
      button.textContent = tr ? "Kopyalandı ✓" : "Copied ✓";
      setTimeout(() => {
        button.replaceChildren(...saved);
        button.disabled = false;
      }, 1700);
    } catch {
      window.prompt(tr ? "Komutu kopyala" : "Copy to clipboard", text);
    }
  };
}
document
  .querySelectorAll("[data-command]")
  .forEach((b) => copy(b, b.dataset.command));
document.querySelectorAll(".docs pre").forEach((pre) => {
  const button = document.createElement("button");
  button.textContent = tr ? "Kopyala" : "Copy";
  copy(button, pre.textContent);
  pre.prepend(button);
});
const canvas = document.querySelector("#terrain");
if (canvas) {
  const ctx = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let w,
    h,
    active = false,
    frame = 0,
    last = -100,
    offset = 0;
  function draw(time) {
    if (time - last < 48 && !motion.matches) {
      frame = requestAnimationFrame(draw);
      return;
    }
    last = time;
    ctx.clearRect(0, 0, w, h);
    const dx = w < 600 ? 4 : 5;
    const t = motion.matches ? 0 : time / 4400;
    const cols = Math.ceil(w / dx);
    for (let row = 0; row < 52; row++) {
      const z = row / 52;
      const alpha = Math.sin(Math.PI * z) ** 0.55;
      ctx.fillStyle = "rgba(64,105,255," + (0.1 + alpha * 0.83) + ")";
      const phase = z * 4.1 + t;
      for (let i = 0; i < cols + 1; i++) {
        const u = i / cols;
        const x = i * dx + Math.sin(phase + u * 6) * 12;
        const a = Math.sin(10 * u + z * 3.7 + t * 0.48 + offset);
        const b = Math.cos(15 * u - z * 2.4 - t * 0.4);
        const y =
          h *
          (0.21 +
            0.59 * z +
            0.18 * a +
            0.085 * b +
            0.04 * Math.cos(6 * u + phase));
        const r =
          (0.55 + 1.45 * alpha) * (0.95 + 0.34 * Math.cos(z * 9 + u * 7 + t));
        ctx.fillRect(x, y, r, r);
      }
    }
    if (active && !motion.matches) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    const dpr = Math.min(2, devicePixelRatio);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    last = -100;
    draw(performance.now());
  }
  new ResizeObserver(refresh).observe(canvas);
  new IntersectionObserver((entries) => {
    active = entries[0].isIntersecting;
    refresh();
  }).observe(canvas);
  motion.addEventListener("change", refresh);
  canvas.onpointermove = (e) => {
    offset = (e.offsetX / w - 0.5) * 0.24;
  };
}
const menu = document.querySelector(".explore");
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) menu.open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
});
const cli = document.querySelector("#cli");
if (cli) {
  const choices = document.querySelectorAll("[data-template]");
  const copyCli = document.querySelector("#copy-cli");
  for (const option of choices)
    option.onclick = () => {
      const type = option.dataset.template;
      choices.forEach((item) =>
        item.setAttribute("aria-pressed", String(item === option)),
      );
      cli.textContent = "ruxt new studio --" + type + " --git";
      document.querySelector("#next-step").textContent = [
        "live",
        "rust",
      ].includes(type)
        ? "cd studio && cargo run"
        : "ruxt dev studio";
      copy(copyCli, cli.textContent);
    };
  copy(copyCli, cli.textContent);
}
for (const group of document.querySelectorAll(".comparison")) {
  const buttons = group.querySelectorAll("[data-stat]");
  for (const button of buttons)
    button.onclick = () => {
      buttons.forEach((item) =>
        item.setAttribute("aria-pressed", String(item === button)),
      );
      for (const meter of group.querySelectorAll("progress")) {
        meter.value = Number(meter.dataset[button.dataset.stat]);
        meter.nextElementSibling.textContent = meter.value.toFixed(1) + " µs";
      }
    };
}
