document.addEventListener('DOMContentLoaded', function() {

    // --- 1. МОБИЛЬНОЕ МЕНЮ (БУРГЕР) ---
    const burger = document.getElementById('burger');
    const nav = document.getElementById('nav');

    if (burger && nav) {
        burger.setAttribute('aria-expanded', 'false');
        burger.addEventListener('click', function() {
            const isOpen = nav.classList.toggle('active');
            burger.setAttribute('aria-expanded', String(isOpen));
        });
        // Закрываем меню после перехода по ссылке
        nav.addEventListener('click', function(e) {
            if (e.target.closest('a')) {
                nav.classList.remove('active');
                burger.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // --- 2. СЧЁТЧИК КОРЗИНЫ ---
    updateCartCount();

    // --- 3. ДОБАВЛЕНИЕ В КОРЗИНУ ---
    // Делегирование событий: работает и для карточек, которые были
    // отрисованы скриптом позже (каталог из localStorage / products.js)
    document.addEventListener('click', function(e) {
        const button = e.target.closest('.add-to-cart');
        if (!button) return;

        const card = button.closest('.product-card');
        if (!card) return;

        const title = card.querySelector('.product-title').textContent.trim();
        const price = parseInt(card.querySelector('.product-price').textContent.replace(/\D/g, ''), 10) || 0;
        const imgEl = card.querySelector('.product-img');
        const img = imgEl ? imgEl.getAttribute('src') : '';

        const cart = readJSON('cart', []);
        const safeCart = Array.isArray(cart) ? cart : [];
        // Позиция опознаётся по названию + цене: два разных товара
        // с одинаковым названием не должны слиться в одну строку
        const existingItem = safeCart.find(item => item.title === title && Number(item.price) === price);

        if (existingItem) {
            existingItem.qty = (Number(existingItem.qty) || 0) + 1;
        } else {
            safeCart.push({ title: title, price: price, img: img, qty: 1 });
        }

        localStorage.setItem('cart', JSON.stringify(safeCart));
        updateCartCount();

        if (button.dataset.busy) return; // не ломаем текст при быстрых повторных кликах
        button.dataset.busy = '1';
        const originalText = button.textContent;
        button.textContent = 'Добавлено!';
        button.style.backgroundColor = '#4CAF50';
        setTimeout(function() {
            button.textContent = originalText;
            button.style.backgroundColor = '';
            delete button.dataset.busy;
        }, 1000);
    });

    // --- 4. ПРОВЕРКА АВТОРИЗАЦИИ ("Вход" -> "Личный кабинет") ---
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

// Безопасное чтение JSON из localStorage (повреждённые данные не роняют страницу)
function readJSON(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value === null ? fallback : value;
    } catch (e) {
        return fallback;
    }
}

// Экранирование текста перед вставкой в innerHTML
function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Общее количество товаров в корзине
function updateCartCount() {
    const cart = readJSON('cart', []);
    const totalQty = Array.isArray(cart) ? cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0) : 0;
    const cartCountDisplay = document.getElementById('cart-count');
    if (cartCountDisplay) {
        cartCountDisplay.textContent = totalQty;
    }
}

// Выход (вызывается на странице профиля)
function logout() {
    localStorage.removeItem('currentUser');
    alert('Вы вышли из клуба.');
    window.location.href = 'index.html';
}
