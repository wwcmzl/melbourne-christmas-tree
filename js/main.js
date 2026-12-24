/**
 * 墨尔本南半球互动 3D 圣诞树 — 主入口
 */
import * as THREE from 'three';
import { STATE, THEME_ORDER, TREE_STYLE_ORDER, detectQuality } from './config.js';
import {
    initScene,
    scene,
    camera,
    renderer,
    composer,
    controls,
    mainGroup,
    clock,
    applyThemeTargets,
    updateSceneEnvironment,
} from './scene.js';
import { buildMelbourneTree, rebuildMelbourneTree, updateMelbourneTree } from './tree.js';
import {
    buildMelbourneAtmosphere,
    updateMelbourneAtmosphere,
    triggerTramSparkBurst,
    launchFirework,
} from './melbourne.js';
import {
    photoCards,
    buildMelbournePostcards,
    loadAlbumManifest,
    applyPresetAlbum,
    restoreSavedLocalPhotos,
    refreshPersonalizationOnCards,
    addUserPhotoFiles,
    updateUserPhotoMeta,
    removeUserPhoto,
    getPostcards,
    getUserPhotos,
    getCardsByKind,
    pickCardByOffset,
    updateMelbournePostcards,
} from './photos.js';
import {
    configureGestureCallbacks,
    startGestures,
    stopGestures,
} from './gestures.js';
import {
    MUSIC_TRACK_IDS,
    getTrackInfo,
    setMusicTrack,
    setMusicVolume,
    loadCustomAudioFile,
    playTramBell,
    playCardFlip,
    playShimmer,
    playFireworkPop,
    startMusicBox,
    stopMusicBox,
} from './audio.js';
import {
    initUI,
    applyHeaderPersonalization,
    syncTreeStyleUI,
    syncModeUI,
    syncFlipButtonUI,
    syncWeatherUI,
    syncActionActive,
    syncPhotoCountBadge,
    syncMusicUI,
    refreshShareAlbumOptions,
    toggleMusicPanel,
    openEmptyPhotosModal,
    openEditPhotoModalUI,
    setGestureStatus,
    showToast,
    setUIHidden,
    hideLoader,
} from './ui.js';

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

function parseUrlPersonalization() {
    const params = new URLSearchParams(window.location.search);
    const to = (params.get('to') || '').trim().slice(0, 28);
    const msg = (params.get('msg') || '').trim().slice(0, 100);
    const tree = (params.get('tree') || '').trim().toLowerCase();
    const song = (params.get('song') || '').trim();
    const album = (params.get('album') || '').trim();

    STATE.personalization = { to, msg };
    STATE.albumId = album;
    if (TREE_STYLE_ORDER.includes(tree)) {
        STATE.treeStyle = tree;
    }
    if (MUSIC_TRACK_IDS.includes(song)) {
        STATE.musicTrack = song;
        setMusicTrack(song, false);
    }
}

function setTreeStyle(styleId) {
    if (!TREE_STYLE_ORDER.includes(styleId) || styleId === STATE.treeStyle) return;
    rebuildMelbourneTree(styleId, true);
    syncTreeStyleUI(styleId, true);
    playShimmer(true);
}

function getFocusedCardObject() {
    if (!STATE.focusTarget) return null;
    return photoCards.find((c) => c.mesh === STATE.focusTarget) || null;
}

function setMode(newMode, explicitCard = null, explicitKind = null) {
    const prev = STATE.mode;
    const prevKind = STATE.focusKind;
    STATE.mode = newMode;

    if (newMode === 'FOCUS') {
        STATE.cardFlipped = false;
        const targetKind = explicitCard?.kind || explicitKind || STATE.focusKind || 'postcard';
        STATE.focusKind = targetKind;

        const pool = getCardsByKind(targetKind);
        const current = getFocusedCardObject();
        const card = explicitCard
            || (current && current.kind === targetKind ? current : null)
            || pool[0]
            || null;

        if (!card) {
            STATE.mode = 'TREE';
            STATE.focusTarget = null;
            syncModeUI('TREE');
            if (targetKind === 'photo') openEmptyPhotosModal();
            return;
        }

        STATE.focusTarget = card.mesh;
        syncModeUI('FOCUS', card);
    } else {
        STATE.cardFlipped = false;
        STATE.focusTarget = null;
        syncModeUI(newMode);
    }

    if (prev !== newMode || (newMode === 'FOCUS' && prevKind !== STATE.focusKind)) {
        playShimmer(newMode !== 'TREE');
    }
}

function openPostcardsMode() {
    const postcards = getPostcards();
    if (!postcards.length) return;
    const current = getFocusedCardObject();
    const card = (current && current.kind === 'postcard') ? current : postcards[0];
    setMode('FOCUS', card, 'postcard');
}

