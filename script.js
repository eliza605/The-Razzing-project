// ============================================
// УТИЛИТЫ
// ============================================

function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.textContent = message;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 2800);
}

function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    const display = document.getElementById('cart-count');
    if (display) display.textContent = totalQty;
}

function logout() {
    localStorage.removeItem('currentUser');
    showToast('Вы вышли из клуба.', 'info');
    setTimeout(() => window.location.href = 'index.html', 600);
}

function getPaymentLabel(method) {
    const map = {
        card: 'Банковская карта',
        cash: 'Наличными при получении',
        sbp: 'СБП (QR-код)',
        wallet: 'Электронный кошелёк'
    };
    return map[method] || 'Не указан';
}

// ============================================
// КОРЗИНА
// ============================================

function addToCart(title, price, img) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const existing = cart.find(item => item.title === title);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ title, price, img, qty: 1 });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    showToast('«' + title + '» добавлен в корзину', 'success');
}

function renderCart() {
    const container = document.getElementById('cart-items-container');
    if (!container) return;

    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const summary = document.getElementById('cart-summary');
    const totalPriceEl = document.getElementById('cart-total-price');

    if (cart.length === 0) {
        container.innerHTML = `
            <div class="empty-cart">
                <h2>Корзина пуста</h2>
                <p style="margin: 20px 0;">Самое время это исправить.</p>
                <a href="catalog.html" class="btn btn-primary">Перейти в каталог</a>
            </div>`;
        if (summary) summary.style.display = 'none';
        return;
    }

    let html = '';
    let total = 0;
    cart.forEach((item, index) => {
        total += item.price * item.qty;
        html += `
            <div class="cart-item">
                <img src="${item.img}" alt="${item.title}" class="cart-img">
                <div class="cart-info">
                    <h3>${item.title}</h3>
                    <p>${item.price} ₽</p>
                </div>
                <div class="cart-qty">
                    <button onclick="changeQty(${index}, -1)">-</button>
                    <span>${item.qty}</span>
                    <button onclick="changeQty(${index}, 1)">+</button>
                </div>
                <button class="cart-remove" onclick="removeItem(${index})">Удалить</button>
            </div>`;
    });

    container.innerHTML = html;
    if (totalPriceEl) totalPriceEl.textContent = total + ' ₽';
    if (summary) summary.style.display = 'block';
    updateCartCount();
}

function changeQty(index, delta) {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (!cart[index]) return;
    cart[index].qty += delta;
    if (cart[index].qty <= 0) cart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    renderCart();
}

function removeItem(index) {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (!cart[index]) return;
    cart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    renderCart();
}

// Кнопка "Оформить заказ" в корзине — теперь только редирект на оплату
function checkout() {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
        showToast('Войдите в клуб, чтобы оформить заказ', 'error');
        setTimeout(() => window.location.href = 'login.html', 900);
        return;
    }

    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (cart.length === 0) {
        showToast('Корзина пуста', 'error');
        return;
    }

    window.location.href = 'payment.html';
}

// ============================================
// СТРАНИЦА ОПЛАТЫ
// ============================================

function renderPaymentPage() {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
        showToast('Войдите в клуб', 'error');
        setTimeout(() => window.location.href = 'login.html', 900);
        return;
    }

    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (cart.length === 0) {
        showToast('Корзина пуста', 'error');
        setTimeout(() => window.location.href = 'cart.html', 900);
        return;
    }

    // Состав заказа
    const itemsEl = document.getElementById('payment-items');
    let total = 0;
    let html = '';
    cart.forEach(item => {
        const lineSum = item.price * item.qty;
        total += lineSum;
        html += `<div class="payment-item">
            <span>${item.title} × ${item.qty}</span>
            <span>${lineSum} ₽</span>
        </div>`;
    });
    if (itemsEl) itemsEl.innerHTML = html;

    const totalEl = document.getElementById('payment-total');
    if (totalEl) totalEl.textContent = total + ' ₽';

    // Кнопка "Оплатить"
    const payBtn = document.getElementById('pay-btn');
    if (payBtn) payBtn.addEventListener('click', confirmPayment);
}

