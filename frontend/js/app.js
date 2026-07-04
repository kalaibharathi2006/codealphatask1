const API_BASE = 'http://localhost:3000/api';

// ── State ──────────────────────────────────────────────────────────
let allProducts      = [];   // full product list from server
let filteredProducts = [];   // after category / sort filter
let cart             = [];   // [{productId, name, price, image_url, quantity}]
let currentCategory  = 'all';
let currentSort      = 'default';

const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };


// ── Toast ──────────────────────────────────────────────────────────
function showToast(msg, type = 'info', duration = 3000) {
  const toast = $('toast');
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => { toast.classList.remove('show'); }, duration);
}

// ── Page Navigation ────────────────────────────────────────────────
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  $(`page-${name}`).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (name === 'orders') loadOrders();
}

// ── Navbar scroll effect ───────────────────────────────────────────
window.addEventListener('scroll', () => {
  $('navbar').classList.toggle('scrolled', window.scrollY > 40);
});

// ── Fetch Products ─────────────────────────────────────────────────
async function fetchProducts() {
  try {
    const res = await fetch(`${API_BASE}/products`);
    allProducts = await res.json();
    filteredProducts = [...allProducts];
    renderProducts(filteredProducts);
  } catch (err) {
    console.error('Failed to load products:', err);
    $('product-list').innerHTML = `<p style="color:var(--text-muted);grid-column:1/-1;">⚠️ Could not load products. Is the server running?</p>`;
  }
}

// ── Render Products ────────────────────────────────────────────────
function renderProducts(products) {
  const grid = $('product-list');
  grid.innerHTML = '';

  if (!products.length) {
    grid.innerHTML = `<p style="color:var(--text-muted);grid-column:1/-1;text-align:center;padding:3rem;">No products found.</p>`;
    return;
  }

  products.forEach((p, i) => {
    const card = el('div', 'product-card');
    card.style.animationDelay = `${i * 0.05}s`;
    card.style.animation      = 'fadeUp 0.5s ease-out both';

    const stars  = generateStars(p.rating || 4.5);
    const badge  = p.badge ? `<span class="product-card-badge ${p.badge_type || ''}">${p.badge}</span>` : '';
    const inCart = cart.find(c => c.productId === p.id);

    card.innerHTML = `
      ${badge}
      <div class="product-img-wrap">
        <img src="${p.image_url}" alt="${p.name}" class="product-img" loading="lazy" onerror="this.src='https://via.placeholder.com/400x300/111827/6366f1?text=Product'" />
        <div class="product-img-overlay">
          <button class="btn btn-primary btn-sm" onclick="openQuickView(${p.id})">Quick View</button>
          <button class="btn btn-ghost btn-sm" onclick="openProductPage(${p.id})">Details</button>
        </div>
      </div>
      <div class="product-body" onclick="openProductPage(${p.id})">
        <div class="product-category">${p.category || 'Electronics'}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-desc">${p.description}</div>
        <div class="product-stars">${stars} <span>(${p.review_count || Math.floor(Math.random()*400+50)} reviews)</span></div>
      </div>
      <div class="product-footer">
        <div class="product-price">
          $${p.price.toFixed(2)}
          ${p.original_price ? `<span class="original">$${p.original_price.toFixed(2)}</span>` : ''}
        </div>
        <button
          class="add-btn ${inCart ? 'added' : ''}"
          id="add-btn-${p.id}"
          onclick="addToCart(${p.id}, event)"
        >
          ${inCart ? '✓ Added' : '+ Add'}
        </button>
      </div>
    `;
    grid.appendChild(card);
  });
}

function generateStars(rating) {
  const full  = Math.floor(rating);
  const half  = rating % 1 >= 0.5;
  let s = '';
  for (let i = 0; i < 5; i++) {
    if (i < full) s += '★';
    else if (i === full && half) s += '☆';
    else s += '☆';
  }
  return s;
}

// ── Category Filter ────────────────────────────────────────────────
function filterProducts(cat, btnEl) {
  currentCategory = cat;
  document.querySelectorAll('.category-chip').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');

  filteredProducts = cat === 'all'
    ? [...allProducts]
    : allProducts.filter(p => (p.category || '').toLowerCase() === cat);

  applySort();
  showPage('home');
  setTimeout(() => $('products-section').scrollIntoView({ behavior: 'smooth' }), 100);
}

// ── Sort ───────────────────────────────────────────────────────────
function handleSort(val) {
  currentSort = val;
  applySort();
}

function applySort() {
  const arr = [...filteredProducts];
  if (currentSort === 'price-asc')  arr.sort((a, b) => a.price - b.price);
  if (currentSort === 'price-desc') arr.sort((a, b) => b.price - a.price);
  if (currentSort === 'name')       arr.sort((a, b) => a.name.localeCompare(b.name));
  renderProducts(arr);
}

