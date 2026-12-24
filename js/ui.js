/**
 * HUD 交互控制、三风格明信片画廊控制条、好友专属分享链接生成器、墨尔本实时 AEDT 时钟与贺卡导出
 */
import { MELBOURNE_THEMES, TREE_STYLES, STATE } from './config.js';
import { composer, renderer } from './scene.js';
import { photoCards, getCardIndex } from './photos.js';

let toastTimer = null;

export function initUI(handlers) {
    startMelbourneClock();
    applyHeaderPersonalization();

    // 形态切换按钮
    document.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.addEventListener('click', () => handlers.setMode(btn.dataset.mode));
    });

    // 墨尔本一日四季天气按钮
    document.querySelectorAll('[data-weather]').forEach((btn) => {
        btn.addEventListener('click', () => handlers.setWeather(btn.dataset.weather));
    });

    // 三款墨尔本圣诞树版本切换按钮
    document.querySelectorAll('[data-tree-style]').forEach((btn) => {
        btn.addEventListener('click', () => handlers.setTreeStyle(btn.dataset.treeStyle));
    });

    // 明信片特写工具条：上一张 / 3D 翻面 / 下一张 / 返回
    document.getElementById('btn-card-prev').addEventListener('click', () => handlers.stepCard(-1));
    document.getElementById('btn-card-next').addEventListener('click', () => handlers.stepCard(1));
    document.getElementById('btn-card-flip').addEventListener('click', () => handlers.toggleFlip());
    document.getElementById('btn-card-close').addEventListener('click', () => handlers.setMode('TREE'));

    // 叮叮电车响铃
    document.getElementById('btn-tram').addEventListener('click', () => handlers.ringTram());

    // 手动放烟花
    document.getElementById('btn-firework').addEventListener('click', () => handlers.fireFirework());

    // 手势开关
    document.getElementById('btn-gesture').addEventListener('click', () => handlers.toggleGestures());
    document.getElementById('btn-close-webcam').addEventListener('click', () => handlers.toggleGestures(false));

    // 盛夏音乐盒开关
    document.getElementById('btn-music').addEventListener('click', () => handlers.toggleMusic());

    // 上传自定义照片
    const photoInput = document.getElementById('photo-input');
    photoInput.addEventListener('change', (e) => {
        if (e.target.files?.length) {
            handlers.uploadPhotos(e.target.files);
            photoInput.value = '';
        }
    });

    // 保存高清 PNG 贺卡
    document.getElementById('btn-snapshot').addEventListener('click', () => exportGreetingCardPng());

    // 通用弹窗关闭绑定
    document.querySelectorAll('[data-close-modal]').forEach((el) => {
        el.addEventListener('click', () => {
            const modal = document.getElementById(el.dataset.closeModal);
            if (modal) modal.hidden = true;
        });
    });

    // 帮助弹窗
    document.getElementById('btn-help').addEventListener('click', () => {
        document.getElementById('help-modal').hidden = false;
    });

    // 好友专属分享链接弹窗
    setupShareModal(handlers);

    // 恢复界面按钮
    document.getElementById('btn-restore-ui').addEventListener('click', () => setUIHidden(false));

    // 全局拖拽图片上传
    setupDragAndDrop(handlers.uploadPhotos);
}

function setupShareModal(handlers) {
    const modal = document.getElementById('share-modal');
    const toInput = document.getElementById('share-to-input');
    const msgInput = document.getElementById('share-msg-input');
    const urlOutput = document.getElementById('share-url-output');

    const updateShareUrl = () => {
        const url = new URL(window.location.href);
        url.search = '';
        if (STATE.treeStyle && STATE.treeStyle !== 'city') {
            url.searchParams.set('tree', STATE.treeStyle);
        }
        const to = toInput.value.trim();
        const msg = msgInput.value.trim();
        if (to) url.searchParams.set('to', to);
        if (msg) url.searchParams.set('msg', msg);
        urlOutput.value = url.toString();
    };

    document.getElementById('btn-share').addEventListener('click', () => {
        toInput.value = STATE.personalization?.to || '';
        msgInput.value = STATE.personalization?.msg || '';
        updateShareUrl();
        modal.hidden = false;
    });

    toInput.addEventListener('input', updateShareUrl);
    msgInput.addEventListener('input', updateShareUrl);

    document.getElementById('btn-copy-share').addEventListener('click', async () => {
        updateShareUrl();
        const link = urlOutput.value;
        try {
            await navigator.clipboard.writeText(link);
            showToast('🎁 专属墨尔本圣诞链接已复制，快发给朋友吧！');
        } catch {
            urlOutput.select();
            document.execCommand('copy');
            showToast('🎁 专属链接已复制到剪贴板！');
        }
    });

    document.getElementById('btn-preview-postcard').addEventListener('click', () => {
        const to = toInput.value.trim();
        const msg = msgInput.value.trim();
        modal.hidden = true;
        handlers.applyPersonalPreview(to, msg);
    });
}

export function applyHeaderPersonalization() {
    const sub = document.getElementById('header-subtitle');
    if (!sub) return;
    const to = STATE.personalization?.to;
    const styleSub = TREE_STYLES[STATE.treeStyle]?.subtitle || '南半球盛夏 · 桉树金合欢 · 南十字星夜';
    sub.textContent = to ? `For ${to} · ${styleSub}` : styleSub;
}

