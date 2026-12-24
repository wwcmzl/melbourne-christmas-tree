/**
 * HUD 交互控制、独立明信片/拍立得照片画廊工具条、可选曲目音乐盒面板、多位好友专属链接生成器与贺卡导出
 */
import { MELBOURNE_THEMES, TREE_STYLES, STATE } from './config.js';
import { composer, renderer } from './scene.js';
import { getCardsByKind, getCardIndex, getUserPhotos } from './photos.js';
import { MUSIC_TRACKS, getTrackInfo, getCustomAudioName } from './audio.js';

let toastTimer = null;
let editingPhotoId = null;

export function initUI(handlers) {
    startMelbourneClock();
    applyHeaderPersonalization();

    // 形态切换按钮（圣诞树 / 星云 / 明信片 / 照片 独立分流）
    document.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const mode = btn.dataset.mode;
            const focusKind = btn.dataset.focusKind || null;
            if (mode === 'FOCUS' && focusKind === 'photo') {
                handlers.openPhotosMode();
            } else if (mode === 'FOCUS' && focusKind === 'postcard') {
                handlers.openPostcardsMode();
            } else {
                handlers.setMode(mode);
            }
        });
    });

    // 墨尔本一日四季天气按钮
    document.querySelectorAll('[data-weather]').forEach((btn) => {
        btn.addEventListener('click', () => handlers.setWeather(btn.dataset.weather));
    });

    // 三款墨尔本圣诞树版本切换按钮
    document.querySelectorAll('[data-tree-style]').forEach((btn) => {
        btn.addEventListener('click', () => handlers.setTreeStyle(btn.dataset.treeStyle));
    });

    // 特写工具条：上一张 / 3D 翻面 / 照片改名备注 / 传照片 / 移出 / 下一张 / 返回
    document.getElementById('btn-card-prev').addEventListener('click', () => handlers.stepCard(-1));
    document.getElementById('btn-card-next').addEventListener('click', () => handlers.stepCard(1));
    document.getElementById('btn-card-flip').addEventListener('click', () => handlers.toggleFlip());
    document.getElementById('btn-card-close').addEventListener('click', () => handlers.setMode('TREE'));

    document.getElementById('btn-photo-edit').addEventListener('click', () => handlers.openEditPhotoModal());
    document.getElementById('btn-photo-add').addEventListener('click', () => {
        document.getElementById('photo-input').click();
    });
    document.getElementById('btn-photo-delete').addEventListener('click', () => handlers.deleteCurrentPhoto());

    // 空照片弹窗的上传触发按钮
    document.getElementById('btn-empty-upload-trigger').addEventListener('click', () => {
        document.getElementById('photo-empty-modal').hidden = true;
        document.getElementById('photo-input').click();
    });

    // 照片改名/备注保存按钮
    document.getElementById('btn-photo-save-meta').addEventListener('click', () => {
        if (!editingPhotoId) return;
        const title = document.getElementById('photo-title-input').value;
        const note = document.getElementById('photo-note-input').value;
        document.getElementById('photo-edit-modal').hidden = true;
        handlers.savePhotoMeta(editingPhotoId, title, note);
        editingPhotoId = null;
    });

    // 叮叮电车响铃
    document.getElementById('btn-tram').addEventListener('click', () => handlers.ringTram());

    // 手动放烟花
    document.getElementById('btn-firework').addEventListener('click', () => handlers.fireFirework());

    // 手势开关
    document.getElementById('btn-gesture').addEventListener('click', () => handlers.toggleGestures());
    document.getElementById('btn-close-webcam').addEventListener('click', () => handlers.toggleGestures(false));

    // 可选曲目音乐盒面板
    setupMusicBoxPanel(handlers);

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

    syncPhotoCountBadge();
    syncMusicUI();
}

/* ==================== 可选曲目音乐盒悬浮选曲面板 ==================== */

