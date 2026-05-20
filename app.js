/* ==========================================================================
   REDA DELICE POS & AFFILIATE HUB - CORE APPLICATION SCRIPT
   ========================================================================== */

// --- 1. GLOBAL STATE DEFINITION ---
let state = {
    products: [],
    coworkers: [],
    sales: [],
    cart: [],
    activeCashier: 'Gérant',
    activePaymentMethod: 'Espèces',
    theme: 'dark-theme'
};

// --- 2. CONFIGURABLE CONSTANTS ---
const TAX_RATE = 0.20; // 20% VAT in Morocco
const CATEGORIES = {
    bakery: { name: 'Boulangerie', color: 'var(--primary-color)' },
    ingredients: { name: 'Ingrédients', color: 'var(--accent-color)' },
    utensils: { name: 'Ustensiles', color: '#10B981' }, // Emerald Green
    packaging: { name: 'Emballage', color: '#3B82F6' }, // Royal Blue
    decoration: { name: 'Décoration', color: '#8B5CF6' } // Amethyst Purple
};

const STORAGE_KEYS = {
    PRODUCTS: 'reda_delice_products',
    COWORKERS: 'reda_delice_coworkers',
    SALES: 'reda_delice_sales',
    THEME: 'reda_delice_theme',
    CASHIER: 'reda_delice_cashier'
};

// --- 3. HARDWARE BARCODE SCANNER TIMING HOOKS ---
let scanBuffer = '';
let lastKeyTime = 0;
const SCANNER_TIMING_THRESHOLD = 35; // ms between keys (scanners send keys extremely fast)

// ==========================================================================
// DATABASE CONTROLLER & LOCALSTORAGE MANAGER
// ==========================================================================
function initDB() {
    // A. Initialize Theme
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
    if (savedTheme) {
        state.theme = savedTheme;
        document.body.className = savedTheme;
        updateThemeUI();
    }

    // B. Initialize Cashier Session
    const savedCashier = localStorage.getItem(STORAGE_KEYS.CASHIER);
    if (savedCashier) {
        state.activeCashier = savedCashier;
        document.getElementById('cashier-select').value = savedCashier;
        updateSessionUI();
    }

    // C. Initialize Products Database
    const storedProducts = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (storedProducts) {
        state.products = JSON.parse(storedProducts);
        // Quick update to align Sugar price to 20 DH if it was seeded with old price
        const sugar = state.products.find(p => p.id === '500000012');
        if (sugar && sugar.price === 180) {
            sugar.price = 20;
            sugar.cost = 12;
            saveProductsToDB();
        }
        // Migration: If we don't have the new utensils/packaging/decoration items, seed them
        if (!state.products.some(p => p.id === '500000013')) {
            state.products.push(
                { id: '500000013', name: 'Moule en Silicone Chocolat', category: 'utensils', price: 45, cost: 20, stock: 15, threshold: 3 },
                { id: '500000014', name: 'Poche à Douille Jetable (x100)', category: 'utensils', price: 120, cost: 70, stock: 30, threshold: 5 },
                { id: '500000015', name: 'Boîte à Gâteau Premium (x10)', category: 'packaging', price: 80, cost: 45, stock: 50, threshold: 8 },
                { id: '500000016', name: 'Support Carton Rond Doré (x25)', category: 'packaging', price: 60, cost: 30, stock: 40, threshold: 8 },
                { id: '500000017', name: 'Paillettes Alimentaires Dorées', category: 'decoration', price: 35, cost: 15, stock: 25, threshold: 5 },
                { id: '500000018', name: 'Colorant Gel Rouge Fraise', category: 'decoration', price: 25, cost: 12, stock: 18, threshold: 4 }
            );
            saveProductsToDB();
        }
    } else {
        // Seed Premium Bakery & Ingredients & Utensils & Packaging & Decoration Database
        state.products = [
            { id: '500000001', name: 'Pain de campagne Spécial (500g)', category: 'bakery', price: 80, cost: 35, stock: 45, threshold: 5 },
            { id: '500000002', name: 'Baguette Tradition au Levain', category: 'bakery', price: 30, cost: 12, stock: 120, threshold: 10 },
            { id: '500000003', name: 'Croissant Pur Beurre AOP', category: 'bakery', price: 45, cost: 20, stock: 65, threshold: 8 },
            { id: '500000004', name: 'Pain au Chocolat (Double Chocolat)', category: 'bakery', price: 50, cost: 22, stock: 50, threshold: 8 },
            { id: '500000005', name: 'Croissant Fourré aux Amandes', category: 'bakery', price: 90, cost: 40, stock: 12, threshold: 5 },
            { id: '500000006', name: 'Mille-Feuille Traditionnel Caramel', category: 'bakery', price: 120, cost: 55, stock: 8, threshold: 5 },
            { id: '500000007', name: 'Farine de Blé T55 Premium (1kg)', category: 'ingredients', price: 150, cost: 90, stock: 250, threshold: 20 },
            { id: '500000008', name: 'Levure Boulangère Sèche (500g)', category: 'ingredients', price: 350, cost: 220, stock: 4, threshold: 5 },
            { id: '500000009', name: 'Extrait de Vanille Pure (100ml)', category: 'ingredients', price: 1200, cost: 750, stock: 15, threshold: 3 },
            { id: '500000010', name: 'Poudre d\'Amande Blanche (500g)', category: 'ingredients', price: 850, cost: 580, stock: 3, threshold: 5 },
            { id: '500000011', name: 'Beurre de Tourage Professionnel 82%', category: 'ingredients', price: 1400, cost: 1050, stock: 0, threshold: 4 },
            { id: '500000012', name: 'Sucre Semoule Fin de Canne (1kg)', category: 'ingredients', price: 20, cost: 12, stock: 80, threshold: 10 },
            { id: '500000013', name: 'Moule en Silicone Chocolat', category: 'utensils', price: 45, cost: 20, stock: 15, threshold: 3 },
            { id: '500000014', name: 'Poche à Douille Jetable (x100)', category: 'utensils', price: 120, cost: 70, stock: 30, threshold: 5 },
            { id: '500000015', name: 'Boîte à Gâteau Premium (x10)', category: 'packaging', price: 80, cost: 45, stock: 50, threshold: 8 },
            { id: '500000016', name: 'Support Carton Rond Doré (x25)', category: 'packaging', price: 60, cost: 30, stock: 40, threshold: 8 },
            { id: '500000017', name: 'Paillettes Alimentaires Dorées', category: 'decoration', price: 35, cost: 15, stock: 25, threshold: 5 },
            { id: '500000018', name: 'Colorant Gel Rouge Fraise', category: 'decoration', price: 25, cost: 12, stock: 18, threshold: 4 }
        ];
        saveProductsToDB();
    }

    // D. Initialize Coworkers Database
    const storedCoworkers = localStorage.getItem(STORAGE_KEYS.COWORKERS);
    if (storedCoworkers) {
        state.coworkers = JSON.parse(storedCoworkers);
    } else {
        // Seed default coworkers: Ahmed, Walid, Hassan
        state.coworkers = [
            { name: 'Ahmed', salesCount: 0, revenueAssisted: 0 },
            { name: 'Walid', salesCount: 0, revenueAssisted: 0 },
            { name: 'Hassan', salesCount: 0, revenueAssisted: 0 }
        ];
        saveCoworkersToDB();
    }

    // E. Initialize Transactions & Sales Logs
    const storedSales = localStorage.getItem(STORAGE_KEYS.SALES);
    if (storedSales) {
        state.sales = JSON.parse(storedSales);
        // Wipe pre-seeded mock transactions to start from 0 DH in production mode
        if (!localStorage.getItem('reda_delice_production_mode')) {
            state.sales = [];
            saveSalesToDB();
            localStorage.setItem('reda_delice_production_mode', 'true');
            // Reset coworker totals
            state.coworkers.forEach(c => {
                c.salesCount = 0;
                c.revenueAssisted = 0;
            });
            saveCoworkersToDB();
        }
    } else {
        state.sales = [];
        saveSalesToDB();
        localStorage.setItem('reda_delice_production_mode', 'true');
    }
}

