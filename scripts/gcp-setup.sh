#!/usr/bin/env bash
# One-time setup of a GCP project for FakeJet. Safe to run again: it skips what already exists.
#
#   scripts/gcp-setup.sh
#
# Creates:
#   - the APIs Cloud Run deploys from source need
#   - a Cloud Storage bucket, <project>-fakejet-db, where Litestream keeps each environment's database
#   - a service account, fakejet-run, that the Cloud Run services run as, with access to that bucket
#
# Settings (environment variables), the same as scripts/deploy.sh:
#   GCP_PROJECT  project to set up (default: the gcloud config's project)
#   GCP_REGION   region for the bucket (default: australia-southeast1)
#   GCP_BUCKET   bucket name (default: <project>-fakejet-db)
set -euo pipefail

project="${GCP_PROJECT:-$(gcloud config get-value project 2>/dev/null || true)}"
region="${GCP_REGION:-australia-southeast1}"
if [[ -z "$project" ]]; then
  echo "No GCP project. Run 'gcloud config set project <id>' or set GCP_PROJECT." >&2
  exit 1
fi
bucket="${GCP_BUCKET:-$project-fakejet-db}"
sa="fakejet-run@$project.iam.gserviceaccount.com"

echo "Enabling APIs in $project..."
gcloud services enable --project "$project" \
  run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  storage.googleapis.com iam.googleapis.com

if gcloud storage buckets describe "gs://$bucket" --project "$project" >/dev/null 2>&1; then
  echo "Bucket gs://$bucket already exists."
else
  echo "Creating bucket gs://$bucket in $region..."
  gcloud storage buckets create "gs://$bucket" --project "$project" --location "$region" --uniform-bucket-level-access
fi

if gcloud iam service-accounts describe "$sa" --project "$project" >/dev/null 2>&1; then
  echo "Service account $sa already exists."
else
  echo "Creating service account $sa..."
  gcloud iam service-accounts create fakejet-run --project "$project" --display-name "FakeJet Cloud Run"
fi

# A new service account can take a few seconds to be usable in IAM bindings.
echo "Giving $sa read and write access to gs://$bucket..."
for attempt in 1 2 3 4 5 6; do
  if gcloud storage buckets add-iam-policy-binding "gs://$bucket" \
    --member "serviceAccount:$sa" --role roles/storage.objectUser >/dev/null; then
    break
  fi
  [[ $attempt == 6 ]] && exit 1
  echo "Not ready yet, retrying in 10 seconds..."
  sleep 10
done

# 'gcloud run deploy --source' builds with Cloud Build, which runs as the Compute Engine default service account.
# Newer projects don't give that account the permissions the build needs, so grant them.
number="$(gcloud projects describe "$project" --format 'value(projectNumber)')"
echo "Letting Cloud Build build and deploy the image..."
gcloud projects add-iam-policy-binding "$project" \
  --member "serviceAccount:$number-compute@developer.gserviceaccount.com" \
  --role roles/run.builder --condition None >/dev/null

echo
echo "Done. Deploy with 'npm run deploy:dev' (main branch) or 'npm run deploy:sit' (sit branch)."
