# Agentic Fashion Shopping Assistant

This project delivers an end-to-end AI-powered fashion concierge featuring a conversational React front end, an Express API, Redis-backed preference storage, and Razorpay payment integration (test/mock). Deploy-ready for Vercel.

## Project Structure

```
├── backend/                  # Express API, Redis + Razorpay + OpenAI integration
├── frontend/                 # Vite + React conversational UI
├── utils/parseQuery.js       # Heuristic NLP parser for product filters
├── productData.json          # Mock product catalog
└── README.md
```

## Features

- Conversational chat UI that parses natural language shopping intents.
- AI-assisted filter extraction via OpenAI (optional) with heuristic fallback.
- Product ranking based on preferences, likes/dislikes, and budget.
- Wishlist with localStorage persistence and Redis syncing.
- Mock virtual try-on modal with avatar selection.
- Razorpay order creation endpoint (real keys or built-in mock).
- Session-scoped context tracking (preferences, filter history, feedback).

## Prerequisites

- Node.js 18+
- Redis instance (local `redis-server` or hosted URL)
- Optional: OpenAI API key for enhanced query parsing
- Optional: Razorpay test keys for live sandbox orders

## Backend Setup

```bash
cd backend
npm install
```

Create `../.env` (root-level) with:

```env
PORT=4000
REDIS_URL=redis://localhost:6379
# or use REDIS_HOST / REDIS_PORT / REDIS_PASSWORD

# Optional OpenAI (improves parsing precision)
OPENAI_API_KEY=sk-...

# Optional Razorpay (otherwise mock orders are returned)
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
```

Run the API:

```bash
npm run dev
```

Endpoints:

- `POST /api/chat` — chat orchestration
- `POST /api/feedback` — like/dislike tracking
- `POST /api/wishlist` & `DELETE /api/wishlist` — wishlist mutations
- `GET /api/wishlist/:sessionId` — fetch wishlist items
- `GET /api/preferences/:sessionId` — inspect stored profile
- `POST /api/payment/create-order` — Razorpay order (mock if keys absent)

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api/*` calls to `http://localhost:4000`.

## Sample Conversation

1. **User**: “Looking for beige sneakers under ₹2000”
2. **Assistant**: Returns four curated sneaker cards with save/try-on/feedback actions.
3. **User action**: Clicks ❤️ Save → item added to wishlist (Redis + localStorage).
4. **User action**: Clicks 👎 Dislike → assistant avoids similar items going forward.
5. **User**: “Need a festive silk saree” → assistant incorporates like/dislike history.
6. **User action**: “Checkout” from wishlist → Razorpay test order created (mock fallback).

## Virtual Try-On (Mock)

Each card exposes a **Try On** button that opens a modal with avatar presets and overlays the product image. Swap in a real AR/try-on provider by replacing the modal implementation.

## Deployment

1. Build frontend: `cd frontend && npm run build`
2. Ensure backend environment variables are set (Redis, Razorpay, OpenAI).
3. Deploy both services or create a combined deployment (e.g., Vercel + serverless adapter).

For the provided automation flow:

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-b94fc961
```

Verify:

```bash
curl https://agentic-b94fc961.vercel.app
```

If DNS has not propagated, retry up to three times with short delays.

## Extending

- Replace `productData.json` with a live catalog or database.
- Hook the chat orchestration into LangChain or LangGraph for multi-step planning.
- Add delivery-time, rating, or inventory filters.
- Connect wishlist to a persistent user identity.
- Integrate a real virtual try-on SDK (Vue.ai, Reactive Reality, etc.).

## License

MIT © 2024 Agentic Fashion Assistant
