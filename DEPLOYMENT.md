# Deployment Guide — ReleaseRadar

ReleaseRadar is structured for independent deployment of the MongoDB database, Node.js/Express backend API, and React/Vite static frontend.

## 1. Database: MongoDB Atlas

1. Create a free or dedicated cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with `readWrite` permissions on the `releaseradar` database.
3. Under **Network Access**, allow your backend hosting provider's outbound IPs (or `0.0.0.0/0` if using dynamic Render IPs, secured by strong database credentials and TLS).
4. Copy the connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster-url>/releaseradar?retryWrites=true&w=majority
   ```

## 2. Backend API: Render

A root [`render.yaml`](./render.yaml) blueprint is included.

1. Connect your GitHub repository to [Render](https://render.com) as a **Web Service** (or Blueprint).
2. Configure build and runtime settings:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Set the required Environment Variables in Render:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `MONGODB_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<cryptographically-random-32+-char-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_ORIGIN=https://<your-vercel-app>.vercel.app`
   - `AUTH_RATE_LIMIT_MAX=30`
4. (Optional) Seed demo records once from a local shell pointed to Atlas or via Render Shell:
   ```bash
   node src/scripts/seed.js
   ```

## 3. Frontend SPA: Vercel

A [`client/vercel.json`](./client/vercel.json) rewrite rule is included so client-side React Router URLs resolve properly on refresh.

1. Import the repository in [Vercel](https://vercel.com).
2. Configure project settings:
   - **Root Directory**: `client`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add Environment Variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
4. Deploy and verify `https://<your-vercel-app>.vercel.app` communicates with `/api/health`.

> **Important Note**: ReleaseRadar is a simulated deployment ledger and incident management platform. Environment status cards reflect application records persisted in MongoDB rather than live infrastructure probes against AWS, Azure, or Kubernetes clusters.