function saveProductsToDB() { localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(state.products)); }
function saveCoworkersToDB() { localStorage.setItem(STORAGE_KEYS.COWORKERS, JSON.stringify(state.coworkers)); }
function saveSalesToDB() { localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(state.sales)); }

// --- SEEDING RICH HISTORICAL DATA ---
function seedHistoricalSales() {
    return [];
}

// Recalculates affiliate totals from sales log (ensures synchronized stats)
function recalculateCoworkerTotals() {
    // Reset totals
    state.coworkers.forEach(c => {
        c.salesCount = 0;
        c.revenueAssisted = 0;
    });

    // Sum active month sales
    state.sales.forEach(sale => {
        if (sale.employeeAssisted) {
            const worker = state.coworkers.find(c => c.name.toLowerCase() === sale.employeeAssisted.toLowerCase());
            if (worker) {
                worker.salesCount += sale.items.reduce((sum, item) => sum + item.qty, 0);
                worker.revenueAssisted += sale.total;
            }
        }
    });

    saveCoworkersToDB();
}

// ==========================================================================
// SCANNER AUDIO SIGNAL (WEB AUDIO API SYNTH BEEP)
// ==========================================================================
function playScannerBeep() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        // Standard Honeywell POS high beep: 1250 Hz for 80ms
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(1250, audioCtx.currentTime);
        
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);

        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.08);
    } catch (e) {
        console.warn('Audio Context failed to load. User interaction might be required.', e);
    }
}

// ==========================================================================
// TOAST NOTIFICATIONS EMITTER
// ==========================================================================
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Select Icon based on type
    let icon = '';
    if (type === 'success') {
        icon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`;
    } else if (type === 'danger') {
        icon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
    } else {
        icon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
    }

    toast.innerHTML = `${icon}<span>${message}</span>`;
    container.appendChild(toast);

    // Auto delete after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ==========================================================================
// THEME & SESSION INTERFACE MANAGEMENT
// ==========================================================================
function updateThemeUI() {
    const isDark = state.theme === 'dark-theme';
    document.getElementById('theme-text').innerText = isDark ? 'Mode Clair' : 'Mode Sombre';
}

function updateSessionUI() {
    const selectEl = document.getElementById('cashier-select');
    const firstLetter = state.activeCashier.charAt(0).toUpperCase();
    document.getElementById('session-avatar-letter').innerText = firstLetter;
    
    // Update the visual representation in active dropdown
    if (selectEl.value !== state.activeCashier) {
        selectEl.value = state.activeCashier;
    }
}

// ==========================================================================
// PRODUCT CATALOG MANAGEMENT (POS RENDERER)
// ==========================================================================
let activeCategoryFilter = 'all';
let catalogSearchQuery = '';

function renderCatalog() {
    const grid = document.getElementById('products-catalog-grid');
    grid.innerHTML = '';

    const filtered = state.products.filter(p => {
        const matchesCat = activeCategoryFilter === 'all' || p.category === activeCategoryFilter;
        const matchesSearch = p.name.toLowerCase().includes(catalogSearchQuery.toLowerCase()) || 
                              p.id.includes(catalogSearchQuery);
        return matchesCat && matchesSearch;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="empty-cart-state" style="grid-column: 1/-1;"><p>Aucun article trouvé.</p></div>`;
        return;
    }

    filtered.forEach(p => {
        const card = document.createElement('div');
        card.className = `product-card ${p.stock <= 0 ? 'out-of-stock' : ''}`;
        
        let stockLabel = 'En Stock';
        let stockClass = 'good';
        if (p.stock <= 0) {
            stockLabel = 'Rupture';
            stockClass = 'out';
        } else if (p.stock <= p.threshold) {
            stockLabel = `Stock Bas (${p.stock})`;
            stockClass = 'low';
        } else {
            stockLabel = `${p.stock} unités`;
        }

        const categoryLabel = CATEGORIES[p.category] ? CATEGORIES[p.category].name : p.category;

        card.innerHTML = `
            <div class="product-card-info">
                <span class="p-category-tag">${categoryLabel}</span>
                <h3 class="p-title">${p.name}</h3>
                <span class="p-barcode-tag">🎫 ${p.id}</span>
            </div>
            <div class="product-card-footer">
                <span class="p-price-tag">${p.price} DH</span>
                <span class="stock-badge ${stockClass}">${stockLabel}</span>
            </div>
        `;

        if (p.stock > 0) {
            card.addEventListener('click', () => {
                addProductToCart(p.id);
            });
        } else {
            card.addEventListener('click', () => {
                showToast(`"${p.name}" est en rupture de stock !`, 'danger');
            });
        }

        grid.appendChild(card);
    });
}

// Render Simulator barcodes
function renderSimulatorBarcodes() {
    const list = document.getElementById('simulated-barcodes-list');
    list.innerHTML = '';

    state.products.forEach(p => {
        const btn = document.createElement('button');
        btn.className = 'barcode-btn';
        btn.innerHTML = `
            <span class="p-label">${p.name.split(' ')[0]}</span>
            <span>|||| ${p.id}</span>
        `;
        btn.addEventListener('click', () => {
            simulatePhysicalScan(p.id);
        });
        list.appendChild(btn);
    });
}

// ==========================================================================
// CHECKOUT CART CONTROLLER
// ==========================================================================
function addProductToCart(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;

    if (product.stock <= 0) {
        showToast(`Impossible d'ajouter. "${product.name}" est en rupture !`, 'danger');
        return;
    }

    const existingCartItem = state.cart.find(item => item.id === productId);
    if (existingCartItem) {
        if (existingCartItem.qty >= product.stock) {
            showToast(`Alerte stock: Stock max atteint (${product.stock} unités disponibles).`, 'warning');
            return;
        }
        existingCartItem.qty++;
        existingCartItem.total = existingCartItem.qty * existingCartItem.price;
    } else {
        state.cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            qty: 1,
            total: product.price
        });
    }

    playScannerBeep();
    renderCart();
    showToast(`"${product.name}" ajouté au panier.`);
}

