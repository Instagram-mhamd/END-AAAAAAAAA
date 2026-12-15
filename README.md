# UltimateSMPCore Web Control Panel (Flat GitHub + Vercel Edition)

All website files are placed flat in the root directory (no subfolders) for easy GitHub upload and 1-click Vercel deployment.

## Deploy on Vercel via GitHub

1. Upload all files from this folder directly to a GitHub repository.
2. Import the repository on **Vercel** (https://vercel.com/new) and click **Deploy**.
3. Open **Storage** in your Vercel project -> **Create Database** -> connect free **Redis (Upstash)**, then click **Redeploy**.
4. Use your Vercel URL (`https://your-site.vercel.app/api/bridge/sync`) inside `UltimateSMPCore/config.yml` and `NetworkRanks/config.yml`.
