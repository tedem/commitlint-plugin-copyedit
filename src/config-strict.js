// The whole house style: every rule of the plugin, plus the form of the message. No scope, a
// header of at most 50 characters, and a body wrapped like Git's own messages.
import config from './config.js';

export default {
  ...config,
  rules: {
    ...config.rules,
    'type-enum': [2, 'always', ['feat', 'fix', 'refactor', 'perf', 'docs', 'test', 'style', 'build', 'ci', 'chore']],
    'scope-empty': [2, 'always'],
    'header-max-length': [2, 'always', 50],
    'body-leading-blank': [2, 'always'],
    'footer-leading-blank': [2, 'always'],
    'body-max-line-length': [2, 'always', 72],
  },
};
