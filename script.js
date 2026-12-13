const STORAGE = { adminSession: 'fightclub_admin_session' };

document.addEventListener('DOMContentLoaded', function () {
    // ... (оставляем ваш код бургера, авторизации и т.д.)
    // В блоке "--- 3. ДОБАВЛЕНИЕ В КОРЗИНУ ---" заменяем получение данных:
    
    document.addEventListener('click', function (e) {
        const button = e.target.closest('.add-to-cart');
        if (!button) return;
        const card = button.closest('.product-card');
        if (!card) return;

        const title = card.querySelector('.product-title').textContent.trim();
        const price = parseInt(card.querySelector('.product-price').textContent.replace(/\D/g, ''), 10) || 0;
        const imgEl = card.querySelector('.product-img');
        const img = imgEl ? (imgEl.getAttribute('src') || '') : '';
        
        // ЧИТАЕМ СИРОП И МОЛОКО (если они есть в карточке)
        const milkSelect = card.querySelector('.milk-select');
        const syrupSelect = card.querySelector('.syrup-select');
        const milk = milkSelect ? milkSelect.value : '';
        const syrup = syrupSelect ? syrupSelect.value : '';

        const cart = readJSON('cart', []);
        const safeCart = Array.isArray(cart) ? cart : [];
        
        // Ищем товар с такими же параметрами
        const existingItem = safeCart.find(item => 
            item.title === title && Number(item.price) === price && 
            item.milk === milk && item.syrup === syrup
        );

        if (existingItem) {
            existingItem.qty = (Number(existingItem.qty) || 0) + 1;
        } else {
            safeCart.push({ title: title, price: price, img: img, qty: 1, milk: milk, syrup: syrup });
        }

        localStorage.setItem('cart', JSON.stringify(safeCart));
        updateCartCount();
        
        // ... (визуальный эффект нажатия)
    });
    // ... (остальной код)
});

document.addEventListener('DOMContentLoaded', function () {

    // --- 1. МОБИЛЬНОЕ МЕНЮ (БУРГЕР) ---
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

    // --- 2. СЧЁТЧИК КОРЗИНЫ ---
    updateCartCount();
    syncFavButtons();

    // --- 3. ДОБАВЛЕНИЕ В КОРЗИНУ ---
    document.addEventListener('click', function (e) {
        const button = e.target.closest('.add-to-cart');
        if (!button) return;

        const card = button.closest('.product-card');
        if (!card) return;

        const title = card.querySelector('.product-title').textContent.trim();
        const price = parseInt(card.querySelector('.product-price').textContent.replace(/\D/g, ''), 10) || 0;
        const imgEl = card.querySelector('.product-img');
        const img = imgEl ? (imgEl.getAttribute('src') || '') : '';

        const cart = readJSON('cart', []);
        const safeCart = Array.isArray(cart) ? cart : [];
        const existingItem = safeCart.find(item => item.title === title && Number(item.price) === price);
        if (existingItem) {
            existingItem.qty = (Number(existingItem.qty) || 0) + 1;
        } else {
            safeCart.push({ title: title, price: price, img: img, qty: 1 });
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

    // --- 4. ПРОВЕРКА АВТОРИЗАЦИИ ---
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
});

// Безопасное чтение JSON
function readJSON(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value === null ? fallback : value;
    } catch (e) {
        return fallback;
    }
}

// Экранирование текста
function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function updateCartCount() {
    const cart = readJSON('cart', []);
    const totalQty = Array.isArray(cart) ? cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0) : 0;
    const cartCountDisplay = document.getElementById('cart-count');
    if (cartCountDisplay) cartCountDisplay.textContent = totalQty;
}

function logout() {
    localStorage.removeItem('currentUser');
    alert('Вы вышли из клуба.');
    window.location.href = 'index.html';
}

/* ==================== ИЗБРАННОЕ ==================== */

const FAV_KEY = 'fightclub_favorites';

// У каждого аккаунта свой список; до входа — общий гостевой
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

// Приводит все сердечки на странице к актуальному состоянию
function syncFavButtons() {
    document.querySelectorAll('.fav-btn').forEach(function (btn) {
        const active = isFavorite(btn.dataset.id);
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
        btn.textContent = active ? '♥' : '♡';
        btn.title = active ? 'Убрать из избранного' : 'В избранное';
    });
}

// Клик по сердечку на любой странице
document.addEventListener('click', function (e) {
    const btn = e.target.closest('.fav-btn');
    if (!btn) return;
    e.preventDefault();
    const added = toggleFavorite(btn.dataset.id);
    if (window.showFavToast) window.showFavToast(added);
});



/* ---------- 7. АДМИН-ПАНЕЛЬ ---------- */

// ВНИМАНИЕ: пароль в клиентском коде виден. Только для учебного проекта!
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'fightclub2024';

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

        // форма логина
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

        // форма товара
        const form = document.getElementById('product-form');
        if (form) {
            form.addEventListener('submit', e => {
                e.preventDefault();
                this.saveFromForm();
            });
        }

        // кнопка сброса
        const resetBtn = document.getElementById('reset-btn');
        if (resetBtn) resetBtn.addEventListener('click', () => this.resetForm());

        // экспорт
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
        saveProducts(this.products);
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
                product.active = this.products[idx].active; // сохраняем статус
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

/* ---------- ТОЧКА ВХОДА ---------- */

document.addEventListener('DOMContentLoaded', function () {
    // 1. Общие для всех страниц
    initBurger();
    updateCartCount();
    initAuthLink();

    // 2. Каталог (если есть сетки товаров)
    const isCatalog = document.getElementById('products-coffee') ||
                      document.getElementById('products-merch');
    if (isCatalog) {
        renderCatalog();
    } else {
        // На главной/других страницах — просто навешиваем кнопки на статичные карточки
        initAddToCart();
    }

    // 3. Админка (если есть login-view)
    AdminPanel.init();
});
