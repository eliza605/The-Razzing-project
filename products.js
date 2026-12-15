// Единый источник данных о товарах.
const PRODUCTS_STORAGE_KEY = 'fightclub_products';

const DEFAULT_PRODUCTS = [
    { id: 1, title: 'Эспрессо "Тайлер Дёрден"', price: 250, category: 'coffee', popularity: 10, active: true, 
      description: 'Молотые кофейные зёрна, вода', imageUrl: 'espresso.svg',
      ingredients: 'Отборные зёрна арабики (100%), очищенная вода.',
      reviews: [{ author: 'Боец', text: 'Отлично бодрит перед спаррингом!' }, { author: 'Марла', text: 'Горько, но я привыкла.' }] 
    },
    { id: 2, title: 'Латте "Проект Разгром"', price: 320, category: 'coffee', popularity: 8, active: true, 
      description: 'Горячее вспененное молоко, эспрессо', imageUrl: 'latte.svg',
      ingredients: 'Эспрессо, молоко (3.2%).',
      reviews: [{ author: 'Боб', text: 'Молока многовато, но вкусно.' }] 
    },
    { id: 3, title: 'Капучино "Мыло"', price: 300, category: 'coffee', popularity: 9, active: true, description: 'Эспрессо, молоко, плотная пенка', imageUrl: 'cappuccino.svg', ingredients: 'Эспрессо, вспененное молоко.', reviews: [] },
    { id: 4, title: 'Американо "Бойцовский"', price: 200, category: 'coffee', popularity: 7, active: true, description: 'Эспрессо + горячая вода', imageUrl: 'americano.svg', ingredients: 'Эспрессо, горячая вода.', reviews: [] },
    { id: 5, title: 'Флэт Уайт "Тайлер"', price: 280, category: 'coffee', popularity: 6, active: true, description: 'Двойной эспрессо + микропенка', imageUrl: 'flat-white.svg', ingredients: 'Двойной эспрессо, молоко.', reviews: [] },
    { id: 6, title: 'Раф "Марла Сингер"', price: 350, category: 'coffee', popularity: 5, active: true, description: 'Сливки, ваниль, эспрессо', imageUrl: 'raf.svg', ingredients: 'Сливки, ванильный сироп, эспрессо.', reviews: [] },
    { id: 7, title: 'Футболка "Первое правило"', price: 1500, category: 'merch', popularity: 10, active: true, description: 'Не упоминать о ...', imageUrl: 'tshirt.svg', ingredients: '100% хлопок.', reviews: [{author: 'Тайлер', text: 'Идеально сидит.'}] },
    { id: 8, title: 'Мыло ручной работы "Розовое"', price: 500, category: 'merch', popularity: 9, active: true, description: 'Натуральное, с ароматом розы', imageUrl: 'soap.svg', ingredients: 'Натуральные масла, ароматизатор.', reviews: [] },
    { id: 9, title: 'Кружка "I am Jack\'s Coffee"', price: 800, category: 'merch', popularity: 8, active: true, description: 'Керамика, 350 мл', imageUrl: 'mug.svg', ingredients: 'Керамика.', reviews: [] },
    { id: 10, title: 'Худи "Fight Club"', price: 3500, category: 'merch', popularity: 7, active: true, description: 'Хлопок 50%, Полиэстер 50%, чёрный', imageUrl: 'hoodie.svg', ingredients: 'Хлопок, полиэстер.', reviews: [] },
    { id: 11, title: 'Шоппер "Проект Разгром"', price: 600, category: 'merch', popularity: 6, active: true, description: 'Холщовая сумка', imageUrl: 'shopper.svg', ingredients: 'Плотный холст.', reviews: [] },
    { id: 12, title: 'Стикерпак "Мыло"', price: 200, category: 'merch', popularity: 5, active: true, description: 'Набор стикеров', imageUrl: 'stickers.svg', ingredients: 'Винил.', reviews: [] },
    { id: 13, title: 'Какао с маршмеллоу', price: 280, category: 'coffee', popularity: 11, active: true, description: 'Сезонный напиток: горячее какао с нежным маршмеллоу', imageUrl: 'cocoa.svg', ingredients: 'Какао, молоко, маршмеллоу.', reviews: [{ author: 'Тайлер', text: 'Согревает в зимние вечера.' }, { author: 'Марла', text: 'Очень сладко, но приятно.' }] }
];

function getProducts() {
    try {
        const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
        const list = raw ? JSON.parse(raw) : null;
        if (Array.isArray(list)) return list;
    } catch (e) {
        console.warn('Повреждённые данные товаров в localStorage', e);
    }
    return JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
}

// Локальная заглушка вместо внешнего сервиса — не зависит от интернета
const NO_IMAGE = 'espresso.svg';

// Все пути, по которым может лежать картинка. Скрипт пробует их по очереди.
function imageCandidates(url) {
    const list = [];
    const push = function (u) { if (u && list.indexOf(u) === -1) list.push(u); };
    const src = String(url || '').trim();
    push(src);

    const name = src.split('/').pop();
    if (name) {
        push(name);                            // файл лежит рядом с index.html
        push('img/catalog/desktop/' + name);   // старая структура папок
        push('img/catalog/mobile/' + name);
    }
    push(NO_IMAGE);
    return list;
}

function escAttr(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

// Готовая разметка картинки с автоматическим перебором путей
function productImgHtml(product, extraClass) {
    const list = imageCandidates(product && product.imageUrl ? product.imageUrl : NO_IMAGE);
    const cls = 'product-img' + (extraClass ? ' ' + extraClass : '');
    return '<img src="' + escAttr(list[0]) + '"' +
        ' data-src-list="' + escAttr(list.join('|')) + '" data-src-index="0"' +
        ' alt="' + escAttr(product ? product.title : '') + '" class="' + cls + '"' +
        ' width="800" height="420" loading="lazy" onerror="handleImgError(this)">';
}

// Если картинка не нашлась — пробуем следующий путь, в конце ставим заглушку
function handleImgError(el) {
    const list = String(el.dataset.srcList || '').split('|').filter(Boolean);
    const next = Number(el.dataset.srcIndex || 0) + 1;
    if (next < list.length) {
        el.dataset.srcIndex = String(next);
        el.src = list[next];
    } else {
        el.onerror = null;
        el.classList.add('img-failed');
    }
}

// Совместимость со старыми вызовами
function getMobileImage() { return ''; }
