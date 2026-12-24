/**
 * 高定墨尔本三维明信片画廊 (Three Distinct Art Styles + 3D Flip + Gold Foil + Anti-Occlusion)
 *
 * 三种截然不同的艺术质感风格：
 * 1. 🎨 复古澳洲旅行海报风 (1930s Art Deco Travel Poster): Flinders St / Brighton / Yarra River
 * 2. 🌸 宫崎骏暖调水彩手绘风 (Warm Watercolor & Gouache): Flat White / Wattle & Koala / St Kilda Pier
 * 3. ✨ 孔版印刷胶片噪点风 (Risograph & 35mm Film Nocturne): Southern Cross / Commonwealth Star
 *
 * 交互与实体工艺升级：
 * - 棉纸凹凸颗粒 bumpMap + 金属烫金立体外框 + 顶部迷你 3D 金色挂夹
 * - 真正独立设计的「澳洲航空明信片背面」（袋鼠金合欢邮票 + MELBOURNE VIC 3000 邮戳 + 每张卡专属祝福语 + URL ?to=&msg= 朋友定制彩蛋）
 * - 点击展开的明信片或按钮可丝滑 3D 翻转 180° 查看背面祝福
 * - 鼠标在特写视图移动时触发 3D 视差微倾，烫金边随光线流动反光
 * - 专属柔光追光灯照亮特写卡片正反两面，无阴影死角
 */
import * as THREE from 'three';
import { CONFIG, STATE } from './config.js';
import { mainGroup, camera, scene } from './scene.js';
import { renderArtworkById } from './artworks.js';

export const photoCards = [];

const _invMatrix = new THREE.Matrix4();
const _camDir = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _worldFocusPos = new THREE.Vector3();
const _localTarget = new THREE.Vector3();
const _tmpScale = new THREE.Vector3();
const _axisCenter = new THREE.Vector3();
const _quatBase = new THREE.Quaternion();
const _quatFlip = new THREE.Quaternion();
const _quatTilt = new THREE.Quaternion();
const _eulerTilt = new THREE.Euler(0, 0, 0, 'YXZ');
const _upAxis = new THREE.Vector3(0, 1, 0);

let paperBumpTex = null;
let focusStudioLight = null;
let currentFlipAngle = 0;

export const ART_STYLES = {
    poster: {
        id: 'poster',
        badge: '🎨 复古旅行海报 · Art Deco Poster',
        paperTop: '#ebe0c9',
        paperBottom: '#ddd0b3',
        accent: '#c48b2c',
        textDark: '#231b12',
        textMuted: '#634f36',
    },
    watercolor: {
        id: 'watercolor',
        badge: '🌸 暖调水彩手绘 · Studio Watercolor',
        paperTop: '#f0eadc',
        paperBottom: '#e4dccb',
        accent: '#4a8c7a',
        textDark: '#26231d',
        textMuted: '#5e5b52',
    },
    riso: {
        id: 'riso',
        badge: '✨ 孔版印刷胶片 · Risograph 35mm',
        paperTop: '#e3dcd0',
        paperBottom: '#d2c9ba',
        accent: '#c85549',
        textDark: '#1b1d2b',
        textMuted: '#4e5063',
    },
};

