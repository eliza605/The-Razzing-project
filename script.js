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
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// --- 3. КОРЗИНА (Счетчик и добавление) ---
function updateCartCount() {
    const cart = readJSON('cart', []);
    const totalQty = Array.isArray(cart) ? cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0) : 0;
    const cartCountDisplay = document.getElementById('cart-count');
    if (cartCountDisplay) cartCountDisplay.textContent = totalQty;
}

// Глобальный обработчик клика по кнопке "В корзину"
document.addEventListener('click', function (e) {
    const button = e.target.closest('.add-to-cart');
    if (!button) return;

    const card = button.closest('.product-card');
    if (!card) return;

    const title = card.querySelector('.product-title').textContent.trim();
    
    // СЧИТАЕМ ДОПОЛНИТЕЛЬНУЮ СТОИМОСТЬ (Молоко, Сироп, Размер)
    let basePrice = parseInt(card.querySelector('.product-price').textContent.replace(/\D/g, ''), 10) || 0;
    
    let milkSelect = card.querySelector('.milk-select');
    let syrupSelect = card.querySelector('.syrup-select');
    let sizeSelect = card.querySelector('.size-select');
    
    let milk = '';
    let syrup = '';
    let size = '';
    
    if (milkSelect) {
        milk = milkSelect.value;
        if (milk === 'Миндальное' || milk === 'Овсяное') basePrice += 50; // Наценка за молоко
    }
    if (syrupSelect) {
        syrup = syrupSelect.value;
        if (syrup === 'Ваниль' || syrup === 'Карамель') basePrice += 40; // Наценка за сироп
    }
    if (sizeSelect) {
        size = sizeSelect.value; // Размер сохраняем, но цену не меняем (если нужно, добавьте здесь basePrice += ...)
    }

    const imgEl = card.querySelector('.product-img');
    const img = imgEl ? (imgEl.getAttribute('src') || '') : '';

    const cart = readJSON('cart', []);
    const safeCart = Array.isArray(cart) ? cart : [];
    
    // Ищем совпадение по названию и ВСЕМ ВЫБРАННЫМ ОПЦИЯМ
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
            title: title, 
            price: basePrice, 
            img: img, 
            qty: 1, 
            milk: milk, 
            syrup: syrup,
            size: size
        });
    }

    localStorage.setItem('cart', JSON.stringify(safeCart));
    updateCartCount();

    // Визуальный эффект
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

// --- 4. МОБИЛЬНОЕ МЕНЮ И АВТОРИЗАЦИЯ ---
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

// Обработчик клика по сердечку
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

    isLoggedIn() {
        return sessionStorage.getItem(STORAGE.adminSession) === '1';
    },

    login(user, pass) {
        if (user === ADMIN_USER && pass === ADMIN_PASS) {
            sessionStorage.setItem(STORAGE.adminSession, '1');
            return true;
        }
        return false;
    },

    logout() {
        sessionStorage.removeItem(STORAGE.adminSession);
    },

    init() {
        const loginView = document.getElementById('login-view');
        const adminView = document.getElementById('admin-view');
        if (!loginView || !adminView) return; // не страница админки

        if (this.isLoggedIn()) this.showAdmin();
        else this.showLogin();

        const loginBtn = document.getElementById('login-btn');
        if (loginBtn) {
            loginBtn.addEventListener('click', () => {
                const u = document.getElementById('login-user').value.trim();
                const p = document.getElementById('login-pass').value.trim();
                if (this.login(u, p)) {
                    this.showAdmin();
                } else {
                    document.getElementById('login-error').classList.remove('hidden');
                }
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
        if (logoutBtn) {
            logoutBtn.onclick = () => {
                this.logout();
                location.reload();
            };
        }
    },

    load() {
        this.products = getProducts();
    },

    persist() {
        if (typeof saveProducts === 'function') {
            saveProducts(this.products);
        }
    },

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
            </tr>
        `).join('');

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

// --- 7. ЗАПУСК ВСЕХ СИСТЕМ ПРИ ЗАГРУЗКЕ ---
document.addEventListener('DOMContentLoaded', function () {
    initBurger();
    updateCartCount();
    initAuthLink();
    syncFavButtons();
    AdminPanel.init();
});
