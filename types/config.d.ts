import type { Plugin } from './index.js';

/** A commitlint configuration that turns the rules of this plugin on with their defaults. */
declare const config: {
  extends: string[];
  plugins: Plugin[];
  rules: Record<string, [0 | 1 | 2, 'always' | 'never', unknown?]>;
};

export default config;
