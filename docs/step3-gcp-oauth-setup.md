# Step 3 — One-Time GCP Firestore & OAuth Setup Checklist

Once PR #134 is merged and deployed to Cloud Run (`gnbio` in `us-central1`, project `noble-office-299208`), run these one-time steps so persistent Firestore likes/views/comments and one-click GitHub/Google sign-in are active in production.

> [!NOTE]
> `.github/workflows/deploy.yml` intentionally does not overwrite Cloud Run environment variables on push, so any env vars you configure on the `gnbio` service persist across all future deployments.

---

## 1. Enable Firestore (Native Mode) in `us-central1`

```bash
gcloud config set project noble-office-299208

# Enable Firestore API & create the default Native-mode database in us-central1 (free tier eligible)
gcloud services enable firestore.googleapis.com
gcloud firestore databases create \
  --database="(default)" \
  --location=us-central1 \
  --type=firestore-native

# Grant the Cloud Run runtime service account Firestore read/write access
PROJECT_NUMBER=$(gcloud projects describe noble-office-299208 --format='value(projectNumber)')
SA_EMAIL="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
gcloud projects add-iam-policy-binding noble-office-299208 \
  --member="serviceAccount:${SA_EMAIL}" \
  --role="roles/datastore.user"
```

---

## 2. Create GitHub OAuth App

1. GitHub -> **Settings** -> **Developer settings** -> **OAuth Apps** -> **New OAuth App**.
2. Set:
   - **Homepage URL:** `https://gabriel.navarro.bio`
   - **Authorization callback URL:** `https://gabriel.navarro.bio/auth/github/callback`
3. Copy **Client ID** and **Client Secret**.

---

## 3. Create Google OAuth Web Client

1. Google Cloud Console -> **APIs & Services** -> **Credentials** -> **Create Credentials** -> **OAuth client ID** (`Web application`).
2. Add **Authorized redirect URI:** `https://gabriel.navarro.bio/auth/google/callback`
3. Copy **Client ID** and **Client Secret**.

---

## 4. Set Environment Variables on Cloud Run (`gnbio`)

```bash
SESSION_SECRET=$(openssl rand -hex 32)

gcloud run services update gnbio \
  --region us-central1 \
  --update-env-vars "\
ENGAGEMENT_BACKEND=firestore,\
SESSION_SECRET=${SESSION_SECRET},\
GITHUB_CLIENT_ID=<your-github-client-id>,\
GITHUB_CLIENT_SECRET=<your-github-client-secret>,\
GOOGLE_CLIENT_ID=<your-google-client-id>,\
GOOGLE_CLIENT_SECRET=<your-google-client-secret>,\
OWNER_GITHUB_LOGIN=gabenavarro,\
OWNER_EMAIL=gchinonavarro@gmail.com"
```
