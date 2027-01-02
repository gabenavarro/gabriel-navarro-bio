#!/usr/bin/env bash
set -euo pipefail

# One-time Firestore migration helper: exports `posts` (including likes/comments
# subcollections) and `subscribers` from legacy `noble-office-299208` into
# `gabriel-spotlight`. Run during the low-traffic cutover window.

GCLOUD_ACCOUNT="${GCLOUD_ACCOUNT:-gchinonavarro@gmail.com}"
SRC_PROJECT="noble-office-299208"
DST_PROJECT="gabriel-spotlight"
EXPORT_BUCKET="${EXPORT_BUCKET:-gs://gabriel-spotlight-private}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
EXPORT_PREFIX="${EXPORT_BUCKET}/migrations/firestore-${STAMP}"

gc() {
  CLOUDSDK_CORE_DISABLE_PROMPTS=1 gcloud --account="${GCLOUD_ACCOUNT}" "$@"
}

echo "==> Granting legacy Firestore export service agent write access temporarily"
SRC_PROJECT_NUM="$(gc projects describe "${SRC_PROJECT}" --format='value(projectNumber)')"
SRC_FS_SA="service-${SRC_PROJECT_NUM}@gcp-sa-firestore.iam.gserviceaccount.com"
DST_PROJECT_NUM="$(gc projects describe "${DST_PROJECT}" --format='value(projectNumber)')"
DST_FS_SA="service-${DST_PROJECT_NUM}@gcp-sa-firestore.iam.gserviceaccount.com"

gc storage buckets add-iam-policy-binding "${EXPORT_BUCKET}" \
  --member="serviceAccount:${SRC_FS_SA}" \
  --role="roles/storage.objectAdmin" \
  --quiet >/dev/null
gc storage buckets add-iam-policy-binding "${EXPORT_BUCKET}" \
  --member="serviceAccount:${SRC_FS_SA}" \
  --role="roles/storage.legacyBucketReader" \
  --quiet >/dev/null
gc storage buckets add-iam-policy-binding "${EXPORT_BUCKET}" \
  --member="serviceAccount:${DST_FS_SA}" \
  --role="roles/storage.objectViewer" \
  --quiet >/dev/null
gc storage buckets add-iam-policy-binding "${EXPORT_BUCKET}" \
  --member="serviceAccount:${DST_FS_SA}" \
  --role="roles/storage.legacyBucketReader" \
  --quiet >/dev/null

echo "==> Exporting collections (posts, subscribers) from ${SRC_PROJECT} to ${EXPORT_PREFIX}"
gc firestore export "${EXPORT_PREFIX}" \
  --project="${SRC_PROJECT}" \
  --collection-ids="posts,subscribers"

echo "==> Importing into ${DST_PROJECT} (default) database"
gc firestore import "${EXPORT_PREFIX}" \
  --project="${DST_PROJECT}"

echo "==> Removing temporary cross-project and import bucket access"
gc storage buckets remove-iam-policy-binding "${EXPORT_BUCKET}" \
  --member="serviceAccount:${SRC_FS_SA}" \
  --role="roles/storage.objectAdmin" \
  --quiet >/dev/null
gc storage buckets remove-iam-policy-binding "${EXPORT_BUCKET}" \
  --member="serviceAccount:${SRC_FS_SA}" \
  --role="roles/storage.legacyBucketReader" \
  --quiet >/dev/null
gc storage buckets remove-iam-policy-binding "${EXPORT_BUCKET}" \
  --member="serviceAccount:${DST_FS_SA}" \
  --role="roles/storage.objectViewer" \
  --quiet >/dev/null
gc storage buckets remove-iam-policy-binding "${EXPORT_BUCKET}" \
  --member="serviceAccount:${DST_FS_SA}" \
  --role="roles/storage.legacyBucketReader" \
  --quiet >/dev/null

echo "Migration complete. Verify document counts in ${DST_PROJECT} Firestore console before removing legacy resources."