// ── Search ─────────────────────────────────────────────────────────
function handleSearch() {
  const q = $('search-input').value.toLowerCase().trim();
  if (!q) { $('search-results').classList.add('hidden'); return; }
  const matches = allProducts.filter(p =>
    p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q)
  );
  renderSearchResults(matches, q);
}

$('search-input').addEventListener('input', handleSearch);

$('search-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const q = e.target.value.toLowerCase().trim();
    $('search-results').classList.add('hidden');
    filteredProducts = q ? allProducts.filter(p => p.name.toLowerCase().includes(q) || (p.description||'').toLowerCase().includes(q)) : [...allProducts];
    renderProducts(filteredProducts);
    showPage('home');
    setTimeout(() => $('products-section').scrollIntoView({ behavior: 'smooth' }), 100);
  }
  if (e.key === 'Escape') { $('search-results').classList.add('hidden'); }
});

document.addEventListener('click', e => {
  if (!e.target.closest('.search-wrap')) $('search-results').classList.add('hidden');
});

function renderSearchResults(products, query) {
  const dd = $('search-results');
  dd.innerHTML = '';
  if (!products.length) {
    dd.innerHTML = `<div class="search-item" style="color:var(--text-muted)">No results for "<strong>${query}</strong>"</div>`;
  } else {
    products.slice(0, 6).forEach(p => {
      const item = el('div', 'search-item');
      item.innerHTML = `
        <img src="${p.image_url}" alt="${p.name}" onerror="this.src='https://via.placeholder.com/44/111827/6366f1?text=?'" />
        <div class="search-item-info">
          <h4>${p.name}</h4>
          <p>$${p.price.toFixed(2)}</p>
        </div>
      `;
      item.onclick = () => { dd.classList.add('hidden'); openProductPage(p.id); };
      dd.appendChild(item);
    });
  }
  dd.classList.remove('hidden');
}

// ── Product Detail Page ────────────────────────────────────────────
async function openProductPage(id) {
  showPage('product');
  $('product-detail-content').innerHTML = `<p style="color:var(--text-muted)">Loading…</p>`;

  try {
    const res = await fetch(`${API_BASE}/products/${id}`);
    const p   = await res.json();
    renderProductDetail(p);
  } catch {
    $('product-detail-content').innerHTML = `<p style="color:var(--red)">Failed to load product.</p>`;
  }
}

function renderProductDetail(p) {
  const stars = generateStars(p.rating || 4.5);
  const reviewCount = p.review_count || Math.floor(Math.random()*400+50);

  $('product-detail-content').innerHTML = `
    <div class="product-detail-gallery">
      <img src="${p.image_url}" alt="${p.name}" class="product-detail-main-img" id="detail-main-img" />
      <div class="product-detail-thumbs">
        ${[p.image_url, p.image_url2, p.image_url3].filter(Boolean).map((url, i) =>
          `<img src="${url}" class="product-detail-thumb ${i===0?'active':''}" onclick="setDetailImg('${url}', this)" />`
        ).join('')}
      </div>
    </div>
    <div class="product-detail-info">
      <div class="product-detail-cat">${p.category || 'Electronics'}</div>
      <h1 class="product-detail-name">${p.name}</h1>
      <div class="product-detail-rating">
        ${stars}
        <span>${p.rating || 4.5} (${reviewCount} reviews)</span>
      </div>
      <div class="product-detail-price">$${p.price.toFixed(2)}</div>
      <p class="product-detail-desc">${p.description}</p>
      <div class="product-detail-features">
        <div class="product-feature-row">Free 2-day shipping on this item</div>
        <div class="product-feature-row">30-day hassle-free returns</div>
        <div class="product-feature-row">1-year manufacturer warranty</div>
        <div class="product-feature-row">Secure checkout with 256-bit SSL</div>
      </div>
      <div class="product-detail-actions">
        <div class="product-qty-wrap">
          <button class="qty-btn" onclick="changeDetailQty(-1)">−</button>
          <span class="detail-qty-val" id="detail-qty">1</span>
          <button class="qty-btn" onclick="changeDetailQty(1)">+</button>
        </div>
        <button class="btn btn-primary btn-lg" onclick="addToCartFromDetail(${p.id}, '${p.name.replace(/'/g,"\\'")}', ${p.price}, '${p.image_url}')">
          🛍 Add to Cart
        </button>
        <button class="btn btn-outline-accent" onclick="openQuickView(${p.id})">Quick View</button>
      </div>
    </div>
  `;
}

