/**
 * 墨尔本三版本可切换 3D 互动圣诞树引擎 — 方向 C 高阶材质重构版（彻底 0 穿模！）
 *
 * 【按款式各取所长】
 * 1. city      — 🏙️ 墨尔本城市地标树 (灵感源自圣保罗大教堂 / City Square 实拍图)
 *                真实 14 层雕刻松枝波浪立体树冠 + 550 簇实体 3D 松针枝叶 (depthWrite: true，彻底零穿模！)
 *                + 温暖香槟针灯 + 双层镂空金属金星 + 红丝绒蝴蝶结 + 澳网网球 + AFL 橄榄球 + 蓝白路牌 + 迷你地标。
 *                散开成星云时，实体松树优雅隐退，只留下璀璨挂饰与纯净金色星尘，绝不糊在建筑上！
 *
 * 2. langham   — 🌸 朗廷粉金玫瑰树 (灵感源自 The Langham Melbourne 实拍图)
 *                真实 14 层立体深绿松枝树冠 + 暖金微灯 + 腮红粉丝带大蝴蝶结顶饰 + 3D 腮红粉牡丹玫瑰
 *                + 香槟金圣诞星花 + 珠光白/星钻银/玫瑰金球饰 + 清晰干净的粉色大理石圆毯（0 绿点溢出！）。
 *
 * 3. botanical — 🌿 南半球盛夏桉树金合欢树 (保留 GitHub 粒子星河浪漫风，深度升级防穿模)
 *                深邃墨绿立体内胆阻挡背面透穿 + 极细晶莹微光桉树/金合欢/蓝花楹星尘粒子（严格收束于挂饰内侧，
 *                散开时化作通透璀璨的南半球星河，彻底告别粗糙绿噪点！）。
 */
import * as THREE from 'three';
import { CONFIG, STATE } from './config.js';
import { mainGroup, camera } from './scene.js';

let activeQuality = null;
let treeRoot = null;

// 实体立体树身容器（city / langham 为精雕多层松枝；botanical 为深翠防透穿内胆）
let solidBodyGroup = null;
let canopyMaterial = null;
let sparkleMaterial = null;
let ribbonMaterial = null;
let topperGroup = null;
let topperBillboard = null;
let topperSpinner = null;
let baseCarpetMesh = null;

let morphValue = 0;
let focusDim = 0;

const ornaments = [];
const instancedMeshes = [];
const bespokeCharms = [];

const _dummy = new THREE.Object3D();
const _camDir = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _focusCenterWorld = new THREE.Vector3();
const _invMainMatrix = new THREE.Matrix4();
const _worldPos = new THREE.Vector3();
const _toPt = new THREE.Vector3();
const _closest = new THREE.Vector3();
const _perp = new THREE.Vector3();
const _renderLocalPos = new THREE.Vector3();
const _axisCenter = new THREE.Vector3();

const ANTI_OCCLUSION_GLSL = `
    uniform float uFocusDim;
    uniform vec3 uCamPos;
    uniform vec3 uFocusCenter;

    vec3 applyFocusClearanceWorld(vec3 localPos) {
        vec3 wp = (modelMatrix * vec4(localPos, 1.0)).xyz;
        if (uFocusDim < 0.005) return wp;

        vec3 rayDir = normalize(uFocusCenter - uCamPos);
        vec3 toPt = wp - uCamPos;
        float proj = dot(toPt, rayDir);

        if (proj > -2.0 && proj < 34.0) {
            vec3 closest = uCamPos + rayDir * max(proj, 0.0);
            vec3 perp = wp - closest;
            float perpLen = length(perp);
            float clearRadius = 9.4;

            if (perpLen < clearRadius) {
                vec3 dirOut = perpLen > 0.001 ? (perp / perpLen) : normalize(vec3(0.7, 0.5, 0.2));
                float pushStrength = smoothstep(clearRadius, 0.0, perpLen) * uFocusDim;
                wp += dirOut * (pushStrength * 11.8);
            }
            if (proj < 14.8) {
                wp += rayDir * ((14.8 - proj) * 1.18 * uFocusDim);
            }
        }
        return wp;
    }
`;

export function buildMelbourneTree(quality, styleId = STATE.treeStyle) {
    activeQuality = quality;
    rebuildMelbourneTree(styleId, false);
}

export function rebuildMelbourneTree(styleId, withMorphEntrance = true) {
    clearCurrentTree();

    STATE.treeStyle = styleId;
    treeRoot = new THREE.Group();
    mainGroup.add(treeRoot);

    const q = activeQuality || CONFIG.quality.high;

    if (styleId === 'city') {
        buildCityLandmarkTree(q);
    } else if (styleId === 'langham') {
        buildLanghamBlushTree(q);
    } else {
        buildBotanicalWattleTree(q);
    }

    if (withMorphEntrance && STATE.mode === 'TREE') {
        morphValue = 0.52;
        ornaments.forEach((o) => o.curPos.lerp(o.posScatter, 0.42));
        bespokeCharms.forEach((c) => c.curPos.lerp(c.posScatter, 0.42));
    }
}

function clearCurrentTree() {
    if (treeRoot) {
        treeRoot.traverse((obj) => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
                else obj.material.dispose();
            }
        });
        mainGroup.remove(treeRoot);
        treeRoot = null;
    }
    solidBodyGroup = null;
    canopyMaterial = null;
    sparkleMaterial = null;
    ribbonMaterial = null;
    topperGroup = null;
    topperBillboard = null;
    topperSpinner = null;
    baseCarpetMesh = null;
    ornaments.length = 0;
    instancedMeshes.length = 0;
    bespokeCharms.length = 0;
}

/** 精确的树身外轮廓半径函数（保证所有挂饰严格贴合松枝外表面、绝不穿模！） */
function getConeSurfaceRadius(t) {
    const baseR = CONFIG.tree.baseRadius * 0.94;
    return Math.max(baseR * Math.pow(1.0 - t, 0.90), 0.35);
}

/* =========================================================================
 * 方向 A 核心：真实 3D 雕刻层叠松枝实体树冠（用于 墨尔本地标树 & 朗廷粉金玫瑰树）
 * ========================================================================= */

