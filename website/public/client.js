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
// Pixel landscape. Cache the skyline and draw only the water highlights on each tick.
const canvas = document.querySelector("#terrain");
if (canvas) {
  const ctx = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const sky = document.createElement("canvas");
  const c = sky.getContext("2d");
  let w,
    h,
    water,
    frame,
    active = false;
  function paint() {
    let seed = 7381;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    w = canvas.width = sky.width = Math.round(canvas.clientWidth / 2);
    h = canvas.height = sky.height = Math.round(canvas.clientHeight / 2);
    water = Math.round(h * 0.67);
    const gradient = c.createLinearGradient(0, 0, 0, water);
    for (const [at, color] of [
      [0, "#07070d"],
      [0.18, "#0c0d20"],
      [0.46, "#192665"],
      [0.7, "#3c54c9"],
      [0.92, "#8b86ff"],
      [1, "#e2acfe"],
    ])
      gradient.addColorStop(at, color);
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, h);
    const x0 = w * 0.5,
      y0 = water * 0.84,
      r = h * 0.23;
    const glow = c.createRadialGradient(x0, y0, r * 0.5, x0, y0, h * 0.62);
    glow.addColorStop(0, "#ffb3dfcf");
    glow.addColorStop(0.45, "#a07af44a");
    glow.addColorStop(1, "#604dff00");
    c.fillStyle = glow;
    c.fillRect(0, 0, w, water);
    for (let i = 0; i < (w * h) / 6; i++) {
      c.fillStyle = random() < 0.5 ? "#08062923" : "#a0c2ff15";
      c.fillRect(Math.floor(random() * w), Math.floor(random() * water), 1, 1);
    }
    for (let i = 0; i < w * 0.28; i++) {
      const x = Math.floor(random() * w),
        y = Math.floor(random() * h * 0.5);
      c.fillStyle = "rgba(205,223,255," + random() * 0.75 + ")";
      c.fillRect(x, y, 1, 1);
      if (i % 26 === 1) {
        c.fillRect(x - 1, y, 3, 1);
        c.fillRect(x, y - 1, 1, 3);
      }
    }
    const sun = c.createLinearGradient(0, y0 - r, 0, water);
    sun.addColorStop(0, "#fff8e2");
    sun.addColorStop(1, "#ffa48e");
    c.fillStyle = sun;
    for (let y = Math.ceil(y0 - r); y < water; y++) {
      if (y > y0 - r * 0.1 && y % 6 === 0) continue;
      const delta = Math.sqrt(r * r - (y - y0) ** 2);
      c.fillRect(Math.round(x0 - delta), y, Math.round(delta * 2), 1);
    }
    const noise = Array.from({ length: 8192 }, () => random() - 0.5);
    function ridge(x, seed) {
      let sum = 0;
      for (let scale = 64; scale >= 1; scale /= 2) {
        const f = x / scale + seed + scale * 5,
          a = Math.floor(f),
          t = f - a;
        sum += (noise[a] * (1 - t) + noise[a + 1] * t) * Math.pow(scale, 0.8);
      }
      return sum;
    }
    const dark = [
      "#5860c8",
      "#3647a2",
      "#1b2b78",
      "#0e1748",
      "#080d26",
      "#050718",
    ];
    for (let layer = 0; layer < 6; layer++) {
      for (let x = 0; x < w; x++) {
        const edge = Math.abs(x / w - 0.5) * 2;
        const height =
          water +
          h * (0.02 + layer * 0.065) -
          edge * h * (0.28 + layer * 0.048);
        const y = Math.round(
          height + ridge(x, layer * 600) * (edge + 0.16) * 0.8,
        );
        const bottom = layer > 3 ? h : water + layer * layer * h * 0.009;
        if (y > bottom) continue;
        c.fillStyle = dark[layer];
        c.fillRect(x, y, 1, bottom - y);
        if (layer < 4) {
          c.fillStyle = "#b9c9ff42";
          for (let k = 0; k < 4; k++)
            c.fillRect(x, y + Math.round(random() * random() * 14), 1, 1);
        } else if (random() > 0.6) {
          const size = Math.ceil((3 + random() ** 3 * 21) * edge * (layer - 3));
          c.fillStyle = dark[layer];
          for (let i = 0; i < size; i++) {
            const dx = Math.floor(((i % 5) * 0.08 + 0.03) * i * 0.55);
            c.fillRect(x - dx, y - size + i, dx * 2 + 1, 1);
          }
        }
      }
      if (layer === 0) {
        const lake = c.createLinearGradient(0, water, 0, h);
        lake.addColorStop(0, "#868fed");
        lake.addColorStop(0.34, "#2a4ebe");
        lake.addColorStop(1, "#0b102d");
        c.fillStyle = lake;
        c.fillRect(0, water, w, h - water);
        for (let i = 0; i < w * 3; i++) {
          c.fillStyle = random() < 0.45 ? "#9ea6ff48" : "#12135742";
          c.fillRect(
            Math.round(random() * w),
            Math.round(water + random() * (h - water)),
            Math.ceil(random() * 8),
            1,
          );
        }
      }
    }
  }
  function draw() {
    ctx.drawImage(sky, 0, 0);
    const t = motion.matches ? 0 : performance.now() / 1200;
    for (let i = 0; i < 220; i++) {
      const f = i / 220;
      const x =
        w / 2 + Math.sin(i * 200) * Math.cos(i * 31 + t) * h * (0.12 + f * 0.1);
      ctx.fillStyle = "rgba(255,197,168," + 0.85 * (1 - f) + ")";
      ctx.fillRect(
        Math.floor(x),
        Math.floor(water + f * f * (h - water)),
        Math.ceil(1 + Math.sin(t + i) * 2 + f * 6),
        1,
      );
    }
    if (active && !motion.matches) frame = setTimeout(draw, 90);
  }
  function refresh() {
    clearTimeout(frame);
    paint();
    draw();
  }
  new ResizeObserver(refresh).observe(canvas);
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    refresh();
  }).observe(canvas);
  motion.addEventListener("change", refresh);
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
      cli.textContent = "ruxt new journal --" + type + " --git";
      document.querySelector("#next-step").textContent = [
        "live",
        "rust",
      ].includes(type)
        ? "cd journal && cargo run"
        : "ruxt dev journal";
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

