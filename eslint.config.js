import tseslint from 'typescript-eslint';

export default [
  { ignores: ['src/skills/', 'src/commands/', 'src/templates/', '.claude/', '.agents/', '.old/'] },
  {
    files: ['**/*.{js,ts}'],
    rules: {
      'no-constant-binary-expression': 'error',
      'no-dupe-keys': 'error',
      'no-fallthrough': 'error',
      'no-unreachable': 'error',
    },
  },
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-floating-promises': ['error', {
        // The Node test runner owns the promises returned by top-level test registrations.
        allowForKnownSafeCalls: [{ from: 'package', package: '@types/node', name: 'test' }],
      }],
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
    },
  },
];
