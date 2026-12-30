# Kaveri Nest Realty (Task 1)

A sample real estate website built with **Astro** (static output), strict **TypeScript**, **Firebase Firestore & Authentication**, and **Cloudflare Workers** (Wrangler).

> **Training project notice:** Kaveri Nest Realty is an invented agency. All property listings, prices, addresses, phone numbers, email addresses, and copy are sample content.

## Features

- **Home (`/`)**: Hero search form, live featured properties from Firestore, areas served (Bengaluru, Pune, Hyderabad), and call to action.
- **Properties (`/properties`)**: Live card grid of published listings with combined filters (sale or rent, city, property type, min/max price, bedrooms), sorting, URL query-string sync for shareable searches, Indian price formatting (`Rs 85,00,000` / `Rs 38,000 / month`), loading/error states, and a clear "no results" state.
- **Property details (`/property?id=...`)**: Single dynamic page reading the ID from the query string, image gallery with thumbnails and Previous/Next buttons, facts, amenities, location summary, enquiry form (inline validation, sending/success/error states, saves `propertyId`), and a helpful not-found message for invalid or unpublished IDs.
- **About (`/about`)**: Agency story and how listings are organised (no invented reviews or sales claims).
- **Contact (`/contact`)**: Sample office details and general enquiry form (`propertyId: ""`).
- **Admin (`/admin`)**: Firebase Email/Password sign-in, `admins/{uid}` check, add/edit/publish/unpublish/delete listings, read/delete enquiries, one-click button to add 12 sample properties (7 sale, 5 rent), and a rule check panel on the non-admin view.
- **404 page (`/404.html`) & favicon (`/favicon.svg`)**.

## Tech stack

- Astro (`output: 'static'`)
- TypeScript in strict mode (no `any`)
- Firebase Web SDK (Firestore and Authentication only — no Firebase Storage)
- Plain CSS with custom properties (no extra UI libraries)
- Cloudflare Workers static assets via Wrangler

## Project structure

```text
firestore.rules          Firestore security rules
firebase.json            Points Firebase CLI at firestore.rules
wrangler.jsonc           Cloudflare Workers static-assets config
.env.example             Empty template for public Firebase web config
public/
  favicon.svg            Site icon
  robots.txt             Crawler rules
  images/                Local SVG property illustrations (no Firebase Storage)
src/
  layouts/BaseLayout.astro
  lib/
    firebase.ts          Lazy Firebase app and Firestore initialisation
    auth.ts              Lazy Firebase Auth initialisation and admin check
    properties.ts        Public Firestore reads and enquiry creation
    filters.ts           Pure filtering and sorting logic
    propertyCard.ts      Shared property card builder
    admin.ts             Admin CRUD helpers and non-admin rule check
    sampleData.ts        12 sample properties (sale and rent)
    format.ts            Indian price format, validators, safe image helper
  pages/                 index, properties, property, about, contact, admin, 404
  styles/global.css      Responsive styles and reduced-motion rules
  types/property.ts      Strict types and Firestore data parsers
tests/
  verify-task1.mjs       Automated rules, data, filter, and HTML checks
```

## Local setup

1. **Install Node.js 24.12 or newer** (24 LTS).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in your Firebase Web App config:
   ```bash
   cp .env.example .env
   ```
   Never commit `.env` or any service account key.
4. **Firebase Console setup** (free Spark plan — do not enable Firebase Storage):
   - Create a Firebase project and register a Web App.
   - Create a **Firestore Database** in production mode (never leave it in test mode).
   - Go to **Firestore → Rules** and publish the contents of `firestore.rules` (or run `firebase deploy --only firestore:rules` if using Firebase CLI).
   - Enable **Email/Password** under **Authentication → Sign-in method**.
   - Create an admin user in **Authentication → Users**, copy its UID, and create a document in the `admins` collection whose **document ID** is that UID (any field such as `role: "admin"` is fine).
   - Create a second test user **without** an `admins` document to test rule rejection.
