import { repo, version } from "./content.ts";

export function Explore({ tr }: { tr: boolean }) {
  const docs = tr ? "/tr/docs/" : "/docs/";
  const groups = [
    [
      tr ? "Geliştirme" : "Development",
      [
        [
          "devkit",
          tr ? "Bileşenler ve testler" : "Components and testing",
          "M3 3h8v8H3zM14 14h7v7h-7zM17 3v8m-4-4h8M3 17h8",
        ],
        [
          "routing",
          tr ? "Dosya rotaları" : "File routing",
          "M5 3v12a4 4 0 0 0 4 4h11m-15-9h15m-4-4 4 4-4 4",
        ],
        [
          "rendering",
          tr ? "Sayfa oluşturma" : "Rendering",
          "M3 6h18v14H3zM3 10h18m-12 0v10",
        ],
        [
          "api",
          tr ? "API rotaları" : "API routes",
          "m7 6-5 6 5 6m10-12 5 6-5 6m-3-15-4 18",
        ],
        [
          "live",
          tr ? "Canlı uygulamalar" : "Live applications",
          "M2 12h5l3-8 4 16 3-8h5",
        ],
      ],
    ],
    [
      tr ? "Kaynaklar" : "Resources",
      [
        [
          "examples",
          tr ? "Çalışan örnekler" : "Example projects",
          "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
        ],
        ["cli", tr ? "CLI komutları" : "CLI reference", "m4 6 6 6-6 6m9 0h7"],
        [
          "security",
          tr ? "Güvenlik" : "Security",
          "M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6",
        ],
        [
          "agents",
          tr ? "Agent erişimi" : "Agent discovery",
          "M4 6h16v13H4zM12 3v3M9 11v2m6-2v2M2 10v5m20-5v5",
        ],
        [
          "operations",
          tr ? "Blue-green ve canlı yenileme" : "Blue-green and live reload",
          "M12 16V3m-6 6 6-6 6 6M3 15v6h18v-6",
        ],
      ],
    ],
  ] as [string, string[][]][];
  return (
    <div class="explorer">
      <div class="wrap exploreGrid">
        {groups.map(([title, items]) => (
          <div class="exploreGroup">
            <strong>{title}</strong>
            {items.map(([key, label, icon]) => (
              <a href={docs + key + "/"}>
                <svg
                  viewBox="0 0 24 24"
                  width="19"
                  height="19"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d={icon} />
                </svg>
                {label}
              </a>
            ))}
          </div>
        ))}
        <a class="featureApp" href={docs + "apps/"}>
          <img src="/targets.svg" alt="" width="400" height="160" />
          <strong>
            {tr ? "Masaüstü ve mobil" : "Desktop and mobile"} <span>↗</span>
          </strong>
          <span>
            {tr
              ? "Tauri 2 ile ilk uygulamanı paketle."
              : "Package your first app with Tauri 2."}
          </span>
        </a>
      </div>
      <div class="wrap exploreFoot">
        <a href={docs}>{tr ? "Tüm belgeler" : "All documentation"}</a>
        <a href={docs + "benchmarks/"}>{tr ? "Ölçümler" : "Benchmarks"}</a>
        <a href={repo + "/releases/tag/v" + version}>
          v{version} {tr ? "sürüm notları" : "release notes"} ↗
        </a>
      </div>
    </div>
  );
}
