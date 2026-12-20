// account.js — пользователи, заказы, статусы. 
// Данные хранятся в localStorage браузера (демо без сервера).
const USERS_KEY = 'fightclub_users', ORDERS_KEY = 'fightclub_orders';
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

// ---------- Пользователи ----------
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
    saveUsers(users);
    localStorage.setItem('currentUser', email);
    return { ok: true };
}
async function loginUser(email, password) {
    email = normEmail(email);
    const u = getUsers()[email];
    if (!u || u.hash !== await hashPassword(password, u.salt)) return { ok: false, error: 'Неверный e-mail или пароль' };
    localStorage.setItem('currentUser', email);
    return { ok: true };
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
// Если не вошли — отправляем на страницу входа и вернём обратно после входа
function requireAuth() {
    const u = getCurrentUser();
    if (u) return u;
    localStorage.removeItem('currentUser');
    location.replace('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() || 'index.html'));
    return null;
}

// ---------- Заказы ----------
function orderStatus(o) {
    if (o.cancelled) return { label: 'Отменён', color: '#ff4d4d' };
    if (o.payMethod !== 'cash' && !o.paid) return { label: 'Ожидает оплаты', color: '#ffb703', canCancel: true, canPay: o.payMethod === 'sbp' };
    const m = (Date.now() - (o.paidAt || o.created)) / 60000;
    if (m < 1) return { label: 'Готовится', color: '#ffb703', canCancel: true };
    if (m < 2) return { label: 'Доставляется', color: '#4da3ff' };
    return { label: 'Доставлен', color: '#4CAF50' };
}
function patchOrder(id, patch) {
    const orders = getOrders(), o = orders.find(x => x.id === id);
    if (o) { Object.assign(o, patch); saveOrders(orders); }
    return o;
}
const userOrders = email => getOrders().filter(o => o.email === email).sort((a, b) => b.created - a.created);

// Статус считается по времени (демо: вместо реальной кухни/курьера)
function orderStatus(o) {
    if (o.cancelled) return { label: 'Отменён', color: '#ff4d4d' };
    if (o.payMethod !== 'cash' && !o.paid) return { label: 'Ожидает оплаты', color: '#ffb703', canCancel: true, canPay: o.payMethod === 'sbp' };
    const m = (Date.now() - (o.paidAt || o.created)) / 60000;
    if (m < 1) return { label: 'Принят', color: '#4da3ff', canCancel: true };
    if (m < 3) return { label: 'Готовится', color: '#ffb703', canCancel: true };
    if (m < 6) return { label: 'В доставке', color: '#ffb703' };
    return { label: 'Выполнен', color: '#4CAF50' };
}


