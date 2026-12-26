export type ToolKey = 'claude' | 'antigravity' | 'gemini' | 'opencode' | 'codex';

export interface Tool {
  name: string;
  dir: string;
  commandsFormat?: 'toml' | 'opencode';
  settings: string;
  checked?: boolean;
}

export function isToolKey(value: string): value is ToolKey {
  return Object.hasOwn(TOOLS, value);
}

export const TOOLS: Record<ToolKey, Tool> = {
  claude: {
    name: 'Claude Code',
    dir: '.claude',
    settings: '.mcp.json',
  },
  antigravity: {
    name: 'Antigravity',
    dir: '.agents',
    settings: '.agents/mcp_config.json',
  },
  gemini: {
    name: 'Gemini CLI',
    checked: false,
    dir: '.gemini',
    commandsFormat: 'toml',
    settings: '.gemini/settings.json',
  },
  opencode: {
    name: 'OpenCode',
    dir: '.opencode',
    commandsFormat: 'opencode',
    settings: 'opencode.json',
  },
  codex: {
    name: 'Codex CLI',
    dir: '.agents',
    settings: '.codex/config.toml',
  },
};
