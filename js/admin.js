/* ============================================================
   ZAINAB'S CLOTHES HOUSE - Admin Dashboard
   Complete admin panel: products, orders, customers, analytics
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
    // Check which admin page we're on
    const page = window.location.pathname.split('/').pop();

    if (page === 'admin.html') {
        initAdminLogin();
    } else {
        // Protected pages
        if (!checkAdminAuth()) return;
        initAdminSidebar();
        initAdminTopbar();

        if (page === 'dashboard.html') {
            initDashboard();
        }
    }
});

// ===== ADMIN LOGIN =====
function initAdminLogin() {
    const form = document.getElementById('adminLoginForm');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const email = document.getElementById('adminEmail').value;
        const password = document.getElementById('adminPassword').value;
        const remember = document.getElementById('rememberMe')?.checked;

        if (!email || !password) {
            showNotification('Please enter email and password', 'warning');
            return;
        }

        if (Storage.validateAdmin(email, password)) {
            sessionStorage.setItem('zch_admin_logged_in', 'true');
            if (remember) {
                localStorage.setItem('zch_admin_remember', 'true');
            }
            showNotification('Welcome back, Admin!', 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 500);
        } else {
            showNotification('Invalid email or password!', 'error');
        }
    });
}

// ===== ADMIN SIDEBAR =====
function initAdminSidebar() {
    const toggle = document.querySelector('.sidebar-toggle');
    const sidebar = document.querySelector('.admin-sidebar');
    const overlay = document.querySelector('.sidebar-overlay');

    if (toggle && sidebar) {
        toggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            if (overlay) overlay.classList.toggle('active');
        });
    }

    if (overlay) {
        overlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
            overlay.classList.remove('active');
        });
    }

    // Highlight active link
    const currentPage = window.location.pathname.split('/').pop();
    document.querySelectorAll('.sidebar-menu a').forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });
}

// ===== ADMIN TOPBAR =====
function initAdminTopbar() {
    const logoutBtn = document.getElementById('adminLogout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            adminLogout();
        });
    }
}

// ===== DASHBOARD INIT =====
function initDashboard() {
    loadDashboardStats();
    loadRecentOrders();
    loadTopProducts();
    loadSalesChart();
    loadRecentActivity();
}

// ===== LOAD DASHBOARD STATS =====
function loadDashboardStats() {
    const orders = Storage.getOrders();
    const products = Storage.getProducts();
    const customers = Storage.getCustomers();
    const settings = Storage.getSettings();

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    const yearAgo = new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000);

    // Calculate sales
    let totalSales = 0;
    let todaySales = 0;
    let weeklySales = 0;
    let monthlySales = 0;
    let yearlySales = 0;
    let pendingOrders = 0;
    let completedOrders = 0;
    let cancelledOrders = 0;

    orders.forEach(order => {
        const orderDate = new Date(order.orderDate);
        totalSales += order.total || 0;

        if (orderDate >= today) todaySales += order.total || 0;
        if (orderDate >= weekAgo) weeklySales += order.total || 0;
        if (orderDate >= monthAgo) monthlySales += order.total || 0;
        if (orderDate >= yearAgo) yearlySales += order.total || 0;

        if (order.status === 'pending') pendingOrders++;
        if (order.status === 'delivered') completedOrders++;
        if (order.status === 'cancelled') cancelledOrders++;
    });

    // Update stat cards
    setStatValue('totalSales', formatPrice(totalSales));
    setStatValue('todaySales', formatPrice(todaySales));
    setStatValue('weeklySales', formatPrice(weeklySales));
    setStatValue('monthlySales', formatPrice(monthlySales));
    setStatValue('totalOrders', orders.length);
    setStatValue('pendingOrders', pendingOrders);
    setStatValue('completedOrders', completedOrders);
    setStatValue('cancelledOrders', cancelledOrders);
    setStatValue('totalProducts', products.length);
    setStatValue('totalCustomers', customers.length);
    setStatValue('lowStock', products.filter(p => p.quantity <= 10 && p.quantity > 0).length);
    setStatValue('outOfStock', products.filter(p => p.status === 'outofstock' || p.quantity <= 0).length);
}

function setStatValue(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

// ===== LOAD RECENT ORDERS =====
function loadRecentOrders() {
    const container = document.getElementById('recentOrdersTable');
    if (!container) return;

    const orders = Storage.getOrders().sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate)).slice(0, 10);

    if (orders.length === 0) {
        container.innerHTML = '<tr><td colspan="6" class="empty-cell">No orders yet</td></tr>';
        return;
    }

    container.innerHTML = orders.map(order => {
        const statusClass = order.status === 'delivered' ? 'delivered' :
            order.status === 'cancelled' ? 'cancelled' :
                order.status === 'shipped' ? 'shipped' :
                    order.status === 'processing' ? 'processing' : 'pending';

        return `
            <tr>
                <td><strong>${order.id}</strong></td>
                <td>${order.customer?.name || 'Guest'}</td>
                <td>${new Date(order.orderDate).toLocaleDateString()}</td>
                <td>${formatPrice(order.total || 0)}</td>
                <td><span class="status-badge ${statusClass}">${order.status}</span></td>
                <td>
                    <div class="table-actions-btn">
                        <button class="btn-view" onclick="viewOrderDetails('${order.id}')" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-edit" onclick="updateOrderStatus('${order.id}')" title="Update Status">
                            <i class="fas fa-edit"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// ===== VIEW ORDER DETAILS =====
function viewOrderDetails(orderId) {
    const order = Storage.getOrders().find(o => o.id === orderId);
    if (!order) return;

    // Create modal content
    const modal = document.createElement('div');
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
        <div class="modal" style="max-width:600px;">
            <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                <i class="fas fa-times"></i>
            </button>
            <h3 style="margin-bottom:20px;">Order #${order.id}</h3>
            <div style="margin-bottom:15px;">
                <p><strong>Customer:</strong> ${order.customer?.name || 'Guest'}</p>
                <p><strong>Email:</strong> ${order.customer?.email || 'N/A'}</p>
                <p><strong>Phone:</strong> ${order.customer?.phone || 'N/A'}</p>
                <p><strong>Address:</strong> ${order.customer?.address || 'N/A'}, ${order.customer?.city || 'N/A'}</p>
                <p><strong>Status:</strong> <span class="status-badge ${order.status}">${order.status}</span></p>
            </div>
            <h4 style="margin-bottom:10px;">Items</h4>
            ${order.items.map(item => `
                <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--gray-100);">
                    <span>${item.name} (${item.size} / ${item.color}) × ${item.quantity}</span>
                    <span>${formatPrice(item.price * item.quantity)}</span>
                </div>
            `).join('')}
            <div style="margin-top:15px;border-top:2px solid var(--primary-gold);padding-top:15px;">
                <p><strong>Subtotal:</strong> ${formatPrice(order.subtotal)}</p>
                <p><strong>Shipping:</strong> ${order.shipping === 0 ? 'FREE' : formatPrice(order.shipping)}</p>
                <p><strong>Tax:</strong> ${formatPrice(order.tax)}</p>
                <p><strong>Discount:</strong> ${order.discount > 0 ? '-' : ''}${formatPrice(order.discount)}</p>
                <p style="font-size:1.2rem;"><strong>Total:</strong> ${formatPrice(order.total)}</p>
            </div>
            <div style="margin-top:15px;display:flex;gap:10px;flex-wrap:wrap;">
                <p><strong>Payment:</strong> ${order.paymentMethod}</p>
                <p><strong>Shipping:</strong> ${order.shippingMethod}</p>
                <p><strong>Est. Delivery:</strong> ${order.estimatedDelivery || 'N/A'}</p>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

// ===== UPDATE ORDER STATUS =====
function updateOrderStatus(orderId) {
    const order = Storage.getOrders().find(o => o.id === orderId);
    if (!order) return;

    const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    const currentIndex = statuses.indexOf(order.status);

    const modal = document.createElement('div');
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
        <div class="modal" style="max-width:400px;">
            <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                <i class="fas fa-times"></i>
            </button>
            <h3 style="margin-bottom:20px;">Update Order #${orderId}</h3>
            <div class="form-group">
                <label>Current Status: <strong>${order.status}</strong></label>
                <select id="newStatus" style="width:100%;padding:10px;border-radius:6px;border:1px solid var(--gray-200);margin-top:8px;">
                    ${statuses.map((status, i) => `
                        <option value="${status}" ${i === currentIndex ? 'selected' : ''}>${status.charAt(0).toUpperCase() + status.slice(1)}</option>
                    `).join('')}
                </select>
            </div>
            <div style="display:flex;gap:10px;margin-top:20px;">
                <button class="btn btn-primary" onclick="confirmStatusUpdate('${orderId}')">
                    <i class="fas fa-check"></i> Update
                </button>
                <button class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">
                    Cancel
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

function confirmStatusUpdate(orderId) {
    const select = document.getElementById('newStatus');
    if (!select) return;

    const newStatus = select.value;
    Storage.updateOrderStatus(orderId, newStatus);

    showNotification(`Order #${orderId} updated to ${newStatus}`, 'success');
    document.querySelector('.modal-overlay')?.remove();
    initDashboard(); // Reload dashboard
}

// ===== LOAD TOP PRODUCTS =====
function loadTopProducts() {
    const container = document.getElementById('topProductsTable');
    if (!container) return;

    const products = Storage.getProducts().sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 5);

    if (products.length === 0) {
        container.innerHTML = '<tr><td colspan="5" class="empty-cell">No products added yet</td></tr>';
        return;
    }

    container.innerHTML = products.map(product => {
        const statusClass = product.status === 'available' && product.quantity > 0 ? 'available' : 'outofstock';

        return `
            <tr>
                <td>
                    <div class="product-cell">
                        <img class="product-thumb" src="${product.image || 'images/product-01.svg'}" alt="${product.name}">
                        <div class="product-info">
                            <div class="name">${product.name}</div>
                            <div class="sku">${product.brand}</div>
                        </div>
                    </div>
                </td>
                <td>${getCategoryName(product.category)}</td>
                <td>${formatPrice(getDiscountedPrice(product))}</td>
                <td>${product.quantity}</td>
                <td><span class="status-badge ${statusClass}">${product.quantity > 0 ? 'Available' : 'Out of Stock'}</span></td>
            </tr>
        `;
    }).join('');
}

// ===== SALES CHART =====
function loadSalesChart() {
    const container = document.getElementById('salesChart');
    if (!container) return;

    const orders = Storage.getOrders();
    const today = new Date();
    const days = [];
    const data = [];

    // Last 12 months
    for (let i = 11; i >= 0; i--) {
        const month = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const monthName = month.toLocaleDateString('en-US', { month: 'short' });
        days.push(monthName);

        const monthEnd = new Date(today.getFullYear(), today.getMonth() - i + 1, 0);
        const monthOrders = orders.filter(o => {
            const d = new Date(o.orderDate);
            return d >= month && d <= monthEnd;
        });

        const total = monthOrders.reduce((sum, o) => sum + (o.total || 0), 0);
        data.push(total);
    }

    const maxData = Math.max(...data, 1);

    container.innerHTML = data.map((value, index) => {
        const height = (value / maxData) * 100;
        return `
            <div class="chart-bar" style="height:${Math.max(20, height)}%;background:linear-gradient(to top, var(--primary-gold), var(--primary-gold-light));" 
                 title="${days[index]}: ${formatPrice(value)}">
                <span style="position:absolute;bottom:100%;left:50%;transform:translateX(-50%);font-size:0.7rem;white-space:nowrap;margin-bottom:5px;color:var(--gray-500);">
                    ${days[index]}
                </span>
            </div>
        `;
    }).join('');
}

// ===== RECENT ACTIVITY =====
function loadRecentActivity() {
    const container = document.getElementById('recentActivity');
    if (!container) return;

    const orders = Storage.getOrders().sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate)).slice(0, 8);

    if (orders.length === 0) {
        container.innerHTML = '<div class="activity-item" style="justify-content:center;padding:30px;">No recent activity</div>';
        return;
    }

    container.innerHTML = orders.map(order => {
        const dotColor = order.status === 'delivered' ? 'green' :
            order.status === 'cancelled' ? 'red' :
                order.status === 'processing' ? 'blue' : 'gold';

        const actionText = order.status === 'pending' ? 'placed a new order' :
            order.status === 'processing' ? 'started processing order' :
                order.status === 'shipped' ? 'shipped order' :
                    order.status === 'delivered' ? 'delivered order' :
                        order.status === 'cancelled' ? 'cancelled order' : 'updated order';

        return `
            <div class="activity-item">
                <div class="activity-dot ${dotColor}"></div>
                <div class="activity-content">
                    <p><strong>${order.customer?.name || 'Guest'}</strong> ${actionText} <strong>#${order.id}</strong></p>
                    <span class="time">${timeAgo(new Date(order.orderDate))}</span>
                </div>
            </div>
        `;
    }).join('');
}

function timeAgo(date) {
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 2592000) return `${Math.floor(seconds / 86400)}d ago`;
    return date.toLocaleDateString();
}

// ===== PRODUCT MANAGEMENT (for admin) =====
function loadAdminProducts() {
    const container = document.getElementById('adminProductsTable');
    if (!container) return;

    const products = Storage.getProducts();
    const searchTerm = document.getElementById('productSearch')?.value?.toLowerCase() || '';
    const categoryFilter = document.getElementById('categoryFilter')?.value || 'all';

    let filtered = [...products];

    if (searchTerm) {
        filtered = filtered.filter(p => p.name.toLowerCase().includes(searchTerm) || p.brand.toLowerCase().includes(searchTerm));
    }

    if (categoryFilter !== 'all') {
        filtered = filtered.filter(p => p.category === categoryFilter);
    }

    if (filtered.length === 0) {
        container.innerHTML = '<tr><td colspan="7" class="empty-cell">No products found</td></tr>';
        return;
    }

    container.innerHTML = filtered.map(product => {
        const statusClass = product.status === 'available' && product.quantity > 0 ? 'available' : 'outofstock';

        return `
            <tr>
                <td>
                    <div class="product-cell">
                        <img class="product-thumb" src="${product.image || 'images/product-01.svg'}" alt="${product.name}">
                        <div class="product-info">
                            <div class="name">${product.name}</div>
                            <div class="sku">ID: ${product.id}</div>
                        </div>
                    </div>
                </td>
                <td>${getCategoryName(product.category)}</td>
                <td>${formatPrice(getDiscountedPrice(product))}</td>
                <td>${product.quantity}</td>
                <td><span class="status-badge ${statusClass}">${product.quantity > 0 ? 'Available' : 'Out of Stock'}</span></td>
                <td>
                    <div class="table-actions-btn">
                        <button class="btn-edit" onclick="editProduct('${product.id}')" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-delete" onclick="deleteProduct('${product.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// ===== INIT PRODUCT MANAGEMENT =====
function initProductManagement() {
    loadAdminProducts();

    // Search
    const searchInput = document.getElementById('productSearch');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(loadAdminProducts, 300));
    }

    // Category filter
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) {
        categoryFilter.addEventListener('change', loadAdminProducts);
    }

    // Add product button
    const addBtn = document.getElementById('addProductBtn');
    if (addBtn) {
        addBtn.addEventListener('click', showAddProductForm);
    }
}

// ===== SHOW ADD PRODUCT FORM =====
function showAddProductForm() {
    showProductModal(null);
}

// ===== EDIT PRODUCT =====
function editProduct(productId) {
    const product = Storage.getProductById(productId);
    if (product) showProductModal(product);
}

// ===== SHOW PRODUCT MODAL =====
function showProductModal(product = null) {
    const isEdit = product !== null;

    const modal = document.createElement('div');
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
        <div class="modal" style="max-width:650px;">
            <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                <i class="fas fa-times"></i>
            </button>
            <h3 style="margin-bottom:20px;">${isEdit ? 'Edit Product' : 'Add New Product'}</h3>
            <form id="productForm" onsubmit="saveProduct(event, '${isEdit ? product.id : ''}')">
                <div class="form-row">
                    <div class="form-group">
                        <label>Product Name *</label>
                        <input type="text" id="prodName" value="${isEdit ? product.name : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Brand *</label>
                        <input type="text" id="prodBrand" value="${isEdit ? product.brand : ''}" required>
                    </div>
                </div>
                <div class="form-group">
                    <label>Description *</label>
                    <textarea id="prodDesc" required>${isEdit ? product.description : ''}</textarea>
                </div>
                <div class="form-row-3">
                    <div class="form-group">
                        <label>Category *</label>
                        <select id="prodCategory" required>
                            <option value="men" ${isEdit && product.category === 'men' ? 'selected' : ''}>Men</option>
                            <option value="women" ${isEdit && product.category === 'women' ? 'selected' : ''}>Women</option>
                            <option value="kids" ${isEdit && product.category === 'kids' ? 'selected' : ''}>Kids</option>
                            <option value="accessories" ${isEdit && product.category === 'accessories' ? 'selected' : ''}>Accessories</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Original Price *</label>
                        <input type="number" id="prodPrice" value="${isEdit ? product.price : ''}" min="0" required>
                    </div>
                    <div class="form-group">
                        <label>Discount Price</label>
                        <input type="number" id="prodDiscount" value="${isEdit ? product.discountPrice || '' : ''}" min="0">
                    </div>
                </div>
                <div class="form-row-3">
                    <div class="form-group">
                        <label>Quantity *</label>
                        <input type="number" id="prodQty" value="${isEdit ? product.quantity : ''}" min="0" required>
                    </div>
                    <div class="form-group">
                        <label>Sizes (comma separated)</label>
                        <input type="text" id="prodSizes" value="${isEdit ? product.sizes.join(', ') : ''}" placeholder="S, M, L, XL">
                    </div>
                    <div class="form-group">
                        <label>Colors (comma separated)</label>
                        <input type="text" id="prodColors" value="${isEdit ? product.colors.join(', ') : ''}" placeholder="Red, Blue, Black">
                    </div>
                </div>
                <div class="form-row-3">
                    <div class="form-group">
                        <label>Status</label>
                        <select id="prodStatus">
                            <option value="available" ${isEdit && product.status === 'available' ? 'selected' : ''}>Available</option>
                            <option value="outofstock" ${isEdit && product.status === 'outofstock' ? 'selected' : ''}>Out of Stock</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Featured Product</label>
                        <select id="prodFeatured">
                            <option value="yes" ${isEdit && product.featured ? 'selected' : ''}>Yes</option>
                            <option value="no" ${isEdit && !product.featured ? 'selected' : ''}>No</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>New Arrival</label>
                        <select id="prodNew">
                            <option value="yes" ${isEdit && product.newArrival ? 'selected' : ''}>Yes</option>
                            <option value="no" ${isEdit && !product.newArrival ? 'selected' : ''}>No</option>
                        </select>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Best Seller</label>
                        <select id="prodBest">
                            <option value="yes" ${isEdit && product.bestSeller ? 'selected' : ''}>Yes</option>
                            <option value="no" ${isEdit && !product.bestSeller ? 'selected' : ''}>No</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Image URL</label>
                        <input type="text" id="prodImage" value="${isEdit ? product.image || '' : ''}" placeholder="images/product-01.svg">
                    </div>
                </div>
                <div class="form-actions" style="margin-top:20px;">
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> ${isEdit ? 'Update Product' : 'Add Product'}
                    </button>
                    <button type="button" class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    `;
    document.body.appendChild(modal);
}

// ===== SAVE PRODUCT =====
function saveProduct(event, productId) {
    event.preventDefault();

    const name = document.getElementById('prodName').value;
    const brand = document.getElementById('prodBrand').value;
    const description = document.getElementById('prodDesc').value;
    const category = document.getElementById('prodCategory').value;
    const price = parseFloat(document.getElementById('prodPrice').value);
    const discountPrice = parseFloat(document.getElementById('prodDiscount').value) || null;
    const quantity = parseInt(document.getElementById('prodQty').value);
    const sizes = document.getElementById('prodSizes').value.split(',').map(s => s.trim()).filter(Boolean);
    const colors = document.getElementById('prodColors').value.split(',').map(s => s.trim()).filter(Boolean);
    const status = document.getElementById('prodStatus').value;
    const featured = document.getElementById('prodFeatured').value === 'yes';
    const newArrival = document.getElementById('prodNew').value === 'yes';
    const bestSeller = document.getElementById('prodBest').value === 'yes';
    const image = document.getElementById('prodImage').value || 'images/product-01.svg';

    if (!name || !brand || !description || !price || isNaN(quantity)) {
        showNotification('Please fill in all required fields', 'warning');
        return;
    }

    const productData = {
        name,
        brand,
        description,
        category,
        price,
        discountPrice: discountPrice && discountPrice < price ? discountPrice : null,
        sizes: sizes.length > 0 ? sizes : ['One Size'],
        colors: colors.length > 0 ? colors : ['Default'],
        quantity,
        status: quantity <= 0 ? 'outofstock' : status,
        featured,
        newArrival,
        bestSeller,
        image,
        images: [image],
        rating: 4.0,
        reviews: 0
    };

    if (productId) {
        // Update existing
        Storage.updateProduct(productId, productData);
        showNotification('Product updated successfully!', 'success');
    } else {
        // Add new
        Storage.addProduct(productData);
        showNotification('Product added successfully!', 'success');
    }

    // Close modal and refresh
    document.querySelector('.modal-overlay')?.remove();
    loadAdminProducts();
}

// ===== DELETE PRODUCT =====
function deleteProduct(productId) {
    if (confirm('Are you sure you want to delete this product?')) {
        Storage.deleteProduct(productId);
        showNotification('Product deleted successfully', 'info');
        loadAdminProducts();
    }
}

// ===== CUSTOMER MANAGEMENT =====
function loadAdminCustomers() {
    const container = document.getElementById('customersTable');
    if (!container) return;

    const customers = Storage.getCustomers();
    const searchTerm = document.getElementById('customerSearch')?.value?.toLowerCase() || '';

    let filtered = [...customers];
    if (searchTerm) {
        filtered = filtered.filter(c =>
            c.name.toLowerCase().includes(searchTerm) ||
            c.email.toLowerCase().includes(searchTerm)
        );
    }

    if (filtered.length === 0) {
        container.innerHTML = '<tr><td colspan="6" class="empty-cell">No customers found</td></tr>';
        return;
    }

    container.innerHTML = filtered.map(customer => `
        <tr>
            <td>
                <div class="product-cell">
                    <div class="product-thumb" style="border-radius:50%;background:var(--soft-pink);color:var(--primary-gold);">
                        ${customer.name.charAt(0).toUpperCase()}
                    </div>
                    <div class="product-info">
                        <div class="name">${customer.name}</div>
                        <div class="sku">${customer.email}</div>
                    </div>
                </div>
            </td>
            <td>${customer.phone || 'N/A'}</td>
            <td>${customer.orders || 0}</td>
            <td>${formatPrice(customer.totalSpent || 0)}</td>
            <td>${new Date(customer.registeredAt).toLocaleDateString()}</td>
            <td>
                <button class="table-actions-btn btn-delete" onclick="deleteCustomer('${customer.id}')" title="Remove">
                    <i class="fas fa-user-slash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function deleteCustomer(customerId) {
    if (confirm('Are you sure you want to remove this customer?')) {
        Storage.removeCustomer(customerId);
        showNotification('Customer removed', 'info');
        loadAdminCustomers();
    }
}

// ===== ORDER MANAGEMENT =====
function loadAdminOrders() {
    const container = document.getElementById('ordersTable');
    if (!container) return;

    const orders = Storage.getOrders().sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate));
    const statusFilter = document.getElementById('orderStatusFilter')?.value || 'all';

    let filtered = [...orders];
    if (statusFilter !== 'all') {
        filtered = filtered.filter(o => o.status === statusFilter);
    }

    if (filtered.length === 0) {
        container.innerHTML = '<tr><td colspan="7" class="empty-cell">No orders found</td></tr>';
        return;
    }

    container.innerHTML = filtered.map(order => {
        const statusClass = order.status === 'delivered' ? 'delivered' :
            order.status === 'cancelled' ? 'cancelled' :
                order.status === 'shipped' ? 'shipped' :
                    order.status === 'processing' ? 'processing' : 'pending';

        return `
            <tr>
                <td><strong>${order.id}</strong></td>
                <td>${order.customer?.name || 'Guest'}</td>
                <td>${new Date(order.orderDate).toLocaleDateString()}</td>
                <td>${formatPrice(order.total || 0)}</td>
                <td><span class="status-badge ${statusClass}">${order.status}</span></td>
                <td>${order.paymentMethod || 'COD'}</td>
                <td>
                    <div class="table-actions-btn">
                        <button class="btn-view" onclick="viewOrderDetails('${order.id}')" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-edit" onclick="updateOrderStatus('${order.id}')" title="Update Status">
                            <i class="fas fa-edit"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}
