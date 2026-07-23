/* ============================================================
   ZAINAB'S CLOTHES HOUSE - Checkout Process
   Shipping, payment, order summary, and confirmation
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
    loadCheckoutPage();
    initCheckoutEvents();
    initPaymentMethods();
    initShippingMethods();
});

// ===== LOAD CHECKOUT PAGE =====
function loadCheckoutPage() {
    const cart = Storage.getCart();
    const container = document.getElementById('checkoutContainer');

    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🛒</div>
                <h3>Your Cart is Empty</h3>
                <p>Add some products before checking out.</p>
                <a href="products.html" class="btn btn-primary">
                    <i class="fas fa-shopping-bag"></i> Browse Products
                </a>
            </div>
        `;
        return;
    }

    updateOrderSummary();
    updateShippingOptions();
}

// ===== UPDATE ORDER SUMMARY =====
function updateOrderSummary() {
    const cart = Storage.getCart();
    const settings = Storage.getSettings();

    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    const itemCount = cart.reduce((count, item) => count + item.quantity, 0);

    // Items list
    const itemsList = document.getElementById('orderItemsList');
    if (itemsList) {
        itemsList.innerHTML = cart.map(item => `
            <div class="order-summary-item">
                <div class="osi-info">
                    <img class="osi-icon" src="${item.image || 'images/product-01.svg'}" alt="${item.name}">
                    <div>
                        <span class="osi-name">${item.name}</span>
                        <span class="osi-meta">${item.size} / ${item.color} × ${item.quantity}</span>
                    </div>
                </div>
                <span class="osi-price">${formatPrice(item.price * item.quantity)}</span>
            </div>
        `).join('');
    }

    // Totals
    document.getElementById('orderSubtotal').textContent = formatPrice(subtotal);
    document.getElementById('orderItemCount').textContent = `${itemCount} item${itemCount !== 1 ? 's' : ''}`;

    // Calculate shipping
    updateShippingCost();

    // Tax
    const tax = subtotal * (settings.taxRate / 100);
    document.getElementById('orderTax').textContent = formatPrice(tax);

    // Discount (applied via coupon)
    applyCoupon();

    // Final total
    updateFinalTotal();
}

// ===== UPDATE SHIPPING OPTIONS =====
function updateShippingOptions() {
    const container = document.getElementById('shippingOptions');
    if (!container) return;

    const settings = Storage.getSettings();
    const cart = Storage.getCart();
    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);

    const methods = [
        {
            id: 'standard',
            name: 'Standard Delivery',
            cost: settings.shippingStandard || 150,
            time: '5-7 Business Days',
            icon: 'fa-truck',
            free: subtotal >= (settings.freeShippingThreshold || 3000)
        },
        {
            id: 'express',
            name: 'Express Delivery',
            cost: settings.shippingExpress || 350,
            time: '2-3 Business Days',
            icon: 'fa-rocket',
            free: false
        },
        {
            id: 'sameday',
            name: 'Same-Day Delivery',
            cost: settings.shippingSameDay || 500,
            time: 'Within 24 Hours',
            icon: 'fa-bolt',
            free: false
        }
    ];

    container.innerHTML = methods.map((method, index) => `
        <label class="shipping-option ${index === 0 ? 'selected' : ''}">
            <input type="radio" name="shipping" value="${method.id}" 
                   ${index === 0 ? 'checked' : ''} onchange="selectShippingMethod('${method.id}')">
            <div class="shipping-option-content">
                <div class="shipping-option-left">
                    <i class="fas ${method.icon}"></i>
                    <div>
                        <strong>${method.name}</strong>
                        <span class="shipping-time">${method.time}</span>
                    </div>
                </div>
                <div class="shipping-option-right">
                    ${method.free
            ? '<span class="shipping-free">FREE</span>'
            : `<span class="shipping-cost">${formatPrice(method.cost)}</span>`
        }
                </div>
            </div>
        </label>
    `).join('');
}

// ===== SELECT SHIPPING METHOD =====
function selectShippingMethod(methodId) {
    document.querySelectorAll('.shipping-option').forEach(opt => {
        opt.classList.toggle('selected', opt.querySelector('input').value === methodId);
    });
    updateShippingCost();
}

// ===== UPDATE SHIPPING COST =====
function updateShippingCost() {
    const settings = Storage.getSettings();
    const cart = Storage.getCart();
    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);

    const selectedShipping = document.querySelector('input[name="shipping"]:checked');
    let shippingCost = 0;

    if (selectedShipping) {
        const method = selectedShipping.value;
        if (method === 'standard') {
            shippingCost = subtotal >= (settings.freeShippingThreshold || 3000) ? 0 : (settings.shippingStandard || 150);
        } else if (method === 'express') {
            shippingCost = settings.shippingExpress || 350;
        } else if (method === 'sameday') {
            shippingCost = settings.shippingSameDay || 500;
        }
    }

    document.getElementById('orderShipping').textContent = shippingCost === 0 ? 'FREE' : formatPrice(shippingCost);
    document.getElementById('orderShipping').dataset.cost = shippingCost;

    updateFinalTotal();
}

// ===== COUPON =====
function applyCoupon() {
    const couponCode = document.getElementById('couponCode')?.value;
    const discountEl = document.getElementById('orderDiscount');
    const cart = Storage.getCart();
    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);

    if (!discountEl) return;

    if (!couponCode) {
        discountEl.textContent = formatPrice(0);
        discountEl.dataset.discount = '0';
        return;
    }

    const coupon = Storage.validateCoupon(couponCode);
    let discount = 0;

    if (coupon) {
        if (coupon.type === 'percentage') {
            discount = Math.min(subtotal * (coupon.discount / 100), coupon.maxDiscount || Infinity);
        } else if (coupon.type === 'flat') {
            discount = coupon.discount;
        } else if (coupon.type === 'shipping') {
            // Handled in shipping
        }

        if (coupon.minPurchase && subtotal < coupon.minPurchase) {
            discount = 0;
            document.getElementById('couponMessage')?.classList.remove('hidden');
        }
    }

    discountEl.textContent = discount > 0 ? `-${formatPrice(discount)}` : formatPrice(0);
    discountEl.dataset.discount = discount;

    updateFinalTotal();
}

function initCoupon() {
    const applyBtn = document.getElementById('applyCoupon');
    const input = document.getElementById('couponCode');

    if (applyBtn && input) {
        applyBtn.addEventListener('click', () => {
            applyCoupon();
            updateFinalTotal();
            showNotification('Coupon applied!', 'success');
        });

        input.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') applyBtn.click();
        });
    }
}

// ===== UPDATE FINAL TOTAL =====
function updateFinalTotal() {
    const cart = Storage.getCart();
    const settings = Storage.getSettings();
    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    const shipping = parseFloat(document.getElementById('orderShipping')?.dataset?.cost || 0);
    const tax = subtotal * (settings.taxRate / 100);
    const discount = parseFloat(document.getElementById('orderDiscount')?.dataset?.discount || 0);

    const total = Math.max(0, subtotal + shipping + tax - discount);
    document.getElementById('orderTotal').textContent = formatPrice(total);
}

// ===== INIT CHECKOUT EVENTS =====
function initCheckoutEvents() {
    initCoupon();

    // Place order button
    const placeOrderBtn = document.getElementById('placeOrder');
    if (placeOrderBtn) {
        placeOrderBtn.addEventListener('click', placeOrder);
    }
}

// ===== PAYMENT METHODS =====
function initPaymentMethods() {
    const container = document.getElementById('paymentMethods');
    if (!container) return;

    const methods = [
        { id: 'cod', name: 'Cash on Delivery', icon: 'fa-money-bill-wave', desc: 'Pay when you receive' },
        { id: 'credit', name: 'Credit Card', icon: 'fa-credit-card', desc: 'Visa / Mastercard' },
        { id: 'debit', name: 'Debit Card', icon: 'fa-credit-card', desc: 'Instant payment' },
        { id: 'bank', name: 'Bank Transfer', icon: 'fa-university', desc: 'Direct bank transfer' },
        { id: 'wallet', name: 'Mobile Wallet', icon: 'fa-mobile-alt', desc: 'JazzCash / Easypaisa' }
    ];

    container.innerHTML = methods.map((method, index) => `
        <label class="payment-option ${index === 0 ? 'selected' : ''}">
            <input type="radio" name="payment" value="${method.id}" 
                   ${index === 0 ? 'checked' : ''} onchange="selectPaymentMethod('${method.id}')">
            <div class="payment-option-content">
                <i class="fas ${method.icon}"></i>
                <div>
                    <strong>${method.name}</strong>
                    <span>${method.desc}</span>
                </div>
            </div>
        </label>
    `).join('');
}

function selectPaymentMethod(methodId) {
    document.querySelectorAll('.payment-option').forEach(opt => {
        opt.classList.toggle('selected', opt.querySelector('input').value === methodId);
    });

    // Show payment instructions
    const instructions = document.getElementById('paymentInstructions');
    if (instructions) {
        const methods = {
            cod: '<h4>Cash on Delivery</h4><p>Pay with cash when your order is delivered to your doorstep.</p>',
            credit: '<h4>Credit Card Payment</h4><p>Enter your card details on the secure payment page after placing your order. We accept Visa, Mastercard, and American Express.</p>',
            debit: '<h4>Debit Card Payment</h4><p>Pay instantly using your debit card. Your payment will be processed securely.</p>',
            bank: '<h4>Bank Transfer</h4><p>Transfer the total amount to our bank account:<br><strong>Bank:</strong> HBL Bank<br><strong>Account:</strong> 1234-5678-9012-3456<br><strong>IBAN:</strong> PK36HBLB1234567890123456</p>',
            wallet: '<h4>Mobile Wallet</h4><p>Pay using your mobile wallet:<br><strong>JazzCash:</strong> +92 300 1234567<br><strong>Easypaisa:</strong> +92 321 7654321</p>'
        };
        instructions.innerHTML = methods[methodId] || '<p>Select a payment method</p>';
        instructions.classList.remove('hidden');
    }
}

// ===== SHIPPING METHODS (init) =====
function initShippingMethods() {
    // Already handled in updateShippingOptions
}

// ===== PLACE ORDER =====
function placeOrder() {
    // Validate form
    const form = document.getElementById('checkoutForm');
    if (form && !validateForm(form)) {
        showNotification('Please fill in all required fields', 'error');
        return;
    }

    const cart = Storage.getCart();
    const settings = Storage.getSettings();
    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    const shippingCost = parseFloat(document.getElementById('orderShipping')?.dataset?.cost || 0);
    const tax = subtotal * (settings.taxRate / 100);
    const discount = parseFloat(document.getElementById('orderDiscount')?.dataset?.discount || 0);
    const total = Math.max(0, subtotal + shippingCost + tax - discount);

    // Get selected shipping method
    const selectedShipping = document.querySelector('input[name="shipping"]:checked');
    const shippingMethod = selectedShipping
        ? selectedShipping.nextElementSibling.querySelector('strong').textContent
        : 'Standard Delivery';

    // Get selected payment method
    const selectedPayment = document.querySelector('input[name="payment"]:checked');
    const paymentMethod = selectedPayment
        ? selectedPayment.nextElementSibling.querySelector('strong').textContent
        : 'Cash on Delivery';

    // Get customer info
    const customer = {
        name: document.getElementById('custName')?.value || '',
        email: document.getElementById('custEmail')?.value || '',
        phone: document.getElementById('custPhone')?.value || '',
        address: document.getElementById('custAddress')?.value || '',
        city: document.getElementById('custCity')?.value || '',
        zip: document.getElementById('custZip')?.value || ''
    };

    // Check if customer exists, add if not
    const customers = Storage.getCustomers();
    const existingCustomer = customers.find(c => c.email === customer.email);
    if (!existingCustomer && customer.email) {
        Storage.addCustomer({
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            address: `${customer.address}, ${customer.city}`
        });
    }

    // Create order
    const order = Storage.createOrder({
        customer: customer,
        items: cart,
        subtotal: subtotal,
        shipping: shippingCost,
        tax: tax,
        discount: discount,
        total: total,
        shippingMethod: shippingMethod,
        paymentMethod: paymentMethod,
        status: 'pending',
        estimatedDelivery: getEstimatedDelivery(shippingMethod)
    });

    if (order) {
        // Clear cart
        Storage.clearCart();
        updateCartBadge();

        // Show confirmation
        showOrderConfirmation(order);
    } else {
        showNotification('Failed to place order. Please try again.', 'error');
    }
}

// ===== ESTIMATED DELIVERY =====
function getEstimatedDelivery(shippingMethod) {
    const now = new Date();
    let days = 7;

    if (shippingMethod.includes('Express')) days = 3;
    if (shippingMethod.includes('Same-Day')) days = 1;

    now.setDate(now.getDate() + days);
    return now.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// ===== SHOW ORDER CONFIRMATION =====
function showOrderConfirmation(order) {
    const container = document.querySelector('.checkout-main');
    if (!container) return;

    container.innerHTML = `
        <div class="order-confirmation">
            <div class="confirmation-header">
                <div class="confirmation-icon">✅</div>
                <h2>Thank You for Your Order!</h2>
                <p>Your order has been placed successfully.</p>
            </div>
            
            <div class="confirmation-details">
                <div class="confirmation-row">
                    <span class="confirmation-label">Order Number</span>
                    <span class="confirmation-value order-number">${order.id}</span>
                </div>
                <div class="confirmation-row">
                    <span class="confirmation-label">Order Date</span>
                    <span class="confirmation-value">${new Date(order.orderDate).toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    })}</span>
                </div>
                <div class="confirmation-row">
                    <span class="confirmation-label">Payment Method</span>
                    <span class="confirmation-value">${order.paymentMethod}</span>
                </div>
                <div class="confirmation-row">
                    <span class="confirmation-label">Shipping Method</span>
                    <span class="confirmation-value">${order.shippingMethod}</span>
                </div>
                <div class="confirmation-row">
                    <span class="confirmation-label">Estimated Delivery</span>
                    <span class="confirmation-value highlight">${order.estimatedDelivery}</span>
                </div>
                <div class="confirmation-row">
                    <span class="confirmation-label">Shipping Address</span>
                    <span class="confirmation-value">${order.customer.address}, ${order.customer.city}</span>
                </div>
                <div class="confirmation-row total-row">
                    <span class="confirmation-label">Total Paid</span>
                    <span class="confirmation-value total-amount">${formatPrice(order.total)}</span>
                </div>
            </div>
            
            <div class="confirmation-items">
                <h3>Ordered Items</h3>
                ${order.items.map(item => `
                    <div class="confirmation-item">
                        <img class="ci-icon" src="${item.image || 'images/product-01.svg'}" alt="${item.name}">
                        <div class="ci-info">
                            <strong>${item.name}</strong>
                            <span>${item.size} / ${item.color} × ${item.quantity}</span>
                        </div>
                        <span class="ci-price">${formatPrice(item.price * item.quantity)}</span>
                    </div>
                `).join('')}
            </div>
            
            <div class="confirmation-actions">
                <a href="products.html" class="btn btn-primary">
                    <i class="fas fa-shopping-bag"></i> Continue Shopping
                </a>
                <a href="orders.html" class="btn btn-outline">
                    <i class="fas fa-box"></i> View My Orders
                </a>
            </div>
        </div>
    `;

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}