const MELBOURNE_POSTCARDS = [
    {
        id: 'flinders',
        style: 'poster',
        image: 'assets/postcards/flinders.jpg',
        title: 'Flinders St Station',
        subtitle: '37.818°S · 弗林德斯车站与复古电车',
        stampCode: 'VIC 3000',
        backLines: [
            'Meet me under the clocks at twilight!',
            '在墨尔本 28°C 的盛夏晚风里，',
            '听着 35 路复古电车的叮叮铃声，',
            '把一份南半球的金色圣诞寄给你。',
        ],
    },
    {
        id: 'brighton',
        style: 'poster',
        image: 'assets/postcards/brighton.jpg',
        title: 'Brighton Bathing Boxes',
        subtitle: '布莱顿彩虹海滩小屋 · 仲夏圣诞',
        stampCode: 'VIC 3186',
        backLines: [
            'No snowballs here—just sunny waves!',
            '十二月的圣诞节不一定只有漫天飞雪，',
            '也可以是菲利普湾的蓝天、沙滩，',
            '和彩条小屋门上挂着的桉树花环。',
        ],
    },
    {
        id: 'yarra',
        style: 'poster',
        image: 'assets/postcards/yarra.jpg',
        title: 'Yarra River Twilight',
        subtitle: '雅拉河畔灯火 · 尤里卡与艺术中心',
        stampCode: 'VIC 3006',
        backLines: [
            'Gold reflections on the Yarra River.',
            '当尤里卡金顶和艺术中心尖塔同时亮起，',
            '河面碎成一整个夏夜的香槟星火，',
            '愿你新的一年如雅拉河畔般璀璨自由。',
        ],
    },
    {
        id: 'coffee',
        style: 'watercolor',
        image: 'assets/postcards/coffee.jpg',
        title: 'Melbourne Flat White',
        subtitle: '巷弄咖啡香 · 圣诞树拉花暖意',
        stampCode: 'VIC 3000',
        backLines: [
            'One Flat White, extra holiday warmth.',
            '墨尔本的灵魂藏在蓝石小巷的咖啡香里，',
            '愿这杯带着圣诞树拉花的 Flat White，',
            '替我陪你度过每一个松弛美好的清晨。',
        ],
    },
    {
        id: 'wattle',
        style: 'watercolor',
        image: 'assets/postcards/wattle.jpg',
        title: 'Golden Wattle & Koala',
        subtitle: '金合欢、银蓝桉树与树梢考拉',
        stampCode: 'VIC 3777',
        backLines: [
            'Warm hugs from eucalyptus treetops!',
            '把澳洲国花金合欢的明媚与银桉的清香，',
            '连同树梢打盹的小考拉一起打包寄出，',
            '愿你平安喜乐，日子松弛又闪光。',
        ],
    },
    {
        id: 'stkilda',
        style: 'watercolor',
        image: 'assets/postcards/stkilda.jpg',
        title: 'St Kilda Pier Sunset',
        subtitle: '圣基尔达海滨落日与归巢小企鹅',
        stampCode: 'VIC 3182',
        backLines: [
            'Coral skies & tiny penguins at dusk.',
            '夕阳沉入圣基尔达栈桥尽头的时候，',
            '归巢的小蓝企鹅正摇摇晃晃走过礁石，',
            '愿所有温柔与浪漫都如期向你奔赴。',
        ],
    },
    {
        id: 'crux',
        style: 'riso',
        image: 'assets/postcards/crux.jpg',
        title: 'Southern Cross · Crux',
        subtitle: '南十字星空下的仲夏守望',
        stampCode: '37.81° S',
        backLines: [
            'Guided by the Southern Cross tonight.',
            '抬起头就能在墨尔本夜空看见南十字星，',
            '哪怕相隔万里，我们仍在同一片星海下，',
            '祝你圣诞快乐，所念皆有回响。',
        ],
    },
    {
        id: 'greeting',
        style: 'riso',
        image: 'assets/postcards/greeting.jpg',
        title: 'Merry Summer Xmas',
        subtitle: '七角联邦星与蓝花楹圣诞花环',
        stampCode: 'MEL 2026',
        backLines: [
            'Season’s greetings from Down Under!',
            '愿七角联邦星的微光与盛夏的蓝花楹，',
            '点亮你 2026 年的圣诞夜与全新旅程。',
            'Merry Christmas from Melbourne! ✨',
        ],
    },
];

let hasUserUploaded = false;

export function buildMelbournePostcards() {
    paperBumpTex = createCottonPaperBumpTexture();

    // 柔和侧向金属高光灯，专门用来勾勒明信片 3D 烫金外框与小金夹的流动光泽，绝不照射纸面过曝
    focusStudioLight = new THREE.PointLight(0xffe7b8, 0.0, 18, 1.8);
    scene.add(focusStudioLight);

    const personal = STATE.personalization || {};

    MELBOURNE_POSTCARDS.forEach((item, index) => {
        const isHeroPersonalized = index === 0 && (personal.to || personal.msg);
        const customBackLines = isHeroPersonalized && personal.msg
            ? wrapMessageLines(personal.msg)
            : item.backLines;

        const frontTex = createPostcardFrontTexture(item, null);
        const backTex = createPostcardBackTexture(item, customBackLines, personal.to);

        addCardMeshes(frontTex, backTex, {
            id: item.id,
            title: item.title,
            subtitle: item.subtitle,
            style: item.style,
            styleBadge: ART_STYLES[item.style].badge,
            itemData: item,
        });
    });

    layoutPhotoCards();
}