function confirmPayment() {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
        showToast('Войдите в клуб', 'error');
        setTimeout(() => window.location.href = 'login.html', 900);
        return;
    }

    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (cart.length === 0) {
        showToast('Корзина пуста', 'error');
        setTimeout(() => window.location.href = 'cart.html', 900);
        return;
    }

    const paymentEl = document.querySelector('input[name="payment"]:checked');
    const paymentMethod = paymentEl ? paymentEl.value : 'card';

    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const order = {
        id: Date.now(),
        userEmail: currentUser,
        date: new Date().toISOString(),
        items: cart.slice(),
        total: total,
        payment: paymentMethod,
        status: 'В обработке'
    };

    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    orders.push(order);
    localStorage.setItem('orders', JSON.stringify(orders));
    localStorage.removeItem('cart');

    showToast('Оплата прошла! Заказ #' + String(order.id).slice(-6) + ' на ' + total + ' ₽', 'success');
    setTimeout(() => window.location.href = 'profile.html?tab=orders', 1200);
}

// ============================================
// ИЗБРАННОЕ
// ============================================

function getFavorites() {
    const user = localStorage.getItem('currentUser');
    if (!user) return [];
    return (JSON.parse(localStorage.getItem('favorites')) || [])
        .filter(f => f.userEmail === user);
}

function isFavorite(title) {
    return getFavorites().some(f => f.title === title);
}

function toggleFavorite(product) {
    const user = localStorage.getItem('currentUser');
    if (!user) return null;

    let all = JSON.parse(localStorage.getItem('favorites')) || [];
    const index = all.findIndex(f => f.userEmail === user && f.title === product.title);

    if (index >= 0) {
        all.splice(index, 1);
        localStorage.setItem('favorites', JSON.stringify(all));
        showToast('Удалено из избранного', 'info');
        return false;
    } else {
        all.push({ userEmail: user, ...product });
        localStorage.setItem('favorites', JSON.stringify(all));
        showToast('Добавлено в избранное', 'success');
        return true;
    }
}

function initFavoriteButtons() {
    const cards = document.querySelectorAll('.product-card');
    cards.forEach(card => {
        if (card.querySelector('.favorite-btn')) return;
        const titleEl = card.querySelector('.product-title');
        const priceEl = card.querySelector('.product-price');
        const imgEl = card.querySelector('.product-img');
        if (!titleEl || !priceEl || !imgEl) return;

        const title = titleEl.textContent.trim();
        const price = parseInt(priceEl.textContent.replace(/\D/g, ''));
        const img = imgEl.src;

        const btn = document.createElement('button');
        btn.className = 'favorite-btn';
        btn.type = 'button';
        btn.setAttribute('aria-label', 'В избранное');
        btn.innerHTML = '♥';
        if (isFavorite(title)) btn.classList.add('active');

        btn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const result = toggleFavorite({ title, price, img });
            if (result === null) {
                showToast('Войдите в клуб, чтобы добавлять в избранное', 'error');
                setTimeout(() => window.location.href = 'login.html', 900);
                return;
            }
            btn.classList.toggle('active', result);
        });

        card.appendChild(btn);
    });
}

function renderFavorites() {
    const container = document.getElementById('favorites-list');
    if (!container) return;

    const favorites = JSON.parse(localStorage.getItem('favorites')) || [];
    const currentUser = localStorage.getItem('currentUser');
    const userFavs = favorites.filter(f => f.userEmail === currentUser);

    if (userFavs.length === 0) {
        container.innerHTML = `
            <p style="color: var(--text-muted); text-align: center; padding: 40px 0;">
                Вы пока не добавили ни одного товара в избранное.<br>
                <a href="catalog.html" class="btn btn-primary" style="margin-top: 20px; display: inline-block;">Перейти в каталог</a>
            </p>`;
        return;
    }

    container.innerHTML = `
        <div class="favorites-grid">
            ${userFavs.map(item => `
                <div class="favorite-card">
                    <img src="${item.img}" alt="${item.title}">
                    <h3>${item.title}</h3>
                    <p class="fav-price">${item.price} ₽</p>
                    <div class="fav-actions">
                        <button class="btn btn-primary" onclick="addFavToCart('${item.title.replace(/'/g, "\\'")}', ${item.price}, '${item.img}')">В корзину</button>
                        <button class="btn btn-remove-fav" onclick="removeFavorite('${item.title.replace(/'/g, "\\'")}')">Удалить</button>
                    </div>
                </div>
            `).join('')}
        </div>`;
}

