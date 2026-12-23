/**
 * 墨尔本特色圣诞树主体（含明信片特写「防遮拦」视线安全通道）：
 * - Layer A (NormalBlending 深翠桉树针叶粒子) + Layer B (金合欢/红千层/蓝花楹星火)
 * - 双螺旋金合欢流光灯带
 * - InstancedMesh 墨尔本装饰物（联邦广场金晶、金合欢、红千层、蓝花楹、彩虹小屋、Flat White）
 * - 特写防遮拦 (Anti-Occlusion Shield)：进入 FOCUS 模式时，靠近镜头→明信片视线走廊内的粒子与挂饰自动向四周柔缓退散成环形散景光晕并轻微降亮，绝不遮挡明信片画面！
 * - 树顶：七角澳洲联邦之星 + 绕行南十字星光环
 */
import * as THREE from 'three';
import { CONFIG, STATE } from './config.js';
import { mainGroup, camera } from './scene.js';

let canopyMaterial = null;
let sparkleMaterial = null;
let ribbonMaterial = null;
let topperGroup = null;
let commonwealthStar = null;
let cruxHaloRing = null;

let morphValue = 0;
let focusDim = 0;

const ornaments = [];
const instancedMeshes = [];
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

// 共用 GLSL 视线防遮拦退散函数（直接在世界空间退散，100% 兼容 WebGL1/WebGL2）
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

        // 清理位于镜头前方到明信片后方 24 单位范围内的视觉走廊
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
            // 若粒子在明信片与镜头之间，顺带推后，彻底杜绝前景遮挡
            if (proj < 14.8) {
                wp += rayDir * ((14.8 - proj) * 1.18 * uFocusDim);
            }
        }
        return wp;
    }
