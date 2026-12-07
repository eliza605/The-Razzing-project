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
