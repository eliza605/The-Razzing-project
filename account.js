// account.js — пользователи, заказы, статусы.
// Данные хранятся в localStorage браузера (демо без сервера).

const USERS_KEY  = 'fightclub_users';
const ORDERS_KEY = 'fightclub_orders';

const PAYMENT_LABELS = { card: 'Банковская карта', cash: 'Наличными курьеру', sbp: 'СБП' };
const DELIVERY_FEE = 200;
const FREE_DELIVERY_FROM = 1500;

/* ---------- Утилиты ---------- */
function readJSON(k, d) {
    try {
        const v = JSON.parse(localStorage.getItem(k));
        return v == null ? d : v;
    } catch (e) {
        return d;
    }
}

const normEmail = e => String(e || '').trim().toLowerCase();
const money     = n => Number(n || 0).toLocaleString('ru-RU') + ' ₽';
const fmtDate   = t => new Date(t).toLocaleString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
});
const deliveryFor = sum => sum >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;

/* ---------- Хеширование пароля ---------- */
async function hashPassword(pw, salt) {
    const s = salt + pw;
    if (window.crypto && crypto.subtle) {
        const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
        return Array.from(new Uint8Array(b))
            .map(x => x.toString(16).padStart(2, '0')).join('');
    }
    let h = 0;
    for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
    return 'x' + h;
}

/* ---------- Пользователи ---------- */
function getUsers() {
    let users = readJSON(USERS_KEY, {});
    if (!users || typeof users !== 'object' || Array.isArray(users)) users = {};

    // Миграция старого ключа 'users' (если был)
    const legacy = readJSON('users', null);
    if (legacy && typeof legacy === 'object' && !Array.isArray(legacy)) {
        Object.keys(legacy).forEach(function (key) {
            const mail = normEmail(key);
            if (!users[mail] && legacy[key] && legacy[key].password) {
                users[mail] = { password: String(legacy[key].password) };
            }
        });
    }

    // Ключи в нижний регистр
    Object.keys(users).forEach(function (key) {
        const mail = normEmail(key);
        if (mail !== key && !users[mail]) {
            users[mail] = users[key];
            delete users[key];
        }
    });

    return users;
}

function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getCurrentUser() {
    const e = localStorage.getItem('currentUser');
    if (!e) return null;
    const users = getUsers();
    return users[normEmail(e)] || null;
}

async function registerUser({ name, email, phone, password }) {
    email = normEmail(email);
    const users = getUsers();
    if (users[email]) {
        return { ok: false, error: 'Пользователь с таким e-mail уже зарегистрирован' };
    }

    const salt = Math.random().toString(36).slice(2);
    const hash = await hashPassword(password, salt);

    users[email] = {
        email,
        name: name || '',
        phone: phone || '',
        address: {},
        password,          // для совместимости
        salt,
        hash,
        created: Date.now()
    };
    saveUsers(users);
    localStorage.setItem('currentUser', email);
    return { ok: true };
}

async function loginUser(email, password) {
    email = normEmail(email);
    const users = getUsers();
    const u = users[email];
    if (!u) return { ok: false, error: 'Неверный e-mail или пароль' };

    let ok = false;
    if (u.hash && u.salt) {
        ok = (u.hash === await hashPassword(password, u.salt));
    } else if (u.password) {
        ok = (u.password === password);
    }
    if (!ok) return { ok: false, error: 'Неверный e-mail или пароль' };

    localStorage.setItem('currentUser', email);
    return { ok: true };
}

function updateUser(patch) {
    const u = getCurrentUser();
    if (!u) return false;
    const users = getUsers();
    const email = normEmail(u.email);
    users[email] = Object.assign(users[email] || u, patch);
    saveUsers(users);
    return true;
}

async function changePassword(oldPw, newPw) {
    const u = getCurrentUser();
    if (!u) return { ok: false, error: 'Пользователь не найден' };

    const email = normEmail(u.email);
    const users = getUsers();
    const user = users[email];
    if (!user) return { ok: false, error: 'Пользователь не найден' };

    let ok = false;
    if (user.hash && user.salt) {
        ok = (user.hash === await hashPassword(oldPw, user.salt));
    } else if (user.password) {
        ok = (user.password === oldPw);
    }
    if (!ok) return { ok: false, error: 'Текущий пароль неверен' };

    const salt = Math.random().toString(36).slice(2);
    const hash = await hashPassword(newPw, salt);

    user.salt = salt;
    user.hash = hash;
    user.password = newPw;
    user.updatedAt = Date.now();

    saveUsers(users);
    return { ok: true };
}

function requireAuth() {
    const u = getCurrentUser();
    if (u) return u;
    localStorage.removeItem('currentUser');
    location.replace('login.html?next=' + encodeURIComponent(
        location.pathname.split('/').pop() || 'index.html'
    ));
    return null;
}

/* ---------- Заказы ---------- */
function getOrders() {
    let orders = readJSON(ORDERS_KEY, {});
    // Может быть массив (старый формат) или объект { owner: [...] }
    if (Array.isArray(orders)) return { guest: orders };
    if (!orders || typeof orders !== 'object') return {};
    return orders;
}

function saveOrders(orders) {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

function createOrder(data) {
    const all = getOrders();
    const owner = localStorage.getItem('currentUser') || 'guest';
    if (!Array.isArray(all[owner])) all[owner] = [];

    const id = (Date.now() % 1000000) + Math.floor(Math.random() * 1000);
    const order = Object.assign({
        id,
        number: 'FC-' + String(id).slice(-6),
        created: Date.now(),
        status: 'Готовится'
    }, data);

    all[owner].unshift(order);
    saveOrders(all);
    return order;
}

function patchOrder(id, patch) {
    const all = getOrders();
    let found = null;
    Object.keys(all).forEach(function (owner) {
        if (!Array.isArray(all[owner])) return;
        const o = all[owner].find(function (x) {
            return x.id === id || x.number === id;
        });
        if (o) {
            Object.assign(o, patch);
            found = o;
        }
    });
    saveOrders(all);
    return found;
}

function userOrders(email) {
    const all = getOrders();
    const owner = email ? normEmail(email) : (localStorage.getItem('currentUser') || 'guest');
    const list = Array.isArray(all[owner]) ? all[owner].slice() : [];
    return list.sort(function (a, b) {
        const ta = Number(a.created) || (a.date ? new Date(a.date).getTime() : 0);
        const tb = Number(b.created) || (b.date ? new Date(b.date).getTime() : 0);
        return tb - ta;
    });
}

/* ---------- Статус заказа ---------- */
function orderStatus(o) {
    if (o.cancelled) return { label: 'Отменён', color: '#ff4d4d' };

    let base = Number(o.paidAt || o.created);
    if (!base && o.date) base = new Date(o.date).getTime();
    if (!base) base = Date.now();

    const minutes = (Date.now() - base) / 60000;

    if (minutes < 1) return { label: 'Готовится',    color: '#ffb703' };
    if (minutes < 2) return { label: 'Доставляется', color: '#4da3ff' };
    return { label: 'Доставлен', color: '#4CAF50' };
}
