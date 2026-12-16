import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import eslintConfigPrettier from 'eslint-config-prettier'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'

export default tseslint.config(
  {
    ignores: [
      'out/**',
      'dist/**',
      'release/**',
      'node_modules/**',
      'coverage/**',
      'site/**',
      '.upstream/**',
      '.cache/**',
      '.home/**',
      '.npm-cache/**',
      '.electron-cache/**'
    ]
  },
  {
    files: ['**/*.mjs', '**/*.cjs'],
    languageOptions: { globals: globals.node }
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  // React hook correctness (rules of hooks, dependency arrays, immutability).
  {
    files: ['src/renderer/**/*.{ts,tsx}'],
    ...reactHooks.configs.flat['recommended-latest'],
    rules: {
      ...reactHooks.configs.flat['recommended-latest'].rules,
      // This app fetches from SQLite/IPC inside effects and mirrors a fetched
      // record into edit-form state. Both are legitimate uses of an effect with
      // an external system; the rule targets state derivable during render, and
      // turning every loader into a promise-cache is out of scope here.
      'react-hooks/set-state-in-effect': 'off'
    }
  },
  eslintConfigPrettier
)
