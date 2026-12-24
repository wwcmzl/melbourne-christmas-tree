/**
 * 可选 AI 摄像头手势控制 (Google MediaPipe HandLandmarker)
 * - 按需开启（点击按钮启动，不阻塞 3D 场景加载）
 * - 采用抗遮挡、旋转无关的「0 / 1 / 2 / 5 伸指计数」+ 3 帧稳定防抖，识别极稳零冲突：
 *   ✊ 握拳 (0 指)    → 聚合成墨尔本圣诞树 (TREE)
 *   ☝️ 竖食指 (比 1)  → 放大展示相册照片（放下再比 1 自动切下一张；无照片时兜底展示明信片）
 *   ✌️ 比耶 (比 2)    → 切换墨尔本「一日四季」天气并绽放烟花
 *   🖐️ 张开手掌 (5 指) → 炸裂成盛夏星云 (SCATTER) + 手掌移动控制旋转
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
let wasPointing = false;
let lastPointTriggerAt = 0;

// 3 帧稳定投票防抖，避免切手势瞬间抖动误触发
let candidateGesture = 'NONE';
let candidateFrames = 0;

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
        callbacks.onStatus('已就绪 · 试试 ✊ / ☝️ / ✌️ / 🖐️');
        lastVideoTime = -1;
        wasPointing = false;
        lastPointTriggerAt = 0;
        candidateGesture = 'NONE';
        candidateFrames = 0;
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
    wasPointing = false;
    candidateGesture = 'NONE';
    candidateFrames = 0;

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

/**
 * 依据各手指尖与指中节（PIP）到手腕的比值判断伸直/弯曲：
 * 不受手掌远近、轻微歪斜影响，比捏合手势稳得多！
 */
function classifyHandGesture(lm, handSize) {
    const wrist = lm[0];
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / handSize;

    const fingerState = (pipIdx, tipIdx, minTipDist = 1.42) => {
        const dTip = dist(lm[tipIdx], wrist);
        const dPip = dist(lm[pipIdx], wrist);
        const extended = dTip > dPip * 1.13 && dTip > minTipDist;
        const curled = dTip < dPip * 1.10 || dTip < 1.38;
        return { extended, curled, dTip, dPip };
    };

    const index = fingerState(6, 8, 1.44);
    const middle = fingerState(10, 12, 1.46);
    const ring = fingerState(14, 16, 1.38);
    const pinky = fingerState(18, 20, 1.26);

    // ☝️ 比 1（竖食指）：仅食指明显伸直，其余三指不伸直（哪怕自然半弯也能轻松秒识别！）
    if (index.extended && !middle.extended && !ring.extended && !pinky.extended) {
        return 'POINT_ONE';
    }

    // ✌️ 比 2（比耶）：食指与中指伸直，无名指与小指未伸直
    if (index.extended && middle.extended && !ring.extended && !pinky.extended) {
        return 'VICTORY';
    }

    // 🖐️ 五指张开：四指同时明显伸展
    if (index.extended && middle.extended && ring.extended && pinky.extended) {
        return 'OPEN_PALM';
    }

    // ✊ 握拳：四指全部收拢
    if (index.curled && middle.curled && ring.curled && pinky.curled) {
        return 'FIST';
    }

    return 'NONE';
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
        wasPointing = false;
        candidateGesture = 'NONE';
        candidateFrames = 0;
        callbacks.onStatus('等待手部进入画面…');
        return;
    }

    const lm = result.landmarks[0];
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

    const rawGesture = classifyHandGesture(lm, handSize);
    drawSkeleton(ctx, lm, canvas.width, canvas.height, rawGesture === 'POINT_ONE');

    if (rawGesture === candidateGesture) {
        candidateFrames++;
    } else {
        candidateGesture = rawGesture;
        candidateFrames = 1;
    }

    // 连续 3 帧命中同一手势再触发，干脆利落不乱跳
    if (candidateFrames < 3) return;

    if (rawGesture !== 'POINT_ONE') {
        wasPointing = false;
    }

    if (rawGesture === 'VICTORY') {
        const now = performance.now();
        if (now - lastWeatherSwitchAt > 1800) {
            lastWeatherSwitchAt = now;
            callbacks.onCycleWeather();
        }
        callbacks.onStatus('✌️ 比 2 · 切换墨尔本一日四季');
    } else if (rawGesture === 'FIST') {
        if (STATE.mode !== 'TREE') callbacks.onModeChange('TREE');
        callbacks.onStatus('✊ 握拳 · 聚合成圣诞树');
    } else if (rawGesture === 'POINT_ONE') {
        const now = performance.now();
        if (STATE.mode !== 'FOCUS' || (!wasPointing && now - lastPointTriggerAt > 900)) {
            lastPointTriggerAt = now;
            wasPointing = true;
            callbacks.onModeChange('FOCUS');
        }
        callbacks.onStatus('☝️ 比 1 · 展示相册照片（放下再比 1 切下一张）');
    } else if (rawGesture === 'OPEN_PALM') {
        if (STATE.mode !== 'SCATTER') callbacks.onModeChange('SCATTER');
        callbacks.onStatus('🖐️ 张开 · 盛夏星云旋转');
    }
}

function drawSkeleton(ctx, lm, w, h, highlightIndex = false) {
    ctx.strokeStyle = 'rgba(255, 212, 112, 0.72)';
    ctx.lineWidth = 1.6;
    HAND_CONNECTIONS.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(lm[a].x * w, lm[a].y * h);
        ctx.lineTo(lm[b].x * w, lm[b].y * h);
        ctx.stroke();
    });

    lm.forEach((p, idx) => {
        const isHot = highlightIndex && idx === 8;
        ctx.fillStyle = isHot ? '#ffe066' : '#64b5a0';
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, isHot ? 5.2 : (idx % 4 === 0 ? 3.2 : 2.1), 0, Math.PI * 2);
        ctx.fill();
    });
}
