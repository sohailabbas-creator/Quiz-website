// store.js — storefront logic: product listing, search, filter, sort,
// product detail, cart drawer, COD checkout. Reads/writes localStorage
// through the shared GS helpers in data.js. No server needed.
(function () {
  'use strict';

  var state = { category: 'All', query: '', sort: 'featured' };
  var $ = function (id) { return document.getElementById(id); };

  // Category icons (inline SVG, Lucide-style — no emojis).
  var CAT_ICONS = {
    'Groceries': '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    'Electronics': '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    'Home & Kitchen': '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    'Clothing': '<path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
    'Beauty': '<path d="M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 7.7l5.4-.8z"/>',
    'Toys': '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><circle cx="15.5" cy="15.5" r="1.5"/><path d="M15.5 8.5L8.5 15.5"/>',
    'Stationery': '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    'General': '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'
  };

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  // ---------- Settings on the page ----------
  function applySettings() {
    var s = GS.getSettings();
    document.title = s.storeName + ' — Rozmarrah ki shopping, ab ghar baithe';
    var logo = $('logo-name');
    if (logo) logo.innerHTML = GS.esc(s.storeName) + ' <span>Store</span>';
    var fn = $('footer-name'); if (fn) fn.textContent = s.storeName;
    var fn2 = $('footer-name-2'); if (fn2) fn2.textContent = s.storeName;
    var sf = $('strip-free'); if (sf) sf.textContent = GS.money(s.freeDeliveryOver);
    var fp = $('footer-phone'); if (fp) fp.textContent = 'Phone: ' + (s.phone || '—');
    var fa = $('footer-address'); if (fa) fa.textContent = 'Address: ' + (s.address || '—');
    var y = $('year'); if (y) y.textContent = new Date().getFullYear();
  }

  // ---------- Categories ----------
  function renderCats() {
    var nav = $('cat-nav');
    var tiles = $('cat-grid');
    var foot = $('footer-cats');
    var all = ['All'].concat(GS.CATEGORIES);
    nav.innerHTML = all.map(function (c) {
      return '<button type="button" data-cat="' + GS.esc(c) + '"' +
        (state.category === c ? ' class="active"' : '') + '>' + GS.esc(c === 'All' ? 'All Products' : c) + '</button>';
    }).join('');
    tiles.innerHTML = GS.CATEGORIES.map(function (c) {
      return '<a class="cat-tile" href="#products" data-cat="' + GS.esc(c) + '">' +
        '<svg class="icon" viewBox="0 0 24 24">' + (CAT_ICONS[c] || CAT_ICONS.General) + '</svg>' +
        GS.esc(c) + '</a>';
    }).join('');
    foot.innerHTML = GS.CATEGORIES.map(function (c) {
      return '<li><a href="#products" data-cat="' + GS.esc(c) + '">' + GS.esc(c) + '</a></li>';
    }).join('');
    document.querySelectorAll('[data-cat]').forEach(function (el) {
      el.addEventListener('click', function () {
        setCategory(el.getAttribute('data-cat'));
      });
    });
  }

  function setCategory(c) {
    state.category = c;
    renderCats();
    renderProducts();
    var sec = document.getElementById('products');
    if (sec && c !== 'All') sec.scrollIntoView({ behavior: 'smooth' });
  }

  // ---------- Products ----------
  function visibleProducts() {
    var list = GS.getProducts().filter(function (p) { return p.published; });
    if (state.category !== 'All') list = list.filter(function (p) { return p.category === state.category; });
    if (state.query) {
      var q = state.query.toLowerCase();
      list = list.filter(function (p) {
        return (p.name + ' ' + p.category + ' ' + (p.description || '')).toLowerCase().indexOf(q) !== -1;
      });
    }
    if (state.sort === 'price-low') list.sort(function (a, b) { return a.price - b.price; });
    else if (state.sort === 'price-high') list.sort(function (a, b) { return b.price - a.price; });
    else if (state.sort === 'discount') list.sort(function (a, b) { return GS.discountPct(b) - GS.discountPct(a); });
    return list;
  }

  function cardHTML(p) {
    var off = GS.discountPct(p);
    var out = p.stock <= 0;
    return '<article class="product-card">' +
      '<div class="thumb" data-detail="' + GS.esc(p.id) + '">' +
        '<img src="' + GS.esc(p.image) + '" alt="' + GS.esc(p.name) + '" loading="lazy" onerror="GS.imgFallback(this,\'' + GS.esc(p.name) + '\')">' +
        (off ? '<span class="badge-off">-' + off + '%</span>' : '') +
        (out ? '<span class="badge-out">Out of stock</span>' : '') +
      '</div>' +
      '<div class="product-body">' +
        '<span class="product-cat">' + GS.esc(p.category) + '</span>' +
        '<h3 data-detail="' + GS.esc(p.id) + '">' + GS.esc(p.name) + '</h3>' +
        '<div class="price-row"><span class="price">' + GS.money(p.price) + '</span>' +
        (p.oldPrice > p.price ? '<span class="old-price">' + GS.money(p.oldPrice) + '</span>' : '') + '</div>' +
        (p.stock > 0 && p.stock <= 5 ? '<span class="stock-note">Only ' + p.stock + ' left</span>' : '') +
        '<button type="button" class="add-btn" data-add="' + GS.esc(p.id) + '"' + (out ? ' disabled' : '') + '>' +
          (out ? 'Out of Stock' : 'Add to Cart') + '</button>' +
      '</div></article>';
  }

  function renderProducts() {
    var list = visibleProducts();
    var grid = $('product-grid');
    $('products-title').textContent = state.category === 'All'
      ? 'Featured Products'
      : state.category;
    $('products-count').textContent = list.length + ' product' + (list.length === 1 ? '' : 's') + ' found';
    grid.innerHTML = list.length
      ? list.map(cardHTML).join('')
      : '<div class="empty-state"><b>No products found.</b><br>Try a different search or category.</div>';
    grid.querySelectorAll('[data-add]').forEach(function (btn) {
      btn.addEventListener('click', function () { addToCart(btn.getAttribute('data-add'), 1); });
    });
    grid.querySelectorAll('[data-detail]').forEach(function (el) {
      el.addEventListener('click', function () { openDetail(el.getAttribute('data-detail')); });
    });
  }

  // ---------- Product detail ----------
  function openDetail(id) {
    var p = GS.getProducts().filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    var off = GS.discountPct(p);
    $('detail-content').innerHTML =
      '<div><img src="' + GS.esc(p.image) + '" alt="' + GS.esc(p.name) + '" onerror="GS.imgFallback(this,\'' + GS.esc(p.name) + '\')"></div>' +
      '<div><span class="product-cat">' + GS.esc(p.category) + '</span>' +
      '<h2>' + GS.esc(p.name) + '</h2>' +
      '<div class="price-row"><span class="price" style="font-size:22px">' + GS.money(p.price) + '</span>' +
      (p.oldPrice > p.price ? '<span class="old-price">' + GS.money(p.oldPrice) + '</span>' : '') +
      (off ? '<span class="badge-off" style="position:static">-' + off + '%</span>' : '') + '</div>' +
      '<p class="desc">' + GS.esc(p.description || '') + '</p>' +
      '<p style="font-size:14px;margin-bottom:12px">Stock: <b>' + (p.stock > 0 ? p.stock + ' available' : 'Out of stock') + '</b></p>' +
      '<button type="button" class="add-btn" style="margin-top:0" data-add="' + GS.esc(p.id) + '"' + (p.stock <= 0 ? ' disabled' : '') + '>Add to Cart</button>' +
      '<p style="font-size:13px;color:var(--muted);margin-top:10px">Cash on Delivery available · Free delivery over ' + GS.money(GS.getSettings().freeDeliveryOver) + '</p></div>';
    $('detail-content').querySelector('[data-add]').addEventListener('click', function () {
      addToCart(p.id, 1);
      closeModal('detail-modal');
    });
    openModal('detail-modal');
  }

  // ---------- Cart ----------
  function cartWithProducts() {
    var products = GS.getProducts();
    return GS.getCart().map(function (item) {
      var p = products.filter(function (x) { return x.id === item.id; })[0];
      return p ? { product: p, qty: item.qty } : null;
    }).filter(Boolean);
  }
  function cartTotals() {
    var s = GS.getSettings();
    var sub = cartWithProducts().reduce(function (sum, it) { return sum + it.product.price * it.qty; }, 0);
    var del = sub === 0 ? 0 : (sub >= s.freeDeliveryOver ? 0 : s.deliveryCharge);
    return { sub: sub, del: del, grand: sub + del };
  }

  function addToCart(id, qty) {
    var p = GS.getProducts().filter(function (x) { return x.id === id; })[0];
    if (!p || p.stock <= 0) return;
    var cart = GS.getCart();
    var line = cart.filter(function (x) { return x.id === id; })[0];
    var inCart = line ? line.qty : 0;
    if (inCart + qty > p.stock) { toast('Sirf ' + p.stock + ' available hain.'); return; }
    if (line) line.qty += qty; else cart.push({ id: id, qty: qty });
    GS.setCart(cart);
    renderCart();
    toast(p.name + ' cart mein add ho gaya.');
  }
  function setQty(id, qty) {
    var cart = GS.getCart();
    var p = GS.getProducts().filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    if (qty <= 0) cart = cart.filter(function (x) { return x.id !== id; });
    else {
      if (qty > p.stock) { toast('Sirf ' + p.stock + ' available hain.'); qty = p.stock; }
      cart.forEach(function (x) { if (x.id === id) x.qty = qty; });
    }
    GS.setCart(cart);
    renderCart();
  }

  function renderCart() {
    var items = cartWithProducts();
    var count = items.reduce(function (n, it) { return n + it.qty; }, 0);
    var t = cartTotals();
    $('cart-count').textContent = count;
    $('cart-total-label').textContent = GS.money(t.sub);
    $('cart-subtotal').textContent = GS.money(t.sub);
    $('cart-delivery').textContent = t.del === 0 ? (t.sub === 0 ? GS.money(0) : 'FREE') : GS.money(t.del);
    $('cart-grand').textContent = GS.money(t.grand);
    var s = GS.getSettings();
    $('free-note').textContent = t.sub === 0 ? '' :
      (t.del === 0 ? 'You got FREE delivery!' : 'Add ' + GS.money(s.freeDeliveryOver - t.sub) + ' more for FREE delivery.');
    $('checkout-open').disabled = items.length === 0;
    $('cart-items').innerHTML = items.length ? items.map(function (it) {
      return '<div class="cart-item">' +
        '<img src="' + GS.esc(it.product.image) + '" alt="' + GS.esc(it.product.name) + '" onerror="GS.imgFallback(this,\'' + GS.esc(it.product.name) + '\')">' +
        '<div class="ci-info"><b>' + GS.esc(it.product.name) + '</b><span>' + GS.money(it.product.price) + ' each</span>' +
        '<div class="qty-row"><button type="button" data-dec="' + GS.esc(it.product.id) + '">−</button><span>' + it.qty + '</span>' +
        '<button type="button" data-inc="' + GS.esc(it.product.id) + '">+</button>' +
        '<button type="button" class="remove-link" data-del="' + GS.esc(it.product.id) + '">Remove</button></div></div>' +
        '<b>' + GS.money(it.product.price * it.qty) + '</b></div>';
    }).join('') : '<p style="color:var(--muted);text-align:center;padding:30px 0">Your cart is empty.<br>Add some products to get started.</p>';
    $('cart-items').querySelectorAll('[data-inc]').forEach(function (b) {
      b.addEventListener('click', function () {
        var line = GS.getCart().filter(function (x) { return x.id === b.getAttribute('data-inc'); })[0];
        setQty(b.getAttribute('data-inc'), (line ? line.qty : 0) + 1);
      });
    });
    $('cart-items').querySelectorAll('[data-dec]').forEach(function (b) {
      b.addEventListener('click', function () {
        var line = GS.getCart().filter(function (x) { return x.id === b.getAttribute('data-dec'); })[0];
        setQty(b.getAttribute('data-dec'), (line ? line.qty : 0) - 1);
      });
    });
    $('cart-items').querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () { setQty(b.getAttribute('data-del'), 0); });
    });
  }

  // ---------- Drawer / modals ----------
  function openCart() { $('cart-drawer').classList.add('open'); $('overlay').classList.add('show'); }
  function closeCart() { $('cart-drawer').classList.remove('open'); $('overlay').classList.remove('show'); }
  function openModal(id) { $(id).classList.add('show'); }
  function closeModal(id) { $(id).classList.remove('show'); }

  // ---------- Checkout (COD) ----------
  function placeOrder(e) {
    e.preventDefault();
    var items = cartWithProducts();
    if (!items.length) return;
    var name = $('co-name').value.trim();
    var phone = $('co-phone').value.trim();
    var address = $('co-address').value.trim();
    var err = $('checkout-error');
    if (!name || !phone || !address) {
      err.textContent = 'Please fill all fields.';
      err.classList.add('show');
      return;
    }
    var t = cartTotals();
    var order = {
      id: GS.nextOrderId(),
      date: new Date().toISOString(),
      customer: { name: name, phone: phone, address: address },
      items: items.map(function (it) { return { id: it.product.id, name: it.product.name, price: it.product.price, qty: it.qty }; }),
      subtotal: t.sub, delivery: t.del, total: t.grand,
      payment: 'Cash on Delivery',
      status: 'Pending'
    };
    // Save order + reduce stock
    var orders = GS.getOrders(); orders.unshift(order); GS.setOrders(orders);
    var products = GS.getProducts();
    items.forEach(function (it) {
      products.forEach(function (p) { if (p.id === it.product.id) p.stock = Math.max(0, p.stock - it.qty); });
    });
    GS.setProducts(products);
    GS.setCart([]);
    renderCart(); renderProducts();
    $('checkout-form-wrap').style.display = 'none';
    $('checkout-success').style.display = 'block';
    $('order-id').textContent = order.id;
    closeCart();
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', function () {
    applySettings();
    renderCats();
    renderProducts();
    renderCart();

    $('search-input').addEventListener('input', function () { state.query = this.value.trim(); renderProducts(); });
    $('search-btn').addEventListener('click', function () {
      state.query = $('search-input').value.trim();
      renderProducts();
      document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
    });
    $('sort-select').addEventListener('change', function () { state.sort = this.value; renderProducts(); });

    $('cart-open').addEventListener('click', openCart);
    $('cart-close').addEventListener('click', closeCart);
    $('overlay').addEventListener('click', closeCart);
    $('checkout-open').addEventListener('click', function () {
      var t = cartTotals();
      $('checkout-total').textContent = GS.money(t.grand);
      $('checkout-form-wrap').style.display = 'block';
      $('checkout-success').style.display = 'none';
      closeCart();
      openModal('checkout-modal');
    });
    $('checkout-form').addEventListener('submit', placeOrder);
    document.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', function () { closeModal(el.getAttribute('data-close')); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeCart(); closeModal('detail-modal'); closeModal('checkout-modal'); }
    });
  });
})();
