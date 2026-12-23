/**
 * Three.js 场景核心：
 * - 渲染器、相机、OrbitControls、RoomEnvironment、精确调校的 UnrealBloomPass
 * - 自定义 GLSL 墨尔本「一日四季」渐变天空穹顶（含落日余晖与太阳雨彩虹光弧）
 * - 精确排布的南十字星 (Crux) 与指极星 (Alpha/Beta Centauri) 南半球星空
 * - 雅拉河 (Yarra River) 自然波纹夜色倒影水面
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { CONFIG, MELBOURNE_THEMES, STATE } from './config.js';

export let scene;
export let camera;
export let renderer;
export let composer;
export let bloomPass;
export let controls;
export let mainGroup;
export let clock = new THREE.Clock();

let skyUniforms = null;
let waterUniforms = null;
let starFieldMat = null;
let cruxGroup = null;
let keyLight = null;
let rimLight = null;

const targetSkyTop = new THREE.Color();
const targetSkyMid = new THREE.Color();
const targetSkyHorizon = new THREE.Color();
const targetSkyGlow = new THREE.Color();
const targetFog = new THREE.Color();
const targetWater = new THREE.Color();
const targetKeyColor = new THREE.Color();
const targetRimColor = new THREE.Color();

export function initScene(quality) {
    const container = document.getElementById('canvas-container');
    const theme = MELBOURNE_THEMES[STATE.weather];

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(theme.fogColor, theme.fogDensity);

    camera = new THREE.PerspectiveCamera(
        CONFIG.camera.fov,
        window.innerWidth / window.innerHeight,
        0.1,
        400
    );
    camera.position.set(...CONFIG.camera.initPos);

    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.pixelRatio));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    mainGroup = new THREE.Group();
    mainGroup.position.y = CONFIG.tree.centerY;
    scene.add(mainGroup);

    setupLights(theme);
    setupSkyDome(theme);
    setupSouthernHemisphereSky();
    setupYarraWater(theme);
    setupControls();
    setupPostProcessing(theme);

    applyThemeTargets(STATE.weather, true);
    window.addEventListener('resize', onResize);
}

function setupLights(theme) {
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.45));

    // 树心克制的温暖金光（不再过曝）
    const coreLight = new THREE.PointLight(0xffb84d, 2.0, 22, 1.6);
    coreLight.position.set(0, 0.8, 0);
    mainGroup.add(coreLight);

    const topLight = new THREE.PointLight(0xffe082, 2.1, 18, 1.7);
    topLight.position.set(0, CONFIG.tree.height / 2 + 1.4, 0);
    mainGroup.add(topLight);

    keyLight = new THREE.DirectionalLight(theme.keyLight, theme.keyIntensity);
    keyLight.position.set(22, 18, 26);
    scene.add(keyLight);

    rimLight = new THREE.DirectionalLight(theme.rimLight, theme.rimIntensity);
    rimLight.position.set(-24, 14, -18);
    scene.add(rimLight);
}

function setupSkyDome(theme) {
    skyUniforms = {
        uTop: { value: new THREE.Color(theme.skyTop) },
        uMid: { value: new THREE.Color(theme.skyMid) },
        uHorizon: { value: new THREE.Color(theme.skyHorizon) },
        uGlow: { value: new THREE.Color(theme.skyGlow) },
        uTime: { value: 0 },
        uRainbow: { value: 0 },
    };

    const skyGeo = new THREE.SphereGeometry(185, 36, 24);
    const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: skyUniforms,
        vertexShader: `
            varying vec3 vWorldPos;
            void main() {
                vec4 wp = modelMatrix * vec4(position, 1.0);
                vWorldPos = wp.xyz;
                gl_Position = projectionMatrix * viewMatrix * wp;
            }
        `,
        fragmentShader: `
            uniform vec3 uTop;
            uniform vec3 uMid;
            uniform vec3 uHorizon;
            uniform vec3 uGlow;
            uniform float uTime;
            uniform float uRainbow;
            varying vec3 vWorldPos;

            void main() {
                vec3 dir = normalize(vWorldPos);
                float h = clamp(dir.y, -0.25, 1.0);

                vec3 col = mix(uHorizon, uMid, smoothstep(-0.04, 0.25, h));
                col = mix(col, uTop, smoothstep(0.22, 0.80, h));

                // 圣基尔达海湾落日方向克制的柔光（避免过曝）
                vec3 sunDir = normalize(vec3(-0.38, 0.05, -0.92));
                float sunDot = max(dot(dir, sunDir), 0.0);
                float horizonBand = exp(-abs(h - 0.01) * 14.0);
                col += uGlow * (pow(sunDot, 7.0) * 0.30 + horizonBand * 0.16);

                // 墨尔本“一日四季”太阳雨时的隐约彩虹光弧
                if (uRainbow > 0.01) {
                    vec3 bowCenter = normalize(vec3(0.45, -0.05, -0.88));
                    float angle = acos(clamp(dot(dir, bowCenter), -1.0, 1.0));
                    float band = smoothstep(0.45, 0.50, angle) * (1.0 - smoothstep(0.56, 0.61, angle));
                    float t = clamp((angle - 0.47) / 0.12, 0.0, 1.0);
                    vec3 rainbow = 0.5 + 0.5 * cos(6.28318 * (t * 0.8 + vec3(0.0, 0.33, 0.67)));
                    float aboveHorizon = smoothstep(0.0, 0.12, h);
                    col += rainbow * band * aboveHorizon * uRainbow * 0.25;
                }

                gl_FragColor = vec4(col, 1.0);
            }
        `,
    });

    scene.add(new THREE.Mesh(skyGeo, skyMat));
}

/** 绘制南半球夜空 + 精确比例的南十字座 (Crux) 与指极星 */
function setupSouthernHemisphereSky() {
    const count = 950;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(0.08 + Math.random() * 0.92);
        const r = 135 + Math.random() * 25;
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.cos(phi) - 6;
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        sizes[i] = 0.8 + Math.random() * 2.0;

        c.setHSL(0.58 + (Math.random() - 0.5) * 0.45, 0.35, 0.82 + Math.random() * 0.18);
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    starFieldMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        uniforms: {
            uTime: { value: 0 },
            uOpacity: { value: 0.78 },
        },
        vertexShader: `
            attribute float aSize;
            varying vec3 vColor;
            varying float vTwinkle;
            uniform float uTime;
            void main() {
                vColor = color;
                vTwinkle = 0.65 + 0.35 * sin(uTime * 1.8 + position.x * 0.13 + position.y * 0.19);
                vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = aSize * (210.0 / -mvPos.z);
                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vTwinkle;
            uniform float uOpacity;
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float alpha = smoothstep(0.5, 0.04, d) * vTwinkle * uOpacity;
                gl_FragColor = vec4(vColor, alpha);
            }
        `,
    });

    scene.add(new THREE.Points(starGeo, starFieldMat));

    // 南十字座 (Crux) + 指极星 (放在右上方开阔夜空，不与标题重叠)
    cruxGroup = new THREE.Group();
    cruxGroup.position.set(34, 24, -84);
    cruxGroup.rotation.z = -0.22;

    const cruxStars = [
        { pos: [0.0,  6.8, 0], size: 1.05, color: 0xffd2a1 }, // Gacrux
        { pos: [0.0, -7.2, 0], size: 1.35, color: 0xdff4ff }, // Acrux
        { pos: [5.4,  1.2, 0], size: 1.18, color: 0xe6f6ff }, // Mimosa
        { pos: [-4.6, 2.0, 0], size: 0.92, color: 0xeaf6ff }, // Imai
        { pos: [2.1, -2.5, 0], size: 0.62, color: 0xffe6b8 }, // Ginan
        { pos: [14.8, -2.2, 2], size: 1.12, color: 0xd9f0ff }, // Hadar
        { pos: [21.0, -5.0, 3], size: 1.25, color: 0xfff3cc }, // Alpha Centauri
    ];

    const starSpriteTex = createStarGlowTexture();
    cruxStars.forEach((s) => {
        const mat = new THREE.SpriteMaterial({
            map: starSpriteTex,
            color: s.color,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
            opacity: 0.95,
        });
        const sp = new THREE.Sprite(mat);
        sp.position.set(...s.pos);
        sp.scale.setScalar(s.size * 3.1);
        sp.userData.baseScale = s.size * 3.1;
        sp.userData.phase = Math.random() * Math.PI * 2;
        cruxGroup.add(sp);
    });

    const lineMat = new THREE.LineBasicMaterial({
        color: 0x99d6ff,
        transparent: true,
        opacity: 0.24,
        fog: false,
    });
    const crossVerts = [
        new THREE.Vector3(0.0, 6.8, 0),
        new THREE.Vector3(0.0, -7.2, 0),
        new THREE.Vector3(-4.6, 2.0, 0),
        new THREE.Vector3(5.4, 1.2, 0),
    ];
    cruxGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(crossVerts), lineMat));
    scene.add(cruxGroup);
}

