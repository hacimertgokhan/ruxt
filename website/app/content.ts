export const repo = "https://github.com/hacimertgokhan/ruxt";
export const version = "0.7.0";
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
          "Choose one installer. The first three commands install the same CLI from GitHub Releases and require Node.js 18 or later. Choose Cargo to build the pinned Rust release directly.",
          "Tek bir kurulum yöntemi seç. İlk üç komut aynı CLI paketini GitHub Releases üzerinden kurar ve Node.js 18 veya üstünü gerektirir. Rust sürümünü doğrudan derlemek için Cargo seç.",
        ),
      ],
      [
        t("Verify your environment", "Ortamı kontrol et"),
        t(
          "Expect ruxt 0.7.0. If the command is missing, reopen the terminal and check the global bin directory of your package manager. For Cargo, include ~/.cargo/bin in PATH.",
          "ruxt 0.7.0 görmelisin. Komut bulunamazsa terminali yeniden aç ve paket yöneticinin bin dizinini kontrol et. Cargo için ~/.cargo/bin PATH içinde olmalı.",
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
      [
        t("Desktop and mobile preview", "Masaüstü ve mobil önizleme"),
        t(
          "Install Tauri CLI 2 and the platform SDKs. Use your own identifier. Devices embed the static export. Host APIs separately. Run ruxt app --help for build options.",
          "Tauri CLI 2 ve platform SDK’larını kur. Kendine ait bir kimlik kullan. Cihaza statik çıktı paketlenir. API’leri ayrı sunucuda çalıştır. Derleme seçenekleri için ruxt app --help komutunu kullan.",
        ),
        "ruxt new notes --app\nruxt app init notes com.example.notes\nruxt app desktop dev notes",
      ],
    ],
    [
      "examples",
      t("Example sites", "Örnek siteler"),
      t(
        "Build a four-page TSX journal and a playable JavaScript synthesizer. Inspect the files, change a route and verify a production export.",
        "Dört sayfalı bir TSX günlüğü ve JavaScript ile çalınabilen bir sentezleyici derle. Dosyaları incele, bir rota değiştir ve yayın çıktısını doğrula.",
      ),
      [
        t("Get the source", "Kaynak kodu indir"),
        t(
          "Install stable Rust, Cargo, Git and a C compiler. Run these commands from an empty working directory. The first build compiles QuickJS. All later commands assume the repository root and use its locked dependencies.",
          "Kararlı Rust, Cargo, Git ve bir C derleyicisi kur. Boş bir çalışma dizininde başla. İlk derleme QuickJS’i derler. Diğer komutları depo kökünde çalıştır. Kilit dosyası bağımlılık sürümlerini sabitler.",
        ),
        "git clone --depth 1 https://github.com/hacimertgokhan/ruxt.git\ncd ruxt\ncargo build --locked\ncargo run --locked -- build examples/atlas\ncargo run --locked -- preview examples/atlas",
      ],
      [
        t("Follow a page through Field Atlas", "Field Atlas sayfa akışı"),
        t(
          "Open http://127.0.0.1:4173/notes/ridge/. The page imports a shared Note component, which looks up a slug in app/notes.ts. The parent layout adds the header and footer. Inspect dist/notes/ridge/index.html with JavaScript disabled. The text and next link are already present.",
          "http://127.0.0.1:4173/notes/ridge/ adresini aç. Sayfa, app/notes.ts içinde kısa adla arama yapan ortak Note bileşenini kullanır. Üst şablon başlığı ve alt bilgiyi ekler. JavaScript kapalıyken dist/notes/ridge/index.html dosyasını incele. Metin ve sonraki sayfa bağlantısı hazırdır.",
        ),
        'curl -fsS http://127.0.0.1:4173/notes/ridge/ | grep "The high ridge"',
      ],
      [
        t("Add a fourth note", "Dördüncü notu ekle"),
        t(
          "Stop preview. Append an object with slug, title, time, text and detail to app/notes.ts. Use lake as the slug. Add public/lake.svg and create app/notes/lake/page.tsx as shown below. Append /notes/lake to staticRoutes in ruxt.config.json. Build again and restart preview. Check both the link from the dune and the return link to the ridge.",
          "Önizlemeyi durdur. app/notes.ts dizisine slug, title, time, text ve detail alanlarını içeren bir kayıt ekle. Kısa adı lake olsun. public/lake.svg dosyasını ve aşağıdaki app/notes/lake/page.tsx sayfasını ekle. ruxt.config.json içindeki staticRoutes listesine /notes/lake ekle. Tekrar derleyip önizlemeyi başlat. Kum tepesinden göle ve gölden sırta geçişi kontrol et.",
        ),
        'import Note from "../note.tsx";\nexport const title = "The lake | Field Atlas";\nexport default function Page() {\n  return <Note slug="lake" />;\n}',
      ],
      [
        t("Play Tones", "Tones ile ses üret"),
        t(
          "Stop the previous preview with Ctrl+C. Open the new preview and press A for C4 at 262 Hz. Switch from sine to triangle and play again. The page supplies the keys in HTML. The client export loads public/client.js, which creates an audio context after user input. No microphone or external audio files are used.",
          "Önceki önizlemeyi Ctrl+C ile kapat. Yeni önizlemede A tuşuna bas ve C4 için 262 Hz değerini gör. Sinüs yerine üçgen dalga seçip tekrar çal. Tuşlar HTML içinde gelir. client bildirimi public/client.js dosyasını yükler. Ses bağlamı ilk etkileşimde oluşur. Mikrofon veya harici ses dosyası kullanılmaz.",
        ),
        "cargo run --locked -- build examples/tones\ncargo run --locked -- preview examples/tones",
      ],
      [
        t("Check before publishing", "Yayın öncesi doğrulama"),
        t(
          "Run the check with Python 3.11 or later. It builds both sites twice in temporary directories, compares SHA-256 digests and checks internal links and assets. Publish the contents of one dist directory at the host root. A subdirectory mount requires rewriting root-relative links, including styles and scripts.",
          "Python 3.11 veya üstüyle denetimi çalıştır. İki site geçici dizinlerde ikişer defa derlenir. SHA-256 özetleri, iç bağlantılar ve varlıklar kontrol edilir. Bir dist dizininin içeriğini alan adı köküne yükle. Alt dizinde yayın için stil ve betikler dahil köke göre verilen yolları güncelle.",
        ),
        "python3 scripts/site_bench.py --check",
      ],
      [
        t("Troubleshoot missing pages", "Eksik sayfaları teşhis et"),
        t(
          "If build rejects a guarded or non-static page, inspect its parent middleware and route name. A [slug] handler needs a running server. For public static content create a concrete page per slug. Keep protected routes on serve. If preview still shows old content after a build, restart it to reload its snapshot.",
          "Derleme korumalı veya dinamik bir sayfayı reddederse üst dizindeki ara katmanı ve rota adını incele. [slug] rotası çalışan sunucu gerektirir. Statik içerikte her kısa ad için ayrı bir sayfa oluştur. Korumalı rotaları serve ile sun. Yeni derlemeden sonra eski içerik görüyorsan önizlemeyi yeniden başlat.",
        ),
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
      [
        t("Package an app", "Uygulamayı paketle"),
        t(
          "Use --app for an offline starter. Run app init once for a static project. Then choose desktop, android or ios and pass extra Tauri options after --.",
          "Çevrimdışı şablon için --app kullan. Statik projede app init komutunu bir kez çalıştır. Ardından desktop, android veya ios seç. Ek Tauri seçeneklerini -- sonrasına yaz.",
        ),
        "ruxt new notes --app\nruxt app init notes com.example.notes\nruxt app --help",
      ],
      [
        t("Watch and validate", "İzle ve doğrula"),
        t(
          "Check public routes before deploying. Live mode keeps the last working snapshot when a save fails. Use --no-reload to keep open forms intact.",
          "Dağıtımdan önce açık rotaları denetle. Live modu, hatalı kayıtta son çalışan sürümü korur. Açık formların yenilenmemesi için --no-reload kullan.",
        ),
        "ruxt check journal\nruxt live journal --interval-ms 1000",
      ],
      [
        t("Deploy and roll back", "Yayınla ve geri al"),
        t(
          "Prepare a private server directory and select its name. Start one blue-green process. Use promote and rollback in another terminal while it runs.",
          "Özel sunucu dizinini oluştur ve adını seç. Tek bir blue-green süreci başlat. Çalışırken promote ve rollback komutlarını başka terminalden kullan.",
        ),
        "ruxt build journal --server releases/blue\nruxt promote releases blue\nruxt blue-green releases",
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
      "apps",
      t("Desktop and mobile", "Masaüstü ve mobil"),
      t(
        "Package a Ruxt site with Tauri 2. This experimental workflow bundles the static pages and browser assets in a local WebView.",
        "Ruxt siteni Tauri 2 ile paketle. Bu deneysel özellik, statik sayfaları ve tarayıcı dosyalarını cihazdaki WebView içinde çalıştırır.",
      ),
      [
        t("Install the tools", "Araçları kur"),
        t(
          "Start with Ruxt 0.7.0, stable Rust and the system tools for your target. Install the Tauri CLI once. You can also point RUXT_TAURI_CLI to an absolute path for an existing Tauri 2 executable.",
          "Ruxt 0.7.0, kararlı Rust ve hedef platformun sistem araçlarıyla başla. Tauri CLI’ı bir kez kur. Mevcut bir Tauri 2 çalıştırılabilir dosyasının tam yolunu RUXT_TAURI_CLI ile de belirtebilirsin.",
        ),
        "cargo install tauri-cli --version '^2' --locked\ncargo tauri --version\nruxt --version",
      ],
      [
        t("Create an offline notebook", "Çevrimdışı not defteri oluştur"),
        t(
          "The starter saves a draft in localStorage. Clearing app data deletes it. For an existing site, skip new and check that ruxt build succeeds. Replace com.example.notes with your own identifier. Initialize src-tauri once.",
          "Şablon tek taslağı localStorage içinde saklar. Uygulama verilerini silersen taslak da silinir. Mevcut sitende new adımını atla ve ruxt build sonucunu kontrol et. com.example.notes yerine kendi kimliğini yaz. src-tauri dizinini bir kez oluştur.",
        ),
        "ruxt new notes --app\nruxt build notes\nruxt app init notes com.example.notes",
      ],
      [
        t("Desktop", "Masaüstü"),
        t(
          "Run dev on the target operating system. Edit notes/app/page.tsx and notes/public/client.js. Restart the command to refresh the snapshot. Close the development window before building an installer.",
          "Hedef işletim sisteminde dev komutunu çalıştır. notes/app/page.tsx ve notes/public/client.js dosyalarını düzenle. Çıktıyı yenilemek için komutu tekrar çalıştır. Kurulum paketi oluşturmadan önce geliştirme penceresini kapat.",
        ),
        "ruxt app desktop dev notes\nruxt app desktop build notes",
      ],
      [
        "Android",
        t(
          "Install the Android SDK, NDK and JDK. Set ANDROID_HOME and NDK_HOME. Initialize the Android project once, then select an emulator or device. The last command produces a debug APK for testing.",
          "Android SDK, NDK ve JDK’yı kur. ANDROID_HOME ve NDK_HOME değerlerini ayarla. Android projesini bir kez oluştur, ardından emülatör veya cihaz seç. Son komut test için bir debug APK üretir.",
        ),
        "ruxt app android init notes\nruxt app android dev notes\nruxt app android build notes -- --debug --apk",
      ],
      [
        "iOS",
        t(
          "Use macOS with Xcode. Initialize once, then choose a simulator or device. Configure your Apple development team and signing settings before distribution. Mobile setup may install additional tools and Rust targets.",
          "Xcode yüklü bir Mac kullan. Projeyi bir kez oluştur ve simülatör veya cihaz seç. Dağıtımdan önce Apple geliştirici ekibini ve imzalama ayarlarını yapılandır. Mobil kurulum ek araçlar ve Rust hedefleri yükleyebilir.",
        ),
        "ruxt app ios init notes\nruxt app ios dev notes\nruxt app ios build notes",
      ],
      [
        t("What ships on the device?", "Cihaza hangi dosyalar gider?"),
        t(
          "Each platform command rebuilds dist. Only public files and exported HTML go into the frontend. Host SSR, APIs and streams separately. Allow your HTTPS API origin in the Tauri content security policy. Keep secrets and authorization checks on the server.",
          "Her platform komutu dist dizinini yeniden üretir. Arayüze yalnızca herkese açık dosyalar ve dışa aktarılan HTML girer. SSR, API ve olay akışlarını ayrı sunucuda çalıştır. Tauri içerik güvenliği politikasında HTTPS API adresine izin ver. Gizli anahtarları ve yetki kontrollerini sunucuda tut.",
        ),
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
      [
        t("Request errors", "İstek hataları"),
        t(
          "Check the status before debugging the handler. Malformed JSON returns 400, a body over 1 MiB returns 413 and an unsupported media type or Content-Encoding returns 415. Send uncompressed application/json.",
          "İşleyicide hata aramadan önce durum koduna bak. Geçersiz JSON için 400, 1 MiB üzerindeki gövde için 413, desteklenmeyen içerik türü veya Content-Encoding için 415 döner. Sıkıştırılmamış application/json gönder.",
        ),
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
      "devkit",
      t("Components and testing", "Bileşenler ve testler"),
      t(
        "Compose accessible HTML in Rust and test Axum routes without starting a network server.",
        "Rust ile erişilebilir HTML oluştur ve ağ sunucusu başlatmadan Axum rotalarını test et.",
      ),
      [
        t("Enable components", "Bileşenleri etkinleştir"),
        t(
          "Add the components feature to the existing Ruxt dependency in Cargo.toml. The devkit module is available by default.",
          "Cargo.toml dosyandaki Ruxt bağımlılığına components özelliğini ekle. devkit modülü varsayılan olarak kullanılabilir.",
        ),
        '[dependencies.ruxt]\npackage = "ruxt-web"\ngit = "https://github.com/hacimertgokhan/ruxt"\ntag = "v0.7.0"\nfeatures = ["components"]',
      ],
      [
        t("Compose a view", "Görünüm oluştur"),
        t(
          "The navigation, status, disclosure and table helpers return regular ui::Element values. Style the ruxt-nav, ruxt-status, ruxt-disclosure and ruxt-table classes with your own CSS.",
          "navigation, status, disclosure ve table işlevleri ui::Element döndürür. ruxt-nav, ruxt-status, ruxt-disclosure ve ruxt-table sınıflarını CSS ile biçimlendir.",
        ),
        'use ruxt::{components::*, ui};\nlet menu = navigation("Main", &[("/", "Home")], "/");\nlet panel = disclosure("Details", status("Ready"));\nlet view = ui::main().child(menu).child(panel);',
      ],
      [
        t("Check endpoints", "Uç noktaları denetle"),
        t(
          "devkit::get returns the response. devkit::check requires nonempty HTTP 200 responses within five seconds and up to 8 MiB per path. Choose public GET endpoints without side effects. Skip event streams.",
          "devkit::get yanıtı döndürür. devkit::check her yolda beş saniye içinde en fazla 8 MiB boyutunda, dolu bir HTTP 200 yanıtı bekler. Yan etkisi olmayan açık GET yollarını seç. Olay akışlarını ekleme.",
        ),
        'let app = ruxt::Runtime::load("journal")?.router();\nruxt::devkit::check(&app, &["/", "/api/posts/hello"]).await?;',
      ],
      [
        t("CLI preflight", "CLI ön kontrolü"),
        t(
          "Add checkPaths to ruxt.config.json for dynamic pages and APIs. The homepage and staticRoutes are always checked.",
          "Dinamik sayfalar ve API için ruxt.config.json dosyasına checkPaths ekle. Ana sayfa ve staticRoutes her zaman denetlenir.",
        ),
        "ruxt check journal",
      ],
    ],
    [
      "agents",
      t("Agent discovery", "Agent erişimi"),
      t(
        "Let tools discover public pages, titles and languages without running client JavaScript.",
        "Araçların istemci JavaScript’i çalıştırmadan herkese açık sayfaları, başlıkları ve dilleri bulmasını sağla.",
      ),
      [
        t("Enable the index", "Dizini aç"),
        t(
          "Add agentIndex to ruxt.config.json. Only list literal public app pages in staticRoutes. Middleware, protected routes and dynamic patterns are excluded by rejecting invalid builds.",
          "ruxt.config.json içinde agentIndex seçeneğini aç. staticRoutes listesine yalnızca herkese açık, sabit uygulama sayfalarını yaz. Ara katmanlı, korumalı veya dinamik yollar derlemeyi durdurur.",
        ),
        '{\n  "agentIndex": true,\n  "staticRoutes": ["/"]\n}',
      ],
      [
        t("Read the manifest", "Dizini oku"),
        t(
          "Use GET /ruxt-pages.json for versioned JSON or /llms.txt for a Markdown list. Resolve paths against the site origin. Both files are available in serve and the static export. This directory is public.",
          "Sürümlü JSON için /ruxt-pages.json, Markdown listesi için /llms.txt iste. Yolları sitenin kök adresine göre çöz. İki dosya da serve modunda ve statik çıktıda herkese açıktır.",
        ),
        "ruxt build journal\ncat journal/dist/llms.txt\ncat journal/dist/ruxt-pages.json",
      ],
      [
        t("Design for navigation", "Gezinmeyi kolaylaştır"),
        t(
          "Export title and lang on each page. Use headings, labelled controls and real links. An index helps discovery but cannot grant access or guarantee that a particular crawler will use it.",
          "Her sayfada title ve lang dışa aktar. Başlıklar, etiketli kontroller ve gerçek bağlantılar kullan. Dizin keşfi kolaylaştırır. Erişim izni vermez ve her tarayıcının onu kullanacağını garanti etmez.",
        ),
        'export const title = "Journal";\nexport const lang = "en";\nexport default function Page() {\n  return <main><h1>Journal</h1><a href="/about">About</a></main>;\n}',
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
      [
        t("JSON limits in v0.6", "v0.6 JSON sınırları"),
        t(
          "Before Rust or JavaScript handlers run, the HTTP layer rejects duplicate object keys, trailing data, nesting beyond 64 levels and more than 32,768 values. It allows 10 seconds to read a body. Direct Rust calls to resolve and dispatch skip HTTP checks.",
          "HTTP katmanı, Rust veya JavaScript işleyicileri çalışmadan önce yinelenen anahtarları, JSON sonrasındaki ek verileri, 64 düzeyi veya 32.768 değeri aşan gövdeleri reddeder. Gövdeyi okumak için 10 saniye tanır. Doğrudan resolve ve dispatch çağrıları HTTP kontrollerinden geçmez.",
        ),
      ],
      [
        t("Runtime isolation", "Çalışma zamanı yalıtımı"),
        t(
          "Each request gets a fresh QuickJS runtime with a 32 MiB engine limit and a cooperative 500 ms interrupt budget. Only imported modules load from the shared source snapshot. Run trusted projects only. Each runtime has eight render slots. The firewall admits up to 32 concurrent requests.",
          "Her istek için 32 MiB motor sınırı ve 500 ms kesme bütçesi olan yeni bir QuickJS ortamı açılır. Ortak kaynaklardan yalnızca içe aktarılan modüller yüklenir. Sadece güvendiğin projeleri çalıştır. Her Ruxt çalışma ortamında sekiz işleme yuvası bulunur. Güvenlik katmanı aynı anda en fazla 32 istek kabul eder.",
        ),
      ],
      [
        t("Audit dependencies", "Bağımlılıkları denetle"),
        t(
          "Install cargo-audit and check your Rust lockfile. For a Tauri project, also run the final command in the app root. This checks published advisories. Review native capabilities and application code separately.",
          "cargo-audit aracını kur ve Rust kilit dosyanı denetle. Tauri kullanıyorsan son komutu da uygulama kökünde çalıştır. Tarama yayımlanmış güvenlik duyurularını kapsar. Yerel izinleri ve uygulama kodunu ayrıca incele.",
        ),
        "cargo install cargo-audit --locked\ncargo audit --deny warnings\ncargo audit --file src-tauri/Cargo.lock",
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
      "operations",
      t("Blue-green and live reload", "Blue-green ve canlı yenileme"),
      t(
        "Switch between checked server releases on one listener, or watch a trusted project for changes.",
        "Tek dinleyicide doğrulanmış sunucu sürümleri arasında geçiş yap veya güvendiğin bir projedeki değişiklikleri izle.",
      ),
      [
        t("Live reload without a build", "Derlemeden canlı yenileme"),
        t(
          "Start this instead of dev or serve on port 3000. Ruxt watches project files, validates a new snapshot and reloads visible browser tabs. Invalid edits leave the last working snapshot active. Restart after policy changes.",
          "3000 portunda dev veya serve yerine çalıştır. Ruxt proje dosyalarını izler, yeni kopyayı doğrular ve görünür tarayıcı sekmelerini yeniler. Hatalı kayıtta çalışan sürüm korunur. Politika değişince yeniden başlat.",
        ),
        "ruxt live journal --interval-ms 1000",
      ],
      [
        t("Protect ongoing edits", "Form verilerini koru"),
        t(
          "Use --no-reload for forms. Open tabs stay on the current page and new requests use the update. The scan interval accepts 250 to 60000 milliseconds. Rust binary changes still require recompilation.",
          "Formlar için --no-reload kullan. Açık sekme yenilenmez, yeni istekler güncel sürümü kullanır. Tarama aralığı 250 ile 60000 milisaniye arasında olabilir. Rust ikili dosyası değişirse yeniden derleme gerekir.",
        ),
        "ruxt live journal --no-reload",
      ],
      [
        t("Prepare the blue release", "İlk sürümü hazırla"),
        t(
          "Server builds include trusted source, client assets, configuration and bundled packages. Keep the release pool private and use a new directory per release. Static hosts should receive only the output of ruxt build journal.",
          "Sunucu çıktısı kaynak kodu, istemci dosyalarını, yapılandırmayı ve paketleri içerir. Sürümleri herkese kapalı tut ve her sürüm için yeni dizin kullan. Statik sunucuya yalnızca ruxt build journal çıktısını ver.",
        ),
        "ruxt build journal --server releases/blue\nruxt promote releases blue\nruxt blue-green releases",
      ],
      [
        t("Promote green", "Yeni sürüme geç"),
        t(
          "Keep the server running. Edit journal and use another terminal. The server checks the new snapshot again before switching. Wait for the Active release log and verify a request. In-flight handlers retain the previous router.",
          "Sunucuyu çalışır bırak. journal dosyalarını düzenle ve ikinci terminalden devam et. Sunucu geçişten önce yeni kopyayı tekrar doğrular. Active release kaydını bekle ve bir istekle doğrula. Devam eden işleyiciler önceki yönlendiricide tamamlanır.",
        ),
        "ruxt build journal --server releases/green\nruxt promote releases green",
      ],
      [
        t("Rollback and limits", "Geri alma ve sınırlar"),
        t(
          "Keep the previous directory intact. Use versioned asset URLs and retain files needed by open tabs. This switches one process. Binary upgrades, machine failures, database migrations and multiple replicas need a separate deployment strategy.",
          "Önceki dizini koru. Sürümlü dosya adresleri kullan ve açık sekmelerin ihtiyaç duyduğu dosyaları sakla. Bu geçiş tek süreç içindir. İkili dosya güncellemeleri, makine arızaları, veritabanı geçişleri ve çoklu sunucular ayrı planlama gerektirir.",
        ),
        "ruxt rollback releases",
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
      [
        t("Static build time", "Statik derleme süresi"),
        t(
          "Each sample launches a fresh release CLI, loads sources, renders routes and writes a new dist. One warmup per site precedes 31 shuffled rounds. The table gives median and nearest-rank p95 in milliseconds. Cargo compilation, output verification and cleanup are outside the timer. The OS file cache stays warm.",
          "Her örnekte yeni bir CLI süreci kaynakları okur, rotaları işler ve yeni dist dizinini yazar. Site başına bir ısınma sonrası sırası karıştırılan 31 tur yapılır. Tablo medyanı ve en yakın sıra yöntemiyle p95 değerini milisaniye olarak gösterir. Cargo derlemesi, sonuç doğrulaması ve temizlik süreye dahil değildir. İşletim sistemi dosya önbelleği sıcaktır.",
        ),
        "python3 scripts/site_bench.py",
      ],
      [
        t("Interpret the spread", "Dağılımı yorumla"),
        t(
          "The synthetic pages each render 24 paragraphs. They isolate growth in route count. Atlas includes SVG files and a shared layout. Tones ships browser code. A small site can spend more time in process startup and scheduling than rendering. Use repeated runs on the same machine before drawing a regression conclusion.",
          "Her sentetik sayfa 24 paragraf üretir. Böylece rota sayısının etkisini inceleyebilirsin. Atlas SVG dosyaları ve ortak şablon, Tones tarayıcı kodu içerir. Küçük sitelerde süreç başlangıcı ve zamanlama, sayfa üretiminden daha uzun sürebilir. Performans kaybı sonucuna varmadan önce aynı makinede ölçümü tekrarla.",
        ),
      ],
    ],
  ] as [string, string, string, ...string[][]][];
}
