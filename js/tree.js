/**
 * 墨尔本三版本可切换 3D 互动圣诞树引擎 (3 Iconic Melbourne Tree Editions)
 *
 * 1. city      — 🏙️ 墨尔本城市地标树 (灵感源自 St Paul's Cathedral / City Square 标志树)
 *                深松针圆锥 + 双层镂空金属金星 + 3D 红丝绒蝴蝶结 + 澳网网球 + AFL 红色橄榄球
 *                + AC/DC Lane / Degraves St / Lygon St 经典蓝白路牌柱 + MELBOURNE ❤️ 咖啡杯
 *                + 挂在树上的迷你 3D 弗林德斯车站 / 艺术中心尖塔 / 州立图书馆 / 复古叮叮电车挂件！
 *
 * 2. langham   — 🌸 朗廷粉金玫瑰树 (灵感源自 The Langham Melbourne 经典粉金圣诞树)
 *                暖金微灯深绿树身 + 腮红粉丝带蝴蝶结顶饰 + 3D 立体腮红粉牡丹/玫瑰花簇 + 香槟金圣诞星花
 *                + 珠光白/星钻银/玫瑰金彩球 + 垂坠水晶冰棱 + 树底粉色大理石「FESTIVE GREETINGS」圆毯！
 *
 * 3. botanical — 🌿 南半球盛夏桉树金合欢树 (经典澳洲原生植物版)
 *                银蓝桉树叶 + 金合欢花球 + 圣诞红千层 + 蓝花楹紫晶 + 布莱顿彩虹小屋 + 七角联邦星与南十字环！
 *
 * 全部三版均原生支持：TREE ↔ SCATTER ↔ FOCUS 变形、AI 手势、以及特写防遮拦视线安全通道！
 */
import * as THREE from 'three';
import { CONFIG, STATE } from './config.js';
import { mainGroup, camera } from './scene.js';

let activeQuality = null;
let treeRoot = null;
let canopyMaterial = null;
let sparkleMaterial = null;
let ribbonMaterial = null;
let topperGroup = null;
let topperBillboard = null;
let topperSpinner = null;
let baseCarpetMesh = null;

let morphValue = 0;
let focusDim = 0;

// InstancedMesh 挂饰池 + 精雕多部件 3D 挂件池 (如路牌、蝴蝶结、迷你建筑、立体牡丹花)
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

