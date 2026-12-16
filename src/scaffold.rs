use anyhow::{Context, Result, ensure};
use std::{fs, path::Path};
pub fn create(root: &Path, language: &str) -> Result<()> {
    ensure!(
        matches!(language, "--ts" | "--js" | "--rust" | "--live" | "--app"),
        "choose --ts, --js, --rust, --live or --app"
    );
    fs::create_dir(root).context("choose a new directory")?;
    let write = |key: &str, data: &str| -> Result<()> {
        let file = root.join(key);
        fs::create_dir_all(file.parent().unwrap())?;
        fs::write(file, data)?;
        Ok(())
    };
    write(
        ".gitignore",
        "/target/\n/dist/\n.ruxt-*\n.env*\nnode_modules/\n",
    )?;
    if language == "--app" {
        write("app/page.tsx", include_str!("../starter/offline/page.tsx"))?;
        write(
            "public/client.js",
            include_str!("../starter/offline/client.js"),
        )?;
        write(
            "public/style.css",
            include_str!("../starter/offline/style.css"),
        )?;
        write("app/types.d.ts", include_str!("../starter/app/types.d.ts"))?;
        write("tsconfig.json", include_str!("../starter/tsconfig.json"))?;
        write("ruxt.config.json", r#"{"staticRoutes":["/"]}"#)?;
        println!("Run ruxt app init {} com.example.notes", root.display());
        return Ok(());
    }
    if matches!(language, "--rust" | "--live") {
        write(
            "Cargo.toml",
            &r#"[package]
name = "ruxt-app"
version = "0.1.0"
edition = "2024"
publish = false

[dependencies]
ruxt = { package = "ruxt-web", git = "https://github.com/hacimertgokhan/ruxt", tag = "vVERSION" }
axum = "0.8"
serde_json = "1"
tokio = { version = "1", features = ["macros", "rt-multi-thread", "net", "time"] }
"#
            .replace("vVERSION", concat!("v", env!("CARGO_PKG_VERSION"))),
        )?;
        if language == "--live" {
            write(
                "src/main.rs",
                &include_str!("../examples/live/main.rs").replace(
                    r#"env!("CARGO_MANIFEST_DIR").to_owned() + "/examples/live""#,
                    r#"env!("CARGO_MANIFEST_DIR")"#,
                ),
            )?;
            write(
                "public/client.js",
                include_str!("../examples/live/public/client.js"),
            )?;
            write(
                "public/style.css",
                include_str!("../examples/live/public/style.css"),
            )?;
            write(
                "app/page.tsx",
                include_str!("../examples/live/app/page.tsx"),
            )?;
            write(
                "ruxt.config.json",
                include_str!("../examples/live/ruxt.config.json"),
            )?;
            println!("Run cd {} && cargo run", root.display());
            return Ok(());
        }
        write(
            "src/main.rs",
            &include_str!("../examples/native.rs")
                .replace("cargo run --locked --example native", "cargo run"),
        )?;
        println!("Run cargo run from {}", root.display());
        return Ok(());
    }
    macro_rules! copy { ($($file:literal),+) => { $(write($file,include_str!(concat!("../starter/",$file)))?;)+ }; }
    copy!(
        "ruxt.config.json",
        "public/style.css",
        "app/layout.jsx",
        "app/api/middleware.js"
    );
    if language == "--ts" {
        copy!(
            "tsconfig.json",
            "app/types.d.ts",
            "app/page.tsx",
            "app/components/heading.tsx",
            "app/posts/[slug]/page.tsx",
            "app/api/posts/[slug]/route.ts"
        );
    } else {
        write(
            "app/page.jsx",
            r#"export default function Home() {
  return <main><h1>Ruxt journal</h1><a href="/posts/hello">Read a post</a></main>;
}
"#,
        )?;
        write(
            "app/posts/[slug]/page.js",
            r#"export default function Post({ params }) {
  return Ruxt.h("h1", null, params.slug);
}
"#,
        )?;
        write(
            "app/api/posts/[slug]/route.js",
            "export function GET({ params }) { return { slug: params.slug }; }\n",
        )?;
    }
    println!("Run ruxt dev {}", root.display());
    Ok(())
}
