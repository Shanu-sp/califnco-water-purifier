# Califnco Round 1 — Expert Execution & Implementation Plan

**Role:** Software Developer (Fresher) — Round 1 Technical Assignment  
**Target Deadline:** 02 December 2026, 11:59 PM IST  
**Budget:** Strict **₹0** (No credit card, no Blaze upgrade, no paid APIs)  
**Primary Principle:** *Quality over quantity. Ship a clean, secure, bug-free end-to-end system in strict phases — Mobile App & Admin Sync first, AI Automation second, Integrations & Polish third.*

---

## 1. Senior Architect Assessment & Key Decisions

### 1.1 Environment Reality Check (Verified on Machine)
- **Available locally:** Node `v24.11.0`, npm `11.6.1`, Git `2.46.0`, Python `3.12.0`, Java `17.0.13`, physical Android device.
- **Not installed locally:** Docker Desktop, Android SDK / `adb`.
- **Architectural Implication:**
  1. Do **not** waste 3–5 hours installing Android Studio or Docker Desktop.
  2. Develop mobile rapidly using **Expo Go** on physical Android, and produce a real installable `.apk` using **Expo EAS Build (Free Cloud Build — no card required)**.
  3. Run the daily Instagram AI Automation on **Make.com (Free Plan — 1,000 credits/mo, cloud-scheduled)** rather than self-hosted Docker n8n.

### 1.2 Eliminating Unnecessary Complications
1. **Two Clean Independent Apps (No Complex Workspace Monorepo):**
   - Structure `E:\Califnco` with `mobile/` and `admin/` as independent TypeScript projects inside one Git repository.
   - *Why:* Expo's Metro bundler frequently breaks with npm/pnpm workspace symlinks and hoisting. Independent `package.json` files eliminate bundler errors completely.
2. **Real Security Without Paid Firebase Blaze (Vercel Serverless Functions):**
   - Firebase **Spark (Free)** does not include Cloud Functions. Never trust client-calculated totals or payment success flags on their own.
   - Because `admin/` is already deployed on **Vercel Hobby (₹0)**, we can place lightweight **Vercel Serverless API routes (`admin/api/*`)** using `firebase-admin` (with service account stored strictly in Vercel environment variables) to perform trusted order total calculation, Razorpay signature verification, and dealer role verification.
3. **Free-Tier Substitutions (Explicitly Permitted by Assignment PDF):**
   - **Image Hosting:** **Cloudinary (Free)** instead of Firebase Storage (Firebase Storage requires Blaze).
   - **AI Image Generation:** **Cloudflare Workers AI (10,000 free Neurons/day, no card)** or **Pollinations.ai** instead of Hugging Face Inference API (Hugging Face restricted its free serverless inference tier and frequently returns `402 Payment Required`).
   - **Maps / Address:** **OpenStreetMap + Geoapify / Nominatim (Free)** instead of Google Maps (requires credit card).
   - **Razorpay in Expo:** **Razorpay Standard Checkout via `react-native-webview`** instead of `react-native-razorpay` native module (works seamlessly in both Expo Go and EAS APK).
   - **SMS (TextBee):** Deferred to final bonus window only if time permits after all core + automation requirements pass; never fake SMS delivery.

---

## 2. Final Repository Structure

