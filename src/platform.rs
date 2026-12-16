//! Build the public Ruxt snapshot and hand it to a project-owned Tauri 2 host.
use anyhow::{Context, Result, bail, ensure};
use serde_json::{Value, json};
use std::{fs, path::Path, process::Command};

pub const HELP: &str = "ruxt app init <project> <reverse.domain.id>
ruxt app desktop dev|build <project> [-- <tauri flags>]
ruxt app android|ios init|dev|build <project> [-- <tauri flags>]
Requires Tauri CLI 2 (cargo install tauri-cli --version '^2' --locked).";

fn tauri(root: &Path, args: &[String]) -> Result<()> {
    let mut cli = match std::env::var_os("RUXT_TAURI_CLI") {
        Some(path) => Command::new(path),
        None => {
            let mut cargo = Command::new("cargo");
            cargo.arg("tauri");
            cargo
        }
    };
    let status = cli
        .current_dir(root)
        .args(args)
        .status()
        .context("cannot start Tauri CLI 2")?;
    ensure!(status.success(), "Tauri failed ({status}). {HELP}");
    Ok(())
}

fn init(root: &Path, id: &str) -> Result<()> {
    let dest = root.join("src-tauri");
    ensure!(!dest.try_exists()?, "src-tauri already exists");
    ensure!(
        id.len() <= 150
            && id.contains('.')
            && id
                .split('.')
                .all(|s| s.starts_with(|c: char| c.is_ascii_lowercase())
                    && s.bytes()
                        .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit())),
        "use a lowercase reverse domain identifier, e.g. com.example.notes"
    );
    let name = id.rsplit('.').next().unwrap();
    let stage = tempfile::Builder::new()
        .prefix(".ruxt-app-")
        .tempdir_in(root)?;
    tauri(
        stage.path(),
        &[
            "init",
            "--ci",
            "--app-name",
            name,
            "--window-title",
            name,
            "--frontend-dist",
            "../dist",
        ]
        .map(String::from),
    )?;
    let host = stage.path().join("src-tauri");
    let file = host.join("tauri.conf.json");
    let mut config: Value = serde_json::from_slice(&fs::read(&file)?)?;
    config["identifier"] = json!(id);
    config["build"] = json!({"frontendDist":"../dist"});
    config["app"]["security"] = json!({
        "csp":"default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'",
        "capabilities":[]
    });
    fs::write(file, serde_json::to_vec_pretty(&config)?)?;
    fs::write(
        host.join("capabilities/default.json"),
        serde_json::to_vec_pretty(&json!({
            "identifier":"default","description":"Local Ruxt view","windows":["main"],"permissions":[]
        }))?,
    )?;
    fs::rename(host, dest)?;
    println!(
        "Created src-tauri for {id}. Run ruxt app desktop dev {}",
        root.display()
    );
    Ok(())
}

pub fn run(args: Vec<String>) -> Result<()> {
    if args.is_empty() || matches!(args[0].as_str(), "-h" | "--help") {
        println!("{HELP}");
        return Ok(());
    }
    if let [command, root, id] = args.as_slice()
        && command == "init"
    {
        let root = Path::new(root);
        ruxt::Runtime::load(root)?.compile_static()?;
        return init(root, id);
    }
    let [platform, action, root, flags @ ..] = args.as_slice() else {
        bail!("{HELP}")
    };
    let mut command = Vec::new();
    match platform.as_str() {
        "android" | "ios" => command.push(platform.clone()),
        "desktop" if action != "init" => (),
        _ => bail!("{HELP}"),
    }
    ensure!(
        matches!(action.as_str(), "dev" | "build" | "init"),
        "{HELP}"
    );
    command.push(action.clone());
    if !flags.is_empty() {
        ensure!(flags[0] == "--", "{HELP}");
        command.extend_from_slice(&flags[1..]);
    }
    let root = Path::new(root);
    ensure!(
        root.join("src-tauri/tauri.conf.json").is_file(),
        "run ruxt app init first"
    );
    ruxt::Runtime::load(root)?.export(root)?;
    tauri(root, &command)
}
