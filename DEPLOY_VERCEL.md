# Deploy Syncrel to Vercel

Syncrel deploys to Vercel as a static Vite app with optional server persistence. If you skip Upstash, the app still works local-first with IndexedDB and optional P2P sync; the `/api/rooms/*` routes will return a friendly `503` and the browser will keep using local state.

## 1. Get the Code

Fork the repository on GitHub, then clone your fork:

```bash
git clone https://github.com/tanzir71/syncrel.git
cd syncrel
```

Install dependencies and verify the app locally:

```bash
npm install
npm test
npm run build
```

## 2. Install and Sign In to Vercel

Install the Vercel CLI:

```bash
npm i -g vercel
```

Sign in if the CLI asks you to:

```bash
vercel login
```

## 3. Create a Preview Deployment

From the project root, run:

```bash
vercel
```

Accept the default prompts for a new project. Vercel reads `vercel.json`, runs `npm run build`, serves `dist`, and keeps `/api/*` available for functions.

You can also test the Vercel build locally:

```bash
vercel build
```

## 4. Optional: Add Upstash Room Persistence

Skip this section if you only need local-first rooms. Without Upstash, share links still open the app and local changes stay in the browser, but durable server snapshots and poll vote persistence are disabled.

Install Upstash from the Vercel Marketplace:

```bash
vercel integration add upstash
```

If the CLI opens the dashboard, finish the Upstash setup there and return to the terminal. Syncrel expects these server-only environment variables:

```bash
vercel env add UPSTASH_REDIS_REST_URL production preview development
vercel env add UPSTASH_REDIS_REST_TOKEN production preview development
```

Paste the REST URL and token from the Upstash integration when Vercel prompts for values. Do not commit them.

Refresh local environment files after adding the variables:

```bash
vercel env pull .env.local --yes
```

Confirm the keys exist on Vercel:

```bash
vercel env ls
```

## 5. Deploy to Production

When the preview looks right, deploy production:

```bash
vercel --prod
```

After deployment, open a workspace URL such as:

```text
https://your-project.vercel.app/?room=demo-vercel
```

## Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| Build fails on `tsc` | TypeScript found a real type error before Vite ran. | Run `npm run build` locally and fix the first TypeScript error. |
| Blank page after deploy | Vercel is serving the wrong output directory or build command. | Confirm `vercel.json` has `"buildCommand": "npm run build"` and `"outputDirectory": "dist"`, then run `vercel build`. |
| `/api/rooms/...` returns `503` | Upstash persistence is not configured. | Add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, then redeploy. This is safe to skip for local-only mode. |
| Preview deploy works but production does not see env vars | Variables were only added to Preview or Development. | Run the two `vercel env add ... production preview development` commands again and select all environments. |
| CLI asks for a team or scope | Your Vercel account has multiple teams. | Choose the team that owns the project in the prompt, then rerun `vercel`. |

