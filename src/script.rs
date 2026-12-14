//! Oxc lowers TypeScript and JSX once per project snapshot. QuickJS runs each
//! request in a fresh context, with only in-memory project modules available.
use anyhow::{Context as _, Result, ensure};
use oxc::{
    allocator::Allocator,
    codegen::Codegen,
    parser::Parser,
    semantic::SemanticBuilder,
    span::SourceType,
    transformer::{JsxRuntime, TransformOptions, Transformer},
};
use rquickjs::{
    CatchResultExt, Context, Module, Runtime,
    loader::{BuiltinLoader, BuiltinResolver},
};
use std::{
    collections::BTreeMap,
    fs,
    path::Path,
    time::{Duration, Instant},
};

fn compile(key: &str, src: &str) -> Result<String> {
    let alloc = Allocator::default();
    let path = Path::new(key);
    let ty = SourceType::from_path(path)?.with_module(true);
    let parsed = Parser::new(&alloc, src, ty).parse();
    ensure!(
        parsed.diagnostics.is_empty(),
        "{key}: {:?}",
        parsed.diagnostics
    );
    let mut program = parsed.program;
    let analysis = SemanticBuilder::new().with_enum_eval(true).build(&program);
    ensure!(
        analysis.diagnostics.is_empty(),
        "{key}: {:?}",
        analysis.diagnostics
    );
    let mut options = TransformOptions::default();
    options.jsx.runtime = JsxRuntime::Classic;
    options.jsx.pragma = Some("Ruxt.h".into());
    options.jsx.pragma_frag = Some("Ruxt.Fragment".into());
    let transformed = Transformer::new(&alloc, path, &options)
        .build_with_scoping(analysis.semantic.into_scoping(), &mut program);
    ensure!(
        transformed.diagnostics.is_empty(),
        "{key}: {:?}",
        transformed.diagnostics
    );
    Ok(Codegen::new().build(&program).code)
}

#[derive(Default)]
pub(crate) struct Scripts {
    pub modules: BTreeMap<String, String>,
    pub routes: BTreeMap<String, String>,
    pub exportable: Vec<String>,
}
#[derive(serde::Deserialize)]
pub struct Output {
    pub status: u16,
    pub html: bool,
    pub body: String,
}
impl Scripts {
    pub fn collect(&mut self, dir: &Path, prefix: &str) -> Result<()> {
        ensure!(dir.symlink_metadata()?.is_dir(), "app must be a directory");
        for item in fs::read_dir(dir)? {
            let file = item?;
            let kind = file.file_type()?;
            let name = file
                .file_name()
                .into_string()
                .map_err(|_| anyhow::anyhow!("invalid module name"))?;
            if name.starts_with('.') || kind.is_symlink() || name == "node_modules" {
                continue;
            }
            if kind.is_dir() {
                self.collect(&file.path(), &format!("{prefix}{name}/"))?;
                continue;
            }
            let Some((_, ext)) = name.rsplit_once('.') else {
                continue;
            };
            if !kind.is_file()
                || !matches!(ext, "tsx" | "jsx" | "ts" | "js")
                || name.ends_with(".d.ts")
            {
                continue;
            }
            let key = format!("app/{prefix}{name}");
            ensure!(
                key.bytes()
                    .all(|c| c.is_ascii_alphanumeric() || b"/[]-._()".contains(&c)),
                "unsupported module path {key}"
            );
            self.modules.insert(
                key.clone(),
                compile(&key, &fs::read_to_string(file.path())?)?,
            );
        }
        Ok(())
    }
    pub fn link(&mut self) -> Result<()> {
        let mut paths = BTreeMap::new();
        for key in self.modules.keys() {
            let stem = key.rsplit_once('.').unwrap().0;
            ensure!(paths.insert(stem, key).is_none(), "duplicate module {stem}");
        }
        for (stem, key) in &paths {
            let (prefix, name) = stem.rsplit_once('/').unwrap();
            if !matches!(name, "page" | "route") {
                continue;
            }
            let api = name == "route";
            let mut dirs = Vec::new();
            let mut layouts = Vec::new();
            let mut guards = Vec::new();
            let mut imports = format!("import * as entry from '{key}';\n");
            let mut folder = String::new();
            for (i, part) in prefix.split('/').enumerate() {
                if i > 0 {
                    folder.push('/');
                    if !(part.starts_with('(') && part.ends_with(')')) {
                        dirs.push(part);
                    }
                }
                folder.push_str(part);
                for (kind, items) in [("layout", &mut layouts), ("middleware", &mut guards)] {
                    if api && kind == "layout" {
                        continue;
                    }
                    if let Some(path) = paths.get(format!("{folder}/{kind}").as_str()) {
                        let id = format!("{kind}{i}");
                        imports += &format!("import {id} from '{path}';\n");
                        items.push(id);
                    }
                }
            }
            let url = crate::runtime::route(&dirs.join("/"))?;
            ensure!(!url.starts_with("/__ruxt"), "reserved route {url}");
            if !api && !url.contains('{') && guards.is_empty() {
                self.exportable.push(url.clone());
            }
            let entry = format!(
                "{imports}globalThis.result=JSON.stringify(await runRoute(entry,[{}],[{}],{api},JSON.parse(requestJson)));",
                layouts.join(","),
                guards.join(",")
            );
            ensure!(
                self.routes.insert(url.clone(), entry).is_none(),
                "duplicate app route {url}"
            );
        }
        Ok(())
    }
    pub fn run(&self, path: &str, req: serde_json::Value) -> Result<Output> {
        let runtime = Runtime::new()?;
        runtime.set_memory_limit(32 * 1024 * 1024);
        runtime.set_max_stack_size(512 * 1024);
        let until = Instant::now() + Duration::from_millis(500);
        runtime.set_interrupt_handler(Some(Box::new(move || Instant::now() >= until)));
        let mut loader = BuiltinLoader::default();
        let mut resolver = BuiltinResolver::default();
        for (key, source) in &self.modules {
            loader.add_module(key, source.as_bytes());
            resolver.add_module(key);
        }
        runtime.set_loader(resolver, loader);
        let ctx = Context::full(&runtime)?;
        let json = ctx
            .with(|ctx| -> Result<String> {
                ctx.globals().set("requestJson", req.to_string())?;
                ctx.eval::<(), _>(include_str!("engine.js"))?;
                let promise =
                    Module::evaluate(ctx.clone(), "ruxt-entry.js", self.routes[path].as_bytes())
                        .catch(&ctx)
                        .map_err(|e| anyhow::anyhow!("{e}"))?;
                promise
                    .finish::<()>()
                    .catch(&ctx)
                    .map_err(|e| anyhow::anyhow!("{e}"))?;
                Ok(ctx.globals().get("result")?)
            })
            .with_context(|| format!("running {path}"))?;
        Ok(serde_json::from_str(&json)?)
    }
}
