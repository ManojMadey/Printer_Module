/**
 * ESLint configuration for @nukkad/printer-module
 *
 * Targets TypeScript files in src/, example/, and tests/.
 * Uses @typescript-eslint for TS-aware rules and eslint-plugin-react-hooks
 * to enforce correct hook usage in the example MVVM layer.
 */
module.exports = {
  root: true,

  parser: '@typescript-eslint/parser',

  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
    ecmaFeatures: {
      jsx: true,
    },
    // Enable type-aware linting (slower but more accurate)
    // project: './tsconfig.json',
  },

  plugins: [
    '@typescript-eslint',
    'react',
    'react-hooks',
  ],

  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
  ],

  settings: {
    react: {
      version: 'detect',
    },
  },

  env: {
    node: true,
    es2020: true,
  },

  rules: {
    // ── TypeScript ────────────────────────────────────────────────────────────
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/no-non-null-assertion': 'warn',
    '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],

    // ── General ───────────────────────────────────────────────────────────────
    'no-console': 'warn',
    'eqeqeq': ['error', 'always'],
    'prefer-const': 'error',
    'no-var': 'error',

    // ── React ─────────────────────────────────────────────────────────────────
    'react/prop-types': 'off',           // TypeScript handles this
    'react/react-in-jsx-scope': 'off',   // Not needed with new JSX transform
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'warn',
  },

  overrides: [
    {
      // Relax some rules in test files
      files: ['tests/**/*.ts', '**/*.test.ts', '**/*.spec.ts'],
      env: {
        jest: true,
      },
      rules: {
        '@typescript-eslint/no-explicit-any': 'off',
        'no-console': 'off',
      },
    },
  ],

  ignorePatterns: [
    'lib/',
    'node_modules/',
    'android/',
    'windows/',
    '*.js',           // ignore root JS config files from self-linting
  ],
};
