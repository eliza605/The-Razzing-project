// --- 1. ГЛОБАЛЬНЫЕ КОНСТАНТЫ ---
const STORAGE = { adminSession: 'fightclub_admin_session' };
const FAV_KEY = 'fightclub_favorites';
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'fightclub2026';

// --- 2. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ---
function readJSON(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value === null ? fallback : value;
    } catch (e) {
        return fallback;
    }
}

function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

// --- 3. КОРЗИНА ---
function updateCartCount() {
    const cart = readJSON('cart', []);
    const totalQty = Array.isArray(cart)
        ? cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0)
        : 0;
    const el = document.getElementById('cart-count');
    if (el) el.textContent = totalQty;
}

// Добавление в корзину (с учётом молока, сиропа, размера)
document.addEventListener('click', function (e) {
    const button = e.target.closest('.add-to-cart');
    if (!button) return;

    const card = button.closest('.product-card');
    if (!card) return;

    const title = card.querySelector('.product-title').textContent.trim();

    let basePrice = parseInt(
        card.querySelector('.product-price').textContent.replace(/\D/g, ''),
        10
    ) || 0;

    const milkSelect = card.querySelector('.milk-select');
    const syrupSelect = card.querySelector('.syrup-select');
    const sizeSelect = card.querySelector('.size-select');

    let milk = '';
    let syrup = '';
    let size = '';

    if (milkSelect) {
        milk = milkSelect.value;
        if (milk === 'Миндальное' || milk === 'Овсяное') basePrice += 50;
    }
    if (syrupSelect) {
        syrup = syrupSelect.value;
        if (syrup === 'Ваниль' || syrup === 'Карамель') basePrice += 40;
    }
    if (sizeSelect) {
        size = sizeSelect.value;
    }

    const imgEl = card.querySelector('.product-img');
    const img = imgEl ? (imgEl.getAttribute('src') || '') : '';

    const cart = readJSON('cart', []);
    const safeCart = Array.isArray(cart) ? cart : [];

    const existingItem = safeCart.find(item =>
        item.title === title &&
        Number(item.price) === basePrice &&
        item.milk === milk &&
        item.syrup === syrup &&
        item.size === size
    );

    if (existingItem) {
        existingItem.qty = (Number(existingItem.qty) || 0) + 1;
    } else {
        safeCart.push({
            title, price: basePrice, img, qty: 1, milk, syrup, size
        });
    }

    localStorage.setItem('cart', JSON.stringify(safeCart));
    updateCartCount();

    if (button.dataset.busy) return;
    button.dataset.busy = '1';
    const originalText = button.textContent;
    button.textContent = 'Добавлено!';
    button.style.backgroundColor = '#4CAF50';
    setTimeout(function () {
        button.textContent = originalText;
        button.style.backgroundColor = '';
        delete button.dataset.busy;
    }, 1000);
});

// --- 4. МЕНЮ И АВТОРИЗАЦИЯ ---
function initBurger() {
    const burger = document.getElementById('burger');
    const nav = document.getElementById('nav');
    if (burger && nav) {
        burger.setAttribute('aria-expanded', 'false');
        burger.addEventListener('click', function () {
            const isOpen = nav.classList.toggle('active');
            burger.setAttribute('aria-expanded', String(isOpen));
        });
        nav.addEventListener('click', function (e) {
            if (e.target.closest('a')) {
                nav.classList.remove('active');
                burger.setAttribute('aria-expanded', 'false');
            }
        });
    }
}

function initAuthLink() {
    const currentUser = localStorage.getItem('currentUser');
    const authLink = document.getElementById('auth-link');
    if (authLink) {
        if (currentUser) {
            authLink.textContent = 'Личный кабинет';
            authLink.href = 'profile.html';
        } else {
            authLink.textContent = 'Вход';
            authLink.href = 'login.html';
        }
    }
}

function logout() {
    localStorage.removeItem('currentUser');
    alert('Вы вышли из клуба.');
    window.location.href = 'index.html';
}

// --- 5. ИЗБРАННОЕ ---
function favOwner() {
    return localStorage.getItem('currentUser') || 'guest';
}

