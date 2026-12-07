// Единый источник данных о товарах.
// Используется и каталогом (catalog.html), и админкой (admin.html),
// поэтому списки товаров больше не расходятся.

const PRODUCTS_STORAGE_KEY = 'fightclub_products';
const IMG_DESKTOP = 'img/catalog/desktop/';
const IMG_MOBILE = 'img/catalog/mobile/';

const DEFAULT_PRODUCTS = [
    { id: 1,  title: 'Эспрессо "Тайлер Дёрден"',      price: 250,  category: 'coffee', popularity: 10, active: true, description: 'Молотые кофейные зёрна, вода',          imageUrl: IMG_DESKTOP + 'espresso.svg' },
    { id: 2,  title: 'Латте "Проект Разгром"',        price: 320,  category: 'coffee', popularity: 8,  active: true, description: 'Горячее вспененное молоко, эспрессо',   imageUrl: IMG_DESKTOP + 'latte.svg' },
    { id: 3,  title: 'Капучино "Мыло"',               price: 300,  category: 'coffee', popularity: 9,  active: true, description: 'Эспрессо, молоко, плотная пенка',       imageUrl: IMG_DESKTOP + 'cappuccino.svg' },
    { id: 4,  title: 'Американо "Бойцовский"',        price: 200,  category: 'coffee', popularity: 7,  active: true, description: 'Эспрессо + горячая вода',               imageUrl: IMG_DESKTOP + 'americano.svg' },
    { id: 5,  title: 'Флэт Уайт "Тайлер"',            price: 280,  category: 'coffee', popularity: 6,  active: true, description: 'Двойной эспрессо + микропенка',         imageUrl: IMG_DESKTOP + 'flat-white.svg' },
    { id: 6,  title: 'Раф "Марла Сингер"',            price: 350,  category: 'coffee', popularity: 5,  active: true, description: 'Сливки, ваниль, эспрессо',              imageUrl: IMG_DESKTOP + 'raf.svg' },
    { id: 7,  title: 'Футболка "Первое правило"',     price: 1500, category: 'merch',  popularity: 10, active: true, description: 'Не упоминать о ...',                    imageUrl: IMG_DESKTOP + 'tshirt.svg' },
    { id: 8,  title: 'Мыло ручной работы "Розовое"',  price: 500,  category: 'merch',  popularity: 9,  active: true, description: 'Натуральное, с ароматом розы',          imageUrl: IMG_DESKTOP + 'soap.svg' },
    { id: 9,  title: 'Кружка "I am Jack\'s Coffee"',  price: 800,  category: 'merch',  popularity: 8,  active: true, description: 'Керамика, 350 мл',                      imageUrl: IMG_DESKTOP + 'mug.svg' },
    { id: 10, title: 'Худи "Fight Club"',             price: 3500, category: 'merch',  popularity: 7,  active: true, description: 'Хлопок 50%, Полиэстер 50%, чёрный',     imageUrl: IMG_DESKTOP + 'hoodie.svg' },
    { id: 11, title: 'Шоппер "Проект Разгром"',       price: 600,  category: 'merch',  popularity: 6,  active: true, description: 'Холщовая сумка',                        imageUrl: IMG_DESKTOP + 'shopper.svg' },
    { id: 12, title: 'Стикерпак "Мыло"',              price: 200,  category: 'merch',  popularity: 5,  active: true, description: 'Набор стикеров',                        imageUrl: IMG_DESKTOP + 'stickers.svg' }
];

// Товары: из localStorage (если админ что-то менял в этом браузере) или по умолчанию
function getProducts() {
    try {
        const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
        const list = raw ? JSON.parse(raw) : null;
        if (Array.isArray(list)) return list;
    } catch (e) {
        console.warn('Повреждённые данные товаров в localStorage, используем значения по умолчанию', e);
    }
    return JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
}

// Для своих картинок из папки desktop автоматически подставляем мобильную версию
function getMobileImage(url) {
    return url && url.indexOf(IMG_DESKTOP) === 0 ? IMG_MOBILE + url.slice(IMG_DESKTOP.length) : '';
}

// Заглушка, если у товара нет картинки
const NO_IMAGE = 'https://placehold.co/800x420/1e1e1e/ff2a6d?text=FIGHT+CLUB';