/** 更新所有（尤其是第 1 张）明信片背面的专属好友名字与祝福语 */
export function refreshPersonalizationOnCards(toName, customMsg) {
    STATE.personalization = { to: toName || '', msg: customMsg || '' };
    photoCards.forEach((card, idx) => {
        if (!card.itemData) return;
        const lines = (idx === 0 && customMsg) ? wrapMessageLines(customMsg) : card.itemData.backLines;
        const newBack = createPostcardBackTexture(card.itemData, lines, toName);
        const oldTex = card.backMat.map;
        card.backMat.map = newBack;
        card.backMat.emissiveMap = newBack;
        card.backMat.needsUpdate = true;
        if (oldTex && oldTex !== newBack) oldTex.dispose();
    });
}

export function addUserPhotoFiles(files) {
    const valid = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (!valid.length) return 0;

    if (!hasUserUploaded) {
        hasUserUploaded = true;
        while (photoCards.length > 5) {
            const removed = photoCards.pop();
            mainGroup.remove(removed.mesh);
        }
    }

    const personal = STATE.personalization || {};

    valid.slice(0, 32).forEach((file) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const label = file.name.replace(/\.[^.]+$/, '').slice(0, 22) || 'Melbourne Memory';
            const customItem = {
                id: `user-${Date.now()}`,
                style: 'watercolor',
                title: label,
                subtitle: 'My Melbourne Christmas Memory',
                stampCode: 'VIC 3000',
                backLines: [
                    'Captured in the Southern Hemisphere.',
                    '把属于我们的墨尔本瞬间装进相框，',
                    '挂在这棵不会融化的盛夏圣诞树上。',
                    'Merry Christmas! 🎄☀️',
                ],
            };
            const frontTex = createPostcardFrontTexture(customItem, img, true);
            const backTex = createPostcardBackTexture(customItem, customItem.backLines, personal.to);
            URL.revokeObjectURL(url);
            addCardMeshes(frontTex, backTex, {
                id: customItem.id,
                title: customItem.title,
                subtitle: customItem.subtitle,
                style: 'watercolor',
                styleBadge: '📸 我的独家相片 · Film Polaroid',
                itemData: customItem,
            });
            layoutPhotoCards();
        };
        img.src = url;
    });

    return valid.length;
}

function addCardMeshes(frontTex, backTex, meta) {
    // 外层定位容器（负责空间移动与朝向镜头）
    const root = new THREE.Group();
    root.rotation.order = 'YXZ';

    // 内层卡片本体（负责 3D 翻面与鼠标微倾视差）
    const body = new THREE.Group();
    body.rotation.order = 'YXZ';
    root.add(body);

    const cardW = 2.08;
    const cardH = 2.60;
    const cardD = 0.055;

    // 立体香槟烫金外边框 (随鼠标微倾闪烁金属流光，克制自发光防过曝)
    const goldFrameMat = new THREE.MeshStandardMaterial({
        color: 0xd4a94e,
        metalness: 0.90,
        roughness: 0.22,
        envMapIntensity: 1.15,
        emissive: 0x2b1b05,
        emissiveIntensity: 0.14,
    });
    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(cardW, cardH, cardD), goldFrameMat);
    body.add(frameMesh);

    // 顶部精致 3D 小金夹挂环，增添实体文创挂件细节
    const clipGroup = new THREE.Group();
    clipGroup.position.set(0, cardH / 2 + 0.06, 0);
    const clipBar = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.12, 0.09), goldFrameMat);
    const clipRing = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.020, 8, 24), goldFrameMat);
    clipRing.position.y = 0.11;
    clipGroup.add(clipBar, clipRing);
    body.add(clipGroup);

    // 正面：哑光博物馆棉纸材质（严格把峰值亮度压在 Bloom 阈值 0.80 以下，任意角度零泛白过曝！）
    const faceGeo = new THREE.PlaneGeometry(cardW - 0.09, cardH - 0.09);
    const frontMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        color: 0x22201d,
        bumpMap: paperBumpTex,
        bumpScale: 0.008,
        roughness: 0.95,
        metalness: 0.0,
        envMapIntensity: 0.05,
        emissive: 0xffffff,
        emissiveMap: frontTex,
        emissiveIntensity: 0.68,
    });
    const frontMesh = new THREE.Mesh(faceGeo, frontMat);
    frontMesh.position.z = cardD / 2 + 0.004;
    body.add(frontMesh);

    // 背面：独立澳洲邮票/邮戳/手写祝福语页面（同样严格防 Bloom 泛白，正对镜头时每个字都像实体印刷般清晰！）
    const backMat = new THREE.MeshStandardMaterial({
        map: backTex,
        color: 0x22201d,
        bumpMap: paperBumpTex,
        bumpScale: 0.009,
        roughness: 0.96,
        metalness: 0.0,
        envMapIntensity: 0.05,
        emissive: 0xffffff,
        emissiveMap: backTex,
        emissiveIntensity: 0.66,
    });
    const backMesh = new THREE.Mesh(faceGeo, backMat);
    backMesh.position.z = -(cardD / 2 + 0.004);
    backMesh.rotation.y = Math.PI;
    body.add(backMesh);

    const card = {
        mesh: root,
        body,
        frontMat,
        backMat,
        posTree: new THREE.Vector3(),
        posScatter: new THREE.Vector3(),
        curPos: new THREE.Vector3(),
        baseScale: 0.86,
        phase: Math.random() * Math.PI * 2,
        ...meta,
    };

    root.traverse((child) => { child.userData.photoCard = card; });
    mainGroup.add(root);
    photoCards.push(card);
    return card;
}

