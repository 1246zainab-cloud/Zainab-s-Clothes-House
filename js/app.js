/* ============================================================
   ZAINAB'S CLOTHES HOUSE - Main Application
   Core functionality, navigation, notifications, UI helpers
   ============================================================ */

// ===== DOCUMENT READY =====
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initBackToTop();
    initCartBadge();
    initWishlistBadge();
    initNotification();
    initSearchToggle();
});

// ===== NAVIGATION =====
function initNavigation() {
    const menuToggle = document.querySelector('.menu-toggle');
    const navMenu = document.querySelector('.nav-menu');
    const navOverlay = document.querySelector('.nav-overlay');

    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', () => {
            navMenu.classList.toggle('open');
            if (navOverlay) navOverlay.classList.toggle('active');
            const icon = menuToggle.querySelector('i');
            if (icon) {
                icon.className = navMenu.classList.contains('open') ? 'fas fa-times' : 'fas fa-bars';
            }
        });

        if (navOverlay) {
            navOverlay.addEventListener('click', () => {
                navMenu.classList.remove('open');
                navOverlay.classList.remove('active');
                const icon = menuToggle.querySelector('i');
                if (icon) icon.className = 'fas fa-bars';
            });
        }
    }

    // Highlight active nav link
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('.nav-menu a');
    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === currentPage) {
            link.classList.add('active');
        }
    });

    // Header scroll effect
    const header = document.querySelector('.header');
    if (header) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        });
    }
}

// ===== BACK TO TOP =====
function initBackToTop() {
    const btn = document.querySelector('.back-to-top');
    if (!btn) return;

    window.addEventListener('scroll', () => {
        if (window.scrollY > 400) {
            btn.classList.add('visible');
        } else {
            btn.classList.remove('visible');
        }
    });

    btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// ===== CART BADGE =====
function initCartBadge() {
    updateCartBadge();
}

function updateCartBadge() {
    const badge = document.querySelector('.cart-badge');
    if (badge) {
        const count = Storage.getCartCount();
        badge.textContent = count;
        badge.style.display = count > 0 ? 'flex' : 'none';
    }
}

// ===== WISHLIST BADGE =====
function initWishlistBadge() {
    updateWishlistBadge();
}

function updateWishlistBadge() {
    const badge = document.querySelector('.wishlist-badge');
    if (badge) {
        const count = Storage.getWishlist().length;
        badge.textContent = count;
        badge.style.display = count > 0 ? 'flex' : 'none';
    }
}

// ===== NOTIFICATION SYSTEM =====
function initNotification() {
    // Create notification container if not exists
    if (!document.querySelector('.notification')) {
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.id = 'notification';
        document.body.appendChild(notification);
    }
}

function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    if (!notification) return;

    const icons = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    };

    notification.className = `notification ${type}`;
    notification.innerHTML = `<i class="${icons[type] || icons.info}"></i> ${message}`;
    notification.classList.add('show');

    setTimeout(() => {
        notification.classList.remove('show');
    }, 3500);
}

// ===== SEARCH TOGGLE =====
function initSearchToggle() {
    const searchBtn = document.getElementById('searchToggle');
    const searchBar = document.getElementById('searchBar');

    if (searchBtn && searchBar) {
        searchBtn.addEventListener('click', () => {
            searchBar.classList.toggle('active');
            if (searchBar.classList.contains('active')) {
                searchBar.querySelector('input')?.focus();
            }
        });

        // Close on click outside
        document.addEventListener('click', (e) => {
            if (!searchBtn.contains(e.target) && !searchBar.contains(e.target)) {
                searchBar.classList.remove('active');
            }
        });
    }
}

// ===== PRODUCT HELPERS =====
function formatPrice(price) {
    const settings = Storage.getSettings();
    const currency = settings.currency || 'PKR';
    return `${currency} ${Number(price).toLocaleString()}`;
}

function getDiscountedPrice(product) {
    return product.discountPrice || product.price;
}

function getDiscountPercentage(product) {
    if (!product.discountPrice || product.discountPrice >= product.price) return 0;
    return Math.round(((product.price - product.discountPrice) / product.price) * 100);
}

function getStockStatus(product) {
    if (product.status === 'outofstock' || product.quantity <= 0) {
        return { text: 'Out of Stock', class: 'stock-out' };
    }
    if (product.quantity <= 10) {
        return { text: `Only ${product.quantity} left`, class: 'stock-in' };
    }
    return { text: 'In Stock', class: 'stock-in' };
}

function getCategoryIcon(category) {
    const icons = {
        men: '👔',
        women: '👗',
        kids: '🧸',
        accessories: '👜'
    };
    return icons[category] || '📦';
}

function getCategoryName(category) {
    const names = {
        men: 'Men',
        women: 'Women',
        kids: 'Kids',
        accessories: 'Accessories'
    };
    return names[category] || category;
}