```text
E:\Califnco\
├── mobile/                        # React Native + Expo + TypeScript (Expo Router)
│   ├── app/                       # File-based routes (auth, tabs, product, checkout, service)
│   ├── src/
│   │   ├── components/            # Reusable UI (ProductCard, StateView, Badge, Lightbox)
│   │   ├── config/                # Firebase client init & env constants
│   │   ├── context/               # AuthContext, CartContext, ThemeContext
│   │   ├── services/              # Typed Firestore & API service wrappers
│   │   ├── types/                 # TypeScript interfaces
│   │   └── utils/                 # Currency formatters, validators
│   ├── app.json
│   └── package.json
│
├── admin/                         # React + Vite + TypeScript + Tailwind CSS (Vercel)
│   ├── api/                       # Vercel Serverless Functions (₹0 trusted backend)
│   │   ├── create-order.ts        # Server-side price lookup & order creation
│   │   └── verify-razorpay.ts     # Trusted HMAC signature verification
│   ├── src/
│   │   ├── components/            # Sidebar, DataTable, StatusBadge, Modal
│   │   ├── config/                # Firebase client init
│   │   ├── context/               # AdminAuthContext
│   │   ├── pages/                 # Overview, Orders, Dealers, Products, ServiceDesk
│   │   ├── services/              # Firestore real-time listeners & mutations
│   │   └── types/                 # Shared TypeScript interfaces
│   ├── vercel.json
│   └── package.json
│
├── scripts/                       # One-time reproducible setup scripts
│   ├── seed-products.mjs          # Uploads/verifies 54 clean product images & seeds Firestore
│   ├── set-admin.mjs              # Grants admin role safely via firebase-admin
│   └── products-catalog.json      # 54 curated water purifier items across 5 categories
│
├── automation/                    # Make.com AI Instagram workflow artifacts
│   ├── products-sheet-template.csv
│   ├── prompts-and-setup.md       # Step-by-step Make.com scenario & prompt documentation
│   └── make-blueprint-notes.md
│
├── firestore.rules                # Strict role-based Firestore security rules
├── IMPLEMENTATION_PLAN.md         # This execution plan
└── README.md                      # Architecture, setup, substitutions & verification notes
```

---

## 3. Firestore Data Model & Security Design

### 3.1 Collections
| Collection | Document Fields |
| :--- | :--- |
| `users/{uid}` | `uid`, `name`, `email`, `phone`, `role` (`"customer" \| "dealer" \| "admin"`), `dealerStatus` (`"none" \| "pending" \| "approved" \| "rejected"`), `businessName?`, `gstNumber?`, `address?`, `expoPushToken?`, `createdAt` |
| `products/{id}` | `id`, `name`, `category` (`"RO Purifiers" \| "Water Dispensers" \| "Booster Pumps" \| "Filters & Membranes" \| "Spare Parts"`), `description`, `specs`, `retailPrice`, `wholesalePrice`, `minBulkQty`, `stock`, `imageUrl`, `isActive`, `createdAt` |
| `orders/{id}` | `orderNumber`, `userId`, `userName`, `userEmail`, `userRole` (`"customer" \| "dealer"`), `items` (`[{ productId, name, imageUrl, qty, unitPrice, lineTotal }]`), `totalAmount`, `shippingAddress`, `location?` (`{ lat, lng }`), `paymentMethod` (`"razorpay_test" \| "cod"`), `paymentStatus` (`"pending" \| "paid" \| "failed"`), `razorpayOrderId?`, `razorpayPaymentId?`, `orderStatus` (`"placed" \| "confirmed" \| "shipped" \| "delivered" \| "cancelled"`), `createdAt`, `updatedAt` |
| `serviceBookings/{id}` | `userId`, `userName`, `phone`, `productName`, `serviceType` (`"installation" \| "filter_change" \| "repair" \| "amc"`), `preferredDate`, `address`, `notes`, `status` (`"requested" \| "scheduled" \| "completed" \| "cancelled"`), `createdAt` |
| `notifications/{id}` | `userId`, `title`, `body`, `type`, `read`, `createdAt` |

### 3.2 Security Rules (`firestore.rules`)
- **Products:** Publicly readable (`isActive == true` or all for admin); writable **only by admin**.
- **Users:**
  - Users can read/update only their own document (`request.auth.uid == uid`).
  - On create, clients can **only** set `role` to `"customer"` (with `dealerStatus: "none"`) or `"dealer"` (with `dealerStatus: "pending"`). Clients can **never** set `role: "admin"` or `dealerStatus: "approved"`.
  - Only **admin** can approve/reject dealers (`dealerStatus`) or view all users.
- **Orders:**
  - Customers/Dealers can read only orders where `resource.data.userId == request.auth.uid`.
  - Order totals & prices are validated via the Vercel `/api/create-order` endpoint (or strict rules fallback); clients cannot mutate `paymentStatus` or `orderStatus` after creation.
  - Only **admin** can read all orders and update `orderStatus`.
- **Service Bookings:**
  - Users create bookings for `request.auth.uid` and read their own; only **admin** reads all and updates `status`.