export function layoutPhotoCards() {
    const n = photoCards.length;
    if (!n) return;

    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius;
    const loops = Math.max(2, Math.min(3.2, n / 4));

    photoCards.forEach((card, i) => {
        const frac = (i + 0.5) / n;
        const t = 0.16 + frac * 0.64;
        const y = t * (h - 1.0) - (h - 1.0) / 2 + 0.55;
        // 放置在立体松枝最外层梢端之外，确保拍立得永不被松枝穿模
        const r = baseR * 0.94 * Math.pow(1.0 - t, 0.90) + 1.38;
        const angle = frac * Math.PI * 2 * loops + 0.45;

        card.posTree.set(Math.cos(angle) * r, y, Math.sin(angle) * r);

        const sr = 14.5 + (i % 3) * 3.8;
        const sa = (i / n) * Math.PI * 2 + 0.3;
        const sy = ((i % 4) - 1.5) * 3.4;
        card.posScatter.set(Math.cos(sa) * sr, sy, Math.sin(sa) * sr);

        if (card.curPos.lengthSq() < 0.001) {
            card.curPos.copy(card.posTree);
            card.mesh.position.copy(card.curPos);
        }
    });
}

export function getCardIndex(mesh) {
    return photoCards.findIndex((c) => c.mesh === mesh);
}

export function pickCardByOffset(currentMesh, delta = 1) {
    if (!photoCards.length) return null;
    const idx = getCardIndex(currentMesh);
    if (idx < 0) return photoCards[0];
    const nextIdx = (idx + delta + photoCards.length) % photoCards.length;
    return photoCards[nextIdx];
}

export function pickRandomCard(excludeMesh = null) {
    if (!photoCards.length) return null;
    if (photoCards.length === 1) return photoCards[0];
    const pool = photoCards.filter((c) => c.mesh !== excludeMesh);
    return pool[Math.floor(Math.random() * pool.length)] || photoCards[0];
}

