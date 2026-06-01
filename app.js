// ==========================================================================
// NEXUS // Core App Logic & Reactive Local Data State
// ==========================================================================

// Pre-seeded default products if localStorage is empty
const DEFAULT_PRODUCTS = [
  {
    id: 1,
    name: "Kinesis Pro Cyber Mechanical Keyboard",
    category: "Keyboards",
    price: 189.99,
    stock: 12,
    image: "kinesis_keyboard.png",
    desc: "A premium 75% mechanical keyboard designed for high-performance typing. Built with a translucent frosted polycarbonate casing, custom-tuned linear switches, pre-lubed stabilizers, double-shot PBT keycaps, and customizable reactive RGB lighting profiles that synchronize with your actions."
  },
  {
    id: 2,
    name: "HexaSmart Ambient Sound Sync Panels",
    category: "Lighting",
    price: 99.99,
    stock: 8,
    image: "hexa_lighting.png",
    desc: "Transform your workspace walls with modular hexagonal smart panels. Features built-in sound signature mapping that bounces smart LED lighting patterns dynamically to your music, gameplay, or ambient environment. Connects instantly with local Wi-Fi and supports custom palettes via smart integration."
  },
  {
    id: 3,
    name: "AeroSound Hi-Fi Glass Earbuds",
    category: "Audio",
    price: 149.99,
    stock: 0,
    image: "aerosound_earbuds.png",
    desc: "Indulge in futuristic audio telemetry with active transparency design. Features dual chamber composite speakers producing studio-grade acoustic performance, active hybrid noise cancellation (ANC), ergonomic comfort grips, custom touch gestures, and 32 hours of continuous playback."
  },
  {
    id: 4,
    name: "TopoDesk Liquid-Repellent Neon Mat",
    category: "Desk Gear",
    price: 39.99,
    stock: 25,
    image: "topodesk_mat.png",
    desc: "An ultra-premium micro-woven desk pad designed with a sleek vector-drawn topographical grid. Constructed with multi-layer stitching along the borders to prevent fraying, a dense rubber non-slip underside, and an advanced liquid-repellent hydrophobic coating that guards against workspace spills."
  }
];

// Pre-seeded users
const DEFAULT_USERS = [
  {
    name: "Nexus Admin",
    email: "admin@nexus.io",
    password: "admin123", // Simulated secure storage
    role: "admin"
  },
  {
    name: "Alex Mercer",
    email: "user@nexus.io",
    password: "user123",
    role: "user"
  }
];

// Pre-seeded initial orders for demo analytics
const DEFAULT_ORDERS = [
  {
    id: "NX-8492048",
    customerName: "Alex Mercer",
    customerEmail: "user@nexus.io",
    address: "104 Cyberpunk Blvd, Apt 7",
    zip: "90210",
    date: new Date(Date.now() - 86400000 * 2).toLocaleDateString(), // 2 days ago
    items: [
      { id: 1, name: "Kinesis Pro Cyber Mechanical Keyboard", price: 189.99, quantity: 1 }
    ],
    total: 189.99,
    status: "Shipped", // Placed, Confirmed, Shipped, Delivered
    history: [
      { status: "Placed", date: new Date(Date.now() - 86400000 * 2).toLocaleString() },
      { status: "Confirmed", date: new Date(Date.now() - 86400000 * 1.8).toLocaleString() },
      { status: "Shipped", date: new Date(Date.now() - 86400000).toLocaleString() }
    ]
  }
];

// Initialize Data State from LocalStorage
let products = JSON.parse(localStorage.getItem("nexus_products")) || DEFAULT_PRODUCTS;
let users = JSON.parse(localStorage.getItem("nexus_users")) || DEFAULT_USERS;
let orders = JSON.parse(localStorage.getItem("nexus_orders")) || DEFAULT_ORDERS;
let cart = JSON.parse(localStorage.getItem("nexus_cart")) || [];
let currentUser = JSON.parse(sessionStorage.getItem("nexus_current_user")) || null;

// Active Category for Filters
let activeCategory = "All";

// Save State helpers
function saveProducts() { localStorage.setItem("nexus_products", JSON.stringify(products)); }
function saveUsers() { localStorage.setItem("nexus_users", JSON.stringify(users)); }
function saveOrders() { localStorage.setItem("nexus_orders", JSON.stringify(orders)); }
function saveCart() { localStorage.setItem("nexus_cart", JSON.stringify(cart)); }