5. Check types, run tests, build, and start locally:
   ```bash
   npm run check
   npm test
   npm run build
   npm run dev
   ```
6. Open `/admin`, sign in as the admin user, and click **Add 12 sample properties** to populate Firestore.

## Security rules summary

See [firestore.rules](firestore.rules):

- **`properties`**: Public visitors can read only documents with `published == true`. Public queries always filter `where('published', '==', true)`. Admins can read, create, update (with full field validation), and delete all listings.
- **`enquiries`**: Public visitors can only create validated enquiries (`propertyId` may be empty string `""` for general enquiries or a property ID). Only admins can read or delete enquiries; updates are disabled for everyone.
- **`admins`**: Signed-in users can read only their own document (`request.auth.uid == uid`). Client writes are disabled for everyone.

## Deploying to Cloudflare Workers

1. Log in to Cloudflare:
   ```bash
   npx wrangler login
   ```
2. Update `compatibility_date` in `wrangler.jsonc` to the day you deploy.
3. Build and deploy:
   ```bash
   npx astro check
   npx astro build
   npx wrangler deploy
   ```
4. Copy the live `workers.dev` hostname (for example `kaveri-nest-realty.<subdomain>.workers.dev`) and add it under **Firebase Console → Authentication → Settings → Authorized domains**.
5. Test admin login and every checklist item below on the live site.

## Verification checklist (live site)

Run these checks manually after deploying and connecting Firebase:

- [ ] Combine three filters on `/properties`, copy the URL into a private window, and confirm identical results.
- [ ] Open `/property?id=does-not-exist` and confirm a helpful "Property not found" message appears.
- [ ] Send an enquiry from a property page and confirm it appears in `/admin` → Enquiries with the matching property ID.
- [ ] Submit an enquiry form empty, then with an invalid email; confirm both are blocked with clear inline messages.
- [ ] Log out and open `/admin`; confirm no enquiries or unpublished listings are visible.
- [ ] Sign in as a non-admin user (not in `admins`) and click **Verify security rules**; confirm Firestore refuses listing writes and enquiry reads with `permission-denied`.
- [ ] Unpublish a listing as admin and refresh `/properties`; confirm it disappears immediately without redeploying.
- [ ] Run Lighthouse (mobile) on the live home page and confirm targets: Performance 85+, Accessibility 90+, Best Practices 90+, SEO 90+.

Automated local checks (`npm test`) already verify `firestore.rules` structure, all 12 sample properties against rule constraints, Indian price formatting, combined filtering, strict TypeScript (`no any`), no Firebase Storage usage, unique titles/descriptions, favicon, form labels, image alt text, and internal links across all 7 built HTML pages.

## Screenshots

Add screenshots here after deploying to Cloudflare Workers:

- Live home page (desktop and mobile)
- Filtered properties page
- Lighthouse mobile score screenshot of the live home page

## Image credits

All visual assets in this repository are original vector SVG illustrations created specifically for this sample project (no external stock photos or copyrighted third-party images are used):

- `public/favicon.svg` — Site emblem icon
- `public/images/apartment-living.svg` — Apartment living room illustration
- `public/images/villa-exterior.svg` — Villa exterior and garden illustration
- `public/images/house-exterior.svg` — Independent house exterior illustration
- `public/images/kitchen-interior.svg` — Modular kitchen illustration
- `public/images/studio-interior.svg` — Studio apartment interior illustration
- `public/images/balcony-view.svg` — Balcony overlooking city trees illustration
- `public/images/plot-land.svg` — Gated residential plot illustration
- `public/images/property-placeholder.svg` — Fallback placeholder illustration

## What I would improve next

- Saved favourites stored in the browser (`localStorage`).
- An interactive map embed on the property details page.
- An EMI calculator for sale listings.
- Running automated Firestore Security Rules tests against the Firebase Emulator Suite in CI.
- Replacing vector illustrations with properly licensed, compressed WebP photographs of real interiors (with photographer credits).
