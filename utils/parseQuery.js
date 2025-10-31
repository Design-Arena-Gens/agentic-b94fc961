const KNOWN_COLORS = [
  "red",
  "blue",
  "green",
  "yellow",
  "black",
  "white",
  "gray",
  "grey",
  "beige",
  "brown",
  "pink",
  "purple",
  "amber",
  "olive",
  "crimson"
];

const KNOWN_CATEGORIES = [
  "kurta",
  "sneakers",
  "shoes",
  "dress",
  "jacket",
  "shirt",
  "saree",
  "joggers",
  "pants",
  "tshirt",
  "top",
  "lehenga",
  "kurti",
  "hoodie"
];

const KNOWN_MATERIALS = [
  "cotton",
  "linen",
  "silk",
  "polyester",
  "denim",
  "canvas",
  "wool",
  "leather",
  "synthetic"
];

function extractNumber(value) {
  const match = value.match(/(\d{3,6})/);
  if (!match) {
    return null;
  }

  const numeric = parseInt(match[1], 10);
  return Number.isFinite(numeric) ? numeric : null;
}

function parsePriceRange(text) {
  const underMatch = text.match(/under\s*(₹|rs\.?|inr)?\s*(\d{3,6})/i);
  if (underMatch) {
    const limit = extractNumber(underMatch[0]);
    return limit ? { max: limit } : {};
  }

  const betweenMatch = text.match(/between\s*(₹|rs\.?|inr)?\s*(\d{3,6})\s*(and|-|to)\s*(₹|rs\.?|inr)?\s*(\d{3,6})/i);
  if (betweenMatch) {
    const min = extractNumber(betweenMatch[2]);
    const max = extractNumber(betweenMatch[5]);
    if (min && max) {
      return { min, max };
    }
  }

  const greaterMatch = text.match(/over\s*(₹|rs\.?|inr)?\s*(\d{3,6})/i);
  if (greaterMatch) {
    const min = extractNumber(greaterMatch[0]);
    return min ? { min } : {};
  }

  const absolute = extractNumber(text);
  if (absolute) {
    return { max: absolute };
  }

  return {};
}

function parseQueryToFilters(message) {
  const normalized = message.toLowerCase();
  const filters = {
    category: null,
    color: null,
    brand: null,
    material: null,
    price: {},
    gender: null
  };

  const color = KNOWN_COLORS.find((c) => normalized.includes(c));
  if (color) {
    filters.color = color;
  }

  const category = KNOWN_CATEGORIES.find((c) => normalized.includes(c));
  if (category) {
    filters.category = category;
  }

  const material = KNOWN_MATERIALS.find((m) => normalized.includes(m));
  if (material) {
    filters.material = material;
  }

  const brandMatch = normalized.match(/by\s+([a-z0-9 ]+)/);
  if (brandMatch) {
    filters.brand = brandMatch[1].trim();
  }

  if (normalized.includes("for men") || normalized.includes("men's")) {
    filters.gender = "men";
  } else if (normalized.includes("for women") || normalized.includes("women's")) {
    filters.gender = "women";
  } else if (normalized.includes("unisex")) {
    filters.gender = "unisex";
  }

  filters.price = parsePriceRange(normalized);

  return filters;
}

module.exports = {
  parseQueryToFilters
};
