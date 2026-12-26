# Threaded Dreams

Customised handmade crochet storefront and admin studio for **Threaded Dreams** by Sneha Purohit (Anand, Gujarat). Built as a React + Vite single-page app hosted on **GitHub Pages** with **Firebase Auth + Firestore** and **Cloudinary** unsigned image uploads.

- **Shop:** `#/`
- **Admin:** `#/admin`
- **WhatsApp:** `917043149204`
- **Instagram:** `@threaded_dreams_41`

---

## 1. Local Setup (`.env`)

All external configuration is read from Vite environment variables inside a single file: `src/config.js`. No keys are hardcoded anywhere in the source code.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the template file:
   ```bash
   cp .env.example .env
   ```
3. Fill in all 8 values in `.env`:
   ```env
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
   VITE_CLOUDINARY_UPLOAD_PRESET=your_unsigned_preset
   ```
4. Start the local development server:
   ```bash
   npm run dev
   ```

> `.env` and `.env.*` (except `.env.example`) are listed in `.gitignore` so local values are never committed. If any variable is missing, the site displays a friendly setup notice listing the missing names.

---

## 2. GitHub Repository Secrets

The workflow at `.github/workflows/deploy.yml` runs `npm ci` and `npm run build` on every push to `main` and injects the same 8 variables from GitHub Actions secrets.

Go to your GitHub repository: **Settings → Secrets and variables → Actions → New repository secret** and create all 8 secrets with these exact names:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_CLOUDINARY_CLOUD_NAME`
- `VITE_CLOUDINARY_UPLOAD_PRESET`

---

## 3. Enable GitHub Pages (GitHub Actions)

1. Go to **Settings → Pages** in your GitHub repository.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push to `main` (or run the **Deploy to GitHub Pages** workflow manually from the **Actions** tab).
4. Vite reads `VITE_BASE_PATH` (defaulting to `'/threaded-dreams-v2/'` for GitHub Pages) and React Router uses `HashRouter` so routes (`/#/` and `/#/admin`) work cleanly.

---

## 4. Deploying on Vercel

This repository also includes `vercel.json` for a static Vite build (`npm run build` → `dist`) with all paths rewritten to `/index.html`.

1. Import the repository in Vercel.
2. Open **Vercel Project Settings → Environment Variables** and add:
   - `VITE_BASE_PATH` set to `/`
   - The same 8 `VITE_` variables listed above (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`) — never hardcode them in source code.
3. Deploy.

---

## 5. Security Note: Public Web Keys vs Real Secrets

- **Firebase web config keys are public by design.** Any visitor's browser receives them when the app loads so the client SDK can connect to your Firebase project. Real protection comes from:
  1. Strong **Firestore Security Rules** (verifying `admins/{uid}` exists for admin writes/reads, restricting public reads on `works` to `hidden == false` and `announcements` to `active == true`, and validating `orders` creates to only the allowed fields).
  2. **HTTP referrer restrictions** on your Firebase Web API key in Google Cloud Console (allowing only your GitHub Pages domain and `localhost`).
- **Real secrets must never go in frontend code.** Private API keys (for example a Gemini API key, payment secret keys, or Cloudinary API secrets) must never be placed in `VITE_*` variables or committed to a client-side repo, because Vite bundles `VITE_*` values directly into public browser JavaScript.
- For photo uploads, this site uses a **Cloudinary unsigned upload preset** (no API secret in the browser). Configure that preset in Cloudinary to restrict allowed formats, maximum file size, and target folder.

---

## 6. Firestore Collections Used

- **`works`**: `title`, `category`, `price` (number or `null`), `priceIsFrom` (bool), `description`, `images` (array of Cloudinary `secure_url` strings), `soldOut` (bool), `hidden` (bool), `createdAt` (`serverTimestamp`)
- **`announcements`**: `title`, `body`, `active` (bool), `createdAt` (`serverTimestamp`)
- **`orders`**: `name`, `phone`, `item`, `workId`, `quantity` (int 1–500), `colours`, `neededBy`, `city`, `details`, `status` (`'new'` | `'confirmed'` | `'in progress'` | `'ready'` | `'delivered'` | `'cancelled'`), `createdAt` (`serverTimestamp`)
- **`admins/{uid}`**: presence of this document grants access to `/#/admin` after Firebase email/password login.
