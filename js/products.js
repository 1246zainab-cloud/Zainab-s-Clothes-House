/* ============================================================
   ZAINAB'S CLOTHES HOUSE - Products Page
   Product listing, filtering, searching, and details
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
    loadProductsPage();
    initProductSearch();
    initCategoryFilters();
    initPriceRangeFilter();
});

// ===== LOAD PRODUCTS PAGE =====
function loadProductsPage() {
    const container = document.getElementById('productsContainer');
    if (!container) return;

    const products = Storage.getProducts();
    const category = getUrlParameter('category');
    const search = getUrlParameter('search');

    let filtered = [...products];

    if (category && category !== 'all') {
        filtered = filtered.filter(p => p.category === category);
        // Update active filter button
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.category === category);
        });
    }

    if (search) {
        filtered = filtered.filter(p =>
            p.name.toLowerCase().includes(search.toLowerCase()) ||
            p.brand.toLowerCase().includes(search.toLowerCase()) ||
            p.description.toLowerCase().includes(search.toLowerCase())
        );
        document.getElementById('searchInput').value = search;
    }

    renderProducts(filtered, container);
}

// ===== RENDER PRODUCTS =====
function renderProducts(products, container) {
    if (!container) return;

    if (products.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <div class="empty-icon">📦</div>
                <h3>No Products Found</h3>
                <p>Try adjusting your search or filter criteria</p>
                <button class="btn btn-outline" onclick="resetFilters()">
                    <i class="fas fa-redo"></i> Reset Filters
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = products.map(product => renderProductCard(product)).join('');
}

// ===== SEARCH =====
function initProductSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');

    if (searchInput) {
        searchInput.addEventListener('input', debounce(() => {
            filterProducts();
        }, 300));
    }

    if (searchBtn) {
        searchBtn.addEventListener('click', filterProducts);
    }
}

// ===== CATEGORY FILTERS =====
function initCategoryFilters() {
    const filterBtns = document.querySelectorAll('.filter-btn');

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterProducts();
        });
    });
}

// ===== PRICE RANGE =====
function initPriceRangeFilter() {
    const priceRange = document.getElementById('priceRange');
    const priceValue = document.getElementById('priceValue');

    if (priceRange && priceValue) {
        priceRange.addEventListener('input', () => {
            priceValue.textContent = formatPrice(priceRange.value);
            filterProducts();
        });
    }
}

// ===== FILTER PRODUCTS =====
function filterProducts() {
    const container = document.getElementById('productsContainer');
    if (!container) return;

    const products = Storage.getProducts();
    const searchTerm = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const activeCategory = document.querySelector('.filter-btn.active')?.dataset?.category || 'all';
    const maxPrice = parseInt(document.getElementById('priceRange')?.value) || Infinity;

    const filtered = products.filter(product => {
        // Category filter
        if (activeCategory !== 'all' && product.category !== activeCategory) return false;

        // Search filter
        if (searchTerm) {
            const matchesSearch =
                product.name.toLowerCase().includes(searchTerm) ||
                product.brand.toLowerCase().includes(searchTerm) ||
                product.description.toLowerCase().includes(searchTerm) ||
                getCategoryName(product.category).toLowerCase().includes(searchTerm);
            if (!matchesSearch) return false;
        }

        // Price filter
        const price = getDiscountedPrice(product);
        if (price > maxPrice) return false;

        return true;
    });

    renderProducts(filtered, container);
}

// ===== RESET FILTERS =====
function resetFilters() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.category === 'all') btn.classList.add('active');
    });

    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.value = '';

    const priceRange = document.getElementById('priceRange');
    const priceValue = document.getElementById('priceValue');
    if (priceRange && priceValue) {
        priceRange.value = priceRange.max;
        priceValue.textContent = formatPrice(priceRange.max);
    }

    filterProducts();
}

// ===== LOAD PRODUCT DETAILS =====
function loadProductDetails() {
    const productId = getUrlParameter('id');
    const container = document.getElementById('productDetailContainer');

    if (!container || !productId) {
        if (container) {
            container.innerHTML = '<div class="empty-state"><h3>Product not found</h3></div>';
        }
        return;
    }

    const product = Storage.getProductById(productId);
    if (!product) {
        container.innerHTML = '<div class="empty-state"><h3>Product not found</h3></div>';
        return;
    }

    renderProductDetails(product, container);
}

// ===== RENDER PRODUCT DETAILS =====
function renderProductDetails(product, container) {
    const discount = getDiscountPercentage(product);
    const price = getDiscountedPrice(product);
    const status = getStockStatus(product);
    const isInWishlist = Storage.isInWishlist(product.id);

    container.innerHTML = `
        <div class="product-details">
            <div class="product-gallery">
                <div class="main-image">
                    <img class="gallery-icon" src="${product.image || 'images/product-01.svg'}" alt="${product.name}">
                </div>
                <div class="gallery-thumbs">
                    ${product.images.map(img => `
                        <div class="thumb-item">
                            <img src="${img}" alt="${product.name}">
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <div class="product-info-detailed">
                <div class="product-category">${getCategoryName(product.category)}</div>
                <h1 class="product-title">${product.name}</h1>
                
                <div class="product-meta">
                    <div class="product-rating">
                        ${renderStars(product.rating)}
                        <span>${product.rating} (${product.reviews} reviews)</span>
                    </div>
                    <span class="product-brand">Brand: <strong>${product.brand}</strong></span>
                </div>
                
                <div class="product-pricing">
                    <span class="current-price">${formatPrice(price)}</span>
                    ${discount > 0 ? `<span class="original-price">${formatPrice(product.price)}</span>` : ''}
                    ${discount > 0 ? `<span class="discount-badge">-${discount}% OFF</span>` : ''}
                </div>
                
                <p class="product-description">${product.description}</p>
                
                <span class="stock-status ${status.class}" style="display:inline-block;margin-bottom:20px;">${status.text}</span>
                
                <div class="product-selectors">
                    ${product.sizes.length > 0 ? `
                    <div class="selector-group">
                        <label>Size:</label>
                        <div class="size-options">
                            ${product.sizes.map(s => `
                                <button class="size-btn ${s === product.sizes[0] ? 'active' : ''}" 
                                        onclick="selectOption(this, 'size')">${s}</button>
                            `).join('')}
                        </div>
                    </div>
                    ` : ''}
                    
                    ${product.colors.length > 0 ? `
                    <div class="selector-group">
                        <label>Color:</label>
                        <div class="color-options">
                            ${product.colors.map(c => `
                                <button class="color-btn ${c === product.colors[0] ? 'active' : ''}" 
                                        onclick="selectOption(this, 'color')" 
                                        data-color="${c}">
                                    <span class="color-swatch" style="background:${getColorHex(c)}"></span>
                                    ${c}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                    ` : ''}
                    
                    <div class="selector-group">
                        <label>Quantity:</label>
                        <div class="quantity-selector">
                            <button onclick="changeQty(-1)">−</button>
                            <input type="number" id="qtyInput" value="1" min="1" max="${product.quantity}" readonly>
                            <button onclick="changeQty(1)">+</button>
                        </div>
                    </div>
                </div>
                
                <div class="product-actions-detailed">
                    <button class="btn btn-primary btn-lg" onclick="addToCartFromDetails('${product.id}')">
                        <i class="fas fa-shopping-cart"></i> Add to Cart
                    </button>
                    <button class="btn btn-gold btn-lg" onclick="buyNowFromDetails('${product.id}')">
                        <i class="fas fa-bolt"></i> Buy Now
                    </button>
                    <button class="btn btn-outline btn-lg wishlist-btn-detail ${isInWishlist ? 'active' : ''}" 
                            onclick="toggleWishlist('${product.id}')">
                        <i class="${isInWishlist ? 'fas' : 'far'} fa-heart"></i>
                    </button>
                </div>
                
                <div class="product-extra">
                    <div class="extra-item">
                        <i class="fas fa-truck"></i>
                        <span>Free shipping on orders over ${formatPrice(Storage.getSettings().freeShippingThreshold)}</span>
                    </div>
                    <div class="extra-item">
                        <i class="fas fa-undo"></i>
                        <span>7-day easy returns</span>
                    </div>
                    <div class="extra-item">
                        <i class="fas fa-shield-alt"></i>
                        <span>Secure checkout</span>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Reviews Section -->
        <div class="reviews-section">
            <h3>Customer Reviews (${product.reviews || 0})</h3>
            <div id="reviewsContainer">
                ${renderProductReviews(product.id)}
            </div>
        </div>
    `;
}

// ===== SELECT OPTION =====
function selectOption(btn, type) {
    const parent = btn.closest('.selector-group');
    if (parent) {
        parent.querySelectorAll(`.${type}-btn`).forEach(b => b.classList.remove('active'));
    }
    btn.classList.add('active');
}

// ===== QUANTITY =====
function changeQty(delta) {
    const input = document.getElementById('qtyInput');
    if (!input) return;
    let val = parseInt(input.value) || 1;
    val = Math.max(1, val + delta);
    const max = parseInt(input.max) || 999;
    if (val <= max) {
        input.value = val;
    }
}

// ===== ADD TO CART FROM DETAILS =====
function addToCartFromDetails(productId) {
    const sizeBtn = document.querySelector('.size-btn.active');
    const colorBtn = document.querySelector('.color-btn.active');
    const qtyInput = document.getElementById('qtyInput');

    const size = sizeBtn ? sizeBtn.textContent.trim() : null;
    const color = colorBtn ? colorBtn.dataset.color : null;
    const qty = qtyInput ? parseInt(qtyInput.value) : 1;

    addToCartHandler(productId, size, color, qty);
}

// ===== BUY NOW FROM DETAILS =====
function buyNowFromDetails(productId) {
    addToCartFromDetails(productId);
    setTimeout(() => {
        window.location.href = 'checkout.html';
    }, 500);
}

// ===== RENDER REVIEWS =====
function renderProductReviews(productId) {
    const reviews = Storage.getReviewsByProduct(productId);

    if (reviews.length === 0) {
        return `
            <div class="empty-state" style="padding:30px;">
                <p>No reviews yet. Be the first to review this product!</p>
            </div>
        `;
    }

    return reviews.map(review => `
        <div class="review-card">
            <div class="review-header">
                <div class="review-avatar">${review.name.charAt(0).toUpperCase()}</div>
                <div>
                    <strong>${review.name}</strong>
                    <div class="review-stars">${renderStars(review.rating)}</div>
                </div>
                <span class="review-date">${new Date(review.date).toLocaleDateString()}</span>
            </div>
            <p class="review-text">${review.comment}</p>
        </div>
    `).join('');
}

// ===== COLOR TO HEX =====
function getColorHex(color) {
    const colors = {
        'White': '#FFFFFF',
        'Black': '#000000',
        'Blue': '#2196F3',
        'Red': '#F44336',
        'Green': '#4CAF50',
        'Gold': '#C9A94E',
        'Pink': '#E91E63',
        'Gray': '#9E9E9E',
        'Navy': '#1A237E',
        'Brown': '#795548',
        'Tan': '#D2B48C',
        'Beige': '#F5F5DC',
        'Floral': '#FF80AB',
        'Yellow': '#FFEB3B',
        'Purple': '#9C27B0'
    };
    return colors[color] || '#CCCCCC';
}

// ===== URL PARAMETER HELPER =====
function getUrlParameter(name) {
    const url = new URL(window.location.href);
    return url.searchParams.get(name) || null;
}
