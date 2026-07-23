/* ============================================================
   ZAINAB'S CLOTHES HOUSE - Shopping Cart
   Cart display, management, and calculations
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
    loadCartPage();
    initCartActions();
});

// ===== LOAD CART PAGE =====
function loadCartPage() {
    const container = document.getElementById('cartContainer');
    if (!container) return;

    const cart = Storage.getCart();

    if (cart.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🛒</div>
                <h3>Your Cart is Empty</h3>
                <p>Looks like you haven't added any products to your cart yet.</p>
                <a href="products.html" class="btn btn-primary">
                    <i class="fas fa-shopping-bag"></i> Continue Shopping
                </a>
            </div>
        `;
        document.getElementById('cartSummary')?.classList.add('hidden');
        return;
    }

    renderCartItems(cart);
    updateCartSummary();
}

// ===== RENDER CART ITEMS =====
function renderCartItems(cart) {
    const container = document.getElementById('cartContainer');
    if (!container) return;

    container.innerHTML = cart.map(item => `
        <div class="cart-item" data-cart-id="${item.cartId}">
            <div class="cart-item-image">
                <img class="cart-img-icon" src="${item.image || 'images/product-01.svg'}" alt="${item.name}">
            </div>
            <div class="cart-item-info">
                <h4 class="cart-item-name">${item.name}</h4>
                <div class="cart-item-meta">
                    <span class="cart-item-size">Size: <strong>${item.size}</strong></span>
                    <span class="cart-item-color">Color: <strong>${item.color}</strong>
                        <span class="color-dot" style="background:${getColorHex(item.color)}"></span>
                    </span>
                </div>
                <div class="cart-item-price">${formatPrice(item.price)}</div>
            </div>
            <div class="cart-item-quantity">
                <button class="qty-btn" onclick="updateCartQty('${item.cartId}', -1)">
                    <i class="fas fa-minus"></i>
                </button>
                <input type="number" class="qty-input" value="${item.quantity}" min="1" 
                       onchange="updateCartQtyDirect('${item.cartId}', this.value)" readonly>
                <button class="qty-btn" onclick="updateCartQty('${item.cartId}', 1)">
                    <i class="fas fa-plus"></i>
                </button>
            </div>
            <div class="cart-item-total">
                ${formatPrice(item.price * item.quantity)}
            </div>
            <button class="cart-item-remove" onclick="removeCartItem('${item.cartId}')" title="Remove">
                <i class="fas fa-trash-alt"></i>
            </button>
        </div>
    `).join('');
}

// ===== UPDATE CART QUANTITY =====
function updateCartQty(cartId, delta) {
    const cart = Storage.getCart();
    const item = cart.find(i => i.cartId === cartId);
    if (!item) return;

    const newQty = Math.max(1, item.quantity + delta);
    Storage.updateCartItem(cartId, { quantity: newQty });
    loadCartPage();
    updateCartBadge();
}

function updateCartQtyDirect(cartId, value) {
    const qty = Math.max(1, parseInt(value) || 1);
    Storage.updateCartItem(cartId, { quantity: qty });
    loadCartPage();
    updateCartBadge();
}

// ===== REMOVE CART ITEM =====
function removeCartItem(cartId) {
    Storage.removeFromCart(cartId);
    loadCartPage();
    updateCartBadge();
    showNotification('Item removed from cart', 'info');
}

// ===== UPDATE CART SUMMARY =====
function updateCartSummary() {
    const cart = Storage.getCart();
    const settings = Storage.getSettings();

    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    const itemCount = cart.reduce((count, item) => count + item.quantity, 0);

    const subtotalEl = document.getElementById('cartSubtotal');
    const countEl = document.getElementById('cartCount');

    if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
    if (countEl) countEl.textContent = `${itemCount} item${itemCount !== 1 ? 's' : ''}`;

    // Show/hide summary
    const summary = document.getElementById('cartSummary');
    if (summary) {
        summary.classList.toggle('hidden', cart.length === 0);
    }
}

// ===== INIT CART ACTIONS =====
function initCartActions() {
    // Continue shopping button
    const continueBtn = document.getElementById('continueShopping');
    if (continueBtn) {
        continueBtn.addEventListener('click', () => {
            window.location.href = 'products.html';
        });
    }

    // Checkout button
    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => {
            const cart = Storage.getCart();
            if (cart.length === 0) {
                showNotification('Your cart is empty!', 'warning');
                return;
            }
            window.location.href = 'checkout.html';
        });
    }

    // Clear cart button
    const clearBtn = document.getElementById('clearCart');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to clear your cart?')) {
                Storage.clearCart();
                loadCartPage();
                updateCartBadge();
                showNotification('Cart cleared', 'info');
            }
        });
    }
}

// ===== LOAD WISHLIST PAGE =====
function loadWishlistPage() {
    const container = document.getElementById('wishlistContainer');
    if (!container) return;

    const wishlistIds = Storage.getWishlist();
    const products = Storage.getProducts();
    const wishlistProducts = products.filter(p => wishlistIds.includes(p.id));

    if (wishlistProducts.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">💖</div>
                <h3>Your Wishlist is Empty</h3>
                <p>Save your favorite items to your wishlist!</p>
                <a href="products.html" class="btn btn-primary">
                    <i class="fas fa-shopping-bag"></i> Browse Products
                </a>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="wishlist-grid">
            ${wishlistProducts.map(product => renderWishlistItem(product)).join('')}
        </div>
    `;
}

// ===== RENDER WISHLIST ITEM =====
function renderWishlistItem(product) {
    const price = getDiscountedPrice(product);
    const discount = getDiscountPercentage(product);
    const status = getStockStatus(product);
    const isInCart = Storage.getCart().some(i => i.productId === product.id);

    return `
        <div class="wishlist-item" data-id="${product.id}">
            <button class="wishlist-remove" onclick="removeFromWishlist('${product.id}')">
                <i class="fas fa-times"></i>
            </button>
            <div class="wishlist-image">
                <img class="wishlist-icon" src="${product.image || 'images/product-01.svg'}" alt="${product.name}">
            </div>
            <div class="wishlist-info">
                <div class="wishlist-category">${getCategoryName(product.category)}</div>
                <h4><a href="product-details.html?id=${product.id}">${product.name}</a></h4>
                <div class="wishlist-price">
                    <span class="current">${formatPrice(price)}</span>
                    ${discount > 0 ? `<span class="original">${formatPrice(product.price)}</span>` : ''}
                </div>
                <span class="stock-status ${status.class}">${status.text}</span>
                <button class="btn btn-primary btn-sm" onclick="moveToCart('${product.id}')" ${status.class === 'stock-out' ? 'disabled' : ''}>
                    <i class="fas fa-shopping-cart"></i> ${isInCart ? 'Already in Cart' : 'Move to Cart'}
                </button>
            </div>
        </div>
    `;
}

// ===== MOVE TO CART =====
function moveToCart(productId) {
    const product = Storage.getProductById(productId);
    if (!product) return;

    if (product.status === 'outofstock' || product.quantity <= 0) {
        showNotification('Product is out of stock!', 'error');
        return;
    }

    addToCartHandler(productId);
    Storage.removeFromWishlist(productId);
    updateWishlistBadge();
    loadWishlistPage();
}

// ===== REMOVE FROM WISHLIST =====
function removeFromWishlist(productId) {
    Storage.removeFromWishlist(productId);
    updateWishlistBadge();
    loadWishlistPage();
    showNotification('Removed from Wishlist', 'info');
}