let gesturePhotoIndex = -1;

function openPhotosMode() {
    const photos = getUserPhotos();
    if (!photos.length) {
        openEmptyPhotosModal();
        return;
    }
    const current = getFocusedCardObject();
    const card = (current && current.kind === 'photo') ? current : photos[0];
    setMode('FOCUS', card, 'photo');
}

/** 摄像头 🤏 捏合手势：优先顺次展示相册照片（松开再捏自动切下一张），无照片时兜底展示明信片 */
function openGesturePhotoFocus() {
    const photos = getUserPhotos();
    if (photos.length > 0) {
        const wasFocused = STATE.mode === 'FOCUS' && STATE.focusKind === 'photo';
        gesturePhotoIndex = (gesturePhotoIndex + 1) % photos.length;
        setMode('FOCUS', photos[gesturePhotoIndex], 'photo');
        if (wasFocused) playCardFlip();
    } else {
        openPostcardsMode();
    }
}

function stepCard(delta) {
    const kind = STATE.focusKind || 'postcard';
    const next = pickCardByOffset(STATE.focusTarget, delta, kind);
    if (!next) return;
    STATE.mode = 'FOCUS';
    STATE.focusKind = kind;
    STATE.cardFlipped = false;
    STATE.focusTarget = next.mesh;
    syncModeUI('FOCUS', next);
    playCardFlip();
}

function toggleFlip() {
    if (STATE.mode !== 'FOCUS') return;
    STATE.cardFlipped = !STATE.cardFlipped;
    syncFlipButtonUI(STATE.cardFlipped, getFocusedCardObject());
    playCardFlip();
}

function applyPersonalPreview(to, msg) {
    refreshPersonalizationOnCards(to, msg);
    applyHeaderPersonalization();
    const postcards = getPostcards();
    if (postcards.length) {
        STATE.mode = 'FOCUS';
        STATE.focusKind = 'postcard';
        STATE.focusTarget = postcards[0].mesh;
        STATE.cardFlipped = true;
        syncModeUI('FOCUS', postcards[0]);
        playCardFlip();
        showToast(to ? `✨ 已为 ${to} 印好专属墨尔本明信片背面` : '✨ 已更新明信片背面祝福');
    }
}

async function previewAlbum(albumId) {
    const { album, cards } = await applyPresetAlbum(albumId);
    syncPhotoCountBadge();
    if (cards.length > 0) {
        setMode('FOCUS', cards[0], 'photo');
        showToast(`📸 正在预览：${album?.label || albumId}（共 ${cards.length} 张照片）`);
    } else if (album) {
        showToast(`📁 「${album.label}」暂未放入照片，请将图片放入 assets/photos/${album.id}/ 并同步`);
    } else {
        showToast('✨ 已切换为不附带预设照片库');
    }
}

function openEditPhotoModal() {
    const card = getFocusedCardObject();
    if (card && card.kind === 'photo') {
        openEditPhotoModalUI(card);
    }
}

function savePhotoMeta(cardId, newTitle, newNote) {
    const updated = updateUserPhotoMeta(cardId, newTitle, newNote);
    if (!updated) return;
    if (STATE.mode === 'FOCUS' && STATE.focusTarget === updated.mesh) {
        syncModeUI('FOCUS', updated);
    }
    playCardFlip();
    showToast(`✏️ 照片已更新为《${updated.title}》`);
}

function deleteCurrentPhoto() {
    const card = getFocusedCardObject();
    if (!card || card.kind !== 'photo') return;

    const photosBefore = getUserPhotos();
    const idx = photosBefore.findIndex((p) => p.id === card.id);
    const removedTitle = card.title;
    removeUserPhoto(card.id);
    syncPhotoCountBadge();

    const remaining = getUserPhotos();
    if (remaining.length > 0) {
        const nextCard = remaining[Math.min(idx, remaining.length - 1)];
        STATE.mode = 'FOCUS';
        STATE.focusKind = 'photo';
        STATE.cardFlipped = false;
        STATE.focusTarget = nextCard.mesh;
        syncModeUI('FOCUS', nextCard);
    } else {
        setMode('TREE');
    }
    showToast(`🗑️ 已将《${removedTitle}》移出照片相册`);
}

function setWeather(weatherId) {
    if (!THEME_ORDER.includes(weatherId)) return;
    STATE.weather = weatherId;
    applyThemeTargets(weatherId, false);
    syncWeatherUI(weatherId);

    if (weatherId === 'fireworks') {
        launchFirework();
        playFireworkPop();
    }
}

