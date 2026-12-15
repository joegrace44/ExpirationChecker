// all settings come from environment variables (12-factor). on AWS the
// CloudFormation stack sets them on the Elastic Beanstalk environment
const fs = require('node:fs');
const path = require('node:path');

const AUTH_MODES = ['cognito', 'local'];

function readBuildInfo() {
  // written by scripts/bundle.mjs into the deployment bundle; absent locally
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, 'build_info.json'), 'utf8'));
  } catch {
    return {};
  }
}

function loadConfig(env = process.env) {
  const config = {
    env: env.NODE_ENV || 'development',
    port: Number(env.PORT || 3000),
    authMode: env.AUTH_MODE || 'cognito',
    cognito: {
      userPoolId: env.COGNITO_USER_POOL_ID || null,
      clientId: env.COGNITO_CLIENT_ID || null,
    },
    db: {
      host: env.DB_HOST || '127.0.0.1',
      port: Number(env.DB_PORT || 3306),
      user: env.DB_USER || 'root',
      password: env.DB_PASSWORD || '',
      database: env.DB_NAME || 'expirycheck',
    },
    awsRegion: env.APP_REGION || env.AWS_REGION || 'us-east-1',
    snsTopicArn: env.SNS_TOPIC_ARN || null,
    jobSecret: env.JOB_SECRET || null,
    soonDays: Number(env.ALERT_SOON_DAYS || 3),
    timeZone: env.TIME_ZONE || 'Europe/Dublin',
    appUrl: env.APP_URL || null,
    commit: env.GIT_COMMIT || readBuildInfo().commit || 'local',
  };

  if (!AUTH_MODES.includes(config.authMode)) {
    throw new Error(`AUTH_MODE must be one of: ${AUTH_MODES.join(', ')}.`);
  }
  if (config.authMode === 'local' && config.env === 'production') {
    // local mode trusts unsigned tokens, so it must never run on the real server
    throw new Error('AUTH_MODE=local is for development and tests only, not production.');
  }
  if (config.authMode === 'cognito' && (!config.cognito.userPoolId || !config.cognito.clientId)) {
    throw new Error('COGNITO_USER_POOL_ID and COGNITO_CLIENT_ID are required when AUTH_MODE=cognito.');
  }
  if (!Number.isInteger(config.soonDays) || config.soonDays < 0) {
    throw new Error('ALERT_SOON_DAYS must be a whole number, 0 or more.');
  }
  return config;
}

module.exports = { loadConfig, AUTH_MODES };