function setupMusicBoxPanel(handlers) {
    const panel = document.getElementById('music-panel');
    const listEl = document.getElementById('music-track-list');
    const toggleBtn = document.getElementById('btn-music');
    const playToggleBtn = document.getElementById('btn-music-play-toggle');
    const closeBtn = document.getElementById('btn-music-close');
    const volSlider = document.getElementById('music-volume');
    const volVal = document.getElementById('music-volume-val');
    const fileInput = document.getElementById('music-file-input');
    const customChip = document.getElementById('btn-music-custom-play');

    // 渲染 5 首内置圣诞八音盒曲目
    listEl.innerHTML = '';
    MUSIC_TRACKS.forEach((track) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'music-track-item';
        btn.dataset.trackId = track.id;
        btn.setAttribute('role', 'option');
        btn.innerHTML = `
            <div class="music-track-main">
                <span class="music-track-ico">${track.icon}</span>
                <div class="music-track-text">
                    <strong>${track.title}</strong>
                    <span>${track.mood}</span>
                </div>
            </div>
            <span class="music-track-state"></span>
        `;
        btn.addEventListener('click', () => {
            handlers.selectMusicTrack(track.id, true);
        });
        listEl.appendChild(btn);
    });

    toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        panel.hidden = !panel.hidden;
        if (!panel.hidden) {
            syncMusicUI();
        }
    });

    closeBtn.addEventListener('click', () => {
        panel.hidden = true;
    });

    playToggleBtn.addEventListener('click', () => {
        handlers.toggleMusicPlayback();
    });

    volSlider.value = String(Math.round((STATE.musicVolume ?? 0.78) * 100));
    volVal.textContent = `${volSlider.value}%`;
    volSlider.addEventListener('input', () => {
        const v = Number(volSlider.value) / 100;
        volVal.textContent = `${volSlider.value}%`;
        handlers.setVolume(v);
    });

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (file) {
            handlers.uploadCustomMusic(file);
            fileInput.value = '';
        }
    });

    customChip.addEventListener('click', () => {
        handlers.selectMusicTrack('custom', true);
    });

    // 点击面板外部平滑收起（音乐照常在后台播放）
    document.addEventListener('pointerdown', (e) => {
        if (panel.hidden) return;
        if (panel.contains(e.target) || toggleBtn.contains(e.target)) return;
        panel.hidden = true;
    });
}

export function toggleMusicPanel(forceOpen = null) {
    const panel = document.getElementById('music-panel');
    if (!panel) return;
    panel.hidden = forceOpen !== null ? !forceOpen : !panel.hidden;
    if (!panel.hidden) syncMusicUI();
}

export function syncMusicUI() {
    const info = getTrackInfo(STATE.musicTrack);
    const playing = Boolean(STATE.musicPlaying);

    syncActionActive('btn-music', playing);

    const dockLabel = document.getElementById('btn-music-label');
    if (dockLabel) {
        const shortName = info.title.split('·')[0].trim().slice(0, 7);
        dockLabel.textContent = playing ? `${shortName} ♪` : '音乐盒 ▾';
    }

    const nowEl = document.getElementById('music-now-playing');
    if (nowEl) {
        nowEl.textContent = playing
            ? `正在播放：${info.icon} ${info.title}`
            : `已暂停 · 当前选中：${info.title}`;
    }

    const playBtn = document.getElementById('btn-music-play-toggle');
    if (playBtn) {
        playBtn.textContent = playing ? '⏸ 暂停' : '▶ 播放';
    }

    document.querySelectorAll('.music-track-item').forEach((item) => {
        const isSelected = item.dataset.trackId === STATE.musicTrack;
        item.classList.toggle('active', isSelected);
        item.setAttribute('aria-selected', String(isSelected));
        const st = item.querySelector('.music-track-state');
        if (st) {
            st.textContent = isSelected ? (playing ? '播放中 ♪' : '已选中') : '';
        }
    });

    const customChip = document.getElementById('btn-music-custom-play');
    const customName = getCustomAudioName();
    if (customChip) {
        if (customName) {
            customChip.hidden = false;
            const active = STATE.musicTrack === 'custom';
            customChip.classList.toggle('active', active);
            customChip.textContent = `🎧 本地曲目：${customName}${active && playing ? ' · 播放中 ♪' : ''}`;
        } else {
            customChip.hidden = true;
        }
    }
}

/* ==================== 照片相册数量角标 & 弹窗辅助 ==================== */

