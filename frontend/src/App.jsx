import { useEffect, useMemo, useState } from 'react';
import { v4 as uuid } from 'uuid';
import {
  sendChatMessage,
  sendFeedback,
  saveWishlistItem,
  removeWishlistItem,
  fetchWishlist,
  createOrder
} from './services/api';
import { useSessionId } from './hooks/useSessionId';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { VirtualTryOnModal } from './components/VirtualTryOnModal';
import { WishlistPanel } from './components/WishlistPanel';
import './App.css';

const INITIAL_ASSISTANT_MESSAGE =
  'Hey there! I am your fashion co-pilot. Ask me for styles, fabrics, budgets, or anything else and I will curate looks for you.';

const WISHLIST_STORAGE_KEY = 'agentic-wishlist-items';

export default function App() {
  const sessionId = useSessionId();
  const [messages, setMessages] = useState([
    { id: uuid(), role: 'assistant', content: INITIAL_ASSISTANT_MESSAGE, timestamp: Date.now() }
  ]);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const [tryOnProduct, setTryOnProduct] = useState(null);

  useEffect(() => {
    async function loadWishlist() {
      try {
        const items = await fetchWishlist(sessionId);
        setWishlist(items);
        window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items));
      } catch (error) {
        const fallback = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
        if (fallback) {
          setWishlist(JSON.parse(fallback));
        }
      }
    }

    loadWishlist();
  }, [sessionId]);

  const wishlistIds = useMemo(() => wishlist.map((item) => item.id), [wishlist]);

  function appendMessage(message) {
    setMessages((prev) => [...prev, { ...message, id: message.id || uuid(), timestamp: Date.now() }]);
  }

  async function handleSend() {
    if (!draft.trim()) return;
    const userMessage = { role: 'user', content: draft.trim() };
    appendMessage(userMessage);
    setDraft('');
    setIsLoading(true);

    try {
      const response = await sendChatMessage(sessionId, userMessage.content);
      appendMessage({
        role: 'assistant',
        content: response.message,
        followUp: response.followUp,
        products: response.products,
        filters: response.filters
      });
    } catch (error) {
      appendMessage({
        role: 'assistant',
        content:
          'I ran into an issue while fetching products. Please try again in a moment or tweak your request.'
      });
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSaveProduct(product) {
    if (wishlistIds.includes(product.id)) {
      appendMessage({
        role: 'assistant',
        content: `${product.title} is already in your wishlist.`
      });
      return;
    }

    appendMessage({
      role: 'assistant',
      content: `Added ${product.title} to your wishlist.`
    });

    try {
      await saveWishlistItem(sessionId, product.id);
      const nextWishlist = [...wishlist.filter((item) => item.id !== product.id), product];
      setWishlist(nextWishlist);
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(nextWishlist));
      await sendFeedback(sessionId, product.id, 'like', { price: { max: product.price } });
    } catch (error) {
      // swallow errors and persist local copy
    }
  }

  async function handleDislike(product) {
    appendMessage({
      role: 'assistant',
      content: `Got it. I will avoid recommending items like ${product.title}.`
    });

    try {
      await sendFeedback(sessionId, product.id, 'dislike');
    } catch (error) {
      // ignore for now
    }
  }

  async function handleRemoveWishlist(productId) {
    const nextWishlist = wishlist.filter((item) => item.id !== productId);
    setWishlist(nextWishlist);
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(nextWishlist));
    try {
      await removeWishlistItem(sessionId, productId);
    } catch (error) {
      // ignore for optimistic removal
    }
  }

  function handleViewProduct(product) {
    window.open(product.productUrl, '_blank', 'noopener,noreferrer');
  }

  async function handleCheckout(product) {
    try {
      const order = await createOrder(product.price * 100);
      appendMessage({
        role: 'assistant',
        content: `Created Razorpay order ${order.id}. Complete the payment using your test keys to finish checkout.`
      });
    } catch (error) {
      appendMessage({
        role: 'assistant',
        content: 'Unable to initiate payment at the moment. Please try again later.'
      });
    }
  }

  return (
    <div className="app-shell">
      <main className="chat-column">
        <header className="chat-header">
          <div>
            <h1>Agentic Fashion Concierge</h1>
            <p>Discover curated fits powered by AI understanding of your vibe.</p>
          </div>
          <div className="session-chip">Session: {sessionId.slice(0, 8)}</div>
        </header>
        <section className="chat-feed">
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              onSaveProduct={handleSaveProduct}
              onDislikeProduct={handleDislike}
              onTryOn={setTryOnProduct}
              onViewProduct={handleViewProduct}
              wishlist={wishlistIds}
            />
          ))}
          {isLoading && <div className="typing-indicator">Assistant is curating looks…</div>}
        </section>
        <ChatInput value={draft} onChange={setDraft} onSubmit={handleSend} isLoading={isLoading} />
      </main>
      <WishlistPanel
        wishlist={wishlist}
        onRemove={handleRemoveWishlist}
        onCheckout={handleCheckout}
      />
      <VirtualTryOnModal product={tryOnProduct} onClose={() => setTryOnProduct(null)} />
    </div>
  );
}
