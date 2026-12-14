# TransitVision — deploy WITH backend (one-time, ~10 minutes)

## What this package adds (on top of everything before)

- **Permanent memory** — incidents and Verified/Resolved statuses are stored in a
  free Netlify database (KV). They survive refresh and are visible on every device.
- **Citizen reporting actually works** — the built-in flow
  (click the map → **"+ Add Detection"** → fill the form → submit) now saves to the
  database and appears on the map for everyone.
- Everything from the earlier packages is included: the blank-screen fix and the
  📹 Live Cameras page.

## ⚠️ Why the deploy method is different this time

Netlify **Drop (drag-and-drop) can only publish plain static files** — it cannot
deploy the backend/database code in this package. So this time the site is
connected through a **free GitHub repository**. Everything is done in the browser —
**you do not need to install any software**.

---

## Step 1 — Get the files

Download the zip (link in the chat) and **unzip** it. You should see:
`index.html`, `cameras.html`, `cameras.json`, `netlify.toml`, `DEPLOY.md`,
folder `assets`, folder `netlify`.

## Step 2 — Create a free GitHub account + repository (2 min)

1. Go to **github.com** → **Sign up** (free).
2. Click the **+** at the top-right → **New repository** (or open github.com/new).
3. Repository name: `transitvision`
   Public or Private — either works (Private is fine).
4. Click **Create repository**.

## Step 3 — Upload the site files to GitHub

1. On the new (empty) repository page, click the link
   **"uploading an existing files…"** (under *Quick setup*).
2. Drag and drop **all the contents of the unzipped folder** into the box —
   including the `assets` and `netlify` folders and the `netlify.toml` file.
   (You can select/drag many files at once; dropping a folder keeps its structure.)
3. Click **Commit changes**.
4. Wait until the files are listed in the repository.

## Step 4 — Connect the repository to Netlify

1. Go to **app.netlify.com** and log in with the **same account** as your current site.
2. Click **Add new site** → **Import an existing project** → **GitHub**.
3. Authorize Netlify → select the **transitvision** repository.
4. Build settings (keep them simple):
   - **Build command:** leave EMPTY
   - **Publish directory:** leave EMPTY
5. Click **Deploy site**.

> Tip: on the site-name step, you can also type your existing site name
> (`luminous-parfait-5e35d8`) — if Netlify accepts it, the repository attaches to
> your existing site and the URL stays the same. If not, a new random
> `something.netlify.app` URL is created — that's fine, you can keep both.

## Step 5 — Wait ~1 minute, then verify

- The deploy log will mention **Functions** and the **KV database** being set up.
- When the deploy turns **green**, the site is live.

## Testing (3 checks)

1. Open the site → **click anywhere on the map** → **"+ Add Detection"** → fill the
   form → submit.
2. **Hard refresh (Ctrl+Shift+R)** → your report is still on the map. ✅ (that's the
   permanent memory working)
3. Open any incident → **Mark as Verified** / **Mark as Resolved** / **Reopen** →
   refresh → the status still holds. ✅
4. The green **📹 Live Cameras** button still opens the camera wall. ✅

## Notes

- The database is Netlify's **KV (key-value) store** on the free plan — the free
  quota is far larger than a city dashboard will use.
- To inspect the stored data: your site → **Data** → **KV** tab → key `state`.
- Your old Drop-deployed site keeps working (mock data, no persistence) until you
  delete it — you can retire it once the new one is verified.
- Every time we change the site in the future: upload the updated files to the
  GitHub repository (replace & commit) — Netlify redeploys automatically.