---

## 4. Phase-by-Phase Execution Plan (Mobile App First)

> **Rule:** Never start Phase `N+1` until Phase `N`'s **Gate Check** passes cleanly.

---

### Phase 0 — External Accounts & Credentials Setup (Target: 30–45 mins)
Set up all ₹0 accounts once so there are zero mid-build interruptions:
1. **Firebase Console (Spark Plan — DO NOT upgrade to Blaze):**
   - Create project `califnco-water-purifier`.
   - Enable **Authentication -> Email/Password**.
   - Create **Cloud Firestore** (Production mode, region `asia-south1` Mumbai).
   - Register a **Web App** to get `firebaseConfig` (shared by Mobile & Admin).
   - Generate 1 **Service Account JSON** (for local `scripts/` and Vercel `/api` env vars — **never commit to Git**).
2. **Cloudinary (Free):** Copy `Cloud Name` and create an **Unsigned Upload Preset** (plus `API Key`/`Secret` for scripts).
3. **Vercel (Hobby Free):** Sign in with GitHub.
4. **Expo Account:** Create free account at `expo.dev` (for EAS APK builds later) + install **Expo Go** on your Android phone.
5. **Razorpay (Test Mode):** Sign up -> toggle **Test Mode** -> generate `rzp_test_...` Key ID + Key Secret.
6. **AI & Automation Keys:**
   - **Groq** (`console.groq.com`) or **Google AI Studio** (`aistudio.google.com`) free API key.
   - **Cloudflare** account ID + Workers AI API token (free 10,000 Neurons/day).
   - **Make.com** free account + Google Sheet created.
   - *(Optional later)* **EmailJS** free account + **Geoapify** free key.

**Gate Check:** All keys stored safely in local `.env` files (gitignored); `.env.example` created with placeholder names only.

---

### Phase 1 — Project Scaffolding, Security Rules & 54-Product Seeding (Target: 2 hours)
**Goal:** Both apps run cleanly, connect to the same Firebase project, and Firestore has 50+ realistic products with clean matching images.

1. Initialize `mobile/` using `npx create-expo-app@latest mobile --template tabs` (TypeScript + Expo Router) and install `firebase`, `@react-native-async-storage/async-storage`, `lucide-react-native` / `@expo/vector-icons`, `react-native-webview`.
2. Initialize `admin/` using `npm create vite@latest admin -- --template react-ts` and install `firebase`, `react-router-dom`, `tailwindcss`, `lucide-react`.
3. Create shared `types.ts` models in both `mobile/src/types/` and `admin/src/types/`.
4. Author and deploy `firestore.rules` in Firebase Console.
5. Build `scripts/products-catalog.json` with **54 realistic water purifier products** across 5 categories:
   - RO + UV + UF Water Purifiers (14 items)
   - Commercial & Hot/Cold Water Dispensers (10 items)
   - RO Booster Pumps & Solenoid Valves (10 items)
   - Sediment, Carbon, RO Membranes & UV Lamps (12 items)
   - Spare Parts, Tubing, TDS Meters & Connectors (8 items)
   - Every item has realistic `retailPrice` (e.g. ₹14,999) and lower `wholesalePrice` (e.g. ₹11,499) + `minBulkQty`.
6. Run `scripts/seed-products.mjs` to upload/verify clean, realistic product images to Cloudinary and write all 54 items to Firestore `products`.
7. Run `scripts/set-admin.mjs` to create the initial Admin user (`role: "admin"`).

**Gate Check:**
- `mobile/` opens in **Expo Go** on Android phone with zero red-screen errors.
- `admin/` runs on `localhost:5173`.
- Firestore Console shows 54 `products` docs with working HTTPS `imageUrl`s and matching product visuals.

---

### Phase 2 — Mobile App: Design System, Auth, Roles & Product Catalog (Target: 3.5 hours)
**Goal:** Polished, realistic shopping & dealer experience with zero dead buttons.

1. **Design System & Reusable Components:**
   - Clean aqua/navy palette (`#0A2540` primary navy, `#0284C7` aqua accent, `#F8FAFC` light surface, dark mode theme tokens ready).
   - Components: `ProductCard`, `CategoryPill`, `PriceDisplay` (role-aware), `StateView` (Loading skeleton / Empty state / Error retry), `ImageLightboxModal` (pinch/tap zoom).
