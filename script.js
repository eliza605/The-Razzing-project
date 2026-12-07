// ---------- Вспомогательные функции ----------
function getCart() {
    try {
        const cart = JSON.parse(localStorage.getItem('cart'));
        return Array.isArray(cart) ? cart : [];
    } catch (e) {
        return [];
    }
}

function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

// Подсчёт общего количества товаров в шапке
function updateCartCount() {
    const totalQty = getCart().reduce((sum, item) => sum + item.qty, 0);
    const cartCountDisplay = document.getElementById('cart-count');
    if (cartCountDisplay) {
        cartCountDisplay.textContent = totalQty;
    }
}

// Добавление товара в корзину
function addToCart(title, price, img) {
    const cart = getCart();
    const existingItem = cart.find(item => item.title === title);
    if (existingItem) {
        existingItem.qty += 1;
    } else {
        cart.push({ title: title, price: price, img: img, qty: 1 });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
}

// Визуальное подтверждение на кнопке (исходный текст запоминаем один раз)
function flashButton(button, text) {
    if (!button.dataset.originalText) {
        button.dataset.originalText = button.textContent;
    }
    button.textContent = text;
    button.style.backgroundColor = '#4CAF50';
    clearTimeout(button._timer);
    button._timer = setTimeout(function () {
        button.textContent = button.dataset.originalText;
        button.style.backgroundColor = '';
    }, 1000);
}

// ---------- Избранное ----------
function getFavorites() {
    try {
        const favs = JSON.parse(localStorage.getItem('favorites'));
        return Array.isArray(favs) ? favs : [];
    } catch (e) {
        return [];
    }
}

function saveFavorites(favs) {
    localStorage.setItem('favorites', JSON.stringify(favs));
}

function isFavorite(title) {
    return getFavorites().some(f => f.title === title);
}

// Добавляет товар в избранное или убирает его. Возвращает true, если товар теперь в избранном
function toggleFavorite(item) {
    let favs = getFavorites();
    if (favs.some(f => f.title === item.title)) {
        favs = favs.filter(f => f.title !== item.title);
        saveFavorites(favs);
        return false;
    }
    favs.push(item);
    saveFavorites(favs);
    return true;
}

function setFavButton(btn, active) {
    btn.classList.toggle('active', active);
    btn.textContent = active ? '♥' : '♡';
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.title = active ? 'Убрать из избранного' : 'В избранное';
}

// Проставляет состояние всех сердечек на странице
function markFavorites() {
    document.querySelectorAll('.product-card').forEach(function (card) {
        const btn = card.querySelector('.fav-btn');
        if (!btn) return;
        const title = card.querySelector('.product-title').textContent;
        setFavButton(btn, isFavorite(title));
    });
}

// Выход (вызывается на странице профиля)
function logout() {
    localStorage.removeItem('currentUser');
    alert('Вы вышли из клуба.');
    window.location.href = 'index.html';
}

document.addEventListener('DOMContentLoaded', function () {

    // --- 1. МОБИЛЬНОЕ МЕНЮ (БУРГЕР) ---
    const burger = document.getElementById('burger');
    const nav = document.getElementById('nav');
    if (burger && nav) {
        burger.addEventListener('click', function () {
            nav.classList.toggle('active');
        });
    }

    // --- 2. СЧЁТЧИК КОРЗИНЫ ---
    updateCartCount();

    // --- 3. КЛИКИ ПО КАРТОЧКАМ ТОВАРОВ ---
    // Делегирование: работает и для карточек, которые отрисованы скриптом позже
    document.addEventListener('click', function (e) {

        // 3.1 Добавление в корзину
        const cartBtn = e.target.closest('.add-to-cart');
        if (cartBtn) {
            const card = cartBtn.closest('.product-card');
            if (!card) return;
            const title = card.querySelector('.product-title').textContent;
            const price = parseInt(card.querySelector('.product-price').textContent.replace(/\D/g, ''), 10);
            const img = card.querySelector('.product-img').src;
            addToCart(title, price, img);
            flashButton(cartBtn, 'Добавлено!');
            return;
        }

        // 3.2 Избранное (сердечко)
        const favBtn = e.target.closest('.fav-btn');
        if (favBtn) {
            const card = favBtn.closest('.product-card');
            if (!card) return;
            const descEl = card.querySelector('.product-desc');
            const item = {
                title: card.querySelector('.product-title').textContent,
                price: parseInt(card.querySelector('.product-price').textContent.replace(/\D/g, ''), 10),
                img: card.querySelector('.product-img').src,
                desc: descEl ? descEl.textContent : ''
            };
            setFavButton(favBtn, toggleFavorite(item));
        }
    });

    // --- 4. СОСТОЯНИЕ СЕРДЕЧЕК ---
    markFavorites();

    // --- 5. АВТОРИЗАЦИЯ: «Вход» -> «Личный кабинет» ---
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

// Подставляет мобильную версию картинки товара (xxx-mobile.webp) на узких экранах
function applyResponsiveImages(root) {
    (root || document).querySelectorAll('img.product-img').forEach(img => {
        const m = (img.getAttribute('src') || '').match(/^(images\/products\/[\w-]+)\.webp$/);
        if (!m || img.parentElement.tagName === 'PICTURE') return;
        const pic = document.createElement('picture');
        pic.style.display = 'block';
        pic.innerHTML = `<source media="(max-width: 600px)" srcset="${m[1]}-mobile.webp">`;
        img.parentNode.insertBefore(pic, img);
        pic.appendChild(img);
    });
}
document.addEventListener('DOMContentLoaded', () => applyResponsiveImages());
