/**
 * https://commitlint.js.org/reference/rules-configuration.html
 * https://commitlint.js.org/reference/rules.html
 */

import type { UserConfig } from '@commitlint/types';

const Configuration: UserConfig = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat', // New feature
        'fix', // Bug fix
        'docs', // Documentation changes
        'style', // Code style changes (formatting, missing semi-colons, etc)
        'refactor', // Code refactoring
        'perf', // Performance improvements
        'test', // Adding or updating tests
        'build', // Build system or external dependencies
        'ci', // CI/CD changes
        'chore', // Other changes that don't modify src or test files
        'revert', // Revert a previous commit
      ],
    ],
    'type-case': [2, 'always', 'lower-case'],
    'type-empty': [2, 'never'],
    'subject-empty': [2, 'never'],
    'subject-full-stop': [2, 'never', '.'],
    'header-max-length': [2, 'always', 100],
    'no-claude-footer': [2, 'always'],
  },
  plugins: [
    {
      rules: {
        'no-claude-footer': (parsed) => {
          const message = parsed.raw;
          const hasClaude =
            message?.includes('Generated with [Claude Code]') ||
            message?.includes('Co-Authored-By: Claude');

          return [
            !hasClaude,
            'Commit message must not contain Claude Code footer. Remove "Generated with [Claude Code]" and "Co-Authored-By: Claude" lines.',
          ];
        },
      },
    },
  ],
};

export default Configuration;
