// data.js — shared data + storage helpers for General Store.
// Used by both index.html (storefront) and admin.html (admin portal).
// All data lives in the browser's localStorage — no server, no build step.

(function (global) {
  'use strict';

  // ---------- Categories ----------
  var CATEGORIES = [
    'Groceries',
    'Electronics',
    'Home & Kitchen',
    'Clothing',
    'Beauty',
    'Toys',
    'Stationery',
    'General'
  ];

  // ---------- Storage keys ----------
  var KEYS = {
    products: 'gs_products_v1',
    orders: 'gs_orders_v1',
    settings: 'gs_settings_v1',
    admin: 'gs_admin_v1',     // stores email + password HASH only, never a plain password
    session: 'gs_session_v1',
    cart: 'gs_cart_v1',
    orderSeq: 'gs_order_seq_v1'
  };

  // ---------- Default settings ----------
  var DEFAULT_SETTINGS = {
    storeName: 'General Store',
    phone: '',
    address: '',
    deliveryCharge: 250,
    freeDeliveryOver: 3000,
    currency: 'Rs'
  };

  // ---------- Sample products (shown only until the admin adds real ones) ----------
  // Images are stable Unsplash URLs. Every <img> also has an onerror fallback
  // (see imgFallback in store.js / admin.js) so a dead link never shows a broken icon.
  function seedProducts() {
    var u = function (id) {
      return 'https://images.unsplash.com/' + id + '?auto=format&fit=crop&w=800&q=80';
    };
    return [
      { id: 'p01', name: 'Basmati Rice 5kg', category: 'Groceries', price: 1450, oldPrice: 1650, stock: 40, published: true, image: u('photo-1586201375761-83865001e31c'), description: 'Premium long-grain basmati rice, 5kg pack. Perfect for daily cooking and biryani.' },
      { id: 'p02', name: 'Cooking Oil 5 Litre', category: 'Groceries', price: 2850, oldPrice: 3200, stock: 25, published: true, image: u('photo-1474979266404-7eaacbcd87c5'), description: 'Pure cooking oil, 5 litre bottle. Light, healthy and ideal for everyday use.' },
      { id: 'p03', name: '32" LED TV', category: 'Electronics', price: 32999, oldPrice: 39999, stock: 8, published: true, image: u('photo-1593359677879-a4bb92f829d1'), description: '32 inch HD LED TV with clear picture, HDMI and USB ports. 1 year warranty.' },
      { id: 'p04', name: 'Wireless Earbuds', category: 'Electronics', price: 2499, oldPrice: 3499, stock: 30, published: true, image: u('photo-1590658268037-6bf12165a8df'), description: 'Bluetooth wireless earbuds with charging case, deep bass and up to 20 hours playtime.' },
      { id: 'p05', name: 'Smart Watch', category: 'Electronics', price: 4999, oldPrice: 6999, stock: 15, published: true, image: u('photo-1546868871-7041f2a55e12'), description: 'Smart watch with heart-rate monitor, step counter and message notifications.' },
      { id: 'p06', name: "Men's Cotton T-Shirt", category: 'Clothing', price: 899, oldPrice: 1299, stock: 50, published: true, image: u('photo-1521572163474-6864f9cf17ab'), description: 'Soft cotton t-shirt, comfortable fit. Available in standard sizes.' },
      { id: 'p07', name: 'Running Shoes', category: 'Clothing', price: 3499, oldPrice: 4999, stock: 20, published: true, image: u('photo-1560343090-f0409e92791a'), description: 'Lightweight running shoes with soft sole and breathable upper.' },
      { id: 'p08', name: 'Travel Backpack', category: 'General', price: 2199, oldPrice: 2999, stock: 18, published: true, image: u('photo-1553062407-98eeb64c6a62'), description: 'Durable travel backpack with laptop pocket and water-resistant fabric.' },
      { id: 'p09', name: 'Perfume 100ml', category: 'Beauty', price: 1899, oldPrice: 2499, stock: 22, published: true, image: u('photo-1541643600914-78b084683601'), description: 'Long-lasting fragrance, 100ml bottle. Fresh and elegant scent for daily use.' },
      { id: 'p10', name: 'Makeup Kit', category: 'Beauty', price: 2999, oldPrice: 3999, stock: 12, published: true, image: u('photo-1596462502278-27bfdc403348'), description: 'Complete makeup kit with eyeshadow, blush, lipstick and brushes.' },
      { id: 'p11', name: 'Modern Chair', category: 'Home & Kitchen', price: 6499, oldPrice: 7999, stock: 10, published: true, image: u('photo-1586023492125-27b2c045efd7'), description: 'Modern comfortable chair with wooden legs. Fits living room and bedroom.' },
      { id: 'p12', name: 'Kitchen Cookware Set', category: 'Home & Kitchen', price: 8999, oldPrice: 11999, stock: 6, published: true, image: u('photo-1556911220-bff31c812dba'), description: 'Non-stick cookware set with 5 pieces. Easy to clean, even heat.' },
      { id: 'p13', name: 'Building Blocks Set', category: 'Toys', price: 1499, oldPrice: 1999, stock: 35, published: true, image: u('photo-1566576912321-d58ddd7a6088'), description: 'Colourful building blocks set for kids. Safe, fun and creative play.' },
      { id: 'p14', name: 'Notebook & Pen Set', category: 'Stationery', price: 499, oldPrice: 699, stock: 60, published: true, image: u('photo-1456735190827-d1262f71b8a3'), description: 'Hardcover notebook with 3 pens. Smooth paper, ideal for school and office.' }
    ];
  }

  // ---------- Storage helpers ----------
  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false; // e.g. storage full (large photos) — caller shows a message
    }
  }

  function getProducts() {
    var list = load(KEYS.products, null);
    if (!list) {
      list = seedProducts();
      save(KEYS.products, list);
    }
    return list;
  }
  function setProducts(list) { return save(KEYS.products, list); }

  function getOrders() { return load(KEYS.orders, []); }
  function setOrders(list) { return save(KEYS.orders, list); }

  function getSettings() {
    var s = load(KEYS.settings, null) || {};
    var out = {};
    for (var k in DEFAULT_SETTINGS) out[k] = (s[k] === undefined) ? DEFAULT_SETTINGS[k] : s[k];
    return out;
  }
  function setSettings(s) { return save(KEYS.settings, s); }

  function getCart() { return load(KEYS.cart, []); }
  function setCart(c) { return save(KEYS.cart, c); }

  // Next order number: GS-1001, GS-1002, ...
  function nextOrderId() {
    var seq = load(KEYS.orderSeq, 1000) + 1;
    save(KEYS.orderSeq, seq);
    return 'GS-' + seq;
  }

  // ---------- Formatting ----------
  function money(n) {
    n = Number(n) || 0;
    return 'Rs ' + n.toLocaleString('en-PK');
  }
  function discountPct(p) {
    if (!p.oldPrice || p.oldPrice <= p.price) return 0;
    return Math.round((1 - p.price / p.oldPrice) * 100);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Image fallback: if a remote image fails, show a plain coloured tile
  // with the product initial instead of a broken-image icon.
  function imgFallback(img, label) {
    var initial = (label || 'G').trim().charAt(0).toUpperCase() || 'G';
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600'>" +
      "<rect width='800' height='600' fill='#e8eef2'/>" +
      "<text x='400' y='330' font-family='Arial,sans-serif' font-size='180' fill='#94a3b8' text-anchor='middle'>" + initial + "</text></svg>";
    img.onerror = null;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  // ---------- Password hashing (admin only) ----------
  // SHA-256 via WebCrypto when available; simple fallback hash otherwise.
  // Only the hash is ever stored — no plain password is written to any file.
  function hashPassword(password) {
    if (global.crypto && crypto.subtle && crypto.subtle.digest) {
      var buf = new TextEncoder().encode('gs-salt::' + password);
      return crypto.subtle.digest('SHA-256', buf).then(function (hash) {
        return Array.prototype.map.call(new Uint8Array(hash), function (b) {
          return ('0' + b.toString(16)).slice(-2);
        }).join('');
      });
    }
    var h = 5381;
    var s = 'gs-salt::' + password;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return Promise.resolve('fb-' + h.toString(16));
  }

  // Expose a single namespace both pages use.
  global.GS = {
    CATEGORIES: CATEGORIES,
    KEYS: KEYS,
    getProducts: getProducts,
    setProducts: setProducts,
    getOrders: getOrders,
    setOrders: setOrders,
    getSettings: getSettings,
    setSettings: setSettings,
    getCart: getCart,
    setCart: setCart,
    nextOrderId: nextOrderId,
    money: money,
    discountPct: discountPct,
    esc: esc,
    imgFallback: imgFallback,
    hashPassword: hashPassword
  };
})(window);
