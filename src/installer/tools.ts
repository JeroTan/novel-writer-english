export type ToolKey = 'claude' | 'antigravity' | 'gemini' | 'opencode' | 'codex';

export interface Tool {
  name: string;
  dir: string;
  commandsDir: string;
  commandsFormat: 'skill' | 'toml' | 'opencode';
  settings: string;
  openaiPolicy?: boolean;
  checked?: boolean;
}

export function isToolKey(value: string): value is ToolKey {
  return Object.hasOwn(TOOLS, value);
}

// Keep shared files identical even when only one of these tools is selected.
const agents = {
  dir: '.agents',
  commandsDir: 'skills',
  openaiPolicy: true,
  commandsFormat: 'skill' as const,
};

export const TOOLS: Record<ToolKey, Tool> = {
  claude: {
    name: 'Claude Code',
    dir: '.claude',
    commandsDir: 'skills',
    commandsFormat: 'skill',
    settings: '.mcp.json',
  },
  antigravity: {
    name: 'Antigravity',
    ...agents,
    settings: '.agents/mcp_config.json',
  },
  gemini: {
    name: 'Gemini CLI',
    checked: false,
    dir: '.gemini',
    commandsDir: 'commands',
    commandsFormat: 'toml',
    settings: '.gemini/settings.json',
  },
  opencode: {
    name: 'OpenCode',
    dir: '.opencode',
    commandsDir: 'commands',
    commandsFormat: 'opencode',
    settings: 'opencode.json',
  },
  codex: {
    name: 'Codex CLI',
    ...agents,
    settings: '.codex/config.toml',
  },
};