`;

export function buildMelbourneTree(quality) {
    createEucalyptusCanopy(Math.round(quality.foliagePoints * 0.72));
    createBotanicalSparkles(Math.round(quality.foliagePoints * 0.28));
    createGoldenSpiralRibbon();
    createMelbourneOrnaments(quality.ornamentCount);
    createCommonwealthTopper();
}

/** Layer A: 深邃浓郁的银蓝桉树叶体积粒子 */
function createEucalyptusCanopy(count) {
    const posTree = new Float32Array(count * 3);
    const posScatter = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius;

    const greens = [
        new THREE.Color(0x062921),
        new THREE.Color(0x0d4537),
        new THREE.Color(0x186653),
        new THREE.Color(0x2f8772),
        new THREE.Color(0x52a38e),
    ];

    for (let i = 0; i < count; i++) {
        const u = Math.random();
        const t = 1.0 - Math.pow(1.0 - u, 0.56);
        const y = t * h - h / 2;

        const tierWave = 1.0 + 0.14 * Math.sin(t * Math.PI * 15.0);
        const coneR = baseR * Math.pow(1.0 - t, 0.92) * tierWave;

        const shell = Math.random() < 0.72 ? 0.68 + Math.random() * 0.34 : 0.16 + Math.random() * 0.52;
        const r = Math.max(coneR * shell, 0.16);
        const angle = Math.random() * Math.PI * 2;

        posTree[i * 3] = Math.cos(angle) * r;
        posTree[i * 3 + 1] = y + (Math.random() - 0.5) * 0.3;
        posTree[i * 3 + 2] = Math.sin(angle) * r;

        const galR = 12 + Math.pow(Math.random(), 0.72) * 24;
        const armAngle = (i % 3) * ((Math.PI * 2) / 3) + galR * 0.15 + (Math.random() - 0.5) * 1.5;
        posScatter[i * 3] = Math.cos(armAngle) * galR;
        posScatter[i * 3 + 1] = (Math.random() - 0.5) * 20 * (1.0 - galR / 46);
        posScatter[i * 3 + 2] = Math.sin(armAngle) * galR;

        const cIdx = Math.min(greens.length - 1, Math.floor(shell * (greens.length - 0.1)));
        const col = greens[cIdx];
        const v = 0.85 + Math.random() * 0.25;
        colors[i * 3] = col.r * v;
        colors[i * 3 + 1] = col.g * v;
        colors[i * 3 + 2] = col.b * v;

        sizes[i] = 0.85 + Math.random() * 1.15;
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
                treeP.x += sin(uTime * 1.2 + treeP.y * 0.35 + aPhase) * 0.06 * (1.0 - uMorph);
                treeP.z += cos(uTime * 1.0 + aPhase) * 0.05 * (1.0 - uMorph);

                vec3 scatP = aPosScatter;
                float ang = uTime * 0.10 * uMorph;
                float cs = cos(ang), sn = sin(ang);
                scatP.xz = mat2(cs, -sn, sn, cs) * scatP.xz;

                float m = smoothstep(0.0, 1.0, uMorph);
                vec3 wp = applyFocusClearanceWorld(mix(treeP, scatP, m));

                vAlpha = mix(0.86, 0.56, m) * mix(1.0, 0.42, uFocusDim);
                vec4 mv = viewMatrix * vec4(wp, 1.0);
                gl_PointSize = aSize * uPixelRatio * (115.0 / max(-mv.z, 1.0));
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

    const mesh = new THREE.Points(geo, canopyMaterial);
    mesh.frustumCulled = false;
    mainGroup.add(mesh);
}

/** Layer B: 轻盈璀璨的澳洲金合欢 / 红千层 / 蓝花楹星芒粒子 */
function createBotanicalSparkles(count) {
    const posTree = new Float32Array(count * 3);
    const posScatter = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius;

    const palette = [
        new THREE.Color(0xffd24c),
        new THREE.Color(0xf59e3d),
        new THREE.Color(0x64d2b4),
        new THREE.Color(0xe63946),
        new THREE.Color(0xb497ff),
    ];
    const weights = [0.40, 0.18, 0.16, 0.13, 0.13];

    for (let i = 0; i < count; i++) {
        const u = Math.random();
        const t = 1.0 - Math.pow(1.0 - u, 0.58);
        const y = t * h - h / 2;
        const tierWave = 1.0 + 0.14 * Math.sin(t * Math.PI * 15.0);
        const coneR = baseR * Math.pow(1.0 - t, 0.92) * tierWave;
        const r = Math.max(coneR * (0.86 + Math.random() * 0.20), 0.22);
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

        sizes[i] = 0.75 + Math.random() * 1.15;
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
                vec3 scatP = aPosScatter;
                float ang = uTime * 0.13 * uMorph;
                float cs = cos(ang), sn = sin(ang);
                scatP.xz = mat2(cs, -sn, sn, cs) * scatP.xz;

                float m = smoothstep(0.0, 1.0, uMorph);
                vec3 wp = applyFocusClearanceWorld(mix(aPosTree, scatP, m));

                float twinkle = 0.42 + 0.58 * pow(0.5 + 0.5 * sin(uTime * 3.0 + aPhase * 4.0), 2.0);
                vAlpha = twinkle * mix(0.52, 0.74, m) * mix(1.0, 0.45, uFocusDim);

                vec4 mv = viewMatrix * vec4(wp, 1.0);
                gl_PointSize = aSize * uPixelRatio * (92.0 / max(-mv.z, 1.0));
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float g = pow(smoothstep(0.5, 0.0, d), 2.1);
                gl_FragColor = vec4(vColor, g * vAlpha);
            }
        `,
    });

    const pts = new THREE.Points(geo, sparkleMaterial);
    pts.frustumCulled = false;
    mainGroup.add(pts);
}