function createSculptedPineTreeBody(tone = 'city') {
    solidBodyGroup = new THREE.Group();
    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius * 0.92;

    const pineAlbedo = createPineNeedleTexture(tone);
    const pineBump = createPineNeedleBumpTexture();

    // 主松枝层材质（真实深松绿 + 细微松针漫反射与凹凸纹理，100% 深度遮挡、零透穿）
    const boughMat = new THREE.MeshStandardMaterial({
        color: tone === 'langham' ? 0x163d28 : 0x134a31,
        map: pineAlbedo,
        bumpMap: pineBump,
        bumpScale: 0.16,
        roughness: 0.86,
        metalness: 0.04,
        emissive: tone === 'langham' ? 0x05140b : 0x041a10,
        emissiveIntensity: 0.38,
    });

    const frondMat = new THREE.MeshStandardMaterial({
        color: tone === 'langham' ? 0x1d4f34 : 0x1a5c3d,
        map: pineAlbedo,
        roughness: 0.84,
        metalness: 0.04,
        emissive: 0x051c10,
        emissiveIntensity: 0.36,
    });

    // 底部稳重暗木树干（藏在底层松枝内，与地毯/地面自然衔接）
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 1.05, 2.2, 12),
        new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.92 })
    );
    trunk.position.y = -h / 2 + 0.8;
    solidBodyGroup.add(trunk);

    // 1. 14 层自然层叠、带径向枝叶波浪起伏的 3D 实体松枝裙层
    const tiers = 14;
    for (let i = 0; i < tiers; i++) {
        const frac = i / tiers;
        const yBottom = -h / 2 + 0.65 + frac * (h - 1.1);
        const tierH = (h / tiers) * 1.95;
        const rBottom = Math.max(baseR * Math.pow(1.0 - frac * 0.94, 0.90), 0.55);
        const rTop = Math.max(rBottom * 0.22, 0.08);

        const geo = new THREE.ConeGeometry(rBottom, tierH, 28, 3, false);
        // 给底部边缘施加自然松枝垂坠与簇状波浪起伏，彻底摆脱几何圆锥僵硬感！
        const pos = geo.attributes.position;
        const lobes = 9 + (i % 4) * 2;
        const phase = i * 1.37;
        for (let v = 0; v < pos.count; v++) {
            const vx = pos.getX(v);
            const vy = pos.getY(v);
            const vz = pos.getZ(v);
            const rad = Math.hypot(vx, vz);
            if (rad > 0.05) {
                const ang = Math.atan2(vz, vx);
                const lowerFactor = THREE.MathUtils.clamp((tierH * 0.5 - vy) / tierH, 0, 1);
                const wave = 1.0 + (0.095 * Math.sin(ang * lobes + phase) + 0.045 * Math.cos(ang * (lobes * 2) - phase)) * lowerFactor;
                const droop = -0.24 * lowerFactor * (0.5 + 0.5 * Math.sin(ang * lobes + phase));
                pos.setXYZ(v, vx * wave, vy + droop, vz * wave);
            }
        }
        geo.computeVertexNormals();

        const mesh = new THREE.Mesh(geo, boughMat);
        mesh.position.y = yBottom + tierH * 0.42;
        mesh.rotation.y = i * 0.48;
        solidBodyGroup.add(mesh);
    }

    // 2. 520 簇立体松针枝梢 (InstancedMesh 实体不透明枝梢，赋予树身真实蓬松毛茸茸松树剪影！)
    const frondGeo = new THREE.ConeGeometry(0.46, 1.38, 5);
    frondGeo.rotateX(Math.PI * 0.56); // 微微斜向下垂的真实松枝倾角
    const frondCount = 520;
    const frondInst = new THREE.InstancedMesh(frondGeo, frondMat, frondCount);
    const tmpObj = new THREE.Object3D();

    for (let i = 0; i < frondCount; i++) {
        const u = (i + 0.5) / frondCount;
        const t = 0.04 + (1.0 - Math.pow(1.0 - u, 0.58)) * 0.90;
        const y = t * (h - 1.1) - h / 2 + 0.85;
        const r = Math.max(baseR * Math.pow(1.0 - t * 0.94, 0.90), 0.35) * 0.88;
        const ang = i * 2.3999632 + (i % 5) * 0.14;

        tmpObj.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
        tmpObj.lookAt(0, y + 0.6, 0);
        tmpObj.rotateY(Math.PI);
        const sc = (0.72 + (1.0 - t) * 0.65) * (0.85 + ((i * 19) % 10) * 0.03);
        tmpObj.scale.set(sc, sc * 0.72, sc);
        tmpObj.updateMatrix();
        frondInst.setMatrixAt(i, tmpObj.matrix);
    }
    frondInst.instanceMatrix.needsUpdate = true;
    solidBodyGroup.add(frondInst);

    treeRoot.add(solidBodyGroup);
}

/* =========================================================================
 * 方向 B 核心：精致发光微光星尘 + 深翠防透穿内胆（用于 桉树金合欢树）
 * ========================================================================= */

function createBotanicalOcclusionCore() {
    solidBodyGroup = new THREE.Group();
    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius * 0.76;

    // 树心深邃墨绿丝绒锥体（完全位于挂饰与粒子内侧，阻挡背面粒子穿帮并增强立体纵深）
    const coreGeo = new THREE.ConeGeometry(baseR, h - 1.2, 24, 1);
    const coreMat = new THREE.MeshStandardMaterial({
        color: 0x05241c,
        roughness: 0.92,
        metalness: 0.08,
        emissive: 0x041f18,
        emissiveIntensity: 0.45,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = 0.2;
    solidBodyGroup.add(coreMesh);
    treeRoot.add(solidBodyGroup);
}

/** 极细晶莹的发光桉树星尘（AdditiveBlending 微光，严格收束在挂饰内侧，散开时纯净梦幻绝不糊建筑！） */
function createFineBotanicalStardust(count) {
    const posTree = new Float32Array(count * 3);
    const posScatter = new Float32Array(count * 3);
    const colTree = new Float32Array(count * 3);
    const colScatter = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const h = CONFIG.tree.height - 1.0;
    const baseR = CONFIG.tree.baseRadius * 0.90; // 严格小于挂饰半径，0 遮挡挂饰！

    const treePalette = [
        new THREE.Color(0x1f8069),
        new THREE.Color(0x47b59a),
        new THREE.Color(0x7be0c6),
        new THREE.Color(0xffd24c),
        new THREE.Color(0xb497ff),
    ];
    const scatterPalette = [
        new THREE.Color(0xffdf80), // 星云态自动转为纯净香槟金 / 淡银蓝 / 蓝花楹星辉，绝不产生绿噪点！
        new THREE.Color(0x9be8d8),
        new THREE.Color(0xc2a8ff),
        new THREE.Color(0xffeec2),
    ];

    for (let i = 0; i < count; i++) {
        const u = Math.random();
        const t = 1.0 - Math.pow(1.0 - u, 0.58);
        const y = t * h - h / 2 + 0.4;
        const tierWave = 1.0 + 0.09 * Math.sin(t * Math.PI * 14.0);
        const coneR = baseR * Math.pow(1.0 - t, 0.92) * tierWave;
        const r = Math.max(coneR * (0.84 + Math.random() * 0.14), 0.2);
        const angle = Math.random() * Math.PI * 2;

        posTree[i * 3] = Math.cos(angle) * r;
        posTree[i * 3 + 1] = y;
        posTree[i * 3 + 2] = Math.sin(angle) * r;

        const galR = 11 + Math.pow(Math.random(), 0.72) * 24;
        const armAngle = (i % 3) * ((Math.PI * 2) / 3) + galR * 0.16 + (Math.random() - 0.5) * 1.4;
        posScatter[i * 3] = Math.cos(armAngle) * galR;
        posScatter[i * 3 + 1] = (Math.random() - 0.5) * 19;
        posScatter[i * 3 + 2] = Math.sin(armAngle) * galR;

        const cT = treePalette[i % treePalette.length];
        colTree[i * 3] = cT.r;
        colTree[i * 3 + 1] = cT.g;
        colTree[i * 3 + 2] = cT.b;

        const cS = scatterPalette[i % scatterPalette.length];
        colScatter[i * 3] = cS.r;
        colScatter[i * 3 + 1] = cS.g;
        colScatter[i * 3 + 2] = cS.b;

        sizes[i] = 0.55 + Math.random() * 0.85;
        phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posTree, 3));
    geo.setAttribute('aPosTree', new THREE.BufferAttribute(posTree, 3));
    geo.setAttribute('aPosScatter', new THREE.BufferAttribute(posScatter, 3));
    geo.setAttribute('aColTree', new THREE.BufferAttribute(colTree, 3));
    geo.setAttribute('aColScatter', new THREE.BufferAttribute(colScatter, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    canopyMaterial = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
            uTime: { value: 0 },
            uMorph: { value: 0 },
            uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
            uFocusDim: { value: 0 },
            uCamPos: { value: new THREE.Vector3() },
            uFocusCenter: { value: new THREE.Vector3() },
        },
        vertexShader: `
            attribute vec3 aPosTree;
            attribute vec3 aPosScatter;
            attribute vec3 aColTree;
            attribute vec3 aColScatter;
            attribute float aSize;
            attribute float aPhase;
            uniform float uTime;
            uniform float uMorph;
            uniform float uPixelRatio;
            varying vec3 vColor;
            varying float vAlpha;
            ${ANTI_OCCLUSION_GLSL}

            void main() {
                float m = smoothstep(0.0, 1.0, uMorph);
                vColor = mix(aColTree, aColScatter, m);

                vec3 treeP = aPosTree;
                treeP.x += sin(uTime * 1.1 + treeP.y * 0.35 + aPhase) * 0.04 * (1.0 - m);

                vec3 scatP = aPosScatter;
                float ang = uTime * 0.11 * m;
                float cs = cos(ang), sn = sin(ang);
                scatP.xz = mat2(cs, -sn, sn, cs) * scatP.xz;

                vec3 wp = applyFocusClearanceWorld(mix(treeP, scatP, m));
                float twinkle = 0.45 + 0.55 * sin(uTime * 2.8 + aPhase * 3.0);
                vAlpha = twinkle * mix(0.46, 0.62, m) * mix(1.0, 0.32, uFocusDim);

                vec4 mv = viewMatrix * vec4(wp, 1.0);
                gl_PointSize = aSize * uPixelRatio * (56.0 / max(-mv.z, 1.0));
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float g = pow(smoothstep(0.5, 0.0, d), 2.3);
                gl_FragColor = vec4(vColor, g * vAlpha);
            }
        `,
    });

    const pts = new THREE.Points(geo, canopyMaterial);
    pts.frustumCulled = false;
    treeRoot.add(pts);
}

