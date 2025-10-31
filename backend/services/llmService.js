const { parseQueryToFilters } = require('../../utils/parseQuery');
const { OpenAI } = require('openai');

const openAiKey = process.env.OPENAI_API_KEY;
let openaiClient = null;

if (openAiKey) {
  openaiClient = new OpenAI({ apiKey: openAiKey });
}

function normalizeFilters(source = {}) {
  const target = parseQueryToFilters('');
  return {
    category: source.category || target.category,
    color: source.color || target.color,
    brand: source.brand || target.brand,
    material: source.material || target.material,
    price: source.price || target.price,
    gender: source.gender || target.gender
  };
}

function mergeFilters(primary, secondary) {
  const merged = normalizeFilters(primary);
  const fallback = normalizeFilters(secondary);

  Object.keys(merged).forEach((key) => {
    if (!merged[key] && fallback[key]) {
      merged[key] = fallback[key];
    }
  });

  if (merged.price && fallback.price) {
    merged.price = {
      min: merged.price.min || fallback.price.min,
      max: merged.price.max || fallback.price.max
    };
  }

  return merged;
}

async function extractFiltersWithLLM(message) {
  const heuristicFilters = parseQueryToFilters(message);
  if (!openaiClient) {
    return heuristicFilters;
  }

  try {
    const completion = await openaiClient.responses.create({
      model: 'gpt-4.1-mini',
      input: `You are an e-commerce query parser. Extract structured filters in JSON for product search. 
Message: "${message}"
Respond strictly in JSON with the keys category, color, brand, material, gender, price. 
Price should be an object with optional min/max numeric values in INR. Use null when unknown.`
    });

    const choice = completion?.output?.[0]?.content?.[0]?.text;
    if (!choice) {
      return heuristicFilters;
    }

    const parsed = JSON.parse(choice);
    return mergeFilters(parsed, heuristicFilters);
  } catch (error) {
    return heuristicFilters;
  }
}

function buildFollowUp(filters = {}) {
  const missing = [];
  if (!filters.color) missing.push('color');
  if (!filters.material) missing.push('fabric');
  if (!filters.price?.max) missing.push('budget');
  if (!filters.brand) missing.push('preferred brands');

  if (missing.length === 0) {
    return null;
  }

  return `Would you like to specify ${missing.join(', ')} to refine the results?`;
}

function formatProductMessage(query, filters, items) {
  const intro = `Here are some options I found for "${query}".`;
  const detail = items.length
    ? items.map((item) => `${item.title} by ${item.brand} at ₹${item.price}`).join('; ')
    : 'I could not find items that match all criteria, but here are some close alternatives.';
  return `${intro} ${detail}`;
}

module.exports = {
  extractFiltersWithLLM,
  buildFollowUp,
  formatProductMessage
};
