/* ============================================================
   Единый подвал + окно техподдержки.
   Подключение на любой странице: <script src="footer.js"></script>
   ============================================================ */
(function () {
    'use strict';

    var YEAR = 2026;

    /* ---------- Стили ---------- */
    var CSS = `
    .footer {
        background: #0a0a0a;
        border-top: 2px solid var(--accent-color, #ff2a6d);
        padding: 48px 0 24px;
        margin-top: 60px;
    }
    .footer-grid {
        display: grid;
        grid-template-columns: 1.4fr 1fr 1fr 1.2fr;
        gap: 32px;
        margin-bottom: 32px;
    }
    @media (max-width: 900px) { .footer-grid { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 560px) { .footer-grid { grid-template-columns: 1fr; gap: 24px; } }

    .footer-col h3 {
        font-family: "Oswald", sans-serif;
        font-size: 16px;
        text-transform: uppercase;
        letter-spacing: 1px;
        color: var(--accent-color, #ff2a6d);
        margin-bottom: 16px;
    }
    .footer-col p, .footer-col a {
        color: #aaa;
        font-size: 14px;
        line-height: 1.7;
        text-decoration: none;
        display: block;
        transition: color 0.2s;
    }
    .footer-col a:hover { color: #fff; }
    .footer-col .footer-logo {
        font-family: "Oswald", sans-serif;
        font-size: 20px;
        color: #fff;
        margin-bottom: 12px;
        display: inline-block;
    }

    .support-block {
        background: #151515;
        border: 1px solid #2a2a2a;
        border-radius: 8px;
        padding: 16px;
    }
    .support-block .support-title {
        display: flex; align-items: center; gap: 8px;
        color: #fff; font-weight: 700; font-size: 14px; margin-bottom: 8px;
    }
    .support-block .support-hours { color: #888; font-size: 12px; margin-bottom: 12px; }
    .support-btn {
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        width: 100%; padding: 10px 14px;
        background: var(--accent-color, #ff2a6d);
        color: #000; border: none; border-radius: 4px;
        font-family: inherit; font-weight: 700; font-size: 13px;
        cursor: pointer; transition: filter 0.15s; margin-bottom: 8px;
    }
    .support-btn:hover { filter: brightness(1.15); }
    .support-links {
        display: flex; flex-direction: column; gap: 4px;
        margin-top: 10px; padding-top: 10px; border-top: 1px dashed #2a2a2a;
    }
    .support-links a { font-size: 12px; color: #888; }
    .support-links a:hover { color: var(--accent-color, #ff2a6d); }

    .footer-bottom {
        border-top: 1px solid #222;
        padding-top: 20px;
        display: flex; flex-wrap: wrap; justify-content: space-between;
        gap: 12px; font-size: 12px; color: #666;
    }
    .footer-bottom a { color: #888; text-decoration: none; }
    .footer-bottom a:hover { color: var(--accent-color, #ff2a6d); }

    .modal-overlay {
        position: fixed; inset: 0; background: rgba(0, 0, 0, 0.75);
        display: none; align-items: center; justify-content: center;
        z-index: 1000; padding: 20px;
    }
    .modal-overlay.open { display: flex; }
    .modal {
        background: #1a1a1a;
        border: 1px solid var(--accent-color, #ff2a6d);
        border-radius: 10px; max-width: 460px; width: 100%;
        padding: 28px; position: relative; max-height: 90vh; overflow-y: auto;
    }
    .modal h2 {
        font-family: "Oswald", sans-serif;
        color: var(--accent-color, #ff2a6d);
        font-size: 20px; margin-bottom: 8px;
    }
    .modal p.modal-sub { color: #888; font-size: 13px; margin-bottom: 20px; line-height: 1.5; }
    .modal-close {
        position: absolute; top: 12px; right: 14px;
        background: none; border: none; color: #888;
        font-size: 24px; cursor: pointer; line-height: 1;
    }
    .modal-close:hover { color: #fff; }
    .modal label { display: block; font-size: 13px; color: #aaa; margin-bottom: 6px; }
    .modal input, .modal textarea, .modal select {
        width: 100%; padding: 10px 12px;
        background: #0d0d0d; color: #fff;
        border: 1px solid #333; border-radius: 4px;
        font-family: inherit; font-size: 14px; outline: none; margin-bottom: 14px;
    }
    .modal input:focus, .modal textarea:focus, .modal select:focus { border-color: var(--accent-color, #ff2a6d); }
    .modal textarea { resize: vertical; min-height: 90px; }
    .modal .modal-actions { display: flex; gap: 10px; margin-top: 4px; }
    .modal .btn-submit {
        flex: 1; padding: 11px 16px;
        background: var(--accent-color, #ff2a6d);
        color: #000; border: none; border-radius: 4px;
        font-weight: 700; cursor: pointer; font-family: inherit;
    }
    .modal .btn-cancel {
        padding: 11px 16px; background: transparent; color: #aaa;
        border: 1px solid #333; border-radius: 4px; cursor: pointer; font-family: inherit;
    }
    .modal .btn-cancel:hover { border-color: #666; color: #fff; }
    .modal .success-msg {
        display: none; background: #1b3a1b; color: #6bff8f;
        padding: 12px; border-radius: 4px; font-size: 13px;
        margin-bottom: 14px; text-align: center;
    }
    .modal .success-msg.show { display: block; }
    `;

    function injectStyles() {
        if (document.getElementById('fc-footer-styles')) return;
        var style = document.createElement('style');
        style.id = 'fc-footer-styles';
        style.textContent = CSS;
        document.head.appendChild(style);
    }

    /* ---------- Разметка подвала ---------- */
    function footerHtml() {
        return '' +
        '<div class="container">' +
            '<div class="footer-grid">' +

                '<div class="footer-col">' +
                    '<a href="index.html" class="footer-logo">FIGHT CLUB COFFEE</a>' +
                    '<p>Брутальный кофе для тех, кто не привык сдаваться. Свежая обжарка, доставка по Москве и мерч для настоящих бойцов.</p>' +
                '</div>' +

                '<div class="footer-col">' +
                    '<h3>Навигация</h3>' +
                    '<a href="index.html">Главная</a>' +
                    '<a href="catalog.html">Каталог</a>' +
                    '<a href="cart.html">Корзина</a>' +
                    '<a href="login.html">Вход / Регистрация</a>' +
                '</div>' +

                '<div class="footer-col">' +
                    '<h3>Контакты</h3>' +
                    '<p>г. Москва,<br>ул. Бойцовская, д. 1</p>' +
                    '<a href="tel:+79991234567">+7 (999) 123-45-67</a>' +
                    '<a href="mailto:hello@fightclub-coffee.ru">hello@fightclub-coffee.ru</a>' +
                    '<p style="margin-top:8px;">Ежедневно 10:00 — 22:00</p>' +
                '</div>' +

                '<div class="footer-col">' +
                    '<h3>Техподдержка</h3>' +
                    '<div class="support-block">' +
                        '<div class="support-title"><span>🛠️</span> Поддержка сайта</div>' +
                        '<div class="support-hours">Отвечаем 15:00 — 16:00 (МСК)</div>' +
                        '<button class="support-btn" type="button" data-open-support>✉️ Написать в поддержку</button>' +
                        '<a href="mailto:support@fightclub-coffee.ru" style="font-size:12px; color:#888; text-align:center; display:block;">support@fightclub-coffee.ru</a>' +
                        '<div class="support-links">' +
                            '<a href="#" data-faq>Частые вопросы (FAQ)</a>' +
                            '<a href="#" data-report-bug>Сообщить об ошибке</a>' +
                        '</div>' +
                    '</div>' +
                '</div>' +

            '</div>' +

            '<div class="footer-bottom">' +
                '<span>&copy; ' + YEAR + ' Fight Club Coffee. Учебный проект.</span>' +
                '<span>' +
                    '<a href="#" data-legal="privacy">Политика конфиденциальности</a> · ' +
                    '<a href="#" data-legal="terms">Условия использования</a>' +
                '</span>' +
            '</div>' +
        '</div>';
    }

    /* ---------- Разметка окна поддержки ---------- */
    function modalHtml() {
        return '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="support-modal-title">' +
            '<button class="modal-close" type="button" data-close-support aria-label="Закрыть">×</button>' +
            '<h2 id="support-modal-title">Техническая поддержка</h2>' +
            '<p class="modal-sub">Если у вас есть жалоба, вы можете обратится в Министерство жалоб, где рассмотрят вашу жалобу, в течении 30 рабочих лет.</p>' +
            '<div class="success-msg" data-support-success>✅ Здесь вам не ответят, лох зря время потратил.</div>' +
            '<form data-support-form>' +
                '<label for="sup-name">Ваше имя</label>' +
                '<input type="text" id="sup-name" required placeholder="Как к вам обращаться?">' +
                '<label for="sup-email">Email для ответа</label>' +
                '<input type="email" id="sup-email" required placeholder="you@example.com">' +
                '<label for="sup-topic">Тема обращения</label>' +
                '<select id="sup-topic">' +
                    '<option value="site">Ошибка на сайте</option>' +
                    '<option value="order">Проблема с заказом</option>' +
                    '<option value="cart">Не работает корзина</option>' +
                    '<option value="account">Вход / личный кабинет</option>' +
                    '<option value="other">Другое</option>' +
                '</select>' +
                '<label for="sup-message">Сообщение</label>' +
                '<textarea id="sup-message" required placeholder="Что случилось? Опишите подробно..."></textarea>' +
                '<div class="modal-actions">' +
                    '<button type="submit" class="btn-submit">Отправить</button>' +
                    '<button type="button" class="btn-cancel" data-cancel-support>Отмена</button>' +
                '</div>' +
            '</form>' +
        '</div>';
    }

    function injectModal() {
        if (document.getElementById('support-modal')) return;
        var overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.id = 'support-modal';
        overlay.innerHTML = modalHtml();
        document.body.appendChild(overlay);
    }

    /* ---------- Логика окна ---------- */
    function bindModal() {
        var modal = document.getElementById('support-modal');
        if (!modal || modal.dataset.bound) return;
        modal.dataset.bound = '1';

        var form = modal.querySelector('[data-support-form]');
        var success = modal.querySelector('[data-support-success]');
        var lastFocused = null;

        function open(topic) {
            lastFocused = document.activeElement;
            modal.classList.add('open');
            if (success) success.classList.remove('show');
            document.body.style.overflow = 'hidden';
            if (topic) {
                var sel = modal.querySelector('#sup-topic');
                if (sel) sel.value = topic;
            }
            var first = modal.querySelector('input, textarea, select');
            if (first) setTimeout(function () { first.focus(); }, 50);
        }

        function close() {
            modal.classList.remove('open');
            document.body.style.overflow = '';
            if (form) form.reset();
            if (lastFocused && lastFocused.focus) lastFocused.focus();
        }

        document.addEventListener('click', function (e) {
            if (e.target.closest('[data-open-support]')) {
                e.preventDefault();
                open();
            }
            if (e.target.closest('[data-report-bug]')) {
                e.preventDefault();
                open('site');
            }
            if (e.target.closest('[data-faq]')) {
                e.preventDefault();
                open('other');
            }
            if (e.target.closest('[data-legal]')) {
                e.preventDefault();
                var which = e.target.closest('[data-legal]').dataset.legal;
                alert('Раздел «' + (which === 'privacy' ? 'Политика конфиденциальности' : 'Условия использования') +
                    '» в учебном проекте не заполнен.');
            }
            if (e.target.closest('[data-close-support]') || e.target.closest('[data-cancel-support]')) {
                e.preventDefault();
                close();
            }
            if (e.target === modal) close();
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && modal.classList.contains('open')) close();
        });

        if (form) {
            form.addEventListener('submit', function (e) {
                e.preventDefault();
                var ticket = {
                    id: 'TCK-' + Date.now(),
                    name: (modal.querySelector('#sup-name') || {}).value || '',
                    email: (modal.querySelector('#sup-email') || {}).value || '',
                    topic: (modal.querySelector('#sup-topic') || {}).value || 'other',
                    message: (modal.querySelector('#sup-message') || {}).value || '',
                    createdAt: new Date().toISOString(),
                    status: 'new'
                };

                var tickets = [];
                try { tickets = JSON.parse(localStorage.getItem('support_tickets') || '[]'); } catch (err) { tickets = []; }
                if (!Array.isArray(tickets)) tickets = [];
                tickets.push(ticket);
                try { localStorage.setItem('support_tickets', JSON.stringify(tickets)); } catch (err) { }

                if (success) success.classList.add('show');
                form.reset();

                setTimeout(function () {
                    if (success) success.classList.remove('show');
                    close();
                }, 2200);
            });
        }
    }

    /* ---------- Запуск ---------- */
    function init() {
        injectStyles();

        var footer = document.querySelector('footer.footer');
        if (footer) {
            footer.innerHTML = footerHtml();
        } else {
            footer = document.createElement('footer');
            footer.className = 'footer';
            footer.innerHTML = footerHtml();
            document.body.appendChild(footer);
        }

        injectModal();
        bindModal();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