/** 实时无缝切换三款墨尔本圣诞树版本 */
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

    // 切换树款时给一个丝滑聚拢的入场动效
    if (withMorphEntrance && STATE.mode === 'TREE') {
        morphValue = 0.55;
        ornaments.forEach((o) => o.curPos.lerp(o.posScatter, 0.45));
        bespokeCharms.forEach((c) => c.curPos.lerp(c.posScatter, 0.45));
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

/* =========================================================================
 * 通用树冠粒子与流光灯带构建器
 * ========================================================================= */

function createCanopyParticles(count, greenPalette, coneSharpness = 0.92, tierFreq = 15.0) {
    const posTree = new Float32Array(count * 3);
    const posScatter = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius;
    const greens = greenPalette.map((hex) => new THREE.Color(hex));

    for (let i = 0; i < count; i++) {
        const u = Math.random();
        const t = 1.0 - Math.pow(1.0 - u, 0.55);
        const y = t * h - h / 2;

        const tierWave = tierFreq > 0 ? (1.0 + 0.11 * Math.sin(t * Math.PI * tierFreq)) : 1.0;
        const coneR = baseR * Math.pow(1.0 - t, coneSharpness) * tierWave;

        const shell = Math.random() < 0.76 ? 0.74 + Math.random() * 0.28 : 0.18 + Math.random() * 0.54;
        const r = Math.max(coneR * shell, 0.14);
        const angle = Math.random() * Math.PI * 2;

        posTree[i * 3] = Math.cos(angle) * r;
        posTree[i * 3 + 1] = y + (Math.random() - 0.5) * 0.28;
        posTree[i * 3 + 2] = Math.sin(angle) * r;

        const galR = 12 + Math.pow(Math.random(), 0.72) * 24;
        const armAngle = (i % 3) * ((Math.PI * 2) / 3) + galR * 0.15 + (Math.random() - 0.5) * 1.5;
        posScatter[i * 3] = Math.cos(armAngle) * galR;
        posScatter[i * 3 + 1] = (Math.random() - 0.5) * 20 * (1.0 - galR / 46);
        posScatter[i * 3 + 2] = Math.sin(armAngle) * galR;

        const cIdx = Math.min(greens.length - 1, Math.floor(shell * (greens.length - 0.08)));
        const col = greens[cIdx];
        const v = 0.85 + Math.random() * 0.25;
        colors[i * 3] = col.r * v;
        colors[i * 3 + 1] = col.g * v;
        colors[i * 3 + 2] = col.b * v;

        sizes[i] = 0.9 + Math.random() * 1.2;
        phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posTree, 3));
    geo.setAttribute('aPosTree', new THREE.BufferAttribute(posTree, 3));
    geo.setAttribute('aPosScatter', new THREE.BufferAttribute(posScatter, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    canopyMaterial = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        vertexColors: true,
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
            attribute float aSize;
            attribute float aPhase;
            uniform float uTime;
            uniform float uMorph;
            uniform float uPixelRatio;
            varying vec3 vColor;
            varying float vAlpha;
            ${ANTI_OCCLUSION_GLSL}

            void main() {
                vColor = color;
                vec3 treeP = aPosTree;
                treeP.x += sin(uTime * 1.1 + treeP.y * 0.35 + aPhase) * 0.05 * (1.0 - uMorph);
                treeP.z += cos(uTime * 1.0 + aPhase) * 0.04 * (1.0 - uMorph);

                vec3 scatP = aPosScatter;
                float ang = uTime * 0.10 * uMorph;
                float cs = cos(ang), sn = sin(ang);
                scatP.xz = mat2(cs, -sn, sn, cs) * scatP.xz;

                float m = smoothstep(0.0, 1.0, uMorph);
                vec3 wp = applyFocusClearanceWorld(mix(treeP, scatP, m));

                vAlpha = mix(0.90, 0.56, m) * mix(1.0, 0.40, uFocusDim);
                vec4 mv = viewMatrix * vec4(wp, 1.0);
                gl_PointSize = aSize * uPixelRatio * (120.0 / max(-mv.z, 1.0));
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float soft = smoothstep(0.5, 0.08, d);
                gl_FragColor = vec4(vColor, soft * vAlpha);
            }
        `,
    });

    const pts = new THREE.Points(geo, canopyMaterial);
    pts.frustumCulled = false;
    treeRoot.add(pts);
}

function createSparkleParticles(count, paletteHex, weights, alphaScale = 0.52) {
    const posTree = new Float32Array(count * 3);
    const posScatter = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius;
    const palette = paletteHex.map((hex) => new THREE.Color(hex));

    for (let i = 0; i < count; i++) {
        const u = Math.random();
        const t = 1.0 - Math.pow(1.0 - u, 0.58);
        const y = t * h - h / 2;
        const coneR = baseR * Math.pow(1.0 - t, 0.92);
        const r = Math.max(coneR * (0.86 + Math.random() * 0.18), 0.2);
        const angle = Math.random() * Math.PI * 2;

        posTree[i * 3] = Math.cos(angle) * r;
        posTree[i * 3 + 1] = y;
        posTree[i * 3 + 2] = Math.sin(angle) * r;

        const galR = 11 + Math.pow(Math.random(), 0.72) * 26;
        const armAngle = (i % 3) * ((Math.PI * 2) / 3) + galR * 0.17 + (Math.random() - 0.5) * 1.4;
        posScatter[i * 3] = Math.cos(armAngle) * galR;
        posScatter[i * 3 + 1] = (Math.random() - 0.5) * 22;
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

        sizes[i] = 0.72 + Math.random() * 1.1;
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

                float twinkle = 0.38 + 0.62 * pow(0.5 + 0.5 * sin(uTime * 3.0 + aPhase * 4.0), 2.0);
                vAlpha = twinkle * mix(uAlphaScale, 0.72, m) * mix(1.0, 0.42, uFocusDim);

                vec4 mv = viewMatrix * vec4(wp, 1.0);
                gl_PointSize = aSize * uPixelRatio * (88.0 / max(-mv.z, 1.0));
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float g = pow(smoothstep(0.5, 0.0, d), 2.2);
                gl_FragColor = vec4(vColor, g * vAlpha);
            }
        `,
    });

    const pts = new THREE.Points(geo, sparkleMaterial);
    pts.frustumCulled = false;
    treeRoot.add(pts);
}