export function syncTreeStyleUI(styleId, announce = true) {
    document.querySelectorAll('[data-tree-style]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.treeStyle === styleId);
    });
    applyHeaderPersonalization();
    const info = TREE_STYLES[styleId];
    if (announce && info) showToast(info.label);
}

export function syncModeUI(mode, cardInfo = null) {
    document.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    const caption = document.getElementById('focus-caption');
    if (mode === 'FOCUS' && cardInfo) {
        const idx = getCardIndex(cardInfo.mesh);
        document.getElementById('focus-style').textContent = cardInfo.styleBadge || 'Melbourne Keepsake';
        document.getElementById('focus-counter').textContent = `${Math.max(1, idx + 1)} / ${photoCards.length}`;
        document.getElementById('focus-title').textContent = cardInfo.title;
        document.getElementById('focus-sub').textContent = STATE.cardFlipped
            ? '澳洲盛夏航空明信片背面 · 点击卡片翻回正面插画'
            : `${cardInfo.subtitle} · 点击卡片或下方按钮翻看背面祝福`;
        syncFlipButtonUI(STATE.cardFlipped);
        caption.hidden = false;
    } else {
        caption.hidden = true;
    }
}

export function syncFlipButtonUI(flipped, cardInfo = null) {
    const btn = document.getElementById('btn-card-flip');
    if (btn) {
        btn.textContent = flipped ? '↺ 回到正面插画' : '↻ 翻看背面祝福';
    }
    if (cardInfo) {
        const sub = document.getElementById('focus-sub');
        if (sub) {
            sub.textContent = flipped
                ? '澳洲盛夏航空明信片背面 · 点击卡片翻回正面插画'
                : `${cardInfo.subtitle} · 点击卡片或下方按钮翻看背面祝福`;
        }
    }
}

export function syncWeatherUI(weatherId) {
    document.querySelectorAll('[data-weather]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.weather === weatherId);
    });
    const theme = MELBOURNE_THEMES[weatherId];
    if (theme) showToast(theme.label);
}

export function syncActionActive(buttonId, active) {
    const el = document.getElementById(buttonId);
    if (el) el.classList.toggle('active', Boolean(active));
}

export function setGestureStatus(text) {
    const el = document.getElementById('gesture-status');
    if (el) el.textContent = text;
}

export function showToast(message) {
    const toast = document.getElementById('weather-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('visible');
    }, 3200);
}

export function setUIHidden(hidden) {
    STATE.uiHidden = hidden;
    document.querySelectorAll('.hud-element').forEach((el) => {
        el.classList.toggle('ui-hidden', hidden);
    });
    document.getElementById('btn-restore-ui').hidden = !hidden;
}

export function hideLoader() {
    const loader = document.getElementById('loader');
    if (!loader) return;
    loader.classList.add('fade-out');
    setTimeout(() => {
        loader.style.display = 'none';
    }, 800);
}

function startMelbourneClock() {
    const el = document.getElementById('melb-clock');
    if (!el) return;

    const update = () => {
        try {
            const now = new Date();
            const str = new Intl.DateTimeFormat('en-AU', {
                timeZone: 'Australia/Melbourne',
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
            }).format(now);
            el.textContent = `MELBOURNE · ${str.toUpperCase()} AEDT`;
        } catch {
            el.textContent = 'MELBOURNE · SOUTHERN HEMISPHERE';
        }
    };
    update();
    setInterval(update, 15000);
}

function setupDragAndDrop(onFiles) {
    const overlay = document.getElementById('drop-overlay');
    let depth = 0;

    window.addEventListener('dragenter', (e) => {
        if (!e.dataTransfer?.types?.includes('Files')) return;
        e.preventDefault();
        depth++;
        overlay.hidden = false;
    });
    window.addEventListener('dragover', (e) => {
        if (!e.dataTransfer?.types?.includes('Files')) return;
        e.preventDefault();
    });
    window.addEventListener('dragleave', () => {
        depth = Math.max(0, depth - 1);
        if (depth === 0) overlay.hidden = true;
    });
    window.addEventListener('drop', (e) => {
        e.preventDefault();
        depth = 0;
        overlay.hidden = true;
        if (e.dataTransfer?.files?.length) {
            onFiles(e.dataTransfer.files);
        }
    });
}

function exportGreetingCardPng() {
    composer.render();
    const glCanvas = renderer.domElement;

    const out = document.createElement('canvas');
    out.width = glCanvas.width;
    out.height = glCanvas.height;
    const ctx = out.getContext('2d');
    ctx.drawImage(glCanvas, 0, 0);

    const pad = Math.round(out.height * 0.04);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 222, 138, 0.92)';
    ctx.font = `600 ${Math.round(out.height * 0.030)}px Georgia, serif`;
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 12;
    const to = STATE.personalization?.to;
    const footer = to
        ? `MERRY SUMMER CHRISTMAS, ${to.toUpperCase()} · MELBOURNE 37.81°S`
        : 'MERRY SUMMER CHRISTMAS · MELBOURNE 37.81°S';
    ctx.fillText(footer, out.width / 2, out.height - pad);

    const link = document.createElement('a');
    link.download = `melbourne-christmas-tree-${Date.now()}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
    showToast('📸 已保存墨尔本圣诞贺卡 PNG');
}
