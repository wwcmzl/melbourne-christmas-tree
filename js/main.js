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
    refreshPersonalizationOnCards,
    addUserPhotoFiles,
    pickCardByOffset,
    updateMelbournePostcards,
} from './photos.js';
import {
    configureGestureCallbacks,
    startGestures,
    stopGestures,
} from './gestures.js';
import {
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
    STATE.personalization = { to, msg };
    if (TREE_STYLE_ORDER.includes(tree)) {
        STATE.treeStyle = tree;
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

function setMode(newMode, explicitCard = null) {
    const prev = STATE.mode;
    STATE.mode = newMode;

    if (newMode === 'FOCUS') {
        STATE.cardFlipped = false;
        const card = explicitCard || getFocusedCardObject() || photoCards[0] || null;
        STATE.focusTarget = card ? card.mesh : null;
        syncModeUI('FOCUS', card);
    } else {
        STATE.cardFlipped = false;
        STATE.focusTarget = null;
        syncModeUI(newMode);
    }

    if (prev !== newMode) {
        playShimmer(newMode !== 'TREE');
    }
}

function stepCard(delta) {
    if (!photoCards.length) return;
    const next = pickCardByOffset(STATE.focusTarget, delta);
    if (!next) return;
    STATE.mode = 'FOCUS';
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
    if (photoCards.length) {
        STATE.mode = 'FOCUS';
        STATE.focusTarget = photoCards[0].mesh;
        STATE.cardFlipped = true;
        syncModeUI('FOCUS', photoCards[0]);
        playCardFlip();
        showToast(to ? `✨ 已为 ${to} 印好专属墨尔本明信片背面` : '✨ 已更新明信片背面祝福');
    }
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

function toggleMusic() {
    STATE.musicPlaying = !STATE.musicPlaying;
    syncActionActive('btn-music', STATE.musicPlaying);
    if (STATE.musicPlaying) {
        startMusicBox();
        showToast('🎵 墨尔本盛夏圣诞八音盒已开启');
    } else {
        stopMusicBox();
        showToast('🔇 音乐盒已暂停');
    }
}

function uploadPhotos(files) {
    const added = addUserPhotoFiles(files);
    if (added > 0) {
        showToast(`📸 已将 ${added} 张照片挂上墨尔本圣诞树！`);
        playShimmer(true);
    }
}

/** 鼠标交互：特写态微倾斜视差 / 点击聚焦明信片 3D 翻面 / 点击电车响铃 / 点空白返回 */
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
                    // 点击当前特写明信片直接 3D 翻面看背面祝福！
                    toggleFlip();
                } else {
                    setMode('FOCUS', card);
                }
                return;
            }
        }

        // 在特写状态下点击背景空白，丝滑返回圣诞树
        if (STATE.mode === 'FOCUS') {
            setMode('TREE');
        }
    });
}

function setupKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        const key = e.key.toLowerCase();
        if (key === '1') setTreeStyle('city');
        else if (key === '2') setTreeStyle('langham');
        else if (key === '3') setTreeStyle('botanical');
        else if (key === 't') setMode('TREE');
        else if (key === 's') setMode('SCATTER');
        else if (key === 'f') setMode('FOCUS');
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
        onModeChange: (m) => setMode(m),
        onCycleWeather: () => cycleWeather(),
        onStatus: (s) => setGestureStatus(s),
    });

    initUI({
        setMode,
        setTreeStyle,
        stepCard,
        toggleFlip,
        applyPersonalPreview,
        setWeather,
        ringTram,
        fireFirework,
        toggleGestures,
        toggleMusic,
        uploadPhotos,
    });

    setupCanvasInteractions();
    setupKeyboardShortcuts();
    syncTreeStyleUI(STATE.treeStyle, false);
    syncModeUI(STATE.mode);

    animate();

    requestAnimationFrame(() => {
        setTimeout(() => {
            hideLoader();
            const to = STATE.personalization?.to;
            showToast(
                to
                    ? `🎄 ${to}，来自墨尔本盛夏的圣诞祝福已送达！`
                    : '🌅 欢迎来到墨尔本盛夏圣诞夜 · 37.81°S'
            );
        }, 380);
    });
}

boot();
