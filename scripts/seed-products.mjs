import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(__dirname, '../admin/package.json'));
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const SERVICE_ACCOUNT_PATH = path.join(__dirname, 'serviceAccountKey.json');
const CATALOG_PATH = path.join(__dirname, 'products-catalog.json');
const CACHE_PATH = path.join(__dirname, '.image-cache.json');
const ENV_PATH = path.join(__dirname, '.env');

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv(ENV_PATH);

if (!fs.existsSync(SERVICE_ACCOUNT_PATH)) {
  console.error('❌ Missing scripts/serviceAccountKey.json');
  console.error('   Download it from Firebase Console -> Project Settings -> Service Accounts -> Generate new private key');
  process.exit(1);
}

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.CLOUDINARY_UPLOAD_PRESET;
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;
const CF_ACCOUNT_ID = process.env.CF_ACCOUNT_ID;
const CF_API_TOKEN = process.env.CF_API_TOKEN;
const POLLINATIONS_API_KEY = process.env.POLLINATIONS_API_KEY;

if (!CLOUD_NAME || (!UPLOAD_PRESET && (!CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET))) {
  console.error('❌ Missing Cloudinary credentials in scripts/.env');
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_PATH, 'utf8'));
initializeApp({
  credential: cert(serviceAccount),
});

const db = getFirestore();

async function generateImageBuffer(prompt, seedStr) {
  // 1. Prefer Cloudflare Workers AI (FLUX.1-schnell) if configured
  if (CF_ACCOUNT_ID && CF_API_TOKEN) {
    const cfUrl = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
    const res = await fetch(cfUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${CF_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt, steps: 4 }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.result?.image) {
        return { buffer: Buffer.from(json.result.image, 'base64'), mime: 'image/jpeg' };
      }
    }
    console.warn('⚠️ Cloudflare AI fallback triggered:', res.status);
  }

  // 2. Pollinations authenticated unified gateway (gen.pollinations.ai) or fallback
  const seed = parseInt(crypto.createHash('md5').update(seedStr).digest('hex').slice(0, 6), 16);
  const pollUrl = POLLINATIONS_API_KEY
    ? `https://gen.pollinations.ai/image/${encodeURIComponent(prompt)}?model=flux&width=800&height=800&nologo=true&seed=${seed}`
    : `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=800&height=800&nologo=true&seed=${seed}`;
  const res = await fetch(pollUrl, {
    headers: POLLINATIONS_API_KEY ? { Authorization: `Bearer ${POLLINATIONS_API_KEY}` } : undefined,
  });
  if (!res.ok) {
    throw new Error(`Image generation failed (${res.status}) for prompt: ${prompt}`);
  }
  const arrBuf = await res.arrayBuffer();
  return { buffer: Buffer.from(arrBuf), mime: res.headers.get('content-type') || 'image/jpeg' };
}

async function uploadToCloudinary(buffer, mime, publicId) {
  const form = new FormData();
  const blob = new Blob([buffer], { type: mime });
  const folder = 'califnco-products';
  form.append('file', blob, `${publicId}.jpg`);
  form.append('folder', folder);
  form.append('public_id', publicId);

  if (CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET) {
    const timestamp = Math.floor(Date.now() / 1000);
    const toSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`;
    const signature = crypto.createHash('sha1').update(toSign).digest('hex');
    form.append('api_key', CLOUDINARY_API_KEY);
    form.append('timestamp', String(timestamp));
    form.append('signature', signature);
  } else {
    form.append('upload_preset', UPLOAD_PRESET);
  }

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: form,
  });
  const data = await res.json();
  if (!res.ok || !data.secure_url) {
    throw new Error(`Cloudinary upload failed: ${JSON.stringify(data)}`);
  }
  return data.secure_url;
}

async function main() {
  const products = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const cache = fs.existsSync(CACHE_PATH) ? JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8')) : {};

  console.log(`🚀 Seeding ${products.length} products into Firestore...`);

  // Step 1: Generate & upload 1 clean studio image per unique imageGroup (or reuse cache)
  const uniqueGroups = new Map();
  for (const p of products) {
    if (!uniqueGroups.has(p.imageGroup)) {
      uniqueGroups.set(p.imageGroup, p.imagePrompt);
    }
  }

  for (const [group, prompt] of uniqueGroups.entries()) {
    if (cache[group]) {
      console.log(`  ✓ Cached image for [${group}]`);
      continue;
    }
    console.log(`  🎨 Generating & uploading image for [${group}]...`);
    try {
      const { buffer, mime } = await generateImageBuffer(prompt, group);
      const url = await uploadToCloudinary(buffer, mime, group);
      cache[group] = url;
      fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2));
      console.log(`    ✅ Uploaded -> ${url}`);
    } catch (err) {
      console.error(`    ❌ Failed [${group}]:`, err.message);
    }
  }

  // Step 2: Batch write all 54 products to Firestore
  const batch = db.batch();
  const now = FieldValue.serverTimestamp();
  let seededCount = 0;

  for (const p of products) {
    const imageUrl = cache[p.imageGroup];
    if (!imageUrl) {
      console.warn(`⚠️ Skipping ${p.id} because imageGroup ${p.imageGroup} failed upload.`);
      continue;
    }
    const ref = db.collection('products').doc(p.id);
    batch.set(
      ref,
      {
        id: p.id,
        name: p.name,
        category: p.category,
        description: p.description,
        specs: p.specs,
        retailPrice: p.retailPrice,
        wholesalePrice: p.wholesalePrice,
        minBulkQty: p.minBulkQty,
        stock: p.stock,
        imageUrl,
        imagePrompt: p.imagePrompt,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      { merge: true }
    );
    seededCount++;
  }

  await batch.commit();
  console.log(`🎉 Successfully seeded ${seededCount}/${products.length} products into Firestore!`);
}

main().catch((err) => {
  console.error('❌ Seed error:', err);
  process.exit(1);
});
