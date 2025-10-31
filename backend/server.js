const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const Razorpay = require('razorpay');
const Redis = require('ioredis');
const {
  extractFiltersWithLLM,
  buildFollowUp,
  formatProductMessage
} = require('./services/llmService');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

const productDataPath = path.resolve(__dirname, '../productData.json');
const productData = JSON.parse(fs.readFileSync(productDataPath, 'utf8'));
const staticDir = path.resolve(__dirname, '../dist');

if (fs.existsSync(staticDir)) {
  app.use(express.static(staticDir));
}

const redisUrl = process.env.REDIS_URL;
let redis;

if (redisUrl) {
  redis = new Redis(redisUrl);
} else {
  redis = new Redis({
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: Number(process.env.REDIS_PORT || 6379),
    password: process.env.REDIS_PASSWORD || undefined
  });
}

const inMemoryStore = new Map();
let redisAvailable = false;

redis.on('ready', () => {
  redisAvailable = true;
  console.log('[redis] connected');
});

redis.on('error', (error) => {
  redisAvailable = false;
  console.warn('[redis] error:', error.message);
});

const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
let razorpay = null;

if (razorpayKeyId && razorpayKeySecret) {
  razorpay = new Razorpay({
    key_id: razorpayKeyId,
    key_secret: razorpayKeySecret
  });
}

function createDefaultPreferences() {
  return {
    likes: [],
    dislikes: [],
    wishlist: [],
    filtersHistory: [],
    budget: null,
    favoriteBrands: [],
    favoriteColors: []
  };
}

async function getPreferences(sessionId) {
  if (!redisAvailable) {
    if (!inMemoryStore.has(sessionId)) {
      inMemoryStore.set(sessionId, createDefaultPreferences());
    }
    return inMemoryStore.get(sessionId);
  }

  try {
    const raw = await redis.get(`pref:${sessionId}`);
    if (!raw) {
      return createDefaultPreferences();
    }
    return JSON.parse(raw);
  } catch (error) {
    return createDefaultPreferences();
  }
}

async function savePreferences(sessionId, preferences) {
  if (!redisAvailable) {
    inMemoryStore.set(sessionId, preferences);
    return;
  }

  await redis.set(`pref:${sessionId}`, JSON.stringify(preferences), 'EX', 60 * 60 * 24 * 7);
}

function filterProducts(filters, preferences) {
  const pool = productData.filter((product) => {
    if (preferences.dislikes.includes(product.id)) {
      return false;
    }

    if (filters.category && !product.category.includes(filters.category)) {
      return false;
    }

    if (filters.color && product.color.toLowerCase() !== filters.color) {
      return false;
    }

    if (filters.material && !product.material.toLowerCase().includes(filters.material)) {
      return false;
    }

    if (filters.gender && product.gender !== filters.gender && product.gender !== 'unisex') {
      return false;
    }

    if (filters.brand && !product.brand.toLowerCase().includes(filters.brand.toLowerCase())) {
      return false;
    }

    if (filters.price?.min && product.price < filters.price.min) {
      return false;
    }

    if (filters.price?.max && product.price > filters.price.max) {
      return false;
    }

    return true;
  });

  const enhanced = pool.map((product) => {
    let score = 0;
    if (filters.color && product.color.toLowerCase() === filters.color) score += 2;
    if (filters.category && product.category.includes(filters.category)) score += 2;
    if (filters.material && product.material.toLowerCase().includes(filters.material)) score += 1;
    if (preferences.likes.includes(product.id)) score += 3;
    if (preferences.favoriteBrands.includes(product.brand)) score += 2;
    if (preferences.favoriteColors.includes(product.color)) score += 1;
    if (preferences.budget?.max && product.price <= preferences.budget.max) score += 1;
    return { product, score };
  });

  enhanced.sort((a, b) => b.score - a.score);
  return enhanced.map((entry) => entry.product);
}