function updateCartItemQty(productId, newQty) {
    const product = state.products.find(p => p.id === productId);
    const cartItem = state.cart.find(item => item.id === productId);
    if (!cartItem) return;

    if (newQty <= 0) {
        removeCartItem(productId);
        return;
    }

    if (product && newQty > product.stock) {
        showToast(`Uniquement ${product.stock} unités en stock !`, 'warning');
        return;
    }

    cartItem.qty = newQty;
    cartItem.total = Math.round(cartItem.qty * cartItem.price * 100) / 100;
    renderCart();
}

function removeCartItem(productId) {
    state.cart = state.cart.filter(item => item.id !== productId);
    renderCart();
    showToast('Article retiré du panier.', 'warning');
}

function clearCart() {
    state.cart = [];
    renderCart();
    showToast('Le panier a été vidé.', 'danger');
}

function renderCart() {
    const list = document.getElementById('cart-items-list');
    list.innerHTML = '';

    if (state.cart.length === 0) {
        list.innerHTML = `
            <div class="empty-cart-state">
                <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5">
                    <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                </svg>
                <p>Le panier est vide. Scannez ou sélectionnez des articles pour commencer.</p>
            </div>
        `;
        updatePricingSummary(0);
        document.getElementById('complete-sale-btn').disabled = true;
        return;
    }

    state.cart.forEach(item => {
        const row = document.createElement('div');
        row.className = 'cart-item-row';
        row.innerHTML = `
            <div class="item-details">
                <input type="text" class="item-name-input" value="${item.name}">
                <div class="price-edit-wrap">
                    <input type="number" class="item-price-input" value="${item.price}" min="0">
                    <span style="font-size:0.75rem; color:var(--text-muted);">DH</span>
                </div>
            </div>
            <div class="qty-controls">
                <button class="qty-btn minus-qty">-</button>
                <input type="number" class="qty-val-input" value="${parseFloat(item.qty.toFixed(3))}" min="0.001" step="any">
                <button class="qty-btn plus-qty">+</button>
            </div>
            <div class="item-subtotal-block">
                <span class="item-subtotal">${item.total} DH</span>
                <button class="btn-remove-item">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
            </div>
        `;

        // Listeners for quantity controls
        row.querySelector('.minus-qty').addEventListener('click', () => updateCartItemQty(item.id, item.qty - 1));
        row.querySelector('.plus-qty').addEventListener('click', () => updateCartItemQty(item.id, item.qty + 1));
        row.querySelector('.qty-val-input').addEventListener('change', (e) => {
            const newQty = parseFloat(e.target.value) || 0;
            updateCartItemQty(item.id, newQty);
        });
        row.querySelector('.btn-remove-item').addEventListener('click', () => removeCartItem(item.id));

        // Listeners for name and price overrides
        row.querySelector('.item-name-input').addEventListener('change', (e) => {
            const newName = e.target.value.trim() || 'Article';
            item.name = newName;
            renderCart();
        });

        row.querySelector('.item-price-input').addEventListener('change', (e) => {
            const newPrice = Math.max(0, parseInt(e.target.value) || 0);
            item.price = newPrice;
            item.total = item.qty * newPrice;
            renderCart();
        });

        list.appendChild(row);
    });

    const subtotal = state.cart.reduce((sum, item) => sum + item.total, 0);
    updatePricingSummary(subtotal);
    document.getElementById('complete-sale-btn').disabled = false;
    calculateCashChange();
}

function addCustomItemToCart() {
    const customId = `libre-${Math.floor(1000 + Math.random() * 9000)}`;
    state.cart.push({
        id: customId,
        name: 'Article Libre',
        price: 100,
        qty: 1,
        total: 100
    });

    playScannerBeep();
    renderCart();
    showToast('Article Libre ajouté au panier. Modifiez son nom et son prix directement.');

    // Auto-focus the name field of the new custom item
    setTimeout(() => {
        const rows = document.querySelectorAll('.cart-item-row');
        if (rows.length > 0) {
            const lastRow = rows[rows.length - 1];
            const nameInput = lastRow.querySelector('.item-name-input');
            if (nameInput) {
                nameInput.focus();
                nameInput.select();
            }
        }
    }, 50);
}


function updatePricingSummary(subtotal) {
    const discountPercent = parseInt(document.getElementById('cart-discount').value) || 0;
    const discountAmount = Math.round((subtotal * discountPercent) / 100);
    const taxableTotal = subtotal - discountAmount;
    const taxAmount = Math.round(taxableTotal * TAX_RATE);
    const total = taxableTotal + taxAmount;

    document.getElementById('cart-subtotal').innerText = `${subtotal.toLocaleString()} DH`;
    document.getElementById('cart-tax').innerText = `${taxAmount.toLocaleString()} DH`;
    document.getElementById('cart-total').innerText = `${total.toLocaleString()} DH`;

    // Min Cash Input constraint
    const cashRecEl = document.getElementById('cash-received');
    if (state.activePaymentMethod === 'Espèces' && state.cart.length > 0) {
        if (!cashRecEl.value || parseInt(cashRecEl.value) < total) {
            // suggest total rounded
            cashRecEl.value = Math.ceil(total / 100) * 100;
        }
    } else {
        if (state.cart.length === 0) cashRecEl.value = '';
    }
}

function calculateCashChange() {
    if (state.activePaymentMethod !== 'Espèces' || state.cart.length === 0) {
        document.getElementById('cash-change').innerText = '0,00 DH';
        return;
    }

    const totalText = document.getElementById('cart-total').innerText;
    const total = parseInt(totalText.replace(/\s/g, '').replace('DH', '')) || 0;
    const cashReceived = parseInt(document.getElementById('cash-received').value) || 0;
    
    const change = Math.max(0, cashReceived - total);
    document.getElementById('cash-change').innerText = `${change.toLocaleString()} DH`;

    const completeBtn = document.getElementById('complete-sale-btn');
    if (cashReceived < total) {
        completeBtn.disabled = true;
        document.getElementById('cash-change').innerText = 'Reçu insuffisant !';
    } else {
        completeBtn.disabled = false;
    }
}