/** 精致微光小串灯 / 香槟星尘（用于所有三版，极细暖金光点，绝不遮挡挂饰与地毯！） */
function createFairyPinLights(count, paletteHex, weights, alphaScale = 0.68) {
    const posTree = new Float32Array(count * 3);
    const posScatter = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const h = CONFIG.tree.height - 1.2;
    const palette = paletteHex.map((hex) => new THREE.Color(hex));

    for (let i = 0; i < count; i++) {
        const u = Math.random();
        const t = 0.05 + (1.0 - Math.pow(1.0 - u, 0.60)) * 0.90;
        const y = t * h - h / 2 + 0.55;
        const r = getConeSurfaceRadius(t) + 0.08 + Math.random() * 0.14;
        const angle = Math.random() * Math.PI * 2;

        posTree[i * 3] = Math.cos(angle) * r;
        posTree[i * 3 + 1] = y;
        posTree[i * 3 + 2] = Math.sin(angle) * r;

        const galR = 11 + Math.pow(Math.random(), 0.72) * 25;
        const armAngle = (i % 3) * ((Math.PI * 2) / 3) + galR * 0.17 + (Math.random() - 0.5) * 1.4;
        posScatter[i * 3] = Math.cos(armAngle) * galR;
        posScatter[i * 3 + 1] = (Math.random() - 0.5) * 21;
        posScatter[i * 3 + 2] = Math.sin(armAngle) * galR;

        let pick = Math.random();
        let idx = 0;
        for (let k = 0; k < weights.length; k++) {
            pick -= weights[k];
            if (pick <= 0) { idx = k; break; }
        }
        const col = palette[idx];
        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;

        sizes[i] = 0.55 + Math.random() * 0.85;
        phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posTree, 3));
    geo.setAttribute('aPosTree', new THREE.BufferAttribute(posTree, 3));
    geo.setAttribute('aPosScatter', new THREE.BufferAttribute(posScatter, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    sparkleMaterial = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        uniforms: {
            uTime: { value: 0 },
            uMorph: { value: 0 },
            uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
            uFocusDim: { value: 0 },
            uCamPos: { value: new THREE.Vector3() },
            uFocusCenter: { value: new THREE.Vector3() },
            uAlphaScale: { value: alphaScale },
        },
        vertexShader: `
            attribute vec3 aPosTree;
            attribute vec3 aPosScatter;
            attribute float aSize;
            attribute float aPhase;
            uniform float uTime;
            uniform float uMorph;
            uniform float uPixelRatio;
            uniform float uAlphaScale;
            varying vec3 vColor;
            varying float vAlpha;
            ${ANTI_OCCLUSION_GLSL}

            void main() {
                vColor = color;
                vec3 scatP = aPosScatter;
                float ang = uTime * 0.13 * uMorph;
                float cs = cos(ang), sn = sin(ang);
                scatP.xz = mat2(cs, -sn, sn, cs) * scatP.xz;

                float m = smoothstep(0.0, 1.0, uMorph);
                vec3 wp = applyFocusClearanceWorld(mix(aPosTree, scatP, m));

                float twinkle = 0.42 + 0.58 * pow(0.5 + 0.5 * sin(uTime * 3.1 + aPhase * 4.0), 2.0);
                vAlpha = twinkle * mix(uAlphaScale, 0.80, m) * mix(1.0, 0.38, uFocusDim);

                vec4 mv = viewMatrix * vec4(wp, 1.0);
                gl_PointSize = aSize * uPixelRatio * (68.0 / max(-mv.z, 1.0));
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float g = pow(smoothstep(0.5, 0.0, d), 2.3);
                gl_FragColor = vec4(vColor, g * vAlpha);
            }
        `,
    });

    const pts = new THREE.Points(geo, sparkleMaterial);
    pts.frustumCulled = false;
    treeRoot.add(pts);
}

function createSpiralRibbon(colorA = [1.0, 0.76, 0.28], colorB = [1.0, 0.96, 0.80], opacity = 0.68) {
    const count = 680;
    const posTree = new Float32Array(count * 3);
    const posScatter = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const h = CONFIG.tree.height - 1.0;

    for (let i = 0; i < count; i++) {
        const strand = i % 2;
        const frac = i / count;
        const y = frac * h - h / 2 + 0.5;
        const r = getConeSurfaceRadius(frac) + 0.24;
        const angle = frac * Math.PI * 11.0 + strand * Math.PI;

        posTree[i * 3] = Math.cos(angle) * r + (Math.random() - 0.5) * 0.12;
        posTree[i * 3 + 1] = y + (Math.random() - 0.5) * 0.10;
        posTree[i * 3 + 2] = Math.sin(angle) * r + (Math.random() - 0.5) * 0.12;

        const sr = 14 + Math.random() * 14;
        const sa = frac * Math.PI * 6 + strand * Math.PI;
        posScatter[i * 3] = Math.cos(sa) * sr;
        posScatter[i * 3 + 1] = (Math.random() - 0.5) * 14;
        posScatter[i * 3 + 2] = Math.sin(sa) * sr;

        sizes[i] = 0.75 + Math.random() * 0.75;
        phases[i] = frac * 18.0 + strand * 3.14;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posTree, 3));
    geo.setAttribute('aPosTree', new THREE.BufferAttribute(posTree, 3));
    geo.setAttribute('aPosScatter', new THREE.BufferAttribute(posScatter, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    ribbonMaterial = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
            uTime: { value: 0 },
            uMorph: { value: 0 },
            uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
            uFocusDim: { value: 0 },
            uCamPos: { value: new THREE.Vector3() },
            uFocusCenter: { value: new THREE.Vector3() },
            uColA: { value: new THREE.Vector3(...colorA) },
            uColB: { value: new THREE.Vector3(...colorB) },
            uOpacity: { value: opacity },
        },
        vertexShader: `
            attribute vec3 aPosTree;
            attribute vec3 aPosScatter;
            attribute float aSize;
            attribute float aPhase;
            uniform float uTime;
            uniform float uMorph;
            uniform float uPixelRatio;
            varying float vSpark;
            ${ANTI_OCCLUSION_GLSL}
            void main() {
                float m = smoothstep(0.0, 1.0, uMorph);
                vec3 wp = applyFocusClearanceWorld(mix(aPosTree, aPosScatter, m));
                vSpark = (0.55 + 0.45 * sin(uTime * 3.6 - aPhase)) * mix(1.0, 0.36, uFocusDim);
                vec4 mv = viewMatrix * vec4(wp, 1.0);
                gl_PointSize = aSize * uPixelRatio * (88.0 / max(-mv.z, 1.0));
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform vec3 uColA;
            uniform vec3 uColB;
            uniform float uOpacity;
            varying float vSpark;
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float g = pow(smoothstep(0.5, 0.0, d), 2.2);
                vec3 col = mix(uColA, uColB, g);
                gl_FragColor = vec4(col, g * vSpark * uOpacity);
            }
        `,
    });

    const ribbon = new THREE.Points(geo, ribbonMaterial);
    ribbon.frustumCulled = false;
    treeRoot.add(ribbon);
}