function getFavorites() {
    const all = readJSON(FAV_KEY, {});
    const safe = (all && typeof all === 'object' && !Array.isArray(all)) ? all : {};
    const arr = safe[favOwner()];
    return Array.isArray(arr) ? arr.map(Number) : [];
}

function saveFavorites(ids) {
    const all = readJSON(FAV_KEY, {});
    const safe = (all && typeof all === 'object' && !Array.isArray(all)) ? all : {};
    safe[favOwner()] = ids;
    localStorage.setItem(FAV_KEY, JSON.stringify(safe));
}

function isFavorite(id) {
    return getFavorites().indexOf(Number(id)) !== -1;
}

function toggleFavorite(id) {
    const ids = getFavorites();
    const n = Number(id);
    const i = ids.indexOf(n);
    if (i === -1) ids.push(n); else ids.splice(i, 1);
    saveFavorites(ids);
    syncFavButtons();
    return i === -1;
}

function syncFavButtons() {
    document.querySelectorAll('.fav-btn').forEach(function (btn) {
        const active = isFavorite(btn.dataset.id);
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
        btn.textContent = active ? '♥' : '♡';
        btn.title = active ? 'Убрать из избранного' : 'В избранное';
    });
}

document.addEventListener('click', function (e) {
    const btn = e.target.closest('.fav-btn');
    if (!btn) return;
    e.preventDefault();
    const added = toggleFavorite(btn.dataset.id);
    if (window.showFavToast) window.showFavToast(added);
});