// ==========================================================================
// Routing & Navigation System
// ==========================================================================

function handleRouting() {
  const hash = window.location.hash || "#shop";
  
  // Hide all sections
  document.querySelectorAll(".content-section").forEach(s => {
    s.classList.remove("active");
  });

  // Remove active from nav links
  document.querySelectorAll(".nav-link").forEach(l => {
    l.classList.remove("active");
  });

  if (hash.startsWith("#shop")) {
    document.getElementById("shop-section").classList.add("active");
    document.getElementById("nav-shop").classList.add("active");
    renderCatalog();
  } else if (hash.startsWith("#product/")) {
    const id = parseInt(hash.split("/")[1]);
    renderProductDetail(id);
    document.getElementById("detail-section").classList.add("active");
  } else if (hash === "#tracking") {
    document.getElementById("tracking-section").classList.add("active");
    document.getElementById("nav-tracking").classList.add("active");
  } else if (hash === "#auth") {
    if (currentUser) {
      window.location.hash = "#shop";
      return;
    }
    document.getElementById("auth-section").classList.add("active");
  } else if (hash === "#admin") {
    if (!currentUser || currentUser.role !== "admin") {
      showToast("Access Denied: Admin privileges required.", "error");
      window.location.hash = "#shop";
      return;
    }
    document.getElementById("admin-section").classList.add("active");
    document.getElementById("nav-admin").classList.add("active");
    renderAdminDashboard();
  }
  
  // Close cart drawer on navigation
  toggleCartDrawer(false);
}

window.addEventListener("hashchange", handleRouting);
window.addEventListener("DOMContentLoaded", () => {
  initApp();
  handleRouting();
});

function initApp() {
  // Save pre-seeded states to localstorage if first run
  if (!localStorage.getItem("nexus_products")) saveProducts();
  if (!localStorage.getItem("nexus_users")) saveUsers();
  if (!localStorage.getItem("nexus_orders")) saveOrders();

  // Setup Event Listeners
  setupEventListeners();

  // Initial user UI rendering
  updateUserNavbarUI();
  updateCartBadge();
}

function setupEventListeners() {
  // Search
  document.getElementById("search-input").addEventListener("input", renderCatalog);
  
  // Sort
  document.getElementById("sort-select").addEventListener("change", renderCatalog);
  
  // Reset filters
  document.getElementById("reset-filters").addEventListener("click", () => {
    document.getElementById("search-input").value = "";
    document.getElementById("sort-select").value = "featured";
    activeCategory = "All";
    renderCatalog();
  });

  // Cart Drawer triggers
  document.getElementById("cart-trigger").addEventListener("click", () => toggleCartDrawer(true));
  document.getElementById("cart-close-btn").addEventListener("click", () => toggleCartDrawer(false));
  document.getElementById("cart-backdrop").addEventListener("click", () => toggleCartDrawer(false));

  // Cart checkout button trigger
  document.getElementById("cart-checkout-btn").addEventListener("click", () => {
    if (cart.length === 0) {
      showToast("Your cart is empty.", "warning");
      return;
    }
    toggleCheckout(true);
  });

  // Checkout form submit
  document.getElementById("checkout-form").addEventListener("submit", handleCheckoutSubmit);

  // Login form submit
  document.getElementById("login-form").addEventListener("submit", handleLoginSubmit);

  // Register form submit
  document.getElementById("register-form").addEventListener("submit", handleRegisterSubmit);

  // Tracking search form
  document.getElementById("tracking-search-form").addEventListener("submit", handleTrackingSearch);

  // Admin Product Form Save
  document.getElementById("product-form").addEventListener("submit", handleProductSave);
}

// ==========================================================================
// Authentication Logic
// ==========================================================================

