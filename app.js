/**
 * COMIDAS SAY - Application Logic
 * Renders dishes, manages cart, handles filters, and manages themes.
 */

// ==========================================================================
// STATE MANAGEMENT
// ==========================================================================
let cart = [];
let currentCategory = 'all';
let searchQuery = '';
let currentSort = 'default';

// ==========================================================================
// DOCUMENT INIT
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  loadCartFromStorage();
  initEventListeners();
  applyFiltersAndSort();
});

// ==========================================================================
// THEME MANAGEMENT (Light / Dark Mode)
// ==========================================================================
function initTheme() {
  const savedTheme = localStorage.getItem('say-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  
  // Set initial icon states
  const themeToggle = document.getElementById('theme-toggle');
  if (savedTheme === 'light') {
    themeToggle.classList.add('light-active');
  }
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('say-theme', newTheme);
  
  showToast(`Modo ${newTheme === 'dark' ? 'Oscuro' : 'Claro'} activado`, 'info');
}

// ==========================================================================
// EVENT LISTENERS
// ==========================================================================
function initEventListeners() {
  // Theme Toggle Click
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

  // Search Input
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');
  
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    if (searchQuery.length > 0) {
      searchClear.style.display = 'block';
    } else {
      searchClear.style.display = 'none';
    }
    applyFiltersAndSort();
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    searchClear.style.display = 'none';
    searchInput.focus();
    applyFiltersAndSort();
  });

  // Sort Select
  document.getElementById('sort-select').addEventListener('change', (e) => {
    currentSort = e.target.value;
    applyFiltersAndSort();
  });

  // Category Tabs Click
  const categoriesContainer = document.getElementById('categories-container');
  categoriesContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    
    // Toggle active classes
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    currentCategory = btn.dataset.category;
    applyFiltersAndSort();
  });

  // Cart Drawer triggers
  document.getElementById('cart-trigger').addEventListener('click', openCart);
  document.getElementById('cart-close').addEventListener('click', closeCart);
  document.getElementById('cart-overlay').addEventListener('click', closeCart);

  // Add to cart delegation on grid (optional, but we use direct onclick for simple setups)
  // We'll attach individual listeners or use direct event handling. 

  // Scroll to Menu Buttons
  document.querySelectorAll('.scroll-to-menu').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      
      // If categories button inside footer has data-cat
      if (btn.dataset.cat) {
        const catBtn = document.querySelector(`.tab-btn[data-category="${btn.dataset.cat}"]`);
        if (catBtn) catBtn.click();
      }
      
      const menuSection = document.getElementById('menu-anchor');
      menuSection.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Hero Specials button
  document.querySelectorAll('.filter-offers').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const offersTab = document.querySelector('.tab-btn[data-category="ofertas"]');
      if (offersTab) offersTab.click();
      
      const menuSection = document.getElementById('menu-anchor');
      menuSection.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Checkout Modal triggers
  const checkoutTrigger = document.getElementById('checkout-trigger');
  const checkoutModal = document.getElementById('checkout-modal');
  const modalClose = document.getElementById('modal-close');
  const modalOverlay = document.getElementById('modal-overlay');

  checkoutTrigger.addEventListener('click', () => {
    if (cart.length === 0) return;
    closeCart();
    checkoutModal.classList.add('open');
  });

  modalClose.addEventListener('click', () => {
    checkoutModal.classList.remove('open');
  });

  modalOverlay.addEventListener('click', () => {
    checkoutModal.classList.remove('open');
  });

  // Checkout Form Submission
  const checkoutForm = document.getElementById('checkout-form');
  checkoutForm.addEventListener('submit', handleCheckoutSubmit);

  // Newsletter Form Submission
  const newsletterForm = document.getElementById('newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = newsletterForm.querySelector('input');
      showToast(`¡Suscrito con éxito! Enviamos tu cupón a: ${emailInput.value}`, 'success');
      emailInput.value = '';
    });
  }
}