/** 黄金角分布：严格把所有挂饰贴合放置在松枝外表面，彻底杜绝半截嵌进或被穿模！ */
function sampleTreeSurfacePos(index, total, tMin = 0.09, tMax = 0.89, radiusPad = 0.42) {
    const h = CONFIG.tree.height - 1.1;
    const frac = (index + 0.5) / total;
    const t = tMin + frac * (tMax - tMin);
    const y = t * h - h / 2 + 0.65;
    const r = getConeSurfaceRadius(t) + radiusPad;
    const angle = index * 2.3999632 + 0.45;
    return new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
}

function sampleScatterPos() {
    const sr = 12 + Math.random() * 19;
    const st = Math.random() * Math.PI * 2;
    const sp = Math.acos(2 * Math.random() - 1);
    return new THREE.Vector3(
        sr * Math.sin(sp) * Math.cos(st),
        sr * Math.cos(sp) * 0.65,
        sr * Math.sin(sp) * Math.sin(st)
    );
}

function addInstancedKind(geo, mat, count, kindName, scaleRange, upright = false, radiusPad = 0.34) {
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    treeRoot.add(mesh);
    instancedMeshes.push(mesh);

    const h = CONFIG.tree.height - 1.1;

    for (let i = 0; i < count; i++) {
        const u = Math.random();
        const t = 0.07 + (1.0 - Math.pow(1.0 - u, 0.60)) * 0.85;
        const y = t * h - h / 2 + 0.65;
        const r = getConeSurfaceRadius(t) + radiusPad + (Math.random() - 0.3) * 0.18;
        const angle = Math.random() * Math.PI * 2;

        const posTree = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
        const posScatter = sampleScatterPos();
        const baseScale = scaleRange[0] + Math.random() * (scaleRange[1] - scaleRange[0]);

        ornaments.push({
            mesh,
            index: i,
            kind: kindName,
            upright,
            posTree,
            posScatter,
            curPos: posTree.clone(),
            rot: new THREE.Euler(
                upright ? 0 : Math.random() * Math.PI,
                Math.random() * Math.PI * 2,
                upright ? 0 : Math.random() * Math.PI
            ),
            baseScale,
            spin: new THREE.Vector3(
                (Math.random() - 0.5) * 1.4,
                (Math.random() - 0.5) * 1.4,
                (Math.random() - 0.5) * 1.4
            ),
            phase: Math.random() * Math.PI * 2,
        });
    }
}

function registerBespokeCharm(group, posTree, baseScale = 1.0, faceOutward = true) {
    group.position.copy(posTree);
    group.scale.setScalar(baseScale);
    treeRoot.add(group);
    bespokeCharms.push({
        mesh: group,
        posTree: posTree.clone(),
        posScatter: sampleScatterPos(),
        curPos: posTree.clone(),
        baseScale,
        faceOutward,
        phase: Math.random() * Math.PI * 2,
        spin: new THREE.Vector3(
            (Math.random() - 0.5) * 0.9,
            (Math.random() - 0.5) * 0.9,
            (Math.random() - 0.5) * 0.6
        ),
    });
}

/* =========================================================================
 * EDITION 1: 🏙️ 墨尔本城市地标树 (真实 3D 层叠松枝树冠 + 零穿模实体挂件!)
 * ========================================================================= */

function buildCityLandmarkTree(q) {
    // 1. 真实 14 层雕刻松枝 + 520 簇立体松针树冠（彻底告别绿沙穿模！）
    createSculptedPineTreeBody('city');

    // 2. 温暖精致的香槟金小针灯（不含任何绿噪点，散开时纯净梦幻）
    createFairyPinLights(
        Math.round(q.foliagePoints * 0.16),
        [0xffe699, 0xffcc5c, 0xfff7dc, 0xff7070],
        [0.52, 0.24, 0.16, 0.08],
        0.66
    );

    // 3. 稳稳挂在松枝外表的墨尔本特色 3D 挂饰
    const geoTennis = new THREE.SphereGeometry(0.46, 18, 14);
    const matTennis = new THREE.MeshStandardMaterial({
        map: createTennisBallTexture(),
        roughness: 0.85,
        metalness: 0.02,
        emissive: 0x384200,
        emissiveIntensity: 0.20,
    });
    addInstancedKind(geoTennis, matTennis, 24, 'TENNIS', [0.92, 1.15], false, 0.42);

    const geoFooty = new THREE.SphereGeometry(0.46, 16, 14);
    geoFooty.scale(0.68, 1.16, 0.68);
    const matFooty = new THREE.MeshPhysicalMaterial({
        map: createSherrinFootyTexture(),
        roughness: 0.34,
        metalness: 0.08,
        clearcoat: 0.45,
        emissive: 0x3b0508,
        emissiveIntensity: 0.24,
    });
    addInstancedKind(geoFooty, matFooty, 20, 'FOOTY', [0.95, 1.18], false, 0.42);

    const geoCup = new THREE.CylinderGeometry(0.28, 0.20, 0.64, 14);
    const matCup = new THREE.MeshStandardMaterial({
        map: createMelbourneHeartCoffeeTexture(),
        roughness: 0.46,
        metalness: 0.06,
        emissive: 0x1e1308,
        emissiveIntensity: 0.16,
    });
    addInstancedKind(geoCup, matCup, 22, 'COFFEE_HEART', [0.95, 1.18], true, 0.44);

    const geoMiniOrb = new THREE.SphereGeometry(0.17, 10, 10);
    const matGoldOrb = new THREE.MeshStandardMaterial({
        color: 0xffd266,
        metalness: 0.9,
        roughness: 0.16,
        emissive: 0x5c3a06,
        emissiveIntensity: 0.38,
    });
    addInstancedKind(geoMiniOrb, matGoldOrb, Math.round(q.ornamentCount * 0.22), 'GOLD_BEAD', [0.7, 1.1], false, 0.26);

    // 4. 满树标志性 3D 大红丝绒蝴蝶结
    const bowMat = new THREE.MeshPhysicalMaterial({
        color: 0xc8142b,
        roughness: 0.32,
        metalness: 0.12,
        clearcoat: 0.45,
        emissive: 0x45040d,
        emissiveIntensity: 0.30,
    });
    const bowCount = 46;
    for (let i = 0; i < bowCount; i++) {
        const pos = sampleTreeSurfacePos(i, bowCount, 0.08, 0.90, 0.44);
        registerBespokeCharm(createSculptedCrimsonBow(bowMat), pos, 0.82 + (i % 3) * 0.09, true);
    }

    // 5. 墨尔本经典海军蓝街道名路牌柱
    const streetNames = [
        ['AC/DC Lane', 'Degraves St'],
        ['Lygon St', 'Flinders St'],
        ['Hosier Lane', 'Collins St'],
        ['Swanston St', 'Bourke St'],
        ['Chapel St', 'Brunswick St'],
        ['St Kilda Rd', 'Yarra Prom'],
    ];
    streetNames.forEach(([line1, line2], i) => {
        const pos = sampleTreeSurfacePos(i * 3 + 1, streetNames.length * 3, 0.12, 0.78, 0.56);
        registerBespokeCharm(createStreetSignCharm(line1, line2), pos, 0.92, true);
    });

    // 6. 迷你 3D 墨尔本地标挂件
    const miniBuilders = [
        () => createMiniFlindersCharm(),
        () => createMiniArtsCentreCharm(),
        () => createMiniStateLibraryCharm(),
        () => createMiniTramCharm(),
        () => createMiniSunflowerWattleCharm(),
    ];
    const charmTotal = 20;
    for (let i = 0; i < charmTotal; i++) {
        const pos = sampleTreeSurfacePos(i * 2 + 1, charmTotal * 2, 0.11, 0.80, 0.55);
        registerBespokeCharm(miniBuilders[i % miniBuilders.length](), pos, 0.96, true);
    }

    createDoubleHollowGoldStarTopper();
}