document.querySelectorAll(".installer").forEach((group) => {
  const tabs = group.querySelectorAll("[data-manager]");
  const cmd = group.querySelector("code");
  const button = group.querySelector(".clip");
  for (const tab of tabs)
    tab.onclick = () => {
      tabs.forEach((item) =>
        item.setAttribute("aria-pressed", String(item === tab)),
      );
      cmd.textContent = tab.dataset.manager;
      copy(button, cmd.textContent);
    };
  tabs[0].click();
});
document
  .querySelector(".find")
  ?.addEventListener("click", () => search.click());
const dashboard = document.querySelector("#measurements");
if (dashboard) {
  const workload = dashboard.querySelector("#workload");
  const clients = dashboard.querySelector("#clients");
  const grid = dashboard.querySelector("tbody");
  const note = dashboard.querySelector(".measurement-note");
  fetch("/measurements.json")
    .then((r) => r.json())
    .then((rows) => {
      function render() {
        const sse = workload.value === "SSE";
        const results = rows.filter(
          (r) => r[0] === workload.value && r[1] === Number(clients.value),
        );
        grid.replaceChildren();
        for (const row of results) {
          const line = grid.insertRow();
          const [
            ,
            ,
            name,
            rate,
            p50,
            p95,
            p99,
            fail,
            rejected,
            errors,
            missed,
          ] = row;
          for (const x of [
            name,
            rate.toLocaleString(tr ? "tr-TR" : "en-US"),
            p50,
            p95,
            p99,
            fail + "%",
            rejected + errors,
          ]) {
            line.insertCell().textContent = x;
          }
          if (fail > 0) line.className = "overloaded";
        }
        const high = results.some((row) => row[7] > 0);
        dashboard.querySelector("[data-rate]").textContent = sse
          ? tr
            ? "Olay/sn"
            : "Events/s"
          : tr
            ? "İstek/sn"
            : "OK/s";
        note.textContent = sse
          ? (tr
              ? "Saniyede 20 yayın. Sıra boşluğu sayısı "
              : "20 broadcasts per second. Observed sequence gaps ") +
            results[0][10]
          : high
            ? tr
              ? "503 yanıtları hata oranına dahildir. Gecikme değerleri yalnızca başarılı istekler içindir."
              : "HTTP 503 responses count as failures. Latencies cover successful requests only."
            : tr
              ? "Bu üç turda hata gözlenmedi."
              : "No errors observed across these three trials.";
      }
      workload.onchange = () => {
        const options = workload.value === "SSE" ? [1, 16, 64] : [1, 8, 32];
        const idx = clients.selectedIndex;
        clients.replaceChildren(...options.map((n) => new Option(n, n)));
        clients.selectedIndex = idx;
        render();
      };
      clients.onchange = render;
      render();
    })
    .catch(() => {
      note.textContent = tr
        ? "Veriler yüklenemedi. GitHub bağlantısını kullan."
        : "Data unavailable. See the GitHub report.";
    });
}