// ==========================================================================
// SALE SUBMISSION & CHECKOUT CONTROLLER
// ==========================================================================
function completeSale() {
    if (state.cart.length === 0) return;

    const subtotal = state.cart.reduce((sum, item) => sum + item.total, 0);
    const discountPercent = parseInt(document.getElementById('cart-discount').value) || 0;
    const discountAmount = Math.round((subtotal * discountPercent) / 100);
    const taxableTotal = subtotal - discountAmount;
    const taxAmount = Math.round(taxableTotal * TAX_RATE);
    const total = taxableTotal + taxAmount;

    const employee = document.getElementById('employee-attribution').value;
    const payMethod = state.activePaymentMethod;
    const cashRec = payMethod === 'Espèces' ? parseInt(document.getElementById('cash-received').value) : total;
    const cashChange = payMethod === 'Espèces' ? cashRec - total : 0;

    // A. Stock Levels Deduction
    let outOfStockError = false;
    state.cart.forEach(item => {
        const prod = state.products.find(p => p.id === item.id);
        if (prod) {
            if (prod.stock < item.qty) {
                showToast(`Quantité insuffisante pour "${prod.name}" (${prod.stock} restant)`, 'danger');
                outOfStockError = true;
            }
        }
    });

    if (outOfStockError) return;

    // Deduct stock
    state.cart.forEach(item => {
        const prod = state.products.find(p => p.id === item.id);
        if (prod) {
            prod.stock -= item.qty;
            if (prod.stock <= prod.threshold) {
                showToast(`Attention: stock très bas pour "${prod.name}" (${prod.stock} restants)`, 'warning');
            }
        }
    });
    saveProductsToDB();

    // B. Build Sale Transaction Record
    const now = new Date();
    const cleanDateStr = `${now.getFullYear()}${(now.getMonth()+1).toString().padStart(2,'0')}${now.getDate().toString().padStart(2,'0')}`;
    const dailyCount = state.sales.filter(s => s.id.includes(cleanDateStr)).length + 1;
    const transactionId = `RD-${cleanDateStr}-${dailyCount.toString().padStart(3, '0')}`;

    const newSale = {
        id: transactionId,
        datetime: now.toISOString(),
        cashier: state.activeCashier,
        employeeAssisted: employee,
        paymentMethod: payMethod,
        items: [...state.cart],
        subtotal: subtotal,
        discount: discountPercent,
        tax: taxAmount,
        total: total,
        cashReceived: cashRec,
        cashChange: cashChange
    };

    state.sales.push(newSale);
    saveSalesToDB();

    // C. Attribute sales to Worker (Affiliate)
    if (employee) {
        const worker = state.coworkers.find(c => c.name.toLowerCase() === employee.toLowerCase());
        if (worker) {
            worker.salesCount += state.cart.reduce((sum, item) => sum + item.qty, 0);
            worker.revenueAssisted += total;
            saveCoworkersToDB();
        }
    }

    // D. Refresh views & analytics
    renderCatalog();
    renderSimulatorBarcodes();
    recalculateCoworkerTotals();
    
    // E. Display receipt modal
    openReceiptModal(newSale);
    
    // F. Clear Cart
    state.cart = [];
    document.getElementById('cart-discount').value = 0;
    document.getElementById('cash-received').value = '';
    document.getElementById('employee-attribution').value = '';
    renderCart();

    showToast('Transaction enregistrée avec succès !', 'success');
}

// ==========================================================================
// AFFILIATE SYSTEM: COMMISSION & LEADERBOARD CONTROLLERS
// ==========================================================================
function renderLeaderboard() {
    const list = document.getElementById('leaderboard-list');
    list.innerHTML = '';

    // Sort coworkers by revenueAssisted descending
    const ranked = [...state.coworkers].sort((a, b) => b.revenueAssisted - a.revenueAssisted);

    ranked.forEach((worker, index) => {
        const rank = index + 1;
        const item = document.createElement('div');
        item.className = `leaderboard-item rank-${rank}`;

        item.innerHTML = `
            <div class="rank-badge">${rank}</div>
            <div class="worker-pic">${worker.name.charAt(0)}</div>
            <div class="worker-meta">
                <h4>${worker.name}</h4>
                <span>Attribué ce mois</span>
            </div>
            <div class="worker-value-block">
                <span class="worker-sales-val">${worker.revenueAssisted.toLocaleString()} DH</span>
                <span class="worker-qty-sold">${parseFloat(worker.salesCount.toFixed(3))} articles vendus</span>
            </div>
        `;
        list.appendChild(item);
    });
}

