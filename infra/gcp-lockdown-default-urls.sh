#!/usr/bin/env bash
set -euo pipefail

# Run ONLY AFTER custom domain TLS certificates are verified ACTIVE on all 3 services.
# Disables default `*.run.app` URLs so traffic must enter through mapped custom domains.

GCLOUD_ACCOUNT="${GCLOUD_ACCOUNT:-gchinonavarro@gmail.com}"
PROJECT_ID="gabriel-spotlight"
REGION="us-central1"

gc() {
  CLOUDSDK_CORE_DISABLE_PROMPTS=1 gcloud --account="${GCLOUD_ACCOUNT}" "$@"
}

for svc in "spotlight-web" "spotlight-studio" "spotlight-web-staging"; do
  echo "==> Disabling default *.run.app URL on ${svc}"
  gc run services update "${svc}" \
    --project="${PROJECT_ID}" \
    --region="${REGION}" \
    --no-default-url \
    --quiet
done

echo "Done. Verify custom domains still return expected responses:"
echo "  curl -I https://gabriel.navarro.bio/"
echo "  curl -I https://studio.navarro.bio/"
echo "  curl -I https://gabriel-staging.navarro.bio/"
