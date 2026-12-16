const tr = document.documentElement.lang === "tr";
const dialog = document.querySelector("dialog");
const search = document.querySelector("#search");
const query = dialog.querySelector("input");
const links = Array.from(dialog.querySelectorAll("a"));
const entries = links.map((link) => ({
  link,
  page: link.textContent,
  url: link.href,
  label: link.querySelector("strong").textContent,
  description: link.querySelector("span").textContent,
  sections: JSON.parse(link.dataset.sections),
}));
let selected = 0;
const matches = () => links.filter((link) => !link.hidden);
function selectResult(index, scroll) {
  const items = matches();
  selected = items.length ? (index + items.length) % items.length : 0;
  for (const link of links)
    link.toggleAttribute("data-selected", link === items[selected]);
  if (scroll) items[selected]?.scrollIntoView({ block: "nearest" });
}
search.hidden = false;
search.onclick = () => {
  document
    .querySelectorAll("header details[open]")
    .forEach((menu) => (menu.open = false));
  dialog.showModal();
  query.focus();
  query.select();
};
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    search.click();
  }
});
function fold(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("ı", "i");
}
query.oninput = () => {
  const words = fold(query.value.trim()).split(/\s+/);
  const includes = (text) => words.every((word) => fold(text).includes(word));
  for (const { link, page, label, url, description, sections } of entries) {
    const section = query.value.trim()
      ? sections.findIndex(([title, code]) =>
          includes(label + " " + title + " " + code),
        )
      : -1;
    link.hidden = section < 0 && !includes(page);
    const jump = section >= 0 && !includes(label);
    link.href = url + (jump ? "#s" + section : "");
    link.querySelector("span").textContent = jump
      ? sections[section][0]
      : description;
  }
  dialog.querySelector("p").hidden = matches().length > 0;
  dialog.scrollTop = 0;
  selectResult(0, false);
};
query.onkeydown = (e) => {
  if (e.isComposing) return;
  if (e.key === "Enter") {
    e.preventDefault();
    matches()[selected]?.click();
  } else if (["ArrowDown", "ArrowUp"].includes(e.key)) {
    e.preventDefault();
    selectResult(selected + (e.key === "ArrowDown" ? 1 : -1), true);
  }
};
dialog.onclick = (event) => {
  if (event.target === dialog || event.target.closest("a")) dialog.close();
};
const anchors = Array.from(
  document.querySelectorAll(".docs aside:last-child a[href^='#s']"),
);
if (anchors.length) {
  const refresh = () => {
    const active = anchors
      .filter(
        (link) =>
          document.querySelector(link.hash)?.getBoundingClientRect().top <= 125,
      )
      .pop();
    for (const link of anchors) {
      if (active === link) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  };
  window.addEventListener("scroll", refresh, { passive: true });
  refresh();
}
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
const root = document.documentElement;
try {
  root.classList.toggle(
    "light",
    localStorage.getItem("ruxt-theme") === "light",
  );
} catch {}
const theme = document.querySelector("#theme");
const canvas = document.querySelector("#matrix");
let redraw = () => {};
theme.onclick = () => {
  const light = root.classList.toggle("light");
  try {
    localStorage.setItem("ruxt-theme", light ? "light" : "dark");
  } catch {}
  redraw();
};
const menus = [...document.querySelectorAll("header details")];
for (const m of menus)
  m.addEventListener("toggle", () => {
    if (m.open) for (const other of menus) if (m !== other) other.open = false;
  });
document.addEventListener("click", (e) => {
  for (const m of menus)
    if (!m.contains(e.target) || e.target.closest("a")) m.open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape")
    for (const m of menus)
      if (m.open) {
        m.open = false;
        m.querySelector("summary").focus();
      }
});
if (canvas) {
  const ctx = canvas.getContext("2d");
  const logo = new Path2D("M1 28 15 3h9L10 28zm13 0 8-14 9 14h-8l-1-3-2 3z");
  const dots = [];
  for (let y = 0; y < 56; y++)
    for (let x = 0; x < 68; x++) {
      if (ctx.isPointInPath(logo, 1 + x * 0.45, 3 + y * 0.45))
        dots.push([x - 33, y - 27.5]);
    }
  function dot(x, y, r) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  redraw = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const step = Math.min(h / 69, w / 95);
    const light = root.classList.contains("light");
    for (const direction of [-1, 1]) {
      for (let band = 0; band < 6; band++) {
        ctx.beginPath();
        for (let j = -35; j <= 35; j++) {
          const bend = Math.abs(j) * 0.57;
          const offset = direction * (39 + band * 9.4 + bend);
          const x = w / 2 + offset * step;
          const y = h / 2 + j * step;
          dot(x, y, step * 0.26);
          dot(x + direction * step * 1.2, y, step * 0.14);
        }
        ctx.fillStyle = "rgba(48,91,255," + (0.97 - band * 0.14) + ")";
        ctx.fill();
      }
    }
    ctx.fillStyle = light ? "#10101a" : "#f6f6fc";
    ctx.beginPath();
    for (const [u, v] of dots)
      dot(w / 2 + u * step, h / 2 + v * step, step * 0.35);
    ctx.fill();
  };
  new ResizeObserver(redraw).observe(canvas);
  redraw();
}
function sprite(el) {
  const c = el.getContext("2d");
  const mode = el.dataset.sprite;
  for (let x = 0; x < 29; x++)
    for (let y = 0; y < 29; y++) {
      let ink;
      const white = "#c4cbea",
        blue = "#4b75ff",
        mint = "#3edba6",
        gold = "#ffbc27",
        red = "#ff6383";
      const disk = (a, b, r) => Math.hypot(x - a, y - b) <= r;
      if (mode === "shell" && x >= 2 && x <= 26 && y >= 5 && y <= 23) {
        ink = y < 10 ? white : blue;
        if (y === 7 && [5, 8, 11].includes(x)) ink = red;
        if (
          (Math.abs(y - 16) === 10 - x && x >= 6) ||
          (y === 19 && x >= 13 && x <= 20)
        )
          ink = "#fff";
      }
      if (
        mode === "pointer" &&
        x >= 6 &&
        y >= x - 4 &&
        y <= 22 - x * 0.32 &&
        x < 25
      )
        ink = white;
      if (
        mode === "pointer" &&
        x >= 11 &&
        x <= 18 &&
        y >= 15 &&
        y < 27 &&
        Math.abs(x - y * 0.5 - 4) < 2.2
      )
        ink = blue;
      if (mode === "branch") {
        if (
          (x === 7 && y > 5 && y < 24) ||
          (x === 21 && y >= 5 && y < 11) ||
          (x >= 7 && x <= 21 && y === Math.round(17 - (x - 7) * 0.5))
        )
          ink = mint;
        for (const [a, b] of [
          [7, 5],
          [21, 5],
          [7, 23],
        ])
          if (disk(a, b, 4)) ink = disk(a, b, 1.8) ? undefined : mint;
      }
      if (
        mode === "bolt" &&
        y > 1 &&
        y < 28 &&
        ((y < 17 && x >= 16 - y * 0.72 && x < 21 - y * 0.55) ||
          (y >= 12 && x > 21 - y * 0.56 && x < 34 - y * 0.93))
      )
        ink = gold;
      if (
        mode === "code" &&
        Math.abs(y - 14) < 8 &&
        Math.abs(Math.abs(x - 14) + Math.abs(y - 14) - 12) < 1.9
      )
        ink = red;
      if (
        mode === "box" &&
        Math.abs(y - 14) + 0.52 * Math.abs(x - 14) < 12 &&
        Math.abs(x - 14) < 12
      )
        ink =
          y < 14 - Math.abs(x - 14) * 0.49 ? white : x > 14 ? blue : "#9277ff";
      if (ink) {
        c.fillStyle = ink;
        c.beginPath();
        c.arc(x * 4 + 3, y * 4 + 3, 1.62, 0, Math.PI * 2);
        c.fill();
      }
    }
}
document.querySelectorAll("[data-sprite]").forEach(sprite);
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
        : type === "app"
          ? "ruxt app init journal com.example.journal"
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
const showcase = document.querySelector(".showcase");
if (showcase) {
  const margins = document.querySelector(".margins");
  new IntersectionObserver(([entry]) =>
    margins.classList.toggle("alternate", entry.isIntersecting),
  ).observe(showcase);
}
