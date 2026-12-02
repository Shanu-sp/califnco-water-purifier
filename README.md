# Califnco PureWater — E-Commerce Platform & AI Instagram Automation

A full-stack **₹0 cost** Water Purifier E-Commerce platform (Android Mobile App + Live Vercel Admin Panel + Firebase Spark Backend) paired with an automated daily AI Instagram marketing workflow.

## Live Links & Artifacts
- **Live Admin Dashboard (Vercel):** https://admin-sigma-six-8ohujn3yn2.vercel.app
- **Android Installable APK (EAS Build):** https://expo.dev/artifacts/eas/aiXioE6pjCniwm-GmznK79y7Jgpzu6-FYbYAOKOZMgA.apk
- **Instagram Business Account:** [@califncoaquapure](https://www.instagram.com/califncoaquapure/)
- **GitHub Repository:** https://github.com/Shanu-sp/califnco-water-purifier

---

## Key Features Implemented

### 1. Mobile App (`mobile/` — React Native + Expo SDK 58 + TypeScript + Expo Router)
- **Customer Role:** Browse **54 seeded products** across 5 categories (`RO Purifiers`, `Water Dispensers`, `Booster Pumps`, `Filters & Membranes`, `Spare Parts`), search & filter, zoomable product lightbox, persistent Cart, Checkout, real-time Order History, Service Booking (`Installation`, `Filter Change`, `Repair`, `AMC`), Profile, Referral code, and Dark Mode toggle.
- **Dealer Role:** Separate Dealer registration (`dealerStatus: "pending"`). Pending dealers cannot access wholesale pricing until approved by Admin. Approved dealers automatically unlock lower wholesale prices, savings badges, and bulk MOQ / `+5 Bulk` cart controls.
- **Integrations:**
  - **OpenStreetMap + Nominatim Geocoding:** Interactive map pin picker (`OsmAddressPickerModal`) that reverse-geocodes tapped/dragged pins into structured `street`, `city`, `state`, and `pincode` fields.
  - **Cashfree Sandbox Test Checkout (`WebView`):** End-to-end simulated Card/UPI payment verified server-to-server on Vercel before marking orders `PAID`.
  - **Push Notifications (`expo-notifications`):** Registered on standalone APK builds; in-app `notifications` feed synced in real time via Firestore.

### 2. Admin Panel & Trusted Serverless API (`admin/` — React + Vite + Tailwind CSS + Vercel Functions)
- **Role-Restricted Admin Auth:** Only `role === "admin"` users can access the portal (`admin@califnco.com`).
- **Real-Time Operations:** Live `onSnapshot` sync for **Orders** (update status `placed -> confirmed -> shipped -> delivered`), **Dealer Approvals** (`approve / reject`), **Service Desk**, and **54-Product Catalog Manager** (with Cloudinary image uploads).
- **Trusted Vercel API Routes (`admin/api/*`):**
  - `POST /api/create-order` — Verifies Firebase ID token, enforces authoritative server-side retail/wholesale pricing & stock in a Firestore Transaction, verifies Cashfree Sandbox `PAID` status, and creates order + notification records.
  - `POST /api/create-cashfree-order` — Initializes Cashfree Sandbox payment sessions without exposing secret keys to the mobile app.
  - `GET /api/health` — Live service health check.

### 3. Daily AI Instagram Automation (`automation/` — Make.com + Cloudflare Workers AI + Cloudinary)
- **Daily Schedule:** Runs automatically every day at **10:00 AM (`Asia/Kolkata`)**.
- **Pipeline:** Google Sheets (`Califnco_IG_Queue` -> `Products`, `status = Pending`, limit 1) -> Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct` for caption + 12 hashtags) -> Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell` for studio product image) -> Cloudinary Upload (public HTTPS `secure_url`) -> Instagram for Business (`@califncoaquapure`) -> Google Sheets update (`Published`, `image_url`, `caption`, `instagram_post_id`, `posted_at`) with error handler (`Failed` + `error_message`).

---

## Tool Flexibility & ₹0 Substitutions (Per Assignment Guidelines)
| Suggested Tool | Substitution Used | Reason |
| :--- | :--- | :--- |
| **Razorpay Test Mode** | **Cashfree Sandbox** (with Razorpay code retained) | Razorpay's new Indian onboarding ("RAY") blocked access to Test Mode behind CKYC/PAN/Aadhaar OTP. Cashfree Sandbox provides instant zero-PAN/zero-KYC developer keys and server-verified test checkout. |
| **Hugging Face Inference API** | **Cloudflare Workers AI** (`flux-1-schnell` & `llama-3.1-8b-instruct`) | Hugging Face restricted its free serverless inference tier (`402 Payment Required`). Cloudflare Workers AI provides 10,000 free daily Neurons with no credit card. |
| **n8n (Docker)** | **Make.com (Free Plan)** | Local Docker Desktop was not installed; Make.com runs reliably in the cloud on a daily schedule at ₹0. |
| **Firebase Storage** | **Cloudinary (Free Plan)** | Firebase Storage requires Blaze billing; Cloudinary keeps the project 100% on Firebase Spark (₹0). |
| **Google Maps** | **OpenStreetMap + Nominatim** | Google Maps requires a credit card; OpenStreetMap + Nominatim provides free interactive pin picking and structured address auto-fill. |

---

## Known Limitations & Honest Notes
- **EmailJS & SMS:** Server-side EmailJS hook is implemented in `admin/api/create-order.js` (activates when EmailJS env vars are configured); SMS (TextBee) was deferred to stay strictly zero-cost without personal phone relay setup.
- **WhatsApp WAHA Bonus:** Not included since Docker Desktop is not installed locally.

---

## Local Setup & Seeding
1. Copy `.env.example` values into `mobile/.env`, `admin/.env`, and `scripts/.env` (never commit `.env` or `serviceAccountKey.json`).
2. Publish `firestore.rules` to Firebase Firestore.
3. Seed products & set admin:
   ```powershell
   node scripts/seed-products.mjs
   node scripts/set-admin.mjs admin@califnco.com
   ```
4. Run Admin locally:
   ```powershell
   cd admin && npm install && npm run dev
   ```
5. Run Mobile locally:
   ```powershell
   cd mobile && npm install && npx expo start
   ```