function switchAuthTab(tab) {
  document.querySelectorAll(".auth-tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".auth-form").forEach(f => f.classList.remove("active"));

  if (tab === "login") {
    document.getElementById("tab-login").classList.add("active");
    document.getElementById("login-form").classList.add("active");
  } else {
    document.getElementById("tab-register").classList.add("active");
    document.getElementById("register-form").classList.add("active");
  }
}

function handleLoginSubmit(e) {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  const user = users.find(u => u.email === email && u.password === password);

  if (user) {
    currentUser = { name: user.name, email: user.email, role: user.role };
    sessionStorage.setItem("nexus_current_user", JSON.stringify(currentUser));
    
    updateUserNavbarUI();
    showToast(`Welcome back, ${user.name}!`, "success");
    
    // Redirect based on role
    if (user.role === "admin") {
      window.location.hash = "#admin";
    } else {
      window.location.hash = "#shop";
    }

    // Reset form
    document.getElementById("login-form").reset();
  } else {
    showToast("Invalid credentials. Try using the demo credentials below.", "error");
  }
}

function handleRegisterSubmit(e) {
  e.preventDefault();
  const name = document.getElementById("reg-name").value.trim();
  const email = document.getElementById("reg-email").value.trim();
  const password = document.getElementById("reg-password").value;
  const role = document.getElementById("reg-role").value;

  if (users.some(u => u.email === email)) {
    showToast("Email address is already registered.", "warning");
    return;
  }

  const newUser = { name, email, password, role };
  users.push(newUser);
  saveUsers();

  showToast("Account created successfully! Please sign in.", "success");
  switchAuthTab("login");
  
  // Fill login email for convenience
  document.getElementById("login-email").value = email;
  document.getElementById("register-form").reset();
}

function handleLogout() {
  currentUser = null;
  sessionStorage.removeItem("nexus_current_user");
  updateUserNavbarUI();
  showToast("Successfully signed out.", "info");
  window.location.hash = "#shop";
}

function updateUserNavbarUI() {
  const profileContainer = document.getElementById("user-profile");
  const navAdminLink = document.getElementById("nav-admin");

  if (currentUser) {
    const avatarChar = currentUser.name.charAt(0).toUpperCase();
    profileContainer.innerHTML = `
      <div class="profile-badge">
        <div class="profile-avatar">${avatarChar}</div>
        <span class="profile-name">${currentUser.name}</span>
        <button onclick="handleLogout()" class="logout-trigger" title="Log Out">
          <i class="fa-solid fa-power-off"></i>
        </button>
      </div>
    `;
    
    if (currentUser.role === "admin") {
      navAdminLink.classList.remove("hidden");
    } else {
      navAdminLink.classList.add("hidden");
    }
  } else {
    profileContainer.innerHTML = `
      <a href="#auth" class="btn btn-primary btn-sm login-btn"><i class="fa-solid fa-right-to-bracket"></i> Sign In</a>
    `;
    navAdminLink.classList.add("hidden");
  }
}

// ==========================================================================
// Catalog / Shop Rendering & Filter logic
// ==========================================================================

function renderCatalog() {
  const grid = document.getElementById("product-grid");
  const count = document.getElementById("results-count");
  const searchVal = document.getElementById("search-input").value.toLowerCase();
  const sortVal = document.getElementById("sort-select").value;

  // Render Category pills once dynamically
  renderCategoryPills();

  // Filter
  let filtered = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchVal) || p.desc.toLowerCase().includes(searchVal);
    const matchesCategory = activeCategory === "All" || p.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  // Sort
  if (sortVal === "price-low") {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sortVal === "price-high") {
    filtered.sort((a, b) => b.price - a.price);
  }

  // Update counts
  count.textContent = `Showing ${filtered.length} of ${products.length} gear items`;

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-cart-state" style="grid-column: 1/-1; height: 300px;">
        <i class="fa-solid fa-boxes-ghost" style="font-size: 4rem;"></i>
        <h2>No peripherals found</h2>
        <p>Try modifying your search criteria or category filter.</p>
      </div>
    `;
    return;
  }

  // Render cards
  grid.innerHTML = filtered.map(p => {
    const stockBadge = p.stock > 5 ? 
      `<span class="badge badge-stock">In Stock (${p.stock})</span>` :
      (p.stock > 0 ? `<span class="badge badge-warning">Low Stock (${p.stock})</span>` : `<span class="badge badge-out">Sold Out</span>`);

    return `
      <article class="product-card glass-panel">
        <div class="prod-card-image">
          <img src="${p.image}" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1547082299-de196ea013d6?w=500&auto=format&fit=crop&q=60'">
          <span class="prod-card-category">${p.category}</span>
        </div>
        <div class="prod-card-details">
          ${stockBadge}
          <h3 class="prod-card-title" style="margin-top: 10px;">
            <a href="#product/${p.id}">${p.name}</a>
          </h3>
          <p class="prod-card-desc">${p.desc}</p>
          <div class="prod-card-bottom">
            <span class="prod-card-price">$${p.price.toFixed(2)}</span>
            <button onclick="addProductToCart(${p.id})" class="btn-card-add" aria-label="Add to cart" ${p.stock === 0 ? 'disabled' : ''}>
              <i class="fa-solid fa-plus"></i>
            </button>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function renderCategoryPills() {
  const pillsContainer = document.getElementById("category-pills");
  
  // Extract unique categories
  const categories = ["All", ...new Set(products.map(p => p.category))];
  
  pillsContainer.innerHTML = categories.map(cat => `
    <button onclick="setCategory('${cat}')" class="category-pill ${activeCategory === cat ? 'active' : ''}">
      <i class="fa-solid ${cat === 'All' ? 'fa-border-all' : 'fa-tag'}"></i> ${cat}
    </button>
  `).join("");
}

function setCategory(cat) {
  activeCategory = cat;
  renderCatalog();
}

function renderProductDetail(id) {
  const view = document.getElementById("product-detail-view");
  const p = products.find(prod => prod.id === id);

  if (!p) {
    view.innerHTML = `<h2>Peripheral not found.</h2>`;
    return;
  }

  const stockBadge = p.stock > 5 ? 
    `<span class="badge badge-stock">In Stock (${p.stock})</span>` :
    (p.stock > 0 ? `<span class="badge badge-warning">Only ${p.stock} Remaining</span>` : `<span class="badge badge-out">Out of Stock</span>`);

  view.innerHTML = `
    <div class="detail-image-panel glass-panel">
      <img src="${p.image}" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1547082299-de196ea013d6?w=800&auto=format&fit=crop&q=60'">
    </div>
    <div class="detail-info-panel">
      ${stockBadge}
      <h1>${p.name}</h1>
      <span class="badge">${p.category}</span>
      <div class="detail-price">$${p.price.toFixed(2)}</div>
      <p class="detail-description">${p.desc}</p>
      
      <div class="detail-specifications">
        <h3>Specifications Telemetry</h3>
        <div class="spec-grid">
          <div class="spec-item"><span class="spec-label">Warranty</span><span class="spec-val">2 Years Limited</span></div>
          <div class="spec-item"><span class="spec-label">Connection</span><span class="spec-val">Wireless USB-C / BT</span></div>
          <div class="spec-item"><span class="spec-label">Chassis</span><span class="spec-val">Precision CNC Craft</span></div>
          <div class="spec-item"><span class="spec-label">Fulfillment</span><span class="spec-val">Nexus Direct Courier</span></div>
        </div>
      </div>

      <div style="display:flex; gap:16px;">
        <button onclick="addProductToCart(${p.id})" class="btn btn-primary" ${p.stock === 0 ? 'disabled' : ''}>
          <i class="fa-solid fa-cart-plus"></i> Add to Active Cart
        </button>
        <a href="#shop" class="btn btn-secondary">Keep Browsing</a>
      </div>
    </div>
  `;
}

// ==========================================================================
// Cart State Operations & sliding cart
// ==========================================================================

function toggleCartDrawer(open) {
  const drawer = document.getElementById("cart-drawer");
  const backdrop = document.getElementById("cart-backdrop");
  
  if (open) {
    drawer.classList.add("active");
    backdrop.classList.add("active");
    renderCart();
  } else {
    drawer.classList.remove("active");
    backdrop.classList.remove("active");
    toggleCheckout(false); // Reset checkout state
  }
}

function toggleCheckout(show) {
  const checkoutPanel = document.getElementById("checkout-form-container");
  const cartFooter = document.getElementById("cart-drawer-footer");
  
  if (show) {
    if (!currentUser) {
      showToast("Please sign in to place an order.", "warning");
      toggleCartDrawer(false);
      window.location.hash = "#auth";
      return;
    }
    checkoutPanel.classList.remove("hidden");
    cartFooter.style.display = "none";
    // Pre-populate name
    document.getElementById("chk-name").value = currentUser.name;
  } else {
    checkoutPanel.classList.add("hidden");
    cartFooter.style.display = "block";
    document.getElementById("checkout-form").reset();
  }
}

function addProductToCart(productId) {
  const p = products.find(prod => prod.id === productId);
  if (!p || p.stock === 0) return;

  const existing = cart.find(item => item.product.id === productId);
  
  if (existing) {
    if (existing.quantity >= p.stock) {
      showToast(`Cannot add more. Only ${p.stock} units available in stock.`, "warning");
      return;
    }
    existing.quantity += 1;
  } else {
    cart.push({ product: p, quantity: 1 });
  }

  saveCart();
  updateCartBadge();
  showToast(`Added ${p.name} to cart!`, "success");
}

function updateCartQuantity(productId, qty) {
  const itemIndex = cart.findIndex(i => i.product.id === productId);
  if (itemIndex === -1) return;

  const p = products.find(prod => prod.id === productId);
  
  if (qty <= 0) {
    cart.splice(itemIndex, 1);
  } else {
    if (qty > p.stock) {
      showToast(`Only ${p.stock} units in stock.`, "warning");
      return;
    }
    cart[itemIndex].quantity = qty;
  }

  saveCart();
  updateCartBadge();
  renderCart();
}

function updateCartBadge() {
  const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.getElementById("cart-badge").textContent = totalQty;
}

function renderCart() {
  const container = document.getElementById("cart-items-container");
  const subtotalText = document.getElementById("cart-subtotal");
  const checkoutBtn = document.getElementById("cart-checkout-btn");

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="empty-cart-state">
        <i class="fa-solid fa-basket-shopping"></i>
        <h3>Cart is empty</h3>
        <p>Secure custom gear from our catalog grid to see them appear here.</p>
      </div>
    `;
    subtotalText.textContent = "$0.00";
    checkoutBtn.disabled = true;
    return;
  }

  checkoutBtn.disabled = false;

  let subtotal = 0;
  container.innerHTML = cart.map(item => {
    const itemTotal = item.product.price * item.quantity;
    subtotal += itemTotal;

    return `
      <div class="cart-item">
        <img class="cart-item-img" src="${item.product.image}" alt="${item.product.name}" onerror="this.src='https://images.unsplash.com/photo-1547082299-de196ea013d6?w=200&auto=format&fit=crop&q=60'">
        <div class="cart-item-details">
          <div>
            <h4 class="cart-item-title">${item.product.name}</h4>
            <span class="cart-item-price">$${item.product.price.toFixed(2)}</span>
          </div>
          <div class="cart-item-actions">
            <div class="cart-qty-control">
              <button onclick="updateCartQuantity(${item.product.id}, ${item.quantity - 1})" class="qty-btn"><i class="fa-solid fa-minus"></i></button>
              <span class="qty-val">${item.quantity}</span>
              <button onclick="updateCartQuantity(${item.product.id}, ${item.quantity + 1})" class="qty-btn"><i class="fa-solid fa-plus"></i></button>
            </div>
            <button onclick="updateCartQuantity(${item.product.id}, 0)" class="cart-item-remove"><i class="fa-solid fa-trash"></i> Remove</button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  subtotalText.textContent = `$${subtotal.toFixed(2)}`;
}

function handleCheckoutSubmit(e) {
  e.preventDefault();
  
  if (cart.length === 0) return;

  const name = document.getElementById("chk-name").value.trim();
  const address = document.getElementById("chk-address").value.trim();
  const zip = document.getElementById("chk-zip").value.trim();
  
  // Formulate random high quality tracking order code
  const codeSuffix = Math.floor(1000000 + Math.random() * 9000000);
  const orderId = `NX-${codeSuffix}`;

  const orderTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  // Deduct Inventory Stock
  cart.forEach(item => {
    const p = products.find(prod => prod.id === item.product.id);
    if (p) {
      p.stock = Math.max(0, p.stock - item.quantity);
    }
  });
  saveProducts();

  // Create Order Record
  const newOrder = {
    id: orderId,
    customerName: name,
    customerEmail: currentUser.email,
    address: address,
    zip: zip,
    date: new Date().toLocaleDateString(),
    items: cart.map(i => ({ id: i.product.id, name: i.product.name, price: i.product.price, quantity: i.quantity })),
    total: orderTotal,
    status: "Placed",
    history: [
      { status: "Placed", date: new Date().toLocaleString() }
    ]
  };

  orders.push(newOrder);
  saveOrders();

  // Reset Cart
  cart = [];
  saveCart();
  updateCartBadge();

  // Close and Success Alert
  toggleCartDrawer(false);
  
  // Show customized sweet success message
  showToast(`Fulfillment Initiated! Order Code: ${orderId}`, "success");

  // Route to order tracking automatically
  document.getElementById("tracking-number-input").value = orderId;
  window.location.hash = "#tracking";
  
  // Simulate active search instantly
  setTimeout(() => {
    loadOrderInTracking(orderId);
  }, 100);
}

// ==========================================================================
// Order Tracking Component
// ==========================================================================

function handleTrackingSearch(e) {
  e.preventDefault();
  const code = document.getElementById("tracking-number-input").value.trim();
  loadOrderInTracking(code);
}

function loadOrderInTracking(code) {
  const resultPanel = document.getElementById("tracking-result");
  
  if (!code) {
    showToast("Please enter a tracking number.", "warning");
    return;
  }

  const order = orders.find(o => o.id.toUpperCase() === code.toUpperCase());

  if (!order) {
    showToast("Shipment code not identified in database archives.", "error");
    resultPanel.classList.add("hidden");
    return;
  }

  resultPanel.classList.remove("hidden");

  // Determine stage indexes
  const stages = ["Placed", "Confirmed", "Shipped", "Delivered"];
  const currentStageIndex = stages.indexOf(order.status);

  // Formulate items table
  const itemsListHTML = order.items.map(item => `
    <div class="summary-table-row">
      <span>${item.name} <strong>x${item.quantity}</strong></span>
      <span>$${(item.price * item.quantity).toFixed(2)}</span>
    </div>
  `).join("");

  // Visual status bar percentage
  const progressPercent = (currentStageIndex / (stages.length - 1)) * 100;

  resultPanel.innerHTML = `
    <div class="tracking-result-header">
      <div>
        <h3>Shipment Reference // ${order.id}</h3>
        <span class="subtitle">Placed on ${order.date} by ${order.customerName}</span>
      </div>
      <span class="badge ${order.status === 'Delivered' ? 'badge-stock' : 'badge-warning'}">${order.status}</span>
    </div>

    <!-- Live Interactive Progress Timeline -->
    <div class="timeline">
      <div class="timeline-progress-bar">
        <div class="timeline-progress-fill" style="width: ${progressPercent}%"></div>
      </div>
      
      ${stages.map((stg, index) => {
        let stateClass = "";
        let icon = "fa-circle-dot";
        if (index < currentStageIndex) {
          stateClass = "completed";
          icon = "fa-circle-check";
        } else if (index === currentStageIndex) {
          stateClass = "active";
          icon = "fa-spinner fa-spin";
        }
        
        // Choose custom icons for stages
        let stageIcon = "fa-clipboard-question";
        if (stg === "Placed") stageIcon = "fa-receipt";
        else if (stg === "Confirmed") stageIcon = "fa-clipboard-check";
        else if (stg === "Shipped") stageIcon = "fa-truck-fast";
        else if (stg === "Delivered") stageIcon = "fa-box-open";

        return `
          <div class="timeline-step ${stateClass}">
            <div class="step-node"><i class="fa-solid ${index <= currentStageIndex ? stageIcon : 'fa-circle'}"></i></div>
            <span class="step-label">${stg}</span>
          </div>
        `;
      }).join("")}
    </div>

    <!-- Order Logs & Details -->
    <div class="order-tracking-details">
      <h4>Package Invoice & Telemetry</h4>
      <div style="margin-bottom: 20px;">
        ${itemsListHTML}
        <div class="summary-table-row">
          <span>Total Billing Value</span>
          <span>$${order.total.toFixed(2)}</span>
        </div>
      </div>

      <h4>Fulfillment Transit History Logs</h4>
      <ul style="list-style:none; padding-left:0; font-size:0.85rem; color:var(--text-secondary);">
        ${order.history.slice().reverse().map(h => `
          <li style="margin-bottom:8px; display:flex; gap:12px;">
            <span style="color:var(--accent-primary); font-weight:600; min-width:80px;">[ ${h.status} ]</span>
            <span>- ${h.date}</span>
          </li>
        `).join("")}
      </ul>
    </div>
  `;
}

// ==========================================================================
// Admin Control Center Dashboard Operations
// ==========================================================================

function switchAdminPanel(panel) {
  document.querySelectorAll(".admin-menu-item").forEach(i => i.classList.remove("active"));
  document.querySelectorAll(".admin-panel").forEach(p => p.classList.remove("active"));

  if (panel === "kpi") {
    document.getElementById("btn-admin-kpis").classList.add("active");
    document.getElementById("admin-panel-kpi").classList.add("active");
  } else if (panel === "products") {
    document.getElementById("btn-admin-products").classList.add("active");
    document.getElementById("admin-panel-products").classList.add("active");
    renderAdminProductsTable();
  } else if (panel === "orders") {
    document.getElementById("btn-admin-orders").classList.add("active");
    document.getElementById("admin-panel-orders").classList.add("active");
    renderAdminOrdersTable();
  }
}

function renderAdminDashboard() {
  // 1. Calculate operational metrics
  const grossSales = orders.reduce((sum, o) => sum + o.total, 0);
  const totalOrdersCount = orders.length;
  const activeCatalogCount = products.length;

  document.getElementById("metric-revenue").textContent = `$${grossSales.toFixed(2)}`;
  document.getElementById("metric-orders-count").textContent = totalOrdersCount;
  document.getElementById("metric-products-count").textContent = activeCatalogCount;

  // 2. Alert List (Low Stock)
  const lowStockContainer = document.getElementById("low-stock-list");
  const lowStockItems = products.filter(p => p.stock <= 5);

  if (lowStockItems.length === 0) {
    lowStockContainer.innerHTML = `<p style="font-size:0.85rem; color:var(--text-muted);">All inventory stock healthy.</p>`;
  } else {
    lowStockContainer.innerHTML = lowStockItems.map(p => `
      <div class="alert-item">
        <span>${p.name}</span>
        <span class="badge ${p.stock === 0 ? 'badge-out' : 'badge-warning'}">${p.stock === 0 ? 'SOLD OUT' : p.stock + ' left'}</span>
      </div>
    `).join("");
  }

  // 3. Recent Activity List
  const recentContainer = document.getElementById("recent-orders-list");
  if (orders.length === 0) {
    recentContainer.innerHTML = `<p style="font-size:0.85rem; color:var(--text-muted);">No orders recorded.</p>`;
  } else {
    recentContainer.innerHTML = orders.slice(-3).reverse().map(o => `
      <div class="activity-item">
        <span>Invoice ${o.id} - ${o.customerName}</span>
        <strong style="color:#fff;">$${o.total.toFixed(2)}</strong>
      </div>
    `).join("");
  }
}

// Render Products management list
function renderAdminProductsTable() {
  const tbody = document.getElementById("admin-products-table");
  
  tbody.innerHTML = products.map(p => `
    <tr>
      <td>
        <div class="table-product-row">
          <img src="${p.image}" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1547082299-de196ea013d6?w=200&auto=format&fit=crop&q=60'">
          <span>${p.name}</span>
        </div>
      </td>
      <td>${p.category}</td>
      <td style="font-weight:600; color:#fff;">$${p.price.toFixed(2)}</td>
      <td>
        <span class="badge ${p.stock > 5 ? 'badge-stock' : (p.stock > 0 ? 'badge-warning' : 'badge-out')}">${p.stock}</span>
      </td>
      <td class="actions-col">
        <div class="table-actions">
          <button onclick="showProductModal(${p.id})" class="action-btn action-btn-edit" title="Edit Gear Details"><i class="fa-solid fa-pen"></i></button>
          <button onclick="deleteProductRecord(${p.id})" class="action-btn action-btn-delete" title="Discharge Product"><i class="fa-solid fa-trash-can"></i></button>
        </div>
      </td>
    </tr>
  `).join("");
}

// Render Order fulfillment shipments list
function renderAdminOrdersTable() {
  const tbody = document.getElementById("admin-orders-table");

  tbody.innerHTML = orders.slice().reverse().map(o => {
    return `
      <tr>
        <td style="font-family:var(--font-heading); font-weight:600; color:var(--accent-primary);">${o.id}</td>
        <td>
          <div style="display:flex; flex-direction:column;">
            <span>${o.customerName}</span>
            <span style="font-size:0.75rem; color:var(--text-muted);">${o.customerEmail}</span>
          </div>
        </td>
        <td>${o.date}</td>
        <td style="font-weight:600; color:#fff;">$${o.total.toFixed(2)}</td>
        <td>
          <span class="badge ${o.status === 'Delivered' ? 'badge-stock' : 'badge-warning'}">${o.status}</span>
        </td>
        <td class="actions-col">
          <select onchange="updateFulfillmentStatus('${o.id}', this.value)" class="custom-select status-select">
            <option value="Placed" ${o.status === 'Placed' ? 'selected' : ''}>Placed</option>
            <option value="Confirmed" ${o.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
            <option value="Shipped" ${o.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
            <option value="Delivered" ${o.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
          </select>
        </td>
      </tr>
    `;
  }).join("");
}

function updateFulfillmentStatus(orderId, newStatus) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return;

  if (order.status === newStatus) return;

  order.status = newStatus;
  
  // Append audit trail log
  order.history.push({
    status: newStatus,
    date: new Date().toLocaleString()
  });

  saveOrders();
  showToast(`Shipment ${orderId} shifted to state: ${newStatus}`, "info");
  
  // Re-render
  renderAdminOrdersTable();
  
  // Update Tracking dynamically if looking at it
  const trackingInput = document.getElementById("tracking-number-input").value;
  if (trackingInput && trackingInput.toUpperCase() === orderId.toUpperCase()) {
    loadOrderInTracking(orderId);
  }
}