export function updateMelbournePostcards(dt, elapsed) {
    const mode = STATE.mode;
    const focusMesh = STATE.focusTarget;

    mainGroup.updateMatrixWorld();
    camera.getWorldDirection(_camDir);
    _camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    // 精准居中：整张明信片（从顶部金夹到底部标题与火漆印）在顶部标题与底部工具栏之间留有优雅边距
    _worldFocusPos
        .copy(camera.position)
        .addScaledVector(_camDir, 11.6)
        .addScaledVector(_camUp, 0.56);
    _invMatrix.copy(mainGroup.matrixWorld).invert();
    _localTarget.copy(_worldFocusPos).applyMatrix4(_invMatrix);

    // 极其克制的侧向微光，仅勾勒烫金边框与小金夹光泽，绝不溢出光斑
    if (focusStudioLight) {
        focusStudioLight.position
            .copy(_worldFocusPos)
            .addScaledVector(_camDir, -3.2)
            .addScaledVector(_camUp, 3.2);
        focusStudioLight.intensity = THREE.MathUtils.lerp(
            focusStudioLight.intensity,
            mode === 'FOCUS' ? 0.30 : 0.0,
            1 - Math.exp(-6.0 * dt)
        );
    }

    // 平滑 3D 翻面角 (0 = 正面插画, PI = 澳洲明信片祝福背面)
    const targetFlip = (mode === 'FOCUS' && STATE.cardFlipped) ? Math.PI : 0;
    currentFlipAngle = THREE.MathUtils.lerp(currentFlipAngle, targetFlip, 1 - Math.exp(-8.5 * dt));

    const kSlow = 1 - Math.exp(-3.4 * dt);
    const kFast = 1 - Math.exp(-9.2 * dt);

    for (let i = 0; i < photoCards.length; i++) {
        const c = photoCards[i];
        const isFocused = mode === 'FOCUS' && c.mesh === focusMesh;

        let targetPos;
        if (isFocused) {
            targetPos = _localTarget;
        } else if (mode === 'TREE') {
            targetPos = c.posTree;
        } else {
            targetPos = c.posScatter;
        }

        c.curPos.lerp(targetPos, isFocused ? kFast : kSlow);
        c.mesh.position.copy(c.curPos);

        if (!isFocused && mode !== 'TREE') {
            c.mesh.position.y += Math.sin(elapsed * 1.4 + c.phase) * 0.2;
        }

        // 外层容器严格使用 lookAt + rotateZ 保持永远端正朝上
        c.mesh.up.set(0, 1, 0);
        if (isFocused) {
            c.mesh.lookAt(camera.position);

            // 内层卡片叠加 180° 翻面 + 鼠标微倾斜视差（让烫金边框闪烁流光）
            const tiltX = -(STATE.pointerTilt?.y || 0) * 0.16;
            const tiltY = (STATE.pointerTilt?.x || 0) * 0.22;
            const idleFloat = Math.sin(elapsed * 1.6) * 0.025;

            _quatFlip.setFromAxisAngle(_upAxis, currentFlipAngle);
            _eulerTilt.set(tiltX + idleFloat, tiltY, 0, 'YXZ');
            _quatTilt.setFromEuler(_eulerTilt);
            _quatBase.copy(_quatTilt).multiply(_quatFlip);
            c.body.quaternion.slerp(_quatBase, 1 - Math.exp(-10 * dt));
        } else {
            // 非聚焦卡片丝滑归正到正面
            c.body.quaternion.slerp(_quatBase.identity(), kSlow);

            if (mode === 'TREE') {
                _axisCenter.set(0, c.mesh.position.y, 0).applyMatrix4(mainGroup.matrixWorld);
                c.mesh.lookAt(_axisCenter);
                c.mesh.rotateY(Math.PI);
                c.mesh.rotateZ(Math.sin(elapsed * 1.1 + c.phase) * 0.06);
            } else {
                c.mesh.lookAt(camera.position);
                c.mesh.rotateZ(Math.sin(elapsed * 0.9 + c.phase) * 0.08);
            }
        }

        // 特写模式下，主角尺寸优雅贴合画幅，上下留白通透，其他卡片轻柔退居远景
        const dstScale = isFocused
            ? 1.66
            : mode === 'SCATTER'
                ? c.baseScale * 1.24
                : mode === 'FOCUS'
                    ? c.baseScale * 0.40
                    : c.baseScale;

        _tmpScale.setScalar(dstScale);
        c.mesh.scale.lerp(_tmpScale, isFocused ? kFast : kSlow);
    }
}

/* ==================== 高定三风格正面 & 澳洲明信片背面 Canvas 合成 ==================== */

