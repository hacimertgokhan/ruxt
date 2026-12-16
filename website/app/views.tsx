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
  const target =
    repo + "/releases/download/v" + version + "/cli-" + version + ".tgz";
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
    <main class="home">
      <section class="hero">
        <div class="wrap">
          <h1>
            {tr
              ? "Web uygulamaları için Rust çatısı."
              : "The Rust framework for web apps."}
          </h1>
          <p>
            {tr
              ? "Rust, TypeScript ve JavaScript ile sayfalar, API’ler ve canlı paneller geliştir. Statik arayüzünü masaüstü ve mobil için paketle."
              : "Build pages, APIs and live dashboards in Rust, TypeScript or JavaScript. Package your static frontend for desktop and mobile."}
          </p>
          <div class="buttons">
            <a class="primary" href="#install">
              {tr ? "Ruxt’ı kur" : "Install Ruxt"}
            </a>
            <a href={docs}>{tr ? "Belgeleri oku" : "Read the docs"}</a>
          </div>
        </div>
        <canvas id="matrix" aria-hidden="true" />
      </section>
      <section class="wrap showcase">
        <h2>{tr ? "Bir proje, üç dil." : "One project. Three languages."}</h2>
        <p>
          {tr
            ? "Sayfadan sunucuya, her parça için uygun dili seç."
            : "Choose the right language for each part of your app."}
        </p>
        <article class="poster rose">
          <div class="pitch">
            <span>TypeScript · JavaScript</span>
            <h3>{tr ? "Dosyadan rotaya." : "From file to route."}</h3>
            <p>
              {tr
                ? "Dosya adın adresi belirler. Bir sayfa için TSX, bir JSON yanıtı için JavaScript yaz."
                : "Your folders define the URL. Write a page in TSX or return JSON from a JavaScript handler."}
            </p>
            <a href={docs + "routing/"}>
              {tr ? "Rotaları öğren" : "Explore routing"} ↗
            </a>
          </div>
          <div class="swivel">
            <div class="caps" aria-hidden="true">
              <i>&lt;/&gt;</i>
              <i>{"{ }"}</i>
              <i>↵</i>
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
        </article>
        <article class="poster aqua">
          <div class="orb" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <i data-ring={i} />
            ))}
          </div>
          <div class="pitch">
            <span>Rust · SSE</span>
            <h3>{tr ? "Ruxt Live ile tanış." : "Meet Ruxt Live."}</h3>
            <p>
              {tr
                ? "İlk sayfayı Rust sunucusundan gönder. Tarayıcıya yeni veriler geldikçe ekranı güncelle."
                : "Serve the first page from Rust. Let the browser update it as new events arrive."}
            </p>
            <a href={docs + "live/"}>
              {tr ? "Canlı panel oluştur" : "Build a live dashboard"} ↗
            </a>
          </div>
        </article>
      </section>
      <section class="launchpad wrap" id="install">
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
                  ["App", "app"],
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
      <section class="wrap demo">
        <div>
          <h2>{tr ? "Çalışma süreleri" : "Under the hood."}</h2>
          <p>
            {tr
              ? "Tek JSON rotasındaki gecikmeyi karşılaştır. Raporda sunucu tarafı oluşturma, API, statik dosyalar ve canlı akışlar için 144 ölçüm turu var."
              : "Compare a single JSON request here. Explore 144 load trials covering rendering, APIs, static files and live streams in the full report."}
          </p>
          <a class="link" href={docs + "benchmarks/#measurements"}>
            {tr ? "Yöntemi incele" : "Explore all benchmarks"} →
          </a>
        </div>
        <Comparison tr={tr} />
      </section>
      <section class="wrap closeup">
        <h2>{tr ? "Yayına hazır mısın?" : "Ready to ship?"}</h2>
        <p>
          {tr
            ? "Statik çıktıyı önizle veya dinamik rotaları Rust ile sun."
            : "Preview a static export or serve dynamic routes with Rust."}
        </p>
        <a href={docs + "deploy/"}>
          {tr ? "Yayın rehberi" : "Deployment guide"} ↗
        </a>
        <a href={repo + "/releases/tag/v" + version}>v{version} ↗</a>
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
        <>
          {key === "" && <b>{tr ? "Başlangıç" : "Get started"}</b>}
          {key === "routing" && <b>{tr ? "Geliştirme" : "Development"}</b>}
          {key === "security" && <b>{tr ? "Yayın" : "Production"}</b>}
          <a
            aria-current={id === key ? "page" : undefined}
            class={id === key ? "active" : ""}
            href={url(key)}
          >
            {label}
          </a>
        </>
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
        {id === "apps" && (
          <div class="appGuide">
            <img src="/targets.svg" width="400" height="160" alt="" />
            <div>
              <strong>{tr ? "Hedef platform" : "Choose your platform"}</strong>
              {parts.slice(2, 5).map(([label], n) => (
                <a href={"#s" + (n + 2)}>
                  {label} <span>↓</span>
                </a>
              ))}
            </div>
          </div>
        )}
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
            {id === "cli" && j === 6 && (
              <a class="link" href={url("operations")}>
                {tr ? "Sürüm geçiş rehberi" : "Release switching guide"} →
              </a>
            )}
            {id === "agents" && j === 1 && (
              <div class="exampleLinks">
                <a href="/llms.txt">llms.txt</a>
                <a href="/ruxt-pages.json">ruxt-pages.json</a>
              </div>
            )}
            {id === "apps" && j === 0 && (
              <a class="link" href="https://v2.tauri.app/start/prerequisites/">
                {tr
                  ? "Tauri sistem gereksinimleri"
                  : "Tauri system requirements"}{" "}
                ↗
              </a>
            )}
            {((id === "" && title.includes(tr ? "mobil" : "mobile")) ||
              (id === "cli" && j === 4)) && (
              <a class="link" href={url("apps")}>
                {tr ? "Uygulama paketleme rehberi" : "Desktop and mobile guide"}{" "}
                →
              </a>
            )}
            {id === "examples" && (j === 1 || j === 3) && (
              <div class="exampleLinks">
                <a href={j === 1 ? "/examples/atlas/" : "/examples/tones/"}>
                  {tr ? "Demoyu aç" : "Open demo"} ↗
                </a>
                <a
                  href={
                    repo +
                    "/tree/main/examples/" +
                    (j === 1 ? "atlas" : "tones")
                  }
                >
                  {tr ? "Kaynak kod" : "View source"} ↗
                </a>
              </div>
            )}
            {id === "benchmarks" && j === parts.length - 2 && (
              <>
                <table class="buildStats">
                  <caption>Ruxt 0.5.0 · Apple M4 · macOS 26.5</caption>
                  <thead>
                    <tr>
                      <th>{tr ? "Proje" : "Site"}</th>
                      <th>{tr ? "Medyan" : "Median"}</th>
                      <th>p95</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Tones</td>
                      <td>15.63 ms</td>
                      <td>67.57 ms</td>
                    </tr>
                    <tr>
                      <td>Field Atlas</td>
                      <td>23.74 ms</td>
                      <td>93.80 ms</td>
                    </tr>
                    <tr>
                      <td>1 {tr ? "sayfa" : "page"}</td>
                      <td>15.85 ms</td>
                      <td>92.76 ms</td>
                    </tr>
                    <tr>
                      <td>16 {tr ? "sayfa" : "pages"}</td>
                      <td>40.74 ms</td>
                      <td>147.24 ms</td>
                    </tr>
                    <tr>
                      <td>64 {tr ? "sayfa" : "pages"}</td>
                      <td>122.13 ms</td>
                      <td>270.83 ms</td>
                    </tr>
                    <tr>
                      <td>128 {tr ? "sayfa" : "pages"}</td>
                      <td>245.40 ms</td>
                      <td>526.86 ms</td>
                    </tr>
                  </tbody>
                </table>
                <div class="exampleLinks">
                  <a href={repo + "/blob/main/docs/site-builds.json"}>
                    {tr ? "Ham veriler" : "Raw samples"} ↗
                  </a>
                  <a href={repo + "/blob/main/scripts/site_bench.py"}>
                    {tr ? "Ölçüm kodu" : "Benchmark source"} ↗
                  </a>
                </div>
              </>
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
