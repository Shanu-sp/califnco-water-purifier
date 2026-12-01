# Califnco Daily AI Instagram Automation (Make.com — ₹0 Stack)

This workflow automatically posts **1 pending product per day** to **`@califncoaquapure`** with an **AI-generated product image**, **AI-generated caption + hashtags**, and updates the Google Sheet status—with zero manual intervention.

## Why Make.com + Cloudflare/Pollinations (₹0 Substitutions)
- **Make.com Free Tier (1,000 credits/mo, no card):** Runs reliably in the cloud on a daily schedule without keeping a local Docker container running 24/7.
- **Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`) / Pollinations.ai:** Replaces Hugging Face Inference API because Hugging Face restricted its free serverless tier (returning `402 Payment Required`).
- **Groq Free API (`llama-3.3-70b-versatile`) or Gemini Free Tier:** Fast, ₹0 caption & hashtag generation.
- **Cloudinary Free Tier:** Converts generated image binary/base64 into a guaranteed public HTTPS `.jpg` URL required by Instagram Graph API.

---

## Step 1: Import Google Sheet Queue
1. Open Google Sheets -> create a sheet named **`Califnco_IG_Queue`** (rename first tab to **`Products`**).
2. Click **File -> Import -> Upload** and upload `automation/products-sheet-template.csv`.
3. Confirm columns `A` through `K`:
   `product_id | product_name | description | price | category | status | image_url | caption | instagram_post_id | posted_at | error_message`

---

## Step 2: Build the Make.com Scenario (7 Modules)

Create a new Scenario on **[make.com](https://www.make.com/)** and set **Schedule setting -> Run scenario: Every day at 10:00 AM (`Asia/Kolkata`)**.

### Module 1: Google Sheets — *Search Rows*
- **Spreadsheet:** `Califnco_IG_Queue`, **Sheet:** `Products`
- **Filter:** `status` **Equal to** `Pending`
- **Maximum number of returned rows:** `1`

### Module 2: Flow Control / Filter (between Module 1 and 3)
- Condition: `Row number` **Exists** (prevents empty runs when all products are published).

### Module 3: HTTP — *Make a request* (AI Caption + Hashtags via Groq Free API)
- **URL:** `https://api.groq.com/openai/v1/chat/completions`
- **Method:** `POST`
- **Headers:**
  - `Authorization`: `Bearer YOUR_GROQ_API_KEY`
  - `Content-Type`: `application/json`
- **Body type:** Raw (`application/json`)
- **Request content:**
```json
{
  "model": "llama-3.3-70b-versatile",
  "temperature": 0.7,
  "messages": [
    {
      "role": "system",
      "content": "You write crisp, high-converting Instagram captions for Califnco PureWater (water purifiers, dispensers, pumps, and filters in India). Include price in INR, 3 short bullet benefits, a call to action, and 12 relevant hashtags at the end. Keep total length under 1200 characters."
    },
    {
      "role": "user",
      "content": "Product: {{1.product_name}}\nCategory: {{1.category}}\nPrice: ₹{{1.price}}\nDescription: {{1.description}}"
    }
  ]
}
```
- **Parse response:** `Yes` -> Caption is `{{3.data.choices[1].message.content}}`.

### Module 4: HTTP — *Make a request* (AI Product Image via Pollinations or Cloudflare Workers AI)
**Option A (Zero-key Pollinations.ai):**
- **URL:** `https://image.pollinations.ai/prompt/Commercial%20studio%20product%20photography%20of%20{{encodeURL(1.product_name)}}%20water%20purifier%20equipment%20clean%20modern%20kitchen%20background%204k?width=1080&height=1080&nologo=true`
- **Method:** `GET`
- **Parse response:** `No` (returns binary JPEG/PNG file in `Data`).

**Option B (Cloudflare Workers AI FLUX — 10,000 free Neurons/day):**
- **URL:** `https://api.cloudflare.com/client/v4/accounts/YOUR_CF_ACCOUNT_ID/ai/run/@cf/black-forest-labs/flux-1-schnell`
- **Method:** `POST`, Header `Authorization: Bearer YOUR_CF_TOKEN`
- **Body:** `{"prompt": "Clean commercial studio product photo of {{1.product_name}}, modern white countertop, crisp lighting", "num_steps": 4}`

### Module 5: HTTP — *Make a request* (Upload to Cloudinary for Public HTTPS URL)
- **URL:** `https://api.cloudinary.com/v1_1/YOUR_CLOUD_NAME/image/upload`
- **Method:** `POST`
- **Body type:** `Multipart/form-data`
- **Fields:**
  - `file` (Type: File -> map `HTTP - Get a file` / Module 4 `Data` + file name `{{1.product_id}}.jpg`)
  - `upload_preset` (Type: Text -> `YOUR_UNSIGNED_UPLOAD_PRESET`)
  - `folder` (Type: Text -> `califnco-instagram`)
- **Parse response:** `Yes` -> Public Image URL is `{{5.data.secure_url}}`.

### Module 6: Instagram for Business — *Create a Photo Post*
- **Connection:** Click **Add** -> sign in via Facebook -> select your linked Facebook Page & **`@califncoaquapure`**.
- **Photo URL:** `{{5.data.secure_url}}`
- **Caption:** `{{3.data.choices[1].message.content}}`

### Module 7: Google Sheets — *Update a Row*
- **Row number:** `{{1.__ROW_NUMBER__}}`
- **Values:**
  - `status`: `Published`
  - `image_url`: `{{5.data.secure_url}}`
  - `caption`: `{{3.data.choices[1].message.content}}`
  - `instagram_post_id`: `{{6.id}}`
  - `posted_at`: `{{formatDate(now; "YYYY-MM-DD HH:mm:ss"; "Asia/Kolkata")}}`
  - `error_message`: *(leave empty)*

### Module 8 (Error Handler on Module 6): Google Sheets — *Update a Row*
- Right-click Module 6 -> **Add error handler** -> **Google Sheets: Update a Row**:
  - `status`: `Failed`
  - `error_message`: `{{error.message}}`
- Ensures a failed post is **never** marked `Published`.

---

## Step 3: Verify & Activate
1. Click **Run once** at bottom-left of Make.com.
2. Confirm a real AI-generated image + caption + hashtags post goes live on **`instagram.com/califncoaquapure`**.
3. Confirm row 2 in Google Sheets updates to `Published` with `instagram_post_id` and `posted_at`.
4. Turn the **Scheduling** toggle **ON** (bottom-left) for daily execution.
