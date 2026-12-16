import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// settings are read from VITE_* environment variables at build time.
// the CI/CD pipeline sets them from the CloudFormation stack outputs.
//   VITE_AUTH_MODE            cognito (default) or local (development and tests only)
//   VITE_COGNITO_USER_POOL_ID e.g. us-east-1_AbCdEf123
//   VITE_COGNITO_CLIENT_ID    the user pool app client id
//   VITE_API_BASE_URL         defaults to /api (CloudFront sends /api/* to the backend)
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const userPoolId = env.VITE_COGNITO_USER_POOL_ID ?? '';
  const config = {
    authMode: env.VITE_AUTH_MODE || 'cognito',
    apiBaseUrl: env.VITE_API_BASE_URL || '/api',
    cognitoUserPoolId: userPoolId,
    cognitoClientId: env.VITE_COGNITO_CLIENT_ID ?? '',
    cognitoRegion: userPoolId.split('_')[0] || 'us-east-1',
    commit: (process.env.GIT_COMMIT || 'local').slice(0, 7),
  };
  return {
    plugins: [react()],
    define: { __APP_CONFIG__: JSON.stringify(config) },
    server: {
      port: 5173,
      // in development, /api calls go to the local API, the same way CloudFront routes them in production
      proxy: { '/api': env.VITE_API_PROXY || 'http://localhost:3000' },
    },
    preview: { port: 4173, proxy: { '/api': env.VITE_API_PROXY || 'http://localhost:3000' } },
    build: { outDir: 'dist', sourcemap: false },
  };
});
