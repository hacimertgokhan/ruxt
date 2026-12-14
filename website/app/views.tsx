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
          <h1>
            {tr ? "Rust ile modern" : "The Rust framework"}
            <br />
            {tr ? "web uygulamaları." : "for the web."}
          </h1>
          <p>
            {tr
              ? "TypeScript, JavaScript veya Rust ile sayfalar ve API’ler yaz. Tek bir Rust süreciyle sun ya da statik olarak yayınla."
              : "Write pages and APIs in TypeScript, JavaScript or Rust. Serve them from one Rust process or export a static site."}
          </p>
          <div class="buttons">
            <a class="primary" href={docs}>
              {tr ? "Başla" : "Get started"} <span>→</span>
            </a>
            <button hidden data-command={install}>
              <span aria-hidden="true">$</span> cargo install{" "}
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
              >
                <rect x="5" y="5" width="9" height="9" rx="2" />
                <path d="M3 11H2V2H11V3" />
              </svg>
            </button>
          </div>
        </div>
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
            <code id="cli">ruxt new studio --ts --git</code>
            <button hidden id="copy-cli">
              {tr ? "Kopyala" : "Copy"}
            </button>
          </div>
          <div class="hint">
            <span id="next-step">ruxt dev studio</span>
            <a href={docs + "live/"}>SSR · CSR · SSE ↗</a>
          </div>
        </div>
        <canvas id="terrain" aria-hidden="true" />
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
              ? "Tek bir JSON rotasında 2.000 yerel HTTP isteği. Değerler istemci ve sunucu süresini içerir."
              : "One JSON endpoint, four implementations. Each measurement includes the local HTTP round trip on an Apple M4."}
          </p>
          <a class="link" href={docs + "benchmarks/"}>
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
        <a class={id === key ? "active" : ""} href={url(key)}>
          {label}
        </a>
      ))}
    </nav>
  );
  return (
    <main class="wrap docs">
      <aside>
        <strong>{tr ? "Belgeler" : "Documentation"}</strong>
        {index}
      </aside>
      <details>
        <summary>
          {tr ? "Belgeler" : "Documentation"} / {name}
        </summary>
        {index}
      </details>
      <article>
        <small>RUXT / v{version}</small>
        <h1>{name}</h1>
        <p>{desc}</p>
        {parts.map(([title, text, code], j) => (
          <section id={"s" + j}>
            <h2>{title}</h2>
            <p>{text}</p>
            {code && <Code code={code} />}
            {id === "benchmarks" && j === 1 && <Comparison tr={tr} />}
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
