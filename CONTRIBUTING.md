# Contributing

This page is for people who want to change the code. If you only want to write a novel, follow [Quick Start](README.md#quick-start). You don't need anything on this page.

## What you need

Install [Node.js](https://nodejs.org/) 22.12.0 or newer. That's all you need, and the steps are the same on Windows, macOS and Linux.

## Set up and check your changes

Clone the repository. Open a terminal in its folder and run these commands.

```sh
npm ci
npm run check
```

- `npm ci` installs what the project needs.
- `npm run check` checks the code, runs all the tests, then installs the package in a temporary folder to make sure it works. It needs an internet connection.
- `npm test` runs only the tests, which is quicker.
- `npm run build` compiles the project into `dist/`.

Stay on ESLint 9 and `eslint-visitor-keys` 4 for now. Newer versions don't support Node.js 22.12.0.

## Release a version

1. Set the new version in `package.json`, `package-lock.json` and `CHANGELOG.md`. Then run `node test/generate-upgrade.mjs`. It records the previous release, so an update can replace files the author never edited.
2. Merge the changes into `main`.
3. Publish a GitHub release. Its tag is `v` and the version in `package.json`, for example `v2.0.0`.

GitHub then checks the tag, runs the tests and publishes the package to npm.
