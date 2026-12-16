#!/usr/bin/env bash
# Deploy Expiration Check to AWS. Used by the GitHub Actions pipeline; you can also run it yourself from Git Bash or the Learner Lab terminal.
#
#   bash scripts/aws-deploy.sh infra        create/update the CloudFormation stack
#   bash scripts/aws-deploy.sh api          bundle the API and deploy it to Elastic Beanstalk
#   bash scripts/aws-deploy.sh web          build the React app and upload it to S3 + CloudFront
#   bash scripts/aws-deploy.sh smoke-user   create/reset the Cognito user the smoke test signs in as
#   bash scripts/aws-deploy.sh outputs      print the stack outputs
#   bash scripts/aws-deploy.sh destroy      empty the web bucket and delete the whole stack
#
# Needs AWS credentials in the environment. "infra" also needs DB_PASSWORD
# and JOB_SECRET. Optional: STACK_NAME (default expiration-check), GITHUB_SHA.
set -euo pipefail

STACK="${STACK_NAME:-expiration-check}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
COMMIT="${GITHUB_SHA:-$(git -C "$ROOT" rev-parse HEAD 2>/dev/null || echo local)}"
SHORT="${COMMIT:0:7}"

output() {
  aws cloudformation describe-stacks --stack-name "$STACK" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
}

github_output() {
  # Make a value available to later steps of the GitHub Actions job.
  if [[ -n "${GITHUB_OUTPUT:-}" ]]; then echo "$1=$2" >> "$GITHUB_OUTPUT"; fi
}

deploy_infra() {
  : "${DB_PASSWORD:?Set DB_PASSWORD (GitHub secret DB_PASSWORD)}"
  : "${JOB_SECRET:?Set JOB_SECRET (GitHub secret JOB_SECRET)}"
  local account status platform
  account="$(aws sts get-caller-identity --query Account --output text)"
  status="$(aws cloudformation describe-stacks --stack-name "$STACK" --query 'Stacks[0].StackStatus' --output text 2>/dev/null || echo NONE)"

  if [[ "$status" == "ROLLBACK_COMPLETE" ]]; then
    # A first attempt that failed can't be updated, only deleted and recreated.
    echo "Stack $STACK failed to create last time; deleting it before trying again."
    aws cloudformation delete-stack --stack-name "$STACK"
    aws cloudformation wait stack-delete-complete --stack-name "$STACK"
    status=NONE
  fi

  if [[ "$status" == "NONE" ]]; then
    # Newest Node.js platform on Amazon Linux 2023.
    platform="$(aws elasticbeanstalk list-available-solution-stacks \
      --query "SolutionStacks[?contains(@, 'Amazon Linux 2023') && contains(@, 'Node.js 22')] | [0]" --output text)"
    if [[ "$platform" == "None" || -z "$platform" ]]; then
      platform="$(aws elasticbeanstalk list-available-solution-stacks \
        --query "SolutionStacks[?contains(@, 'Amazon Linux 2023') && contains(@, 'Node.js 20')] | [0]" --output text)"
    fi
  else
    # Keep the platform the environment already runs, so a deploy never upgrades it by surprise.
    platform="$(aws cloudformation describe-stacks --stack-name "$STACK" \
      --query "Stacks[0].Parameters[?ParameterKey=='SolutionStackName'].ParameterValue" --output text)"
  fi
  echo "Platform: $platform"

  echo "Deploying stack $STACK (the first run takes 15-25 minutes: RDS and CloudFront are slow to create)..."
  if ! aws cloudformation deploy \
    --template-file "$ROOT/infra/expiration-check.yaml" \
    --stack-name "$STACK" \
    --no-fail-on-empty-changeset \
    --parameter-overrides \
      "ProjectName=$STACK" \
      "DbPassword=$DB_PASSWORD" \
      "JobSecret=$JOB_SECRET" \
      "SolutionStackName=$platform" \
      "ApiCnamePrefix=$STACK-$account"; then
    echo "::error::CloudFormation deploy failed. The events that explain why:"
    aws cloudformation describe-stack-events --stack-name "$STACK" \
      --query "StackEvents[?contains(ResourceStatus, 'FAILED')].[LogicalResourceId, ResourceStatusReason]" \
      --output table | head -40
    exit 1
  fi
  print_outputs
}

