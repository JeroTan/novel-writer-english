export const TOOLS = {
  claude: {
    name: 'Claude Code',
    dir: '.claude',
    commandsDir: 'skills',
    commandsFormat: 'skill',
    settings: '.mcp.json',
  },
  gemini: {
    name: 'Gemini CLI',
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
    dir: '.agents',
    commandsDir: 'skills',
    openaiPolicy: true,
    commandsFormat: 'skill',
    settings: '.codex/config.toml',
  },
};