// ==========================================================================
// RENDERING DISHES (Filters & Sort Combinations)
// ==========================================================================
function applyFiltersAndSort() {
  // 1. Filter by category
  let filtered = dishes.filter(dish => {
    if (currentCategory === 'all') return true;
    if (currentCategory === 'ofertas') return dish.discount > 0;
    return dish.category === currentCategory;
  });

  // 2. Filter by search query
  if (searchQuery.length > 0) {
    filtered = filtered.filter(dish => {
      return dish.name.toLowerCase().includes(searchQuery) || 
             dish.description.toLowerCase().includes(searchQuery);
    });
  }

  // 3. Apply sorting
  if (currentSort === 'price-asc') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (currentSort === 'price-desc') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (currentSort === 'rating') {
    filtered.sort((a, b) => b.rating - a.rating);
  } else if (currentSort === 'discount') {
    filtered.sort((a, b) => b.discount - a.discount);
  } else {
    // default (by original ID)
    filtered.sort((a, b) => a.id - b.id);
  }

  renderDishes(filtered);
}

function renderDishes(dishesList) {
  const grid = document.getElementById('dishes-grid');
  const resultsCount = document.getElementById('results-count');
  const activeFiltersInfo = document.getElementById('active-filters-info');
  const noResults = document.getElementById('no-results');

  grid.innerHTML = '';
  resultsCount.textContent = dishesList.length;

  if (dishesList.length === 0) {
    grid.classList.add('hidden');
    activeFiltersInfo.classList.add('hidden');
    noResults.classList.remove('hidden');
    return;
  }

  grid.classList.remove('hidden');
  activeFiltersInfo.classList.remove('hidden');
  noResults.classList.add('hidden');

  dishesList.forEach(dish => {
    const card = document.createElement('div');
    card.className = 'food-card';
    card.dataset.id = dish.id;

    // Badges construction
    let badgesHTML = '';
    let categoryName = getCategoryName(dish.category);
    
    badgesHTML += `<span class="card-category">${categoryName}</span>`;
    if (dish.discount > 0) {
      badgesHTML += `<span class="discount-badge">-${dish.discount}%</span>`;
    }

    // Pricing construction
    let pricingHTML = '';
    if (dish.discount > 0) {
      pricingHTML += `
        <span class="original-price">S/. ${dish.originalPrice.toFixed(2)}</span>
        <span class="final-price">S/. ${dish.price.toFixed(2)}</span>
      `;
    } else {
      pricingHTML += `
        <span class="final-price">S/. ${dish.price.toFixed(2)}</span>
      `;
    }

    card.innerHTML = `
      <div class="card-img-wrapper">
        <img src="${dish.image}" alt="${dish.name}" loading="lazy">
        <div class="card-badges">
          ${badgesHTML}
        </div>
      </div>
      <div class="card-content">
        <div class="card-meta">
          <div class="card-rating">
            <i class="fa-solid fa-star"></i>
            <span>${dish.rating.toFixed(1)}</span>
          </div>
          <div class="card-prep">
            <i class="fa-regular fa-clock"></i>
            <span>${dish.prepTime}</span>
          </div>
        </div>
        <h4 class="card-title">${dish.name}</h4>
        <p class="card-desc">${dish.description}</p>
        <div class="card-footer">
          <div class="card-pricing">
            ${pricingHTML}
          </div>
          <button class="add-to-cart-btn" onclick="handleAddToCartClick(${dish.id})" aria-label="Agregar al carrito">
            <i class="fa-solid fa-plus"></i>
          </button>
        </div>
      </div>
    `;

    grid.appendChild(card);
  });
}

function getCategoryName(key) {
  switch(key) {
    case 'entradas': return 'Entrada';
    case 'platos-fuertes': return 'Plato Fuerte';
    case 'postres': return 'Postre';
    case 'bebidas': return 'Bebida';
    default: return 'Gourmet';
  }
}

// ==========================================================================
// SHOPPING CART LOGIC
// ==========================================================================
function loadCartFromStorage() {
  const savedCart = localStorage.getItem('say-cart');
  if (savedCart) {
    try {
      cart = JSON.parse(savedCart);
      updateCartUI();
    } catch (e) {
      cart = [];
    }
  }
}

function saveCartToStorage() {
  localStorage.setItem('say-cart', JSON.stringify(cart));
}

// Exposed click handler for the dynamically generated cards
window.handleAddToCartClick = function(dishId) {
  addToCart(dishId);
};

function addToCart(dishId) {
  const dish = dishes.find(d => d.id === dishId);
  if (!dish) return;

  const existingItem = cart.find(item => item.dishId === dishId);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      dishId: dishId,
      quantity: 1
    });
  }

  saveCartToStorage();
  updateCartUI();
  
  // Show confirmation toast
  showToast(`¡${dish.name} agregado al carrito!`, 'success');
  
  // Small badge animation
  const badge = document.getElementById('cart-count');
  badge.style.animation = 'none';
  // Trigger reflow
  void badge.offsetWidth;
  badge.style.animation = 'badgePop 0.3s ease-out';
}

