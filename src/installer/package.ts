import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// Compiled modules live in dist/src/installer/. Content stays in src/ unchanged.
const packageRoot = new URL('../../../', import.meta.url);
export const SRC_DIR = fileURLToPath(new URL('src/', packageRoot));

export function packageVersion(): string {
  return JSON.parse(fs.readFileSync(new URL('package.json', packageRoot), 'utf8')).version;
}