/** 雅拉河自然微波夜间水面：无同心圆锯齿，带流动金波反射 */
function setupYarraWater(theme) {
    waterUniforms = {
        uTime: { value: 0 },
        uTint: { value: new THREE.Color(theme.waterTint) },
        uGlow: { value: new THREE.Color(theme.skyGlow) },
        uRain: { value: 0 },
    };

    const geo = new THREE.CircleGeometry(76, 72);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: waterUniforms,
        vertexShader: `
            varying vec3 vWorld;
            void main() {
                vec4 wp = modelMatrix * vec4(position, 1.0);
                vWorld = wp.xyz;
                gl_Position = projectionMatrix * viewMatrix * wp;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform vec3 uTint;
            uniform vec3 uGlow;
            uniform float uRain;
            varying vec3 vWorld;

            void main() {
                float dist = length(vWorld.xz);
                float edgeFade = 1.0 - smoothstep(28.0, 72.0, dist);

                // 多向自然雅拉河微波叠加（消除人工同心圆）
                float w1 = sin(vWorld.x * 0.42 + vWorld.z * 0.68 + uTime * 1.15);
                float w2 = cos(vWorld.x * 0.78 - vWorld.z * 0.35 - uTime * 0.85);
                float w3 = sin(vWorld.z * 1.45 + sin(vWorld.x * 0.5) * 1.6 + uTime * 1.6);
                float shimmer = (w1 * 0.4 + w2 * 0.35 + w3 * 0.25) * 0.5 + 0.5;
                float glint = pow(shimmer, 3.0);

                // 树影桉树青与金合欢暖光反射
                float treeReflect = exp(-dist * 0.105) * (0.42 + 0.32 * shimmer);
                float trackReflect = exp(-abs(dist - 11.2) * 0.72) * (0.34 + 0.25 * glint);
                // 远岸天际线水面倒影光带
                float skylineShimmer = smoothstep(14.0, 52.0, dist) * glint * 0.22;

                vec3 col = uTint;
                col += mix(vec3(0.16, 0.58, 0.46), vec3(0.95, 0.72, 0.30), 0.55) * treeReflect * 0.72;
                col += vec3(1.0, 0.82, 0.44) * trackReflect * 0.65;
                col += uGlow * (skylineShimmer + 0.08 * shimmer);
                col += vec3(0.55, 0.82, 1.0) * glint * uRain * 0.16;

                gl_FragColor = vec4(col, edgeFade * 0.90);
            }
        `,
    });

    const water = new THREE.Mesh(geo, mat);
    water.position.y = CONFIG.tree.waterY;
    scene.add(water);
}

