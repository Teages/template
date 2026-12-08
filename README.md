## Use this template

Clone the `nshm` branch, or press "Use this template" on GitHub (it takes the repository's default branch, so make
`nshm` the default first):

```sh
git clone --branch nshm https://github.com/Teages/teages-template nshm-counter
cd nshm-counter
```

> [!NOTE]
> Rename it before anything else: `Cargo.toml`'s `name` (the `ext/` directory follows it), `nsh.json`'s `name` and
> `"exports"` key, the `#[native_module("...")]` specifier, the imports in `src/index.tsx` and `playground/App.tsx`,
> and this README. [Rename it](#rename-it) lists each file.

Then replace the counter with your feature. Rust that needs the platform, the speed or a crate goes in
`ext/nshm-counter/src/lib.rs`, and the TSX built on it goes in `src/index.tsx`. `Cargo.toml` and `nsh.json` sit at the
root and describe one package, with `[lib] path` pointing Cargo at the Rust in `ext/`.

`playground/` is the development app, wired to this checkout by path with no setup: `cd playground`, then
`nsh check`, `nsh build`, `nsh run` or `nsh test`.

Lint and format the TSX with pnpm:

```sh
pnpm install
pnpm lint
pnpm fmt
```

Publish it as an nshm: `cargo publish` (the keyword `nshm` lists it on crates.io), or push it and tag the version
(`git tag v0.1.0 && git push --tags`). Apps then take it with `nsh add nshm-counter`, with
`nsh add github:<owner>/<repo>`, or with `nsh add --path ../nshm-counter` while it is a local directory.

# nshm-counter

An [nshm](https://nsh.dev/docs/nshm) template that has both halves of one: Rust in `ext/nshm-counter/src/lib.rs`
and TSX in `src/index.tsx`. It comes with one use case, a counter. `Counter` keeps the count in Rust, and the TSX
export `CounterButton` draws it with `nsh`'s primitives and presses through to that class.

The sections below describe each part in full.

## Layout

```text
Cargo.toml                      the package: nsh-core, and the [lib] path into ext/
nsh.json                        the manifest: name, version, the TSX it exports
src/index.tsx                   the TSX: exports CounterButton, imports Counter from "nshm-counter/native"
ext/nshm-counter/src/lib.rs     the Rust: #[native_module("nshm-counter/native")], which exports Counter
playground/                     a TSX app for trying it out, wired to this package by path
```

`src/` holds the TSX and `ext/` the Rust, as in an app made with `nsh init --template mixed`. One difference: an
app's `ext/<name>/` is a crate of its own, with its own `Cargo.toml`; an nshm is a single package, since `nsh.json`
and the package beside it must name the same thing. So this `Cargo.toml` stays the only manifest and points at the
Rust with `[lib] path`, `ext/nshm-counter/` has none, and Cargo runs from the root.

The two manifests describe one package and have to agree:

- `Cargo.toml`'s `name` and `version` are the nshm's. `nsh.json` repeats both, and `nsh add` fails when either differs.
- `nsh.json`'s `"nsh"` is the NSH it works with, and the crate's `nsh-core` requirement is the same statement to
  Cargo. `nsh add` checks the latter against the running `nsh` before anything compiles.
- `nsh.json`'s `"exports"` maps a specifier, here `nshm-counter`, to a TSX entry file inside the package.
- `#[native_module("nshm-counter/native")]` names what TSX imports from the Rust. It has to be a specifier of its own,
  not the TSX one (the CLI refuses a package that uses one specifier for both), so it takes the `/native` suffix, as
  an app's own crate does.

What lives where: state and work that wants Rust stay in `ext/nshm-counter/src/lib.rs`, and `src/index.tsx`
holds the TSX helpers built on top of it. `nsh` generates the Rust's TypeScript declarations from its types and doc
comments, so TSX is checked against the real signatures.

## Use it from an app

While you develop it, an app installs the directory as it is:

```sh
nsh add --path ../nshm-counter
```

From Git, an app takes a version tag (`v0.1.0` or `0.1.0`), or a branch or commit with `--rev`:

```sh
nsh add github:<owner>/nshm-counter
```

Then import the TSX:

```tsx
// App.tsx
import { mount, View } from 'nsh'
import { CounterButton } from 'nshm-counter'

function App() {
  return (
    <View class="flex-1 items-center justify-center bg-background">
      <CounterButton label="Press it" />
    </View>
  )
}

mount(App)
```

`nsh add` prints both specifiers it installed. `nshm-counter` gives the TSX exports, and `nshm-counter/native` gives
the Rust's own `Counter`, which an app may import too. Apps call `nsh upgrade` and `nsh remove` as with any nshm.

## Check and build

Rust first, in this directory (Cargo reads `[lib] path`, so it runs from the root, not from `ext/`):

```sh
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

The TSX is checked where it runs, in an app: `playground/` is that app, and `cd playground && nsh check` checks this
nshm's TSX against the Rust's declarations. CI also installs the package into a fresh app outside the repository
(`nsh add --path …`) and checks and builds it there, which proves it works from the outside.

Editors read the same declarations: `.nsh/types` is written next to an app's `nsh.json` (the playground's included),
not here. That is also why the repository has no `tsconfig.json` of its own.

The first command that needs the Rust builds the crate once, optimized, in `~/.nsh/builds`, shared by every app that
uses this version.

## Lint

The TSX is linted with ESLint and `@antfu/eslint-config`'s flat config (`eslint.config.js`). The config covers the
other files it knows too: the code blocks in this README, `nsh.json`, the workflows and `Cargo.toml`.

```sh
pnpm install   # once
pnpm lint      # src/, playground/, and the rest
pnpm fmt       # the same, fixing what it can
```

CI runs `pnpm install --frozen-lockfile` and `pnpm lint` with the Node and pnpm versions `package.json` asks for.

## Playground

`playground/` is this nshm's development app: the docs' "develop it beside an app" with `nsh add --path`
([nshm: A Rust nshm](https://nsh.dev/docs/nshm#a-rust-nshm)), realized inside the repository. It is a TSX app made
with `nsh init playground --template ts --name nshm-counter-playground`, whose `App.tsx` draws `CounterButton` and
whose `App.test.tsx` presses it twice, so every change to `src/` or `ext/` shows up there at once.

```sh
cd playground
nsh check      # type checks the app and this nshm's TSX against the Rust's declarations
nsh run        # shows it on this machine, with hot updates on save
nsh test       # App.test.tsx, headless, through the Rust
nsh build      # bundles it into .nsh/out
```

No setup step is needed, and none is hidden in a local file: `playground/nsh.json` lists
`{ "nshm-counter": { "path": ".." } }` and `playground/nsh.lock` pins the same `"path": ".."`, both committed. A
path is recorded as it was given and read relative to the app's `nsh.json`, so the pair stays true in a clone
anywhere on disk. If the entry is ever removed, `nsh add --path ..` inside `playground/` writes it again; commit
`playground/nsh.lock` with it.

`nsh` writes the playground's generated files to `playground/.nsh/`, and the Rust builds land in the checkout's
`target/`; both are ignored. Rename it along with the package: `playground/App.tsx` imports `CounterButton` from
`nshm-counter`.

## Rename it

| File | What to change |
|---|---|
| `Cargo.toml` | `name` (the package name, which the `ext/` directory is named after too), `[lib] path`, and `description`, `repository`, `keywords` for a published crate |
| `nsh.json` | `name`, the `"exports"` key, and `version` when it changes in `Cargo.toml` |
| `ext/nshm-counter/src/lib.rs` | the `#[native_module("...")]` specifier |
| `src/index.tsx` | the `import { Counter } from "..."` specifier |
| `README.md` | the title, the layout, the playground import and the examples |
| `.github/workflows/ci.yml` | the import in the throwaway app |

Keep the names in step: the package name (the crate's and `nsh.json`'s), the `ext/` directory (the crate's name, as
`nsh init --template mixed` names an app's own crate after the app, so `git mv ext/nshm-counter ext/<name>` with a
rename), the TSX specifier (`nsh.json` `"exports"`, the package name itself by convention), and the native specifier
(`<name>/native`). Every TSX specifier must be the package name or start with it.

## Versions and publishing

A version reaches apps in one of two ways:

- **crates.io**, as any crate: bump the version in `Cargo.toml` and `nsh.json` together, then `cargo publish`. The
  keyword `nshm` is how crates.io lists it under [crates.io/keywords/nshm](https://crates.io/keywords/nshm). Apps take
  it with `nsh add nshm-counter` or `nsh add nshm-counter@0.1`.
- **Git**, by tag: `git tag v0.1.0 && git push --tags`. The tag's version must be the one `nsh.json` says, and apps
  take it with `nsh add github:<owner>/nshm-counter`.

An nshm ships its own schedule: bump the version for every change an app can notice. A TSX nshm's code is part of the
app's bundle, so it must stay inside this repository, and its files do not reach outside it.

## Docs

- [nshm](https://nsh.dev/docs/nshm): what an nshm is, installing one, the lock file, dependencies, publishing.
- [Writing an nshm](https://nsh.dev/docs/nshm#writing-an-nshm), with [A Rust nshm](https://nsh.dev/docs/nshm#a-rust-nshm)
  and [A TSX nshm](https://nsh.dev/docs/nshm#a-tsx-nshm).
- [Extending a Rust app with TSX](https://nsh.dev/docs/rust#extending-a-rust-app-with-tsx): components, modules and
  classes, and how each Rust signature shows up in TSX.
- [CLI](https://nsh.dev/docs/cli): `nsh add`, `nsh check`, `nsh build`, `nsh test`.
- [Project structure](https://nsh.dev/docs/project-structure): `nsh.json` keys and `.nsh/types`.

## License

Published under [MIT License](./LICENSE).
