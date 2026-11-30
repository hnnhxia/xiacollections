/* ==========================================================
   data.js — product catalogue + stem price list
   Loaded on every page BEFORE main.js
   Product text, names and prices come from the original site.
   ========================================================== */

const FB_PAGE_URL = 'https://www.facebook.com/profile.php?id=61588443693937';

const PRODUCTS = [
  { id: 'twilight-bloom', img: 'f1.jpg', cat: 'Home Decor', tag: 'Handmade ✦ Copper Wire', name: 'Twilight Bloom', price: 179,
    desc: 'Perfectly captures that transition from day to night with the purple hues and the light.' },
  { id: 'mini-tulips', img: 'f11.jpg', cat: 'Lights & Frames', tag: 'Bestseller ✦ Frame & Lights', name: 'Mini Tulips', price: 350,
    desc: 'Hand-crafted tulips encased with soft LED light. A compact, glowing sculpture by Fuzz and Bloom.' },
  { id: 'four-lilies', img: 'fs2.jpg', cat: 'Home Decor', tag: 'House Decor', name: 'Four Lilies', price: 120,
    desc: 'Hand-sculpted pink lilies with a warm internal glow. A soft, velvet-touch arrangement. (Note: 7 Lilies = ₱150)' },
  { id: 'amber-roseate', img: 'f4.jpg', cat: 'Bouquets', tag: 'Bestseller ✦ Mixed Wire', name: 'Amber Roseate', price: 429,
    desc: 'Hand-sculpted pink lilies with an internal glow. A velvet-touch piece capturing a permanent sunset.' },
  { id: 'deep-horizon-bouquet', img: 'fs999.jpg', cat: 'Bouquets', tag: 'Best Seller ✦ Copper & Blue', name: 'Deep Horizon Bouquet', price: 999,
    desc: 'Hand-sculpted midnight and electric blue fibers. A structured, velvet-touch accent for modern spaces.' },
  { id: 'aurora-bouquet', img: 'f6.jpg', cat: 'Bouquets', tag: 'Bestseller ✦ Mixed Wire', name: 'Aurora Bouquet', price: 499,
    desc: 'Named after the Northern Lights, which share these vibrant pinks, blues, and yellows.' },
  { id: 'flower-on-a-pot', img: 'lily.jpg', cat: 'Potted', tag: 'Handmade ✦ Wire on Pot', name: 'Flower on a Pot', price: 149, priceFrom: true,
    desc: 'Adorable wire flowers planted in a cute pot — perfect for home decor! A handmade gift by Xia.',
    variants: [{ label: 'Lily', img: 'lily.jpg' }, { label: 'Habiscus', img: 'habiscus.jpg' }] }
];

const CATEGORIES = ['All', 'Bouquets', 'Home Decor', 'Lights & Frames', 'Potted'];

/* Single-stem price list (from the original "Wire Flower Prices" card) */
const STEMS = [
  { name: 'Rose', icon: '🌹', price: 50 },
  { name: 'Tulips', icon: '🌷', price: 45 },
  { name: 'Habiscus', icon: '🌺', price: 50 },
  { name: 'Small Lily', icon: '🌸', price: 30 },
  { name: 'Big Lily', icon: '🌸', price: 50 },
  { name: 'Small Sunflower', icon: '🌻', price: 50 },
  { name: 'Big Sunflower', icon: '🌻', price: 65 },
  { name: 'Small Lavender', icon: '💜', price: 25 },
  { name: 'Big Lavender', icon: '💜', price: 40 },
  { name: 'Gerbera', icon: '🌼', price: 45 }
];
const WRAP_FEE = 5; // "+₱5 if with a simple wrap"

/* Facts shown on every product details page (from the site's existing copy) */
const PRODUCT_FACTS = [
  ['Made by', 'Xia — Cebu City, Philippines'],
  ['Materials', 'Premium copper, silver or gold-filled wire'],
  ['Crafting time', 'Most pieces take 3–7 days to handcraft'],
  ['Delivery', 'Within Cebu City and nearby areas · local pickup available']
];

const peso = n => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