function setupControls() {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = CONFIG.camera.minDistance;
    controls.maxDistance = CONFIG.camera.maxDistance;
    controls.maxPolarAngle = Math.PI * 0.525;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.target.set(...CONFIG.camera.target);

    controls.addEventListener('start', () => { STATE.userControllingCamera = true; });
    controls.addEventListener('end', () => { STATE.userControllingCamera = false; });
    controls.update();
}

function setupPostProcessing(theme) {
    // 较高阈值 (0.80) 确保只有星辰、七角星、金灯带与烟花辉光，不让整棵树过曝成一团白光
    bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        theme.bloomStrength,
        0.38,
        0.80
    );

    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloomPass);
}

export function applyThemeTargets(weatherId, immediate = false) {
    const t = MELBOURNE_THEMES[weatherId] || MELBOURNE_THEMES.sunset;
    targetSkyTop.set(t.skyTop);
    targetSkyMid.set(t.skyMid);
    targetSkyHorizon.set(t.skyHorizon);
    targetSkyGlow.set(t.skyGlow);
    targetFog.set(t.fogColor);
    targetWater.set(t.waterTint);
    targetKeyColor.set(t.keyLight);
    targetRimColor.set(t.rimLight);

    if (immediate && skyUniforms) {
        skyUniforms.uTop.value.copy(targetSkyTop);
        skyUniforms.uMid.value.copy(targetSkyMid);
        skyUniforms.uHorizon.value.copy(targetSkyHorizon);
        skyUniforms.uGlow.value.copy(targetSkyGlow);
        waterUniforms.uTint.value.copy(targetWater);
        waterUniforms.uGlow.value.copy(targetSkyGlow);
        scene.fog.color.copy(targetFog);
        scene.fog.density = t.fogDensity;
        keyLight.color.copy(targetKeyColor);
        keyLight.intensity = t.keyIntensity;
        rimLight.color.copy(targetRimColor);
        rimLight.intensity = t.rimIntensity;
        bloomPass.strength = t.bloomStrength;
    }
}