// --- 6. АДМИН-ПАНЕЛЬ ---
const AdminPanel = {
    products: [],
    isLoggedIn() { return sessionStorage.getItem(STORAGE.adminSession) === '1'; },
    login(user, pass) {
        if (user === ADMIN_USER && pass === ADMIN_PASS) {
            sessionStorage.setItem(STORAGE.adminSession, '1');
            return true;
        }
        return false;
    },
    logout() { sessionStorage.removeItem(STORAGE.adminSession); },
    init() {
        const loginView = document.getElementById('login-view');
        const adminView = document.getElementById('admin-view');
        if (!loginView || !adminView) return;

        if (this.isLoggedIn()) this.showAdmin();
        else this.showLogin();

        const loginBtn = document.getElementById('login-btn');
        if (loginBtn) {
            loginBtn.addEventListener('click', () => {
                const u = document.getElementById('login-user').value.trim();
                const p = document.getElementById('login-pass').value.trim();
                if (this.login(u, p)) this.showAdmin();
                else document.getElementById('login-error').classList.remove('hidden');
            });
        }

        const form = document.getElementById('product-form');
        if (form) {
            form.addEventListener('submit', e => {
                e.preventDefault();
                this.saveFromForm();
            });
        }

        const resetBtn = document.getElementById('reset-btn');
        if (resetBtn) resetBtn.addEventListener('click', () => this.resetForm());

        const exportBtn = document.getElementById('export-btn');
        if (exportBtn) exportBtn.addEventListener('click', () => this.exportJson());

        const copyBtn = document.getElementById('copy-btn');
        if (copyBtn) copyBtn.addEventListener('click', () => this.copyExport());
    },
    showLogin() {
        document.getElementById('login-view').classList.remove('hidden');
        document.getElementById('admin-view').classList.add('hidden');
    },
    showAdmin() {
        document.getElementById('login-view').classList.add('hidden');
        document.getElementById('admin-view').classList.remove('hidden');
        this.load();
        this.renderTable();
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) logoutBtn.onclick = () => { this.logout(); location.reload(); };
    },
    load() { this.products = getProducts(); },
    persist() { if (typeof saveProducts === 'function') saveProducts(this.products); },
    renderTable() {
        const tbody = document.getElementById('products-tbody');
        if (!tbody) return;
        if (!this.products.length) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#888;">Товаров нет</td></tr>';
            return;
        }
        tbody.innerHTML = this.products.map(p => `
            <tr>
                <td>${p.id}</td>
                <td>${escapeHtml(p.title)}</td>
                <td>${p.category === 'coffee' ? '☕ Кофе' : '👕 Мерч'}</td>
                <td>${p.price} ₽</td>
                <td>${p.active ? '✅ Да' : '❌ Нет'}</td>
                <td class="actions">
                    <button data-action="edit" data-id="${p.id}">✏️</button>
                    <button data-action="toggle" data-id="${p.id}">${p.active ? '👁️' : '🙈'}</button>
                    <button data-action="delete" data-id="${p.id}">🗑️</button>
                </td>
            </tr>`).join('');

        tbody.querySelectorAll('button[data-action]').forEach(btn => {
            const id = parseInt(btn.dataset.id, 10);
            const action = btn.dataset.action;
            if (action === 'edit')   btn.onclick = () => this.edit(id);
            if (action === 'toggle') btn.onclick = () => this.toggle(id);
            if (action === 'delete') btn.onclick = () => this.remove(id);
        });
    },
    saveFromForm() {
        const idRaw = document.getElementById('p-id').value;
        const id = idRaw ? parseInt(idRaw, 10) : null;
        const product = {
            id: id ?? (this.products.length ? Math.max(...this.products.map(p => p.id)) + 1 : 1),
            title: document.getElementById('p-title').value.trim(),
            price: parseInt(document.getElementById('p-price').value, 10) || 0,
            category: document.getElementById('p-category').value,
            popularity: parseInt(document.getElementById('p-popularity').value, 10) || 0,
            description: document.getElementById('p-description').value.trim(),
            imageUrl: document.getElementById('p-imageUrl').value.trim(),
            active: true
        };
        if (id) {
            const idx = this.products.findIndex(p => p.id === id);
            if (idx >= 0) {
                product.active = this.products[idx].active;
                this.products[idx] = product;
            }
        } else {
            this.products.push(product);
        }
        this.persist();
        this.renderTable();
        this.resetForm();
    },
    edit(id) {
        const p = this.products.find(x => x.id === id);
        if (!p) return;
        document.getElementById('p-id').value = p.id;
        document.getElementById('p-title').value = p.title;
        document.getElementById('p-price').value = p.price;
        document.getElementById('p-category').value = p.category;
        document.getElementById('p-popularity').value = p.popularity;
        document.getElementById('p-description').value = p.description || '';
        document.getElementById('p-imageUrl').value = p.imageUrl || '';
        document.getElementById('form-title').textContent = 'Редактировать: ' + p.title;
        window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    toggle(id) {
        const p = this.products.find(x => x.id === id);
        if (!p) return;
        p.active = !p.active;
        this.persist();
        this.renderTable();
    },
    remove(id) {
        if (!confirm('Удалить товар?')) return;
        this.products = this.products.filter(p => p.id !== id);
        this.persist();
        this.renderTable();
    },
    resetForm() {
        const form = document.getElementById('product-form');
        if (form) form.reset();
        const idField = document.getElementById('p-id');
        if (idField) idField.value = '';
        const title = document.getElementById('form-title');
        if (title) title.textContent = 'Добавить товар';
    },
    exportJson() {
        const area = document.getElementById('export-area');
        if (area) area.value = JSON.stringify(this.products, null, 2);
    },
    copyExport() {
        const area = document.getElementById('export-area');
        if (!area) return;
        area.select();
        document.execCommand('copy');
        alert('JSON скопирован в буфер обмена');
    }
};

// --- 7. ЗАПУСК ---
document.addEventListener('DOMContentLoaded', function () {
    initBurger();
    updateCartCount();
    initAuthLink();
    syncFavButtons();
    AdminPanel.init();
});

// --- 8. СНЕГ ---
(function () {
    if (document.querySelector('.snow-container')) return;
    const container = document.createElement('div');
    container.className = 'snow-container';
    document.body.appendChild(container);
    for (let i = 0; i < 35; i++) {
        const flake = document.createElement('div');
        flake.className = 'snowflake';
        const size = Math.random() * 11 + 3;
        flake.style.width = size + 'px';
        flake.style.height = size + 'px';
        flake.style.left = Math.random() * 100 + '%';
        const duration = Math.random() * 10 + 5;
        flake.style.animationDuration = duration + 's';
        flake.style.animationDelay = '-' + (Math.random() * duration) + 's';
        flake.style.opacity = Math.random() * 0.6 + 0.2;
        container.appendChild(flake);
    }
})();

