import axios from 'axios';

const client = axios.create({
  baseURL: '/api'
});

export async function sendChatMessage(sessionId, message) {
  const { data } = await client.post('/chat', { sessionId, message });
  return data;
}

export async function sendFeedback(sessionId, productId, action, filters = {}) {
  const { data } = await client.post('/feedback', { sessionId, productId, action, filters });
  return data;
}

export async function saveWishlistItem(sessionId, productId) {
  const { data } = await client.post('/wishlist', { sessionId, productId });
  return data;
}

export async function removeWishlistItem(sessionId, productId) {
  const { data } = await client.delete('/wishlist', { data: { sessionId, productId } });
  return data;
}

export async function fetchWishlist(sessionId) {
  const { data } = await client.get(`/wishlist/${sessionId}`);
  return data.wishlist;
}

export async function createOrder(amount) {
  const { data } = await client.post('/payment/create-order', { amount, currency: 'INR' });
  return data;
}
