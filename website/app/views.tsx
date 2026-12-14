import {
  chapters,
  install,
  examples,
  metrics,
  repo,
  version,
} from "./content.ts";
function Code({ code }: { code: string }) {
  return (
    <pre>
      <code>
        {code
          .split(
            /("[^"]*"|\b(?:export|function|return|default|type|use|fn|let|true|from|import|pub)\b)/g,
          )
          .map((s, i) =>
            i % 2 ? (
              <span class={s.startsWith('"') ? "str" : "kw"}>{s}</span>
            ) : (
              s
            ),
          )}
      </code>
    </pre>
  );
}
function Installer({ tr }: { tr: boolean }) {
  const target = "https://ruxt.tech/cli-" + version + ".tgz";
  const choices = [
    ["npm", "npm i -g " + target],
    ["bun", "bun add -g " + target],
    ["pnpm", "pnpm add -g " + target],
    ["Cargo", install],
  ];
  return (
    <div class="installer">
      <div>
        {choices.map(([label, cmd], i) => (
          <button data-manager={cmd} aria-pressed={i === 0 ? "true" : "false"}>
            {label}
          </button>
        ))}
        <button class="clip" hidden>
          {tr ? "Kopyala" : "Copy"}
        </button>
      </div>
      <div class="shell">
        <span aria-hidden="true">$</span>
        <code>{choices[0][1]}</code>
      </div>
      <p>
        {tr
          ? "Apple Silicon için hazır CLI. Diğer sistemlerde ilk çalıştırma Cargo, Git ve C derleyicisi gerektirir."
          : "Prebuilt on Apple silicon. Other platforms need Cargo, Git and a C compiler on first use."}
      </p>
    </div>
  );
}
export function Home({ tr }: { tr: boolean }) {
  const docs = tr ? "/tr/docs/" : "/docs/";
  return (
    <main>
      <section class="hero">
        <div class="wrap">
          <a class="tag" href={repo + "/releases/tag/v" + version}>
            <b>v{version}</b>
            {tr ? "Canlı uygulamalar" : "Introducing Ruxt Live"} <span>→</span>
          </a>
          <h1>{tr ? "Rust ile web geliştir." : "Build the web with Rust."}</h1>
          <p>
            {tr
              ? "Sayfaları TypeScript ile oluştur, API’leri Rust ile yaz ve canlı veriyi tarayıcıya aktar. Hepsi aynı projede."
              : "Render pages in TypeScript, write APIs in Rust and stream updates to the browser. All in one project."}
          </p>
          <div class="buttons">
            <a class="primary" href={docs}>
              {tr ? "Belgeleri aç" : "Read the docs"} <span>→</span>
            </a>
            <a href="#install">{tr ? "Ruxt’ı kur" : "Install Ruxt"} ↓</a>
          </div>
        </div>
        <canvas id="terrain" aria-hidden="true" />
      </section>
      <nav class="rail wrap">
        {[
          ["TypeScript", "routing"],
          ["JavaScript", "api"],
          ["Rust", "packages"],
          ["SSR", "rendering"],
          ["CSR", "live"],
          ["SSE", "live"],
          ["CLI", ""],
        ].map(([name, key]) => (
          <a href={docs + (key ? key + "/" : "")}>{name}</a>
        ))}
      </nav>
      <section class="launchpad wrap" id="install">
        <small>{tr ? "HIZLI BAŞLANGIÇ" : "QUICKSTART"}</small>
        <h2>{tr ? "İlk projen, iki adımda." : "Two steps to localhost."}</h2>
        <div class="duo">
          <div>
            <h3>
              <b>1</b>
              {tr ? "CLI’ı kur" : "Install the CLI"}
            </h3>
            <Installer tr={tr} />
          </div>
          <div>
            <h3>
              <b>2</b>
              {tr ? "Şablonunu seç" : "Choose your starter"}
            </h3>
            <div class="create wrap">
              <div
                class="template"
                role="group"
                aria-label={tr ? "Proje şablonu" : "Project template"}
              >
                {[
                  ["TypeScript", "ts"],
                  ["JavaScript", "js"],
                  ["Rust", "rust"],
                  ["Live", "live"],
                ].map(([label, key]) => (
                  <button
                    data-template={key}
                    aria-pressed={key === "ts" ? "true" : "false"}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div class="command">
                <span>$</span>
                <code id="cli">ruxt new journal --ts --git</code>
                <button hidden id="copy-cli">
                  {tr ? "Kopyala" : "Copy"}
                </button>
              </div>
              <div class="hint">
                <span id="next-step">ruxt dev journal</span>
                <a href={docs + "live/"}>SSR · CSR · SSE ↗</a>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section class="band">
        <div class="wrap demo">
          <div>
            <small>01 / {tr ? "GELİŞTİRME" : "DEVELOPMENT"}</small>
            <h2>{tr ? "Bir dosya, bir rota." : "One file, one route."}</h2>
            <p>
              {tr
                ? "Bir sayfa için TSX, JSON yanıtı için JavaScript seç. Yerel bileşenleri Rust ile oluştur."
                : "Use TSX for a dynamic page, JavaScript for a JSON endpoint, or compose a document with native Rust components."}
            </p>
            <a class="link" href={docs + "packages/"}>
              {tr ? "Paketleri keşfet" : "Work with packages"} →
            </a>
          </div>
          <div class="editor">
            {examples.map(([lang, file, code], i) => (
              <div class="tab">
                <input
                  id={"tab" + i}
                  type="radio"
                  name="lang"
                  checked={i === 0}
                />
                <label htmlFor={"tab" + i}>{lang}</label>
                <div class="panel">
                  <div>{file}</div>
                  <Code code={code} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section class="wrap demo">
        <div>
          <small>02 / {tr ? "ÖLÇÜMLER" : "PERFORMANCE"}</small>
          <h2>{tr ? "Çalışma süreleri" : "Inside the runtime"}</h2>
          <p>
            {tr
              ? "Tek JSON rotasındaki gecikmeyi karşılaştır. Raporda sunucu tarafı oluşturma, API, statik dosyalar ve canlı akışlar için 144 ölçüm turu var."
              : "Compare a single JSON request here. Explore 144 load trials covering rendering, APIs, static files and live streams in the full report."}
          </p>
          <a class="link" href={docs + "benchmarks/#measurements"}>
            {tr ? "Yöntemi incele" : "See methodology"} →
          </a>
        </div>
        <Comparison tr={tr} />
      </section>
      <section class="band launch">
        <div class="wrap">
          <small>03 / {tr ? "YAYINLAMA" : "DEPLOYMENT"}</small>
          <h2>{tr ? "Yerelden yayına." : "From local to live."}</h2>
          <div class="steps">
            {[
              [
                "01",
                tr ? "Derle" : "Build",
                "ruxt build journal",
                tr
                  ? "Herkese açık rotaları ve boyutları doğrula."
                  : "Check your public pages and asset sizes.",
              ],
              [
                "02",
                tr ? "Önizle" : "Preview",
                "ruxt preview journal",
                tr
                  ? "Yayınlanacak çıktıyı yerelde test et."
                  : "Test the exact export on localhost:4173.",
              ],
              [
                "03",
                tr ? "Yayınla" : "Publish",
                "journal/dist/",
                tr
                  ? "Çıktıyı yükle ve HTTPS üzerinden doğrula."
                  : "Upload the artifact and verify it over HTTPS.",
              ],
            ].map(([n, title, cmd, text]) => (
              <a href={docs + "deploy/"}>
                <small>{n} ↗</small>
                <h3>{title}</h3>
                <p>{text}</p>
                <code>{cmd}</code>
              </a>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
function LoadReport({ tr }: { tr: boolean }) {
  return (
    <section id="measurements">
      <div class="selectors">
        <label>
          {tr ? "İş yükü" : "Workload"}
          <select id="workload">
            <option value="GET">GET · JSON</option>
            <option value="SSR">SSR · HTML</option>
            <option value="POST">POST · 4 KiB</option>
            <option value="Static">Static · 16 KiB</option>
            <option value="SSE">SSE · 20 Hz</option>
          </select>
        </label>
        <label>
          {tr ? "İstemci" : "Clients"}
          <select id="clients">
            <option>1</option>
            <option>8</option>
            <option selected>32</option>
          </select>
        </label>
      </div>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>{tr ? "Sunucu" : "Server"}</th>
              <th data-rate="">OK/s</th>
              <th>p50</th>
              <th>p95</th>
              <th>p99</th>
              <th>{tr ? "Hata" : "Fail %"}</th>
              <th>{tr ? "Adet" : "Errors"}</th>
            </tr>
          </thead>
          <tbody />
        </table>
      </div>
      <p class="measurement-note" role="status"></p>
      <div class="references">
        <a href={repo + "/blob/main/docs/load.md"}>
          {tr ? "Tüm tablolar" : "Full report"} ↗
        </a>
        <a href={repo + "/blob/main/docs/results/0.5.0.json"}>
          {tr ? "Ham sonuçlar" : "Trial data"} ↗
        </a>
      </div>
    </section>
  );
}
function Comparison({ tr }: { tr: boolean }) {
  return (
    <div class="comparison">
      <div>
        <strong>GET /api/posts/:slug</strong>
        <button aria-pressed="true" data-stat="median">
          {tr ? "Medyan" : "Median"}
        </button>
        <button aria-pressed="false" data-stat="p95">
          p95
        </button>
      </div>
      {(
        [
          ["Axum", 58.3, 113.8],
          ["Ruxt · Rust", 65.3, 105.2],
          ["Node.js", 80, 162.3],
          ["Ruxt · TypeScript", 375.5, 542.7],
        ] as const
      ).map(([label, m, q]) => (
        <div class="meter">
          <span>{label}</span>
          <progress
            max="550"
            value={m}
            data-median={m}
            data-p95={q}
            aria-label={label}
          />
          <output>{m} µs</output>
        </div>
      ))}
      <small>
        {tr ? "Düşük süre daha iyi" : "Lower is better"} · 2,000{" "}
        {tr ? "istek" : "requests"}
      </small>
    </div>
  );
}
function Results({ tr }: { tr: boolean }) {
  return (
    <table>
      <thead>
        <tr>
          <th>{tr ? "İşlem" : "Workload"}</th>
          <th>{tr ? "Medyan" : "Median"}</th>
          <th>p95</th>
        </tr>
      </thead>
      <tbody>
        {metrics.map((row) => (
          <tr>
            {row.map((s) => (
              <td>{s}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export function Docs({ id, tr }: { id: string; tr: boolean }) {
  const list = chapters(tr),
    i = list.findIndex((row) => row[0] === id);
  const [, name, desc, ...parts] = list[i];
  const url = (key: string) =>
    (tr ? "/tr/docs/" : "/docs/") + (key ? key + "/" : "");
  const index = (
    <nav>
      {list.map(([key, label]) => (
        <a
          aria-current={id === key ? "page" : undefined}
          class={id === key ? "active" : ""}
          href={url(key)}
        >
          {label}
        </a>
      ))}
    </nav>
  );
  return (
    <main class="wrap docs">
      <aside>
        <strong>{tr ? "Belgeler" : "Documentation"}</strong>
        <button class="find">
          {tr ? "Belgelerde ara" : "Search docs"} <kbd>⌘ K</kbd>
        </button>
        {index}
      </aside>
      <details>
        <summary>
          {tr ? "Belgeler" : "Documentation"} / {name}
        </summary>
        {index}
      </details>
      <article>
        <small>
          {tr ? "BELGELER" : "DOCS"} / v{version}
        </small>
        <h1>{name}</h1>
        <p>{desc}</p>
        {parts.map(([title, text, code], j) => (
          <section id={"s" + j}>
            <h2>
              <a href={"#s" + j}>{title}</a>
            </h2>
            <p>{text}</p>
            {id === "" && j === 0 ? (
              <Installer tr={tr} />
            ) : (
              code && <Code code={code} />
            )}
            {id === "benchmarks" && j === 0 && <LoadReport tr={tr} />}
            {id === "benchmarks" && j === 4 && <Comparison tr={tr} />}
          </section>
        ))}
        {id === "deploy" && (
          <fieldset>
            <legend>{tr ? "Yayın kontrolü" : "Release checklist"}</legend>
            {(tr
              ? [
                  "Rotalar ve dosyalar kontrol edildi",
                  "Bağlantılar önizlemede çalışıyor",
                  "Önceki sürüm geri yüklenebilir",
                  "Canlı HTTPS ve 404 doğrulandı",
                ]
              : [
                  "Review public routes and assets",
                  "Test links in the static preview",
                  "Keep a restorable previous release",
                  "Verify HTTPS and 404s in production",
                ]
            ).map((text) => (
              <label>
                <input type="checkbox" />
                {text}
              </label>
            ))}
          </fieldset>
        )}
        {id === "benchmarks" && <Results tr={tr} />}
        <div class="pager">
          {i > 0 && <a href={url(list[i - 1][0])}>← {list[i - 1][1]}</a>}
          {i < list.length - 1 && (
            <a href={url(list[i + 1][0])}>{list[i + 1][1]} →</a>
          )}
        </div>
      </article>
      <aside>
        <strong>{tr ? "Bu sayfada" : "On this page"}</strong>
        {parts.map(([label], j) => (
          <a href={"#s" + j}>{label}</a>
        ))}
        <hr />
        <a href={repo + "/blob/main/website/app/content.ts"}>GitHub ↗</a>
      </aside>
    </main>
  );
}
export function Info({ privacy, tr }: { privacy: boolean; tr: boolean }) {
  return (
    <main class="wrap info">
      <h1>
        {privacy ? (tr ? "Gizlilik" : "Privacy") : tr ? "Destek" : "Support"}
      </h1>
      <p>
        {privacy
          ? tr
            ? "Site izleme çerezi kullanmaz. Yazı tipleri yereldir. Barındırma altyapısı güvenlik ve hata ayıklama için IP adresi ve istek yolunu işleyebilir."
            : "This site uses local fonts and sets no tracking cookies. Hosting infrastructure may process IP addresses and request paths for security and troubleshooting."
          : tr
            ? "Hata bildirirken Ruxt sürümünü, işletim sistemini ve en küçük örneği ekle. Gizli verileri paylaşma. Güvenlik sorunlarını özel olarak bildir."
            : "Include your Ruxt version, operating system and a minimal reproduction. Remove credentials. Report security issues privately."}
      </p>
      <a
        class="link"
        href={repo + (privacy ? "/blob/main/website/app/views.tsx" : "/issues")}
      >
        GitHub ↗
      </a>
    </main>
  );
}