export function updateSceneEnvironment(dt, elapsed) {
    const t = MELBOURNE_THEMES[STATE.weather] || MELBOURNE_THEMES.sunset;
    const k = 1 - Math.exp(-2.4 * dt);

    if (skyUniforms) {
        skyUniforms.uTime.value = elapsed;
        skyUniforms.uTop.value.lerp(targetSkyTop, k);
        skyUniforms.uMid.value.lerp(targetSkyMid, k);
        skyUniforms.uHorizon.value.lerp(targetSkyHorizon, k);
        skyUniforms.uGlow.value.lerp(targetSkyGlow, k);
        skyUniforms.uRainbow.value = THREE.MathUtils.lerp(
            skyUniforms.uRainbow.value,
            STATE.weather === 'sunshower' ? 1.0 : 0.0,
            k
        );
    }

    if (waterUniforms) {
        waterUniforms.uTime.value = elapsed;
        waterUniforms.uTint.value.lerp(targetWater, k);
        waterUniforms.uGlow.value.lerp(targetSkyGlow, k);
        waterUniforms.uRain.value = THREE.MathUtils.lerp(
            waterUniforms.uRain.value,
            STATE.weather === 'sunshower' ? 1.0 : 0.0,
            k
        );
    }

    if (starFieldMat) {
        starFieldMat.uniforms.uTime.value = elapsed;
        starFieldMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(
            starFieldMat.uniforms.uOpacity.value,
            t.starOpacity,
            k
        );
    }

    if (cruxGroup) {
        cruxGroup.children.forEach((child) => {
            if (child.isSprite) {
                const pulse = 0.88 + 0.16 * Math.sin(elapsed * 2.4 + child.userData.phase);
                child.scale.setScalar(child.userData.baseScale * pulse);
                child.material.opacity = THREE.MathUtils.lerp(
                    child.material.opacity,
                    Math.min(1, t.starOpacity + 0.18),
                    k
                );
            }
        });
    }

    scene.fog.color.lerp(targetFog, k);
    scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, t.fogDensity, k);
    keyLight.color.lerp(targetKeyColor, k);
    keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, t.keyIntensity, k);
    rimLight.color.lerp(targetRimColor, k);
    rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, t.rimIntensity, k);
    bloomPass.strength = THREE.MathUtils.lerp(bloomPass.strength, t.bloomStrength, k);
}

function createStarGlowTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const half = size / 2;

    const grad = ctx.createRadialGradient(half, half, 1, half, half, half);
    grad.addColorStop(0.0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.18, 'rgba(255,250,220,0.82)');
    grad.addColorStop(0.45, 'rgba(170,220,255,0.20)');
    grad.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(half, 12);
    ctx.lineTo(half, size - 12);
    ctx.moveTo(12, half);
    ctx.lineTo(size - 12, half);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
}
