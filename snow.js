/* =========================================================
   SNOW — красивый падающий снег на фоне
   Подключается на любой странице: <script src="snow.js"></script>
   ========================================================= */
(function () {
    'use strict';

    // Не запускаем, если пользователь просит меньше анимаций
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
    }

    // Создаём канвас
    const canvas = document.createElement('canvas');
    canvas.id = 'snow-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = `
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 0;
        opacity: 0.85;
    `;
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, DPR = 1;
    let flakes = [];
    let rafId = null;

    // Параметры
    const FLAKE_COUNT_BASE = 90;   // базовое число снежинок
    const MAX_FLAKES = 220;

    function resize() {
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = Math.floor(W * DPR);
        canvas.height = Math.floor(H * DPR);
        canvas.style.width = W + 'px';
        canvas.style.height = H + 'px';
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

        // Пересчитываем количество под площадь экрана
        const target = Math.min(MAX_FLAKES, Math.round(FLAKE_COUNT_BASE * (W * H) / (1280 * 720)));
        while (flakes.length < target) flakes.push(makeFlake(true));
        while (flakes.length > target) flakes.pop();
    }

    function rand(min, max) { return Math.random() * (max - min) + min; }

    function makeFlake(initial) {
        const depth = Math.random(); // 0 — далеко, 1 — близко
        const size = 1 + depth * 3.2; // 1..4.2 px
        const speed = 0.35 + depth * 1.4;
        return {
            x: Math.random() * W,
            y: initial ? Math.random() * H : -10,
            r: size,
            vx: rand(-0.3, 0.3) + (depth - 0.5) * 0.4,
            vy: speed,
            sway: rand(0.6, 1.8),       // амплитуда покачивания
            swayPhase: Math.random() * Math.PI * 2,
            swaySpeed: rand(0.005, 0.02),
            alpha: 0.35 + depth * 0.6,
            spin: rand(0.002, 0.008),
            angle: Math.random() * Math.PI * 2,
            depth
        };
    }

    function drawFlake(f) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angle);

        // Мягкое свечение вокруг снежинки
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, f.r * 2.4);
        glow.addColorStop(0, `rgba(255,255,255,${f.alpha})`);
        glow.addColorStop(0.6, `rgba(255,255,255,${f.alpha * 0.35})`);
        glow.addColorStop(1, 'rgba(255,255,255,0)');

        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, f.r * 2.4, 0, Math.PI * 2);
        ctx.fill();

        // Ядро снежинки
        ctx.fillStyle = `rgba(255,255,255,${Math.min(1, f.alpha + 0.25)})`;
        ctx.beginPath();
        ctx.arc(0, 0, f.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    function tick() {
        ctx.clearRect(0, 0, W, H);

        // Лёгкая «дымка» на фоне — ощущение зимнего воздуха
        const fog = ctx.createLinearGradient(0, 0, 0, H);
        fog.addColorStop(0, 'rgba(180,200,255,0.03)');
        fog.addColorStop(1, 'rgba(180,200,255,0.06)');
        ctx.fillStyle = fog;
        ctx.fillRect(0, 0, W, H);

        for (const f of flakes) {
            // Покачивание
            f.swayPhase += f.swaySpeed;
            f.x += f.vx + Math.sin(f.swayPhase) * f.sway * 0.6;
            f.y += f.vy;
            f.angle += f.spin;

            // Перезапуск, если улетел вниз или за край
            if (f.y > H + 20) {
                f.y = -10;
                f.x = Math.random() * W;
                f.swayPhase = Math.random() * Math.PI * 2;
            }
            if (f.x < -20) f.x = W + 20;
            if (f.x > W + 20) f.x = -20;

            drawFlake(f);
        }

        rafId = requestAnimationFrame(tick);
    }

    function start() {
        resize();
        window.addEventListener('resize', resize);
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) {
                if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
            } else if (!rafId) {
                tick();
            }
        });
        if (!rafId) tick();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
