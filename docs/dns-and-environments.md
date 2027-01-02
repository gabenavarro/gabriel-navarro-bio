# DNS, Environments & Cross-Project Cutover Runbook

Target GCP project: **`gabriel-spotlight`** (`us-central1`, billing account `01D881-EC81FE-41D185`), replacing legacy `noble-office-299208/gnbio` with strict IAM isolation and zero shared `(default)` Firestore with unrelated services.

## Cutover Status (Completed 2027-01-02)

All three custom domains are live on `gabriel-spotlight` (`us-central1`) with active `Google Trust Services WR3` TLS certificates, Firestore `posts` + `subscribers` migrated, legacy `noble-office-299208/gnbio` + `github-actions-deployer` retired, and `--no-default-url` lockdown applied (`*.run.app` URLs return `404`).

- **Optional later:** If testing GitHub comment login on staging, create a dedicated staging GitHub OAuth App with callback `https://gabriel-staging.navarro.bio/auth/github/callback`.

## Environment Matrix

| Service | Domain | Runtime SA | `APP_MODE` | `APP_ENV` | `SITE_REQUIRE_OWNER_AUTH` | `ENGAGEMENT_BACKEND` | Bucket IAM |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `spotlight-web` | `gabriel.navarro.bio` | `spotlight-web-runtime` | `web` | `production` | `false` | `firestore` | `public` (`objectViewer`) |
| `spotlight-studio` | `studio.navarro.bio` | `spotlight-studio-runtime` | `studio` | `production` | `true` | `firestore` | `private` + `public` (`objectAdmin`) |
| `spotlight-web-staging` | `gabriel-staging.navarro.bio` | `spotlight-staging-runtime` | `web` | `staging` | `true` | `memory` | `public` + `private` (`objectViewer`) |

### Why `gabriel-staging.navarro.bio` (NOT `staging.gabriel.navarro.bio`)?
1. `gabriel.navarro.bio` sends `Strict-Transport-Security: max-age=31536000; includeSubDomains`. A 4-level subdomain inherits HSTS preload/includeSubDomains coupling with prod.
2. GoDaddy DNS disallows child records under a hostname that is already a `CNAME`. Using the 3-level sibling **`gabriel-staging.navarro.bio`** (and **`studio.navarro.bio`**) keeps every Cloud Run mapping a clean sibling `CNAME -> ghs.googlehosted.com.`.

### Split WIF Deployers (Least Privilege)
- **`spotlight-prod-deployer`**: Bound strictly to `attribute.repository_id_ref/955745713:refs/heads/main`. Holds `roles/run.developer` ONLY on `spotlight-web` and `spotlight-studio`, `roles/artifactregistry.writer` on AR repo `spotlight`, and `roles/iam.serviceAccountUser` on `spotlight-web-runtime` and `spotlight-studio-runtime`.
- **`spotlight-staging-deployer`**: Bound to `attribute.repository_id/955745713` (any branch). Holds `roles/run.developer` ONLY on `spotlight-web-staging`, `roles/artifactregistry.writer` on AR repo `spotlight`, and `roles/iam.serviceAccountUser` on `spotlight-staging-runtime`.
- Neither deployer has project-level `roles/run.admin`.

## One-Time Provisioning & Cross-Project Cutover Checklist

### 1. Bootstrap GCP Infrastructure
```bash
./infra/gcp-bootstrap-platform.sh
```
Save the printed `SPOTLIGHT_WIF_PROVIDER`, `SPOTLIGHT_PROD_DEPLOYER_SA`, and `SPOTLIGHT_STAGING_DEPLOYER_SA` values into GitHub repository secrets/variables.

### 2. Create OAuth Clients & Secret Manager Secrets
- **Google OAuth Web Client** (in `gabriel-spotlight` APIs & Services -> Credentials):
  - Authorized redirect URIs:
    - `https://gabriel.navarro.bio/auth/google/callback`
    - `https://studio.navarro.bio/auth/google/callback`
  - Create a **separate Google OAuth Web Client for staging** (redirect URI: `https://gabriel-staging.navarro.bio/auth/google/callback`).