function updateQuantity(dishId, delta) {
  const item = cart.find(item => item.dishId === dishId);
  if (!item) return;

  item.quantity += delta;

  if (item.quantity <= 0) {
    removeFromCart(dishId);
    return;
  }

  saveCartToStorage();
  updateCartUI();
}

function removeFromCart(dishId) {
  const dish = dishes.find(d => d.id === dishId);
  cart = cart.filter(item => item.dishId !== dishId);
  
  saveCartToStorage();
  updateCartUI();

  if (dish) {
    showToast(`Eliminaste ${dish.name} del carrito`, 'info');
  }
}

function updateCartUI() {
  const container = document.getElementById('cart-items-container');
  const countBadge = document.getElementById('cart-count');
  const checkoutTrigger = document.getElementById('checkout-trigger');
  
  container.innerHTML = '';
  
  let totalCount = 0;
  let subtotal = 0;
  let totalDiscount = 0;

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty-state">
        <i class="fa-solid fa-basket-shopping"></i>
        <p>Tu carrito está vacío</p>
        <p style="font-size:0.8rem; margin-top:0.5rem; opacity:0.7;">¡Elige tus platos favoritos de la carta y añádelos aquí!</p>
      </div>
    `;
    countBadge.textContent = '0';
    checkoutTrigger.disabled = true;
    
    document.getElementById('cart-subtotal').textContent = 'S/. 0.00';
    document.getElementById('cart-discount').textContent = '-S/. 0.00';
    document.getElementById('cart-shipping').textContent = 'S/. 0.00';
    document.getElementById('cart-total').textContent = 'S/. 0.00';
    return;
  }

  checkoutTrigger.disabled = false;

  cart.forEach(item => {
    const dish = dishes.find(d => d.id === item.dishId);
    if (!dish) return;

    totalCount += item.quantity;
    
    // Accumulate sums
    const originalCost = (dish.originalPrice || dish.price) * item.quantity;
    const finalCost = dish.price * item.quantity;
    
    subtotal += originalCost;
    totalDiscount += (originalCost - finalCost);

    const cartItem = document.createElement('div');
    cartItem.className = 'cart-item';
    
    cartItem.innerHTML = `
      <img src="${dish.image}" alt="${dish.name}" class="cart-item-img">
      <div class="cart-item-details">
        <h5 class="cart-item-title">${dish.name}</h5>
        <span class="cart-item-price">S/. ${dish.price.toFixed(2)}</span>
      </div>
      <div class="cart-item-controls">
        <button class="qty-btn" onclick="updateQuantity(${dish.id}, -1)" aria-label="Reducir cantidad">
          <i class="fa-solid fa-minus"></i>
        </button>
        <span class="qty-val">${item.quantity}</span>
        <button class="qty-btn" onclick="updateQuantity(${dish.id}, 1)" aria-label="Aumentar cantidad">
          <i class="fa-solid fa-plus"></i>
        </button>
      </div>
      <button class="cart-item-remove" onclick="removeFromCart(${dish.id})" aria-label="Quitar del carrito">
        <i class="fa-regular fa-trash-can"></i>
      </button>
    `;

    container.appendChild(cartItem);
  });

  countBadge.textContent = totalCount;

  // Shipping logic: Free shipping over S/. 100
  const finalSubtotal = subtotal - totalDiscount;
  const shippingFee = finalSubtotal >= 100 ? 0 : 10.00;
  const grandTotal = finalSubtotal + shippingFee;

  document.getElementById('cart-subtotal').textContent = `S/. ${subtotal.toFixed(2)}`;
  document.getElementById('cart-discount').textContent = `-S/. ${totalDiscount.toFixed(2)}`;
  document.getElementById('cart-shipping').textContent = shippingFee === 0 ? '¡GRATIS!' : `S/. ${shippingFee.toFixed(2)}`;
  document.getElementById('cart-total').textContent = `S/. ${grandTotal.toFixed(2)}`;
}

// Drawer Visibility Helpers
function openCart() {
  document.getElementById('cart-drawer').classList.add('open');
}

function closeCart() {
  document.getElementById('cart-drawer').classList.remove('open');
}

// ==========================================================================
// TOAST NOTIFICATIONS SYSTEM
// ==========================================================================
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let icon = 'fa-circle-check';
  if (type === 'info') icon = 'fa-circle-info';
  if (type === 'error') icon = 'fa-triangle-exclamation';

  toast.innerHTML = `
    <i class="fa-solid ${icon}"></i>
    <span>${message}</span>
  `;
  
  container.appendChild(toast);

  // Set timeout to start fade out
  setTimeout(() => {
    toast.classList.add('toast-out');
    // Remove element after fade transition completes
    toast.addEventListener('animationend', (e) => {
      if (e.animationName === 'toastOut') {
        toast.remove();
      }
    });
  }, 2700);
}

// ==========================================================================
// CHECKOUT & WHATSAPP GENERATOR
// ==========================================================================
function handleCheckoutSubmit(e) {
  e.preventDefault();

  const name = document.getElementById('form-name').value.trim();
  const phone = document.getElementById('form-phone').value.trim();
  const address = document.getElementById('form-address').value.trim();
  const payment = document.getElementById('form-payment').value;
  const notes = document.getElementById('form-notes').value.trim();

  // 1. Calculate values for formatting
  let orderDetailsText = '';
  let subtotal = 0;
  let totalDiscount = 0;

  cart.forEach(item => {
    const dish = dishes.find(d => d.id === item.dishId);
    if (!dish) return;

    const originalCost = (dish.originalPrice || dish.price) * item.quantity;
    const finalCost = dish.price * item.quantity;
    subtotal += originalCost;
    totalDiscount += (originalCost - finalCost);

    orderDetailsText += `• ${item.quantity}x ${dish.name} (S/. ${dish.price.toFixed(2)} c/u)\n`;
  });

  const finalSubtotal = subtotal - totalDiscount;
  const shippingFee = finalSubtotal >= 100 ? 0 : 10.00;
  const grandTotal = finalSubtotal + shippingFee;

  const paymentText = getPaymentMethodLabel(payment);

  // 2. Build WhatsApp Message string
  let message = `*🍳 NUEVO PEDIDO - COMIDAS SAY* 🍳\n\n`;
  message += `👤 *Cliente:* ${name}\n`;
  message += `📞 *WhatsApp:* ${phone}\n`;
  message += `📍 *Dirección de Entrega:* ${address}\n`;
  message += `💵 *Método de Pago:* ${paymentText}\n`;
  
  if (notes.length > 0) {
    message += `📝 *Instrucciones:* ${notes}\n`;
  }
  
  message += `\n📦 *Detalle del Pedido:*\n${orderDetailsText}\n`;
  message += `──────────────────\n`;
  message += `💰 *Subtotal:* S/. ${subtotal.toFixed(2)}\n`;
  if (totalDiscount > 0) {
    message += `🏷️ *Descuento:* -S/. ${totalDiscount.toFixed(2)}\n`;
  }
  message += `🛵 *Envío:* ${shippingFee === 0 ? 'GRATIS' : `S/. ${shippingFee.toFixed(2)}`}\n`;
  message += `💵 *TOTAL A PAGAR:* *S/. ${grandTotal.toFixed(2)}*\n\n`;
  message += `¡Muchas gracias por su preferencia! Quedamos atentos para confirmación del pedido.`;

  // 3. Encode Message
  const encodedText = encodeURIComponent(message);
  
  // Restaurant phone number (mocked for customer checkout)
  // Use a generic customer service WhatsApp API link
  const whatsappNumber = '51900000000'; // Replace with restaurant's real number
  const whatsappUrl = `https://api.whatsapp.com/send?phone=${whatsappNumber}&text=${encodedText}`;

  // 4. Open in new tab / redirect
  window.open(whatsappUrl, '_blank');

  // 5. Clean up cart and form
  cart = [];
  saveCartToStorage();
  updateCartUI();
  
  document.getElementById('checkout-form').reset();
  document.getElementById('checkout-modal').classList.remove('open');
  
  showToast('¡Pedido enviado con éxito a WhatsApp!', 'success');
}

function getPaymentMethodLabel(key) {
  switch (key) {
    case 'efectivo': return 'Efectivo contra entrega';
    case 'yape-plin': return 'Pago móvil (Yape / Plin)';
    case 'transferencia': return 'Transferencia Bancaria';
    case 'tarjeta': return 'Tarjeta de Crédito/Débito al recibir';
    default: return key;
  }
}
