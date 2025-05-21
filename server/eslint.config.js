export default [
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module'
    },
    env: {
      node: true,
      es2021: true
    },
    rules: {
    
      'no-unused-vars': 'warn',
      'no-console': 'off'
    }
  }
];