- **GitHub OAuth Apps** (GitHub allows **1 callback URL per OAuth App**):
  - Prod app (`gabriel.navarro.bio/auth/github/callback`) for public blog comments.
  - Separate staging app (`gabriel-staging.navarro.bio/auth/github/callback`) if testing GitHub comment login on staging.
- **Secret Manager secrets** in `gabriel-spotlight`:
  - Prod (`spotlight-web`): `spotlight-session-secret`, `spotlight-google-client-secret`, `spotlight-github-client-secret`, `spotlight-smtp-pass`
  - Prod Studio (`spotlight-studio`): `spotlight-studio-session-secret` (isolated from `spotlight-web`), `spotlight-google-client-secret`
  - Staging (`spotlight-web-staging`): `spotlight-staging-session-secret`, `spotlight-staging-google-client-secret` (optional: `spotlight-staging-github-client-secret` if testing GitHub comment login on staging via callback `https://gabriel-staging.navarro.bio/auth/github/callback`)
  - Grant `roles/secretmanager.secretAccessor` per secret strictly to its matching runtime SA.
  - Attach secrets + explicit per-service `ORIGIN` (never empty string!), `OWNER_EMAIL=gchinonavarro@gmail.com`, and `OWNER_GOOGLE_SUB=<your Google sub>` via `gcloud run services update --set-secrets=... --update-env-vars=...`.

### 3. Deploy Application Image & Smoke Test via `*.run.app`
Switch `.github/workflows/deploy.yml` to `gabriel-spotlight` (PR #2B) and verify all 3 services boot and respond cleanly on their temporary `*.run.app` URLs (`--no-default-url` is NOT set yet!). Confirm:
- `spotlight-web-staging` redirects unauthenticated requests to `/auth/google` and serves `Disallow: /` on `/robots.txt` + `X-Robots-Tag: noindex, nofollow, noarchive`.
- `spotlight-studio` enforces Google OAuth + PKCE (`gchinonavarro@gmail.com`) and serves `Disallow: /` on `/robots.txt`.
- `spotlight-web` serves public bio/CV/blogs/projects.

### 4. Map Sibling Domains (Studio & Staging)
Add DNS records in GoDaddy:
- `CNAME studio -> ghs.googlehosted.com.`
- `CNAME gabriel-staging -> ghs.googlehosted.com.`

Create Cloud Run domain mappings in `gabriel-spotlight` (`us-central1`) for `studio.navarro.bio -> spotlight-studio` and `gabriel-staging.navarro.bio -> spotlight-web-staging`, and verify Google-managed TLS certs turn active.

### 5. Low-Traffic Production Cutover (`gabriel.navarro.bio`, ~15 min TLS Window)
Moving a Cloud Run domain mapping across two GCP projects requires deleting it in the old project and recreating it in the new project (no DNS edit needed because the GoDaddy `CNAME` already points to `ghs.googlehosted.com.`):

1. Export & import Firestore `posts` (with `likes`/`comments` subcollections) and `subscribers`:
   ```bash
   ./infra/migrate-firestore.sh
   ```
2. During low traffic, delete the legacy mapping in `noble-office-299208`:
   ```bash
   gcloud --account=gchinonavarro@gmail.com beta run domain-mappings delete \
     --domain=gabriel.navarro.bio --region=us-central1 --project=noble-office-299208
   ```
3. Immediately recreate it on `spotlight-web` in `gabriel-spotlight`:
   ```bash
   gcloud --account=gchinonavarro@gmail.com beta run domain-mappings create \
     --service=spotlight-web --domain=gabriel.navarro.bio --region=us-central1 --project=gabriel-spotlight
   ```
4. Wait ~15 minutes for the new Google-managed TLS certificate to provision, then smoke-test `https://gabriel.navarro.bio/`, likes/comments, newsletter opt-in, `/robots.txt`, `/sitemap.xml`, and `/feed.xml`.

### 6. Lock Down Default `*.run.app` URLs
Once all 3 custom domain TLS certificates are verified active:
```bash
./infra/gcp-lockdown-default-urls.sh
```
This applies `--no-default-url` to all 3 services (preserved across subsequent `deploy.yml` revisions).
