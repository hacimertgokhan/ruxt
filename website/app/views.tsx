import { chapters, examples, metrics, repo, version } from "./content.ts";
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
      <div class="hero wrap">
        <div>
          <a class="tag" href={repo + "/releases/tag/v" + version}>
            <b>v{version}</b>
            {tr ? "Sürüm notları" : "Release notes"} ↗
          </a>
          <h1>
            {tr ? "Web’i kur." : "Build for the web."}
            <br />
            {tr ? "Rust ile çalıştır." : "Run on Rust."}
          </h1>
          <p>
            {tr
              ? "Rust, TypeScript veya JavaScript ile sayfalar ve API’ler geliştir. Dosya tabanlı rotalar ve sunucu tarafında oluşturma hazır."
              : "Write pages and APIs in Rust, TypeScript or JavaScript. Get file-based routing and server rendering in one Rust binary."}
          </p>
          <div class="buttons">
            <a class="primary" href={docs}>
              {tr ? "Başla" : "Get started"} <span>→</span>
            </a>
            <a href={docs + "routing/"}>
              {tr ? "Rotaları incele" : "Explore routing"}
            </a>
          </div>
        </div>
        <div class="art" aria-hidden="true">
          <div class="plane" />
          <div class="plane" />
          <div class="plane">
            <img src="/mark.svg" alt="" />
          </div>
        </div>
      </div>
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
              ? "Apple M4 üzerinde 31 grubun ortalama süreleri. Ağ ve HTTP katmanı hariç."
              : "31 batches on an Apple M4. Timings cover route resolution and rendering, excluding the network and HTTP stack."}
          </p>
          <a class="link" href={docs + "benchmarks/"}>
            {tr ? "Yöntemi incele" : "See methodology"} →
          </a>
        </div>
        <Results tr={tr} />
      </section>
    </main>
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
          </section>
        ))}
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
