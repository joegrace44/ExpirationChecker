#!/usr/bin/env node
// copy fresh AWS Academy Learner Lab credentials into the GitHub repository secrets.
//
// Learner Lab credentials stop working when the lab session ends (after at
// most 4 hours), so the deploy job needs new ones each session. instead of
// editing three secrets by hand:
//
//   1. start the lab, open "AWS Details" and click "Show" next to AWS CLI.
//   2. copy the whole block (it starts with [default]) into a file, e.g. creds.txt
//      (creds.txt is in .gitignore, so it can't be committed by mistake).
//   3. run:  node scripts/set-aws-secrets.mjs creds.txt
//
// needs the GitHub CLI (https://cli.github.com), logged in with `gh auth login`,
// and must run inside the repository folder
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const KEYS = {
  aws_access_key_id: 'AWS_ACCESS_KEY_ID',
  aws_secret_access_key: 'AWS_SECRET_ACCESS_KEY',
  aws_session_token: 'AWS_SESSION_TOKEN',
};

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/set-aws-secrets.mjs creds.txt');
  process.exit(2);
}

const values = {};
for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
  const [key, ...rest] = line.split('=');
  const name = KEYS[key?.trim().toLowerCase()];
  if (name) values[name] = rest.join('=').trim();
}

const missing = Object.values(KEYS).filter((name) => !values[name]);
if (missing.length) {
  console.error(`Couldn't find ${missing.join(', ')} in ${file}.`);
  process.exit(1);
}

for (const [name, value] of Object.entries(values)) {
  execFileSync('gh', ['secret', 'set', name, '--body', value], { stdio: 'inherit' });
  console.log(`Updated ${name}`);
}
console.log('Done. Re-run the failed workflow in GitHub Actions, or push a commit.');
