import globals from 'globals';
import pluginJs from '@eslint/js';

export default [
  {
    languageOptions: { 
      globals: {
        ...globals.node,
        ...globals.jest
      } 
    }
  },
  pluginJs.configs.recommended,
  {
    rules: {
      'indent': ['error', 2],
      'quotes': ['error', 'single'],
      'semi': ['error', 'always'],
      'no-unused-vars': ['error', { 'argsIgnorePattern': '^_', 'varsIgnorePattern': '^_', 'caughtErrorsIgnorePattern': '^_' }],
      'no-console': 'off'
    }
  }
];
