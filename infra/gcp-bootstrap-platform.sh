#!/usr/bin/env bash
set -euo pipefail

# Idempotent bootstrap for the dedicated `gabriel-spotlight` GCP project.
# Safe to re-run. Does NOT apply `--no-default-url` so initial `*.run.app`
# smoke tests work; run `infra/gcp-lockdown-default-urls.sh` after TLS is live.

GCLOUD_ACCOUNT="${GCLOUD_ACCOUNT:-gchinonavarro@gmail.com}"
PROJECT_ID="gabriel-spotlight"
BILLING_ACCOUNT="01D881-EC81FE-41D185"
REGION="us-central1"
AR_REPO="spotlight"
PUBLIC_BUCKET="gabriel-spotlight-public"
PRIVATE_BUCKET="gabriel-spotlight-private"
WIF_POOL="spotlight-github-pool"
WIF_PROVIDER="github-provider"
OWNER_GITHUB_ID="40647204"
BIO_REPO_ID="955745713"
PLACEHOLDER_IMAGE="us-docker.pkg.dev/cloudrun/container/hello"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
gc() {
  CLOUDSDK_CORE_DISABLE_PROMPTS=1 gcloud --account="${GCLOUD_ACCOUNT}" "$@"
}

echo "==> 1. Ensure project ${PROJECT_ID} exists and billing is linked"
if ! gc projects describe "${PROJECT_ID}" >/dev/null 2>&1; then
  gc projects create "${PROJECT_ID}" --name="Gabriel Spotlight"
fi
gc billing projects link "${PROJECT_ID}" --billing-account="${BILLING_ACCOUNT}" >/dev/null
PROJECT_NUMBER="$(gc projects describe "${PROJECT_ID}" --format='value(projectNumber)')"
echo "    PROJECT_NUMBER=${PROJECT_NUMBER}"

echo "==> 2. Enable required GCP APIs"
gc services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  iamcredentials.googleapis.com \
  iam.googleapis.com \
  firestore.googleapis.com \
  storage.googleapis.com \
  secretmanager.googleapis.com \
  --project="${PROJECT_ID}"

echo "==> 3. Ensure Artifact Registry repository and cleanup policy"
if ! gc artifacts repositories describe "${AR_REPO}" --location="${REGION}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gc artifacts repositories create "${AR_REPO}" \
    --repository-format=docker \
    --location="${REGION}" \
    --description="Container images for Spotlight web, studio, and staging services" \
    --project="${PROJECT_ID}"
fi
gc artifacts repositories set-cleanup-policies "${AR_REPO}" \
  --location="${REGION}" \
  --project="${PROJECT_ID}" \
  --policy="${SCRIPT_DIR}/ar-cleanup-policy.json" \
  --no-dry-run >/dev/null

echo "==> 4. Ensure dual GCS buckets (public & private, Uniform Bucket-Level Access)"
if ! gc storage buckets describe "gs://${PUBLIC_BUCKET}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gc storage buckets create "gs://${PUBLIC_BUCKET}" \
    --project="${PROJECT_ID}" \
    --location="${REGION}" \
    --uniform-bucket-level-access
fi
if ! gc storage buckets describe "gs://${PRIVATE_BUCKET}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gc storage buckets create "gs://${PRIVATE_BUCKET}" \
    --project="${PROJECT_ID}" \
    --location="${REGION}" \
    --uniform-bucket-level-access \
    --public-access-prevention
else
  gc storage buckets update "gs://${PRIVATE_BUCKET}" \
    --uniform-bucket-level-access \
    --public-access-prevention >/dev/null
fi

echo "==> 5. Ensure Firestore Native (default) database"
if ! gc firestore databases describe --database="(default)" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gc firestore databases create \
    --database="(default)" \
    --location="${REGION}" \
    --type=firestore-native \
    --project="${PROJECT_ID}"
fi

echo "==> 6. Ensure 5 least-privilege Service Accounts"
create_sa() {
  local name="$1" display="$2"
  if ! gc iam service-accounts describe "${name}@${PROJECT_ID}.iam.gserviceaccount.com" --project="${PROJECT_ID}" >/dev/null 2>&1; then
    gc iam service-accounts create "${name}" --display-name="${display}" --project="${PROJECT_ID}"
  fi
}

create_sa "spotlight-prod-deployer" "GitHub Actions prod deployer (main branch only)"
create_sa "spotlight-staging-deployer" "GitHub Actions staging deployer (any branch)"
create_sa "spotlight-web-runtime" "Runtime SA for public spotlight-web"
create_sa "spotlight-studio-runtime" "Runtime SA for private spotlight-studio"
create_sa "spotlight-staging-runtime" "Runtime SA for spotlight-web-staging"