/* =========================================================================
 * EDITION 2: 🌸 朗廷粉金玫瑰树 (真实 3D 层叠松枝树冠 + 零绿点干扰粉大理石圆毯!)
 * ========================================================================= */

function buildLanghamBlushTree(q) {
    // 1. 真实 14 层深松绿立体树冠（彻底告别绿点溅在地毯与玫瑰花上！）
    createSculptedPineTreeBody('langham');

    // 2. 朗廷酒店标志性的点点暖香槟金小针灯（藏在松枝与玫瑰间温柔呼吸）
    createFairyPinLights(
        Math.round(q.foliagePoints * 0.22),
        [0xffebb3, 0xffd88a, 0xf8c8d4, 0xffffff],
        [0.52, 0.24, 0.14, 0.10],
        0.74
    );

    createSpiralRibbon([1.0, 0.82, 0.64], [1.0, 0.96, 0.90], 0.44);

    // 3. 珠光白、星钻银、玫瑰金、香槟金球饰与垂坠水晶棱
    const geoLargeOrb = new THREE.SphereGeometry(0.45, 18, 16);
    const geoMedOrb = new THREE.SphereGeometry(0.32, 16, 14);
    const geoIcicle = new THREE.OctahedronGeometry(0.24, 0);
    geoIcicle.scale(0.42, 2.2, 0.42);

    const matPearlWhite = new THREE.MeshPhysicalMaterial({
        color: 0xede5dc, roughness: 0.18, metalness: 0.15, clearcoat: 1.0, emissive: 0x241f1c, emissiveIntensity: 0.10,
    });
    const matFrostedSilver = new THREE.MeshStandardMaterial({
        color: 0xc8c6d2, roughness: 0.28, metalness: 0.80, emissive: 0x222030, emissiveIntensity: 0.14,
    });
    const matRoseGold = new THREE.MeshStandardMaterial({
        color: 0xe39fa6, roughness: 0.24, metalness: 0.72, emissive: 0x451a22, emissiveIntensity: 0.20,
    });
    const matChampagne = new THREE.MeshStandardMaterial({
        color: 0xf2d1a0, roughness: 0.2, metalness: 0.85, emissive: 0x4d3416, emissiveIntensity: 0.24,
    });

    const baseN = Math.round(q.ornamentCount * 0.36);
    addInstancedKind(geoLargeOrb, matPearlWhite, Math.round(baseN * 0.22), 'PEARL_ORB', [0.75, 1.18], false, 0.42);
    addInstancedKind(geoLargeOrb, matFrostedSilver, Math.round(baseN * 0.26), 'SILVER_ORB', [0.70, 1.16], false, 0.42);
    addInstancedKind(geoMedOrb, matRoseGold, Math.round(baseN * 0.28), 'ROSEGOLD_ORB', [0.75, 1.20], false, 0.38);
    addInstancedKind(geoMedOrb, matChampagne, Math.round(baseN * 0.14), 'CHAMPAGNE_ORB', [0.70, 1.12], false, 0.38);
    addInstancedKind(geoIcicle, matFrostedSilver, Math.round(baseN * 0.10), 'CRYSTAL_DROP', [0.85, 1.25], true, 0.44);

    // 4. 3D 立体大朵腮红粉牡丹玫瑰
    const blushPetalMat = new THREE.MeshStandardMaterial({
        color: 0xeb9ea6, roughness: 0.58, metalness: 0.06, emissive: 0x4f1e26, emissiveIntensity: 0.18,
    });
    const peachPetalMat = new THREE.MeshStandardMaterial({
        color: 0xf0beaa, roughness: 0.56, metalness: 0.06, emissive: 0x4a291a, emissiveIntensity: 0.16,
    });
    const peonyCount = 36;
    for (let i = 0; i < peonyCount; i++) {
        const pos = sampleTreeSurfacePos(i, peonyCount, 0.08, 0.88, 0.48);
        registerBespokeCharm(createSculptedBlushPeony(i % 2 === 0 ? blushPetalMat : peachPetalMat), pos, 0.90 + (i % 3) * 0.15, true);
    }

    // 5. 6 瓣香槟金星形圣诞花
    const poinsettiaMat = new THREE.MeshStandardMaterial({
        color: 0xf5dfb8, roughness: 0.32, metalness: 0.65, emissive: 0x694d26, emissiveIntensity: 0.34,
    });
    const poinCount = 24;
    for (let i = 0; i < poinCount; i++) {
        const pos = sampleTreeSurfacePos(i * 2 + 1, poinCount * 2, 0.10, 0.86, 0.44);
        registerBespokeCharm(createSculptedPoinsettia(poinsettiaMat), pos, 0.88 + (i % 2) * 0.15, true);
    }

    createLanghamPinkBowTopper(blushPetalMat);
    createLanghamMarbleCarpet();
}

/* =========================================================================
 * EDITION 3: 🌿 南半球盛夏桉树金合欢树 (方向 B：深翠防透穿内胆 + 极细发光星尘!)
 * ========================================================================= */