// ===== RENDER PRODUCT CARD =====
function renderProductCard(product) {
    const isInWishlist = Storage.isInWishlist(product.id);
    const status = getStockStatus(product);
    const discount = getDiscountPercentage(product);
    const price = getDiscountedPrice(product);

    let badges = '';
    if (product.newArrival) {
        badges += `<span class="badge-item badge-new">New</span>`;
    }
    if (product.bestSeller) {
        badges += `<span class="badge-item badge-best">Best Seller</span>`;
    }
    if (discount > 0) {
        badges += `<span class="badge-item badge-sale">-${discount}%</span>`;
    }

    return `
        <div class="product-card" data-id="${product.id}">
            <div class="product-badge">${badges}</div>
            <div class="product-image">
                <img class="pi-icon" src="${product.image || 'images/product-01.svg'}" alt="${product.name}">
                <button class="wishlist-btn ${isInWishlist ? 'active' : ''}" 
                        onclick="toggleWishlist('${product.id}')" 
                        title="${isInWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}">
                    <i class="${isInWishlist ? 'fas' : 'far'} fa-heart"></i>
                </button>
                <div class="quick-view" onclick="window.location.href='product-details.html?id=${product.id}'">
                    <i class="fas fa-eye"></i> Quick View
                </div>
            </div>
            <div class="product-info">
                <div class="product-category">${getCategoryName(product.category)}</div>
                <h3 class="product-name">
                    <a href="product-details.html?id=${product.id}">${product.name}</a>
                </h3>
                <div class="product-rating">
                    ${renderStars(product.rating)}
                    <span>(${product.reviews || 0})</span>
                </div>
                <span class="stock-status ${status.class}">${status.text}</span>
                <div class="product-price">
                    <span class="current">${formatPrice(price)}</span>
                    ${discount > 0 ? `<span class="original">${formatPrice(product.price)}</span>` : ''}
                    ${discount > 0 ? `<span class="discount">-${discount}%</span>` : ''}
                </div>
                <div class="product-actions">
                    <button class="add-to-cart" onclick="addToCartHandler('${product.id}')">
                        <i class="fas fa-shopping-cart"></i> Add to Cart
                    </button>
                    <button class="buy-now" onclick="buyNowHandler('${product.id}')">
                        <i class="fas fa-bolt"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

// ===== RENDER STARS =====
function renderStars(rating) {
    let stars = '';
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
        if (i < full) {
            stars += '<i class="fas fa-star"></i>';
        } else if (i === full && half) {
            stars += '<i class="fas fa-star-half-alt"></i>';
        } else {
            stars += '<i class="far fa-star"></i>';
        }
    }
    return stars;
}

// ===== WISHLIST TOGGLE =====
function toggleWishlist(productId) {
    const isInWishlist = Storage.isInWishlist(productId);

    if (isInWishlist) {
        Storage.removeFromWishlist(productId);
        showNotification('Removed from Wishlist', 'info');
    } else {
        Storage.addToWishlist(productId);
        showNotification('Added to Wishlist!', 'success');
    }

    updateWishlistBadge();

    // Update all wishlist buttons for this product
    document.querySelectorAll(`.wishlist-btn[onclick*="${productId}"]`).forEach(btn => {
        btn.classList.toggle('active');
        const icon = btn.querySelector('i');
        if (icon) {
            icon.className = Storage.isInWishlist(productId) ? 'fas fa-heart' : 'far fa-heart';
        }
    });
}

// ===== ADD TO CART HANDLER =====
function addToCartHandler(productId, size = null, color = null, quantity = 1) {
    const product = Storage.getProductById(productId);
    if (!product) {
        showNotification('Product not found!', 'error');
        return;
    }

    if (product.status === 'outofstock' || product.quantity <= 0) {
        showNotification('Sorry, this product is out of stock!', 'error');
        return;
    }

    // If on product details page, get selected values
    if (!size) {
        const sizeSelect = document.getElementById('sizeSelect');
        if (sizeSelect) size = sizeSelect.value;
    }
    if (!color) {
        const colorSelect = document.getElementById('colorSelect');
        if (colorSelect) color = colorSelect.value;
    }
    if (!size) size = product.sizes[0] || 'One Size';
    if (!color) color = product.colors[0] || 'Default';

    const price = getDiscountedPrice(product);

    Storage.addToCart({
        productId: product.id,
        name: product.name,
        image: product.image,
        size: size,
        color: color,
        quantity: quantity,
        price: price,
        category: product.category
    });

    updateCartBadge();
    showNotification(`${product.name} added to cart!`, 'success');
}

// ===== BUY NOW HANDLER =====
function buyNowHandler(productId) {
    addToCartHandler(productId);
    setTimeout(() => {
        window.location.href = 'checkout.html';
    }, 500);
}

// ===== FORM VALIDATION =====
function validateForm(formElement) {
    let isValid = true;
    const inputs = formElement.querySelectorAll('input[required], select[required], textarea[required]');

    inputs.forEach(input => {
        const formGroup = input.closest('.form-group');
        const errorText = formGroup ? formGroup.querySelector('.error-text') : null;

        if (!input.value.trim()) {
            isValid = false;
            if (formGroup) formGroup.classList.add('error');
        } else {
            if (formGroup) formGroup.classList.remove('error');
        }

        // Email validation
        if (input.type === 'email' && input.value.trim()) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(input.value.trim())) {
                isValid = false;
                if (formGroup) formGroup.classList.add('error');
            }
        }
    });

    return isValid;
}

// ===== DEBOUNCE =====
function debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ===== ADMIN SESSION =====
function checkAdminAuth() {
    const isLoggedIn = sessionStorage.getItem('zch_admin_logged_in');
    if (!isLoggedIn) {
        window.location.href = 'admin.html';
        return false;
    }
    return true;
}

function adminLogout() {
    sessionStorage.removeItem('zch_admin_logged_in');
    showNotification('Logged out successfully', 'info');
    window.location.href = 'admin.html';
}