function addFavToCart(title, price, img) {
    addToCart(title, price, img);
}

function removeFavorite(title) {
    const user = localStorage.getItem('currentUser');
    let all = JSON.parse(localStorage.getItem('favorites')) || [];
    all = all.filter(f => !(f.userEmail === user && f.title === title));
    localStorage.setItem('favorites', JSON.stringify(all));
    showToast('Удалено из избранного', 'info');
    renderFavorites();
}

// ============================================
// ЗАКАЗЫ
// ============================================

function renderOrders() {
    const ordersListEl = document.getElementById('orders-list');
    if (!ordersListEl) return;

    const currentUser = localStorage.getItem('currentUser');
    const allOrders = JSON.parse(localStorage.getItem('orders')) || [];
    const userOrders = allOrders
        .filter(o => o.userEmail === currentUser)
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    if (userOrders.length === 0) {
        ordersListEl.innerHTML = `
            <p class="no-orders">
                У вас пока нет заказов.<br>
                <a href="catalog.html" class="btn btn-primary" style="margin-top: 20px; display: inline-block;">Перейти в каталог</a>
            </p>`;
        return;
    }

    ordersListEl.innerHTML = userOrders.map(order => {
        const itemsHtml = order.items.map(item =>
            `<li>• ${item.title} — ${item.qty} шт. × ${item.price} ₽</li>`
        ).join('');
        const statusClass = order.status === 'Выполнен' ? 'done' : 'processing';
        const paymentLabel = getPaymentLabel(order.payment);
        return `
            <div class="order-item">
                <div class="order-header">
                    <p><strong>Заказ #${String(order.id).slice(-6)}</strong></p>
                    <p style="color: var(--text-muted);">${formatDate(order.date)}</p>
                </div>
                <ul class="order-items-list">${itemsHtml}</ul>
                <p>Сумма: <strong style="color: var(--accent-color);">${order.total} ₽</strong></p>
                <p>Оплата: <span style="color: var(--text-color);">${paymentLabel}</span></p>
                <p>Статус: <span class="order-status ${statusClass}">${order.status}</span></p>
            </div>`;
    }).join('');
}

function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('ru-RU', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    const burger = document.getElementById('burger');
    const nav = document.getElementById('nav');
    if (burger && nav) {
        burger.addEventListener('click', () => nav.classList.toggle('active'));
    }

    updateCartCount();

    document.querySelectorAll('.add-to-cart').forEach(button => {
        button.addEventListener('click', function() {
            const card = this.closest('.product-card');
            const title = card.querySelector('.product-title').textContent.trim();
            const price = parseInt(card.querySelector('.product-price').textContent.replace(/\D/g, ''));
            const img = card.querySelector('.product-img').src;
            addToCart(title, price, img);

            const originalText = button.textContent;
            button.textContent = 'Добавлено!';
            button.style.backgroundColor = '#4CAF50';
            setTimeout(() => {
                button.textContent = originalText;
                button.style.backgroundColor = '';
            }, 1000);
        });
    });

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

    initFavoriteButtons();

    // Корзина
    if (document.getElementById('cart-items-container')) {
        renderCart();
        const checkoutBtn = document.getElementById('checkout-btn');
        if (checkoutBtn) checkoutBtn.addEventListener('click', checkout);
    }

    // Страница оплаты
    if (document.getElementById('payment-items')) {
        renderPaymentPage();
    }
});
