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

// --- 3. КОРЗИНА ---
function updateCartCount() {
    const cart = readJSON('cart', []);
    const totalQty = Array.isArray(cart) ? cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0) : 0;
    const cartCountDisplay = document.getElementById('cart-count');
    if (cartCountDisplay) cartCountDisplay.textContent = totalQty;
}

// Обработчик добавления в корзину
document.addEventListener('click', function (e) {
    const button = e.target.closest('.add-to-cart');
    if (!button) return;

    const card = button.closest('.product-card');
    if (!card) return;

    const title = card.querySelector('.product-title').textContent.trim();
    
    // Парсим базовую цену из HTML
    let basePrice = parseInt(card.querySelector('.product-price').textContent.replace(/\D/g, ''), 10) || 0;
    
    // Ищем выпадающие списки
    let milkSelect = card.querySelector('.milk-select');
    let syrupSelect = card.querySelector('.syrup-select');
    let sizeSelect = card.querySelector('.size-select');
    
    let milk = '';
    let syrup = '';
    let size = '';
    
    // Считаем наценки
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
    
    // Ищем товар с такими же опциями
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

// --- 4. МЕНЮ И АВТОРИЗАЦИЯ ---
function initBurger() {
    const burger = document.getElementById('burger');
    const nav = document.getElementById('nav');
    if (burger && nav) {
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
            if (idx >= 0) { product.active = this.products[idx].active; this.products[idx] = product; }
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

/* ---------- КАРТОЧКА ТОВАРА (модалка) ---------- */
const modal = document.getElementById('product-modal');
const pmImage = document.getElementById('pm-image');
const pmTitle = document.getElementById('pm-title');
const pmDesc = document.getElementById('pm-desc');
const pmPrice = document.getElementById('pm-price');
const pmOptions = document.getElementById('pm-options');
const pmAdd = document.getElementById('pm-add');
const pmFav = document.getElementById('pm-fav');
const pmClose = document.getElementById('pm-close');
const reviewsList = document.getElementById('pm-reviews-list');
const reviewsCount = document.getElementById('pm-reviews-count');
const reviewForm = document.getElementById('pm-review-form');

let currentProduct = null;

function getReviews(productId) {
    const all = JSON.parse(localStorage.getItem('product_reviews') || '{}');
    return all[productId] || [];
}

function saveReviews(productId, list) {
    const all = JSON.parse(localStorage.getItem('product_reviews') || '{}');
    all[productId] = list;
    localStorage.setItem('product_reviews', JSON.stringify(all));
}

function stars(n) {
    return '★'.repeat(n) + '☆'.repeat(5 - n);
}

function renderReviews(productId) {
    const reviews = getReviews(productId);
    reviewsCount.textContent = `(${reviews.length})`;

    if (!reviews.length) {
        reviewsList.innerHTML = '<p class="pm-reviews-empty">Пока никто не оставил отзыв. Будьте первым!</p>';
        return;
    }

    reviewsList.innerHTML = reviews.map(r => `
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
    currentProduct = product;

    pmImage.src = product.imageUrl || '';
    pmImage.alt = product.title;
    pmTitle.textContent = product.title;
    pmDesc.textContent = product.description || '';
    pmPrice.textContent = `${Number(product.price) || 0} ₽`;

    // Опции
    const isCoffee = product.category === 'coffee';
    const isClothing = product.category === 'merch' && (
        product.title.toLowerCase().includes('футболка') ||
        product.title.toLowerCase().includes('худи') ||
        product.title.toLowerCase().includes('шоппер')
    );

    let optionsHtml = '';
    if (isCoffee) {
        optionsHtml += `
            <select class="milk-select" id="pm-milk">
                <option value="Обычное">Молоко: Обычное (0₽)</option>
                <option value="Миндальное">Молоко: Миндальное (+50₽)</option>
                <option value="Овсяное">Молоко: Овсяное (+50₽)</option>
                <option value="Без молока">Без молока (0₽)</option>
            </select>
            <select class="syrup-select" id="pm-syrup">
                <option value="Без сиропа">Сироп: Без сиропа (0₽)</option>
                <option value="Ваниль">Сироп: Ваниль (+40₽)</option>
                <option value="Карамель">Сироп: Карамель (+40₽)</option>
            </select>`;
    }
    if (isClothing) {
        optionsHtml += `
            <select class="size-select" id="pm-size">
                <option value="S">Размер: S</option>
                <option value="M">Размер: M</option>
                <option value="L">Размер: L</option>
                <option value="XL">Размер: XL</option>
                <option value="XXL">Размер: XXL</option>
            </select>`;
    }
    pmOptions.innerHTML = optionsHtml;

    // Избранное
    const favs = getFavorites();
    const isFav = favs.includes(Number(product.id));
    pmFav.textContent = isFav ? '♥' : '♡';
    pmFav.classList.toggle('active', isFav);
    pmFav.setAttribute('aria-pressed', isFav ? 'true' : 'false');
    pmFav.dataset.id = product.id;

    // Отзывы
    renderReviews(product.id);

    // Сброс формы отзыва
    reviewForm.reset();

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeProductModal() {
    modal.classList.remove('open');
    document.body.style.overflow = '';
    currentProduct = null;
}

// Клик по карточке — открыть модалку (кроме кликов по кнопкам и селектам)
document.addEventListener('click', function (e) {
    const card = e.target.closest('.product-card');
    if (!card) return;

    // Игнорируем клики по интерактивным элементам
    if (e.target.closest('.add-to-cart, .fav-btn, select, button, a, input')) return;

    const id = card.querySelector('.fav-btn')?.dataset.id;
    if (!id) return;

    const product = getProducts().find(p => String(p.id) === String(id));
    if (product) openProductModal(product);
});

// Закрытие
pmClose.addEventListener('click', closeProductModal);
modal.addEventListener('click', e => { if (e.target === modal) closeProductModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('open')) closeProductModal(); });

// Добавление в корзину из модалки
pmAdd.addEventListener('click', function () {
    if (!currentProduct) return;

    const milkSel = document.getElementById('pm-milk');
    const syrupSel = document.getElementById('pm-syrup');
    const sizeSel = document.getElementById('pm-size');

    let finalTitle = currentProduct.title;
    let finalPrice = Number(currentProduct.price) || 0;
    const options = {};

    if (milkSel) {
        options.milk = milkSel.value;
        if (milkSel.value === 'Миндальное' || milkSel.value === 'Овсяное') finalPrice += 50;
        if (milkSel.value !== 'Обычное' && milkSel.value !== 'Без молока') finalTitle += ` (${milkSel.value})`;
    }
    if (syrupSel) {
        options.syrup = syrupSel.value;
        if (syrupSel.value === 'Ваниль' || syrupSel.value === 'Карамель') finalPrice += 40;
        if (syrupSel.value !== 'Без сиропа') finalTitle += ` (${syrupSel.value})`;
    }
    if (sizeSel) {
        options.size = sizeSel.value;
        finalTitle += ` [${sizeSel.value}]`;
    }

    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const existing = cart.find(item => item.title === finalTitle);
    if (existing) existing.qty += 1;
    else cart.push({ title: finalTitle, price: finalPrice, img: currentProduct.imageUrl || '', qty: 1, options });

    localStorage.setItem('cart', JSON.stringify(cart));
    if (typeof updateCartCount === 'function') updateCartCount();

    pmAdd.textContent = 'Добавлено!';
    pmAdd.style.backgroundColor = '#4CAF50';
    setTimeout(() => {
        pmAdd.textContent = 'В корзину';
        pmAdd.style.backgroundColor = '';
    }, 1000);
});

// Избранное из модалки
pmFav.addEventListener('click', function () {
    if (!currentProduct) return;
    const id = Number(currentProduct.id);
    const favs = getFavorites();
    const idx = favs.indexOf(id);
    if (idx >= 0) favs.splice(idx, 1);
    else favs.push(id);
    saveFavorites(favs);

    const isFav = favs.includes(id);
    this.textContent = isFav ? '♥' : '♡';
    this.classList.toggle('active', isFav);
    this.setAttribute('aria-pressed', isFav ? 'true' : 'false');
    if (typeof syncFavButtons === 'function') syncFavButtons();
});

// Отправка отзыва
reviewForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!currentProduct) return;

    const name = document.getElementById('pm-review-name').value.trim();
    const rating = parseInt(document.getElementById('pm-review-rating').value, 10);
    const text = document.getElementById('pm-review-text').value.trim();
    if (!name || !text) return;

    const reviews = getReviews(currentProduct.id);
    reviews.unshift({
        name, rating, text,
        createdAt: new Date().toISOString()
    });
    saveReviews(currentProduct.id, reviews);

    reviewForm.reset();
    renderReviews(currentProduct.id);
});
/* ===== МОДАЛЬНОЕ ОКНО КАРТОЧКИ ТОВАРА ===== */
(function() {
    // Создаем контейнер модалки, если его нет
    if (document.getElementById('product-modal-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'product-modal-overlay';
    overlay.className = 'product-modal-overlay';
    overlay.innerHTML = `
        <div class="product-modal" role="dialog" aria-modal="true">
            <button class="product-modal__close" id="product-modal-close" aria-label="Закрыть">×</button>
            <div id="product-modal-content"></div>
        </div>
    `;
    document.body.appendChild(overlay);

    function closeModal() {
        overlay.classList.remove('open');
    }

    overlay.addEventListener('click', function(e) {
        if (e.target === overlay) closeModal();
    });
    document.getElementById('product-modal-close').addEventListener('click', closeModal);
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal();
    });

    // Открытие при клике на картинку товара
    document.addEventListener('click', function(e) {
        const img = e.target.closest('.product-img');
        if (!img) return;
        const card = img.closest('.product-card');
        if (!card) return;

        const title = card.querySelector('.product-title')?.textContent || '';
        const price = card.querySelector('.product-price')?.textContent || '';
        const desc = card.querySelector('.product-desc')?.textContent || '';

        // Пара отзывов (можно потом сделать динамическими из products.js)
        const reviews = [
            { author: 'Тайлер Дёрден', text: 'Первый глоток — и ты уже в клубе.' },
            { author: 'Марла Сингер', text: 'Брала с овсяным молоком, вкус нежный.' }
        ];

        const content = document.getElementById('product-modal-content');
        content.innerHTML = `
            <img class="product-modal__img" src="${img.getAttribute('src')}" alt="${escapeHtml(title)}">
            <h2 class="product-modal__title">${escapeHtml(title)}</h2>
            <p class="product-modal__desc">${escapeHtml(desc)}</p>
            <p class="product-modal__price">${escapeHtml(price)}</p>
            <h3 class="product-modal__reviews-title">Отзывы</h3>
            ${reviews.map(r => `
                <div class="review-item">
                    <strong>${escapeHtml(r.author)}:</strong>
                    <p>${escapeHtml(r.text)}</p>
                </div>
            `).join('')}
        `;
        overlay.classList.add('open');
    });
})();
