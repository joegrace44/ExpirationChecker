const { loadConfig } = require('../../src/config');

test('refuses local (unsigned) tokens in production', () => {
  expect(() => loadConfig({ AUTH_MODE: 'local', NODE_ENV: 'production' })).toThrow(/not production/);
});