function cycleWeather() {
    const idx = THEME_ORDER.indexOf(STATE.weather);
    const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    setWeather(next);
    launchFirework();
    playFireworkPop();
}

function ringTram() {
    STATE.tramBoost = 1.6;
    triggerTramSparkBurst();
    playTramBell();
    showToast('🚋 Ding-Ding! 复古 35 路环城叮叮电车向你致意');
}

function fireFirework() {
    launchFirework();
    setTimeout(() => launchFirework(), 260);
    playFireworkPop();
}

async function toggleGestures(forceState = null) {
    const next = forceState !== null ? forceState : !STATE.hand.enabled;
    if (next) {
        syncActionActive('btn-gesture', true);
        const ok = await startGestures();
        if (!ok) syncActionActive('btn-gesture', false);
    } else {
        stopGestures();
        syncActionActive('btn-gesture', false);
    }
}

function selectMusicTrack(trackId, autoPlay = true) {
    const ok = setMusicTrack(trackId, autoPlay);
    if (!ok) return;
    STATE.musicTrack = trackId;
    if (autoPlay) STATE.musicPlaying = true;
    syncMusicUI();
    const info = getTrackInfo(trackId);
    showToast(`🎵 正在播放：${info.icon} ${info.title}`);
}

function toggleMusicPlayback() {
    STATE.musicPlaying = !STATE.musicPlaying;
    if (STATE.musicPlaying) {
        startMusicBox();
        const info = getTrackInfo(STATE.musicTrack);
        showToast(`🎵 已开启：${info.icon} ${info.title}`);
    } else {
        stopMusicBox();
        showToast('🔇 音乐盒已暂停');
    }
    syncMusicUI();
}

function setVolume(vol) {
    STATE.musicVolume = vol;
    setMusicVolume(vol);
}

function uploadCustomMusic(file) {
    const name = loadCustomAudioFile(file);
    if (!name) return;
    STATE.musicTrack = 'custom';
    STATE.musicPlaying = true;
    syncMusicUI();
    showToast(`🎧 已导入本地音乐《${name}》并开始播放`);
}

function uploadPhotos(files) {
    const count = addUserPhotoFiles(files, (addedCards) => {
        syncPhotoCountBadge();
        if (addedCards.length > 0) {
            const firstNew = addedCards[0];
            setMode('FOCUS', firstNew, 'photo');
            showToast(`📸 已将 ${addedCards.length} 张照片挂入「我的照片」独立相册！`);
            playShimmer(true);
        }
    });
    if (count === 0) {
        showToast('⚠️ 请选择 JPG / PNG / WebP 格式的图片文件');
    }
}

/** 鼠标交互：特写态微倾斜视差 / 点击聚焦卡片 3D 翻面 / 点击电车响铃 / 点空白返回 */
function setupCanvasInteractions() {
    const dom = renderer.domElement;

    window.addEventListener('pointermove', (e) => {
        STATE.pointerTilt.x = (e.clientX / window.innerWidth) * 2 - 1;
        STATE.pointerTilt.y = (e.clientY / window.innerHeight) * 2 - 1;
    });

    dom.addEventListener('pointerdown', (e) => {
        pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    dom.addEventListener('pointerup', (e) => {
        if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;

        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const hits = raycaster.intersectObjects(scene.children, true);
        for (let i = 0; i < hits.length; i++) {
            const obj = hits[i].object;
            if (obj.userData.isTram) {
                ringTram();
                return;
            }
            if (obj.userData.photoCard) {
                const card = obj.userData.photoCard;
                if (STATE.mode === 'FOCUS' && STATE.focusTarget === card.mesh) {
                    toggleFlip();
                } else {
                    setMode('FOCUS', card, card.kind);
                }
                return;
            }
        }

        if (STATE.mode === 'FOCUS') {
            setMode('TREE');
        }
    });
}

function setupKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
        const key = e.key.toLowerCase();
        if (key === '1') setTreeStyle('city');
        else if (key === '2') setTreeStyle('langham');
        else if (key === '3') setTreeStyle('botanical');
        else if (key === 't') setMode('TREE');
        else if (key === 's') setMode('SCATTER');
        else if (key === 'f') openPostcardsMode();
        else if (key === 'p') openPhotosMode();
        else if (key === 'm') toggleMusicPanel();
        else if (key === 'r' && STATE.mode === 'FOCUS') toggleFlip();
        else if (e.key === 'ArrowRight' && STATE.mode === 'FOCUS') stepCard(1);
        else if (e.key === 'ArrowLeft' && STATE.mode === 'FOCUS') stepCard(-1);
        else if (key === 'w') cycleWeather();
        else if (key === 'b') ringTram();
        else if (key === 'h') setUIHidden(!STATE.uiHidden);
        else if (e.code === 'Space') {
            e.preventDefault();
            fireFirework();
        } else if (key === 'escape') {
            document.querySelectorAll('.modal-overlay').forEach((m) => { m.hidden = true; });
            toggleMusicPanel(false);
            if (STATE.mode === 'FOCUS') setMode('TREE');
        }
    });
}

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (STATE.hand.enabled && STATE.hand.detected && STATE.mode === 'SCATTER') {
        const targetRotY = STATE.hand.x * 2.4;
        const targetRotX = STATE.hand.y * 0.45;
        STATE.rotation.y = THREE.MathUtils.lerp(STATE.rotation.y, targetRotY, 1 - Math.exp(-3.5 * dt));
        STATE.rotation.x = THREE.MathUtils.lerp(STATE.rotation.x, targetRotX, 1 - Math.exp(-3.5 * dt));
    } else {
        if (!STATE.userControllingCamera && STATE.mode !== 'FOCUS') {
            STATE.rotation.y += (STATE.mode === 'TREE' ? STATE.autoRotateSpeed : 0.09) * dt;
        }
        STATE.rotation.x = THREE.MathUtils.lerp(STATE.rotation.x, 0, 1 - Math.exp(-2.8 * dt));
    }

    mainGroup.rotation.y = STATE.rotation.y;
    mainGroup.rotation.x = STATE.rotation.x;

    updateSceneEnvironment(dt, elapsed);
    updateMelbourneTree(dt, elapsed);
    updateMelbourneAtmosphere(dt, elapsed);
    updateMelbournePostcards(dt, elapsed);

    controls.update();
    composer.render();
}