function createPostcardFrontTexture(item, img, applyFilmFilter = false) {
    const W = 640;
    const H = 800;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const style = ART_STYLES[item.style] || ART_STYLES.watercolor;

    // 1. 风格化高级相纸底色
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, style.paperTop);
    bgGrad.addColorStop(1, style.paperBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 细腻水彩/棉纸纤维微粒
    drawFinePaperGrain(ctx, W, H, item.style === 'riso' ? 0.055 : 0.032);

    // 画芯内框尺寸
    const px = 38;
    const py = 40;
    const pw = W - 76;
    const ph = 576;

    // 柔和内嵌画芯阴影（营造博物馆装裱卡纸层次）
    ctx.save();
    ctx.shadowColor = 'rgba(20, 15, 10, 0.25)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#181e2c';
    ctx.fillRect(px, py, pw, ph);
    ctx.restore();

    // 2. 绘制艺术插画或用户照片
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();

    if (img) {
        const imgRatio = img.width / img.height;
        const boxRatio = pw / ph;
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (imgRatio > boxRatio) {
            sw = img.height * boxRatio;
            sx = (img.width - sw) / 2;
        } else {
            sh = img.width / boxRatio;
            sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, px, py, pw, ph);

        // 用户上传照片自动叠一层墨尔本盛夏暖调胶片柔光与微暗角
        if (applyFilmFilter) {
            const warmWash = ctx.createLinearGradient(px, py, px, py + ph);
            warmWash.addColorStop(0, 'rgba(255, 212, 130, 0.08)');
            warmWash.addColorStop(1, 'rgba(30, 18, 45, 0.14)');
            ctx.fillStyle = warmWash;
            ctx.fillRect(px, py, pw, ph);
        }

        // 微妙胶片四角压暗，增强画芯纵深感
        const vig = ctx.createRadialGradient(
            px + pw / 2, py + ph / 2, pw * 0.34,
            px + pw / 2, py + ph / 2, pw * 0.85
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(12, 10, 22, 0.24)');
        ctx.fillStyle = vig;
        ctx.fillRect(px, py, pw, ph);
    } else {
        // 使用三风格精绘艺术引擎直接绘制高分辨率插画
        renderArtworkById(item.id, ctx, px, py, pw, ph);
    }
    ctx.restore();

    // 3. 按三种艺术风格绘制差异化边框装饰
    if (item.style === 'poster') {
        // Art Deco 复古海报双金线 + 四角装饰角花
        ctx.strokeStyle = '#b88628';
        ctx.lineWidth = 3;
        ctx.strokeRect(px - 6, py - 6, pw + 12, ph + 12);
        ctx.strokeStyle = 'rgba(184, 134, 40, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(18, 18, W - 36, H - 36);
        drawArtDecoCorners(ctx, 18, 18, W - 36, H - 36, '#b88628');
    } else if (item.style === 'watercolor') {
        // 手绘水彩细压痕内框 + 柔和松绿点缀线
        ctx.strokeStyle = 'rgba(74, 140, 122, 0.42)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px - 2, py - 2, pw + 4, ph + 4);
        ctx.strokeStyle = 'rgba(180, 154, 110, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(20, 20, W - 40, H - 40);
    } else {
        // Risograph 孔版印刷裁切套准十字标 + 珊瑚金细线
        ctx.strokeStyle = 'rgba(200, 85, 73, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(px - 4, py - 4, pw + 8, ph + 8);
        drawRisoRegistrationMarks(ctx, W, H, '#9c4c45');
    }

    // 4. 底部高雅编辑排版（风格标 + 标题 + 中文副标题）
    ctx.textAlign = 'center';

    // 小号风格标签
    ctx.fillStyle = style.accent;
    ctx.font = '600 16px "Inter", sans-serif';
    const styleLabel = item.style === 'poster'
        ? 'VINTAGE TRAVEL POSTER · MELBOURNE'
        : item.style === 'watercolor'
            ? 'HAND-PAINTED WATERCOLOR · MELBOURNE'
            : 'RISOGRAPH 35MM PRINT · MELBOURNE';
    ctx.fillText(styleLabel, W / 2, 656);

    // 主标题
    ctx.fillStyle = style.textDark;
    ctx.font = '700 36px Georgia, "Noto Serif SC", serif';
    ctx.fillText(item.title, W / 2, 704);

    // 副标题
    ctx.fillStyle = style.textMuted;
    ctx.font = '500 21px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(item.subtitle, W / 2, 744);

    // 右下角微小翻转提示印章
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(110, 88, 56, 0.65)';
    ctx.font = '500 14px "Inter", sans-serif';
    ctx.fillText('↻ CLICK TO FLIP', W - 36, 774);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

/** 独立背面：澳洲圣诞航空明信片（邮票 + 波浪邮戳 + 手写体祝福 + 专属收件人） */
function createPostcardBackTexture(item, messageLines, recipientName = '') {
    const W = 640;
    const H = 800;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // 复古象牙棉纸背面
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#eee5d2');
    bg.addColorStop(1, '#dfd2b8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    drawFinePaperGrain(ctx, W, H, 0.04);

    // 外框复古航空红蓝条纹细装饰边
    ctx.strokeStyle = 'rgba(165, 128, 62, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // 顶部标题栏
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8b6a38';
    ctx.font = '700 18px Georgia, serif';
    ctx.fillText('AUSTRALIA AIR MAIL · POST CARD', 48, 66);

    ctx.fillStyle = '#3c6e5f';
    ctx.font = '600 15px "Inter", sans-serif';
    ctx.fillText(`MELBOURNE SUMMER CHRISTMAS · ${item.stampCode || 'VIC 3000'}`, 48, 92);

    // 右上角复古齿孔澳洲邮票（金合欢与七角星）
    drawAustraliaStamp(ctx, W - 166, 44, 118, 144);

    // 跨邮票的圆形黑色/古铜墨尔本邮戳与波浪线
    drawMelbournePostmark(ctx, W - 196, 134);

    // 顶部与祝福区分隔细金线
    ctx.strokeStyle = 'rgba(140, 108, 56, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(48, 212);
    ctx.lineTo(W - 48, 212);
    ctx.stroke();

    // 收件人抬头
    const displayRecipient = recipientName ? `Dear ${recipientName},` : 'Dear Friend,';
    ctx.fillStyle = '#241c13';
    ctx.font = 'italic 700 32px Georgia, "Noto Serif SC", serif';
    ctx.fillText(displayRecipient, 52, 272);

    // 暖心祝福正文（配淡雅信纸横格线）
    const startY = 334;
    const lineGap = 54;
    const lines = (messageLines || []).slice(0, 5);
    for (let i = 0; i < 5; i++) {
        const ly = startY + i * lineGap;
        ctx.strokeStyle = 'rgba(145, 118, 76, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(52, ly + 12);
        ctx.lineTo(W - 52, ly + 12);
        ctx.stroke();

        if (lines[i]) {
            ctx.fillStyle = i === 0 ? '#3c6b5c' : '#2c241b';
            ctx.font = i === 0
                ? 'italic 600 23px Georgia, serif'
                : '500 24px "Noto Serif SC", "PingFang SC", Georgia, serif';
            ctx.fillText(lines[i], 56, ly);
        }
    }

    // 底部明信片落款 + 火漆七角联邦星印记
    ctx.strokeStyle = 'rgba(140, 108, 56, 0.35)';
    ctx.beginPath();
    ctx.moveTo(48, 634);
    ctx.lineTo(W - 48, 634);
    ctx.stroke();

    // 左下：卡片出处与风格收藏章
    ctx.fillStyle = '#735b3a';
    ctx.font = '600 18px Georgia, serif';
    ctx.fillText(item.title, 52, 678);
    ctx.fillStyle = '#4e6f64';
    ctx.font = '500 16px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(ART_STYLES[item.style]?.badge || 'Melbourne Keepsake', 52, 708);
    ctx.fillStyle = '#8d7a5e';
    ctx.font = '400 15px monospace';
    ctx.fillText('37.8136° S, 144.9631° E · 25 DEC 2026', 52, 738);

    // 右下：复古金色七角星火漆蜡印
    drawWaxSeal(ctx, W - 102, 700, 42);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

function drawAustraliaStamp(ctx, x, y, w, h) {
    ctx.save();
    // 锯齿邮票白边
    ctx.fillStyle = '#f6f1e6';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#e6dac3';
    for (let px = x + 6; px < x + w; px += 12) {
        ctx.beginPath();
        ctx.arc(px, y, 3.2, 0, Math.PI * 2);
        ctx.arc(px, y + h, 3.2, 0, Math.PI * 2);
        ctx.fill();
    }
    for (let py = y + 6; py < y + h; py += 12) {
        ctx.beginPath();
        ctx.arc(x, py, 3.2, 0, Math.PI * 2);
        ctx.arc(x + w, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
    }

    // 邮票深桉树绿票面
    ctx.fillStyle = '#185446';
    ctx.fillRect(x + 9, y + 9, w - 18, h - 18);

    // 票面七角金星
    ctx.fillStyle = '#ffd257';
    ctx.beginPath();
    const cx = x + w / 2, cy = y + h * 0.48;
    for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7 - Math.PI / 2;
        const r = i % 2 === 0 ? 24 : 10;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff3cf';
    ctx.textAlign = 'center';
    ctx.font = '700 12px sans-serif';
    ctx.fillText('AUSTRALIA', cx, y + 28);
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText('$1.50', cx, y + h - 18);
    ctx.restore();
}

function drawMelbournePostmark(ctx, cx, cy) {
    ctx.save();
    ctx.strokeStyle = 'rgba(72, 54, 38, 0.52)';
    ctx.fillStyle = 'rgba(72, 54, 38, 0.58)';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 31, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '700 11px monospace';
    ctx.fillText('MELBOURNE', cx, cy - 8);
    ctx.font = '700 12px monospace';
    ctx.fillText('25 DEC 26', cx, cy + 7);
    ctx.font = '600 10px monospace';
    ctx.fillText('VIC 3000', cx, cy + 20);

    // 波浪盖销线
    for (let row = -1; row <= 1; row++) {
        ctx.beginPath();
        const y0 = cy + row * 12;
        for (let dx = 42; dx <= 122; dx += 6) {
            const wy = y0 + Math.sin(dx * 0.25) * 3.5;
            if (dx === 42) ctx.moveTo(cx + dx, wy);
            else ctx.lineTo(cx + dx, wy);
        }
        ctx.stroke();
    }
    ctx.restore();
}

function drawWaxSeal(ctx, cx, cy, r) {
    ctx.save();
    const grad = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, r);
    grad.addColorStop(0, '#c84b3c');
    grad.addColorStop(0.75, '#8f251e');
    grad.addColorStop(1, '#5e1410');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 212, 112, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 7, 0, Math.PI * 2);
    ctx.stroke();

    // 浮雕七角金星
    ctx.fillStyle = '#f6cc68';
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7 - Math.PI / 2;
        const rr = i % 2 === 0 ? 18 : 8;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        else ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawArtDecoCorners(ctx, x, y, w, h, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    const s = 18;
    const corners = [
        [x, y, 1, 1],
        [x + w, y, -1, 1],
        [x, y + h, 1, -1],
        [x + w, y + h, -1, -1],
    ];
    corners.forEach(([cx, cy, sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy + sy * s);
        ctx.lineTo(cx + sx * s, cy + sy * s);
        ctx.lineTo(cx + sx * s, cy);
        ctx.stroke();
    });
    ctx.restore();
}

function drawRisoRegistrationMarks(ctx, W, H, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    const pts = [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]];
    pts.forEach(([x, y]) => {
        ctx.beginPath();
        ctx.moveTo(x - 7, y);
        ctx.lineTo(x + 7, y);
        ctx.moveTo(x, y - 7);
        ctx.lineTo(x, y + 7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx.stroke();
    });
    ctx.restore();
}

function drawFinePaperGrain(ctx, W, H, alpha) {
    ctx.save();
    ctx.fillStyle = `rgba(75, 58, 36, ${alpha})`;
    for (let i = 0; i < 2400; i++) {
        const gx = (i * 197.3) % W;
        const gy = (i * 353.7) % H;
        ctx.fillRect(gx, gy, 1.5, 1.5);
    }
    ctx.restore();
}

/** 棉纸微凹凸 bumpMap（让卡片在斜光下呈现实体水彩纸纤维质感） */
function createCottonPaperBumpTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const imgData = ctx.createImageData(size, size);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
        const v = 115 + Math.floor(Math.random() * 48);
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 4);
    return tex;
}

function wrapMessageLines(text) {
    const clean = String(text).trim();
    if (!clean) return [];
    const out = ['A special holiday note from Melbourne:'];
    const rawLines = clean.split(/\r?\n/);
    const noLineStart = /^[，。！？、；：!?,.;:）】》」]/;
    rawLines.forEach((seg) => {
        const chars = [...seg];
        let cur = '';
        for (let i = 0; i < chars.length; i++) {
            cur += chars[i];
            const lenWeight = [...cur].reduce((acc, c) => acc + (c.charCodeAt(0) > 127 ? 1 : 0.55), 0);
            const nextCh = chars[i + 1] || '';
            if (lenWeight >= 19.0 && !noLineStart.test(nextCh)) {
                out.push(cur);
                cur = '';
            }
        }
        if (cur) out.push(cur);
    });
    return out.slice(0, 5);
}
