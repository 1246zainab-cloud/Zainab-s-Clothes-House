/* ============================================================
   ZAINAB'S CLOTHES HOUSE - Local Storage Management
   All data persistence using Local Storage
   ============================================================ */

const Storage = {
    // Keys
    keys: {
        products: 'zch_products',
        cart: 'zch_cart',
        wishlist: 'zch_wishlist',
        orders: 'zch_orders',
        customers: 'zch_customers',
        admin: 'zch_admin',
        reviews: 'zch_reviews',
        coupons: 'zch_coupons',
        settings: 'zch_settings'
    },

    // ===== GENERIC METHODS =====
    get(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('Storage get error:', e);
            return null;
        }
    },

    set(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (e) {
            console.error('Storage set error:', e);
            return false;
        }
    },

    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            console.error('Storage remove error:', e);
            return false;
        }
    },

    // ===== PRODUCTS =====
    getProducts() {
        return this.get(this.keys.products) || [];
    },

    saveProducts(products) {
        return this.set(this.keys.products, products);
    },

    addProduct(product) {
        const products = this.getProducts();
        product.id = this.generateId('prod_');
        product.createdAt = new Date().toISOString();
        products.push(product);
        return this.saveProducts(products) ? product : null;
    },

    updateProduct(id, updatedData) {
        const products = this.getProducts();
        const index = products.findIndex(p => p.id === id);
        if (index !== -1) {
            products[index] = { ...products[index], ...updatedData, updatedAt: new Date().toISOString() };
            return this.saveProducts(products) ? products[index] : null;
        }
        return null;
    },

    deleteProduct(id) {
        let products = this.getProducts();
        products = products.filter(p => p.id !== id);
        return this.saveProducts(products);
    },

    getProductById(id) {
        const products = this.getProducts();
        return products.find(p => p.id === id) || null;
    },

    // ===== CART =====
    getCart() {
        return this.get(this.keys.cart) || [];
    },

    saveCart(cart) {
        return this.set(this.keys.cart, cart);
    },

    addToCart(item) {
        const cart = this.getCart();
        const existingIndex = cart.findIndex(
            i => i.productId === item.productId && i.size === item.size && i.color === item.color
        );

        if (existingIndex !== -1) {
            cart[existingIndex].quantity += item.quantity || 1;
        } else {
            item.cartId = this.generateId('cart_');
            item.quantity = item.quantity || 1;
            cart.push(item);
        }

        return this.saveCart(cart);
    },

    updateCartItem(cartId, updates) {
        const cart = this.getCart();
        const index = cart.findIndex(i => i.cartId === cartId);
        if (index !== -1) {
            cart[index] = { ...cart[index], ...updates };
            return this.saveCart(cart) ? cart[index] : null;
        }
        return null;
    },

    removeFromCart(cartId) {
        let cart = this.getCart();
        cart = cart.filter(i => i.cartId !== cartId);
        return this.saveCart(cart);
    },

    clearCart() {
        return this.set(this.keys.cart, []);
    },

    getCartTotal() {
        const cart = this.getCart();
        return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    },

    getCartCount() {
        const cart = this.getCart();
        return cart.reduce((count, item) => count + item.quantity, 0);
    },

    // ===== WISHLIST =====
    getWishlist() {
        return this.get(this.keys.wishlist) || [];
    },

    saveWishlist(wishlist) {
        return this.set(this.keys.wishlist, wishlist);
    },

    addToWishlist(productId) {
        const wishlist = this.getWishlist();
        if (!wishlist.includes(productId)) {
            wishlist.push(productId);
            return this.saveWishlist(wishlist);
        }
        return false;
    },

    removeFromWishlist(productId) {
        let wishlist = this.getWishlist();
        wishlist = wishlist.filter(id => id !== productId);
        return this.saveWishlist(wishlist);
    },

    isInWishlist(productId) {
        const wishlist = this.getWishlist();
        return wishlist.includes(productId);
    },

    // ===== ORDERS =====
    getOrders() {
        return this.get(this.keys.orders) || [];
    },

    saveOrders(orders) {
        return this.set(this.keys.orders, orders);
    },

    createOrder(order) {
        const orders = this.getOrders();
        order.id = this.generateId('ORD-');
        order.orderDate = new Date().toISOString();
        order.status = 'pending';
        orders.push(order);
        return this.saveOrders(orders) ? order : null;
    },

    updateOrderStatus(orderId, status) {
        const orders = this.getOrders();
        const index = orders.findIndex(o => o.id === orderId);
        if (index !== -1) {
            orders[index].status = status;
            orders[index].updatedAt = new Date().toISOString();
            return this.saveOrders(orders) ? orders[index] : null;
        }
        return null;
    },

    getOrdersByCustomer(customerEmail) {
        const orders = this.getOrders();
        return orders.filter(o => o.customer.email === customerEmail);
    },

    // ===== CUSTOMERS =====
    getCustomers() {
        return this.get(this.keys.customers) || [];
    },

    saveCustomers(customers) {
        return this.set(this.keys.customers, customers);
    },

    addCustomer(customer) {
        const customers = this.getCustomers();
        customer.id = this.generateId('cust_');
        customer.registeredAt = new Date().toISOString();
        customers.push(customer);
        return this.saveCustomers(customers) ? customer : null;
    },

    removeCustomer(id) {
        let customers = this.getCustomers();
        customers = customers.filter(c => c.id !== id);
        return this.saveCustomers(customers);
    },

    // ===== ADMIN =====
    getAdmin() {
        return this.get(this.keys.admin) || { email: 'admin@zch.com', password: 'admin123', name: 'Admin' };
    },

    saveAdmin(admin) {
        return this.set(this.keys.admin, admin);
    },

    validateAdmin(email, password) {
        const admin = this.getAdmin();
        return admin.email === email && admin.password === password;
    },

    // ===== REVIEWS =====
    getReviews() {
        return this.get(this.keys.reviews) || [];
    },

    saveReviews(reviews) {
        return this.set(this.keys.reviews, reviews);
    },

    addReview(review) {
        const reviews = this.getReviews();
        review.id = this.generateId('rev_');
        review.date = new Date().toISOString();
        reviews.push(review);
        return this.saveReviews(reviews) ? review : null;
    },

    getReviewsByProduct(productId) {
        const reviews = this.getReviews();
        return reviews.filter(r => r.productId === productId);
    },

    // ===== COUPONS =====
    getCoupons() {
        return this.get(this.keys.coupons) || [];
    },

    saveCoupons(coupons) {
        return this.set(this.keys.coupons, coupons);
    },

    validateCoupon(code) {
        const coupons = this.getCoupons();
        const coupon = coupons.find(c => c.code === code.toUpperCase() && c.active);
        if (!coupon) return null;

        const now = new Date();
        const validFrom = new Date(coupon.validFrom);
        const validUntil = new Date(coupon.validUntil);

        if (now < validFrom || now > validUntil) return null;

        return coupon;
    },

    // ===== SETTINGS =====
    getSettings() {
        return this.get(this.keys.settings) || {
            storeName: "Zainab's Clothes House",
            currency: 'PKR',
            taxRate: 5,
            shippingStandard: 150,
            shippingExpress: 350,
            shippingSameDay: 500,
            freeShippingThreshold: 3000
        };
    },

    saveSettings(settings) {
        return this.set(this.keys.settings, settings);
    },

    // ===== HELPER: Generate ID =====
    generateId(prefix) {
        const timestamp = Date.now().toString(36);
        const random = Math.random().toString(36).substr(2, 6);
        return `${prefix}${timestamp}${random}`.toUpperCase();
    },

    // ===== SEED DATA =====
    seedProducts() {
        if (this.getProducts().length > 0) return;

        const sampleProducts = [
            {
                id: this.generateId('prod_'),
                name: 'Classic White衬衫',
                description: 'Premium cotton classic white shirt. Perfect for formal and casual occasions. Features a comfortable fit and breathable fabric.',
                category: 'men',
                brand: 'ZCH Premium',
                price: 2499,
                discountPrice: 1999,
                sizes: ['S', 'M', 'L', 'XL', 'XXL'],
                colors: ['White', 'Black', 'Blue'],
                quantity: 50,
                status: 'available',
                featured: true,
                newArrival: true,
                bestSeller: true,
                rating: 4.5,
                reviews: 128,
                image: 'images/product-01.svg',
                images: ['images/product-01.svg', 'images/product-01.svg'],
                createdAt: new Date().toISOString()
            },
            {
                id: this.generateId('prod_'),
                name: 'Elegant Silk Dress',
                description: 'Beautiful silk dress with elegant design. Perfect for parties and special events. Comfortable and stylish.',
                category: 'women',
                brand: 'ZCH Luxury',
                price: 5499,
                discountPrice: 4499,
                sizes: ['XS', 'S', 'M', 'L', 'XL'],
                colors: ['Red', 'Black', 'Gold', 'Pink'],
                quantity: 30,
                status: 'available',
                featured: true,
                newArrival: true,
                bestSeller: false,
                rating: 4.8,
                reviews: 96,
                image: 'images/product-02.svg',
                images: ['images/product-02.svg', 'images/product-02.svg'],
                createdAt: new Date().toISOString()
            },
            {
                id: this.generateId('prod_'),
                name: 'KidsFashion Set',
                description: 'Colorful and comfortable kids clothing set. Made from soft materials perfect for active children.',
                category: 'kids',
                brand: 'ZCH Kids',
                price: 1499,
                discountPrice: 1199,
                sizes: ['2-3Y', '3-4Y', '4-5Y', '5-6Y', '6-7Y'],
                colors: ['Blue', 'Red', 'Green', 'Yellow'],
                quantity: 75,
                status: 'available',
                featured: false,
                newArrival: true,
                bestSeller: false,
                rating: 4.3,
                reviews: 54,
                image: 'images/product-03.svg',
                images: ['images/product-03.svg', 'images/product-03.svg'],
                createdAt: new Date().toISOString()
            },
            {
                id: this.generateId('prod_'),
                name: 'Leather Handbag',
                description: 'Premium genuine leather handbag. Spacious compartments, elegant design, perfect accessory for any outfit.',
                category: 'accessories',
                brand: 'ZCH Accessories',
                price: 3999,
                discountPrice: 3299,
                sizes: ['One Size'],
                colors: ['Brown', 'Black', 'Tan'],
                quantity: 40,
                status: 'available',
                featured: true,
                newArrival: false,
                bestSeller: true,
                rating: 4.6,
                reviews: 213,
                image: 'images/product-04.svg',
                images: ['images/product-04.svg', 'images/product-04.svg'],
                createdAt: new Date().toISOString()
            },
            {
                id: this.generateId('prod_'),
                name: 'Premium Suit',
                description: 'Professional premium suit. Tailored fit with high-quality fabric. Ideal for business and formal events.',
                category: 'men',
                brand: 'ZCH Premium',
                price: 8999,
                discountPrice: 7499,
                sizes: ['S', 'M', 'L', 'XL', 'XXL'],
                colors: ['Navy', 'Black', 'Gray'],
                quantity: 20,
                status: 'available',
                featured: true,
                newArrival: false,
                bestSeller: true,
                rating: 4.7,
                reviews: 167,
                image: 'images/product-05.svg',
                images: ['images/product-05.svg', 'images/product-05.svg'],
                createdAt: new Date().toISOString()
            },
            {
                id: this.generateId('prod_'),
                name: 'Summer Maxi Dress',
                description: 'Light and breezy summer maxi dress. Floral patterns with comfortable fit. Perfect for summer outings.',
                category: 'women',
                brand: 'ZCH Summer',
                price: 3299,
                discountPrice: 2799,
                sizes: ['S', 'M', 'L', 'XL'],
                colors: ['Floral', 'White', 'Blue', 'Pink'],
                quantity: 45,
                status: 'available',
                featured: false,
                newArrival: true,
                bestSeller: false,
                rating: 4.4,
                reviews: 89,
                image: 'images/product-06.svg',
                images: ['images/product-06.svg', 'images/product-06.svg'],
                createdAt: new Date().toISOString()
            },
            {
                id: this.generateId('prod_'),
                name: 'Kids Winter Jacket',
                description: 'Warm and cozy winter jacket for kids. Water-resistant outer layer with soft inner lining.',
                category: 'kids',
                brand: 'ZCH Kids',
                price: 2499,
                discountPrice: 1999,
                sizes: ['2-3Y', '3-4Y', '4-5Y', '5-6Y', '6-7Y', '7-8Y'],
                colors: ['Red', 'Blue', 'Green', 'Gray'],
                quantity: 60,
                status: 'available',
                featured: true,
                newArrival: false,
                bestSeller: false,
                rating: 4.5,
                reviews: 72,
                image: 'images/product-07.svg',
                images: ['images/product-07.svg', 'images/product-07.svg'],
                createdAt: new Date().toISOString()
            },
            {
                id: this.generateId('prod_'),
                name: 'Designer Sunglasses',
                description: 'Trendy designer sunglasses. UV protection with stylish frame. Perfect for summer fashion.',
                category: 'accessories',
                brand: 'ZCH Accessories',
                price: 1999,
                discountPrice: 1499,
                sizes: ['One Size'],
                colors: ['Black', 'Gold', 'Brown', 'White'],
                quantity: 100,
                status: 'available',
                featured: false,
                newArrival: true,
                bestSeller: true,
                rating: 4.2,
                reviews: 345,
                image: 'images/product-08.svg',
                images: ['images/product-08.svg', 'images/product-08.svg'],
                createdAt: new Date().toISOString()
            },
            {
                id: this.generateId('prod_'),
                name: 'Casual Jeans',
                description: 'Comfortable casual jeans. Modern fit with stretchable fabric. Great for everyday wear.',
                category: 'men',
                brand: 'ZCH Casual',
                price: 1999,
                discountPrice: 1599,
                sizes: ['28', '30', '32', '34', '36', '38'],
                colors: ['Blue', 'Black', 'Gray'],
                quantity: 80,
                status: 'available',
                featured: false,
                newArrival: false,
                bestSeller: true,
                rating: 4.3,
                reviews: 198,
                image: 'images/product-09.svg',
                images: ['images/product-09.svg', 'images/product-09.svg'],
                createdAt: new Date().toISOString()
            },
            {
                id: this.generateId('prod_'),
                name: 'Evening Gown',
                description: 'Stunning evening gown with elegant design. Perfect for formal dinners, galas, and special occasions.',
                category: 'women',
                brand: 'ZCH Luxury',
                price: 7999,
                discountPrice: 6499,
                sizes: ['XS', 'S', 'M', 'L', 'XL'],
                colors: ['Black', 'Red', 'Gold', 'Navy'],
                quantity: 15,
                status: 'available',
                featured: true,
                newArrival: true,
                bestSeller: false,
                rating: 4.9,
                reviews: 43,
                image: 'images/product-10.svg',
                images: ['images/product-10.svg', 'images/product-10.svg'],
                createdAt: new Date().toISOString()
            },
            {
                id: this.generateId('prod_'),
                name: 'Sports Shoes',
                description: 'Comfortable sports shoes for kids. Lightweight with good grip. Perfect for school and play.',
                category: 'accessories',
                brand: 'ZCH Kids',
                price: 2999,
                discountPrice: 2499,
                sizes: ['10', '11', '12', '13', '1', '2', '3'],
                colors: ['Blue', 'Red', 'Black', 'White'],
                quantity: 65,
                status: 'available',
                featured: false,
                newArrival: true,
                bestSeller: false,
                rating: 4.4,
                reviews: 156,
                image: 'images/product-11.svg',
                images: ['images/product-11.svg', 'images/product-11.svg'],
                createdAt: new Date().toISOString()
            },
            {
                id: this.generateId('prod_'),
                name: 'Wool Scarf',
                description: 'Premium wool scarf. Soft and warm. Available in multiple colors. Perfect winter accessory.',
                category: 'accessories',
                brand: 'ZCH Accessories',
                price: 1299,
                discountPrice: 999,
                sizes: ['One Size'],
                colors: ['Gray', 'Black', 'Red', 'Blue', 'Beige'],
                quantity: 120,
                status: 'available',
                featured: false,
                newArrival: false,
                bestSeller: true,
                rating: 4.1,
                reviews: 278,
                image: 'images/product-12.svg',
                images: ['images/product-12.svg', 'images/product-12.svg'],
                createdAt: new Date().toISOString()
            }
        ];

        this.saveProducts(sampleProducts);
    },

    seedCustomers() {
        if (this.getCustomers().length > 0) return;

        const sampleCustomers = [
            {
                id: this.generateId('cust_'),
                name: 'Ahmed Khan',
                email: 'ahmed@example.com',
                phone: '+92 300 1234567',
                address: '123 Main Street, Karachi',
                registeredAt: new Date().toISOString(),
                orders: 5,
                totalSpent: 24999
            },
            {
                id: this.generateId('cust_'),
                name: 'Sara Ali',
                email: 'sara@example.com',
                phone: '+92 321 7654321',
                address: '456 Garden Road, Lahore',
                registeredAt: new Date().toISOString(),
                orders: 3,
                totalSpent: 15999
            },
            {
                id: this.generateId('cust_'),
                name: 'Usman Riaz',
                email: 'usman@example.com',
                phone: '+92 333 9876543',
                address: '789 Blue Area, Islamabad',
                registeredAt: new Date().toISOString(),
                orders: 8,
                totalSpent: 45999
            }
        ];

        this.saveCustomers(sampleCustomers);
    },

    seedCoupons() {
        if (this.getCoupons().length > 0) return;

        const coupons = [
            {
                code: 'WELCOME10',
                discount: 10,
                type: 'percentage',
                minPurchase: 1000,
                maxDiscount: 500,
                active: true,
                validFrom: new Date('2024-01-01').toISOString(),
                validUntil: new Date('2027-12-31').toISOString(),
                usageLimit: 100,
                usedCount: 0
            },
            {
                code: 'SAVE500',
                discount: 500,
                type: 'flat',
                minPurchase: 3000,
                active: true,
                validFrom: new Date('2024-01-01').toISOString(),
                validUntil: new Date('2027-12-31').toISOString(),
                usageLimit: 50,
                usedCount: 0
            },
            {
                code: 'FREESHIP',
                discount: 100,
                type: 'shipping',
                minPurchase: 2000,
                active: true,
                validFrom: new Date('2024-01-01').toISOString(),
                validUntil: new Date('2027-12-31').toISOString(),
                usageLimit: 200,
                usedCount: 0
            }
        ];

        this.saveCoupons(coupons);
    },

    seedAll() {
        this.seedProducts();
        this.seedCustomers();
        this.seedCoupons();
    }
};

// Initialize seed data on load
Storage.seedAll();
