/**
 * 墨尔本活态城市氛围模块：
 * 1. 绕树环行的经典绿金复古 W-Class 墨尔本叮叮电车 (Yarra Tram) + 金色轨道 + 圆形柔光火花
 * 2. 连续的雅拉河畔墨尔本 CBD & Southbank 天际线（尤里卡金顶、弗林德斯车站穹顶、艺术中心发光尖塔、写字楼点点灯光）
 * 3. 圆形柔焦散景环境粒子（盛夏金合欢萤火 / 南十字星尘）+ 真正的斜落太阳雨雨丝 (LineSegments)
 * 4. 3D 雅拉河圣诞烟花系统（圆形柔和星火）
 */
import * as THREE from 'three';
import { CONFIG, STATE } from './config.js';
import { scene } from './scene.js';

let tramRoot = null;
let tramAngle = 0.72;
let tramSparkSystem = null;
const tramSparks = [];

let ambientPoints = null;
let ambientVelocities = null;
let ambientCount = 0;

let rainLines = null;
let rainDrops = [];

let softCircleTex = null;

const fireworks = [];
let autoFireworkTimer = 0;

export function buildMelbourneAtmosphere(quality) {
    softCircleTex = createSoftBokehTexture();
    createTramTrackAndTram();
    createMelbourneSkyline();
    createAmbientWeatherParticles(quality.ambientCount);
    createSunshowerRainStreaks(340);
}

/** 圆形柔焦散景贴图：彻底告别 WebGL 默认方块粒子！ */
function createSoftBokehTexture() {
    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const h = size / 2;
    const g = ctx.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0.0, 'rgba(255,255,255,1)');
    g.addColorStop(0.32, 'rgba(255,248,225,0.75)');
    g.addColorStop(0.68, 'rgba(255,220,160,0.18)');
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