// --- 9. МОДАЛЬНОЕ ОКНО КАРТОЧКИ ТОВАРА (как WB) ---
(function () {
    if (document.getElementById('product-modal-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'product-modal-overlay';
    overlay.className = 'product-modal-overlay';
    overlay.innerHTML = `
        <div class="product-modal" role="dialog" aria-modal="true">
            <button class="pm-close" id="pm-close" aria-label="Закрыть">×</button>
            <div id="pm-content"></div>
        </div>
    `;
    document.body.appendChild(overlay);

    const pmClose = document.getElementById('pm-close');
    const pmContent = document.getElementById('pm-content');

    let currentProductId = null;

    function closeModal() {
        overlay.classList.remove('open');
        document.body.style.overflow = '';
        currentProductId = null;
    }

    overlay.addEventListener('click', e => {
        if (e.target === overlay) closeModal();
    });
    pmClose.addEventListener('click', closeModal);
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal();
    });

    /* --- Отзывы --- */
    function getReviews(productId) {
        const all = readJSON('product_reviews', {});
        return Array.isArray(all[productId]) ? all[productId] : [];
    }

    function saveReviews(productId, list) {
        const all = readJSON('product_reviews', {});
        all[productId] = list;
        localStorage.setItem('product_reviews', JSON.stringify(all));
    }

    function stars(n) {
        return '★'.repeat(n) + '☆'.repeat(5 - n);
    }

    function renderReviews(productId) {
        const list = document.getElementById('pm-reviews-list');
        if (!list) return;
        const reviews = getReviews(productId);

        if (!reviews.length) {
            list.innerHTML = '<p class="pm-reviews-empty">Пока нет отзывов. Будьте первым!</p>';
            return;
        }

        list.innerHTML = reviews.map(r => `
            <div class="pm-review">
                <div class="pm-review-head">
                    <span class="pm-review-name">${escapeHtml(r.name)}</span>
                    <span class="pm-review-stars">${stars(r.rating)}</span>
                </div>
                <div class="pm-review-date">${new Date(r.createdAt).toLocaleDateString('ru-RU')}</div>
                <p class="pm-review-text">${escapeHtml(r.text)}</p>
            </div>
        `).join('');
    }

    function openProductModal(product) {
        currentProductId = Number(product.id);

        const isCoffee = product.category === 'coffee';
        const isClothing = product.category === 'merch' && (
            product.title.toLowerCase().includes('футболка') ||
            product.title.toLowerCase().includes('худи') ||
            product.title.toLowerCase().includes('шоппер')
        );

        let optionsHtml = '';
        if (isCoffee) {
            optionsHtml = `
                <select id="pm-milk" class="milk-select">
                    <option value="Обычное">Молоко: Обычное (0₽)</option>
                    <option value="Миндальное">Молоко: Миндальное (+50₽)</option>
                    <option value="Овсяное">Молоко: Овсяное (+50₽)</option>
                    <option value="Без молока">Без молока (0₽)</option>
                </select>
                <select id="pm-syrup" class="syrup-select">
                    <option value="Без сиропа">Сироп: Без сиропа (0₽)</option>
                    <option value="Ваниль">Сироп: Ваниль (+40₽)</option>
                    <option value="Карамель">Сироп: Карамель (+40₽)</option>
                </select>`;
        }
        if (isClothing) {
            optionsHtml = `
                <select id="pm-size" class="size-select">
                    <option value="S">Размер: S</option>
                    <option value="M">Размер: M</option>
                    <option value="L">Размер: L</option>
                    <option value="XL">Размер: XL</option>
                    <option value="XXL">Размер: XXL</option>
                </select>`;
        }

        const isFav = getFavorites().includes(Number(product.id));

        pmContent.innerHTML = `
            <div class="pm-layout">
                <img class="pm-image" src="${escapeHtml(product.imageUrl || '')}" alt="${escapeHtml(product.title)}">
                <div class="pm-content">
                    <h2 class="pm-title">${escapeHtml(product.title)}</h2>
                    <p class="pm-desc">${escapeHtml(product.description || '')}</p>
                    <p class="pm-price">${Number(product.price) || 0} ₽</p>
                    <div class="pm-options">${optionsHtml}</div>
                    <div class="pm-actions">
                        <button class="btn btn-primary" id="pm-add">В корзину</button>
                        <button class="pm-fav ${isFav ? 'active' : ''}" id="pm-fav" aria-pressed="${isFav}">${isFav ? '♥' : '♡'}</button>
                    </div>
                </div>
            </div>
            <div class="pm-reviews">
                <h3 class="pm-reviews-title">Отзывы</h3>
                <div class="pm-reviews-list" id="pm-reviews-list"></div>
                <form class="pm-review-form" id="pm-review-form">
                    <div class="pm-review-row">
                        <input type="text" id="pm-review-name" placeholder="Ваше имя" required>
                        <select id="pm-review-rating">
                            <option value="5">★★★★★</option>
                            <option value="4">★★★★☆</option>
                            <option value="3">★★★☆☆</option>
                            <option value="2">★★☆☆☆</option>
                            <option value="1">★☆☆☆☆</option>
                        </select>
                    </div>
                    <textarea id="pm-review-text" placeholder="Ваш отзыв..." required></textarea>
                    <button class="btn btn-primary" type="submit" style="font-size:14px;padding:8px 14px;">Оставить отзыв</button>
                </form>
            </div>
        `;

        renderReviews(product.id);

        /* Добавление в корзину */
        document.getElementById('pm-add').addEventListener('click', function () {
            const milkSel = document.getElementById('pm-milk');
            const syrupSel = document.getElementById('pm-syrup');
            const sizeSel = document.getElementById('pm-size');

            let finalTitle = product.title;
            let finalPrice = Number(product.price) || 0;
            let milk = '', syrup = '', size = '';

            if (milkSel) {
                milk = milkSel.value;
                if (milk === 'Миндальное' || milk === 'Овсяное') finalPrice += 50;
                if (milk !== 'Обычное' && milk !== 'Без молока') finalTitle += ` (${milk})`;
            }
            if (syrupSel) {
                syrup = syrupSel.value;
                if (syrup === 'Ваниль' || syrup === 'Карамель') finalPrice += 40;
                if (syrup !== 'Без сиропа') finalTitle += ` (${syrup})`;
            }
            if (sizeSel) {
                size = sizeSel.value;
                finalTitle += ` [${size}]`;
            }

            const cart = readJSON('cart', []);
            const safeCart = Array.isArray(cart) ? cart : [];
            const existing = safeCart.find(i =>
                i.title === finalTitle &&
                Number(i.price) === finalPrice &&
                i.milk === milk &&
                i.syrup === syrup &&
                i.size === size
            );
            if (existing) existing.qty = (Number(existing.qty) || 0) + 1;
            else safeCart.push({ title: finalTitle, price: finalPrice, img: product.imageUrl || '', qty: 1, milk, syrup, size });

            localStorage.setItem('cart', JSON.stringify(safeCart));
            updateCartCount();

            this.textContent = 'Добавлено!';
            this.style.backgroundColor = '#4CAF50';
            setTimeout(() => {
                this.textContent = 'В корзину';
                this.style.backgroundColor = '';
            }, 1000);
        });

        /* Избранное */
        document.getElementById('pm-fav').addEventListener('click', function () {
            toggleFavorite(product.id);
            const isFavNow = isFavorite(product.id);
            this.textContent = isFavNow ? '♥' : '♡';
            this.classList.toggle('active', isFavNow);
            this.setAttribute('aria-pressed', String(isFavNow));
        });

        /* Форма отзыва */
        document.getElementById('pm-review-form').addEventListener('submit', function (e) {
            e.preventDefault();
            const name = document.getElementById('pm-review-name').value.trim();
            const rating = parseInt(document.getElementById('pm-review-rating').value, 10);
            const text = document.getElementById('pm-review-text').value.trim();
            if (!name || !text) return;

            const reviews = getReviews(product.id);
            reviews.unshift({ name, rating, text, createdAt: new Date().toISOString() });
            saveReviews(product.id, reviews);

            this.reset();
            renderReviews(product.id);
        });

        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
    }

    /* Открытие при клике на карточку товара (не только на картинку) */
    document.addEventListener('click', function (e) {
        const card = e.target.closest('.product-card');
        if (!card) return;

        // Игнорируем клики по кнопкам и селектам, чтобы не мешать корзине/избранному
        if (e.target.closest('.add-to-cart, .fav-btn, select, button, a, input')) return;

        const id = card.querySelector('.fav-btn')?.dataset.id;
        if (!id) return;

        const product = getProducts().find(p => String(p.id) === String(id));
        if (product) openProductModal(product);
    });
})();
// account.js 
const USERS_KEY = 'fc_users', ORDERS_KEY = 'fc_orders';
const PAYMENT_LABELS = { card: 'Банковская карта', cash: 'Наличными курьеру', sbp: 'СБП' };
const DELIVERY_FEE = 200, FREE_DELIVERY_FROM = 1500;

