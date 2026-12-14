export const repo = "https://github.com/hacimertgokhan/ruxt";
export const version = "0.5.0";
export const install = `cargo install --git ${repo} --tag v${version} --locked ruxt-web`;
export const examples = [
  [
    "TypeScript",
    "app/posts/[slug]/page.tsx",
    `type Props = { params: { slug: string } };

export default function Post({ params }: Props) {
  return <article>
    <h1>{params.slug}</h1>
  </article>;
}`,
  ],
  [
    "JavaScript",
    "app/api/posts/[slug]/route.js",
    `export function GET({ params }) {
  return {
    slug: params.slug,
    published: true
  };
}`,
  ],
  [
    "Rust",
    "src/main.rs",
    `use ruxt::ui::{article, h1, page};

fn main() {
    let post = article().child(h1().text("Hello"));
    let view = page("Journal", post);
    println!("{}", view.0);
}`,
  ],
];
export const metrics = [
  ["Static page", "123 ns", "131 ns"],
  ["TSX page + JSX layout", "476.15 µs", "663.05 µs"],
  ["TypeScript API + JS middleware", "312.58 µs", "525.68 µs"],
];
export function chapters(tr: boolean) {
  const t = (en: string, turkish: string) => (tr ? turkish : en);
  return [
    [
      "",
      t("Quickstart", "Hızlı başlangıç"),
      t(
        "Go from an empty directory to a running TypeScript app.",
        "Boş bir dizinden çalışan bir TypeScript uygulamasına geç.",
      ),
      [
        t("Install the CLI", "CLI kurulumu"),
        t(
          "Install stable Rust, Cargo and a C compiler. Cargo builds the embedded QuickJS engine on the first install. The package is ruxt-web and the command is ruxt.",
          "Kararlı Rust, Cargo ve bir C derleyicisi kur. Cargo ilk kurulumda QuickJS motorunu derler. Paket adı ruxt-web, komut adı ruxt.",
        ),
        install,
      ],
      [
        t("Start a project", "Proje başlat"),
        t(
          "Run these commands from the parent directory. Open http://127.0.0.1:3000 and edit journal/app/page.tsx. Save to reload the preview.",
          "Üst dizinde komutları çalıştır. http://127.0.0.1:3000 adresini aç ve journal/app/page.tsx dosyasını düzenle. Kaydedince önizleme yenilenir.",
        ),
        "ruxt new journal --ts\nruxt dev journal",
      ],
      [
        t("Check the result", "Sonucu kontrol et"),
        t(
          "In another terminal, request the starter API. The JSON response should contain the slug hello. Use --js instead of --ts for JSX.",
          "Başka bir terminalde API’ye istek gönder. JSON yanıtında hello değerini görmelisin. JSX için --ts yerine --js kullan.",
        ),
        "curl http://127.0.0.1:3000/api/posts/hello",
      ],
    ],
    [
      "routing",
      t("File routing", "Dosya rotaları"),
      t(
        "The directory tree under app/ defines the public URL space.",
        "app/ altındaki dizin yapısı adresleri belirler.",
      ),
      [
        t("Dynamic pages", "Dinamik sayfalar"),
        t(
          "Save this as app/posts/[slug]/page.tsx. A visit to /posts/hello passes hello to the component. JSX escapes text before rendering.",
          "app/posts/[slug]/page.tsx olarak kaydet. /posts/hello isteği bileşene hello değerini taşır. JSX metni güvenli biçimde işler.",
        ),
        examples[0][2],
      ],
      [
        t("Groups and nested paths", "Gruplar ve iç içe yollar"),
        t(
          "Parentheses group files without adding a URL segment. A catch-all captures one or more segments. Inspect the resulting routes with ruxt routes journal.",
          "Parantez içindeki grup adrese eklenmez. Üç nokta bir veya daha fazla parçayı yakalar. Rotaları ruxt routes journal ile incele.",
        ),
        "app/(news)/posts/[slug]/page.tsx   → /posts/hello\napp/docs/[...path]/page.tsx       → /docs/api/users",
      ],
    ],
    [
      "rendering",
      t("Rendering & layouts", "Sunucu ve düzenler"),
      t(
        "Compose pages on the server with TypeScript or JavaScript.",
        "TypeScript veya JavaScript ile sayfaları sunucuda oluştur.",
      ),
      [
        t("Wrap a page", "Ortak düzen"),
        t(
          "Put the following in app/layout.jsx. Ruxt applies the closest layout first, then wraps it with its parents. Use explicit extensions in relative imports.",
          "app/layout.jsx içine ekle. Ruxt en yakın düzenden başlayarak üst düzenlere ilerler. Göreli içe aktarmalarda uzantıyı yaz.",
        ),
        "export default function Layout({ children }) {\n  return <section>{children}</section>;\n}",
      ],
      [
        t("Runtime limits", "Çalışma sınırları"),
        t(
          "Oxc transforms TSX and QuickJS runs the result. Run tsc separately to check types. Browser globals, network access, timers and Node APIs are unavailable in server components.",
          "Oxc TSX kodunu dönüştürür, QuickJS çalıştırır. Türleri tsc ile denetle. Sunucu bileşenlerinde tarayıcı nesneleri, ağ, zamanlayıcılar ve Node API’leri yoktur.",
        ),
      ],
    ],
    [
      "live",
      t("SSR, CSR & SSE", "SSR, CSR ve SSE"),
      t(
        "Create a Rust server with a TSX dashboard that updates once a second.",
        "Her saniye güncellenen TSX panelli bir Rust sunucusu oluştur.",
      ),
      [
        t("Start a live project", "Canlı proje başlat"),
        t(
          "Use the CLI to create a local Git repository on main. The live template includes a native Rust endpoint. Start it with Cargo and open http://127.0.0.1:3000.",
          "CLI ile main dalında yerel Git deposu oluştur. Canlı şablon Rust uç noktası içerir. Cargo ile başlat ve http://127.0.0.1:3000 adresini aç.",
        ),
        "ruxt new monitor --live --git\ncd monitor\ncargo run",
      ],
      [
        t("Server rendering", "Sunucu tarafı"),
        t(
          "The server returns the initial page before JavaScript runs. In app/page.tsx, opt into a browser module with client set to true.",
          "Sunucu ilk sayfayı JavaScript çalışmadan gönderir. Tarayıcı modülünü app/page.tsx içinde client ile etkinleştir.",
        ),
        `export const client = true;
export default function Page() {
  return <output id="uptime">Waiting for data</output>;
}`,
      ],
      [
        t("Client rendering", "Tarayıcı tarafı"),
        t(
          "Ruxt loads public/client.js as a same-origin ES module. Render into the DOM explicitly. Never insert untrusted data as HTML. This example uses the native /events endpoint.",
          "Ruxt public/client.js dosyasını aynı kaynaktan ES modülü olarak yükler. DOM’u kendin güncelle. Güvenilmeyen veriyi HTML olarak ekleme. Örnek yerel /events yolunu kullanır.",
        ),
        `const feed = new EventSource("/events");
feed.onmessage = ({ data }) => {
  const { uptime } = JSON.parse(data);
  document.querySelector("#uptime").textContent = uptime;
};
window.addEventListener("pagehide", () => feed.close());`,
      ],
      [
        t("Server-sent events", "Sunucudan olaylar"),
        t(
          "Create one EventHub per audience and authorize the subscriber before calling subscribe. The example streams only public uptime. Each hub allows 128 subscribers, 64 buffered events and 16 KiB per JSON message. Slow consumers disconnect. Events are not replayed. Static exports need a separate server for /events.",
          "Her izleyici grubu için ayrı EventHub oluştur. subscribe çağrısından önce yetkiyi doğrula. Örnek yalnızca genel çalışma süresini yayınlar. Sınırlar 128 abone, 64 olay ve ileti başına 16 KiB. Yavaş istemciler ayrılır, geçmiş olaylar aktarılmaz. Statik çıktıda /events için ayrı sunucu gerekir.",
        ),
        "curl -N http://127.0.0.1:3000/events",
      ],
    ],
    [
      "api",
      t("API routes", "API rotaları"),
      t(
        "Return JSON from named HTTP handlers.",
        "HTTP işleyicilerinden JSON döndür.",
      ),
      [
        "GET /api/posts/hello",
        t(
          "Create app/api/posts/[slug]/route.js in a fresh project. Keep only one module per route. HEAD uses the GET handler.",
          "Yeni projede app/api/posts/[slug]/route.js oluştur. Her rota için tek modül tut. HEAD isteği GET işleyicisini kullanır.",
        ),
        examples[1][2],
      ],
      [
        "POST /api/posts/hello",
        t(
          "Append this handler to the same file. Send application/json and validate request.body before saving data. PUT, PATCH and DELETE are supported too.",
          "Aynı dosyaya ekle. application/json gönder ve kaydetmeden önce request.body değerini doğrula. PUT, PATCH ve DELETE de desteklenir.",
        ),
        "export function POST(request) {\n  request.status = 201;\n  return { received: request.body };\n}",
      ],
    ],
    [
      "packages",
      t("Packages & Rust", "Paketler ve Rust"),
      t(
        "Choose dependencies for the runtime that executes them.",
        "Bağımlılıkları çalıştıkları ortama göre seç.",
      ),
      [
        "npm · Bun · pnpm",
        t(
          "From the app root with a package.json, install a pure JS dependency and esbuild. Use one package manager and commit its lockfile. List approved imports in ruxt.packages.json. Rebundle after updates.",
          "package.json bulunan proje kökünde saf JS paketini ve esbuild’i kur. Tek paket yöneticisi kullan, kilit dosyasını sakla. İzin verilen paketleri ruxt.packages.json içinde belirt. Güncellemeden sonra yeniden paketle.",
        ),
        `npm install --ignore-scripts clsx@2.1.1
npm install --ignore-scripts -D esbuild@0.28.2
echo '["clsx"]' > ruxt.packages.json
ruxt bundle .
# app/page.tsx
# import clsx from "clsx";`,
      ],
      [
        "Cargo",
        t(
          "Create a native Rust app for Axum handlers, database access or other native dependencies. Recompile after edits.",
          "Axum işleyicileri, veritabanı erişimi ve yerel bağımlılıklar için Rust projesi başlat. Değişiklik sonrası tekrar derle.",
        ),
        "ruxt new service --rust\ncd service\ncargo add serde\ncargo run",
      ],
    ],
    [
      "security",
      t("Middleware & security", "Ara katman ve güvenlik"),
      t(
        "Apply access rules before application code runs.",
        "Uygulama kodundan önce erişim kurallarını uygula.",
      ),
      [
        "ruxt.config.json",
        t(
          "Denied paths take precedence. Rules include descendants. Set RUXT_ACCESS_TOKEN to a random secret of at least 32 ASCII characters outside source control and restart. Protected paths stay closed without a valid secret.",
          "Yasak yollar önceliklidir. Kurallar alt yolları kapsar. RUXT_ACCESS_TOKEN için en az 32 ASCII karakterli rastgele bir sırrı depo dışında ayarla ve yeniden başlat. Geçerli sır yoksa korumalı yollar kapalı kalır.",
        ),
        '{\n  "deny": ["/internal"],\n  "protected": ["/api/private"],\n  "staticRoutes": ["/"]\n}',
      ],
      [
        "app/api/middleware.js",
        t(
          "Use scoped hooks for API behavior. Keep user and resource authorization in the application. A shared bearer token cannot distinguish users. Keep HTTPS and edge rate limits enabled.",
          "API davranışını ilgili dizinde tanımla. Kullanıcı ve kaynak yetkilendirmesini uygulamada yönet. Ortak anahtar kullanıcıları ayırt edemez. HTTPS ve istek sınırları etkin kalsın.",
        ),
        `export default function methods(request) {
  if (!["GET", "HEAD", "POST"].includes(request.method)) {
    return { status: 405, body: { error: "Method not allowed" } };
  }
}`,
      ],
    ],
    [
      "deploy",
      t("Deployment", "Yayınlama"),
      t(
        "Choose a server snapshot or a static export.",
        "Sunucu veya statik çıktı seç.",
      ),
      [
        "SSR",
        t(
          "Run behind a TLS reverse proxy on the same machine. The server listens on 127.0.0.1:3000. Restart after changing code or configuration.",
          "Aynı makinede TLS ters vekil arkasında çalıştır. 127.0.0.1:3000 adresinde dinler. Kod veya yapılandırma değişince yeniden başlat.",
        ),
        "ruxt serve journal",
      ],
      [
        t("Static export", "Statik çıktı"),
        t(
          "List public URLs including / in staticRoutes. Publish only journal/dist. Hooks and protected routes cannot be exported. Static hosting does not run API handlers. This site uses the same export process.",
          "staticRoutes listesine / ve genel adresleri ekle. Yalnız journal/dist dizinini yayınla. Korumalı yollar ve ara katmanlar dışa aktarılamaz. Statik barındırma API çalıştırmaz. Bu site de aynı yöntemle üretilir.",
        ),
        "ruxt build journal",
      ],
      [
        t("Preview the artifact", "Çıktıyı önizle"),
        t(
          "Open http://127.0.0.1:4173 to test dist without executing app modules. Check every language and an unknown path. Restart preview after rebuilding.",
          "Uygulama modülleri çalışmadan dist çıktısını http://127.0.0.1:4173 adresinde dene. Dilleri ve geçersiz bir yolu kontrol et. Yeni derlemeden sonra önizlemeyi yeniden başlat.",
        ),
        "ruxt preview journal",
      ],
      [
        t("Publish and roll back", "Yayınla ve geri al"),
        t(
          "Upload only journal/dist as a new release on your static host. Keep the previous release. Compare the public response to the preview. If checks fail, reactivate the previous release in your host’s deployment history.",
          "Statik sunucuda yalnızca journal/dist dizinini yeni sürüm olarak yükle. Önceki sürümü sakla. Canlı yanıtı önizlemeyle karşılaştır. Hata varsa yayın geçmişinden önceki sürümü etkinleştir.",
        ),
        "curl -fsS https://example.com/ | diff journal/dist/index.html -",
      ],
    ],
    [
      "benchmarks",
      t("Benchmarks", "Ölçümler"),
      t(
        "Measure routing and rendering in a preloaded project.",
        "Önceden yüklenen projede rota ve oluşturma süresini ölç.",
      ),
      [
        t("Reproduce the run", "Ölçümü tekrarla"),
        t(
          "From the v0.5.0 repository root on stable Rust, run the optimized benchmark. Reference machine: Apple M4, macOS 26.5, rustc 1.98.0.",
          "v0.5.0 deposunun kökünde kararlı Rust ile ölç. Referans makine Apple M4, macOS 26.5, rustc 1.98.0.",
        ),
        "cargo bench --locked --bench runtime",
      ],
      [
        t("HTTP comparison", "HTTP karşılaştırması"),
        t(
          "Run with Python 3 and Node.js. Each server receives 100 warmups and 2,000 measured requests on one persistent loopback connection. Times include client overhead. Ruxt applies the firewall to both variants. TypeScript includes middleware and a fresh QuickJS runtime. Axum and Node use minimal handlers. This measures one JSON route without TLS or concurrency.",
          "Python 3 ve Node.js ile çalıştır. Her sunucuya kalıcı yerel bağlantıda 100 ısınma ve 2.000 ölçüm isteği gider. İstemci maliyeti dahildir. İki Ruxt yolunda güvenlik duvarı, TypeScript’te ayrıca ara katman ve yeni QuickJS ortamı var. Axum ve Node sade işleyiciler kullanır. Tek JSON rotası ölçülür. TLS ve eşzamanlı trafik yoktur.",
        ),
        "python3 scripts/http_bench.py",
      ],
      [
        t("Reading the results", "Sonuçları okuma"),
        t(
          "Median and p95 cover 31 batch averages. Script batches run 50 calls each, static batches 10,000. The timer excludes TLS, HTTP parsing, network, startup and the firewall. These numbers do not measure browser latency.",
          "Medyan ve p95, 31 grup ortalamasını kapsar. Betik gruplarında 50, statik gruplarda 10.000 çağrı var. Ağ, TLS, HTTP ayrıştırma, başlangıç ve güvenlik duvarı hariçtir. Tarayıcı gecikmesini ölçmez.",
        ),
      ],
    ],
  ] as [string, string, string, ...string[][]][];
}