function boot() {
    parseUrlPersonalization();
    const quality = detectQuality();

    initScene(quality);
    buildMelbourneTree(quality);
    buildMelbourneAtmosphere(quality);
    buildMelbournePostcards();

    configureGestureCallbacks({
        onModeChange: (m) => (m === 'FOCUS' ? openGesturePhotoFocus() : setMode(m)),
        onCycleWeather: () => cycleWeather(),
        onStatus: (s) => setGestureStatus(s),
    });

    initUI({
        setMode,
        openPostcardsMode,
        openPhotosMode,
        setTreeStyle,
        stepCard,
        toggleFlip,
        applyPersonalPreview,
        previewAlbum,
        openEditPhotoModal,
        savePhotoMeta,
        deleteCurrentPhoto,
        setWeather,
        ringTram,
        fireFirework,
        toggleGestures,
        selectMusicTrack,
        toggleMusicPlayback,
        setVolume,
        uploadCustomMusic,
        uploadPhotos,
    });

    setupCanvasInteractions();
    setupKeyboardShortcuts();
    syncTreeStyleUI(STATE.treeStyle, false);
    syncModeUI(STATE.mode);
    syncMusicUI();

    animate();

    // 异步加载方案 A 多相册清单 + 自动恢复本机 IndexedDB 拍立得照片
    Promise.all([loadAlbumManifest(), restoreSavedLocalPhotos()]).then(async ([manifest, restoredLocal]) => {
        refreshShareAlbumOptions();
        const requestedAlbum = STATE.albumId;
        const defaultAlb = (STATE.albums || []).find((a) => a.id === manifest.defaultAlbum);
        const shouldLoadDefault = !requestedAlbum && defaultAlb && defaultAlb.photos?.length > 0;
        const targetAlbum = requestedAlbum || (shouldLoadDefault ? defaultAlb.id : '');

        if (targetAlbum) {
            const { album, cards } = await applyPresetAlbum(targetAlbum);
            if (!requestedAlbum) STATE.albumId = '';
            syncPhotoCountBadge();
            if (requestedAlbum && cards.length > 0) {
                showToast(`📸 已为你打开专属相册：${album?.label || requestedAlbum}（共 ${cards.length} 张）`);
            }
        } else {
            syncPhotoCountBadge();
            if (restoredLocal.length > 0 && !STATE.personalization?.to) {
                showToast(`💾 已自动恢复你保存的 ${restoredLocal.length} 张本地拍立得照片`);
            }
        }
    });

    requestAnimationFrame(() => {
        setTimeout(() => {
            hideLoader();
            const to = STATE.personalization?.to;
            const songInfo = getTrackInfo(STATE.musicTrack);
            showToast(
                to
                    ? `🎄 ${to}，来自墨尔本盛夏的圣诞祝福已送达！（点底部「🎵 音乐盒」可收听${songInfo.title.split('·')[0].trim()}）`
                    : '🌅 欢迎来到墨尔本盛夏圣诞夜 · 37.81°S'
            );
        }, 380);
    });
}

boot();