PROD_DEPLOYER="spotlight-prod-deployer@${PROJECT_ID}.iam.gserviceaccount.com"
STAGING_DEPLOYER="spotlight-staging-deployer@${PROJECT_ID}.iam.gserviceaccount.com"
WEB_SA="spotlight-web-runtime@${PROJECT_ID}.iam.gserviceaccount.com"
STUDIO_SA="spotlight-studio-runtime@${PROJECT_ID}.iam.gserviceaccount.com"
STAGING_SA="spotlight-staging-runtime@${PROJECT_ID}.iam.gserviceaccount.com"

echo "==> 7. Bind resource-level Artifact Registry writer (NO project-level run.admin)"
for deployer in "${PROD_DEPLOYER}" "${STAGING_DEPLOYER}"; do
  gc artifacts repositories add-iam-policy-binding "${AR_REPO}" \
    --location="${REGION}" \
    --project="${PROJECT_ID}" \
    --member="serviceAccount:${deployer}" \
    --role="roles/artifactregistry.writer" \
    --quiet >/dev/null
done

echo "==> 8. Bind per-SA iam.serviceAccountUser"
for target_sa in "${WEB_SA}" "${STUDIO_SA}"; do
  gc iam service-accounts add-iam-policy-binding "${target_sa}" \
    --project="${PROJECT_ID}" \
    --member="serviceAccount:${PROD_DEPLOYER}" \
    --role="roles/iam.serviceAccountUser" \
    --quiet >/dev/null
done
gc iam service-accounts add-iam-policy-binding "${STAGING_SA}" \
  --project="${PROJECT_ID}" \
  --member="serviceAccount:${STAGING_DEPLOYER}" \
  --role="roles/iam.serviceAccountUser" \
  --quiet >/dev/null

echo "==> 9. Bind runtime SA least-privilege data/storage roles"
# spotlight-web-runtime: Firestore + PUBLIC bucket read-only (ZERO access to private bucket!)
gc projects add-iam-policy-binding "${PROJECT_ID}" \
  --member="serviceAccount:${WEB_SA}" \
  --role="roles/datastore.user" \
  --condition=None \
  --quiet >/dev/null
gc storage buckets add-iam-policy-binding "gs://${PUBLIC_BUCKET}" \
  --member="serviceAccount:${WEB_SA}" \
  --role="roles/storage.objectViewer" \
  --quiet >/dev/null

# spotlight-studio-runtime: Firestore + private/public objectAdmin (for private->public promotion copies)
gc projects add-iam-policy-binding "${PROJECT_ID}" \
  --member="serviceAccount:${STUDIO_SA}" \
  --role="roles/datastore.user" \
  --condition=None \
  --quiet >/dev/null
for bkt in "gs://${PRIVATE_BUCKET}" "gs://${PUBLIC_BUCKET}"; do
  gc storage buckets add-iam-policy-binding "${bkt}" \
    --member="serviceAccount:${STUDIO_SA}" \
    --role="roles/storage.objectAdmin" \
    --quiet >/dev/null
done

# spotlight-staging-runtime: read-only on both buckets; uses ENGAGEMENT_BACKEND=memory by default
for bkt in "gs://${PUBLIC_BUCKET}" "gs://${PRIVATE_BUCKET}"; do
  gc storage buckets add-iam-policy-binding "${bkt}" \
    --member="serviceAccount:${STAGING_SA}" \
    --role="roles/storage.objectViewer" \
    --quiet >/dev/null
done

echo "==> 10. Pre-create Cloud Run services (without --no-default-url so smoke tests work)"
ensure_run_service() {
  local svc="$1" runtime_sa="$2" env_vars="$3"
  if ! gc run services describe "${svc}" --region="${REGION}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
    gc run deploy "${svc}" \
      --project="${PROJECT_ID}" \
      --region="${REGION}" \
      --platform=managed \
      --image="${PLACEHOLDER_IMAGE}" \
      --service-account="${runtime_sa}" \
      --cpu-boost \
      --no-invoker-iam-check \
      --cpu=1 \
      --memory=512Mi \
      --min-instances=0 \
      --max-instances=10 \
      --concurrency=80 \
      --port=8080 \
      --set-env-vars="${env_vars}" \
      --quiet
  fi
}