function buildBotanicalWattleTree(q) {
    // 1. 深邃墨绿立体内胆（阻挡背面粒子穿帮，散开时丝滑隐退）
    createBotanicalOcclusionCore();

    // 2. 极细晶莹的发光桉树星尘（严格收束于挂饰内侧，散开自动变香槟星河、绝不糊建筑！）
    createFineBotanicalStardust(Math.round(q.foliagePoints * 0.65));

    // 3. 闪烁金合欢、红千层、蓝花楹微光星芒 + 双螺旋金合欢流光灯带
    createFairyPinLights(
        Math.round(q.foliagePoints * 0.24),
        [0xffd24c, 0xf59e3d, 0x64d2b4, 0xe63946, 0xb497ff],
        [0.42, 0.18, 0.16, 0.12, 0.12],
        0.62
    );
    createSpiralRibbon([1.0, 0.72, 0.22], [1.0, 0.96, 0.78], 0.76);

    const geoOcta = new THREE.OctahedronGeometry(0.36, 0);
    const geoSphere = new THREE.SphereGeometry(0.30, 14, 14);
    const geoBox = new THREE.BoxGeometry(0.54, 0.58, 0.46);
    const geoCup = new THREE.CylinderGeometry(0.21, 0.15, 0.48, 12);

    const matFedGold = new THREE.MeshStandardMaterial({ color: 0xf4c552, metalness: 0.92, roughness: 0.18, emissive: 0x3a2400, emissiveIntensity: 0.28 });
    const matWattle = new THREE.MeshStandardMaterial({ color: 0xffc633, metalness: 0.45, roughness: 0.28, emissive: 0x5c3900, emissiveIntensity: 0.34 });
    const matCrimson = new THREE.MeshPhysicalMaterial({ color: 0xc92434, metalness: 0.22, roughness: 0.16, clearcoat: 1.0, emissive: 0x36040a, emissiveIntensity: 0.28 });
    const matJacaranda = new THREE.MeshStandardMaterial({ color: 0x9b7bf2, metalness: 0.62, roughness: 0.2, emissive: 0x2b1560, emissiveIntensity: 0.36 });
    const matBathingBox = new THREE.MeshStandardMaterial({ map: createBrightonBoxTexture(), roughness: 0.38, metalness: 0.12, emissive: 0x100e0a, emissiveIntensity: 0.15 });
    const matCoffeeCup = new THREE.MeshStandardMaterial({ map: createFlatWhiteTexture(), roughness: 0.42, metalness: 0.08, emissive: 0x181008, emissiveIntensity: 0.15 });

    const total = Math.round(q.ornamentCount * 0.85);
    addInstancedKind(geoOcta, matFedGold, Math.round(total * 0.26), 'FED_GOLD', [0.55, 1.0], false, 0.36);
    addInstancedKind(geoSphere, matWattle, Math.round(total * 0.25), 'WATTLE', [0.52, 0.92], false, 0.36);
    addInstancedKind(geoSphere, matCrimson, Math.round(total * 0.17), 'BOTTLEBRUSH', [0.55, 0.95], false, 0.36);
    addInstancedKind(geoOcta, matJacaranda, Math.round(total * 0.15), 'JACARANDA', [0.54, 0.96], false, 0.36);
    addInstancedKind(geoBox, matBathingBox, Math.round(total * 0.10), 'BRIGHTON', [0.68, 1.02], true, 0.42);
    addInstancedKind(geoCup, matCoffeeCup, Math.round(total * 0.07), 'FLAT_WHITE', [0.88, 1.25], true, 0.44);

    createCommonwealthTopper();
}

/* =========================================================================
 * 精雕挂件与树顶构建器
 * ========================================================================= */

function createSculptedCrimsonBow(mat) {
    const g = new THREE.Group();
    [-0.42, 0.42].forEach((sx) => {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 8, 16), mat);
        loop.position.set(sx * 0.82, 0.08, 0);
        loop.scale.set(1.25, 0.85, 0.55);
        loop.rotation.z = sx > 0 ? -0.22 : 0.22;
        g.add(loop);
    });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), mat);
    knot.scale.set(1.0, 1.0, 0.7);
    g.add(knot);
    [-0.24, 0.24].forEach((tx) => {
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.82, 0.06), mat);
        tail.position.set(tx, -0.44, -0.02);
        tail.rotation.z = tx > 0 ? 0.24 : -0.24;
        g.add(tail);
    });
    return g;
}

function createStreetSignCharm(streetA, streetB) {
    const g = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0xb89458, roughness: 0.5, metalness: 0.35 });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.0, 8), postMat));

    const makePlaque = (text, y, rotY) => {
        const mat = new THREE.MeshStandardMaterial({
            map: createStreetSignTexture(text),
            roughness: 0.4,
            metalness: 0.1,
            emissive: 0x0e2248,
            emissiveIntensity: 0.28,
        });
        const sign = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.34, 0.07), mat);
        sign.position.set(0.45, y, 0.05);
        sign.rotation.y = rotY;
        return sign;
    };

    g.add(makePlaque(streetA, 0.55, 0.15), makePlaque(streetB, 0.12, -0.18));
    g.rotation.z = 0.22;
    return g;
}

function createMiniFlindersCharm() {
    const g = new THREE.Group();
    const sand = new THREE.MeshStandardMaterial({ color: 0xe3ad5c, roughness: 0.5, emissive: 0x4a2f0e, emissiveIntensity: 0.32 });
    const domeM = new THREE.MeshStandardMaterial({ color: 0x3ba38e, roughness: 0.35, metalness: 0.4, emissive: 0x164a3e, emissiveIntensity: 0.45 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xffe9a6 });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.62, 0.52), sand));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), domeM);
    dome.position.y = 0.31;
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.56), glow);
    arch.position.y = -0.12;
    g.add(dome, arch);
    return g;
}

function createMiniArtsCentreCharm() {
    const g = new THREE.Group();
    const whiteM = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.35, emissive: 0x6e6250, emissiveIntensity: 0.42 });
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 10), whiteM);
    skirt.position.y = -0.35;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.35, 8), whiteM);
    spire.position.y = 0.45;
    g.add(skirt, spire);
    return g;
}

function createMiniStateLibraryCharm() {
    const g = new THREE.Group();
    const ivory = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.5, emissive: 0x3a3226, emissiveIntensity: 0.25 });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.58, 0.48), ivory));
    for (let i = -2; i <= 2; i++) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.54, 6), ivory);
        col.position.set(i * 0.22, 0, 0.26);
        g.add(col);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.32, 4), ivory);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.42;
    g.add(roof);
    return g;
}

function createMiniTramCharm() {
    const g = new THREE.Group();
    const grn = new THREE.MeshStandardMaterial({ color: 0x165e3a, roughness: 0.35, emissive: 0x0a2e1c, emissiveIntensity: 0.35 });
    const crm = new THREE.MeshStandardMaterial({ color: 0xf5ebd2, roughness: 0.4 });
    const gld = new THREE.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.85, roughness: 0.2 });
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.32, 0.46), grn);
    lower.position.y = -0.14;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.28, 0.44), crm);
    upper.position.y = 0.16;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 0.48), gld);
    g.add(lower, upper, band);
    return g;
}

function createMiniSunflowerWattleCharm() {
    const g = new THREE.Group();
    const petalMat = new THREE.MeshStandardMaterial({ color: 0xffca28, roughness: 0.4, emissive: 0x6b4500, emissiveIntensity: 0.35 });
    const centerMat = new THREE.MeshStandardMaterial({ color: 0x4a2a12, roughness: 0.7 });
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), centerMat);
    center.scale.set(1, 1, 0.5);
    g.add(center);
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), petalMat);
        p.scale.set(1.6, 0.7, 0.45);
        p.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0);
        p.rotation.z = a;
        g.add(p);
    }
    return g;
}

function createDoubleHollowGoldStarTopper() {
    topperGroup = new THREE.Group();
    topperGroup.position.set(0, CONFIG.tree.height / 2 + 1.4, 0);

    const goldWireMat = new THREE.MeshStandardMaterial({
        color: 0xffdf78, emissive: 0xd9961e, emissiveIntensity: 1.15, metalness: 0.94, roughness: 0.14,
    });
    const makeHollowStar = (outerR, innerR, thickness) => {
        const sg = new THREE.Group();
        const pts = [];
        for (let i = 0; i < 10; i++) {
            const a = (i * Math.PI) / 5 + Math.PI / 2;
            const r = i % 2 === 0 ? outerR : innerR;
            pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
        }
        for (let i = 0; i < 10; i++) {
            const p0 = pts[i], p1 = pts[(i + 1) % 10];
            const dir = p1.clone().sub(p0);
            const bar = new THREE.Mesh(new THREE.CylinderGeometry(thickness, thickness, dir.length(), 8), goldWireMat);
            bar.position.copy(p0).addScaledVector(dir, 0.5);
            bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
            sg.add(bar);
        }
        return sg;
    };

    const starAssembly = new THREE.Group();
    starAssembly.add(makeHollowStar(1.85, 0.76, 0.065), makeHollowStar(1.12, 0.46, 0.05));
    const crossStar = makeHollowStar(1.35, 0.56, 0.045);
    crossStar.rotation.y = Math.PI / 2;
    starAssembly.add(crossStar);

    topperSpinner = starAssembly;
    topperGroup.add(starAssembly);
    treeRoot.add(topperGroup);
}

