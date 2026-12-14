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
          <nav class="toplinks">
            <a href={base + "/docs/"}>{tr ? "Belgeler" : "Docs"}</a>
            <details class="explore">
              <summary>
                {tr ? "Keşfet" : "Explore"} <span>⌄</span>
              </summary>
              <div class="drawer">
                <div class="wrap">
                  {[
                    [
                      "routing",
                      tr ? "Dosya rotaları" : "File routing",
                      "routes",
                    ],
                    [
                      "live",
                      tr ? "Canlı uygulamalar" : "Live applications",
                      "pulse",
                    ],
                    ["deploy", tr ? "Yayınlama" : "Deployment", "stack"],
                  ].map(([key, label, shape]) => (
                    <a href={base + "/docs/" + key + "/"}>
                      <div class={"artwork " + shape} aria-hidden="true">
                        <svg
                          width="180"
                          height="100"
                          viewBox="0 0 180 100"
                          fill="none"
                          stroke="currentColor"
                        >
                          {Array.from({ length: 13 }, (_, i) =>
                            shape === "routes" ? (
                              <path
                                d={`M 0 ${20 + i * 5} H 48 Q 66 ${20 + i * 5} 82 ${46 + i} T 134 ${10 + i * 6} H 180`}
                              />
                            ) : shape === "pulse" ? (
                              <ellipse
                                cx={54 + i * 6}
                                cy="50"
                                rx={14 + i}
                                ry={18 + 16 * Math.sin(i / 4)}
                              />
                            ) : (
                              <path
                                d={`M 32 ${30 + i * 3} l58 -22 58 22 -58 22 Z`}
                              />
                            ),
                          )}
                        </svg>
                      </div>
                      {label} ↗
                    </a>
                  ))}
                </div>
              </div>
            </details>
            <a href={base + "/docs/benchmarks/"}>
              {tr ? "Ölçümler" : "Benchmarks"}
            </a>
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
          <button
            id="theme"
            aria-label={tr ? "Temayı değiştir" : "Toggle theme"}
          >
            <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor">
              <path d="M21 14A10 10 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z" />
            </svg>
          </button>
          <details class="locale">
            <summary>
              {tr ? "🇹🇷" : "🇬🇧"} <span>{tr ? "Türkçe" : "English"}</span> ﹀
            </summary>
            <div>
              <a href={local + "/"}>🇬🇧 English</a>
              <a href={"/tr" + local + "/"}>🇹🇷 Türkçe</a>
            </div>
          </details>
          <a aria-label="GitHub" class="git" href={repo}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 .6a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.3c-3.4.7-4.1-1.4-4.1-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.3 1.8 1.3 1.1 1.9 2.9 1.4 3.6 1 .1-.8.4-1.4.8-1.7-2.7-.3-5.5-1.4-5.5-6 0-1.3.5-2.4 1.3-3.2-.1-.3-.6-1.6.1-3.3 0 0 1-.3 3.3 1.2a12 12 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.7.2 3 .1 3.3.8.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.7-5.5 6 .5.4.9 1.2.9 2.4v3.2c0 .3.2.7.8.6A12 12 0 0 0 12 .6" />
            </svg>
            GitHub
          </a>
          <details class="mobileMenu">
            <summary aria-label={tr ? "Menü" : "Menu"}>
              <svg
                viewBox="0 0 24 24"
                width="24"
                height="24"
                stroke="currentColor"
                stroke-width="1.7"
              >
                <path d="M2 7h20M2 17h20" />
              </svg>
            </summary>
            <div>
              <a href={base + "/docs/"}>{tr ? "Belgeler" : "Documentation"}</a>
              <a href={base + "/docs/cli/"}>CLI</a>
              <a href={base + "/docs/live/"}>
                {tr ? "Canlı uygulamalar" : "Live applications"}
              </a>
              <a href={base + "/docs/benchmarks/"}>
                {tr ? "Ölçümler" : "Benchmarks"}
              </a>
              <a href={repo}>GitHub ↗</a>
            </div>
          </details>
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
      <div class="margins" aria-hidden="true">
        {["shell", "pointer", "branch", "bolt", "code", "box"].map((shape) => (
          <canvas width="120" height="120" data-sprite={shape} />
        ))}
      </div>
      {children}
      <footer>
        <div class="wrap bottomLinks">
          <div>
            <a class="brand" href={base + "/"}>
              <img src="/mark.svg" alt="" />
              Ruxt
            </a>
            <p>
              {tr
                ? "Rust, TypeScript ve JavaScript için web çatısı."
                : "A web framework for Rust, TypeScript and JavaScript."}
            </p>
          </div>
          <div>
            <b>{tr ? "Başlangıç" : "Get started"}</b>
            <a href={base + "/docs/"}>{tr ? "Kurulum" : "Quickstart"}</a>
            <a href={base + "/docs/cli/"}>CLI</a>
            <a href={base + "/docs/deploy/"}>
              {tr ? "Yayınlama" : "Deployment"}
            </a>
          </div>
          <div>
            <b>{tr ? "Kaynaklar" : "Resources"}</b>
            <a href={repo}>GitHub ↗</a>
            <a href={repo + "/releases"}>{tr ? "Sürümler" : "Releases"} ↗</a>
            <a href={base + "/docs/security/"}>
              {tr ? "Güvenlik" : "Security"}
            </a>
          </div>
        </div>
        <div class="wrap bar">
          <small>v{version} · Apache-2.0</small>
          <a href={base + "/support/"}>{tr ? "Destek" : "Support"}</a>
          <a href={base + "/privacy/"}>{tr ? "Gizlilik" : "Privacy"}</a>
          <a href={repo + "/tree/main/website"}>
            {tr ? "Ruxt ile yapıldı" : "Built with Ruxt"} ↗
          </a>
        </div>
        <a
          class="wrap signature"
          href={base + "/"}
          aria-label={tr ? "Ruxt ana sayfa" : "Ruxt home"}
        >
          <svg viewBox="0 0 423 100" aria-hidden="true" fill="currentColor">
            <path
              fill="var(--action)"
              transform="translate(-4 -10) scale(3.8)"
              d="M1 28 15 3h9L10 28zm13 0 8-14 9 14h-8l-1-3-2 3z"
            />
            <path
              fill-rule="evenodd"
              d="M134 98V2h43c22 0 35 12 35 32 0 14-7 24-20 29l23 35h-25l-20-32h-14v32zm22-50h20c9 0 14-5 14-14s-5-14-14-14h-20z"
            />
            <path d="M218 27h21v40q0 15 13 15c10 0 16-7 16-19V27h21v71h-20V87q-7 13-24 13-27 0-27-29zM295 27h24l13 21 13-21h23l-24 35 25 36h-24l-14-22-14 22h-23l25-36zM384 7h21v20h18v17h-18v28q0 9 9 9h9v17h-14q-25 0-25-24V44h-11V27h11z" />
          </svg>
        </a>
      </footer>
    </>
  );
}
