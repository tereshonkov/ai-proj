const lintStagedConfig = {
  "*.{ts,tsx}": ["eslint --fix --max-warnings=0", "prettier --write"],

  "*.{mjs,json,md,css,scss}": "prettier --write",
};

export default lintStagedConfig;
