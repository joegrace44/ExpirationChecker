module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/test/setup.js'],
  moduleNameMapper: {
    '\\.(css)$': 'identity-obj-proxy',
  },
  globals: {
    __APP_CONFIG__: {
      authMode: 'local',
      apiBaseUrl: '/api',
      cognitoRegion: 'us-east-1',
      cognitoUserPoolId: '',
      cognitoClientId: '',
      commit: 'test',
    },
  },
  collectCoverageFrom: ['src/**/*.{js,jsx}', '!src/main.jsx'],
};