// Product add/edit modals
function showProductModal(id = null) {
  const modal = document.getElementById("product-modal");
  const backdrop = document.getElementById("product-modal-backdrop");
  const title = document.getElementById("modal-title");
  const form = document.getElementById("product-form");
  const submitBtn = document.getElementById("modal-submit-btn");

  modal.classList.add("active");
  backdrop.classList.add("active");
  form.reset();

  if (id) {
    title.textContent = "Modify Hardware Specifications";
    submitBtn.textContent = "Apply Changes";
    const p = products.find(prod => prod.id === id);
    if (p) {
      document.getElementById("prod-id").value = p.id;
      document.getElementById("prod-name").value = p.name;
      document.getElementById("prod-price").value = p.price;
      document.getElementById("prod-stock").value = p.stock;
      document.getElementById("prod-category").value = p.category;
      document.getElementById("prod-image").value = p.image;
      document.getElementById("prod-desc").value = p.desc;
    }
  } else {
    title.textContent = "Introduce Next-Gen Gear";
    submitBtn.textContent = "Catalog Product";
    document.getElementById("prod-id").value = "";
  }
}

function hideProductModal() {
  document.getElementById("product-modal").classList.remove("active");
  document.getElementById("product-modal-backdrop").classList.remove("active");
}

function handleProductSave(e) {
  e.preventDefault();

  const id = document.getElementById("prod-id").value;
  const name = document.getElementById("prod-name").value.trim();
  const price = parseFloat(document.getElementById("prod-price").value);
  const stock = parseInt(document.getElementById("prod-stock").value);
  const category = document.getElementById("prod-category").value;
  const image = document.getElementById("prod-image").value.trim();
  const desc = document.getElementById("prod-desc").value.trim();

  if (id) {
    // Edit
    const pIndex = products.findIndex(p => p.id === parseInt(id));
    if (pIndex !== -1) {
      products[pIndex] = { id: parseInt(id), name, price, stock, category, image, desc };
      showToast(`Updated specs for ${name}!`, "success");
    }
  } else {
    // Add
    const nextId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
    const newProd = { id: nextId, name, price, stock, category, image, desc };
    products.push(newProd);
    showToast(`Introduced new hardware: ${name}`, "success");
  }

  saveProducts();
  hideProductModal();
  
  // Redraw catalog and table
  renderCatalog();
  renderAdminProductsTable();
}

