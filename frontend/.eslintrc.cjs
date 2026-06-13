// .eslintrc.cjs for frontend (React)
module.exports = {
  env: {
    browser: true,
    es2022: true
  },
  extends: ['eslint:recommended', 'plugin:react/recommended', 'prettier'],
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module'
  },
  plugins: ['react'],
  settings: {
    react: { version: 'detect' }
  },
  rules: {}
};
