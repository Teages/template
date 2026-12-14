fork from [unjs/template](https://github.com/unjs/template).

## Use this template

```bash
npx giget@latest gh:teages/template package-name
```

> [!NOTE]
> TODO:
> - [ ] Update package name: replace `package-name` with your package name
> - [ ] Update repo path: replace `Teages/repo` with your GitHub owner/repo
> - [ ] Update author name: replace `Teages` with your name
> - [ ] Install autofix.ci
> - [ ] Update package description
> - [ ] Update usage examples
> - [ ] Update playground examples
> - [ ] Remove things before this line

# package-name

[![npm version][npm-version-src]][npm-version-href]
[![npm downloads][npm-downloads-src]][npm-downloads-href]

<!-- [![bundle][bundle-src]][bundle-href] -->

This is my package description.

## Usage

Install package:

```sh
# npm
npm install package-name

# yarn
yarn add package-name

# pnpm
pnpm install package-name

# bun
bun install package-name
```

Import:

```js
import { test } from 'package-name'
```

The package ships a single ES module (`dist/index.mjs`). On Node.js 22.18+ you can also load it from CommonJS:

```js
const { test } = require('package-name')
```

## Development

- Clone this repository
- Install the pinned [Node.js](https://nodejs.org/en/) version (`26`, see `.nvmrc`)
- Install dependencies using `pnpm install` (pnpm is pinned to `12.28.0` via `devEngines` in `package.json`)

Scripts:

- `pnpm lint` — check code style with ESLint
- `pnpm fmt` — apply ESLint fixes
- `pnpm typecheck` — type-check with `tsc`
- `pnpm test` — run the test suite with Vitest
- `pnpm build` — build `dist/` with tsdown and check the package with `publint` and `attw`
- `pnpm play` — run the playground against `src/`

## License

Published under [MIT License](./LICENSE).

<!-- Badges -->

[npm-version-src]: https://img.shields.io/npm/v/package-name?style=flat&color=blue
[npm-version-href]: https://npmjs.com/package/package-name
[npm-downloads-src]: https://img.shields.io/npm/dm/package-name?style=flat&color=blue
[npm-downloads-href]: https://npmjs.com/package/package-name

<!-- [bundle-src]: https://img.shields.io/bundlephobia/minzip/package-name?style=flat&color=blue
[bundle-href]: https://bundlephobia.com/result?p=package-name -->
