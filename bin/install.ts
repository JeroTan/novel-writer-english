#!/usr/bin/env node

// Static imports would load dependencies before we could explain the Node requirement.
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 12)) {
  console.error(`Novel Writer English requires Node.js 22.12.0 or newer. You are running v${process.versions.node}.`);
  process.exit(1);
}

import('./cli.js')
  .then(({ start }) => start())
  .catch((error: unknown) => {
    console.error(`Could not start Novel Writer English: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
