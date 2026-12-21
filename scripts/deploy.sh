#!/usr/bin/env bash
# Deploys FakeJet to Cloud Run.
#
#   scripts/deploy.sh dev    # from the main branch -> Cloud Run service fakejet-dev
#   scripts/deploy.sh sit    # from the sit branch  -> Cloud Run service fakejet-sit
#
# Run scripts/gcp-setup.sh once per project first.
#
# Settings (environment variables):
#   GCP_PROJECT  project to deploy to (default: the gcloud config's project)
#   GCP_REGION   Cloud Run region (default: australia-southeast1)
#   GCP_BUCKET   bucket for the database backups (default: <project>-fakejet-db)
#   ALLOW_DIRTY  set to 1 to deploy with uncommitted changes (the deployed commit is then marked "-dirty")
set -euo pipefail

env="${1:-}"
case "$env" in
  dev) branch=main ;;
  sit) branch=sit ;;
  *)
    echo "Usage: $0 dev|sit" >&2
    exit 1
    ;;
esac

cd "$(dirname "$0")/.."

project="${GCP_PROJECT:-$(gcloud config get-value project 2>/dev/null || true)}"
region="${GCP_REGION:-australia-southeast1}"
service="fakejet-$env"

if [[ -z "$project" ]]; then
  echo "No GCP project. Run 'gcloud config set project <id>' or set GCP_PROJECT." >&2
  exit 1
fi
bucket="${GCP_BUCKET:-$project-fakejet-db}"
sa="fakejet-run@$project.iam.gserviceaccount.com"
if ! gcloud storage buckets describe "gs://$bucket" --project "$project" >/dev/null 2>&1; then
  echo "Bucket gs://$bucket doesn't exist. Run scripts/gcp-setup.sh first." >&2
  exit 1
fi

current="$(git rev-parse --abbrev-ref HEAD)"
if [[ "$current" != "$branch" ]]; then
  echo "$env deploys from the '$branch' branch, but '$current' is checked out. Run 'git switch $branch' first." >&2
  exit 1
fi

commit="$(git rev-parse --short HEAD)"
if [[ -n "$(git status --porcelain)" ]]; then
  if [[ "${ALLOW_DIRTY:-}" != 1 ]]; then
    echo "There are uncommitted changes, which would be deployed too. Commit or stash them, or set ALLOW_DIRTY=1." >&2
    exit 1
  fi
  commit="$commit-dirty"
fi

# Warn, not fail, when the branch differs from what's on GitHub: a local-only deploy is sometimes what you want.
if upstream="$(git rev-parse --abbrev-ref '@{upstream}' 2>/dev/null)"; then
  git fetch --quiet "${upstream%%/*}" "$branch" || true
  if [[ "$(git rev-parse HEAD)" != "$(git rev-parse "$upstream")" ]]; then
    echo "Warning: $branch is not the same as $upstream. Deploying the local copy." >&2
  fi
else
  echo "Warning: $branch has no upstream branch on GitHub. Deploying the local copy." >&2
fi

echo "Deploying $branch ($commit) to $service in $project ($region)..."

# The database is SQLite on the instance's in-memory disk. Litestream (docker/entrypoint.sh) restores it from
# gs://$bucket/$env when an instance starts and backs up every change, so it survives deploys and idle shutdowns.
#   --max-instances 1     each instance has its own copy, so two at once would show different data and
#                         overwrite each other's backups
#   --no-cpu-throttling   keeps the CPU on between requests, so Litestream can back up in the background
gcloud run deploy "$service" \
  --project "$project" \
  --region "$region" \
  --source . \
  --service-account "$sa" \
  --allow-unauthenticated \
  --min-instances 0 \
  --max-instances 1 \
  --no-cpu-throttling \
  --memory 512Mi \
  --set-env-vars "APP_ENV=$env,APP_COMMIT=$commit,LITESTREAM_REPLICA_URL=gs://$bucket/$env" \
  --labels "app=fakejet,env=$env" \
  --quiet

# Cloud Run gives a service two URLs. status.url is the older, random-looking one; prefer the predictable
# https://<service>-<project number>.<region>.run.app, which is listed in the run.googleapis.com/urls annotation.
urls="$(gcloud run services describe "$service" --project "$project" --region "$region" \
  --format 'value(metadata.annotations."run.googleapis.com/urls")')"
url="$(grep -oE "https://$service-[0-9]+\.$region\.run\.app" <<<"$urls" | head -1 || true)"
if [[ -z "$url" ]]; then
  url="$(gcloud run services describe "$service" --project "$project" --region "$region" --format 'value(status.url)')"
fi
echo
echo "Deployed: $url"
echo "Check it: curl $url/api/health"