/** 2. 绕树盘旋的金合欢流光双螺旋灯带 */
function createGoldenSpiralRibbon() {
    const count = 780;
    const posTree = new Float32Array(count * 3);
    const posScatter = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius + 0.36;

    for (let i = 0; i < count; i++) {
        const strand = i % 2;
        const frac = i / count;
        const y = frac * h - h / 2;
        const r = baseR * Math.pow(1.0 - frac, 0.92) + 0.16;
        const angle = frac * Math.PI * 11.0 + strand * Math.PI;

        posTree[i * 3] = Math.cos(angle) * r + (Math.random() - 0.5) * 0.16;
        posTree[i * 3 + 1] = y + (Math.random() - 0.5) * 0.14;
        posTree[i * 3 + 2] = Math.sin(angle) * r + (Math.random() - 0.5) * 0.16;

        const sr = 14 + Math.random() * 14;
        const sa = frac * Math.PI * 6 + strand * Math.PI;
        posScatter[i * 3] = Math.cos(sa) * sr;
        posScatter[i * 3 + 1] = (Math.random() - 0.5) * 14;
        posScatter[i * 3 + 2] = Math.sin(sa) * sr;

        sizes[i] = 0.95 + Math.random() * 0.9;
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
                vSpark = (0.55 + 0.45 * sin(uTime * 3.6 - aPhase)) * mix(1.0, 0.42, uFocusDim);
                vec4 mv = viewMatrix * vec4(wp, 1.0);
                gl_PointSize = aSize * uPixelRatio * (118.0 / max(-mv.z, 1.0));
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            varying float vSpark;
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float g = pow(smoothstep(0.5, 0.0, d), 2.1);
                vec3 col = mix(vec3(1.0, 0.72, 0.22), vec3(1.0, 0.96, 0.78), g);
                gl_FragColor = vec4(col, g * vSpark * 0.76);
            }
        `,
    });

    const ribbon = new THREE.Points(geo, ribbonMaterial);
    ribbon.frustumCulled = false;
    mainGroup.add(ribbon);
}

/** 3. 墨尔本特色 3D 装饰物（全部 InstancedMesh + 防遮拦退散） */
function createMelbourneOrnaments(totalCount) {
    const geoOcta = new THREE.OctahedronGeometry(0.36, 0);
    const geoSphere = new THREE.SphereGeometry(0.30, 14, 14);
    const geoBox = new THREE.BoxGeometry(0.54, 0.58, 0.46);
    const geoCup = new THREE.CylinderGeometry(0.21, 0.15, 0.48, 12);

    const matFedGold = new THREE.MeshStandardMaterial({
        color: 0xf4c552,
        metalness: 0.92,
        roughness: 0.18,
        emissive: 0x3a2400,
        emissiveIntensity: 0.28,
    });
    const matWattle = new THREE.MeshStandardMaterial({
        color: 0xffc633,
        metalness: 0.45,
        roughness: 0.28,
        emissive: 0x5c3900,
        emissiveIntensity: 0.34,
    });
    const matCrimson = new THREE.MeshPhysicalMaterial({
        color: 0xc92434,
        metalness: 0.22,
        roughness: 0.16,
        clearcoat: 1.0,
        emissive: 0x36040a,
        emissiveIntensity: 0.28,
    });
    const matJacaranda = new THREE.MeshStandardMaterial({
        color: 0x9b7bf2,
        metalness: 0.62,
        roughness: 0.2,
        emissive: 0x2b1560,
        emissiveIntensity: 0.36,
    });
    const matBathingBox = new THREE.MeshStandardMaterial({
        map: createBrightonBoxTexture(),
        roughness: 0.38,
        metalness: 0.12,
        emissive: 0x100e0a,
        emissiveIntensity: 0.15,
    });
    const matCoffeeCup = new THREE.MeshStandardMaterial({
        map: createFlatWhiteTexture(),
        roughness: 0.42,
        metalness: 0.08,
        emissive: 0x181008,
        emissiveIntensity: 0.15,
    });

    const kinds = [
        { name: 'FED_GOLD',    geo: geoOcta,   mat: matFedGold,    weight: 0.26, scale: [0.55, 1.0] },
        { name: 'WATTLE',      geo: geoSphere, mat: matWattle,     weight: 0.25, scale: [0.52, 0.92] },
        { name: 'BOTTLEBRUSH', geo: geoSphere, mat: matCrimson,    weight: 0.17, scale: [0.55, 0.95] },
        { name: 'JACARANDA',   geo: geoOcta,   mat: matJacaranda,  weight: 0.15, scale: [0.54, 0.96] },
        { name: 'BRIGHTON',    geo: geoBox,    mat: matBathingBox, weight: 0.10, scale: [0.68, 1.02] },
        { name: 'FLAT_WHITE',  geo: geoCup,    mat: matCoffeeCup,  weight: 0.07, scale: [0.88, 1.25] },
    ];

    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius;

    kinds.forEach((kind) => {
        const count = Math.max(12, Math.round(totalCount * kind.weight));
        const mesh = new THREE.InstancedMesh(kind.geo, kind.mat, count);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.frustumCulled = false;
        mainGroup.add(mesh);
        instancedMeshes.push(mesh);

        for (let i = 0; i < count; i++) {
            const u = Math.random();
            const t = 1.0 - Math.pow(1.0 - u, 0.62);
            const y = t * (h * 0.92) - h / 2 + 0.5;
            const tierWave = 1.0 + 0.13 * Math.sin(t * Math.PI * 15.0);
            const rMax = Math.max(baseR * Math.pow(1.0 - t, 0.92) * tierWave, 0.6);
            const r = rMax * (0.88 + Math.random() * 0.18);
            const angle = Math.random() * Math.PI * 2;

            const posTree = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);

            const sr = 12 + Math.random() * 19;
            const st = Math.random() * Math.PI * 2;
            const sp = Math.acos(2 * Math.random() - 1);
            const posScatter = new THREE.Vector3(
                sr * Math.sin(sp) * Math.cos(st),
                sr * Math.cos(sp) * 0.65,
                sr * Math.sin(sp) * Math.sin(st)
            );

            const baseScale = kind.scale[0] + Math.random() * (kind.scale[1] - kind.scale[0]);
            const curPos = posTree.clone();
            const rot = new THREE.Euler(
                Math.random() * Math.PI,
                Math.random() * Math.PI * 2,
                Math.random() * Math.PI
            );

            ornaments.push({
                mesh,
                index: i,
                kind: kind.name,
                posTree,
                posScatter,
                curPos,
                rot,
                baseScale,
                spin: new THREE.Vector3(
                    (Math.random() - 0.5) * 1.4,
                    (Math.random() - 0.5) * 1.4,
                    (Math.random() - 0.5) * 1.4
                ),
                phase: Math.random() * Math.PI * 2,
            });
        }
    });
}

/** 4. 树顶：澳洲七角联邦星 + 绕行南十字星光环 */
function createCommonwealthTopper() {
    topperGroup = new THREE.Group();
    topperGroup.position.set(0, CONFIG.tree.height / 2 + 1.25, 0);

    const shape = new THREE.Shape();
    const points = 7;
    const outerR = 1.48;
    const innerR = 0.62;
    for (let i = 0; i < points * 2; i++) {
        const a = (i * Math.PI) / points + Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.30,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.08,
        bevelSegments: 2,
    });
    starGeo.center();

    const starMat = new THREE.MeshStandardMaterial({
        color: 0xffe082,
        emissive: 0xffaa1d,
        emissiveIntensity: 1.45,
        metalness: 0.92,
        roughness: 0.1,
    });

    commonwealthStar = new THREE.Mesh(starGeo, starMat);
    topperGroup.add(commonwealthStar);

    cruxHaloRing = new THREE.Group();
    cruxHaloRing.rotation.x = Math.PI * 0.38;
    cruxHaloRing.rotation.z = 0.25;

    const ringGeo = new THREE.TorusGeometry(2.25, 0.038, 10, 64);
    const ringMat = new THREE.MeshStandardMaterial({
        color: 0xffdf80,
        emissive: 0xffa828,
        emissiveIntensity: 0.85,
        metalness: 0.9,
        roughness: 0.15,
    });
    cruxHaloRing.add(new THREE.Mesh(ringGeo, ringMat));

    const miniStarGeo = new THREE.OctahedronGeometry(0.15, 0);
    const miniStarMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
    for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const ms = new THREE.Mesh(miniStarGeo, miniStarMat);
        ms.position.set(Math.cos(a) * 2.25, Math.sin(a) * 2.25, 0);
        cruxHaloRing.add(ms);
    }
    topperGroup.add(cruxHaloRing);

    mainGroup.add(topperGroup);
}

export function updateMelbourneTree(dt, elapsed) {
    const targetMorph = STATE.mode === 'TREE' ? 0.0 : 1.0;
    const targetFocus = STATE.mode === 'FOCUS' ? 1.0 : 0.0;
    const morphRate = 1 - Math.exp(-3.2 * dt);
    const focusRate = 1 - Math.exp(-5.0 * dt);

    morphValue = THREE.MathUtils.lerp(morphValue, targetMorph, morphRate);
    focusDim = THREE.MathUtils.lerp(focusDim, targetFocus, focusRate);

    // 同步当前特写明信片的世界坐标与视线方向，驱动防遮拦安全区
    mainGroup.updateMatrixWorld();
    camera.getWorldDirection(_camDir);
    _camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    _focusCenterWorld
        .copy(camera.position)
        .addScaledVector(_camDir, 10.6)
        .addScaledVector(_camUp, 0.45);

    const syncShaderUniforms = (mat) => {
        if (!mat) return;
        mat.uniforms.uTime.value = elapsed;
        mat.uniforms.uMorph.value = morphValue;
        mat.uniforms.uFocusDim.value = focusDim;
        mat.uniforms.uCamPos.value.copy(camera.position);
        mat.uniforms.uFocusCenter.value.copy(_focusCenterWorld);
    };
    syncShaderUniforms(canopyMaterial);
    syncShaderUniforms(sparkleMaterial);
    syncShaderUniforms(ribbonMaterial);

    const posLerp = 1 - Math.exp(-3.0 * dt);
    const isTree = STATE.mode === 'TREE';

    if (focusDim > 0.005) {
        _invMainMatrix.copy(mainGroup.matrixWorld).invert();
    }

    for (let i = 0; i < ornaments.length; i++) {
        const o = ornaments[i];
        const dst = isTree ? o.posTree : o.posScatter;
        o.curPos.lerp(dst, posLerp);

        if (isTree) {
            if (o.kind === 'FLAT_WHITE' || o.kind === 'BRIGHTON') {
                o.rot.x = THREE.MathUtils.lerp(o.rot.x, Math.sin(elapsed * 1.4 + o.phase) * 0.12, posLerp);
                o.rot.z = THREE.MathUtils.lerp(o.rot.z, Math.cos(elapsed * 1.2 + o.phase) * 0.12, posLerp);
                o.rot.y += 0.35 * dt;
            } else {
                o.rot.y += 0.55 * dt;
                o.rot.x += 0.2 * dt;
            }
        } else {
            o.rot.x += o.spin.x * dt;
            o.rot.y += o.spin.y * dt;
            o.rot.z += o.spin.z * dt;
        }

        _renderLocalPos.copy(o.curPos);
        let clearScaleFactor = 1.0;

        // 特写模式防遮拦：把挡在镜头与明信片前后的 3D 挂饰丝滑推向四周
        if (focusDim > 0.005) {
            _worldPos.copy(o.curPos).applyMatrix4(mainGroup.matrixWorld);
            _toPt.copy(_worldPos).sub(camera.position);
            const proj = _toPt.dot(_camDir);

            if (proj > -2.0 && proj < 36.0) {
                _closest.copy(camera.position).addScaledVector(_camDir, Math.max(proj, 0));
                _perp.copy(_worldPos).sub(_closest);
                const perpLen = _perp.length();
                const clearR = 10.5;

                if (perpLen < clearR) {
                    if (perpLen > 0.001) _perp.divideScalar(perpLen);
                    else _perp.set(Math.cos(o.phase), Math.sin(o.phase), 0.1).normalize();
                    const push = (1 - perpLen / clearR) * focusDim;
                    _worldPos.addScaledVector(_perp, push * 13.5);
                }
                if (proj < 16.0) {
                    _worldPos.addScaledVector(_camDir, (16.0 - proj) * 1.25 * focusDim);
                }
                _renderLocalPos.copy(_worldPos).applyMatrix4(_invMainMatrix);
            }
            clearScaleFactor = THREE.MathUtils.lerp(1.0, 0.62, focusDim);
        }

        const scalePulse = (isTree
            ? o.baseScale * (0.94 + 0.08 * Math.sin(elapsed * 2.5 + o.phase))
            : o.baseScale * 0.84) * clearScaleFactor;

        _dummy.position.copy(_renderLocalPos);
        _dummy.rotation.copy(o.rot);
        _dummy.scale.setScalar(scalePulse);
        _dummy.updateMatrix();
        o.mesh.setMatrixAt(o.index, _dummy.matrix);
    }

    for (let m = 0; m < instancedMeshes.length; m++) {
        instancedMeshes[m].instanceMatrix.needsUpdate = true;
    }

    if (commonwealthStar && topperGroup) {
        const targetY = isTree
            ? CONFIG.tree.height / 2 + 1.25
            : STATE.mode === 'FOCUS'
                ? CONFIG.tree.height / 2 + 5.6
                : CONFIG.tree.height / 2 + 3.4;
        topperGroup.position.y = THREE.MathUtils.lerp(topperGroup.position.y, targetY, posLerp);
        commonwealthStar.lookAt(camera.position);
        commonwealthStar.material.emissiveIntensity =
            (1.25 + 0.40 * Math.sin(elapsed * 2.2)) * THREE.MathUtils.lerp(1.0, 0.35, focusDim);

        cruxHaloRing.rotation.z += 0.65 * dt;
        cruxHaloRing.rotation.y += 0.35 * dt;
    }
}

function createBrightonBoxTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');

    const stripes = ['#d6323e', '#ede6d1', '#1b6496', '#ede6d1', '#f0a800', '#ede6d1', '#248c80'];
    const sw = c.width / stripes.length;
    stripes.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(i * sw, 0, sw + 1, c.height);
    });

    ctx.fillStyle = '#efe9dc';
    ctx.fillRect(0, 0, c.width, 16);
    ctx.fillStyle = '#182f4d';
    ctx.fillRect(42, 42, 44, 86);
    ctx.strokeStyle = '#f4c44e';
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, 40, 82);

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
    ctx.fillStyle = '#f2c45a';
    ctx.fillRect(0, 52, 128, 4);
    ctx.fillRect(0, 94, 128, 4);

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
