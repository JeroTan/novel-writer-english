import type { Tool } from './tools.js';
import path from 'node:path';
import matter from 'gray-matter';
import { stringify as stringifyToml } from 'smol-toml';

export function renderCommand(tool: Tool, markdown: string) {
  const { data, content } = matter(markdown);
  const { name, description } = data;
  const dir = path.join(tool.dir, tool.commandsDir);
  const prompt = content.trim();
  if (tool.commandsFormat === 'toml') {
    return [{
      filePath: path.join(dir, `${name}.toml`),
      content: stringifyToml({ description, prompt: prompt.replaceAll('$ARGUMENTS', '{{args}}') }),
    }];
  }

  // OpenCode also discovers skills under .claude and .agents.
  const metadata = { description, 'disable-model-invocation': true };
  if (tool.commandsFormat === 'opencode') {
    // OpenCode searches by filename. A frontmatter name obstructs command search.
    return [{ filePath: path.join(dir, `${name}.md`), content: matter.stringify(prompt, metadata) }];
  }

  const folder = path.join(dir, name);
  const body = tool.openaiPolicy
    ? `Treat text after \`/${name}\` or \`$${name}\` as \`$ARGUMENTS\`.
When telling the Author to run another Novel Command, use the dollar prefix (\`$novel-planner\`) in Codex CLI and the slash prefix (\`/novel-planner\`) elsewhere.

${prompt}`
    : prompt;
  const files = [{
    filePath: path.join(folder, 'SKILL.md'),
    content: matter.stringify(body, { name, ...metadata, 'argument-hint': data['argument-hint'] }),
  }];
  if (tool.openaiPolicy) {
    files.push({
      filePath: path.join(folder, 'agents', 'openai.yaml'),
      content: 'policy:\n  allow_implicit_invocation: false\n',
    });
  }
  return files;
}