function createSpiralRibbon(colorA = [1.0, 0.72, 0.22], colorB = [1.0, 0.96, 0.78], opacity = 0.72) {
    const count = 720;
    const posTree = new Float32Array(count * 3);
    const posScatter = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius + 0.32;

    for (let i = 0; i < count; i++) {
        const strand = i % 2;
        const frac = i / count;
        const y = frac * h - h / 2;
        const r = baseR * Math.pow(1.0 - frac, 0.92) + 0.14;
        const angle = frac * Math.PI * 11.0 + strand * Math.PI;

        posTree[i * 3] = Math.cos(angle) * r + (Math.random() - 0.5) * 0.14;
        posTree[i * 3 + 1] = y + (Math.random() - 0.5) * 0.12;
        posTree[i * 3 + 2] = Math.sin(angle) * r + (Math.random() - 0.5) * 0.14;

        const sr = 14 + Math.random() * 14;
        const sa = frac * Math.PI * 6 + strand * Math.PI;
        posScatter[i * 3] = Math.cos(sa) * sr;
        posScatter[i * 3 + 1] = (Math.random() - 0.5) * 14;
        posScatter[i * 3 + 2] = Math.sin(sa) * sr;

        sizes[i] = 0.85 + Math.random() * 0.85;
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
                vSpark = (0.55 + 0.45 * sin(uTime * 3.6 - aPhase)) * mix(1.0, 0.40, uFocusDim);
                vec4 mv = viewMatrix * vec4(wp, 1.0);
                gl_PointSize = aSize * uPixelRatio * (108.0 / max(-mv.z, 1.0));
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
                float g = pow(smoothstep(0.5, 0.0, d), 2.1);
                vec3 col = mix(uColA, uColB, g);
                gl_FragColor = vec4(col, g * vSpark * uOpacity);
            }
        `,
    });

    const ribbon = new THREE.Points(geo, ribbonMaterial);
    ribbon.frustumCulled = false;
    treeRoot.add(ribbon);
}

/** 辅助：在树冠外缘生成黄金螺旋均匀点位，不堆叠不稀疏 */
function sampleTreeSurfacePos(index, total, tMin = 0.08, tMax = 0.90, radiusPad = 0.22) {
    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius;
    const frac = (index + 0.5) / total;
    const t = tMin + frac * (tMax - tMin);
    const y = t * h - h / 2;
    const r = Math.max(baseR * Math.pow(1.0 - t, 0.92), 0.75) + radiusPad;
    // 黄金角 137.5° 分布保证 360° 各个方向匀称饱满
    const angle = index * 2.3999632 + 0.4;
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

function addInstancedKind(geo, mat, count, kindName, scaleRange, upright = false) {
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    treeRoot.add(mesh);
    instancedMeshes.push(mesh);

    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius;

    for (let i = 0; i < count; i++) {
        const u = Math.random();
        const t = 1.0 - Math.pow(1.0 - u, 0.60);
        const y = t * (h * 0.92) - h / 2 + 0.4;
        const rMax = Math.max(baseR * Math.pow(1.0 - t, 0.92), 0.55);
        const r = rMax * (0.88 + Math.random() * 0.16);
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
 * EDITION 1: 🏙️ 墨尔本城市地标树 (Photo 1 — St Paul's / City Square Edition!)
 * ========================================================================= */

function buildCityLandmarkTree(q) {
    // 深邃厚实的墨绿真松树冠（高度还原图一深绿圆锥质感）
    createCanopyParticles(
        Math.round(q.foliagePoints * 0.78),
        [0x041d13, 0x093020, 0x0f4730, 0x165e41, 0x207552],
        0.95,
        0 // 紧实饱满的经典圣诞圆锥
    );

    // 温暖微闪的圣诞串灯微光
    createSparkleParticles(
        Math.round(q.foliagePoints * 0.22),
        [0xffe28a, 0xffc857, 0xff4d5a, 0xfff5d6],
        [0.48, 0.26, 0.14, 0.12],
        0.44
    );

    // 1. 基础 InstancedMesh 挂件：澳网荧光黄网球、AFL 红橄榄球、MELBOURNE ❤️ 咖啡杯、暖金小灯珠
    const geoTennis = new THREE.SphereGeometry(0.46, 18, 14);
    const matTennis = new THREE.MeshStandardMaterial({
        map: createTennisBallTexture(),
        roughness: 0.85,
        metalness: 0.02,
        emissive: 0x384200,
        emissiveIntensity: 0.22,
    });
    addInstancedKind(geoTennis, matTennis, 24, 'TENNIS', [0.92, 1.18], false);

    const geoFooty = new THREE.SphereGeometry(0.46, 16, 14);
    geoFooty.scale(0.68, 1.16, 0.68); // 经典澳式橄榄球椭球比例
    const matFooty = new THREE.MeshPhysicalMaterial({
        map: createSherrinFootyTexture(),
        roughness: 0.34,
        metalness: 0.08,
        clearcoat: 0.45,
        emissive: 0x3b0508,
        emissiveIntensity: 0.25,
    });
    addInstancedKind(geoFooty, matFooty, 20, 'FOOTY', [0.95, 1.22], false);

    const geoCup = new THREE.CylinderGeometry(0.28, 0.20, 0.64, 14);
    const matCup = new THREE.MeshStandardMaterial({
        map: createMelbourneHeartCoffeeTexture(),
        roughness: 0.46,
        metalness: 0.06,
        emissive: 0x1e1308,
        emissiveIntensity: 0.18,
    });
    addInstancedKind(geoCup, matCup, 22, 'COFFEE_HEART', [0.95, 1.2], true);

    // 点缀其间的精致小金球与红莓灯珠
    const geoMiniOrb = new THREE.SphereGeometry(0.18, 10, 10);
    const matGoldOrb = new THREE.MeshStandardMaterial({
        color: 0xffd266,
        metalness: 0.9,
        roughness: 0.16,
        emissive: 0x5c3a06,
        emissiveIntensity: 0.38,
    });
    addInstancedKind(geoMiniOrb, matGoldOrb, Math.round(q.ornamentCount * 0.26), 'GOLD_BEAD', [0.7, 1.15], false);

    // 2. 满树标志性 3D 大红丝绒蝴蝶结 (Crimson Satin Bows — 图一最醒目元素！)
    const bowMat = new THREE.MeshPhysicalMaterial({
        color: 0xc8142b,
        roughness: 0.32,
        metalness: 0.12,
        clearcoat: 0.45,
        emissive: 0x45040d,
        emissiveIntensity: 0.32,
    });
    const bowCount = 44;
    for (let i = 0; i < bowCount; i++) {
        const pos = sampleTreeSurfacePos(i, bowCount, 0.06, 0.91, 0.30);
        const bow = createSculptedCrimsonBow(bowMat);
        registerBespokeCharm(bow, pos, 0.82 + (i % 3) * 0.10, true);
    }

    // 3. 经典墨尔本蓝白街道名路牌柱 (AC/DC Lane, Degraves St, Lygon St, Flinders St, Hosier Ln, Bourke St!)
    const streetNames = [
        ['AC/DC Lane', 'Degraves St'],
        ['Lygon St', 'Flinders St'],
        ['Hosier Lane', 'Collins St'],
        ['Swanston St', 'Bourke St'],
        ['Chapel St', 'Brunswick St'],
        ['St Kilda Rd', 'Yarra Prom'],
    ];
    streetNames.forEach(([line1, line2], i) => {
        const pos = sampleTreeSurfacePos(i * 3 + 1, streetNames.length * 3, 0.12, 0.78, 0.42);
        const post = createStreetSignCharm(line1, line2);
        registerBespokeCharm(post, pos, 0.92, true);
    });

    // 4. 挂在树冠上的 3D 迷你精雕墨尔本地标挂件（直接致敬图一树上的微缩建筑！）
    const miniBuilders = [
        () => createMiniFlindersCharm(),
        () => createMiniArtsCentreCharm(),
        () => createMiniStateLibraryCharm(),
        () => createMiniTramCharm(),
        () => createMiniSunflowerWattleCharm(),
    ];
    const charmTotal = 20;
    for (let i = 0; i < charmTotal; i++) {
        const builder = miniBuilders[i % miniBuilders.length];
        const pos = sampleTreeSurfacePos(i * 2 + 1, charmTotal * 2, 0.10, 0.80, 0.45);
        registerBespokeCharm(builder(), pos, 0.96, true);
    }

    // 5. 树顶：双层镂空立体金属金星 (Double-Nested Hollow Gold Wireframe Star — 精准还原图一树顶!)
    createDoubleHollowGoldStarTopper();
}

/** 雕刻 3D 红色丝绒蝴蝶结 */
function createSculptedCrimsonBow(mat) {
    const g = new THREE.Group();
    // 左右鼓起丝带耳环
    [-0.42, 0.42].forEach((sx) => {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 8, 16), mat);
        loop.position.set(sx * 0.82, 0.08, 0);
        loop.scale.set(1.25, 0.85, 0.55);
        loop.rotation.z = sx > 0 ? -0.22 : 0.22;
        g.add(loop);
    });
    // 中央打结
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), mat);
    knot.scale.set(1.0, 1.0, 0.7);
    g.add(knot);
    // 两条优雅飘落的燕尾缎带
    [-0.24, 0.24].forEach((tx) => {
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.82, 0.06), mat);
        tail.position.set(tx, -0.44, -0.02);
        tail.rotation.z = tx > 0 ? 0.24 : -0.24;
        g.add(tail);
    });
    return g;
}

/** 雕刻墨尔本经典蓝白街道名双路牌柱 */
function createStreetSignCharm(streetA, streetB) {
    const g = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0xb89458, roughness: 0.5, metalness: 0.35 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.0, 8), postMat);
    g.add(post);

    const makePlaque = (text, y, rotY) => {
        const tex = createStreetSignTexture(text);
        const mat = new THREE.MeshStandardMaterial({
            map: tex,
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

    g.add(makePlaque(streetA, 0.55, 0.15));
    g.add(makePlaque(streetB, 0.12, -0.18));
    g.rotation.z = 0.22;
    return g;
}

function createMiniFlindersCharm() {
    const g = new THREE.Group();
    const sand = new THREE.MeshStandardMaterial({ color: 0xe3ad5c, roughness: 0.5, emissive: 0x4a2f0e, emissiveIntensity: 0.32 });
    const domeM = new THREE.MeshStandardMaterial({ color: 0x3ba38e, roughness: 0.35, metalness: 0.4, emissive: 0x164a3e, emissiveIntensity: 0.45 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xffe9a6 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.62, 0.52), sand);
    g.add(base);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), domeM);
    dome.position.y = 0.31;
    g.add(dome);
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.56), glow);
    arch.position.y = -0.12;
    g.add(arch);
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
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.58, 0.48), ivory);
    g.add(body);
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

/** 树顶：双层镂空立体金属金星 (Photo 1 精确还原!) */
function createDoubleHollowGoldStarTopper() {
    topperGroup = new THREE.Group();
    topperGroup.position.set(0, CONFIG.tree.height / 2 + 1.4, 0);

    const goldWireMat = new THREE.MeshStandardMaterial({
        color: 0xffdf78,
        emissive: 0xd9961e,
        emissiveIntensity: 1.15,
        metalness: 0.94,
        roughness: 0.14,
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
            const p0 = pts[i];
            const p1 = pts[(i + 1) % 10];
            const dir = p1.clone().sub(p0);
            const bar = new THREE.Mesh(new THREE.CylinderGeometry(thickness, thickness, dir.length(), 8), goldWireMat);
            bar.position.copy(p0).addScaledVector(dir, 0.5);
            bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
            sg.add(bar);
        }
        return sg;
    };

    const starAssembly = new THREE.Group();
    const outerStar = makeHollowStar(1.85, 0.76, 0.065);
    const innerStar = makeHollowStar(1.12, 0.46, 0.05);
    const crossStar = makeHollowStar(1.35, 0.56, 0.045);
    crossStar.rotation.y = Math.PI / 2; // 立体正交双层镂空，任意角度都饱满！
    starAssembly.add(outerStar, innerStar, crossStar);

    topperSpinner = starAssembly;
    topperGroup.add(starAssembly);
    treeRoot.add(topperGroup);
}

/* =========================================================================
 * EDITION 2: 🌸 朗廷粉金玫瑰树 (Photo 2 — The Langham Melbourne Blush Edition!)
 * ========================================================================= */

function buildLanghamBlushTree(q) {
    // 朗廷经典深邃墨绿松树冠（作为衬托腮红粉玫瑰与香槟金灯的绝佳底色）
    createCanopyParticles(
        Math.round(q.foliagePoints * 0.74),
        [0x051c12, 0x0b2e1e, 0x13422b, 0x1c573a, 0x2a6e4c],
        0.92,
        14.0
    );

    // 树身深处点点温暖香槟金针灯与星钻粉微光
    createSparkleParticles(
        Math.round(q.foliagePoints * 0.26),
        [0xffe8a3, 0xffd782, 0xf8c8d4, 0xffffff],
        [0.48, 0.24, 0.16, 0.12],
        0.54
    );

    // 柔和香槟金与腮红粉双螺旋仙女灯带
    createSpiralRibbon([1.0, 0.80, 0.62], [1.0, 0.96, 0.90], 0.56);

    // 1. 朗廷经典大中小渐变球饰：珠光纯白球、星钻银球、腮红玫瑰金球、晶莹垂坠水晶棱
    const geoLargeOrb = new THREE.SphereGeometry(0.46, 18, 16);
    const geoMedOrb = new THREE.SphereGeometry(0.32, 16, 14);
    const geoIcicle = new THREE.OctahedronGeometry(0.24, 0);
    geoIcicle.scale(0.42, 2.2, 0.42);

    const matPearlWhite = new THREE.MeshPhysicalMaterial({
        color: 0xede5dc,
        roughness: 0.18,
        metalness: 0.15,
        clearcoat: 1.0,
        emissive: 0x241f1c,
        emissiveIntensity: 0.10,
    });
    const matFrostedSilver = new THREE.MeshStandardMaterial({
        color: 0xc8c6d2,
        roughness: 0.28,
        metalness: 0.80,
        emissive: 0x222030,
        emissiveIntensity: 0.14,
    });
    const matRoseGold = new THREE.MeshStandardMaterial({
        color: 0xe39fa6,
        roughness: 0.24,
        metalness: 0.72,
        emissive: 0x451a22,
        emissiveIntensity: 0.20,
    });
    const matChampagne = new THREE.MeshStandardMaterial({
        color: 0xf2d1a0,
        roughness: 0.2,
        metalness: 0.85,
        emissive: 0x4d3416,
        emissiveIntensity: 0.28,
    });

    const baseN = Math.round(q.ornamentCount * 0.42);
    addInstancedKind(geoLargeOrb, matPearlWhite, Math.round(baseN * 0.22), 'PEARL_ORB', [0.75, 1.25], false);
    addInstancedKind(geoLargeOrb, matFrostedSilver, Math.round(baseN * 0.26), 'SILVER_ORB', [0.70, 1.22], false);
    addInstancedKind(geoMedOrb, matRoseGold, Math.round(baseN * 0.28), 'ROSEGOLD_ORB', [0.75, 1.25], false);
    addInstancedKind(geoMedOrb, matChampagne, Math.round(baseN * 0.14), 'CHAMPAGNE_ORB', [0.70, 1.15], false);
    addInstancedKind(geoIcicle, matFrostedSilver, Math.round(baseN * 0.10), 'CRYSTAL_DROP', [0.85, 1.3], true);

    // 2. 3D 立体大朵腮红粉牡丹玫瑰 (Oversized Blush-Pink Silk Peonies — 浓郁腮红粉质感，防过曝泛白)
    const blushPetalMat = new THREE.MeshStandardMaterial({
        color: 0xeb9ea6,
        roughness: 0.58,
        metalness: 0.06,
        emissive: 0x4f1e26,
        emissiveIntensity: 0.18,
    });
    const peachPetalMat = new THREE.MeshStandardMaterial({
        color: 0xf0beaa,
        roughness: 0.56,
        metalness: 0.06,
        emissive: 0x4a291a,
        emissiveIntensity: 0.16,
    });
    const peonyCount = 34;
    for (let i = 0; i < peonyCount; i++) {
        const pos = sampleTreeSurfacePos(i, peonyCount, 0.06, 0.88, 0.36);
        const peony = createSculptedBlushPeony(i % 2 === 0 ? blushPetalMat : peachPetalMat);
        registerBespokeCharm(peony, pos, 0.90 + (i % 3) * 0.16, true);
    }

    // 3. 闪烁香槟金圣诞星花 (Glittering Champagne Poinsettias)
    const poinsettiaMat = new THREE.MeshStandardMaterial({
        color: 0xf5dfb8,
        roughness: 0.32,
        metalness: 0.65,
        emissive: 0x694d26,
        emissiveIntensity: 0.36,
    });
    const poinCount = 22;
    for (let i = 0; i < poinCount; i++) {
        const pos = sampleTreeSurfacePos(i * 2 + 1, poinCount * 2, 0.10, 0.86, 0.32);
        const flower = createSculptedPoinsettia(poinsettiaMat);
        registerBespokeCharm(flower, pos, 0.88 + (i % 2) * 0.16, true);
    }

    // 4. 树顶：腮红粉奢华垂坠丝绒大蝴蝶结 + 香槟水晶星顶饰 (Photo 2 精确还原!)
    createLanghamPinkBowTopper(blushPetalMat);

    // 5. 树底：朗廷标志性粉色大理石圆形贺卡底座地毯 ("FESTIVE GREETINGS · MELBOURNE")
    createLanghamMarbleCarpet();
}

/** 雕刻多层花瓣 3D 腮红粉牡丹玫瑰 */
function createSculptedBlushPeony(petalMat) {
    const g = new THREE.Group();
    const centerMat = new THREE.MeshStandardMaterial({ color: 0xffdf99, roughness: 0.4, emissive: 0x6b4a14, emissiveIntensity: 0.38 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), centerMat));

    // 外层 7 片舒展大花瓣
    for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), petalMat);
        p.scale.set(1.15, 0.9, 0.32);
        p.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0.04);
        p.rotation.z = a;
        p.rotation.y = 0.25;
        g.add(p);
    }
    // 内层 5 片微卷花蕊瓣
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

/** 雕刻 6 瓣香槟金星形圣诞花 */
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
    const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.10, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffe9a6 })
    );
    g.add(core);
    return g;
}

function createLanghamPinkBowTopper(bowMat) {
    topperGroup = new THREE.Group();
    topperGroup.position.set(0, CONFIG.tree.height / 2 + 1.15, 0);

    const bow = createSculptedCrimsonBow(bowMat);
    bow.scale.setScalar(2.2);
    topperGroup.add(bow);

    // 背后点缀柔和珍珠银星芒
    const starMat = new THREE.MeshStandardMaterial({
        color: 0xfff3e8,
        emissive: 0xffd2a8,
        emissiveIntensity: 1.15,
        metalness: 0.85,
        roughness: 0.15,
    });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), starMat);
    star.position.y = 0.55;
    star.scale.set(0.75, 1.45, 0.35);
    topperGroup.add(star);

    topperBillboard = topperGroup;
    treeRoot.add(topperGroup);
}

/** 朗廷标志性粉色大理石圆形底座地毯 ("FESTIVE GREETINGS · MELBOURNE") */
function createLanghamMarbleCarpet() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const cx = size / 2, cy = size / 2;

    // 柔和腮红粉大理石纹理底座
    const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, size / 2);
    g.addColorStop(0, '#ead4d8');
    g.addColorStop(0.65, '#dfc0c6');
    g.addColorStop(0.95, '#cda9b0');
    g.addColorStop(1, '#b58d95');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 - 4, 0, Math.PI * 2);
    ctx.fill();

    // 柔和白色大理石斜纹
    ctx.strokeStyle = 'rgba(255, 250, 250, 0.32)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.moveTo(20 + i * 55, 40);
        ctx.quadraticCurveTo(cx + Math.sin(i) * 90, cy, size - 30 - i * 40, size - 40);
        ctx.stroke();
    }

    // 金色复古同心细边环
    ctx.strokeStyle = 'rgba(130, 86, 76, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 - 20, 0, Math.PI * 2);
    ctx.stroke();

    // 环绕文字（致敬朗廷酒店底座印字）
    ctx.fillStyle = '#4a2b30';
    ctx.font = '600 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('FESTIVE GREETINGS', cx, size - 56);
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillText('from Melbourne Southbank', cx, size - 30);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.75,
        metalness: 0.06,
        emissive: 0x3b2228,
        emissiveIntensity: 0.30,
        transparent: true,
        opacity: 0.95,
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(9.2, 64), mat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = -CONFIG.tree.height / 2 - 0.15;
    baseCarpetMesh = disc;
    treeRoot.add(disc);
}

/* =========================================================================
 * EDITION 3: 🌿 南半球盛夏桉树金合欢树 (Original Native Australian Edition)
 * ========================================================================= */

function buildBotanicalWattleTree(q) {
    createCanopyParticles(
        Math.round(q.foliagePoints * 0.72),
        [0x062921, 0x0d4537, 0x186653, 0x2f8772, 0x52a38e],
        0.92,
        15.0
    );

    createSparkleParticles(
        Math.round(q.foliagePoints * 0.28),
        [0xffd24c, 0xf59e3d, 0x64d2b4, 0xe63946, 0xb497ff],
        [0.40, 0.18, 0.16, 0.13, 0.13],
        0.52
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

    const total = q.ornamentCount;
    addInstancedKind(geoOcta, matFedGold, Math.round(total * 0.26), 'FED_GOLD', [0.55, 1.0], false);
    addInstancedKind(geoSphere, matWattle, Math.round(total * 0.25), 'WATTLE', [0.52, 0.92], false);
    addInstancedKind(geoSphere, matCrimson, Math.round(total * 0.17), 'BOTTLEBRUSH', [0.55, 0.95], false);
    addInstancedKind(geoOcta, matJacaranda, Math.round(total * 0.15), 'JACARANDA', [0.54, 0.96], false);
    addInstancedKind(geoBox, matBathingBox, Math.round(total * 0.10), 'BRIGHTON', [0.68, 1.02], true);
    addInstancedKind(geoCup, matCoffeeCup, Math.round(total * 0.07), 'FLAT_WHITE', [0.88, 1.25], true);

    createCommonwealthTopper();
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
 * 每帧统一更新（三版本共享流畅变形 + 特写防遮拦）
 * ========================================================================= */

export function updateMelbourneTree(dt, elapsed) {
    const targetMorph = STATE.mode === 'TREE' ? 0.0 : 1.0;
    const targetFocus = STATE.mode === 'FOCUS' ? 1.0 : 0.0;
    morphValue = THREE.MathUtils.lerp(morphValue, targetMorph, 1 - Math.exp(-3.2 * dt));
    focusDim = THREE.MathUtils.lerp(focusDim, targetFocus, 1 - Math.exp(-5.0 * dt));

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

    // 1. 更新所有 InstancedMesh 挂件
    for (let i = 0; i < ornaments.length; i++) {
        const o = ornaments[i];
        o.curPos.lerp(isTree ? o.posTree : o.posScatter, posLerp);

        if (isTree) {
            if (o.upright) {
                o.rot.x = THREE.MathUtils.lerp(o.rot.x, Math.sin(elapsed * 1.4 + o.phase) * 0.1, posLerp);
                o.rot.z = THREE.MathUtils.lerp(o.rot.z, Math.cos(elapsed * 1.2 + o.phase) * 0.1, posLerp);
                o.rot.y += 0.35 * dt;
            } else {
                o.rot.y += 0.50 * dt;
                o.rot.x += 0.18 * dt;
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

        const scalePulse = (isTree ? o.baseScale * (0.95 + 0.06 * Math.sin(elapsed * 2.2 + o.phase)) : o.baseScale * 0.84) * clearScale;
        _dummy.position.copy(_renderLocalPos);
        _dummy.rotation.copy(o.rot);
        _dummy.scale.setScalar(scalePulse);
        _dummy.updateMatrix();
        o.mesh.setMatrixAt(o.index, _dummy.matrix);
    }

    for (let m = 0; m < instancedMeshes.length; m++) {
        instancedMeshes[m].instanceMatrix.needsUpdate = true;
    }

    // 2. 更新所有精雕多部件 3D 挂件（红蝴蝶结、路牌、迷你地标、立体粉牡丹）
    for (let i = 0; i < bespokeCharms.length; i++) {
        const c = bespokeCharms[i];
        c.curPos.lerp(isTree ? c.posTree : c.posScatter, posLerp);
        _renderLocalPos.copy(c.curPos);

        let clearScale = 1.0;
        if (focusDim > 0.005) {
            clearScale = applyCorridorClearance(_renderLocalPos, c.phase);
        }
        c.mesh.position.copy(_renderLocalPos);
        c.mesh.scale.setScalar(c.baseScale * (isTree ? 1.0 : 0.85) * clearScale);

        if (isTree && c.faceOutward) {
            // 始终面朝树冠外侧展示精致正面
            _axisCenter.set(0, c.mesh.position.y, 0).applyMatrix4(mainGroup.matrixWorld);
            c.mesh.up.set(0, 1, 0);
            c.mesh.lookAt(_axisCenter);
            c.mesh.rotateY(Math.PI);
        } else {
            c.mesh.rotation.x += c.spin.x * dt;
            c.mesh.rotation.y += c.spin.y * dt;
        }
    }

    // 3. 更新树顶星饰与朗廷粉大理石圆毯
    if (topperGroup) {
        const targetY = isTree
            ? CONFIG.tree.height / 2 + 1.35
            : STATE.mode === 'FOCUS'
                ? CONFIG.tree.height / 2 + 5.8
                : CONFIG.tree.height / 2 + 3.4;
        topperGroup.position.y = THREE.MathUtils.lerp(topperGroup.position.y, targetY, posLerp);

        if (topperBillboard) {
            topperBillboard.lookAt(camera.position);
        }
        if (topperSpinner) {
            topperSpinner.rotation.y += 0.52 * dt;
        }
    }

    if (baseCarpetMesh) {
        const targetOp = isTree ? 0.94 : 0.16;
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
 * 特色程序化挂件贴图（澳网网球 / AFL 橄榄球 / 蓝白路牌 / 咖啡杯 / 彩虹小屋）
 * ========================================================================= */

function createTennisBallTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d4e823';
    ctx.fillRect(0, 0, 256, 128);

    // 柔和毛毡噪点
    for (let i = 0; i < 1200; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,180,0.22)' : 'rgba(130,150,0,0.16)';
        ctx.fillRect((i * 53) % 256, (i * 29) % 128, 2, 2);
    }
    // 标志性白色网球弧形缝线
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

    // 皮革四片缝合暗线
    ctx.strokeStyle = '#730c14';
    ctx.lineWidth = 3;
    [64, 128, 192].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 128);
        ctx.stroke();
    });

    // 标志性白色澳式橄榄球系带 (Sherrin Laces)
    ctx.strokeStyle = '#fff9ee';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(128, 34);
    ctx.lineTo(128, 94);
    ctx.stroke();
    for (let y = 42; y <= 86; y += 11) {
        ctx.beginPath();
        ctx.moveTo(116, y);
        ctx.lineTo(140, y);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createStreetSignTexture(name) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    // 墨尔本经典海军蓝白边街道铭牌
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
    // 黑色外带咖啡杯盖与杯身 + 金棕防烫杯套 + MELBOURNE ❤️（精准还原图一咖啡杯！）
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
