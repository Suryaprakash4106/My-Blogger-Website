# NEXUS Journal

An independent writing journal with public story browsing, search, categories, bookmarks, comments, a Markdown writing desk, author dashboard and administrator tools.

## Project structure

```text
server.js                  Server entry point
src/
  app.js                   Express app, middleware and startup configuration
  config/database.js       MongoDB connection
  middleware/              Authentication and image upload checks
  models/                  User, Post and Comment schemas
  routes/                  Auth, posts, dashboard and admin API routes
public/
  index.html               Accessible app shell
  css/                     Design tokens, base, layout, components and page styles
  js/
    core/                  Shared API, session state and safe rendering utilities
    features/              Auth, stories, editor and dashboard modules
    main.js                Browser entry point and navigation
  uploads/                 User-uploaded cover images (created on demand)
```

## Run locally

1. Install Node.js and run `npm install`.
2. Create a local `.env` file with `MONGO_URI` and a unique `JWT_SECRET` of at least 32 characters. Keep `.env` out of version control.
3. Start MongoDB locally or set `MONGO_URI` to your MongoDB connection string.
4. Optional: set `ADMIN_EMAIL`, `ADMIN_USERNAME` and `ADMIN_PASSWORD` before the first start to create the initial administrator.
5. Run `npm run dev` for development or `npm start` and open `http://localhost:3000`.

If you open the frontend with VS Code Live Server (`127.0.0.1:5500`–`5503`), keep the Node backend running in a separate terminal with `npm run dev`. The frontend detects Live Server and sends API requests to port `3000`.

The environment file contains credentials and must stay private. Public stories are readable without an account. Writing and dashboard features use an account; the reading list is saved in the current browser.

## Deploy the frontend to Netlify Drop

1. Keep the Express API deployed on Render. The public frontend proxies `/api/*` and `/uploads/*` to `https://nexusblog-9hx1.onrender.com` using `public/_redirects`.
2. Drag the `public` folder into [Netlify Drop](https://app.netlify.com/drop). The folder contains the root `index.html`, styles, scripts and proxy rules.
3. Copy the new `https://<site-name>.netlify.app` address. In Render, open the `nexusblog` service's Environment settings and set `CORS_ORIGIN` to that exact origin (no trailing slash). Add any custom domain as another comma-separated origin, then redeploy the Render service.
4. Check the Netlify URL and its `/api/stats` endpoint. When updating a manual Netlify deploy, drop the updated `public` folder again.
