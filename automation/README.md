# Califnco Daily AI Instagram Automation (Make.com — ₹0 Stack)

This workflow automatically posts **1 pending product per day** to **`@califncoaquapure`** with an **AI-generated product image**, **AI-generated caption + hashtags**, and updates the Google Sheet status—with zero manual intervention.

## Free-Tier Substitutions (Explicitly Permitted by Assignment PDF)
- **Make.com Free Tier (1,000 credits/mo, no card):** Runs reliably in the cloud on a daily schedule without keeping a local Docker container running 24/7.
- **Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct` for captions + `@cf/black-forest-labs/flux-1-schnell` for images — 10,000 free Neurons/day, no card):** Replaces Hugging Face Inference API (which restricted its free serverless tier and returns `402 Payment Required`) and provides unified zero-cost AI text + image generation.
- **Cloudinary Free Tier:** Converts generated base64 image into a guaranteed public HTTPS `.jpg` URL required by Instagram Graph API.

---

## Step 1: Import Google Sheet Queue
1. Open **[sheets.new](https://sheets.new)** -> name it **`Califnco_IG_Queue`** (rename bottom tab to **`Products`**).
2. Click **File -> Import -> Upload** and upload `automation/products-sheet-template.csv` -> **Replace current sheet**.
3. Confirm columns `A` through `K`:
   `product_id | product_name | description | price | category | status | image_url | caption | instagram_post_id | posted_at | error_message`

---

## Step 2: Build the Make.com Scenario

Create a new Scenario on **[make.com](https://www.make.com/)** and set **Schedule setting -> Run scenario: Every day at 10:00 AM (`Asia/Kolkata`)**.

### Module 1: Google Sheets — *Search Rows*
- **Spreadsheet:** `Califnco_IG_Queue`, **Sheet name:** `Products`
- **Filter:** `status` **Equal to** `Pending`
- **Maximum number of returned rows:** `1`

### Filter (between Module 1 and Module 2)
- Condition: `Row number` **Exists** (prevents empty runs once all products are published).

### Module 2: HTTP — *Make a request* (AI Caption + Hashtags via Cloudflare Workers AI)
- **URL:** `https://api.cloudflare.com/client/v4/accounts/YOUR_CF_ACCOUNT_ID/ai/run/@cf/meta/llama-3.1-8b-instruct`
- **Method:** `POST`
- **Headers:**
  - `Authorization`: `Bearer YOUR_CF_API_TOKEN`
  - `Content-Type`: `application/json`
- **Body type:** `Raw`, **Content type:** `JSON (application/json)`
- **Request content:**
```json
{
  "messages": [
    {
      "role": "system",
      "content": "You write crisp, high-converting Instagram captions for Califnco PureWater (water purifiers, dispensers, pumps, and filters in India). Include price in INR, 3 short bullet benefits, a call to action, and 12 relevant hashtags at the end. Output ONLY the final caption text with no quotes or preamble."
    },
    {
      "role": "user",
      "content": "Product: {{1.product_name}}\nCategory: {{1.category}}\nPrice: ₹{{1.price}}\nDescription: {{1.description}}"
    }
  ]
}
```
- **Parse response:** `Yes` -> Caption is `{{2.data.result.response}}`.

### Module 3: HTTP — *Make a request* (AI Product Image via Cloudflare Workers AI FLUX)
- **URL:** `https://api.cloudflare.com/client/v4/accounts/YOUR_CF_ACCOUNT_ID/ai/run/@cf/black-forest-labs/flux-1-schnell`
- **Method:** `POST`
- **Headers:**
  - `Authorization`: `Bearer YOUR_CF_API_TOKEN`
  - `Content-Type`: `application/json`
- **Body type:** `Raw`, **Content type:** `JSON (application/json)`
- **Request content:**
```json
{
  "prompt": "Clean commercial studio product photography of {{1.product_name}}, sleek modern kitchen background, crisp studio lighting, photorealistic, high contrast",
  "steps": 4
}
```
- **Parse response:** `Yes` -> Base64 JPEG is `{{3.data.result.image}}`.

### Module 4: HTTP — *Make a request* (Upload to Cloudinary for Public HTTPS URL)
- **URL:** `https://api.cloudinary.com/v1_1/YOUR_CLOUD_NAME/image/upload`
- **Method:** `POST`
- **Body type:** `Multipart/form-data`
- **Fields:**
  - `file` (Type: `Text`) -> Value: `data:image/jpeg;base64,{{3.data.result.image}}`
  - `upload_preset` (Type: `Text`) -> Value: `califnco_products`
  - `folder` (Type: `Text`) -> Value: `califnco-instagram`
- **Parse response:** `Yes` -> Public Image URL is `{{4.data.secure_url}}`.

### Module 5: Instagram for Business — *Create a Photo Post*
- **Connection:** Click **Add** -> sign in via Facebook -> select your linked Facebook Page & **`@califncoaquapure`**.
- **Photo URL:** `{{4.data.secure_url}}`
- **Caption:** `{{2.data.result.response}}`

### Module 6: Google Sheets — *Update a Row*
- **Row number:** `{{1.__ROW_NUMBER__}}`
- **Values:**
  - `status`: `Published`
  - `image_url`: `{{4.data.secure_url}}`
  - `caption`: `{{2.data.result.response}}`
  - `instagram_post_id`: `{{5.id}}`
  - `posted_at`: `{{formatDate(now; "YYYY-MM-DD HH:mm:ss"; "Asia/Kolkata")}}`
  - `error_message`: *(leave empty)*

### Module 7 (Error Handler on Module 5): Google Sheets — *Update a Row*
- Right-click Module 5 -> **Add error handler** -> **Google Sheets: Update a Row**:
  - `status`: `Failed`
  - `error_message`: `{{error.message}}`
- Guarantees failed posts are never marked `Published`.

---

## Step 3: Verify & Activate
1. Click **Run once** at bottom-left of Make.com.
2. Confirm a real AI-generated image + AI caption + hashtags post goes live on **`instagram.com/califncoaquapure`**.
3. Confirm row 2 in Google Sheets updates to `Published` with `instagram_post_id` and `posted_at`.
4. Turn the **Scheduling** toggle **ON** (bottom-left) for daily execution.