deploy_api() {
  local app env label bucket key deployed health
  app="$(output EbApplicationName)"
  env="$(output EbEnvironmentName)"
  label="api-$SHORT-$(date +%Y%m%d%H%M%S)"

  echo "Bundling the API (commit $SHORT)..."
  GIT_COMMIT="$COMMIT" npm run bundle --workspace backend --silent
  mkdir -p "$ROOT/dist"
  rm -f "$ROOT/dist/api.zip"
  (cd "$ROOT/backend/build/api" && zip -qr "$ROOT/dist/api.zip" .)

  bucket="$(aws elasticbeanstalk create-storage-location --query S3Bucket --output text)"
  key="$app/$label.zip"
  aws s3 cp "$ROOT/dist/api.zip" "s3://$bucket/$key" --only-show-errors
  aws elasticbeanstalk create-application-version --application-name "$app" --version-label "$label" \
    --description "Commit $COMMIT" --source-bundle "S3Bucket=$bucket,S3Key=$key" >/dev/null

  echo "Deploying $label to $env..."
  aws elasticbeanstalk wait environment-updated --environment-names "$env"
  aws elasticbeanstalk update-environment --environment-name "$env" --version-label "$label" >/dev/null
  aws elasticbeanstalk wait environment-updated --environment-names "$env"

  read -r deployed health <<<"$(aws elasticbeanstalk describe-environments --environment-names "$env" \
    --query 'Environments[0].[VersionLabel, Health]' --output text)"
  echo "Environment $env is running $deployed (health: $health)"
  if [[ "$deployed" != "$label" ]]; then
    echo "::error::The deploy failed or was rolled back. Check the environment's Events and Logs in the Elastic Beanstalk console."
    exit 1
  fi
  if [[ "$health" == "Red" ]]; then
    echo "::error::The environment is unhealthy after the deploy. Check its logs in the Elastic Beanstalk console."
    exit 1
  fi
}

deploy_web() {
  local bucket distribution pool client
  bucket="$(output WebBucketName)"
  distribution="$(output DistributionId)"
  pool="$(output UserPoolId)"
  client="$(output UserPoolClientId)"

  echo "Building the front-end for user pool $pool..."
  VITE_AUTH_MODE=cognito VITE_COGNITO_USER_POOL_ID="$pool" VITE_COGNITO_CLIENT_ID="$client" \
    GIT_COMMIT="$COMMIT" npm run build --workspace frontend --silent

  echo "Uploading to s3://$bucket..."
  # Hashed asset files never change, so browsers can cache them for a year.
  aws s3 sync "$ROOT/frontend/dist/assets" "s3://$bucket/assets" \
    --cache-control "public,max-age=31536000,immutable" --only-show-errors
  # index.html must always be fresh so new deploys show up straight away.
  aws s3 sync "$ROOT/frontend/dist" "s3://$bucket" --exclude "assets/*" --delete \
    --cache-control "no-cache" --only-show-errors
  aws cloudfront create-invalidation --distribution-id "$distribution" --paths "/index.html" "/" >/dev/null
  echo "Front-end live at $(output WebUrl)"
}

smoke_user() {
  # A confirmed Cognito user for the Playwright smoke test. A fresh random password every run.
  local pool email password
  pool="$(output UserPoolId)"
  email="smoke-test@example.com"
  password="Smoke-$(openssl rand -hex 10)A1"
  aws cognito-idp admin-create-user --user-pool-id "$pool" --username "$email" --message-action SUPPRESS \
    --user-attributes Name=email,Value="$email" Name=email_verified,Value=true >/dev/null 2>&1 || true
  aws cognito-idp admin-set-user-password --user-pool-id "$pool" --username "$email" \
    --password "$password" --permanent
  if [[ -n "${GITHUB_ENV:-}" ]]; then
    echo "::add-mask::$password"
    { echo "E2E_USER_EMAIL=$email"; echo "E2E_USER_PASSWORD=$password"; } >> "$GITHUB_ENV"
  fi
  echo "Smoke-test user $email is ready."
}

destroy_stack() {
  local status bucket
  status="$(aws cloudformation describe-stacks --stack-name "$STACK" --query 'Stacks[0].StackStatus' --output text 2>/dev/null || echo NONE)"
  if [[ "$status" == "NONE" ]]; then
    echo "Stack $STACK does not exist, so there is nothing to destroy."
    return 0
  fi
  # CloudFormation can't delete a bucket that still has files in it.
  bucket="$(output WebBucketName 2>/dev/null || true)"
  if [[ -n "$bucket" && "$bucket" != "None" ]]; then
    echo "Emptying s3://$bucket..."
    aws s3 rm "s3://$bucket" --recursive --only-show-errors || true
  fi
  echo "Deleting stack $STACK (this takes 10-20 minutes: CloudFront and RDS are slow to delete)..."
  aws cloudformation delete-stack --stack-name "$STACK"
  if ! aws cloudformation wait stack-delete-complete --stack-name "$STACK"; then
    echo "::error::The stack did not delete cleanly. The events that explain why:"
    aws cloudformation describe-stack-events --stack-name "$STACK" \
      --query "StackEvents[?contains(ResourceStatus, 'FAILED')].[LogicalResourceId, ResourceStatusReason]" \
      --output table | head -40
    exit 1
  fi
  echo "Stack $STACK deleted."
}

print_outputs() {
  aws cloudformation describe-stacks --stack-name "$STACK" --query 'Stacks[0].Outputs[].[OutputKey, OutputValue]' --output table
  github_output web_url "$(output WebUrl)"
}

case "${1:-}" in
  infra) deploy_infra ;;
  api) deploy_api ;;
  web) deploy_web ;;
  smoke-user) smoke_user ;;
  outputs) print_outputs ;;
  destroy) destroy_stack ;;
  *)
    echo "Usage: bash scripts/aws-deploy.sh infra|api|web|smoke-user|outputs|destroy" >&2
    exit 2
    ;;
esac