export function syncPhotoCountBadge() {
    const badge = document.getElementById('photo-count-badge');
    if (!badge) return;
    const count = getUserPhotos().length;
    badge.textContent = String(count);
    badge.hidden = count === 0;
}

export function openEmptyPhotosModal() {
    const modal = document.getElementById('photo-empty-modal');
    if (modal) modal.hidden = false;
}

export function openEditPhotoModalUI(card) {
    if (!card || card.kind !== 'photo') return;
    editingPhotoId = card.id;
    document.getElementById('photo-title-input').value = card.title || '';
    document.getElementById('photo-note-input').value = card.noteText || '';
    document.getElementById('photo-edit-modal').hidden = false;
}

/* ==================== 多位好友专属分享链接生成器（含方案 A 分组相册选择） ==================== */

export function refreshShareAlbumOptions() {
    const albumSelect = document.getElementById('share-album-select');
    if (!albumSelect) return;

    const currentVal = albumSelect.value || STATE.albumId || '';
    albumSelect.innerHTML = '';

    const noneOpt = document.createElement('option');
    noneOpt.value = '';
    noneOpt.textContent = '不附带预设照片库（仅展示 8 张明信片）';
    albumSelect.appendChild(noneOpt);

    (STATE.albums || []).forEach((alb) => {
        const count = Array.isArray(alb.photos) ? alb.photos.length : 0;
        const opt = document.createElement('option');
        opt.value = alb.id;
        opt.textContent = `${alb.label}（${count > 0 ? `${count} 张照片` : '待放入照片'}）`;
        albumSelect.appendChild(opt);
    });

    if ([...albumSelect.options].some((o) => o.value === currentVal)) {
        albumSelect.value = currentVal;
    }
}