ensure_run_service "spotlight-web" "${WEB_SA}" \
  "APP_MODE=web,APP_ENV=production,SITE_REQUIRE_OWNER_AUTH=false,PUBLIC_ARTIFACTS_BUCKET=${PUBLIC_BUCKET},ENGAGEMENT_BACKEND=firestore"
ensure_run_service "spotlight-studio" "${STUDIO_SA}" \
  "APP_MODE=studio,APP_ENV=production,SITE_REQUIRE_OWNER_AUTH=true,PUBLIC_ARTIFACTS_BUCKET=${PUBLIC_BUCKET},PRIVATE_ARTIFACTS_BUCKET=${PRIVATE_BUCKET},ENGAGEMENT_BACKEND=firestore"
ensure_run_service "spotlight-web-staging" "${STAGING_SA}" \
  "APP_MODE=web,APP_ENV=staging,SITE_REQUIRE_OWNER_AUTH=true,PUBLIC_ARTIFACTS_BUCKET=${PUBLIC_BUCKET},PRIVATE_ARTIFACTS_BUCKET=${PRIVATE_BUCKET},ENGAGEMENT_BACKEND=memory"

echo "==> 11. Bind per-service roles/run.developer (split prod vs staging)"
for svc in "spotlight-web" "spotlight-studio"; do
  gc run services add-iam-policy-binding "${svc}" \
    --project="${PROJECT_ID}" \
    --region="${REGION}" \
    --member="serviceAccount:${PROD_DEPLOYER}" \
    --role="roles/run.developer" \
    --quiet >/dev/null
done
gc run services add-iam-policy-binding "spotlight-web-staging" \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --member="serviceAccount:${STAGING_DEPLOYER}" \
  --role="roles/run.developer" \
  --quiet >/dev/null

echo "==> 12. Ensure hardened GitHub OIDC Workload Identity Pool & split bindings"
if ! gc iam workload-identity-pools describe "${WIF_POOL}" --location=global --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gc iam workload-identity-pools create "${WIF_POOL}" \
    --location=global \
    --display-name="Spotlight GitHub Actions Pool" \
    --project="${PROJECT_ID}"
fi

WIF_MAPPING="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id,attribute.repository_owner_id=assertion.repository_owner_id,attribute.ref=assertion.ref,attribute.event_name=assertion.event_name,attribute.repository_id_ref=assertion.repository_id + ':' + assertion.ref"
WIF_CONDITION="assertion.repository_owner_id == '${OWNER_GITHUB_ID}' && (assertion.event_name == 'push' || assertion.event_name == 'workflow_dispatch')"

if ! gc iam workload-identity-pools providers describe "${WIF_PROVIDER}" \
    --workload-identity-pool="${WIF_POOL}" --location=global --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gc iam workload-identity-pools providers create-oidc "${WIF_PROVIDER}" \
    --project="${PROJECT_ID}" \
    --location=global \
    --workload-identity-pool="${WIF_POOL}" \
    --display-name="GitHub OIDC Provider" \
    --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="${WIF_MAPPING}" \
    --attribute-condition="${WIF_CONDITION}"
else
  gc iam workload-identity-pools providers update-oidc "${WIF_PROVIDER}" \
    --project="${PROJECT_ID}" \
    --location=global \
    --workload-identity-pool="${WIF_POOL}" \
    --attribute-mapping="${WIF_MAPPING}" \
    --attribute-condition="${WIF_CONDITION}" >/dev/null
fi

# Prod deployer: STRICTLY main branch of gabriel-navarro-bio
gc iam service-accounts add-iam-policy-binding "${PROD_DEPLOYER}" \
  --project="${PROJECT_ID}" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${WIF_POOL}/attribute.repository_id_ref/${BIO_REPO_ID}:refs/heads/main" \
  --quiet >/dev/null

# Staging deployer: any branch of gabriel-navarro-bio
gc iam service-accounts add-iam-policy-binding "${STAGING_DEPLOYER}" \
  --project="${PROJECT_ID}" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${WIF_POOL}/attribute.repository_id/${BIO_REPO_ID}" \
  --quiet >/dev/null

echo ""
echo "Bootstrap complete. GitHub Actions values:"
echo "  SPOTLIGHT_WIF_PROVIDER=projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${WIF_POOL}/providers/${WIF_PROVIDER}"
echo "  SPOTLIGHT_PROD_DEPLOYER_SA=${PROD_DEPLOYER}"
echo "  SPOTLIGHT_STAGING_DEPLOYER_SA=${STAGING_DEPLOYER}"
echo ""
echo "Next steps: see docs/dns-and-environments.md for OAuth apps, Secret Manager, Firestore migration, DNS, and TLS lockdown."