2. **Authentication & Role Separation:**
   - **Login Screen** + **Sign Up Screen** with role toggle:
     - *Customer:* Creates `role: "customer"`, `dealerStatus: "none"`.
     - *Dealer:* Collects Business Name & optional GST, creates `role: "dealer"`, `dealerStatus: "pending"`.
   - **Dealer Guard:** Pending/Rejected dealers see a clear banner (*"Dealer account pending admin approval — retail prices shown until approved"*) and **cannot** access wholesale pricing or bulk order discounts.
   - **Approved Dealer:** Sees wholesale pricing badge, retail strikethrough price, savings %, and minimum bulk quantity controls.
3. **Catalog, Search & Product Detail:**
   - **Home Tab:** Branded Califnco header, search bar, featured purifiers banner, category chips, product grid.
   - **Catalog / Search:** Instant filtering by category (`All`, `RO Purifiers`, `Dispensers`, `Pumps`, `Filters`, `Spares`) and keyword search, paginated/efficient Firestore fetch (staying well within Spark 50k reads/day).
   - **Product Detail Screen:** High-res zoomable image, specs table, stock badge, role-aware pricing, quantity stepper (supports bulk quantities for approved dealers), Add to Cart button.

**Gate Check:**
- Customer login shows retail prices.
- Pending dealer login cannot see wholesale prices.
- Approved dealer (toggled in Firestore/Admin) immediately sees lower wholesale prices and bulk quantity selector.
- All 54 products browse/search smoothly with crisp matching images.

---

### Phase 3 — Mobile App: Cart, Trusted Checkout, Orders, Service Booking & Profile (Target: 3 hours)
**Goal:** Complete commerce lifecycle writing real orders & service requests to Firestore.

1. **Persistent Cart (`CartContext` + `AsyncStorage`):**
   - Add/remove/increment/decrement items; automatic price switching based on verified role (`customer` vs `approved dealer`); live subtotal calculation.
2. **Checkout & Order Creation:**
   - Shipping address form (Name, Phone, Street, City, Pincode) + validation.
   - Payment mode selector: **Pay via Razorpay (Test Mode)** or **Cash on Delivery (Demo)**.
   - Calls Vercel `/api/create-order` (with Firebase Auth ID token) -> server fetches authoritative product prices & user `dealerStatus` from Firestore, verifies stock, writes order to `orders` collection, decrements stock safely, and clears cart.
3. **Order History & Detail:**
   - Real-time `onSnapshot` query on `orders` filtered by `userId == currentUser.uid`.
   - Shows order number, items, total, payment status, and live order status badge (`Placed -> Confirmed -> Shipped -> Delivered`) that updates automatically when Admin changes it!
4. **Service Booking & Profile:**
   - **Service Tab:** Book Installation / Filter Replacement / Repair / AMC with preferred date, product selector, address, and view past bookings live from `serviceBookings`.
   - **Profile Tab:** User details, role/dealer status card, dark mode toggle, In-App Notifications list (`notifications`), Logout.

**Gate Check:**
- Placing an order from the Android phone creates an accurate `orders` doc in Firestore with server-validated prices.
- Order appears instantly in Mobile **Order History**.

---

### Phase 4 — Admin Dashboard + Vercel Deployment + Live Sync Verification (Target: 2.5 hours)
**Goal:** Live deployed Vercel Admin Panel synced in real time with Mobile App & Firestore.

1. **Admin Login & Route Guard:**
   - Only users with `role === "admin"` can enter the dashboard; non-admins are signed out with an explicit unauthorized message.
