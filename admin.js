// admin.js — admin portal logic: first-run setup, login, dashboard,
// product CRUD with photo upload, publish/unpublish, orders, settings.
// Password is stored only as a SHA-256 hash (see data.js) —
// no default password exists anywhere in these files.
(function () {
  'use strict';

  var MAX_PHOTO_BYTES = 6 * 1024 * 1024; // 6 MB
  var OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  var editingId = null;
  var pendingPhoto = ''; // data URL of the uploaded photo in the form

  var $ = function (id) { return document.getElementById(id); };

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function showError(id, msg) {
    var el = $(id);
    if (!msg) { el.classList.remove('show'); el.textContent = ''; return; }
    el.textContent = msg;
    el.classList.add('show');
  }
  function show(viewId) {
    ['setup-view', 'login-view', 'admin-view'].forEach(function (id) {
      $(id).style.display = id === viewId ? (id === 'admin-view' ? 'flex' : 'flex') : 'none';
    });
    if (viewId === 'admin-view') renderAll();
  }
  function isSetup() { try { return !!JSON.parse(localStorage.getItem(GS.KEYS.admin)); } catch (e) { return false; } }
  function isLoggedIn() { return localStorage.getItem(GS.KEYS.session) === '1'; }

  // ---------- Auth ----------
  $('setup-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = $('su-email').value.trim();
    var p1 = $('su-pass').value, p2 = $('su-pass2').value;
    if (p1.length < 6) return showError('setup-error', 'Password kam az kam 6 characters ka ho.');
    if (p1 !== p2) return showError('setup-error', 'Dono passwords aik jaise nahi hain.');
    GS.hashPassword(p1).then(function (hash) {
      localStorage.setItem(GS.KEYS.admin, JSON.stringify({ email: email, hash: hash }));
      localStorage.setItem(GS.KEYS.session, '1');
      showError('setup-error');
      toast('Admin account ban gaya.');
      show('admin-view');
    });
  });

  $('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = $('li-email').value.trim();
    var pass = $('li-pass').value;
    var admin;
    try { admin = JSON.parse(localStorage.getItem(GS.KEYS.admin)); } catch (err) { admin = null; }
    if (!admin) return showError('login-error', 'Pehle admin account banayein.');
    GS.hashPassword(pass).then(function (hash) {
      if (admin.email.toLowerCase() === email.toLowerCase() && admin.hash === hash) {
        localStorage.setItem(GS.KEYS.session, '1');
        showError('login-error');
        show('admin-view');
      } else {
        showError('login-error', 'Email ya password ghalat hai.');
      }
    });
  });

  $('logout-btn').addEventListener('click', function () {
    localStorage.removeItem(GS.KEYS.session);
    show('login-view');
  });

  // ---------- Navigation ----------
  document.querySelectorAll('.sidebar nav button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.sidebar nav button').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      var view = btn.getAttribute('data-view');
      document.querySelectorAll('.admin-view').forEach(function (v) { v.classList.remove('active'); });
      $('view-' + view).classList.add('active');
      if (view === 'dashboard') renderDashboard();
      if (view === 'products') renderProductsTable();
      if (view === 'orders') renderOrders();
      if (view === 'settings') fillSettings();
    });
  });
  function goTo(view) {
    document.querySelector('.sidebar nav button[data-view="' + view + '"]').click();
  }
  $('quick-add').addEventListener('click', function () { openProductForm(null); });
  $('add-product-btn').addEventListener('click', function () { openProductForm(null); });
  $('quick-view-store').addEventListener('click', function () { window.location.href = 'index.html'; });

  // ---------- Dashboard ----------
  function renderDashboard() {
    var products = GS.getProducts();
    var orders = GS.getOrders();
    $('stat-live').textContent = products.filter(function (p) { return p.published; }).length;
    $('stat-products').textContent = products.length;
    $('stat-orders').textContent = orders.length;
    $('stat-revenue').textContent = GS.money(orders.reduce(function (s, o) { return s + (o.total || 0); }, 0));
    var recent = orders.slice(0, 5);
    $('recent-orders').innerHTML = recent.length ? recent.map(function (o) {
      return '<p style="padding:8px 0;border-bottom:1px solid var(--line);font-size:14px"><b>' + GS.esc(o.id) + '</b> — ' +
        GS.esc(o.customer.name) + ' · ' + GS.money(o.total) + ' · <span class="pill pending">' + GS.esc(o.status) + '</span></p>';
    }).join('') : '<p style="color:var(--muted)">Abhi tak koi order nahi aaya.</p>';
  }

  // ---------- Products table ----------
  function renderProductsTable() {
    var tbody = $('products-tbody');
    var products = GS.getProducts();
    tbody.innerHTML = products.length ? products.map(function (p) {
      return '<tr>' +
        '<td><img class="thumb" src="' + GS.esc(p.image) + '" alt="" onerror="GS.imgFallback(this,\'' + GS.esc(p.name) + '\')"></td>' +
        '<td><b>' + GS.esc(p.name) + '</b></td>' +
        '<td>' + GS.esc(p.category) + '</td>' +
        '<td>' + GS.money(p.price) + '</td>' +
        '<td>' + p.stock + '</td>' +
        '<td><span class="pill ' + (p.published ? 'live' : 'draft') + '">' + (p.published ? 'Live' : 'Hidden') + '</span></td>' +
        '<td><div class="row-actions">' +
          '<button type="button" class="btn small" data-pub="' + GS.esc(p.id) + '">' + (p.published ? 'Unpublish' : 'Publish') + '</button>' +
          '<button type="button" class="btn small" data-edit="' + GS.esc(p.id) + '">Edit</button>' +
          '<button type="button" class="btn small danger" data-del="' + GS.esc(p.id) + '">Delete</button>' +
        '</div></td></tr>';
    }).join('') : '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:24px">Koi product nahi hai. "Add New Product" se shuru karein.</td></tr>';
    tbody.querySelectorAll('[data-pub]').forEach(function (b) {
      b.addEventListener('click', function () { togglePublish(b.getAttribute('data-pub')); });
    });
    tbody.querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () { openProductForm(b.getAttribute('data-edit')); });
    });
    tbody.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () { deleteProduct(b.getAttribute('data-del')); });
    });
  }

  function togglePublish(id) {
    var products = GS.getProducts();
    products.forEach(function (p) { if (p.id === id) p.published = !p.published; });
    GS.setProducts(products);
    var p = products.filter(function (x) { return x.id === id; })[0];
    toast(p.published ? 'Product live ho gaya.' : 'Product chhupa diya gaya.');
    renderProductsTable(); renderDashboard();
  }
  function deleteProduct(id) {
    if (!window.confirm('Ye product delete kar dein?')) return;
    GS.setProducts(GS.getProducts().filter(function (p) { return p.id !== id; }));
    toast('Product delete ho gaya.');
    renderProductsTable(); renderDashboard();
  }

  // ---------- Product form + photo upload ----------
  function openProductForm(id) {
    editingId = id;
    var form = $('product-form');
    form.reset();
    pendingPhoto = '';
    updatePhotoPreview();
    var sel = $('pf-category');
    sel.innerHTML = GS.CATEGORIES.map(function (c) { return '<option>' + GS.esc(c) + '</option>'; }).join('');
    if (id) {
      var p = GS.getProducts().filter(function (x) { return x.id === id; })[0];
      if (!p) return;
      $('form-title').textContent = 'Edit Product';
      $('pf-id').value = p.id;
      $('pf-name').value = p.name;
      $('pf-category').value = p.category;
      $('pf-price').value = p.price;
      $('pf-old').value = p.oldPrice || '';
      $('pf-stock').value = p.stock;
      $('pf-desc').value = p.description || '';
      $('pf-published').checked = !!p.published;
      pendingPhoto = p.image || '';
      updatePhotoPreview();
    } else {
      $('form-title').textContent = 'Add Product';
      $('pf-id').value = '';
      $('pf-published').checked = true;
    }
    document.querySelectorAll('.admin-view').forEach(function (v) { v.classList.remove('active'); });
    $('view-product-form').classList.add('active');
    window.scrollTo(0, 0);
  }

  function updatePhotoPreview() {
    var img = $('pf-preview');
    var txt = $('pf-upload-text');
    var rm = $('pf-remove');
    if (pendingPhoto) {
      img.src = pendingPhoto;
      img.style.display = 'block';
      txt.textContent = 'Photo upload ho gayi. Change ya Remove kar sakte hain.';
      rm.style.display = 'inline-block';
    } else {
      img.style.display = 'none';
      img.removeAttribute('src');
      txt.textContent = 'JPG, PNG, WebP ya GIF — max 6 MB';
      rm.style.display = 'none';
    }
  }

  $('pf-choose').addEventListener('click', function () { $('pf-file').click(); });
  $('pf-remove').addEventListener('click', function () {
    pendingPhoto = '';
    $('pf-file').value = '';
    updatePhotoPreview();
  });
  $('pf-file').addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var err = $('pf-upload-error');
    if (OK_TYPES.indexOf(file.type) === -1) {
      err.textContent = 'Sirf JPG, PNG, WebP ya GIF photo upload karein.';
      err.classList.add('show');
      this.value = '';
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      err.textContent = 'Photo bohat bari hai — max 6 MB ki photo upload karein.';
      err.classList.add('show');
      this.value = '';
      return;
    }
    err.classList.remove('show');
    var reader = new FileReader();
    reader.onload = function () {
      pendingPhoto = reader.result; // stored as a data URL in localStorage
      updatePhotoPreview();
    };
    reader.readAsDataURL(file);
  });

  $('pf-save') && $('product-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('pf-name').value.trim();
    var price = Number($('pf-price').value);
    var stock = Number($('pf-stock').value);
    if (!name || !(price > 0) || isNaN(stock) || stock < 0) {
      return showError('pf-error', 'Naam, sahi price aur stock likhna zaroori hai.');
    }
    if (!pendingPhoto) {
      return showError('pf-error', 'Product ki photo upload karna zaroori hai.');
    }
    showError('pf-error');
    var products = GS.getProducts();
    var data = {
      name: name,
      category: $('pf-category').value,
      price: price,
      oldPrice: Number($('pf-old').value) || 0,
      stock: stock,
      description: $('pf-desc').value.trim(),
      image: pendingPhoto,
      published: $('pf-published').checked
    };
    if (editingId) {
      products.forEach(function (p) { if (p.id === editingId) { for (var k in data) p[k] = data[k]; } });
      toast('Product update ho gaya.');
    } else {
      data.id = 'p' + Date.now().toString(36);
      products.unshift(data);
      toast(data.published ? 'Product publish ho gaya — storefront par live hai.' : 'Product save ho gaya (hidden).');
    }
    if (!GS.setProducts(products)) {
      showError('pf-error', 'Save nahi ho saka — storage full ho sakti hai. Chhoti photo try karein.');
      return;
    }
    goTo('products');
  });
  $('pf-cancel').addEventListener('click', function () { goTo('products'); });

  // ---------- Orders ----------
  function renderOrders() {
    var orders = GS.getOrders();
    var tbody = $('orders-tbody');
    tbody.innerHTML = orders.length ? orders.map(function (o) {
      return '<tr><td><b>' + GS.esc(o.id) + '</b></td>' +
        '<td>' + GS.esc(o.customer.name) + '<br><span style="color:var(--muted);font-size:13px">' + GS.esc(o.customer.phone) + '</span></td>' +
        '<td>' + o.items.map(function (i) { return GS.esc(i.name) + ' × ' + i.qty; }).join('<br>') + '</td>' +
        '<td>' + GS.money(o.total) + '</td>' +
        '<td><select data-status="' + GS.esc(o.id) + '">' +
          ['Pending', 'Confirmed', 'Delivered', 'Cancelled'].map(function (s) {
            return '<option' + (o.status === s ? ' selected' : '') + '>' + s + '</option>';
          }).join('') + '</select></td>' +
        '<td style="font-size:13px;color:var(--muted)">' + new Date(o.date).toLocaleString('en-PK') + '</td></tr>';
    }).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:24px">Abhi tak koi order nahi aaya.</td></tr>';
    tbody.querySelectorAll('[data-status]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var orders = GS.getOrders();
        orders.forEach(function (o) { if (o.id === sel.getAttribute('data-status')) o.status = sel.value; });
        GS.setOrders(orders);
        toast('Order status update ho gaya.');
      });
    });
  }

  // ---------- Settings ----------
  function fillSettings() {
    var s = GS.getSettings();
    $('st-name').value = s.storeName;
    $('st-phone').value = s.phone || '';
    $('st-address').value = s.address || '';
    $('st-delivery').value = s.deliveryCharge;
    $('st-free').value = s.freeDeliveryOver;
  }
  $('settings-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var s = {
      storeName: $('st-name').value.trim() || 'General Store',
      phone: $('st-phone').value.trim(),
      address: $('st-address').value.trim(),
      deliveryCharge: Math.max(0, Number($('st-delivery').value) || 0),
      freeDeliveryOver: Math.max(0, Number($('st-free').value) || 0)
    };
    if (GS.setSettings(s)) toast('Settings save ho gayin.');
    else showError('st-error', 'Save nahi ho saka.');
  });

  $('password-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var oldPw = $('pw-old').value;
    var newPw = $('pw-new').value;
    if (newPw.length < 6) return showError('pw-error', 'Naya password kam az kam 6 characters ka ho.');
    var admin;
    try { admin = JSON.parse(localStorage.getItem(GS.KEYS.admin)); } catch (err) { admin = null; }
    if (!admin) return showError('pw-error', 'Admin account nahi mila.');
    GS.hashPassword(oldPw).then(function (oldHash) {
      if (oldHash !== admin.hash) return showError('pw-error', 'Current password ghalat hai.');
      return GS.hashPassword(newPw).then(function (newHash) {
        admin.hash = newHash;
        localStorage.setItem(GS.KEYS.admin, JSON.stringify(admin));
        showError('pw-error');
        $('password-form').reset();
        toast('Password change ho gaya.');
      });
    });
  });

  $('reset-btn').addEventListener('click', function () {
    if (!window.confirm('Saara data reset kar dein? Sample products wapas aa jayenge aur admin account delete ho jayega.')) return;
    Object.keys(GS.KEYS).forEach(function (k) { localStorage.removeItem(GS.KEYS[k]); });
    window.location.reload();
  });

  // ---------- Init ----------
  function renderAll() { renderDashboard(); renderProductsTable(); renderOrders(); fillSettings(); }
  if (!isSetup()) show('setup-view');
  else if (!isLoggedIn()) show('login-view');
  else show('admin-view');
})();
