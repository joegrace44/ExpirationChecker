// authentication (FR1, NFR1): every /api route except health and the
// scheduled job needs a valid token in "Authorization: Bearer <token>".
//
// in production the token is a Cognito ID token, checked against the user
// pool's public keys with aws-jwt-verify (signature, expiry, issuer and app
// client). for local development and automated tests there is a "local"
// mode with unsigned tokens; config.js refuses to start it in production
const { CognitoJwtVerifier } = require('aws-jwt-verify');
const { HttpError } = require('../errors');

function cognitoVerifier({ userPoolId, clientId }) {
  const verifier = CognitoJwtVerifier.create({ userPoolId, clientId, tokenUse: 'id' });
  return async (token) => {
    const claims = await verifier.verify(token);
    return { sub: claims.sub, email: claims.email };
  };
}

// local tokens look like "local.<base64url JSON {sub, email}>"
function createLocalToken({ sub, email }) {
  return `local.${Buffer.from(JSON.stringify({ sub, email })).toString('base64url')}`;
}

function localVerifier() {
  return async (token) => {
    if (!token.startsWith('local.')) throw new Error('Not a local token.');
    const claims = JSON.parse(Buffer.from(token.slice('local.'.length), 'base64url').toString('utf8'));
    if (typeof claims.sub !== 'string' || !claims.sub || typeof claims.email !== 'string' || !claims.email) {
      throw new Error('Local token is missing sub or email.');
    }
    return { sub: claims.sub, email: claims.email };
  };
}

function createVerifier(config) {
  return config.authMode === 'local' ? localVerifier() : cognitoVerifier(config.cognito);
}

function requireAuth(verifyToken) {
  return async (req, res, next) => {
    const [scheme, token] = (req.get('authorization') || '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      return next(new HttpError(401, 'unauthorized', 'Sign in to continue.'));
    }
    try {
      const claims = await verifyToken(token);
      req.user = { id: claims.sub, email: claims.email };
      return next();
    } catch {
      return next(new HttpError(401, 'unauthorized', 'Your session has expired. Sign in again.'));
    }
  };
}

module.exports = { requireAuth, createVerifier, cognitoVerifier, localVerifier, createLocalToken };