function updatePreferenceProfile(preferences, filters, action, product) {
  if (filters.price?.max) {
    preferences.budget = { ...(preferences.budget || {}), max: filters.price.max };
  }

  if (action === 'like' && product) {
    if (!preferences.likes.includes(product.id)) {
      preferences.likes.push(product.id);
    }
    if (!preferences.favoriteBrands.includes(product.brand)) {
      preferences.favoriteBrands.push(product.brand);
    }
    if (!preferences.favoriteColors.includes(product.color)) {
      preferences.favoriteColors.push(product.color);
    }
  }

  if (action === 'dislike' && product) {
    if (!preferences.dislikes.includes(product.id)) {
      preferences.dislikes.push(product.id);
    }
  }

  preferences.filtersHistory.push({ ...filters, timestamp: Date.now() });
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/chat', async (req, res) => {
  const { message, sessionId } = req.body;
  if (!message || !sessionId) {
    return res.status(400).json({ error: 'message and sessionId are required' });
  }

  const preferences = await getPreferences(sessionId);
  const llmFilters = await extractFiltersWithLLM(message);
  const filters = {
    category: llmFilters.category || null,
    color: llmFilters.color || null,
    brand: llmFilters.brand || null,
    material: llmFilters.material || null,
    price: llmFilters.price || {},
    gender: llmFilters.gender || null
  };

  const candidates = filterProducts(filters, preferences);
  const results = candidates.length ? candidates.slice(0, 5) : productData.slice(0, 5);
  const followUp = buildFollowUp(filters);
  const assistantMessage = formatProductMessage(message, filters, results);

  preferences.filtersHistory.push({ ...filters, message, timestamp: Date.now() });
  await savePreferences(sessionId, preferences);

  res.json({
    message: assistantMessage,
    followUp,
    filters,
    products: results
  });
});

app.post('/api/feedback', async (req, res) => {
  const { sessionId, productId, action, filters = {} } = req.body;
  if (!sessionId || !productId || !action) {
    return res.status(400).json({ error: 'sessionId, productId and action are required' });
  }

  const preferences = await getPreferences(sessionId);
  const product = productData.find((item) => item.id === productId);
  updatePreferenceProfile(preferences, filters, action, product);
  await savePreferences(sessionId, preferences);
  res.json({ success: true, preferences });
});

app.post('/api/wishlist', async (req, res) => {
  const { sessionId, productId } = req.body;
  if (!sessionId || !productId) {
    return res.status(400).json({ error: 'sessionId and productId are required' });
  }

  const preferences = await getPreferences(sessionId);
  if (!preferences.wishlist.includes(productId)) {
    preferences.wishlist.push(productId);
  }
  await savePreferences(sessionId, preferences);
  res.json({ success: true, wishlist: preferences.wishlist });
});

app.delete('/api/wishlist', async (req, res) => {
  const { sessionId, productId } = req.body;
  if (!sessionId || !productId) {
    return res.status(400).json({ error: 'sessionId and productId are required' });
  }

  const preferences = await getPreferences(sessionId);
  preferences.wishlist = preferences.wishlist.filter((id) => id !== productId);
  await savePreferences(sessionId, preferences);
  res.json({ success: true, wishlist: preferences.wishlist });
});

app.get('/api/wishlist/:sessionId', async (req, res) => {
  const { sessionId } = req.params;
  const preferences = await getPreferences(sessionId);
  const items = preferences.wishlist
    .map((id) => productData.find((item) => item.id === id))
    .filter(Boolean);
  res.json({ wishlist: items });
});

app.get('/api/preferences/:sessionId', async (req, res) => {
  const { sessionId } = req.params;
  const preferences = await getPreferences(sessionId);
  res.json({ preferences });
});

app.post('/api/payment/create-order', async (req, res) => {
  const { amount, currency = 'INR', receipt = `receipt_${Date.now()}` } = req.body;
  if (!amount) {
    return res.status(400).json({ error: 'amount is required' });
  }

  if (!razorpay) {
    return res.json({
      id: `mock_order_${Date.now()}`,
      amount,
      currency,
      receipt,
      status: 'created',
      mock: true
    });
  }

  try {
    const order = await razorpay.orders.create({
      amount,
      currency,
      receipt,
      payment_capture: 1
    });
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create Razorpay order', details: error.message });
  }
});

if (fs.existsSync(staticDir)) {
  const indexPath = path.join(staticDir, 'index.html');
  app.get('*', (_req, res) => {
    if (fs.existsSync(indexPath)) {
      return res.sendFile(indexPath);
    }
    return res.status(404).json({ error: 'Not Found' });
  });
}

const port = process.env.PORT || 4000;

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}

module.exports = { app };
