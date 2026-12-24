import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettierConfig from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import prettier from 'eslint-plugin-prettier';

const PUBLIC_API = 'index.ts';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettierConfig,
  globalIgnores(['.next/**', 'next-env.d.ts', 'public/**']),
  {
    files: ['**/*.{ts,tsx,mjs}'],
    plugins: { prettier },
    rules: {
      'prettier/prettier': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'react/forbid-dom-props': ['error', { forbid: ['style'] }],
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-import-type-side-effects': 'error',
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'boundaries/elements': [
        { type: 'app', pattern: 'app/**' },
        { type: 'views', pattern: 'views/*', capture: ['slice'] },
        { type: 'widgets', pattern: 'widgets/*', capture: ['slice'] },
        { type: 'features', pattern: 'features/*', capture: ['slice'] },
        { type: 'entities', pattern: 'entities/*', capture: ['slice'] },
        { type: 'shared', pattern: 'shared/**' },
      ],
      'import/resolver': {
        typescript: { project: './tsconfig.json' },
      },
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { type: 'app' } },
              allow: {
                to: [
                  { element: { type: ['app', 'shared'] } },
                  {
                    element: {
                      type: ['views', 'widgets', 'features', 'entities'],
                      internalPath: PUBLIC_API,
                    },
                  },
                ],
              },
            },
            {
              from: { element: { type: 'views' } },
              allow: {
                to: [
                  {
                    element: {
                      type: ['widgets', 'features', 'entities'],
                      internalPath: PUBLIC_API,
                    },
                  },
                  { element: { type: 'shared' } },
                ],
              },
            },
            {
              from: { element: { type: 'widgets' } },
              allow: {
                to: [
                  { element: { type: ['features', 'entities'], internalPath: PUBLIC_API } },
                  { element: { type: 'shared' } },
                ],
              },
            },
            {
              from: { element: { type: 'features' } },
              allow: {
                to: [
                  { element: { type: ['features', 'entities'], internalPath: PUBLIC_API } },
                  { element: { type: 'shared' } },
                ],
              },
            },
            {
              from: { element: { type: 'entities' } },
              allow: { to: { element: { type: 'shared' } } },
            },
            {
              from: { element: { type: 'shared' } },
              allow: { to: { element: { type: 'shared' } } },
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
