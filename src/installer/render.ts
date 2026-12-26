import path from 'node:path';
import matter from 'gray-matter';
import { stringify as stringifyToml } from 'smol-toml';
import type { Tool } from './tools.js';

export const sharedHint = '\nIn Codex CLI, suggest skills with `$` (for example, `$novel-plan`). In Antigravity, use `/` (for example, `/novel-plan`).\n';

export function renderSkill(tool: Tool, filePath: string, markdown: string) {
  const { data: { name, description }, content } = matter(markdown);
  if (tool.dir === '.agents') {
    // Codex and Antigravity read the same skill, even when installed separately.
    markdown = markdown.slice(0, -content.length) + sharedHint + content;
  }

  const files = [{ filePath, content: markdown }];
  const command = path.join(tool.dir, 'commands', name);
  if (tool.commandsFormat === 'toml') {
    const prompt = `Load ${name} with activate_skill and follow its instructions.\n\nAuthor input: {{args}}`;
    files.push({ filePath: command + '.toml', content: stringifyToml({ description, prompt }) });
  } else if (tool.commandsFormat === 'opencode') {
    const prompt = `Load ${name} with the skill tool and follow its instructions.\n\nAuthor input: $ARGUMENTS`;
    files.push({ filePath: command + '.md', content: matter.stringify(prompt, { description }) });
  }
  return files;
}
