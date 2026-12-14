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
        t("Install Ruxt", "Ruxt kurulumu"),
        t(
          "Choose one installer. The first three commands install the same CLI from ruxt.tech and require Node.js 18 or later. Choose Cargo to build the pinned Rust release directly.",
          "Tek bir kurulum yöntemi seç. İlk üç komut aynı CLI paketini ruxt.tech üzerinden kurar ve Node.js 18 veya üstünü gerektirir. Rust sürümünü doğrudan derlemek için Cargo seç.",
        ),
      ],
      [
        t("Verify your environment", "Ortamı kontrol et"),
        t(
          "Expect ruxt 0.5.0. If the command is missing, reopen the terminal and check the global bin directory of your package manager. For Cargo, include ~/.cargo/bin in PATH.",
          "ruxt 0.5.0 görmelisin. Komut bulunamazsa terminali yeniden aç ve paket yöneticinin bin dizinini kontrol et. Cargo için ~/.cargo/bin PATH içinde olmalı.",
        ),
        "ruxt --version",
      ],
      [
        t("Create the journal", "Günlük projesini oluştur"),
        t(
          "Run these commands in a directory where journal does not exist. The CLI creates a TypeScript project and an empty local Git repository. Omit --git if Git is unavailable. Keep the server running.",
          "journal klasörünün olmadığı dizinde çalıştır. CLI bir TypeScript projesi ve boş Git deposu oluşturur. Git yoksa --git kullanma. Sunucuyu açık bırak.",
        ),
        "ruxt new journal --ts --git\nruxt dev journal",
      ],
      [
        t("Find your files", "Dosyaları tanı"),
        t(
          "Open http://127.0.0.1:3000. You should see Ruxt journal. Each page.tsx produces HTML and each route.ts handles API requests. Only public assets belong in public/.",
          "http://127.0.0.1:3000 adresini aç. Ruxt journal yazısını görmelisin. page.tsx sayfa oluşturur, route.ts API isteklerini işler. public/ içine yalnızca herkese açık dosyaları koy.",
        ),
        `journal/
├── app/
│   ├── layout.jsx
│   ├── page.tsx
│   ├── posts/[slug]/page.tsx
│   └── api/posts/[slug]/route.ts
├── public/style.css
└── ruxt.config.json`,
      ],
      [
        t("Build a first page", "İlk sayfayı yaz"),
        t(
          "Replace journal/app/page.tsx with the component below. Save the file and follow the new link. The existing post page reads the slug from the URL. The reader query sets the greeting.",
          "journal/app/page.tsx içeriğini aşağıdaki bileşenle değiştir. Kaydet ve bağlantıyı aç. Yazı sayfası slug değerini adresten, karşılama adını reader parametresinden alır.",
        ),
        `export const title = "Field notes";
export default function Home() {
  const slug = "first-post";
  return <main>
    <h1>Field notes</h1>
    <a href={\`/posts/\${slug}?reader=Alex\`}>
      Read my first post
    </a>
  </main>;
}`,
      ],
      [
        t("Read the same data as JSON", "Aynı veriyi JSON olarak oku"),
        t(
          'In another terminal, request the API. Expect {"slug":"first-post"}. Change the final segment to compare the returned value against the page.',
          'Başka terminalde API’yi çağır. {"slug":"first-post"} yanıtını bekle. Adresin son kısmını değiştirerek cevabı sayfayla karşılaştır.',
        ),
        "curl http://127.0.0.1:3000/api/posts/first-post",
      ],
      [
        t("Choose how to ship", "Yayın şeklini seç"),
        t(
          "This project uses a dynamic page and an API, so stop dev with Ctrl+C and run the server below. A static export would only contain the explicitly selected pages. See Deployment for the preview and rollback workflow.",
          "Dinamik sayfa ve API kullandığın için Ctrl+C ile geliştirme sunucusunu durdur ve aşağıdaki komutu çalıştır. Statik çıktı yalnızca belirtilen sayfaları içerir. Önizleme ve geri dönüş için Yayınlama bölümüne bak.",
        ),
        "ruxt routes journal\nruxt serve journal",
      ],
    ],
    [
      "cli",
      t("CLI reference", "CLI komutları"),
      t(
        "Run commands from the directory containing journal. Only the new command creates a project.",
        "journal dizininin bulunduğu üst dizinde çalıştır. Yalnızca new komutu proje oluşturur.",
      ),
      [
        t("Select a template", "Şablon seç"),
        t(
          "Select one command. TypeScript is the default. --git creates a local main branch with no commits or remote. Existing directories are never replaced.",
          "Tek komut seç. Varsayılan TypeScript. --git uzak depo ve commit olmadan yerel main dalı açar. Mevcut dizinin üzerine yazılmaz.",
        ),
        "ruxt new journal --ts --git\nruxt new journal --js --git\nruxt new journal --rust --git\nruxt new journal --live --git",
      ],
      [
        t("Develop locally", "Yerelde geliştir"),
        t(
          "For TS and JS, inspect the route map then open localhost:3000. Dev reloads changes. Restart after editing policy. For Rust or Live run cd journal followed by cargo run.",
          "TS ve JS için rota listesini incele, localhost:3000 adresini aç. Politika değişiminden sonra yeniden başlat. Rust ve Live için cd journal ve cargo run kullan.",
        ),
        "ruxt routes journal\nruxt dev journal",
      ],
      [
        t("Prepare dependencies", "Bağımlılıkları hazırla"),
        t(
          "Run after changing approved imports. The bundle is read at server startup. It is not sent to the browser.",
          "Onaylı paketler değiştiğinde çalıştır. Sunucu başlangıçta paketi okur, tarayıcıya göndermez.",
        ),
        "ruxt bundle journal",
      ],
      [
        t("Static or dynamic", "Statik veya dinamik"),
        t(
          "Build and preview static files on port 4173. Use ruxt serve journal on port 3000 when you need dynamic TS pages or APIs. Preview does not run those handlers.",
          "Statik çıktıyı 4173 portunda dene. Dinamik TS sayfaları ve API için 3000 portunda ruxt serve journal kullan. Önizleme bu işleyicileri çalıştırmaz.",
        ),
        "ruxt build journal\nruxt preview journal",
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
        t("Render in the browser", "Tarayıcıda oluştur"),
        t(
          "Add this export above the default component in journal/app/page.tsx. Only opted-in pages request the local module. Keep your server component intact.",
          "journal/app/page.tsx içindeki ana bileşenin üstüne ekle. İstemci kodu yalnızca seçilen sayfalarda yüklenir. Sunucu bileşenini koru.",
        ),
        "export const client = true;",
      ],
      [
        t("Load data after navigation", "Sayfa açıldığında veri al"),
        t(
          "Create journal/public/client.js with the code below. Start ruxt dev journal. The browser adds the API result below the heading. With JavaScript disabled, the original article link still works.",
          "journal/public/client.js dosyasını oluştur. ruxt dev journal çalıştır. Tarayıcı başlık altına API yanıtını ekler. JavaScript kapalıyken ilk yazının bağlantısı çalışmaya devam eder.",
        ),
        `const line = document.createElement("p");
document.querySelector("main").append(line);
try {
  const response = await fetch("/api/posts/first-post");
  if (!response.ok) throw new Error("Request failed");
  const post = await response.json();
  line.textContent = "Latest post: " + post.slug;
} catch {
  line.textContent = "Posts unavailable";
}`,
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
        "GET /api/posts/first-post",
        t(
          "Replace journal/app/api/posts/[slug]/route.ts with this handler. The route parameter is a string. HEAD uses GET and omits the body.",
          "journal/app/api/posts/[slug]/route.ts içeriğini bu işleyiciyle değiştir. Parametre bir metindir. HEAD, GET işleyicisini kullanır ve gövde göndermez.",
        ),
        `type Input = { params: { slug: string }; body: unknown; status: number };
export function GET({ params }: Input) {
  return { slug: params.slug };
}`,
      ],
      [
        "POST /api/posts/first-post",
        t(
          "Append a POST handler to the same file. The handler validates the title and returns a preview. It does not persist data.",
          "Aynı dosyaya POST işleyicisini ekle. Başlığı doğrular ve önizleme döndürür. Veriyi kaydetmez.",
        ),
        `export function POST(request: Input) {
  const data = request.body;
  if (!data || typeof data !== "object" ||
      !("title" in data) || typeof data.title !== "string" ||
      !data.title.trim() || data.title.length > 140) {
    request.status = 400;
    return { error: "Invalid title" };
  }
  return { slug: request.params.slug, title: data.title.trim() };
}`,
      ],
      [
        t("Test both outcomes", "İki sonucu da dene"),
        t(
          "The first request returns HTTP 200 and the second returns HTTP 400. The firewall requires application/json for nonempty request bodies.",
          "İlk istek HTTP 200, ikincisi HTTP 400 döndürür. Dolu istek gövdelerinde application/json gerekir.",
        ),
        `url=http://127.0.0.1:3000/api/posts/first-post
curl -i "$url" -H 'Content-Type: application/json' -d '{"title":"Hello"}'
curl -i "$url" -H 'Content-Type: application/json' -d '{}'`,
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
        "npm · bun · pnpm",
        t(
          "From the app root with a package.json, install a pure JS dependency and esbuild. Use one package manager and commit its lockfile. List approved imports in ruxt.packages.json. Rebundle after updates.",
          "package.json bulunan proje kökünde saf JS paketini ve esbuild’i kur. Tek paket yöneticisi kullan, kilit dosyasını sakla. İzin verilen paketleri ruxt.packages.json içinde belirt. Güncellemeden sonra yeniden paketle.",
        ),
        `cd journal
npm init -y
npm install --ignore-scripts clsx@2.1.1
npm install --ignore-scripts -D esbuild@0.28.2
echo '["clsx"]' > ruxt.packages.json
ruxt bundle .
ruxt dev .`,
      ],
      [
        t("Use the package", "Paketi kullan"),
        t(
          "Replace app/page.tsx in journal. The class name is computed by clsx on the server. If you use bun or pnpm, substitute bun add or pnpm add for npm install and use the same dependency versions.",
          "journal içinde app/page.tsx dosyasını değiştir. Sınıf adı sunucuda clsx ile hesaplanır. bun veya pnpm için npm install yerine bun add veya pnpm add kullan ve sürümleri aynı tut.",
        ),
        `import clsx from "clsx";
export default function Home() {
  return <main className={clsx("journal", "ready")}>
    <h1>Field notes</h1>
  </main>;
}`,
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
        "Compare tail latency, successful throughput and rejected requests on one Apple M4.",
        "Apple M4 üzerinde gecikme, başarılı işlem hızı ve reddedilen istekleri karşılaştır.",
      ),
      [
        t("Load explorer", "Yük testi"),
        t(
          "Choose a workload and concurrent clients. Latencies are microseconds. Rates and percentiles show the median of three trial values. Counts and failure rates cover all three trials.",
          "İş yükünü ve eşzamanlı istemci sayısını seç. Süreler mikrosaniye cinsindendir. Hız ve yüzdelik değerler üç turun medyanıdır. Hatalar ve oranlar üç turun toplamından hesaplanır.",
        ),
      ],
      [
        t("Where requests fail", "İstekler nerede reddediliyor?"),
        t(
          "With 32 clients, 68.32% of TSX page requests returned 503. The script dispatcher accepts eight concurrent jobs and rejects excess work. The native handler served the same HTML without errors in these trials. At eight clients, the TSX route returned no 503s.",
          "32 istemcide TSX sayfasına giden isteklerin %68,32’si 503 aldı. Betik katmanı sekiz eşzamanlı iş kabul eder. Rust rotası aynı HTML’i bu testte hatasız sundu. Sekiz istemcide TSX rotasında 503 görülmedi.",
        ),
      ],
      [
        t("Run the full suite", "Tüm testleri çalıştır"),
        t(
          "From the main branch with stable Rust, Go, Node and Python 3, run the commands below. Each HTTP worker warms up with 20 requests and measures 1.5 seconds per trial. A local Go driver checks exact response bytes over HTTP/1.1. This test excludes TLS, storage and public network latency. SSE measures publication to receipt, without testing reconnects.",
          "main dalında kararlı Rust, Go, Node ve Python 3 ile çalıştır. Her HTTP istemcisi 20 ısınma isteği ve tur başına 1,5 saniye ölçüm yapar. Go istemcisi yanıtları yerel HTTP/1.1 üzerinden bayt düzeyinde kontrol eder. TLS, disk ve internet gecikmesi hariçtir. SSE yayından alıma süreyi ölçer. Yeniden bağlanma ölçülmez.",
        ),
        "python3 scripts/load/run.py --smoke\npython3 scripts/load/run.py",
      ],
      [
        t("In-process runtime", "Süreç içi ölçüm"),
        t(
          "From the v0.5.0 repository root on stable Rust, run the optimized benchmark. Reference machine: Apple M4, macOS 26.5, rustc 1.98.0.",
          "v0.5.0 deposunun kökünde kararlı Rust ile ölç. Referans makine Apple M4, macOS 26.5, rustc 1.98.0.",
        ),
        "cargo bench --locked --bench runtime",
      ],
      [
        t("Single-client baseline", "Tek istemci referansı"),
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