let detailQty = 1;
function changeDetailQty(d) {
  detailQty = Math.max(1, detailQty + d);
  $('detail-qty').textContent = detailQty;
}
function setDetailImg(url, el) {
  $('detail-main-img').src = url;
  document.querySelectorAll('.product-detail-thumb').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
}
function addToCartFromDetail(id, name, price, image_url) {
  for (let i = 0; i < detailQty; i++) addToCartById(id, name, price, image_url);
  detailQty = 1;
  if ($('detail-qty')) $('detail-qty').textContent = 1;
  openCart();
}

// ── Quick View ─────────────────────────────────────────────────────
async function openQuickView(id) {
  $('quickview-modal').classList.add('open');
  $('quickview-content').innerHTML = `<div style="padding:2rem;color:var(--text-muted)">Loading…</div>`;

  const res = await fetch(`${API_BASE}/products/${id}`);
  const p   = await res.json();

  $('quickview-content').innerHTML = `
    <div class="quickview-grid">
      <img src="${p.image_url}" alt="${p.name}" class="quickview-img" />
      <div class="quickview-info">
        <div class="product-detail-cat">${p.category || 'Electronics'}</div>
        <div class="quickview-name">${p.name}</div>
        <div class="product-detail-rating">${generateStars(p.rating || 4.5)}</div>
        <div class="quickview-price">$${p.price.toFixed(2)}</div>
        <p class="quickview-desc">${p.description}</p>
        <button class="btn btn-primary full-width" onclick="addToCart(${p.id}, null); closeQuickView()">
          🛍 Add to Cart
        </button>
        <button class="btn btn-ghost full-width mt-sm" onclick="openProductPage(${p.id}); closeQuickView()">
          View Full Details →
        </button>
      </div>
    </div>
  `;
}

function closeQuickView(e) {
  if (e && e.target !== $('quickview-modal')) return;
  $('quickview-modal').classList.remove('open');
}

// ── Cart ───────────────────────────────────────────────────────────
function loadCart() {
  cart = JSON.parse(localStorage.getItem('tn_cart') || '[]');
  updateCartUI();
}

function saveCart() {
  localStorage.setItem('tn_cart', JSON.stringify(cart));
  updateCartUI();
}

function updateCartUI() {
  const count = cart.reduce((s, i) => s + i.quantity, 0);
  $('cart-count').textContent = count;
  $('cart-header-count').textContent = `(${count})`;

  // Update add-btn states in grid
  allProducts.forEach(p => {
    const btn = $(`add-btn-${p.id}`);
    if (!btn) return;
    const inCart = cart.find(c => c.productId === p.id);
    btn.className = `add-btn${inCart ? ' added' : ''}`;
    btn.textContent = inCart ? '✓ Added' : '+ Add';
  });
}

function openCart() {
  renderCartItems();
  $('cart-overlay').classList.add('open');
  $('cart-drawer').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  $('cart-overlay').classList.remove('open');
  $('cart-drawer').classList.remove('open');
  document.body.style.overflow = '';
}

function renderCartItems() {
  const container = $('cart-items');
  container.innerHTML = '';

  if (!cart.length) {
    container.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛒</div>
        <p>Your cart is empty</p>
        <button class="btn btn-primary btn-sm" onclick="closeCart()">Start Shopping</button>
      </div>`;
    $('cart-subtotal').textContent = '$0.00';
    $('cart-total-price').textContent = '$0.00';
    return;
  }

  let total = 0;
  cart.forEach(item => {
    total += item.price * item.quantity;
    const div = el('div', 'cart-item');
    div.innerHTML = `
      <img src="${item.image_url || 'https://via.placeholder.com/64/111827/6366f1?text=?'}" class="cart-item-img" alt="${item.name}" />
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <p>$${item.price.toFixed(2)} each</p>
        <div class="cart-item-controls">
          <button class="qty-btn" onclick="changeCartQty(${item.productId}, -1)">−</button>
          <span class="qty-val">${item.quantity}</span>
          <button class="qty-btn" onclick="changeCartQty(${item.productId}, 1)">+</button>
        </div>
      </div>
      <div>
        <div style="font-weight:700;font-size:.95rem;margin-bottom:.5rem;">$${(item.price * item.quantity).toFixed(2)}</div>
        <button class="cart-item-remove" onclick="removeFromCart(${item.productId})" aria-label="Remove">🗑</button>
      </div>
    `;
    container.appendChild(div);
  });

  $('cart-subtotal').textContent = `$${total.toFixed(2)}`;
  $('cart-total-price').textContent = `$${total.toFixed(2)}`;
}

// ── Add to Cart ────────────────────────────────────────────────────
function addToCart(id, event, overrideName, overridePrice, overrideImg) {
  if (event) event.stopPropagation();
  const product = allProducts.find(p => p.id === id);
  if (product) {
    addToCartById(id, product.name, product.price, product.image_url);
  }
}

function addToCartById(id, name, price, image_url) {
  const existing = cart.find(i => i.productId === id);
  if (existing) {
    existing.quantity++;
  } else {
    cart.push({ productId: id, name, price, image_url, quantity: 1 });
  }
  saveCart();
  showToast(`${name} added to cart 🛍`, 'success');
  animateCartBtn();
}

function changeCartQty(id, delta) {
  const item = cart.find(i => i.productId === id);
  if (!item) return;
  item.quantity = Math.max(1, item.quantity + delta);
  saveCart();
  renderCartItems();
}

function removeFromCart(id) {
  cart = cart.filter(i => i.productId !== id);
  saveCart();
  renderCartItems();
}

function animateCartBtn() {
  const btn = $('cart-btn');
  btn.style.transform = 'scale(1.25)';
  setTimeout(() => { btn.style.transform = 'scale(1)'; }, 250);
}

// ── Checkout ───────────────────────────────────────────────────────
async function handleCheckout() {
  if (!cart.length) return showToast('Your cart is empty!', 'error');

  if (!isLoggedIn()) {
    closeCart();
    openAuthModal('login');
    showToast('Please log in to place an order.', 'info');
    return;
  }

  const btn = $('checkout-btn');
  btn.textContent = 'Processing…';
  btn.disabled = true;

  const totalAmount = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  try {
    const res = await fetch(`${API_BASE}/orders`, {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${getToken()}`
      },
      body: JSON.stringify({ items: cart, totalAmount })
    });
    const data = await res.json();

    if (res.ok) {
      cart = [];
      saveCart();
      renderCartItems();
      closeCart();
      $('success-modal').classList.add('open');
    } else {
      showToast(data.error || 'Checkout failed', 'error');
    }
  } catch {
    showToast('Network error. Please try again.', 'error');
  } finally {
    btn.textContent = 'Proceed to Checkout';
    btn.disabled = false;
  }
}

