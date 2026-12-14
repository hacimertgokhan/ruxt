import { chapters, repo, version } from "./content.ts";
export default function Layout({
  path,
  children,
}: {
  path: string;
  children: unknown;
}) {
  const tr = path.startsWith("/tr"),
    base = tr ? "/tr" : "",
    local = path.replace(/\x2f$/, "").replace(/^\/(en|tr)\b/, "");
  const brand = (
    <a class="brand" href={base + "/"}>
      <img src="/mark.svg" width="31" height="31" alt="" />
      Ruxt
    </a>
  );
  return (
    <>
      <header>
        <div class="wrap bar">
          {brand}
          <nav>
            <a href={base + "/docs/"}>{tr ? "Belgeler" : "Docs"}</a>
            <a href={base + "/docs/benchmarks/"}>
              {tr ? "Ölçümler" : "Benchmarks"}
            </a>
            <a href={repo + "/releases"}>{tr ? "Sürümler" : "Releases"}</a>
          </nav>
          <button
            hidden
            id="search"
            aria-label={tr ? "Belgelerde ara" : "Search docs"}
          >
            <svg
              viewBox="0 0 20 20"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
            >
              <circle cx="8" cy="8" r="6" />
              <path d="m13 13 5 5" />
            </svg>
            <kbd>⌘ K</kbd>
          </button>
          <a class="lang" href={(tr ? "" : "/tr") + local + "/"}>
            {tr ? "EN" : "TR"}
          </a>
          <a aria-label="GitHub" class="git" href={repo}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 .6a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.3c-3.4.7-4.1-1.4-4.1-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.3 1.8 1.3 1.1 1.9 2.9 1.4 3.6 1 .1-.8.4-1.4.8-1.7-2.7-.3-5.5-1.4-5.5-6 0-1.3.5-2.4 1.3-3.2-.1-.3-.6-1.6.1-3.3 0 0 1-.3 3.3 1.2a12 12 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.7.2 3 .1 3.3.8.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.7-5.5 6 .5.4.9 1.2.9 2.4v3.2c0 .3.2.7.8.6A12 12 0 0 0 12 .6" />
            </svg>
            GitHub
          </a>
        </div>
      </header>
      <dialog aria-label={tr ? "Belgelerde ara" : "Search docs"}>
        <form method="dialog">
          <input
            type="search"
            autofocus
            placeholder={tr ? "Belgelerde ara…" : "Search documentation…"}
            aria-label="Search"
          />
          <button>Esc</button>
        </form>
        {chapters(tr).map(([key, title, desc, ...sections]) => (
          <a
            data-terms={sections.map((item) => item[0]).join(" ")}
            href={base + "/docs/" + (key ? key + "/" : "")}
          >
            <strong>{title}</strong>
            <span>{desc}</span>
          </a>
        ))}
        <p hidden>{tr ? "Sonuç bulunamadı" : "No matching pages"}</p>
      </dialog>
      {children}
      <footer>
        <div class="wrap bar">
          {brand}
          <small>v{version} · Apache-2.0</small>
          <a href={base + "/support/"}>{tr ? "Destek" : "Support"}</a>
          <a href={base + "/privacy/"}>{tr ? "Gizlilik" : "Privacy"}</a>
          <a href={repo + "/tree/main/website"}>
            {tr ? "Ruxt ile yapıldı" : "Built with Ruxt"} ↗
          </a>
        </div>
      </footer>
    </>
  );
}
