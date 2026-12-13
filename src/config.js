// Every rule of the plugin, on with its defaults, over `@commitlint/config-conventional`.
// Turn one off with `[0]`, or pass options as the third value of its rule.
import plugin from './index.js';

export default {
  extends: ['@commitlint/config-conventional'],
  plugins: [plugin],
  rules: {
    'type-fits-files': [2, 'always'],
    'subject-starts-with-verb': [2, 'always'],
    'names-spelled-by-makers': [2, 'always'],
    'code-in-backticks': [2, 'always'],
    'no-change-origin': [2, 'always'],
    'breaking-change-both': [2, 'always'],
    'subject-no-articles': [2, 'always'],
    'american-english': [2, 'always'],
  },
};