/** 1. 复古绿金墨尔本 W-Class 叮叮电车 & 发光金轨 */
function createTramTrackAndTram() {
    const r = CONFIG.tree.tramTrackRadius;
    const y = CONFIG.tree.tramTrackY;

    const trackGroup = new THREE.Group();
    trackGroup.position.y = y;

    const railMat = new THREE.MeshStandardMaterial({
        color: 0xffd275,
        emissive: 0x7d4e10,
        emissiveIntensity: 0.65,
        metalness: 0.9,
        roughness: 0.2,
    });
    const innerRail = new THREE.Mesh(new THREE.TorusGeometry(r - 0.30, 0.04, 8, 96), railMat);
    innerRail.rotation.x = Math.PI / 2;
    const outerRail = new THREE.Mesh(new THREE.TorusGeometry(r + 0.30, 0.04, 8, 96), railMat);
    outerRail.rotation.x = Math.PI / 2;
    trackGroup.add(innerRail, outerRail);

    const wireMat = new THREE.MeshBasicMaterial({
        color: 0xffe49e,
        transparent: true,
        opacity: 0.16,
    });
    const catenary = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 6, 96), wireMat);
    catenary.rotation.x = Math.PI / 2;
    catenary.position.y = 2.55;
    trackGroup.add(catenary);

    scene.add(trackGroup);

    tramRoot = new THREE.Group();
    tramRoot.userData.isTram = true;

    const bodyGreen = new THREE.MeshStandardMaterial({
        color: CONFIG.palette.tramGreen,
        metalness: 0.35,
        roughness: 0.32,
        emissive: 0x09291a,
        emissiveIntensity: 0.45,
    });
    const bodyCream = new THREE.MeshStandardMaterial({
        color: CONFIG.palette.tramCream,
        metalness: 0.15,
        roughness: 0.42,
        emissive: 0x261e12,
        emissiveIntensity: 0.25,
    });
    const goldTrim = new THREE.MeshStandardMaterial({
        color: CONFIG.palette.tramGold,
        metalness: 0.9,
        roughness: 0.18,
        emissive: 0x734a08,
        emissiveIntensity: 0.65,
    });
    const windowGlow = new THREE.MeshBasicMaterial({ color: 0xffe494 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x28302d, metalness: 0.4, roughness: 0.6 });

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.72, 4.4), bodyGreen);
    lowerBody.position.y = 0.62;
    tramRoot.add(lowerBody);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.12, 4.46), goldTrim);
    stripe.position.y = 0.98;
    tramRoot.add(stripe);

    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.62, 4.25), bodyCream);
    upperBody.position.y = 1.32;
    tramRoot.add(upperBody);

    for (let i = -2; i <= 2; i++) {
        const winL = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.40), windowGlow);
        winL.position.set(0.70, 1.33, i * 0.72);
        winL.rotation.y = Math.PI / 2;
        tramRoot.add(winL);

        const winR = winL.clone();
        winR.position.x = -0.70;
        winR.rotation.y = -Math.PI / 2;
        tramRoot.add(winR);
    }

    const headLightMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xfff7cc })
    );
    headLightMesh.position.set(0, 0.72, 2.24);
    tramRoot.add(headLightMesh);

    const tailLightMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff3344 })
    );
    tailLightMesh.position.set(0, 0.72, -2.24);
    tramRoot.add(tailLightMesh);

    const tramLamp = new THREE.PointLight(0xffd275, 2.0, 9, 1.6);
    tramLamp.position.set(0, 0.9, 2.8);
    tramRoot.add(tramLamp);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.16, 4.35), roofMat);
    roof.position.y = 1.7;
    tramRoot.add(roof);

    const clerestory = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 3.2), bodyGreen);
    clerestory.position.y = 1.88;
    tramRoot.add(clerestory);

    const pantoGroup = new THREE.Group();
    pantoGroup.position.set(0, 2.0, 0);
    const armGeo = new THREE.BoxGeometry(0.05, 0.62, 0.05);
    const a1 = new THREE.Mesh(armGeo, goldTrim);
    a1.position.set(0, 0.26, 0.18);
    a1.rotation.x = 0.45;
    const a2 = new THREE.Mesh(armGeo, goldTrim);
    a2.position.set(0, 0.26, -0.18);
    a2.rotation.x = -0.45;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.08), goldTrim);
    bar.position.y = 0.56;
    pantoGroup.add(a1, a2, bar);
    tramRoot.add(pantoGroup);

    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.38, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8, roughness: 0.3 });
    [-1.35, -0.75, 0.75, 1.35].forEach((wz) => {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(0, 0.22, wz);
        tramRoot.add(w);
    });

    tramRoot.traverse((child) => { child.userData.isTram = true; });
    scene.add(tramRoot);

    const sparkCount = 48;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkMat = new THREE.PointsMaterial({
        color: 0xffe48f,
        map: softCircleTex,
        size: 0.65,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    tramSparkSystem = new THREE.Points(sparkGeo, sparkMat);
    tramSparkSystem.frustumCulled = false;
    scene.add(tramSparkSystem);

    for (let i = 0; i < sparkCount; i++) {
        tramSparks.push({ pos: new THREE.Vector3(0, -100, 0), vel: new THREE.Vector3(), life: 0 });
    }
}

export function triggerTramSparkBurst() {
    if (!tramRoot) return;
    const worldTip = new THREE.Vector3(0, 2.55, 0).applyMatrix4(tramRoot.matrixWorld);
    for (let i = 0; i < tramSparks.length; i++) {
        const s = tramSparks[i];
        s.pos.copy(worldTip);
        const a = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 4.2;
        s.vel.set(Math.cos(a) * spd, 1.8 + Math.random() * 3.4, Math.sin(a) * spd);
        s.life = 0.65 + Math.random() * 0.65;
    }
}

/** 2. 连绵大气的雅拉河畔墨尔本 CBD & Southbank 天际线（贴地堤岸 + 建筑暖光微窗 + 标志性地标） */
function createMelbourneSkyline() {
    const skyline = new THREE.Group();
    skyline.position.y = CONFIG.tree.waterY - 0.1;

    const winTex = createBuildingWindowsTexture();
    const towerMat = new THREE.MeshStandardMaterial({
        color: 0x162238,
        emissive: 0x262018,
        emissiveMap: winTex,
        emissiveIntensity: 0.72,
        roughness: 0.85,
        metalness: 0.18,
    });
    const darkBaseMat = new THREE.MeshStandardMaterial({
        color: 0x091120,
        roughness: 0.9,
        metalness: 0.1,
    });
    const goldCrownMat = new THREE.MeshStandardMaterial({
        color: 0xf4c44e,
        emissive: 0xc28a1d,
        emissiveIntensity: 0.75,
        metalness: 0.85,
        roughness: 0.2,
    });
    const spireGlowMat = new THREE.MeshBasicMaterial({ color: 0xffebb3 });

    const radius = 64;

    // 连续的南岸堤坝底座，让整片天际线稳稳贴合雅拉河水面，绝不悬空
    const bankGeo = new THREE.CylinderGeometry(radius + 2.5, radius + 3.2, 2.2, 72, 1, true, Math.PI * 0.45, Math.PI * 1.12);
    const bankMesh = new THREE.Mesh(bankGeo, new THREE.MeshBasicMaterial({
        color: 0x091120,
        side: THREE.DoubleSide,
    }));
    bankMesh.position.y = 0.9;
    skyline.add(bankMesh);

    // 密集排布的 34 座墨尔本 CBD & Southbank 建筑群，左右两翼错落有致
    const totalSlots = 34;
    for (let i = 0; i < totalSlots; i++) {
        const frac = i / (totalSlots - 1);
        const angle = -2.65 + frac * 2.18; // 后半圆弧清晰环绕背景

        // 在黄金左右两翼嵌入三大标志性墨尔本地标
        const isEureka = i === 9;        // 左侧尤里卡金顶大厦
        const isFlinders = i === 22;     // 右侧弗林德斯街火车站
        const isArtsCentre = i === 25;   // 右侧墨尔本艺术中心发光尖塔

        const g = new THREE.Group();
        const rOffset = (i % 3 === 0 ? -1.8 : 0.8);
        const r = radius + rOffset;
        g.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        g.lookAt(0, 0, 0);

        if (isEureka) {
            const w = 3.5, h = 23.5, d = 3.4;
            const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
            body.position.y = h / 2;
            g.add(body);
            // 尤里卡标志性顶部 10 层镀金玻璃皇冠
            const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 3.8, d + 0.08), goldCrownMat);
            crown.position.y = h - 2.2;
            g.add(crown);
            // 标志性红金竖线
            const redStripe = new THREE.Mesh(
                new THREE.BoxGeometry(0.18, h * 0.72, 0.14),
                new THREE.MeshBasicMaterial({ color: 0xe63946 })
            );
            redStripe.position.set(w * 0.34, h * 0.56, d / 2 + 0.08);
            g.add(redStripe);
        } else if (isFlinders) {
            const w = 8.4, h = 4.6, d = 3.6;
            const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), darkBaseMat);
            body.position.y = h / 2;
            g.add(body);
            // 标志性铜绿大穹顶 + 两侧小尖塔
            const domeMat = new THREE.MeshStandardMaterial({
                color: 0x3b8c7a,
                emissive: 0x1a473d,
                emissiveIntensity: 0.72,
            });
            const mainDome = new THREE.Mesh(
                new THREE.SphereGeometry(2.15, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
                domeMat
            );
            mainDome.position.set(0, h, 0);
            g.add(mainDome);
            [-3.1, 3.1].forEach((tx) => {
                const subDome = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.1, 8), domeMat);
                subDome.position.set(tx, h + 1.0, 0);
                g.add(subDome);
            });
            // 暖金时钟立面光带
            const archStrip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.42, 0.16), goldCrownMat);
            archStrip.position.set(0, h * 0.54, d / 2 + 0.08);
            g.add(archStrip);
        } else if (isArtsCentre) {
            const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 4.2, 8), darkBaseMat);
            base.position.y = 2.1;
            g.add(base);
            // 标志性镂空发光白色尖塔 (Arts Centre Spire)
            const spire = new THREE.Mesh(
                new THREE.ConeGeometry(2.1, 17.5, 6, 3, true),
                new THREE.MeshBasicMaterial({
                    color: 0xfff0c2,
                    wireframe: true,
                    transparent: true,
                    opacity: 0.62,
                })
            );
            spire.position.y = 4.2 + 8.75;
            g.add(spire);
            const tip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), spireGlowMat);
            tip.position.y = 4.2 + 17.6;
            g.add(tip);
        } else {
            // 错落有致的 CBD 建筑轮廓（中央略低以突出前景圣诞树，两翼微高）
            const distFromCenter = Math.abs(frac - 0.5) * 2.0;
            const w = 2.6 + ((i * 19) % 24) * 0.12;
            const h = 4.2 + ((i * 37) % 10) * (0.75 + distFromCenter * 0.85);
            const d = 2.8 + ((i * 13) % 10) * 0.15;
            const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
            body.position.y = h / 2;
            g.add(body);
        }

        skyline.add(g);
    }

    scene.add(skyline);
}