function readJSON(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
const getUsers = () => readJSON(USERS_KEY, {});
const saveUsers = u => localStorage.setItem(USERS_KEY, JSON.stringify(u));
const getOrders = () => readJSON(ORDERS_KEY, []);
const saveOrders = o => localStorage.setItem(ORDERS_KEY, JSON.stringify(o));
const normEmail = e => String(e).trim().toLowerCase();
const money = n => Number(n).toLocaleString('ru-RU') + ' ₽';
const fmtDate = t => new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const deliveryFor = sum => sum >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;

async function hashPassword(pw, salt) {
    const s = salt + pw;
    if (window.crypto && crypto.subtle) {
        const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
        return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
    }
    let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return 'x' + h;
}

function getCurrentUser() {
    const e = localStorage.getItem('currentUser');
    return e ? (getUsers()[e] || null) : null;
}
async function registerUser({ name, email, phone, password }) {
    email = normEmail(email);
    const users = getUsers();
    if (users[email]) return { ok: false, error: 'Пользователь с таким e-mail уже зарегистрирован' };
    const salt = Math.random().toString(36).slice(2);
    users[email] = { email, name, phone, address: {}, salt, hash: await hashPassword(password, salt), created: Date.now() };
    saveUsers(users); localStorage.setItem('currentUser', email);
    return { ok: true };
}
async function loginUser(email, password) {
    email = normEmail(email);
    const u = getUsers()[email];
    if (!u || u.hash !== await hashPassword(password, u.salt)) return { ok: false, error: 'Неверный e-mail или пароль' };
    localStorage.setItem('currentUser', email); return { ok: true };
}
function updateUser(patch) {
    const u = getCurrentUser(); if (!u) return false;
    const users = getUsers(); users[u.email] = Object.assign(u, patch); saveUsers(users); return true;
}
async function changePassword(oldPw, newPw) {
    const u = getCurrentUser();
    if (!u || u.hash !== await hashPassword(oldPw, u.salt)) return { ok: false, error: 'Текущий пароль неверен' };
    const salt = Math.random().toString(36).slice(2);
    updateUser({ salt, hash: await hashPassword(newPw, salt) });
    return { ok: true };
}
function requireAuth() {
    const u = getCurrentUser();
    if (u) return u;
    localStorage.removeItem('currentUser');
    location.replace('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() || 'index.html'));
    return null;
}

function createOrder(data) {
    const orders = getOrders();
    const id = orders.reduce((m, o) => Math.max(m, o.id), 1000) + 1;
    const order = Object.assign({ id, created: Date.now() }, data);
    orders.push(order); saveOrders(orders); return order;
}
function patchOrder(id, patch) {
    const orders = getOrders(), o = orders.find(x => x.id === id);
    if (o) { Object.assign(o, patch); saveOrders(orders); }
    return o;
}
const userOrders = email => getOrders().filter(o => o.email === email).sort((a, b) => b.created - a.created);

function orderStatus(o) {
    if (o.cancelled) return { label: 'Отменён', color: '#ff4d4d' };
    if (o.payMethod !== 'cash' && !o.paid) return { label: 'Ожидает оплаты', color: '#ffb703', canCancel: true, canPay: o.payMethod === 'sbp' };
    const m = (Date.now() - (o.paidAt || o.created)) / 60000;
    if (m < 0.5) return { label: 'Принят', color: '#4da3ff', canCancel: true };
    if (m < 1) return { label: 'Готовится', color: '#ffb703', canCancel: true };
    if (m < 2) return { label: 'В доставке', color: '#ffb703' };
    return { label: 'Выполнен', color: '#4CAF50' };
}