function deleteProductRecord(id) {
  const p = products.find(prod => prod.id === id);
  if (!p) return;

  if (confirm(`Are you certain you want to discharge ${p.name} from the active catalog database?`)) {
    products = products.filter(prod => prod.id !== id);
    saveProducts();
    showToast(`${p.name} removed from catalog database.`, "info");
    
    // Redraw
    renderCatalog();
    renderAdminProductsTable();
  }
}

// ==========================================================================
// Toast System Alerts
// ==========================================================================

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  
  // Set custom icons based on toast alert type
  let iconClass = "fa-circle-check";
  if (type === "error") iconClass = "fa-circle-xmark";
  else if (type === "warning") iconClass = "fa-triangle-exclamation";
  else if (type === "info") iconClass = "fa-circle-info";

  toast.innerHTML = `
    <i class="fa-solid ${iconClass}"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  // Pop animation timeline trigger
  setTimeout(() => {
    toast.style.animation = "slideInToast var(--transition-normal) forwards";
  }, 10);

  // Fade and clean memory logs
  setTimeout(() => {
    toast.style.transition = "opacity 0.4s ease, transform 0.4s ease";
    toast.style.opacity = "0";
    toast.style.transform = "translateX(120%)";
    setTimeout(() => {
      toast.remove();
    }, 400);
  }, 3500);
}
