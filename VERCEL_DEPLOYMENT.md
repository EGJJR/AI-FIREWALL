# Deploying to Vercel

This guide explains how to deploy the AI Firewall frontend to Vercel.

## Prerequisites

1. A Vercel account (sign up at [vercel.com](https://vercel.com))
2. Git repository (GitHub, GitLab, or Bitbucket)
3. Your backend API URL (for environment variables)

## Quick Deploy

### Option 1: Deploy via Vercel Dashboard

1. **Push your code to Git:**
   ```bash
   git add .
   git commit -m "Prepare for Vercel deployment"
   git push
   ```

2. **Import Project on Vercel:**
   - Go to [vercel.com/new](https://vercel.com/new)
   - Import your Git repository
   - Vercel will auto-detect Vite

3. **Configure Project Settings:**
   - **Root Directory:** Set to `web` (since your frontend is in the `web` folder)
   - **Framework Preset:** Vite (auto-detected)
   - **Build Command:** `npm run build` (already set in vercel.json)
   - **Output Directory:** `dist` (already set in vercel.json)
   - **Install Command:** `npm install` (default)

4. **Set Environment Variables:**
   - Go to Project Settings → Environment Variables
   - Add:
     ```
     VITE_API_URL=https://your-backend-api.com
     ```
   - Or if your backend is also on Vercel:
     ```
     VITE_API_URL=https://your-backend.vercel.app
     ```

5. **Deploy:**
   - Click "Deploy"
   - Wait for build to complete
   - Your app will be live!

### Option 2: Deploy via Vercel CLI

1. **Install Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Login:**
   ```bash
   vercel login
   ```

3. **Navigate to web directory:**
   ```bash
   cd web
   ```

4. **Deploy:**
   ```bash
   vercel
   ```
   - Follow the prompts
   - Set root directory to `web` if asked
   - Add environment variables when prompted

5. **For production:**
   ```bash
   vercel --prod
   ```

## Configuration Files

### `vercel.json`
Already created in `web/vercel.json` with:
- Build configuration
- SPA routing (all routes → index.html)
- Asset caching headers

### Environment Variables

Create a `.env.production` file in the `web` directory (optional, or set in Vercel dashboard):

```env
VITE_API_URL=https://your-backend-api.com
```

## Important Notes

### 1. Root Directory
Since your frontend is in the `web` folder, you need to:
- **Option A:** Set root directory to `web` in Vercel dashboard
- **Option B:** Deploy from the `web` directory using CLI

### Option A (Recommended for monorepo):
In Vercel dashboard:
- Settings → General → Root Directory: `web`

### Option B (Deploy web folder separately):
```bash
cd web
vercel
```

### 2. Environment Variables
Your app uses `VITE_API_URL` (see `web/src/services/api.ts`):
- Set this in Vercel dashboard: Settings → Environment Variables
- Format: `VITE_API_URL=https://your-api.com`
- Make sure to add it for Production, Preview, and Development

### 3. Backend API
Your frontend needs to connect to your backend API:
- If backend is on a different domain, update CORS settings
- If backend is also on Vercel, use the Vercel URL
- For local development, it defaults to `http://localhost:3000`

### 4. SPA Routing
The `vercel.json` already includes rewrites to handle React Router:
- All routes redirect to `index.html`
- This ensures client-side routing works correctly

## Deployment Checklist

- [ ] Code pushed to Git repository
- [ ] Vercel account created
- [ ] Project imported from Git
- [ ] Root directory set to `web` (if monorepo)
- [ ] Environment variables configured (`VITE_API_URL`)
- [ ] Build command verified (`npm run build`)
- [ ] Output directory verified (`dist`)
- [ ] Deployed and tested

## Troubleshooting

### Build Fails
- Check Node.js version (Vercel uses Node 18+ by default)
- Verify all dependencies are in `package.json`
- Check build logs in Vercel dashboard

### Routing Issues
- Verify `vercel.json` rewrites are correct
- Check that all routes redirect to `index.html`

### API Connection Issues
- Verify `VITE_API_URL` environment variable is set
- Check CORS settings on backend
- Verify backend is accessible from Vercel domain

### Environment Variables Not Working
- Make sure variable names start with `VITE_` (required for Vite)
- Redeploy after adding environment variables
- Check variable is set for correct environment (Production/Preview)

## Custom Domain

1. Go to Project Settings → Domains
2. Add your custom domain
3. Follow DNS configuration instructions
4. Vercel will automatically provision SSL

## Continuous Deployment

Vercel automatically deploys:
- **Production:** Pushes to main/master branch
- **Preview:** Pull requests and other branches

Each deployment gets a unique URL for preview.

## Performance

Vercel automatically:
- Optimizes assets
- Provides CDN distribution
- Enables caching headers
- Supports edge functions (if needed)

## Cost

- **Hobby Plan:** Free for personal projects
- **Pro Plan:** $20/month for teams
- Check [vercel.com/pricing](https://vercel.com/pricing) for details

## Next Steps

After deployment:
1. Test all routes work correctly
2. Verify API connections
3. Test authentication flow
4. Set up custom domain (optional)
5. Configure monitoring/alerts (optional)