/** 写字楼夜间微光窗格贴图 */
function createBuildingWindowsTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 64, 128);

    for (let row = 4; row < 120; row += 8) {
        for (let col = 4; col < 60; col += 8) {
            if (Math.random() < 0.24) {
                ctx.fillStyle = Math.random() < 0.72 ? '#ffdf9e' : '#8fd8ff';
                ctx.fillRect(col, row, 4, 4);
            }
        }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

/** 3A. 圆形柔焦散景环境粒子（盛夏金合欢暖光花粉与萤火虫） */
function createAmbientWeatherParticles(count) {
    ambientCount = count;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    ambientVelocities = new Float32Array(count * 3);

    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 64;
        positions[i * 3 + 1] = -10.5 + Math.random() * 34;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 64;

        ambientVelocities[i * 3] = (Math.random() - 0.5) * 0.55;
        ambientVelocities[i * 3 + 1] = 0.28 + Math.random() * 0.65;
        ambientVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.55;

        c.setHSL(0.11 + Math.random() * 0.06, 0.85, 0.72);
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
        size: 0.62,
        map: softCircleTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });

    ambientPoints = new THREE.Points(geo, mat);
    ambientPoints.frustumCulled = false;
    scene.add(ambientPoints);
}

/** 3B. 墨尔本“一日四季”太阳雨细斜雨丝 (LineSegments) */
function createSunshowerRainStreaks(count) {
    const positions = new Float32Array(count * 6);
    rainDrops = [];
    for (let i = 0; i < count; i++) {
        const drop = {
            x: (Math.random() - 0.5) * 58,
            y: -10 + Math.random() * 34,
            z: (Math.random() - 0.5) * 52,
            spd: 18 + Math.random() * 10,
            len: 0.9 + Math.random() * 0.8,
        };
        rainDrops.push(drop);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
        color: 0xcbeeff,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    rainLines = new THREE.LineSegments(geo, mat);
    rainLines.frustumCulled = false;
    scene.add(rainLines);
}

/** 4. 绽放一朵 3D 雅拉河圣诞烟花（柔和圆形星火） */
export function launchFirework(customOrigin = null) {
    const count = 135;
    const origin = customOrigin
        ? customOrigin.clone()
        : new THREE.Vector3(
            (Math.random() - 0.5) * 34,
            5 + Math.random() * 13,
            -14 - Math.random() * 18
        );

    const palettes = [
        [0xffd24c, 0xff7b54],
        [0xa78bfa, 0x67e8f9],
        [0xff5c8a, 0xffe28a],
        [0x5eead4, 0xfef08a],
    ];
    const pair = palettes[Math.floor(Math.random() * palettes.length)];
    const c1 = new THREE.Color(pair[0]);
    const c2 = new THREE.Color(pair[1]);

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
        positions[i * 3] = origin.x;
        positions[i * 3 + 1] = origin.y;
        positions[i * 3 + 2] = origin.z;

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (i % 4 === 0 ? 5.0 : 8.2) * (0.7 + Math.random() * 0.45);
        velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        velocities[i * 3 + 1] = Math.cos(phi) * speed;
        velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

        const col = i % 3 === 0 ? c2 : c1;
        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
        size: 0.92,
        map: softCircleTex,
        vertexColors: true,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    scene.add(points);

    fireworks.push({ points, velocities, age: 0, maxAge: 2.1 + Math.random() * 0.55 });
}

export function updateMelbourneAtmosphere(dt, elapsed) {
    // 1. 复古叮叮电车绕轨行驶
    if (tramRoot) {
        STATE.tramBoost = Math.max(0, STATE.tramBoost - dt * 1.4);
        const speed = 0.24 + STATE.tramBoost * 0.55;
        tramAngle += speed * dt;

        const r = CONFIG.tree.tramTrackRadius;
        const x = Math.cos(tramAngle) * r;
        const z = Math.sin(tramAngle) * r;
        tramRoot.position.set(x, CONFIG.tree.tramTrackY, z);

        const nextX = Math.cos(tramAngle + 0.05) * r;
        const nextZ = Math.sin(tramAngle + 0.05) * r;
        tramRoot.lookAt(nextX, CONFIG.tree.tramTrackY, nextZ);

        if (Math.random() < (STATE.tramBoost > 0.1 ? 0.35 : 0.035)) {
            const slot = tramSparks[Math.floor(Math.random() * tramSparks.length)];
            if (slot.life <= 0) {
                const tip = new THREE.Vector3(0, 2.55, 0).applyMatrix4(tramRoot.matrixWorld);
                slot.pos.copy(tip);
                slot.vel.set((Math.random() - 0.5) * 2.5, 1.0 + Math.random() * 2.2, (Math.random() - 0.5) * 2.5);
                slot.life = 0.45 + Math.random() * 0.35;
            }
        }
    }

    if (tramSparkSystem) {
        const arr = tramSparkSystem.geometry.attributes.position.array;
        for (let i = 0; i < tramSparks.length; i++) {
            const s = tramSparks[i];
            if (s.life > 0) {
                s.life -= dt;
                s.vel.y -= 6.5 * dt;
                s.pos.addScaledVector(s.vel, dt);
                arr[i * 3] = s.pos.x;
                arr[i * 3 + 1] = s.pos.y;
                arr[i * 3 + 2] = s.pos.z;
            } else {
                arr[i * 3 + 1] = -999;
            }
        }
        tramSparkSystem.geometry.attributes.position.needsUpdate = true;
    }

    // 2A. 金合欢暖光萤火（太阳雨或明信片特写时柔和减弱，避免遮挡明信片）
    const isRain = STATE.weather === 'sunshower';
    const isFocus = STATE.mode === 'FOCUS';
    if (ambientPoints) {
        const pos = ambientPoints.geometry.attributes.position.array;
        const targetAmbientOpacity = isFocus ? 0.16 : (isRain ? 0.22 : 0.72);
        ambientPoints.material.opacity = THREE.MathUtils.lerp(
            ambientPoints.material.opacity,
            targetAmbientOpacity,
            1 - Math.exp(-3.5 * dt)
        );
        for (let i = 0; i < ambientCount; i++) {
            const ix = i * 3;
            pos[ix] += (ambientVelocities[ix] + Math.sin(elapsed * 0.8 + i) * 0.30) * dt;
            pos[ix + 1] += ambientVelocities[ix + 1] * 0.62 * dt;
            pos[ix + 2] += (ambientVelocities[ix + 2] + Math.cos(elapsed * 0.7 + i) * 0.30) * dt;
            if (pos[ix + 1] > 23) {
                pos[ix + 1] = -10.5;
                pos[ix] = (Math.random() - 0.5) * 60;
                pos[ix + 2] = (Math.random() - 0.5) * 60;
            }
        }
        ambientPoints.geometry.attributes.position.needsUpdate = true;
    }

    // 2B. 太阳雨细斜雨丝（特写时轻柔隐退不挡视野）
    if (rainLines) {
        rainLines.material.opacity = THREE.MathUtils.lerp(
            rainLines.material.opacity,
            isRain ? (isFocus ? 0.14 : 0.48) : 0.0,
            1 - Math.exp(-3.5 * dt)
        );
        if (rainLines.material.opacity > 0.01) {
            const arr = rainLines.geometry.attributes.position.array;
            for (let i = 0; i < rainDrops.length; i++) {
                const d = rainDrops[i];
                d.x -= 3.2 * dt;
                d.y -= d.spd * dt;
                if (d.y < CONFIG.tree.waterY) {
                    d.x = (Math.random() - 0.5) * 58;
                    d.y = 22 + Math.random() * 6;
                    d.z = (Math.random() - 0.5) * 52;
                }
                const b = i * 6;
                arr[b] = d.x;
                arr[b + 1] = d.y;
                arr[b + 2] = d.z;
                arr[b + 3] = d.x + 0.18 * d.len;
                arr[b + 4] = d.y + d.len;
                arr[b + 5] = d.z;
            }
            rainLines.geometry.attributes.position.needsUpdate = true;
        }
    }

    // 3. 雅拉河烟花自动绽放
    if (STATE.weather === 'fireworks') {
        autoFireworkTimer -= dt;
        if (autoFireworkTimer <= 0) {
            launchFirework();
            autoFireworkTimer = 1.15 + Math.random() * 1.1;
        }
    }

    for (let f = fireworks.length - 1; f >= 0; f--) {
        const fw = fireworks[f];
        fw.age += dt;
        if (fw.age >= fw.maxAge) {
            scene.remove(fw.points);
            fw.points.geometry.dispose();
            fw.points.material.dispose();
            fireworks.splice(f, 1);
            continue;
        }

        const pos = fw.points.geometry.attributes.position.array;
        const vel = fw.velocities;
        const drag = Math.pow(0.955, dt * 60);
        for (let i = 0; i < vel.length; i += 3) {
            vel[i] *= drag;
            vel[i + 1] = vel[i + 1] * drag - 2.9 * dt;
            vel[i + 2] *= drag;

            pos[i] += vel[i] * dt;
            pos[i + 1] += vel[i + 1] * dt;
            pos[i + 2] += vel[i + 2] * dt;
        }
        fw.points.geometry.attributes.position.needsUpdate = true;
        const progress = fw.age / fw.maxAge;
        fw.points.material.opacity = Math.max(0, 1.0 - Math.pow(progress, 1.6));
    }
}