2. **Pages (with Loading / Empty / Error / Success states):**
   - **Overview:** Total Orders, Total Revenue, Pending Dealer Approvals, Open Service Tickets.
   - **Orders Manager (`onSnapshot` real-time):** New orders placed on mobile appear **automatically without refreshing**. Filter by status, inspect line items/address/payment details, update `orderStatus` (`confirmed`, `shipped`, `delivered`, `cancelled`) + write a notification doc for the user.
   - **Dealer Approvals:** View `pending` / `approved` / `rejected` dealers, approve or reject with 1 click (updates `users/{uid}.dealerStatus` in Firestore).
   - **Service Desk:** View customer service requests and update status (`scheduled`, `completed`, `cancelled`).
   - **Products Manager:** Search 54 products, edit retail/wholesale price & stock, toggle active status, add new product (with Cloudinary image upload).
3. **Deploy to Vercel Hobby:**
   - Configure `admin/vercel.json` (SPA fallback + `/api/*` serverless routes).
   - Add `VITE_FIREBASE_*` and `FIREBASE_SERVICE_ACCOUNT` + `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET` to Vercel Environment Variables.
   - Deploy and verify live HTTPS URL.

**Gate Check (Mandatory Assignment Milestone):**
- Place an order on the Android phone -> it appears **automatically** on the live `*.vercel.app` Admin Panel -> inspect the exact document in Firebase Firestore Console.
- Approve a pending dealer in Admin -> mobile app reflects wholesale pricing automatically.

---

### Phase 5 — High-Value Integrations, Android APK Build & Polish (Target: 2.5 hours)
**Goal:** Lock in the remaining 12 pts (Razorpay, Maps, Email, FCM) + 5 bonus polish pts without risking core stability.

1. **Razorpay Test Mode (`5 pts`):**
   - `/api/create-razorpay-order` creates a Razorpay test order (`rzp_test_...`) on Vercel.
   - Mobile `RazorpayWebView` screen opens Razorpay Standard Checkout in test mode (`upi`/`card` test flow).
   - On success callback, `/api/verify-razorpay` verifies the HMAC SHA256 signature on Vercel before marking `paymentStatus: "paid"` in Firestore.
2. **Maps & Address Picker (`4 pts`):**
   - Integrate **OpenStreetMap (Leaflet in WebView)** + **Geoapify / Nominatim** geocoding in Checkout & Service Booking so users can search an address or drop a pin and save `lat`/`lng` + formatted address.
3. **Email & Push Alerts (`3 pts` + FCM `8 pts`):**
   - **EmailJS:** Send order confirmation email from Admin/Checkout flow (test real inbox delivery).
   - **Push Notifications (FCM / Expo):** Store `expoPushToken` / FCM token on `users/{uid}`; trigger Expo Push API from Vercel `/api/create-order` or Admin status update.
   - **EAS Cloud Build (`.apk`):** Run `eas build -p android --profile preview` to generate a downloadable `.apk` and verify push alerts + Razorpay + Maps on the physical Android phone.
4. **App Polish (`+5 bonus pts`):**
   - Dark mode toggle, image zoom lightbox (built in Phase 2), smooth screen transitions, simple referral code display/apply on signup.
   - *(Optional only if ahead of schedule)*: TextBee SMS relay via personal Android phone.

**Gate Check:** Test Razorpay payment, map pin, real email receipt, and installable `.apk` all verified on physical Android phone.

---

### Phase 6 — Mandatory AI Instagram Automation via Make.com (25 pts) (Target: 2 hours)
**Goal:** Fully automated daily Instagram posting to `@califncoaquapure` with AI-generated image + AI caption/hashtags — **zero manual intervention**.

1. **Google Sheet Queue (`Califnco_IG_Queue`):**
   - Columns: `product_id | product_name | description | price | category | status | image_url | caption | instagram_post_id | posted_at | error_message`
   - Seed 10–15 rows from our product catalog with `status = Pending`.