function createSculptedBlushPeony(petalMat) {
    const g = new THREE.Group();
    const centerMat = new THREE.MeshStandardMaterial({ color: 0xffdf99, roughness: 0.4, emissive: 0x6b4a14, emissiveIntensity: 0.34 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), centerMat));
    for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), petalMat);
        p.scale.set(1.15, 0.9, 0.32);
        p.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0.04);
        p.rotation.z = a;
        p.rotation.y = 0.25;
        g.add(p);
    }
    for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.35;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), petalMat);
        p.scale.set(1.0, 0.82, 0.36);
        p.position.set(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0.14);
        p.rotation.z = a;
        g.add(p);
    }
    return g;
}

function createSculptedPoinsettia(mat) {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 4), mat);
        petal.scale.set(1.0, 1.0, 0.25);
        petal.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0);
        petal.rotation.z = a - Math.PI / 2;
        g.add(petal);
    }
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a6 })));
    return g;
}

function createLanghamPinkBowTopper(bowMat) {
    topperGroup = new THREE.Group();
    topperGroup.position.set(0, CONFIG.tree.height / 2 + 1.15, 0);
    const bow = createSculptedCrimsonBow(bowMat);
    bow.scale.setScalar(2.2);
    topperGroup.add(bow);
    const starMat = new THREE.MeshStandardMaterial({
        color: 0xfff3e8, emissive: 0xffd2a8, emissiveIntensity: 1.05, metalness: 0.85, roughness: 0.15,
    });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.82, 0), starMat);
    star.position.y = 0.55;
    star.scale.set(0.75, 1.45, 0.35);
    topperGroup.add(star);
    topperBillboard = topperGroup;
    treeRoot.add(topperGroup);
}

function createLanghamMarbleCarpet() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const cx = size / 2, cy = size / 2;

    const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, size / 2);
    g.addColorStop(0, '#ead4d8');
    g.addColorStop(0.65, '#dfc0c6');
    g.addColorStop(0.95, '#cda9b0');
    g.addColorStop(1, '#b58d95');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 - 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 250, 250, 0.32)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.moveTo(20 + i * 55, 40);
        ctx.quadraticCurveTo(cx + Math.sin(i) * 90, cy, size - 30 - i * 40, size - 40);
        ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(130, 86, 76, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 - 20, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#4a2b30';
    ctx.font = '600 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('FESTIVE GREETINGS', cx, size - 56);
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillText('from Melbourne Southbank', cx, size - 30);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({
        map: tex, roughness: 0.75, metalness: 0.06, emissive: 0x3b2228, emissiveIntensity: 0.26, transparent: true, opacity: 0.96,
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(9.2, 64), mat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = -CONFIG.tree.height / 2 - 0.15;
    baseCarpetMesh = disc;
    treeRoot.add(disc);
}

function createCommonwealthTopper() {
    topperGroup = new THREE.Group();
    topperGroup.position.set(0, CONFIG.tree.height / 2 + 1.25, 0);

    const shape = new THREE.Shape();
    for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7 + Math.PI / 2;
        const r = i % 2 === 0 ? 1.48 : 0.62;
        if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.30, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.08, bevelSegments: 2 });
    starGeo.center();
    const starMat = new THREE.MeshStandardMaterial({ color: 0xffe082, emissive: 0xffaa1d, emissiveIntensity: 1.4, metalness: 0.92, roughness: 0.1 });
    const starMesh = new THREE.Mesh(starGeo, starMat);
    topperBillboard = starMesh;
    topperGroup.add(starMesh);

    const halo = new THREE.Group();
    halo.rotation.x = Math.PI * 0.38;
    halo.rotation.z = 0.25;
    halo.add(new THREE.Mesh(
        new THREE.TorusGeometry(2.25, 0.038, 10, 64),
        new THREE.MeshStandardMaterial({ color: 0xffdf80, emissive: 0xffa828, emissiveIntensity: 0.85, metalness: 0.9, roughness: 0.15 })
    ));
    const miniGeo = new THREE.OctahedronGeometry(0.15, 0);
    const miniMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
    for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const ms = new THREE.Mesh(miniGeo, miniMat);
        ms.position.set(Math.cos(a) * 2.25, Math.sin(a) * 2.25, 0);
        halo.add(ms);
    }
    topperSpinner = halo;
    topperGroup.add(halo);
    treeRoot.add(topperGroup);
}

/* =========================================================================
 * 每帧统一更新（含实体树身丝滑收隐 + 特写防遮拦）
 * ========================================================================= */

