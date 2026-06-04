# The YUNG Way Round

A personal blog built with React + Vite, with Google Sign-In via Firebase.

---

## Quick Start

```bash
npm install
npm run dev
```

Open http://localhost:5173 — you'll see the login screen.

> **Google login won't work yet** until you complete the Firebase setup below.
> It takes about 10 minutes.

---

## Firebase Setup (Google Login)

### Step 1 — Create a Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **"Add project"**
3. Name it `yung-blog` (or anything)
4. Disable Google Analytics if you don't need it
5. Click **"Create project"**

---

### Step 2 — Enable Google Sign-In

1. In the left sidebar click **Authentication**
2. Click **"Get started"**
3. Under **Sign-in method**, click **Google**
4. Toggle it **Enabled**
5. Add your email as the support email
6. Click **Save**

---

### Step 3 — Register your web app

1. In the left sidebar click the **⚙️ gear icon** → **Project settings**
2. Scroll down to **"Your apps"** and click the **`</>`** (web) icon
3. Name it `yung-blog-web`, leave Firebase Hosting unchecked
4. Click **"Register app"**
5. You'll see a `firebaseConfig` object — **keep this page open**, you'll need these values

---

### Step 4 — Add your credentials to the project

In your `yung-blog` folder, create a file called **`.env.local`**:

```
VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123
```

Copy the exact values from the Firebase console page in Step 3.

> ⚠️ `.env.local` is already in `.gitignore` — it will never be committed to GitHub.

---

### Step 5 — Authorise your domains

Firebase only allows sign-in from domains you've approved.

**For local development:**
1. In Firebase Console → Authentication → **Settings** tab
2. Under **Authorised domains**, `localhost` should already be listed
3. If it's not, click **"Add domain"** and add `localhost`

**For your deployed site (Vercel):**
1. After deploying to Vercel, copy your live URL (e.g. `yung-blog.vercel.app`)
2. In Firebase Console → Authentication → Settings → Authorised domains
3. Click **"Add domain"** and paste your Vercel URL (without `https://`)

---

### Step 6 — Restart and test

```bash
# Stop the server if it's running (Ctrl+C), then:
npm run dev
```

Open http://localhost:5173, click **"Continue with Google"** — a popup should appear.

---

## Deploying to Vercel

1. Push this folder to GitHub
2. Go to [vercel.com](https://vercel.com) → Add New → Project → select your repo
3. **Before clicking Deploy**, go to **Environment Variables** and add all 6 `VITE_FIREBASE_*` values from your `.env.local`
4. Click **Deploy**

> Every `git push` after that auto-redeploys. Remember to add your Vercel URL to Firebase's authorised domains (Step 5 above).

---

## Making Code Changes

Edit **`src/App.jsx`** — that's the only file you'll normally touch.

| What you want to change | Where to find it in App.jsx |
|---|---|
| Blog title | Search for `The YUNG Way Round` |
| Accent colour | Search for `--accent:#2d6a4f` |
| Your bio | Find the `Sidebar` component, update `about-text` paragraphs |
| Default topics | Edit `DEFAULT_CATEGORIES` array at the top |
| Seed posts | Edit `SEED_POSTS` array at the top |

### Deploy a change

```bash
git add .
git commit -m "Your change description"
git push
```

Vercel auto-deploys in ~30 seconds.

---

## Project Structure

```
yung-blog/
├── src/
│   ├── App.jsx        ← All blog code lives here
│   ├── main.jsx       ← React entry (don't edit)
│   └── index.css      ← Global resets (don't edit)
├── public/
│   └── favicon.svg    ← Browser tab icon
├── .env.example       ← Copy this to .env.local and fill in values
├── .env.local         ← YOUR credentials (never committed)
├── index.html
├── vite.config.js
├── vercel.json
└── package.json
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Firebase not configured" banner | Create `.env.local` with your Firebase values and restart `npm run dev` |
| Popup closes immediately | Make sure `localhost` is in Firebase authorised domains |
| "auth/unauthorized-domain" error | Add your current domain to Firebase → Authentication → Settings → Authorised domains |
| Vercel deploy works but login fails | Add your Vercel URL to Firebase authorised domains |
| Posts not saving | The blog uses Claude's artifact storage — for a standalone deploy you'll need Supabase or Firebase Firestore |
