/**
 * 可选 AI 摄像头手势控制 (Google MediaPipe HandLandmarker)
 * - 按需开启（点击按钮启动，不阻塞 3D 场景加载）
 * - 支持 4 种直觉手势：
 *   ✊ 握拳 → 聚合成墨尔本圣诞树 (TREE)
 *   🖐️ 张开手掌 → 炸裂成盛夏星云 (SCATTER) + 手掌移动控制旋转
 *   🤏 捏合手指 → 放大展示相册照片（松开再捏自动切换下一张；若无照片则兜底展示明信片）
 *   ✌️ 比耶手势 → 切换墨尔本「一日四季」天气并绽放烟花
 */
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { CONFIG, STATE } from './config.js';

const WASM_PATH = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm';
const MODEL_PATH =
    'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16],
    [13, 17], [17, 18], [18, 19], [19, 20],
    [0, 17],
];

let handLandmarker = null;
let stream = null;
let rafId = null;
let lastVideoTime = -1;
let lastWeatherSwitchAt = 0;
let wasPinching = false;
let lastPinchTriggerAt = 0;

let callbacks = {
    onModeChange: () => {},
    onCycleWeather: () => {},
    onStatus: () => {},
};

export function configureGestureCallbacks(cbs) {
    callbacks = { ...callbacks, ...cbs };
}

export async function startGestures() {
    const panel = document.getElementById('webcam-panel');
    const video = document.getElementById('webcam');
    panel.hidden = false;
    STATE.hand.enabled = true;
    callbacks.onStatus('正在加载 AI 手势模型…');

    try {
        if (!handLandmarker) {
            const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
            handLandmarker = await HandLandmarker.createFromOptions(vision, {
                baseOptions: { modelAssetPath: MODEL_PATH, delegate: 'GPU' },
                runningMode: 'VIDEO',
                numHands: 1,
            });
        }
    } catch (err) {
        console.warn('[melb-tree] 手势模型加载失败', err);
        callbacks.onStatus('手势模型加载失败（鼠标仍可完整交互）');
        return false;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
        callbacks.onStatus('当前浏览器不支持摄像头访问');
        return false;
    }

    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 30 } },
        });
        video.srcObject = stream;
        await video.play();
        callbacks.onStatus('已就绪 · 伸出手掌试试');
        lastVideoTime = -1;
        wasPinching = false;
        lastPinchTriggerAt = 0;
        loop();
        return true;
    } catch (err) {
        console.warn('[melb-tree] 摄像头权限被拒绝或无设备', err);
        callbacks.onStatus('未检测到摄像头或未授权');
        return false;
    }
}

export function stopGestures() {
    STATE.hand.enabled = false;
    STATE.hand.detected = false;
    wasPinching = false;

    if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
    }
    if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
    }
    const video = document.getElementById('webcam');
    if (video) video.srcObject = null;

    const panel = document.getElementById('webcam-panel');
    if (panel) panel.hidden = true;
}

function loop() {
    if (!STATE.hand.enabled) return;
    rafId = requestAnimationFrame(loop);

    const video = document.getElementById('webcam');
    if (!handLandmarker || !video || video.readyState < 2) return;
    if (video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;

    try {
        const res = handLandmarker.detectForVideo(video, performance.now());
        handleResult(res);
    } catch {
        // 偶发单帧错误忽略，保持循环不断
    }
}

function handleResult(result) {
    const canvas = document.getElementById('hand-canvas');
    const ctx = canvas.getContext('2d');
    if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
        canvas.width = canvas.clientWidth || 210;
        canvas.height = canvas.clientHeight || 158;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!result.landmarks?.length) {
        STATE.hand.detected = false;
        callbacks.onStatus('等待手部进入画面…');
        return;
    }

    const lm = result.landmarks[0];
    drawSkeleton(ctx, lm, canvas.width, canvas.height);

    const wrist = lm[0];
    const midMcp = lm[9];
    const handSize = Math.hypot(midMcp.x - wrist.x, midMcp.y - wrist.y);
    if (handSize < CONFIG.gestures.minHandSize) {
        STATE.hand.detected = false;
        return;
    }

    STATE.hand.detected = true;
    // 水平镜像，使手向右移画面跟着顺手转动
    STATE.hand.x = -(midMcp.x - 0.5) * 2;
    STATE.hand.y = (midMcp.y - 0.5) * 2;

    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / handSize;
    const dIndex = dist(lm[8], wrist);
    const dMiddle = dist(lm[12], wrist);
    const dRing = dist(lm[16], wrist);
    const dPinky = dist(lm[20], wrist);

    const avgExt = (dIndex + dMiddle + dRing + dPinky) / 4;
    const pinch = dist(lm[4], lm[8]);

    // ✌️ 比耶：食指与中指伸展，无名指与小指弯曲
    const isVictory = dIndex > 1.72 && dMiddle > 1.72 && dRing < 1.38 && dPinky < 1.32 && pinch > 0.45;
    const g = CONFIG.gestures;
    const isPinching = pinch < g.pinchRatio;
    if (!isPinching) {
        wasPinching = false;
    }

    if (isVictory) {
        const now = performance.now();
        if (now - lastWeatherSwitchAt > 1800) {
            lastWeatherSwitchAt = now;
            callbacks.onCycleWeather();
        }
        callbacks.onStatus('✌️ 比耶 · 切换墨尔本一日四季');
    } else if (avgExt < g.fistExtensionRatio) {
        if (STATE.mode !== 'TREE') callbacks.onModeChange('TREE');
        callbacks.onStatus('✊ 握拳 · 聚合成圣诞树');
    } else if (isPinching) {
        const now = performance.now();
        if (STATE.mode !== 'FOCUS' || (!wasPinching && now - lastPinchTriggerAt > 1100)) {
            lastPinchTriggerAt = now;
            wasPinching = true;
            callbacks.onModeChange('FOCUS');
        }
        callbacks.onStatus('🤏 捏合 · 展示相册照片（松开再捏切下一张）');
    } else if (avgExt > g.openExtensionRatio) {
        if (STATE.mode !== 'SCATTER') callbacks.onModeChange('SCATTER');
        callbacks.onStatus('🖐️ 张开 · 盛夏星云旋转');
    }
}

function drawSkeleton(ctx, lm, w, h) {
    ctx.strokeStyle = 'rgba(255, 212, 112, 0.72)';
    ctx.lineWidth = 1.6;
    HAND_CONNECTIONS.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(lm[a].x * w, lm[a].y * h);
        ctx.lineTo(lm[b].x * w, lm[b].y * h);
        ctx.stroke();
    });

    ctx.fillStyle = '#64b5a0';
    lm.forEach((p, idx) => {
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, idx % 4 === 0 ? 3.2 : 2.1, 0, Math.PI * 2);
        ctx.fill();
    });
}