function setupShareModal(handlers) {
    const modal = document.getElementById('share-modal');
    const treeSelect = document.getElementById('share-tree-select');
    const songSelect = document.getElementById('share-song-select');
    const albumSelect = document.getElementById('share-album-select');
    const previewAlbumBtn = document.getElementById('btn-preview-album');
    const toInput = document.getElementById('share-to-input');
    const msgInput = document.getElementById('share-msg-input');
    const urlOutput = document.getElementById('share-url-output');

    // 填充 5 首可选内置圣诞八音盒曲目
    songSelect.innerHTML = '';
    MUSIC_TRACKS.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = `${t.icon} ${t.title}`;
        songSelect.appendChild(opt);
    });
    refreshShareAlbumOptions();

    const updateShareUrl = () => {
        const url = new URL(window.location.href);
        url.search = '';
        const chosenTree = treeSelect.value;
        const chosenSong = songSelect.value;
        const chosenAlbum = albumSelect.value;
        if (chosenTree && chosenTree !== 'city') {
            url.searchParams.set('tree', chosenTree);
        }
        if (chosenSong && chosenSong !== 'silentNight') {
            url.searchParams.set('song', chosenSong);
        }
        if (chosenAlbum) {
            url.searchParams.set('album', chosenAlbum);
        }
        const to = toInput.value.trim();
        const msg = msgInput.value.trim();
        if (to) url.searchParams.set('to', to);
        if (msg) url.searchParams.set('msg', msg);
        urlOutput.value = url.toString();

        if (previewAlbumBtn) {
            previewAlbumBtn.hidden = !chosenAlbum;
        }
    };

    document.getElementById('btn-share').addEventListener('click', () => {
        refreshShareAlbumOptions();
        treeSelect.value = STATE.treeStyle || 'city';
        songSelect.value = MUSIC_TRACKS.some((t) => t.id === STATE.musicTrack)
            ? STATE.musicTrack
            : 'silentNight';
        if ([...albumSelect.options].some((o) => o.value === (STATE.albumId || ''))) {
            albumSelect.value = STATE.albumId || '';
        }
        toInput.value = STATE.personalization?.to || '';
        msgInput.value = STATE.personalization?.msg || '';
        updateShareUrl();
        modal.hidden = false;
    });

    treeSelect.addEventListener('change', updateShareUrl);
    songSelect.addEventListener('change', updateShareUrl);
    albumSelect.addEventListener('change', updateShareUrl);
    toInput.addEventListener('input', updateShareUrl);
    msgInput.addEventListener('input', updateShareUrl);

    document.getElementById('btn-copy-share').addEventListener('click', async () => {
        updateShareUrl();
        const link = urlOutput.value;
        const friend = toInput.value.trim();
        try {
            await navigator.clipboard.writeText(link);
            showToast(friend
                ? `🎁 发给 ${friend} 的专属链接已复制！再点「写给下一位」即可定制新链接`
                : '🎁 专属墨尔本圣诞链接已复制，快发给朋友吧！');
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

    previewAlbumBtn.addEventListener('click', () => {
        const chosenAlbum = albumSelect.value;
        modal.hidden = true;
        handlers.previewAlbum(chosenAlbum);
    });

    document.getElementById('btn-share-reset').addEventListener('click', () => {
        toInput.value = '';
        msgInput.value = '';
        albumSelect.value = '';
        updateShareUrl();
        toInput.focus();
        showToast('✨ 已清空称呼、祝福与相册，可直接为下一位朋友生成新链接');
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
        if (btn.dataset.mode !== mode) {
            btn.classList.remove('active');
        } else if (mode === 'FOCUS') {
            const btnKind = btn.dataset.focusKind || 'postcard';
            btn.classList.toggle('active', btnKind === STATE.focusKind);
        } else {
            btn.classList.add('active');
        }
    });

    const caption = document.getElementById('focus-caption');
    const editBtn = document.getElementById('btn-photo-edit');
    const addBtn = document.getElementById('btn-photo-add');
    const delBtn = document.getElementById('btn-photo-delete');

    if (mode === 'FOCUS' && cardInfo) {
        const kind = cardInfo.kind || STATE.focusKind || 'postcard';
        const isPhoto = kind === 'photo';
        const isLocalPhoto = isPhoto && cardInfo.source !== 'album';
        const pool = getCardsByKind(kind);
        const idx = getCardIndex(cardInfo.mesh, kind);

        document.getElementById('focus-style').textContent = cardInfo.styleBadge || (isPhoto ? '📸 我的拍立得相片' : 'Melbourne Postcard');
        const counterLabel = isPhoto ? (cardInfo.albumLabel || '我的照片') : '明信片';
        document.getElementById('focus-counter').textContent = `${counterLabel} ${Math.max(1, idx + 1)} / ${Math.max(1, pool.length)}`;
        document.getElementById('focus-title').textContent = cardInfo.title;

        editBtn.hidden = !isLocalPhoto;
        addBtn.hidden = !isPhoto;
        delBtn.hidden = !isLocalPhoto;

        syncFlipButtonUI(STATE.cardFlipped, cardInfo);
        caption.hidden = false;
    } else {
        caption.hidden = true;
    }
}

export function syncFlipButtonUI(flipped, cardInfo = null) {
    const isPhoto = (cardInfo?.kind || STATE.focusKind) === 'photo';
    const btn = document.getElementById('btn-card-flip');
    if (btn) {
        if (isPhoto) {
            btn.textContent = flipped ? '↺ 回到正面照片' : '↻ 翻看背面手记';
        } else {
            btn.textContent = flipped ? '↺ 回到正面插画' : '↻ 翻看背面祝福';
        }
    }
    if (cardInfo) {
        const sub = document.getElementById('focus-sub');
        if (sub) {
            if (isPhoto) {
                const isAlbum = cardInfo.source === 'album';
                sub.textContent = flipped
                    ? (isAlbum
                        ? `${cardInfo.albumLabel || '专属照片库'} · 拍立得背面回忆手记`
                        : '拍立得照片背面回忆手记 · 点击「✏️ 改名/备注」可随时编辑')
                    : `${cardInfo.subtitle} · 点击卡片或下方按钮翻看背面手记`;
            } else {
                sub.textContent = flipped
                    ? '澳洲盛夏航空明信片背面 · 点击卡片翻回正面插画'
                    : `${cardInfo.subtitle} · 点击卡片或下方按钮翻看背面祝福`;
            }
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
    }, 3400);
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