function closeSuccessModal() {
  $('success-modal').classList.remove('open');
}

// ── Orders ─────────────────────────────────────────────────────────
async function loadOrders() {
  const container = $('orders-content');
  container.innerHTML = `<p style="color:var(--text-muted)">Loading orders…</p>`;

  if (!isLoggedIn()) {
    container.innerHTML = `
      <div class="orders-empty">
        <div class="orders-empty-icon">📦</div>
        <h3>Not logged in</h3>
        <p>Please log in to view your order history.</p>
        <button class="btn btn-primary" onclick="openAuthModal('login')">Login</button>
      </div>`;
    return;
  }

  try {
    const res    = await fetch(`${API_BASE}/orders`, {
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    const orders = await res.json();

    if (!orders.length) {
      container.innerHTML = `
        <div class="orders-empty">
          <div class="orders-empty-icon">📭</div>
          <h3>No orders yet</h3>
          <p>You haven't placed any orders. Start shopping!</p>
          <button class="btn btn-primary" onclick="showPage('home')">Browse Products</button>
        </div>`;
      return;
    }

    container.innerHTML = '';
    orders.reverse().forEach(order => {
      const statusMap = { Pending: 'pending', Processing: 'processing', Shipped: 'shipped', Delivered: 'delivered' };
      const card = el('div', 'order-card');
      const parsedItems = safeParseItems(order.items);
      const itemsHtml = parsedItems.map(item => `
        <div class="order-item-row">
          <img src="${item.image_url || 'https://via.placeholder.com/52/111827/6366f1?text=?'}" class="order-item-img" />
          <div class="order-item-info">
            <h4>${item.name || 'Product'}</h4>
            <p>Qty: ${item.quantity} × $${Number(item.price).toFixed(2)}</p>
          </div>
          <div class="order-item-price">$${(item.quantity * item.price).toFixed(2)}</div>
        </div>
      `).join('');

      card.innerHTML = `
        <div class="order-card-header">
          <div>
            <div class="order-id">Order #${order.id}</div>
            <div class="order-date">${new Date(order.created_at).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' })}</div>
          </div>
          <span class="order-status ${statusMap[order.status] || 'pending'}">${order.status || 'Pending'}</span>
        </div>
        <div class="order-card-body">${itemsHtml || '<p style="color:var(--text-muted)">Item details unavailable</p>'}</div>
        <div class="order-card-footer">
          <div class="order-total">Total: $${Number(order.total_amount).toFixed(2)}</div>
          <div class="order-date">${order.items_count || parsedItems.length} item(s)</div>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    console.error(err);
    container.innerHTML = `<p style="color:var(--red)">Failed to load orders.</p>`;
  }
}

function safeParseItems(items) {
  if (!items) return [];
  try { return typeof items === 'string' ? JSON.parse(items) : items; }
  catch { return []; }
}

// ── Init ───────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadCart();
  fetchProducts();
});