function calculateCommissions() {
    const bonusPool = parseInt(document.getElementById('input-bonus-pool').value) || 0;
    const commissionRate = parseFloat(document.getElementById('input-commission-rate').value) || 0;

    // Update Slider indicators label text
    document.getElementById('val-bonus-pool').innerText = `${bonusPool.toLocaleString()} DH`;
    document.getElementById('val-commission-rate').innerText = `${commissionRate} %`;

    const tbody = document.getElementById('bonus-calculations-tbody');
    tbody.innerHTML = '';

    // Sort coworkers by revenue to establish ranks
    const ranked = [...state.coworkers].sort((a, b) => b.revenueAssisted - a.revenueAssisted);

    // Distribution formula for rank bonuses: 1st (50%), 2nd (30%), 3rd (20%)
    const rankPercentages = [0.50, 0.30, 0.20];

    ranked.forEach((worker, index) => {
        const rankBonus = Math.round(bonusPool * (rankPercentages[index] || 0));
        const commissionBonus = Math.round((worker.revenueAssisted * commissionRate) / 100);
        const totalBonus = rankBonus + commissionBonus;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${worker.name}</strong> <span class="badge-gold" style="font-size:0.55rem; padding: 2px 4px;">Rang ${index+1}</span></td>
            <td>${worker.revenueAssisted.toLocaleString()} DH</td>
            <td>${rankBonus.toLocaleString()} DH</td>
            <td>${commissionBonus.toLocaleString()} DH</td>
            <td><strong class="text-highlight" style="color:var(--success); font-size:0.95rem;">${totalBonus.toLocaleString()} DH</strong></td>
        `;
        tbody.appendChild(row);
    });

    // Update dashboard best employee stats card
    if (ranked.length > 0 && ranked[0].revenueAssisted > 0) {
        document.getElementById('stat-top-employee').innerText = ranked[0].name;
        document.getElementById('stat-top-employee-sales').innerText = `${ranked[0].revenueAssisted.toLocaleString()} DH`;
    } else {
        document.getElementById('stat-top-employee').innerText = 'Aucun';
        document.getElementById('stat-top-employee-sales').innerText = '0 DH attribué';
    }
}

// ==========================================================================
// DYNAMIC SVG ANALYTICS CHARTS ENGINE (HIGH-END NO EXTERNAL SCRIPTS)
// ==========================================================================
function renderSalesTrendsChart() {
    const container = document.getElementById('revenue-trend-chart-container');
    container.innerHTML = '';

    // A. Gather daily sales over the last 15 days
    const dailyData = [];
    const now = new Date();
    
    for (let d = 14; d >= 0; d--) {
        const targetDate = new Date();
        targetDate.setDate(now.getDate() - d);
        const dayStr = targetDate.getDate().toString().padStart(2, '0') + '/' + (targetDate.getMonth()+1).toString().padStart(2, '0');
        
        // Sum total sales matching target day
        const daySales = state.sales.filter(s => {
            const saleDate = new Date(s.datetime);
            return saleDate.getDate() === targetDate.getDate() && 
                   saleDate.getMonth() === targetDate.getMonth() &&
                   saleDate.getFullYear() === targetDate.getFullYear();
        });

        const dayTotal = daySales.reduce((sum, s) => sum + s.total, 0);
        dailyData.push({ label: dayStr, value: dayTotal });
    }

    const maxVal = Math.max(...dailyData.map(d => d.value), 1000); // at least 1000 DH cap
    const gridYMax = Math.ceil(maxVal / 1000) * 1000;

    // B. Build inline SVG element
    const width = container.clientWidth || 500;
    const height = 220;
    const paddingLeft = 60;
    const paddingRight = 20;
    const paddingTop = 20;
    const paddingBottom = 30;

    const chartW = width - paddingLeft - paddingRight;
    const chartH = height - paddingTop - paddingBottom;

    let svgContent = `<svg width="100%" height="100%" viewBox="0 0 ${width} ${height}" style="overflow:visible;">`;

    // C. Draw chart grids Y
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
        const yVal = Math.round((gridYMax / steps) * i);
        const yPos = height - paddingBottom - (chartH * (i / steps));
        
        svgContent += `
            <line x1="${paddingLeft}" y1="${yPos}" x2="${width - paddingRight}" y2="${yPos}" stroke="var(--chart-grid)" stroke-width="1" stroke-dasharray="4,4" />
            <text x="${paddingLeft - 10}" y="${yPos + 4}" fill="var(--text-secondary)" font-size="9" text-anchor="end" font-family="var(--font-heading)">${yVal.toLocaleString()} DH</text>
        `;
    }

    // D. Compute Coordinate points
    const points = [];
    const stepX = chartW / (dailyData.length - 1);
    
    dailyData.forEach((d, idx) => {
        const x = paddingLeft + (stepX * idx);
        const percentY = d.value / gridYMax;
        const y = height - paddingBottom - (chartH * percentY);
        points.push({ x, y, label: d.label, val: d.value });
    });

    // E. Draw Area Fill & Polyline path
    let polylinePointsStr = points.map(p => `${p.x},${p.y}`).join(' ');
    let areaPointsStr = `${paddingLeft},${height - paddingBottom} ` + polylinePointsStr + ` ${width - paddingRight},${height - paddingBottom}`;

    svgContent += `<polygon points="${areaPointsStr}" fill="var(--chart-fill)" />`;
    svgContent += `<polyline points="${polylinePointsStr}" fill="none" stroke="var(--chart-line)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />`;

    // F. Draw nodes and label axis X
    points.forEach((p, idx) => {
        svgContent += `
            <circle cx="${p.x}" cy="${p.y}" r="4" fill="var(--bg-surface)" stroke="var(--chart-line)" stroke-width="2" style="cursor:pointer;" class="chart-node">
                <title>${p.label}: ${p.val.toLocaleString()} DH</title>
            </circle>
        `;

        // Render every alternate label on X axis to avoid text crowding
        if (idx % 2 === 0) {
            svgContent += `
                <text x="${p.x}" y="${height - 10}" fill="var(--text-secondary)" font-size="9" text-anchor="middle" font-family="var(--font-heading)">${p.label}</text>
            `;
        }
    });

    svgContent += `</svg>`;
    container.innerHTML = svgContent;
}

function renderCategoryDonutChart() {
    const container = document.getElementById('category-distribution-chart-container');
    container.innerHTML = '';

    // Initialize category revenues
    const categoryRevenues = {};
    Object.keys(CATEGORIES).forEach(cat => {
        categoryRevenues[cat] = 0;
    });

    state.sales.forEach(sale => {
        sale.items.forEach(item => {
            const p = state.products.find(prod => prod.id === item.id);
            if (p) {
                const cat = p.category || 'ingredients';
                if (categoryRevenues[cat] === undefined) {
                    categoryRevenues[cat] = 0;
                }
                categoryRevenues[cat] += item.total;
            }
        });
    });

    const totalRev = Object.values(categoryRevenues).reduce((sum, rev) => sum + rev, 0) || 1;

    const size = 180;
    const r = 50;
    const cx = size / 2;
    const cy = size / 2;
    const strokeWidth = 14;
    const circ = 2 * Math.PI * r;

    let svgCircles = '';
    let legendHTML = '<div class="donut-chart-legend" style="display:flex; flex-direction:column; gap:6px; margin-left: 10px;">';
    let currentOffset = 0;

    Object.keys(CATEGORIES).forEach(catKey => {
        const cat = CATEGORIES[catKey];
        const revenue = categoryRevenues[catKey] || 0;
        const percent = totalRev > 1 ? Math.round((revenue / totalRev) * 100) : 0;

        if (percent > 0) {
            const dashArray = `${(percent / 100) * circ} ${circ}`;
            const dashOffset = `-${currentOffset}`;

            svgCircles += `
                <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${cat.color}" stroke-width="${strokeWidth}" 
                        stroke-dasharray="${dashArray}" stroke-dashoffset="${dashOffset}" transform="rotate(-90 ${cx} ${cy})" stroke-linecap="round" />
            `;
            currentOffset += (percent / 100) * circ;
        }

        legendHTML += `
            <div style="display:flex; align-items:center; gap:8px; font-size:0.75rem;">
                <span style="display:inline-block; width:10px; height:10px; border-radius:3px; background-color:${cat.color};"></span>
                <span>${cat.name}: <strong>${percent}%</strong></span>
            </div>
        `;
    });
    legendHTML += '</div>';

    const svg = `
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
            <!-- Base grey circle -->
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--chart-grid)" stroke-width="${strokeWidth}" />
            
            <!-- Dynamic segments -->
            ${svgCircles}
            
            <!-- Center Label block -->
            <text x="${cx}" y="${cy - 4}" fill="var(--text-primary)" font-size="16" font-weight="700" text-anchor="middle" font-family="var(--font-heading)">
                ${(totalRev > 1 ? totalRev : 0).toLocaleString()}
            </text>
            <text x="${cx}" y="${cy + 12}" fill="var(--text-secondary)" font-size="8" font-weight="500" text-anchor="middle" font-family="var(--font-heading)" letter-spacing="0.05em">
                REVENU DH
            </text>
        </svg>
        ${legendHTML}
    `;

    container.innerHTML = svg;
    container.style.display = 'flex';
    container.style.alignItems = 'center';
    container.style.justifyContent = 'space-around';
}

function updateGeneralDashboardStats() {
    // A. Revenue (This Month / Current state)
    const totalRev = state.sales.reduce((sum, s) => sum + s.total, 0);
    document.getElementById('stat-revenue').innerText = `${totalRev.toLocaleString()} DH`;

    // B. Sales count
    document.getElementById('stat-sales-count').innerText = state.sales.length;

    // C. Low stock critical products
    const lowStockCount = state.products.filter(p => p.stock <= p.threshold).length;
    document.getElementById('stat-low-stock').innerText = lowStockCount;

    const lowStockEl = document.getElementById('stat-low-stock-desc');
    if (lowStockCount > 0) {
        lowStockEl.innerText = `${lowStockCount} articles demandent réapprovisionnement`;
        lowStockEl.className = 'stat-trend trend-danger';
    } else {
        lowStockEl.innerText = 'Tout le stock est correct';
        lowStockEl.className = 'stat-trend trend-success';
    }
}

// ==========================================================================
// INVENTORY MANAGER PANEL
// ==========================================================================
let inventorySearchQuery = '';
let inventoryCategoryFilter = 'all';
let inventoryStockFilter = 'all';

function renderInventoryTable() {
    const tbody = document.getElementById('inventory-table-body');
    tbody.innerHTML = '';

    const filtered = state.products.filter(p => {
        const matchesQuery = p.name.toLowerCase().includes(inventorySearchQuery.toLowerCase()) || 
                             p.id.includes(inventorySearchQuery);
        const matchesCategory = inventoryCategoryFilter === 'all' || p.category === inventoryCategoryFilter;
        
        let matchesStock = true;
        if (inventoryStockFilter === 'low') {
            matchesStock = p.stock > 0 && p.stock <= p.threshold;
        } else if (inventoryStockFilter === 'out') {
            matchesStock = p.stock <= 0;
        } else if (inventoryStockFilter === 'good') {
            matchesStock = p.stock > p.threshold;
        }

        return matchesQuery && matchesCategory && matchesStock;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding: 30px; color:var(--text-muted);">Aucun article dans l'inventaire correspondant aux critères.</td></tr>`;
        return;
    }

    filtered.forEach(p => {
        const row = document.createElement('tr');
        
        let statusText = 'Normal';
        let statusClass = 'normal';
        if (p.stock <= 0) {
            statusText = 'Rupture';
            statusClass = 'rupture';
        } else if (p.stock <= p.threshold) {
            statusText = 'Critique';
            statusClass = 'low';
        }

        row.innerHTML = `
            <td style="font-family:var(--font-mono); font-weight: 600;">${p.id}</td>
            <td><strong>${p.name}</strong></td>
            <td>${CATEGORIES[p.category] ? CATEGORIES[p.category].name : p.category}</td>
            <td><strong>${p.price} DH</strong></td>
            <td style="color:var(--text-secondary);">${p.cost ? `${p.cost} DH` : '-'}</td>
            <td><strong>${p.stock}</strong></td>
            <td><span class="badge-status ${statusClass}">${statusText}</span></td>
            <td>
                <div class="action-buttons-group">
                    <button class="btn-restock-pill" onclick="quickRestockProduct('${p.id}', 10)">+10</button>
                    <button class="btn-restock-pill" onclick="quickRestockProduct('${p.id}', 50)">+50</button>
                    <button class="btn-icon-only edit-action-btn" title="Modifier le produit">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    </button>
                    <button class="btn-icon-only delete-action-btn" style="border-color:var(--danger); color:var(--danger);" title="Supprimer le produit">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                </div>
            </td>
        `;

        row.querySelector('.edit-action-btn').addEventListener('click', () => openProductModal(p.id));
        row.querySelector('.delete-action-btn').addEventListener('click', () => deleteProduct(p.id));

        tbody.appendChild(row);
    });
}

function quickRestockProduct(productId, amount) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;

    product.stock += amount;
    saveProductsToDB();
    renderInventoryTable();
    renderCatalog();
    renderSimulatorBarcodes();
    updateGeneralDashboardStats();
    showToast(`Stock mis à jour pour "${product.name}" (+${amount} unités).`);
}

// --- ADD/EDIT PRODUCT MODAL TRIGGER FLOW ---
function openProductModal(productId = null) {
    const modal = document.getElementById('product-modal');
    const form = document.getElementById('product-form');
    form.reset();

    if (productId) {
        document.getElementById('modal-product-title').innerText = 'Modifier l\'Article';
        const p = state.products.find(item => item.id === productId);
        if (p) {
            document.getElementById('modal-product-id').value = p.id;
            document.getElementById('p-barcode').value = p.id;
            document.getElementById('p-barcode').disabled = true; // cannot change barcode primary key
            document.getElementById('p-name').value = p.name;
            document.getElementById('p-category').value = p.category;
            document.getElementById('p-price').value = p.price;
            document.getElementById('p-cost').value = p.cost || '';
            document.getElementById('p-stock').value = p.stock;
            document.getElementById('p-low-threshold').value = p.threshold;
        }
    } else {
        document.getElementById('modal-product-title').innerText = 'Ajouter un Nouveau Produit';
        document.getElementById('modal-product-id').value = '';
        document.getElementById('p-barcode').disabled = false;
        document.getElementById('p-low-threshold').value = 5;
    }

    modal.classList.add('active');
}

function closeProductModal() {
    document.getElementById('product-modal').classList.remove('active');
}

function saveProductSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('p-barcode').value.trim();
    const name = document.getElementById('p-name').value.trim();
    const category = document.getElementById('p-category').value;
    const price = parseInt(document.getElementById('p-price').value) || 0;
    const cost = parseInt(document.getElementById('p-cost').value) || 0;
    const stock = parseInt(document.getElementById('p-stock').value) || 0;
    const threshold = parseInt(document.getElementById('p-low-threshold').value) || 5;

    const modalId = document.getElementById('modal-product-id').value;

    if (modalId) {
        // Edit Mode
        const pIndex = state.products.findIndex(prod => prod.id === modalId);
        if (pIndex !== -1) {
            state.products[pIndex] = { ...state.products[pIndex], name, category, price, cost, stock, threshold };
            showToast('Produit mis à jour.');
        }
    } else {
        // Create Mode - barcode conflict check
        if (state.products.some(prod => prod.id === id)) {
            showToast('Erreur: Ce code-barres existe déjà !', 'danger');
            return;
        }

        state.products.push({ id, name, category, price, cost, stock, threshold });
        showToast('Nouveau produit enregistré dans la base !');
    }

    saveProductsToDB();
    closeProductModal();
    renderInventoryTable();
    renderCatalog();
    renderSimulatorBarcodes();
    updateGeneralDashboardStats();
}

function deleteProduct(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;

    if (confirm(`Voulez-vous vraiment supprimer définitivement "${product.name}" ?`)) {
        state.products = state.products.filter(p => p.id !== productId);
        saveProductsToDB();
        renderInventoryTable();
        renderCatalog();
        renderSimulatorBarcodes();
        updateGeneralDashboardStats();
        showToast('Article supprimé de la base.', 'danger');
    }
}

// Helper: barcode autogenerate in modal
function generateRandomBarcode() {
    const code = Math.floor(100000000 + Math.random() * 900000000).toString();
    document.getElementById('p-barcode').value = code;
    showToast('Code-barres aléatoire généré.');
}

// ==========================================================================
// AUDIT SALES REPORTS TABLE & CSV EXPORTS
// ==========================================================================
let reportFilterEmployee = 'all';
let reportDateStart = '';
let reportDateEnd = '';

function renderReportsTable() {
    const tbody = document.getElementById('reports-table-body');
    tbody.innerHTML = '';

    // Apply Filter logic
    const filteredSales = state.sales.filter(sale => {
        const saleDate = new Date(sale.datetime);
        saleDate.setHours(0,0,0,0);
        
        let matchesEmployee = true;
        if (reportFilterEmployee === 'none') {
            matchesEmployee = !sale.employeeAssisted;
        } else if (reportFilterEmployee !== 'all') {
            matchesEmployee = sale.employeeAssisted === reportFilterEmployee;
        }

        let matchesDateStart = true;
        if (reportDateStart) {
            const start = new Date(reportDateStart);
            start.setHours(0,0,0,0);
            matchesDateStart = saleDate >= start;
        }

        let matchesDateEnd = true;
        if (reportDateEnd) {
            const end = new Date(reportDateEnd);
            end.setHours(0,0,0,0);
            matchesDateEnd = saleDate <= end;
        }

        return matchesEmployee && matchesDateStart && matchesDateEnd;
    });

    // Reverse to show newest transactions first
    const sortedSales = [...filteredSales].reverse();

    if (sortedSales.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:30px; color:var(--text-muted);">Aucune transaction correspondante trouvée.</td></tr>`;
        return;
    }

    sortedSales.forEach(sale => {
        const dt = new Date(sale.datetime);
        const datetimeStr = `${dt.getDate().toString().padStart(2,'0')}/${(dt.getMonth()+1).toString().padStart(2,'0')}/${dt.getFullYear()} ${dt.getHours().toString().padStart(2,'0')}:${dt.getMinutes().toString().padStart(2,'0')}`;
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${datetimeStr}</td>
            <td style="font-family:var(--font-mono); font-weight:600;">${sale.id}</td>
            <td>${sale.cashier}</td>
            <td><span class="${sale.employeeAssisted ? 'badge-gold' : 'helper-text'}">${sale.employeeAssisted || 'Direct'}</span></td>
            <td><span class="badge-status normal" style="background-color:var(--bg-surface-light);">${sale.paymentMethod}</span></td>
            <td>${sale.subtotal.toLocaleString()} DH</td>
            <td>${sale.discount > 0 ? `${sale.discount}%` : '-'}</td>
            <td><strong>${sale.total.toLocaleString()} DH</strong></td>
            <td>
                <button class="btn-icon-only print-reprint-btn" title="Réimprimer le ticket">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                </button>
            </td>
        `;

        row.querySelector('.print-reprint-btn').addEventListener('click', () => openReceiptModal(sale));

        tbody.appendChild(row);
    });
}

// --- CSV EXPORTER (EXCEL COMPATIBLE) ---
function exportSalesToCSV() {
    if (state.sales.length === 0) {
        showToast('Aucune donnée de transaction à exporter.', 'danger');
        return;
    }

    let csvContent = "\ufeff"; // BOM wrapper to force UTF-8 support in Excel
    csvContent += "ID Transaction,Date & Heure,Caissier,Collaborateur (Affilié),Mode Paiement,Sous-total (DH),Remise (%),TVA (DH),Total Général (DH)\r\n";

    state.sales.forEach(sale => {
        const dt = new Date(sale.datetime);
        const datetimeStr = `${dt.getFullYear()}-${(dt.getMonth()+1).toString().padStart(2,'0')}-${dt.getDate().toString().padStart(2,'0')} ${dt.getHours().toString().padStart(2,'0')}:${dt.getMinutes().toString().padStart(2,'0')}`;
        
        const row = [
            sale.id,
            datetimeStr,
            `"${sale.cashier}"`,
            `"${sale.employeeAssisted || 'Vente Directe'}"`,
            `"${sale.paymentMethod}"`,
            sale.subtotal,
            sale.discount,
            sale.tax,
            sale.total
        ].join(",");

        csvContent += row + "\r\n";
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `reda_delice_ventes_${new Date().toISOString().slice(0,10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast('Fichier Excel/CSV téléchargé !');
}

// ==========================================================================
// RECEIPT GENERATOR & PRINTER MODAL
// ==========================================================================
function openReceiptModal(sale) {
    const modal = document.getElementById('receipt-modal');

    // Fill elements
    document.getElementById('r-ticket-id').innerText = sale.id;
    
    const dt = new Date(sale.datetime);
    const dateStr = `${dt.getDate().toString().padStart(2,'0')}/${(dt.getMonth()+1).toString().padStart(2,'0')}/${dt.getFullYear()} ${dt.getHours().toString().padStart(2,'0')}:${dt.getMinutes().toString().padStart(2,'0')}`;
    document.getElementById('r-date').innerText = dateStr;
    document.getElementById('r-cashier').innerText = sale.cashier;
    document.getElementById('r-employee').innerText = sale.employeeAssisted || '--';
    document.getElementById('r-method').innerText = sale.paymentMethod;

    // Fill Cart rows list
    const tbody = document.getElementById('r-items-tbody');
    tbody.innerHTML = '';

    sale.items.forEach(item => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="align-left">${item.name}</td>
            <td class="align-center">x${parseFloat(item.qty.toFixed(3))}</td>
            <td class="align-right">${item.total.toLocaleString()} DH</td>
        `;
        tbody.appendChild(row);
    });

    // Calculations
    document.getElementById('r-subtotal').innerText = `${sale.subtotal.toLocaleString()} DH`;
    document.getElementById('r-discount').innerText = `${sale.discount}%`;
    document.getElementById('r-tax').innerText = `${sale.tax.toLocaleString()} DH`;
    document.getElementById('r-total').innerText = `${sale.total.toLocaleString()} DH`;
    document.getElementById('r-received').innerText = `${sale.cashReceived.toLocaleString()} DH`;
    document.getElementById('r-change').innerText = `${sale.cashChange.toLocaleString()} DH`;

    modal.classList.add('active');
}

function closeReceiptModal() {
    document.getElementById('receipt-modal').classList.remove('active');
}

function triggerReceiptPrint() {
    window.print();
}

// ==========================================================================
// PHYSICAL & SIMULATED KEYBOARD SCANNER ATTRIBUTES HOOK
// ==========================================================================
function simulatePhysicalScan(barcode) {
    const input = document.getElementById('manual-barcode-input');
    input.value = barcode;
    processBarcodeScan(barcode);
}

function processBarcodeScan(barcode) {
    const p = state.products.find(prod => prod.id === barcode);
    if (p) {
        addProductToCart(p.id);
        
        // Flash simulation bar green briefly
        const simEl = document.querySelector('.scanner-simulation-bar');
        simEl.style.borderColor = 'var(--success)';
        simEl.style.boxShadow = '0 0 15px rgba(16, 185, 129, 0.4)';
        setTimeout(() => {
            simEl.style.borderColor = 'var(--border-color)';
            simEl.style.boxShadow = 'var(--shadow-soft)';
        }, 800);

        document.getElementById('manual-barcode-input').value = '';
    } else {
        showToast(`Code-barres "${barcode}" non reconnu !`, 'danger');
    }
}

// Global Keydown Buffer logic for standard USB hardware scanners
window.addEventListener('keydown', (e) => {
    // Avoid hooks in standard form fields like names, costs, stocks
    const activeEl = document.activeElement;
    if (activeEl && activeEl.tagName === 'INPUT' && activeEl.id !== 'manual-barcode-input' && activeEl.id !== 'search-product') {
        return; 
    }

    const currentTime = Date.now();
    
    // USB Hardware Scanners operate rapidly
    if (currentTime - lastKeyTime > SCANNER_TIMING_THRESHOLD) {
        // clear buffer if timeout (user typed key instead of machine scan)
        scanBuffer = '';
    }

    lastKeyTime = currentTime;

    // Filter printable characters
    if (e.key.length === 1) {
        scanBuffer += e.key;
    }

    // Hardware Scanner typical terminates scanning with an 'Enter' character
    if (e.key === 'Enter') {
        if (scanBuffer.length >= 4) {
            e.preventDefault();
            const scannedBarcode = scanBuffer.trim();
            processBarcodeScan(scannedBarcode);
            scanBuffer = '';
        }
    }
});

// ==========================================================================
// PAGE CONTROLLER NAVIGATION & INITS
// ==========================================================================
function setupEventListeners() {
    // A. Navigation click tab switcher
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(btn => {
        btn.addEventListener('click', () => {
            navItems.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const tabId = btn.getAttribute('data-tab');
            document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
            document.getElementById(`tab-${tabId}`).classList.add('active');

            // Force refresh relative panel content
            if (tabId === 'dashboard') {
                renderLeaderboard();
                calculateCommissions();
                renderSalesTrendsChart();
                renderCategoryDonutChart();
            } else if (tabId === 'inventory') {
                renderInventoryTable();
            } else if (tabId === 'reports') {
                renderReportsTable();
            }
        });
    });

    // B. Theme Toggle Click
    document.getElementById('theme-toggle').addEventListener('click', () => {
        state.theme = state.theme === 'dark-theme' ? 'light-theme' : 'dark-theme';
        document.body.className = state.theme;
        localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
        updateThemeUI();
        
        // Refresh charts (to adapt grid lines)
        if (document.getElementById('tab-dashboard').classList.contains('active')) {
            renderSalesTrendsChart();
            renderCategoryDonutChart();
        }
    });

    // C. Cashier Select Click
    document.getElementById('cashier-select').addEventListener('change', (e) => {
        state.activeCashier = e.target.value;
        localStorage.setItem(STORAGE_KEYS.CASHIER, state.activeCashier);
        updateSessionUI();
        showToast(`Session caissier active: ${state.activeCashier}`);
    });

    // D. POS: Product Search
    document.getElementById('search-product').addEventListener('input', (e) => {
        catalogSearchQuery = e.target.value;
        renderCatalog();
    });

    // POS: Category filters
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeCategoryFilter = btn.getAttribute('data-category');
            renderCatalog();
        });
    });

    // POS: Discount Change
    document.getElementById('cart-discount').addEventListener('input', () => {
        const subtotal = state.cart.reduce((sum, item) => sum + item.total, 0);
        updatePricingSummary(subtotal);
    });

    // POS: Clear Cart Button
    document.getElementById('clear-cart-btn').addEventListener('click', clearCart);

    // POS: Add Custom Item (Article Libre) Button
    document.getElementById('add-custom-item-btn').addEventListener('click', addCustomItemToCart);

    // POS: Payment Method selector
    const payBtns = document.querySelectorAll('.payment-method-btn');
    payBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            payBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.activePaymentMethod = btn.getAttribute('data-method');
            
            const cashInputs = document.getElementById('cash-payment-inputs');
            if (state.activePaymentMethod === 'Espèces') {
                cashInputs.style.display = 'block';
            } else {
                cashInputs.style.display = 'none';
            }
            
            const subtotal = state.cart.reduce((sum, item) => sum + item.total, 0);
            updatePricingSummary(subtotal);
        });
    });

    // POS: Cash inputs trigger change
    document.getElementById('cash-received').addEventListener('input', calculateCashChange);

    // POS: Complete sale button checkout trigger
    document.getElementById('complete-sale-btn').addEventListener('click', completeSale);

    // E. Manual Simulator Scan Button
    document.getElementById('manual-scan-btn').addEventListener('click', () => {
        const barcodeVal = document.getElementById('manual-barcode-input').value.trim();
        if (barcodeVal) {
            processBarcodeScan(barcodeVal);
        } else {
            showToast('Veuillez entrer un code-barres.', 'warning');
        }
    });

    // F. Dashboard: Slider change estimations
    document.getElementById('input-bonus-pool').addEventListener('input', calculateCommissions);
    document.getElementById('input-commission-rate').addEventListener('input', calculateCommissions);

    // G. Inventory: Inline Search
    document.getElementById('inventory-search').addEventListener('input', (e) => {
        inventorySearchQuery = e.target.value;
        renderInventoryTable();
    });

    document.getElementById('inventory-filter-category').addEventListener('change', (e) => {
        inventoryCategoryFilter = e.target.value;
        renderInventoryTable();
    });

    document.getElementById('inventory-filter-stock').addEventListener('change', (e) => {
        inventoryStockFilter = e.target.value;
        renderInventoryTable();
    });

    // Inventory: Add product modal click
    document.getElementById('add-product-btn').addEventListener('click', () => openProductModal());
    document.getElementById('generate-barcode-btn').addEventListener('click', generateRandomBarcode);
    document.getElementById('product-form').addEventListener('submit', saveProductSubmit);

    // H. Reports: Filters and CSV Exporter
    document.getElementById('report-filter-employee').addEventListener('change', (e) => {
        reportFilterEmployee = e.target.value;
        renderReportsTable();
    });

    document.getElementById('report-date-start').addEventListener('change', (e) => {
        reportDateStart = e.target.value;
        renderReportsTable();
    });

    document.getElementById('report-date-end').addEventListener('change', (e) => {
        reportDateEnd = e.target.value;
        renderReportsTable();
    });

    document.getElementById('export-csv-btn').addEventListener('click', exportSalesToCSV);
}

// Initialise reports dates (defaulting to last 30 days)
function setupReportsInitialDates() {
    const now = new Date();
    const start = new Date();
    start.setDate(now.getDate() - 30);
    
    document.getElementById('report-date-start').value = start.toISOString().slice(0, 10);
    document.getElementById('report-date-end').value = now.toISOString().slice(0, 10);
    
    reportDateStart = start.toISOString().slice(0, 10);
    reportDateEnd = now.toISOString().slice(0, 10);
}

// --- BOOTSTRAP INITIALIZATION ---
window.addEventListener('DOMContentLoaded', () => {
    initDB();
    setupReportsInitialDates();
    setupEventListeners();
    
    // Initial Render calls
    renderCatalog();
    renderSimulatorBarcodes();
    renderCart();
    
    updateGeneralDashboardStats();
    renderLeaderboard();
    calculateCommissions();
    
    // Delay rendering of SVG charts slightly to allow containers width calculations to align correctly
    setTimeout(() => {
        renderSalesTrendsChart();
        renderCategoryDonutChart();
    }, 200);

    // Initial alert for low stock items on load
    const lowStockCount = state.products.filter(p => p.stock <= p.threshold).length;
    if (lowStockCount > 0) {
        showToast(`Alerte de Stock: ${lowStockCount} articles ont un stock critique !`, 'warning');
    }
});