2. **Make.com Scenario Flow:**
   - **Module 1 — Schedule:** Every day at `10:00 AM` (`Asia/Kolkata`).
   - **Module 2 — Google Sheets (`Search Rows`):** Filter `status = Pending`, Limit `1`.
   - **Module 3 — Router / Filter:** Stop cleanly if 0 pending rows remain.
   - **Module 4 — HTTP (`Groq` or `Gemini` API):** Generate an engaging marketing caption + 10–15 relevant water purifier hashtags from `product_name`, `description`, `price`, `category`.
   - **Module 5 — HTTP (`Cloudflare Workers AI` FLUX/SDXL or `Pollinations.ai`):** Generate a clean, photorealistic studio product promotional image using a dynamic prompt built from `product_name` + `category`.
   - **Module 6 — HTTP (`Cloudinary Upload`):** Upload the generated binary/base64 image to Cloudinary and get a guaranteed public HTTPS `.jpg`/`.png` URL (Instagram rejects private/non-HTTPS URLs).
   - **Module 7 — Instagram for Business (`Create a Photo Post`):** Connect your Facebook Page + `@califncoaquapure`, pass Cloudinary `secure_url` + AI `caption`.
   - **Module 8 — Google Sheets (`Update a Row`):** Set `status = Published`, write `image_url`, `caption`, `instagram_post_id`, `posted_at`.
   - **Error Handler Branch:** On failure, update `status = Failed` and save `error_message` without marking `Published`.
3. **Verification:**
   - Run scenario once manually ("Run once") -> confirm the post actually appears live on `instagram.com/califncoaquapure`.
   - Toggle Scenario **Scheduling = ON** (daily).

**Gate Check:** Live AI-generated image + AI caption + hashtags visible on `@califncoaquapure`, Google Sheet updated to `Published`, and daily schedule active.

---

### Phase 7 — Final Audit, Mandatory Screen Recording & Submission (Target: 1.5 hours)
1. **End-to-End Verification Checklist:**
   - [ ] Customer & Dealer login + pending dealer restriction verified
   - [ ] 54 products with matching clean images verified
   - [ ] Mobile order -> Live Vercel Admin -> Firestore DB sync verified
   - [ ] Razorpay Test Mode + OSM Map + Email + APK verified
   - [ ] Make.com scheduled daily IG workflow verified with live post on `@califncoaquapure`
   - [ ] Clean `README.md` documenting architecture, tool substitutions (Cloudflare/Pollinations for HF, Make.com for n8n, Cloudinary for Firebase Storage), and setup instructions
   - [ ] Zero secrets committed (`git status` / `.env` audit)
2. **Mandatory Screen Recording (3–5 mins, unedited flow):**
   - Show **Mobile App** (screen cast or camera/scrcpy) placing an order -> show **Live Vercel Admin Panel** receiving the order automatically & updating status -> show **Firebase Firestore Console** reflecting the live document -> briefly show **Dealer wholesale pricing**, **Service Booking**, and **Make.com + `@califncoaquapure` AI post**.
3. **Google Drive & Submission Form:**
   - Upload video (and APK if helpful) to Google Drive -> set sharing to **"Anyone with the link can view"** -> test link in an **Incognito browser window**.
   - Submit all links (GitHub repo, Live Vercel Admin URL, Recording link, APK link, IG handle) via the official Round 1 Submission Form **well before 02 Dec 2026, 11:59 PM IST**.

---

## 5. Time Budget Summary (~17.5 Focused Hours Remaining)

| Phase | Focus | Estimated Time | Target Window |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Free Accounts & `.env` Setup | 0.75 hrs | Today Afternoon |
| **Phase 1** | Scaffolding + Rules + 54 Product Seeding | 2.0 hrs | Today Afternoon |
| **Phase 2** | Mobile UI, Auth, Roles, Catalog | 3.5 hrs | Today Evening |
| **Phase 3** | Cart, Checkout, Orders, Service, Profile | 3.0 hrs | Today Night |
| **Phase 4** | Admin Panel + Vercel Deploy + Live Sync | 2.5 hrs | Tomorrow Morning |
| **Phase 5** | Razorpay, Maps, Email, FCM + EAS APK | 2.5 hrs | Tomorrow Afternoon |
| **Phase 6** | Make.com Daily IG AI Automation | 2.0 hrs | Tomorrow Evening |
| **Phase 7** | Audit, Screen Recording & Submission | 1.5 hrs | Tomorrow Before 10:30 PM |

> **Emergency Cut-Line Rule:** If any integration in **Phase 5** (e.g., EmailJS or FCM native config) takes >45 minutes to debug, pause it immediately and protect **Phase 4 (Live Sync)**, **Phase 6 (AI Automation — 25 pts)**, and **Phase 7 (Screen Recording)** first.