export function updateMelbourneTree(dt, elapsed) {
    const targetMorph = STATE.mode === 'TREE' ? 0.0 : 1.0;
    const targetFocus = STATE.mode === 'FOCUS' ? 1.0 : 0.0;
    morphValue = THREE.MathUtils.lerp(morphValue, targetMorph, 1 - Math.exp(-3.4 * dt));
    focusDim = THREE.MathUtils.lerp(focusDim, targetFocus, 1 - Math.exp(-5.0 * dt));

    // 实体松枝树身 / 深翠内胆：TREE 态完整展现，SCATTER/FOCUS 时丝滑收束隐退，绝不碍事！
    if (solidBodyGroup) {
        const bodyScale = Math.max(0.001, 1.0 - Math.pow(morphValue, 0.65));
        solidBodyGroup.scale.set(bodyScale, bodyScale, bodyScale);
        solidBodyGroup.visible = bodyScale > 0.025;
    }

    mainGroup.updateMatrixWorld();
    camera.getWorldDirection(_camDir);
    _camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    _focusCenterWorld
        .copy(camera.position)
        .addScaledVector(_camDir, 11.4)
        .addScaledVector(_camUp, 0.56);

    const syncShader = (mat) => {
        if (!mat) return;
        mat.uniforms.uTime.value = elapsed;
        mat.uniforms.uMorph.value = morphValue;
        mat.uniforms.uFocusDim.value = focusDim;
        mat.uniforms.uCamPos.value.copy(camera.position);
        mat.uniforms.uFocusCenter.value.copy(_focusCenterWorld);
    };
    syncShader(canopyMaterial);
    syncShader(sparkleMaterial);
    syncShader(ribbonMaterial);

    const posLerp = 1 - Math.exp(-3.1 * dt);
    const isTree = STATE.mode === 'TREE';

    if (focusDim > 0.005) {
        _invMainMatrix.copy(mainGroup.matrixWorld).invert();
    }

    for (let i = 0; i < ornaments.length; i++) {
        const o = ornaments[i];
        o.curPos.lerp(isTree ? o.posTree : o.posScatter, posLerp);

        if (isTree) {
            if (o.upright) {
                o.rot.x = THREE.MathUtils.lerp(o.rot.x, Math.sin(elapsed * 1.4 + o.phase) * 0.08, posLerp);
                o.rot.z = THREE.MathUtils.lerp(o.rot.z, Math.cos(elapsed * 1.2 + o.phase) * 0.08, posLerp);
                o.rot.y += 0.30 * dt;
            } else {
                o.rot.y += 0.45 * dt;
                o.rot.x += 0.16 * dt;
            }
        } else {
            o.rot.x += o.spin.x * dt;
            o.rot.y += o.spin.y * dt;
            o.rot.z += o.spin.z * dt;
        }

        _renderLocalPos.copy(o.curPos);
        let clearScale = 1.0;
        if (focusDim > 0.005) {
            clearScale = applyCorridorClearance(_renderLocalPos, o.phase);
        }

        const scalePulse = (isTree ? o.baseScale * (0.96 + 0.05 * Math.sin(elapsed * 2.2 + o.phase)) : o.baseScale * 0.84) * clearScale;
        _dummy.position.copy(_renderLocalPos);
        _dummy.rotation.copy(o.rot);
        _dummy.scale.setScalar(scalePulse);
        _dummy.updateMatrix();
        o.mesh.setMatrixAt(o.index, _dummy.matrix);
    }

    for (let m = 0; m < instancedMeshes.length; m++) {
        instancedMeshes[m].instanceMatrix.needsUpdate = true;
    }

    for (let i = 0; i < bespokeCharms.length; i++) {
        const c = bespokeCharms[i];
        c.curPos.lerp(isTree ? c.posTree : c.posScatter, posLerp);
        _renderLocalPos.copy(c.curPos);

        let clearScale = 1.0;
        if (focusDim > 0.005) {
            clearScale = applyCorridorClearance(_renderLocalPos, c.phase);
        }
        c.mesh.position.copy(_renderLocalPos);
        c.mesh.scale.setScalar(c.baseScale * (isTree ? 1.0 : 0.84) * clearScale);

        if (isTree && c.faceOutward) {
            _axisCenter.set(0, c.mesh.position.y, 0).applyMatrix4(mainGroup.matrixWorld);
            c.mesh.up.set(0, 1, 0);
            c.mesh.lookAt(_axisCenter);
            c.mesh.rotateY(Math.PI);
        } else {
            c.mesh.rotation.x += c.spin.x * dt;
            c.mesh.rotation.y += c.spin.y * dt;
        }
    }

    if (topperGroup) {
        const targetY = isTree
            ? CONFIG.tree.height / 2 + 1.35
            : STATE.mode === 'FOCUS'
                ? CONFIG.tree.height / 2 + 5.8
                : CONFIG.tree.height / 2 + 3.4;
        topperGroup.position.y = THREE.MathUtils.lerp(topperGroup.position.y, targetY, posLerp);
        if (topperBillboard) topperBillboard.lookAt(camera.position);
        if (topperSpinner) topperSpinner.rotation.y += 0.52 * dt;
    }

    if (baseCarpetMesh) {
        const targetOp = isTree ? 0.96 : 0.14;
        baseCarpetMesh.material.opacity = THREE.MathUtils.lerp(baseCarpetMesh.material.opacity, targetOp, posLerp);
    }
}

function applyCorridorClearance(localPosVec, phase) {
    _worldPos.copy(localPosVec).applyMatrix4(mainGroup.matrixWorld);
    _toPt.copy(_worldPos).sub(camera.position);
    const proj = _toPt.dot(_camDir);

    if (proj > -2.0 && proj < 36.0) {
        _closest.copy(camera.position).addScaledVector(_camDir, Math.max(proj, 0));
        _perp.copy(_worldPos).sub(_closest);
        const perpLen = _perp.length();
        const clearR = 10.6;

        if (perpLen < clearR) {
            if (perpLen > 0.001) _perp.divideScalar(perpLen);
            else _perp.set(Math.cos(phase), Math.sin(phase), 0.1).normalize();
            const push = (1 - perpLen / clearR) * focusDim;
            _worldPos.addScaledVector(_perp, push * 13.8);
        }
        if (proj < 16.0) {
            _worldPos.addScaledVector(_camDir, (16.0 - proj) * 1.25 * focusDim);
        }
        localPosVec.copy(_worldPos).applyMatrix4(_invMainMatrix);
    }
    return THREE.MathUtils.lerp(1.0, 0.58, focusDim);
}

/* =========================================================================
 * 程序化松针质感纹理 & 特色挂件贴图
 * ========================================================================= */

/** 真实层叠松针绒面贴图（赋予实体松枝丰富的深浅枝叶层次） */
function createPineNeedleTexture(tone) {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');

    ctx.fillStyle = tone === 'langham' ? '#0d2b1b' : '#0a3320';
    ctx.fillRect(0, 0, size, size);

    const greens = tone === 'langham'
        ? ['#0a2114', '#133824', '#1c4d32', '#266141', '#31734f']
        : ['#082416', '#103b25', '#195436', '#246b47', '#328258'];

    for (let i = 0; i < 2600; i++) {
        const x = (i * 97.3) % size;
        const y = (i * 151.7) % size;
        const ang = Math.PI * 0.5 + (((i * 37) % 100) / 100 - 0.5) * 1.25;
        const len = 7 + (i % 9);
        ctx.strokeStyle = greens[i % greens.length];
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createPineNeedleBumpTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#606060';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 2400; i++) {
        const x = (i * 97.3) % size;
        const y = (i * 151.7) % size;
        const ang = Math.PI * 0.5 + (((i * 37) % 100) / 100 - 0.5) * 1.25;
        const len = 7 + (i % 8);
        ctx.strokeStyle = i % 2 === 0 ? '#d8d8d8' : '#282828';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
    return tex;
}

function createTennisBallTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d4e823';
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 1200; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,180,0.22)' : 'rgba(130,150,0,0.16)';
        ctx.fillRect((i * 53) % 256, (i * 29) % 128, 2, 2);
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(64, 64, 42, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(192, 64, 42, Math.PI * 0.58, Math.PI * 1.42);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createSherrinFootyTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#bd1c28';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#730c14';
    ctx.lineWidth = 3;
    [64, 128, 192].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke(); });
    ctx.strokeStyle = '#fff9ee';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(128, 34);
    ctx.lineTo(128, 94);
    ctx.stroke();
    for (let y = 42; y <= 86; y += 11) { ctx.beginPath(); ctx.moveTo(116, y); ctx.lineTo(140, y); ctx.stroke(); }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createStreetSignTexture(name) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#143366';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#f8f5ee';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 56);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px "Inter", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 128, 34);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createMelbourneHeartCoffeeTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 128, 28);
    ctx.fillStyle = '#241b16';
    ctx.fillRect(0, 28, 128, 100);
    ctx.fillStyle = '#c8832c';
    ctx.fillRect(0, 44, 128, 52);
    ctx.fillStyle = '#18181b';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MELBOURNE', 64, 65);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('♥', 64, 88);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createBrightonBoxTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const stripes = ['#d6323e', '#ede6d1', '#1b6496', '#ede6d1', '#f0a800', '#ede6d1', '#248c80'];
    const sw = c.width / stripes.length;
    stripes.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(i * sw, 0, sw + 1, c.height); });
    ctx.fillStyle = '#efe9dc';
    ctx.fillRect(0, 0, c.width, 16);
    ctx.fillStyle = '#182f4d';
    ctx.fillRect(42, 42, 44, 86);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createFlatWhiteTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#eee4d0';
    ctx.fillRect(0, 0, 128, 28);
    ctx.fillStyle = '#e5d4b6';
    ctx.fillRect(0, 28, 128, 100);
    ctx.fillStyle = '#7d4e24';
    ctx.fillRect(0, 52, 128, 46);
    ctx.fillStyle = '#fff5dc';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MELBOURNE', 64, 73);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#ffd470';
    ctx.fillText('FLAT WHITE', 64, 89);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}
