# Hostinger Node.js Web App Deployment Guide (Neptune Automatic Platform)

This application is a full-stack Next.js 14 CMS, Visual Builder, SEO Engine, Form/Newsletter Manager, and Website Intelligence backend powered by Prisma + SQLite.

## 1. Hostinger Plan & Application Type
In **Hostinger hPanel** (Websites -> Add Website -> **Node.js Web App** on Business/Cloud/Premium plans that include Node.js App Manager):
- **Node.js Version**: `20 LTS` or `22 LTS`
- **Root Directory**: project root folder containing `package.json` and `server.js`
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start` (runs `scripts/start-server.js`, automatically reading Hostinger's `process.env.PORT` or defaulting to `8080`)
- **Entry File** (if requested by hPanel): `server.js`

## 2. Environment Variables (Configure in hPanel)
```env
NODE_ENV=production
DATABASE_URL="file:./dev.db"
NEXT_PUBLIC_SITE_URL="https://www.neptuneautomatic.com"
JWT_SECRET="<set-a-strong-random-64-char-secret>"
JWT_EXPIRES_IN="7d"
UPLOAD_DIR="./public/assets/uploads"
```
Optional SMTP / Email settings can be configured either via `.env` or inside **Backend -> Website Settings -> Email**.

## 3. Preserving Database & Uploaded Media Across Redeploys
- **SQLite Database**: `prisma/dev.db`
- **Uploaded Assets**: `public/assets/uploads/`
- **Newsletter Subscribers Fallback**: `data/newsletterSubscribers.json`
- Before uploading a new ZIP bundle via File Manager, exclude or back up `prisma/dev.db`, `public/assets/uploads/`, and `.env` on the server so live content, analytics telemetry, and media uploads remain intact.

## 4. Verification Endpoints After Deploy
1. `https://www.neptuneautomatic.com/api/health/` -> confirms HTTP `200` and `"database": "connected"`
2. `https://www.neptuneautomatic.com/robots.txt` -> dynamically uses configured site URL
3. `https://www.neptuneautomatic.com/llms.txt` -> serves live AI discoverability file from root
4. `https://www.neptuneautomatic.com/admin/login/` -> private backend (`X-Robots-Tag: noindex, nofollow`)
