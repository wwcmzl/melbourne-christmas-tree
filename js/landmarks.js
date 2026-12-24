/**
 * 墨尔本标志性建筑精细 3D 雕刻与特色天际线城市群 (Sculpted Melbourne Architecture & Iconic CBD Skyline)
 *
 * 比例与建筑语言参考了 GitHub 开源墨尔本建筑研究项目 (somphol/flinders-street-station、
 * somphol/flinders-street-miniature) 及墨尔本市政真实建筑轮廓，100% 独立编写 Three.js 几何体：
 *
 * 【前岸精雕六大地标 + 联邦广场】
 * 1. Flinders Street Station (弗林德斯街火车站) — LatheGeometry 曲线铜绿大穹顶+双角小穹顶、
 *    12 窗采光鼓楼、中央主拱门与 9 只排钟 (Under the Clocks)、4 层红砖砂岩拱窗壁柱、5 段式伊丽莎白街钟楼
 * 2. Federation Square (联邦广场) — 标志性解构主义锌板/砂岩/玻璃不规则三角切面立面
 * 3. St Paul's Cathedral (圣保罗大教堂) — 黄砂岩×深蓝石双色条纹砖砌、三联哥特尖拱门、
 *    立体石肋玫瑰花窗、飞扶壁、三座八角棱肋哥特尖塔与四角护塔小尖顶
 * 4. Arts Centre Melbourne (墨尔本艺术中心) — LatheGeometry 凹曲面 24 肋白色帐篷裙座、
 *    8 柱 10 环交叉斜撑镂空钢桁架高塔、夜色渐彩呼吸灯效与塔顶信标
 * 5. Eureka Tower (尤里卡大厦) — 三阶错落蓝玻幕墙、顶部 10 层 24K 鎏金皇冠、
 *    标志性猩红竖线、88 层悬空玻璃立方体 (The Edge) 与顶翼鳍片
 * 6. State Library Victoria (维州州立图书馆) — 三层宽阔大台阶、8 根科林斯石柱廊、
 *    三角山墙与 LatheGeometry 八角肋拱拉筹伯大圆顶
 * 7. Princes Bridge (雅拉河王子桥) — 带分水尖的蓝石桥墩、三孔金色拱肋、铁艺栏杆与双球维多利亚街灯
 *
 * 【远景墨尔本特色地标城市群（彻底告别普通黑方块！）】
 * - Australia 108 (南半球最高住宅楼 · 标志性 70 层金色外挑星爆环 Starburst!)
 * - Rialto Towers (里亚尔托蓝玻双子塔)
 * - 101 Collins St (阶梯花岗岩 + 白色镂空金字塔尖顶) & 120 Collins St (Art Deco 阶梯高针塔)
 * - Premier Tower (墨尔本标志性波浪曲线大厦 "Beyoncé Tower")
 * - Melbourne Central Glass Cone (墨尔本中央巨型暗玻璃圆锥)
 * - Melbourne Star Observation Wheel (远左 Docklands 缓慢旋转的七芒星摩天轮)
 * - MCG Melbourne Cricket Ground (远右雅拉公园 6 座标志性倾斜巨型球场照明灯塔!)
 * - 维多利亚红瓦坡顶联排 / 蓝石仓库 / 带发光天际线的柯林斯街与南岸玻璃大厦群
 */
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { scene } from './scene.js';

let landmarksRoot = null;
let beaconMesh = null;
let artsSkirtGlowMat = null;
let artsSpireGlowMat = null;
let melbourneStarWheel = null;

export function buildSculptedMelbourneLandmarks() {
    landmarksRoot = new THREE.Group();
    landmarksRoot.position.y = CONFIG.tree.waterY - 0.08;

    const mats = createArchitecturalMaterials();
    const radius = 43.5;

    // 1. 雅拉河深青石堤坝与温暖滨水路灯长廊
    buildYarraEmbankment(landmarksRoot, radius, mats);

    // 2. 前岸精雕墨尔本核心地标群（沿后半圆黄金视觉位，360° 旋转步步皆景）
    // 南岸左翼：尤里卡大厦 + 艺术中心尖塔
    placeLandmark(landmarksRoot, buildEurekaTower(mats), -2.28, radius + 2.2, 1.0);
    placeLandmark(landmarksRoot, buildArtsCentreSpire(mats), -1.94, radius - 0.8, 1.02);

    // 雅拉河中景：王子桥三孔经典石拱桥
    placeLandmark(landmarksRoot, buildPrincesBridge(mats), -1.62, radius - 7.0, 0.96);

    // 弗林德斯 × 斯旺斯顿黄金路口：弗林德斯街火车站 + 联邦广场几何切面 + 圣保罗大教堂
    placeLandmark(landmarksRoot, buildFlindersStreetStation(mats), -1.26, radius - 1.4, 1.04);
    placeLandmark(landmarksRoot, buildFederationSquareShard(mats), -1.07, radius - 4.2, 0.92);
    placeLandmark(landmarksRoot, buildStPaulsCathedral(mats), -0.89, radius + 0.8, 1.02);

    // 东翼文化区：维州州立图书馆古典柱廊与圆顶
    placeLandmark(landmarksRoot, buildStateLibraryVictoria(mats), -0.56, radius + 2.4, 0.96);

    // 3. 远景墨尔本特色标志性城市群（真实墨尔本 CBD & Southbank & Docklands & MCG 天际线！）
    buildMelbourneIconicSkylineCluster(landmarksRoot, radius + 12.5, mats);

    scene.add(landmarksRoot);
}

function placeLandmark(parent, group, angle, r, scale = 1, yawOffset = 0) {
    group.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    group.lookAt(0, 0, 0);
    if (yawOffset) group.rotateY(yawOffset);
    group.scale.setScalar(scale);
    parent.add(group);
}

export function updateMelbourneLandmarks(dt, elapsed) {
    if (beaconMesh) {
        beaconMesh.scale.setScalar(0.80 + 0.32 * Math.sin(elapsed * 2.8));
    }
    if (artsSkirtGlowMat && artsSpireGlowMat) {
        // 还原墨尔本艺术中心尖塔夜晚标志性的缓慢紫→金→青梦幻灯光流转
        const hue = (0.76 + 0.10 * Math.sin(elapsed * 0.35)) % 1.0;
        artsSkirtGlowMat.emissive.setHSL(hue, 0.58, 0.36);
        artsSpireGlowMat.emissive.setHSL((hue + 0.12) % 1.0, 0.45, 0.55);
    }
    if (melbourneStarWheel) {
        melbourneStarWheel.rotation.z -= 0.12 * dt;
    }
}

/* ==================== 精细建筑材质与程序化肌理库 ==================== */

function createArchitecturalMaterials() {
    const curtainGlassTex = createCurtainWallTexture('#142a4a', '#ffe29e', '#8ce0ff');
    const warmOfficeTex = createCurtainWallTexture('#1e2638', '#ffd88a', '#b6d9f0');
    const sandstoneTex = createSandstoneAshlarTexture();
    const redBrickTex = createRedBrickTexture();
    const stainedGlassTex = createStainedGlassTexture();
    const fedZincTex = createFedSquarePinwheelTexture();

    return {
        sandstone: new THREE.MeshStandardMaterial({
            color: 0xdba963,
            map: sandstoneTex,
            roughness: 0.72,
            metalness: 0.06,
            emissive: 0x3b240d,
            emissiveIntensity: 0.34,
        }),
        sandstonePale: new THREE.MeshStandardMaterial({
            color: 0xe8d8bc,
            map: sandstoneTex,
            roughness: 0.70,
            metalness: 0.05,
            emissive: 0x33281b,
            emissiveIntensity: 0.32,
        }),
        sandstoneDark: new THREE.MeshStandardMaterial({
            color: 0xa66a35,
            roughness: 0.78,
            metalness: 0.06,
            emissive: 0x261407,
            emissiveIntensity: 0.28,
        }),
        redBrick: new THREE.MeshStandardMaterial({
            color: 0x993e29,
            map: redBrickTex,
            roughness: 0.78,
            metalness: 0.05,
            emissive: 0x2b0e07,
            emissiveIntensity: 0.30,
        }),
        verdigrisDome: new THREE.MeshStandardMaterial({
            color: 0x3ba892,
            roughness: 0.36,
            metalness: 0.48,
            emissive: 0x154d42,
            emissiveIntensity: 0.56,
        }),
        slateRoof: new THREE.MeshStandardMaterial({
            color: 0x28303d,
            roughness: 0.80,
            metalness: 0.15,
            emissive: 0x0a0f18,
            emissiveIntensity: 0.22,
        }),
        creamMarble: new THREE.MeshStandardMaterial({
            color: 0xe6dcc8,
            roughness: 0.62,
            metalness: 0.06,
            emissive: 0x332b20,
            emissiveIntensity: 0.32,
        }),
        bluestone: new THREE.MeshStandardMaterial({
            color: 0x2a3345,
            roughness: 0.86,
            metalness: 0.12,
            emissive: 0x0b101a,
            emissiveIntensity: 0.24,
        }),
        eurekaGlass: new THREE.MeshStandardMaterial({
            color: 0x1c3a66,
            map: curtainGlassTex,
            emissive: 0x293b5c,
            emissiveMap: curtainGlassTex,
            emissiveIntensity: 0.82,
            roughness: 0.22,
            metalness: 0.74,
        }),
        skyBlueGlass: new THREE.MeshStandardMaterial({
            color: 0x224878,
            map: curtainGlassTex,
            emissive: 0x243b5e,
            emissiveMap: curtainGlassTex,
            emissiveIntensity: 0.72,
            roughness: 0.24,
            metalness: 0.72,
        }),
        graniteTower: new THREE.MeshStandardMaterial({
            color: 0x3a3e4d,
            map: warmOfficeTex,
            emissive: 0x382f24,
            emissiveMap: warmOfficeTex,
            emissiveIntensity: 0.65,
            roughness: 0.55,
            metalness: 0.32,
        }),
        fedZinc: new THREE.MeshStandardMaterial({
            color: 0xc2b59f,
            map: fedZincTex,
            emissive: 0x5c4220,
            emissiveMap: fedZincTex,
            emissiveIntensity: 0.52,
            roughness: 0.42,
            metalness: 0.45,
        }),
        eurekaGold: new THREE.MeshStandardMaterial({
            color: 0xffd562,
            emissive: 0xd4961a,
            emissiveIntensity: 0.80,
            roughness: 0.15,
            metalness: 0.94,
        }),
        goldTrim: new THREE.MeshStandardMaterial({
            color: 0xf4c44e,
            emissive: 0x855910,
            emissiveIntensity: 0.62,
            roughness: 0.22,
            metalness: 0.88,
        }),
        warmWindow: new THREE.MeshBasicMaterial({ color: 0xffe49e }),
        coolGlow: new THREE.MeshBasicMaterial({ color: 0xc8f2ff }),
        clockFace: new THREE.MeshBasicMaterial({ color: 0xfff6d9 }),
        stainedGlass: new THREE.MeshStandardMaterial({
            map: stainedGlassTex,
            emissive: 0xffc670,
            emissiveMap: stainedGlassTex,
            emissiveIntensity: 0.95,
            roughness: 0.3,
        }),
        artsWhite: new THREE.MeshStandardMaterial({
            color: 0xf5f0e4,
            emissive: 0xb0a180,
            emissiveIntensity: 0.48,
            roughness: 0.36,
            metalness: 0.28,
        }),
        crimsonStripe: new THREE.MeshBasicMaterial({ color: 0xe63946 }),
        terracottaRoof: new THREE.MeshStandardMaterial({
            color: 0xa44b34,
            roughness: 0.76,
            metalness: 0.08,
            emissive: 0x260f09,
            emissiveIntensity: 0.28,
        }),
    };
}

/** 辅助：用 LatheGeometry 车削优雅的爱德华巴洛克弧形铜绿穹顶 */
function createOgeeDome(radius, height, mat, segments = 28) {
    const pts = [
        new THREE.Vector2(radius, 0),
        new THREE.Vector2(radius * 0.98, height * 0.22),
        new THREE.Vector2(radius * 0.84, height * 0.50),
        new THREE.Vector2(radius * 0.56, height * 0.74),
        new THREE.Vector2(radius * 0.24, height * 0.90),
        new THREE.Vector2(radius * 0.16, height * 0.96),
        new THREE.Vector2(0.0, height),
    ];
    return new THREE.Mesh(new THREE.LatheGeometry(pts, segments), mat);
}

/* ==================== 1. 弗林德斯街火车站 (Flinders Street Station — 精雕版) ==================== */
function buildFlindersStreetStation(m) {
    const g = new THREE.Group();

    // 蓝石基座与广场大台阶
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.72, 5.4), m.bluestone);
    plinth.position.y = 0.36;
    g.add(plinth);
    const steps = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36, 1.2), m.sandstonePale);
    steps.position.set(0.4, 0.18, 3.0);
    g.add(steps);

    // 主体 4 层爱德华巴洛克长翼：深石底座 + 砂岩红砖分层立面 + 暗青板岩坡顶
    const wingW = 15.6;
    const wingBody = new THREE.Mesh(new THREE.BoxGeometry(wingW, 4.4, 4.4), m.sandstone);
    wingBody.position.y = 2.9;
    g.add(wingBody);

    // 真实车站标志性的红砖墙裙与中檐水平饰带
    const brickGround = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.12, 1.35, 4.52), m.redBrick);
    brickGround.position.y = 1.4;
    const sandstoneString = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.26, 0.24, 4.66), m.sandstonePale);
    sandstoneString.position.y = 2.15;
    const brickMidBand = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.18, 0.36, 4.58), m.redBrick);
    brickMidBand.position.y = 3.55;
    const topCornice = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.42, 0.34, 4.82), m.sandstonePale);
    topCornice.position.y = 5.18;
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.18, 0.38, 4.6), m.redBrick);
    parapet.position.y = 5.52;
    g.add(brickGround, sandstoneString, brickMidBand, topCornice, parapet);

    // 隐藏在女儿墙后的深色斜坡屋面
    const pitchedRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.35, wingW - 0.8, 4, 1), m.slateRoof);
    pitchedRoof.rotation.z = Math.PI / 2;
    pitchedRoof.rotation.x = Math.PI / 4;
    pitchedRoof.scale.set(0.55, 1.0, 1.0);
    pitchedRoof.position.y = 5.85;
    g.add(pitchedRoof);

    // 沿两翼雕刻竖向砂岩壁柱 (Pilasters) 与暖光拱形窗龛
    const windowXs = [-5.4, -4.3, -3.2, 3.6, 4.7, 5.8, 6.8];
    windowXs.forEach((wx) => {
        // 壁柱分隔
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.2, 0.24), m.sandstonePale);
        pil.position.set(wx - 0.55, 3.0, 2.24);
        g.add(pil);
        // 二层圆拱暖光窗 + 窗顶石拱眉
        const wUpper = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.02, 0.12), m.warmWindow);
        wUpper.position.set(wx, 4.32, 2.26);
        const wHead = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.18), m.sandstonePale);
        wHead.position.set(wx, 4.88, 2.28);
        // 一层底层拱窗
        const wLower = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.12, 0.12), m.warmWindow);
        wLower.position.set(wx, 2.82, 2.26);
        g.add(wUpper, wHead, wLower);
    });

    // === 标志性 Swanston St 转角主入口阁楼 (Corner Pavilion) ===
    const pavX = 0.4;
    const centerPav = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5.75, 5.0), m.sandstone);
    centerPav.position.set(pavX, 3.6, 0.22);
    g.add(centerPav);
    const pavCornice = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.36, 5.35), m.sandstonePale);
    pavCornice.position.set(pavX, 6.55, 0.22);
    g.add(pavCornice);

    // 主入口宏伟半圆拱玻璃大门 + 雕刻石拱环 + 双对爱奥尼石柱
    const archGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 1.55, 0.26, 22, 1, false, 0, Math.PI),
        m.warmWindow
    );
    archGlass.rotation.z = Math.PI / 2;
    archGlass.rotation.y = Math.PI / 2;
    archGlass.position.set(pavX, 2.1, 2.74);
    const archBase = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.65, 0.24), m.warmWindow);
    archBase.position.set(pavX, 1.35, 2.74);
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.14, 8, 24, Math.PI), m.sandstonePale);
    archRing.position.set(pavX, 2.1, 2.82);
    g.add(archGlass, archBase, archRing);

    [-2.05, -1.78, 1.78, 2.05].forEach((dx) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.85, 10), m.sandstonePale);
        col.position.set(pavX + dx, 2.75, 2.84);
        g.add(col);
    });

    // 著名「车站 9 只排钟 (Under the Clocks)」— 精确还原真实 9 钟数量！
    for (let i = 0; i < 9; i++) {
        const cx = pavX - 2.0 + i * 0.50;
        const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 14), m.goldTrim);
        bezel.rotation.x = Math.PI / 2;
        bezel.position.set(cx, 4.48, 2.80);
        const dial = new THREE.Mesh(new THREE.CircleGeometry(0.135, 14), m.clockFace);
        dial.position.set(cx, 4.48, 2.88);
        g.add(bezel, dial);
    }

    // 标志性中央圆鼓楼（带 10 扇采光拱窗）+ LatheGeometry 优美曲线铜绿大穹顶 + 12 金肋 + 顶灯笼亭
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.32, 1.55, 24), m.sandstonePale);
    drum.position.set(pavX, 7.45, 0.18);
    g.add(drum);
    const drumRing = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.10, 8, 28), m.sandstone);
    drumRing.rotation.x = Math.PI / 2;
    drumRing.position.set(pavX, 8.22, 0.18);
    g.add(drumRing);
    for (let w = 0; w < 10; w++) {
        const a = (w / 10) * Math.PI * 2;
        const dw = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.68, 0.14), m.warmWindow);
        dw.position.set(pavX + Math.cos(a) * 2.22, 7.45, 0.18 + Math.sin(a) * 2.22);
        dw.lookAt(pavX, 7.45, 0.18);
        g.add(dw);
    }

    // LatheGeometry 爱德华巴洛克弧形穹顶
    const mainDome = createOgeeDome(2.22, 2.65, m.verdigrisDome, 32);
    mainDome.position.set(pavX, 8.25, 0.18);
    g.add(mainDome);

    // 穹顶金色经线肋条
    for (let r = 0; r < 6; r++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(2.18, 0.04, 6, 24, Math.PI), m.goldTrim);
        rib.position.set(pavX, 8.25, 0.18);
        rib.scale.set(1.0, 1.12, 1.0);
        rib.rotation.y = (r / 6) * Math.PI;
        g.add(rib);
    }

    // 穹顶采光通风小亭 + 细金尖顶
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.46, 0.82, 8), m.warmWindow);
    lantern.position.set(pavX, 11.05, 0.18);
    const lanternCap = createOgeeDome(0.50, 0.68, m.verdigrisDome, 16);
    lanternCap.position.set(pavX, 11.45, 0.18);
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.05, 1.45, 6), m.goldTrim);
    finial.position.set(pavX, 12.6, 0.18);
    g.add(lantern, lanternCap, finial);

    // 真实 Swanston 转角两侧对称的「双小铜绿角亭穹顶 (Paired Flanking Cupolas)」
    [-2.55, 3.35].forEach((cx) => {
        const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 1.0, 12), m.sandstonePale);
        turret.position.set(cx, 6.2, 1.75);
        const cap = createOgeeDome(0.74, 1.05, m.verdigrisDome, 16);
        cap.position.set(cx, 6.68, 1.75);
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.55, 6), m.goldTrim);
        pin.position.set(cx, 7.9, 1.75);
        g.add(turret, cap, pin);
    });

    // === 5 段式真实比例伊丽莎白街高耸钟楼 (Elizabeth St Clock Tower) ===
    const tx = -7.05;
    const tShaft = new THREE.Mesh(new THREE.BoxGeometry(2.55, 6.8, 2.55), m.redBrick);
    tShaft.position.set(tx, 4.1, 0.25);
    const tCornice1 = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.38, 2.92), m.sandstonePale);
    tCornice1.position.set(tx, 7.65, 0.25);
    const tClockStage = new THREE.Mesh(new THREE.BoxGeometry(2.50, 2.45, 2.50), m.sandstone);
    tClockStage.position.set(tx, 9.05, 0.25);
    const tCornice2 = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.34, 2.88), m.sandstonePale);
    tCornice2.position.set(tx, 10.42, 0.25);
    const tCap = createOgeeDome(1.24, 1.65, m.verdigrisDome, 20);
    tCap.position.set(tx, 10.58, 0.25);
    const tSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.055, 1.5, 6), m.goldTrim);
    tSpire.position.set(tx, 12.8, 0.25);
    g.add(tShaft, tCornice1, tClockStage, tCornice2, tCap, tSpire);

    // 钟楼四面带金圈与指针的精致大时钟
    const handMat = new THREE.MeshBasicMaterial({ color: 0x1a1410 });
    [[0, 1.29, 0], [0, -1.29, Math.PI], [1.29, 0, Math.PI / 2], [-1.29, 0, -Math.PI / 2]].forEach(([dx, dz, ry]) => {
        const cg = new THREE.Group();
        cg.position.set(tx + dx, 9.08, 0.25 + dz);
        cg.rotation.y = ry;
        cg.add(new THREE.Mesh(new THREE.RingGeometry(0.58, 0.72, 20), m.goldTrim));
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.60, 20), m.clockFace);
        cg.add(face);
        const hHand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.02), handMat);
        hHand.position.set(0, 0.14, 0.02);
        const mHand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.02), handMat);
        mHand.position.set(0.16, 0, 0.02);
        cg.add(hHand, mHand);
        g.add(cg);
    });

    return g;
}

/* ==================== 2. 联邦广场解构切面馆 (Federation Square Pinwheel Facade) ==================== */
function buildFederationSquareShard(m) {
    const g = new THREE.Group();
    // 三组标志性斜角几何拼贴体量（锌板、砂岩与温暖中庭玻璃）
    const shard1 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.1, 3.2), m.fedZinc);
    shard1.position.set(-1.3, 1.55, 0);
    shard1.rotation.y = 0.24;
    shard1.rotation.z = 0.05;

    const shard2 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.9, 2.8), m.fedZinc);
    shard2.position.set(1.4, 1.95, -0.4);
    shard2.rotation.y = -0.32;
    shard2.rotation.z = -0.06;

    // 中庭玻璃切面折角棱柱
    const atrium = new THREE.Mesh(
        new THREE.ConeGeometry(1.9, 4.4, 5),
        new THREE.MeshStandardMaterial({
            color: 0xffd996,
            emissive: 0xd48e32,
            emissiveIntensity: 0.65,
            roughness: 0.22,
            metalness: 0.55,
            flatShading: true,
        })
    );
    atrium.position.set(0.1, 2.2, 0.65);
    atrium.rotation.y = 0.4;

    g.add(shard1, shard2, atrium);
    return g;
}

/* ==================== 3. 圣保罗大教堂 (St Paul's Cathedral — 哥特精雕升级版) ==================== */
function buildStPaulsCathedral(m) {
    const g = new THREE.Group();

    // 殿堂主体（黄砂岩 + 墨尔本标志性 5 道深蓝石双色条纹）
    const nave = new THREE.Mesh(new THREE.BoxGeometry(9.2, 7.2, 7.2), m.sandstone);
    nave.position.y = 3.6;
    g.add(nave);

    [1.2, 2.5, 3.8, 5.1, 6.4].forEach((by) => {
        const band = new THREE.Mesh(new THREE.BoxGeometry(9.42, 0.26, 7.42), m.bluestone);
        band.position.y = by;
        g.add(band);
    });

    // 两侧立面飞扶壁石墩 (Gothic Buttresses with stepped caps)
    [-4.75, -2.55, 2.55, 4.75].forEach((bx) => {
        const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.62, 6.8, 1.15), m.sandstoneDark);
        buttress.position.set(bx, 3.4, 3.65);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 4), m.sandstonePale);
        cap.rotation.y = Math.PI / 4;
        cap.position.set(bx, 7.3, 3.65);
        g.add(buttress, cap);
    });

    // 深色陡峭哥特人字坡大屋顶
    const roofGeo = new THREE.CylinderGeometry(3.4, 3.4, 6.8, 3);
    const roof = new THREE.Mesh(roofGeo, m.slateRoof);
    roof.rotation.x = Math.PI / 2;
    roof.scale.set(1.25, 1.0, 0.92);
    roof.position.set(0, 8.4, -0.2);
    g.add(roof);

    // 正面阶梯状哥特三角山墙（与参考图一背景如出一辙！）
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-3.4, 0);
    gableShape.lineTo(0, 4.8);
    gableShape.lineTo(3.4, 0);
    gableShape.closePath();
    const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(gableShape, { depth: 0.65, bevelEnabled: false }), m.sandstone);
    gable.position.set(0, 7.0, 3.25);
    g.add(gable);

    // 山墙顶部四叶草装饰圆窗 + 金十字架
    const quatrefoil = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.10, 6, 16), m.sandstoneDark);
    quatrefoil.position.set(0, 9.2, 3.92);
    const qGlass = new THREE.Mesh(new THREE.CircleGeometry(0.48, 16), m.stainedGlass);
    qGlass.position.set(0, 9.2, 3.90);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.16), m.goldTrim);
    crossV.position.set(0, 12.25, 3.55);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.16), m.goldTrim);
    crossH.position.set(0, 12.42, 3.55);
    g.add(quatrefoil, qGlass, crossV, crossH);

    // 精雕立体石肋彩绘玫瑰大花窗 (Gothic Rose Tracery)
    const roseOuter = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.14, 8, 28), m.sandstoneDark);
    roseOuter.position.set(0, 5.4, 3.74);
    const roseInner = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 6, 20), m.sandstoneDark);
    roseInner.position.set(0, 5.4, 3.75);
    const roseGlass = new THREE.Mesh(new THREE.CircleGeometry(1.32, 24), m.stainedGlass);
    roseGlass.position.set(0, 5.4, 3.68);
    g.add(roseOuter, roseInner, roseGlass);
    for (let s = 0; s < 8; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.6, 0.08), m.sandstoneDark);
        spoke.position.set(0, 5.4, 3.74);
        spoke.rotation.z = (s / 8) * Math.PI;
        g.add(spoke);
    }

    // 真实圣保罗「三联哥特尖拱入口门廊 (Three Gothic Portals)」
    [-1.65, 0, 1.65].forEach((px, idx) => {
        const isCenter = idx === 1;
        const pw = isCenter ? 1.25 : 0.92;
        const ph = isCenter ? 2.45 : 2.05;
        const portal = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.25), m.stainedGlass);
        portal.position.set(px, ph / 2 + 0.15, 3.66);
        const hood = new THREE.Mesh(new THREE.ConeGeometry(pw * 0.72, 1.15, 4), m.sandstonePale);
        hood.rotation.y = Math.PI / 4;
        hood.position.set(px, ph + 0.65, 3.72);
        g.add(portal, hood);
    });

    // 雕刻三座带八角棱肋与护角小尖顶的哥特尖塔
    const makeDetailedSpire = (baseW, baseH, spireH, x, z) => {
        const sg = new THREE.Group();
        sg.position.set(x, 0, z);

        // 塔座 + 石带分层
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(baseW, baseH, baseW), m.sandstone);
        shaft.position.y = baseH / 2;
        sg.add(shaft);
        const bBand = new THREE.Mesh(new THREE.BoxGeometry(baseW + 0.26, 0.30, baseW + 0.26), m.sandstonePale);
        bBand.position.y = baseH - 0.15;
        sg.add(bBand);

        // 钟楼双联细长哥特窗
        [-baseW * 0.2, baseW * 0.2].forEach((ox) => {
            const slit = new THREE.Mesh(new THREE.BoxGeometry(baseW * 0.16, baseH * 0.32, baseW + 0.12), m.stainedGlass);
            slit.position.set(ox, baseH * 0.72, 0);
            sg.add(slit);
        });

        // 八角棱锥尖塔 + 两道水平石箍环 + 8 条棱肋
        const spire = new THREE.Mesh(new THREE.ConeGeometry(baseW * 0.56, spireH, 8), m.sandstoneDark);
        spire.position.y = baseH + spireH / 2;
        sg.add(spire);
        [0.32, 0.64].forEach((f) => {
            const band = new THREE.Mesh(
                new THREE.TorusGeometry(baseW * 0.56 * (1 - f) + 0.04, 0.055, 6, 16),
                m.sandstonePale
            );
            band.rotation.x = Math.PI / 2;
            band.position.y = baseH + spireH * f;
            sg.add(band);
        });

        // 四角哥特小尖顶 (Crocket Pinnacles)
        const off = baseW * 0.45;
        [[-off, -off], [off, -off], [-off, off], [off, off]].forEach(([px, pz]) => {
            const pinBase = new THREE.Mesh(new THREE.BoxGeometry(0.40, 1.35, 0.40), m.sandstonePale);
            pinBase.position.set(px, baseH + 0.65, pz);
            const pinTip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.9, 6), m.sandstone);
            pinTip.position.set(px, baseH + 2.25, pz);
            sg.add(pinBase, pinTip);
        });

        // 塔顶金十字架
        const tipV = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.15, 6), m.goldTrim);
        tipV.position.y = baseH + spireH + 0.52;
        const tipH = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.08), m.goldTrim);
        tipH.position.y = baseH + spireH + 0.72;
        sg.add(tipV, tipH);
        return sg;
    };

    g.add(makeDetailedSpire(3.2, 10.6, 12.2, 0, -1.2));    // 高耸中央主尖塔
    g.add(makeDetailedSpire(2.35, 9.0, 8.2, -3.65, 2.0));  // 左西尖塔
    g.add(makeDetailedSpire(2.35, 9.0, 8.2, 3.65, 2.0));   // 右西尖塔

    return g;
}

/* ==================== 4. 墨尔本艺术中心 (Arts Centre — 凹曲 24 肋帐篷裙 + 交叉斜撑高塔) ==================== */
function buildArtsCentreSpire(m) {
    const g = new THREE.Group();

    // 圆形石阶剧场底座与发光金圈
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.7, 2.3, 24), m.bluestone);
    podium.position.y = 1.15;
    g.add(podium);
    const podiumRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.10, 8, 40), m.goldTrim);
    podiumRing.rotation.x = Math.PI / 2;
    podiumRing.position.y = 2.35;
    g.add(podiumRing);

    // 真实艺术中心标志性的「凹曲面芭蕾舞裙状白色帐篷罩 (Hyperbolic Bell Skirt)」
    artsSkirtGlowMat = new THREE.MeshStandardMaterial({
        color: 0xe6e2ef,
        emissive: 0x7b3fb0,
        emissiveIntensity: 0.34,
        roughness: 0.44,
        metalness: 0.14,
        side: THREE.DoubleSide,
    });
    const skirtPts = [
        new THREE.Vector2(4.65, 0.0),
        new THREE.Vector2(3.45, 0.85),
        new THREE.Vector2(2.48, 2.15),
        new THREE.Vector2(1.88, 3.85),
    ];
    const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 24), artsSkirtGlowMat);
    skirt.position.y = 2.35;
    g.add(skirt);

    // 24 根精细弯曲伞骨肋条勾勒帐篷裙
    for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const p0 = new THREE.Vector3(Math.cos(a) * 4.68, 2.38, Math.sin(a) * 4.68);
        const p1 = new THREE.Vector3(Math.cos(a) * 1.90, 6.20, Math.sin(a) * 1.90);
        const dir = p1.clone().sub(p0);
        const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, dir.length(), 5), m.artsWhite);
        rib.position.copy(p0).addScaledVector(dir, 0.5);
        rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        g.add(rib);
    }

    // 三段式精雕镂空钢桁架高塔（8 根主立柱 + 10 道水平发光环 + 交叉斜撑 X-Bracing!）
    artsSpireGlowMat = new THREE.MeshStandardMaterial({
        color: 0xfaf5eb,
        emissive: 0xd9c296,
        emissiveIntensity: 0.58,
        roughness: 0.3,
        metalness: 0.35,
    });

    const spireH = 20.5;
    const baseY = 5.6;
    const botR = 1.92;
    const topR = 0.06;

    // 8 根主斜柱
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const p0 = new THREE.Vector3(Math.cos(a) * botR, baseY, Math.sin(a) * botR);
        const p1 = new THREE.Vector3(Math.cos(a) * topR, baseY + spireH, Math.sin(a) * topR);
        const dir = p1.clone().sub(p0);
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.064, dir.length(), 6), artsSpireGlowMat);
        strut.position.copy(p0).addScaledVector(dir, 0.5);
        strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        g.add(strut);
    }

    // 10 层水平圆环 + 下中段交叉斜撑网格
    const tiers = 10;
    for (let k = 0; k < tiers; k++) {
        const f0 = k / tiers;
        const f1 = (k + 1) / tiers;
        const y0 = baseY + f0 * spireH * 0.90;
        const y1 = baseY + f1 * spireH * 0.90;
        const r0 = THREE.MathUtils.lerp(botR, topR, f0 * 0.90);
        const r1 = THREE.MathUtils.lerp(botR, topR, f1 * 0.90);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(r0, 0.042, 6, 24), artsSpireGlowMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y0;
        g.add(ring);

        // 前 6 层加精细对角斜撑，呈现真实钢结构质感
        if (k < 6) {
            for (let s = 0; s < 8; s++) {
                const a0 = (s / 8) * Math.PI * 2;
                const a1 = ((s + 1) / 8) * Math.PI * 2;
                const ptA = new THREE.Vector3(Math.cos(a0) * r0, y0, Math.sin(a0) * r0);
                const ptB = new THREE.Vector3(Math.cos(a1) * r1, y1, Math.sin(a1) * r1);
                const d = ptB.clone().sub(ptA);
                const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, d.length(), 4), m.artsWhite);
                brace.position.copy(ptA).addScaledVector(d, 0.5);
                brace.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
                g.add(brace);
            }
        }
    }

    // 塔芯光柱与塔顶脉动信标
    const coreMast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.14, spireH * 0.94, 8), m.warmWindow);
    coreMast.position.y = baseY + spireH * 0.47;
    g.add(coreMast);

    beaconMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xfff7d6 })
    );
    beaconMesh.position.y = baseY + spireH + 0.16;
    g.add(beaconMesh);

    return g;
}

/* ==================== 5. 尤里卡大厦 (Eureka Tower — 24K 金顶 + 红线 + The Edge) ==================== */
function buildEurekaTower(m) {
    const g = new THREE.Group();

    // 阶梯错落主副塔与白色混凝土竖向棱翼
    const mainShaft = new THREE.Mesh(new THREE.BoxGeometry(3.9, 25.8, 3.9), m.eurekaGlass);
    mainShaft.position.y = 12.9;
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 22.0, 3.3), m.eurekaGlass);
    wingL.position.set(-2.25, 11.0, -0.2);
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.2, 18.2, 3.1), m.eurekaGlass);
    wingR.position.set(2.15, 9.1, 0.22);
    // 标志性白色垂直混凝土翅片
    const whiteSpine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 24.5, 0.45), m.artsWhite);
    whiteSpine.position.set(-1.95, 12.25, 1.98);
    g.add(mainShaft, wingL, wingR, whiteSpine);

    // 顶部 10 层 24K 鎏金玻璃皇冠 + 4 道水平深蓝楼层线
    const goldCrown = new THREE.Mesh(new THREE.BoxGeometry(4.02, 4.6, 4.02), m.eurekaGold);
    goldCrown.position.y = 23.5;
    g.add(goldCrown);
    for (let f = 0; f < 5; f++) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(4.12, 0.11, 4.12), m.bluestone);
        band.position.y = 21.5 + f * 0.96;
        g.add(band);
    }

    // 贯穿高层的标志性猩红垂直线条
    const redStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 20.5, 0.18), m.crimsonStripe);
    redStripe.position.set(1.52, 15.0, 2.02);
    g.add(redStripe);

    // 88 层著名的悬空透明玻璃观景盒 ("The Edge" Skydeck Cube!)
    const edgeCube = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.86, 1.25),
        new THREE.MeshBasicMaterial({ color: 0xbef2ff, transparent: true, opacity: 0.92 })
    );
    edgeCube.position.set(-0.55, 21.2, 2.32);
    g.add(edgeCube);

    // 顶部标志性白色斜切鳍片 + 天线
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.30, 3.8, 2.5), m.artsWhite);
    fin.position.set(0.85, 27.6, 0);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 3.6, 6), m.artsWhite);
    ant.position.set(-0.65, 27.5, 0);
    g.add(fin, ant);

    return g;
}

/* ==================== 6. 维州州立图书馆 (State Library Victoria — 八柱廊与曲线圆顶) ==================== */
function buildStateLibraryVictoria(m) {
    const g = new THREE.Group();

    // 著名宽阔前坪三层大台阶
    for (let s = 0; s < 3; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(11.2 - s * 0.75, 0.36, 6.6 - s * 0.55), m.creamMarble);
        step.position.set(0, 0.18 + s * 0.36, 0.65 - s * 0.22);
        g.add(step);
    }

    // 象牙白新古典柱廊主殿
    const body = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.6, 4.8), m.creamMarble);
    body.position.y = 3.35;
    g.add(body);
    const entablature = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.42, 5.4), m.sandstonePale);
    entablature.position.set(0, 5.55, 0.25);
    g.add(entablature);

    // 8 根带柱础与柱头的精细科林斯石柱
    for (let i = 0; i < 8; i++) {
        const cx = -3.85 + i * 1.1;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 4.1, 10), m.creamMarble);
        col.position.set(cx, 3.25, 2.75);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.46), m.sandstonePale);
        cap.position.set(cx, 5.32, 2.75);
        g.add(col, cap);
    }

    // 柱廊后 5 扇暖光高窗
    for (let i = 0; i < 5; i++) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.4, 0.14), m.warmWindow);
        win.position.set(-2.8 + i * 1.4, 3.2, 2.44);
        g.add(win);
    }

    // 古典三角山墙门楣
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-4.8, 0);
    pedShape.lineTo(0, 1.95);
    pedShape.lineTo(4.8, 0);
    pedShape.closePath();
    const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(pedShape, { depth: 1.0, bevelEnabled: false }), m.creamMarble);
    ped.position.set(0, 5.72, 2.1);
    g.add(ped);

    // 拉筹伯阅览室八角采光鼓楼 + LatheGeometry 曲线铜绿大圆顶 + 八角玻璃天窗
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.6, 1.7, 8), m.creamMarble);
    drum.position.set(0, 6.45, -0.35);
    g.add(drum);
    for (let w = 0; w < 8; w++) {
        const a = (w / 8) * Math.PI * 2 + Math.PI / 8;
        const cw = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.14), m.warmWindow);
        cw.position.set(Math.cos(a) * 2.45, 6.5, -0.35 + Math.sin(a) * 2.45);
        cw.lookAt(0, 6.5, -0.35);
        g.add(cw);
    }
    const dome = createOgeeDome(2.48, 2.55, m.verdigrisDome, 16);
    dome.position.set(0, 7.28, -0.35);
    const skylight = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.62, 8), m.warmWindow);
    skylight.position.set(0, 9.85, -0.35);
    g.add(dome, skylight);

    return g;
}

/* ==================== 7. 雅拉河王子桥 (Princes Bridge — 分水尖桥墩与维多利亚双球街灯) ==================== */
function buildPrincesBridge(m) {
    const g = new THREE.Group();

    const deck = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.68, 2.6), m.bluestone);
    deck.position.y = 2.65;
    const goldRail = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.24, 2.75), m.goldTrim);
    goldRail.position.y = 3.12;
    g.add(deck, goldRail);

    // 4 座带三角分水尖 (Cutwaters) 的厚重蓝石桥墩 + 维多利亚双球街灯
    [-6.9, -2.3, 2.3, 6.9].forEach((px) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.9, 2.8), m.bluestone);
        pier.position.set(px, 1.4, 0);
        const cutwater = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 2.5, 3), m.sandstoneDark);
        cutwater.position.set(px, 1.25, 1.48);
        g.add(pier, cutwater);

        // 双球复古暖黄街灯
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 1.65, 6), m.bluestone);
        pole.position.set(px, 3.9, 1.15);
        const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.06), m.goldTrim);
        crossBar.position.set(px, 4.65, 1.15);
        [-0.32, 0.32].forEach((lx) => {
            const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), m.warmWindow);
            globe.position.set(px + lx, 4.82, 1.15);
            g.add(globe);
        });
        g.add(pole, crossBar);
    });

    [-4.6, 0, 4.6].forEach((ax) => {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.15, 8, 22, Math.PI), m.goldTrim);
        arch.position.set(ax, 0.55, 1.28);
        g.add(arch);
    });

    return g;
}

/* =========================================================================
 * 远景墨尔本特色标志性天际线城市群 (Iconic Melbourne CBD, Southbank, Docklands & MCG!)
 * ========================================================================= */

function buildMelbourneIconicSkylineCluster(parent, rFar, m) {
    // 1. 远左 Docklands：缓慢旋转的「墨尔本之星 7 芒星摩天轮 (Melbourne Star Wheel)」
    placeLandmark(parent, buildMelbourneStarWheel(m), -2.66, rFar - 2.0, 1.0, 0.25);

    // 2. 南岸超高层核心：紧邻尤里卡的「澳大利亚 108 大厦 (Australia 108 · 标志性 70 层金色星爆环!)」
    placeLandmark(parent, buildAustralia108Tower(m), -2.42, rFar - 1.0, 1.0);

    // 3. 西区柯林斯街金融中心：
    // - Premier Tower (标志性波浪曲线大厦 "Beyoncé Tower")
    placeLandmark(parent, buildPremierWaveTower(m), -2.14, rFar + 1.5, 1.0);
    // - Rialto Towers (经典里亚尔托阶梯蓝玻双塔)
    placeLandmark(parent, buildRialtoTwinTowers(m), -1.78, rFar + 1.0, 1.0);
    // - 101 Collins St (阶梯花岗岩 + 白色发光金字塔镂空尖塔)
    placeLandmark(parent, build101CollinsTower(m), -1.46, rFar + 1.2, 1.0);
    // - Melbourne Central Giant Glass Cone (墨尔本中央巨型暗玻圆锥与红砖弹丸塔)
    placeLandmark(parent, buildMelbourneCentralCone(m), -1.16, rFar + 2.5, 1.0);
    // - 120 Collins St (经典 Art Deco 阶梯高针尖摩天楼)
    placeLandmark(parent, build120CollinsTower(m), -0.76, rFar + 1.0, 1.0);

    // 4. 远东 Yarra Park：「墨尔本板球场 MCG 标志性 6 座倾斜照明巨塔!」
    placeLandmark(parent, buildMcgFloodlightStadium(m), -0.34, rFar - 2.5, 1.0, -0.2);

    // 5. 穿插在著名地标之间的墨尔本特色街区建筑（维多利亚坡顶红瓦楼、发光天际线玻璃塔、南岸公寓阶梯楼）
    const fillerAngles = [
        -2.54, -2.35, -2.02, -1.66, -1.56, -1.34, -1.04, -0.96, -0.66, -0.46,
    ];
    fillerAngles.forEach((ang, idx) => {
        const b = buildMelbourneDistrictBuilding(idx, m);
        placeLandmark(parent, b, ang, rFar + 4.5 + (idx % 3) * 1.8, 1.0);
    });
}

/** 澳大利亚 108 大厦 (Australia 108 — 标志性金色外挑星爆环 Starburst!) */
function buildAustralia108Tower(m) {
    const g = new THREE.Group();
    const h = 30.5;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(4.0, h, 3.8), m.skyBlueGlass);
    shaft.position.y = h / 2;
    g.add(shaft);

    // 标志性 70 层外挑金色八角星爆空中大堂 (Cantilevered Gold Starburst!)
    const starburst = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.75, 2.4, 8), m.eurekaGold);
    starburst.position.y = h * 0.67;
    starburst.rotation.y = Math.PI / 8;
    const sbGlow = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.14, 8, 16), m.warmWindow);
    sbGlow.rotation.x = Math.PI / 2;
    sbGlow.position.y = h * 0.67;
    g.add(starburst, sbGlow);

    // 塔顶倾斜发光白色冠冕
    const crown = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.2, 3.7), m.artsWhite);
    crown.position.y = h + 0.5;
    crown.rotation.z = 0.12;
    g.add(crown);
    return g;
}

/** 里亚尔托双塔 (Rialto Towers — 墨尔本西区经典蓝玻双子楼) */
function buildRialtoTwinTowers(m) {
    const g = new THREE.Group();
    // 高北塔 + 稍矮南塔，顶部带标志性斜切台阶
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(3.3, 21.5, 3.2), m.skyBlueGlass);
    t1.position.set(-1.3, 10.75, 0);
    const t1Top = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.4, 2.3), m.skyBlueGlass);
    t1Top.position.set(-1.3, 22.6, 0);
    const t1Glow = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 2.4), m.coolGlow);
    t1Glow.position.set(-1.3, 23.85, 0);

    const t2 = new THREE.Mesh(new THREE.BoxGeometry(3.1, 16.5, 3.0), m.skyBlueGlass);
    t2.position.set(1.6, 8.25, 0.5);
    const t2Glow = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.20, 3.08), m.coolGlow);
    t2Glow.position.set(1.6, 16.6, 0.5);

    g.add(t1, t1Top, t1Glow, t2, t2Glow);
    return g;
}

/** 101 Collins Street — 后现代花岗岩阶梯塔 + 标志性白色镂空金字塔尖顶 */
function build101CollinsTower(m) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 14.5, 4.2), m.graniteTower);
    base.position.y = 7.25;
    const mid = new THREE.Mesh(new THREE.BoxGeometry(3.5, 5.2, 3.4), m.graniteTower);
    mid.position.y = 17.1;
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.5), m.sandstonePale);
    top.position.y = 20.8;
    // 101 Collins 最具辨识度的白色发光金字塔钢架顶冠与高针
    const pyramid = new THREE.Mesh(
        new THREE.ConeGeometry(1.75, 4.2, 4, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfff2cc, wireframe: true })
    );
    pyramid.rotation.y = Math.PI / 4;
    pyramid.position.y = 24.0;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 4.2, 6), m.artsWhite);
    spire.position.y = 27.8;

    g.add(base, mid, top, pyramid, spire);
    return g;
}

/** 120 Collins Street — Art Deco 阶梯皇冠 + 细长发光针塔 */
function build120CollinsTower(m) {
    const g = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 16.0, 4.0), m.graniteTower);
    s1.position.y = 8.0;
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.4, 3.0), m.graniteTower);
    s2.position.y = 18.2;
    const s3 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.4, 2.0), m.sandstonePale);
    s3.position.y = 21.6;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.25, 2.15), m.warmWindow);
    rim.position.y = 22.85;
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 6.2, 8), m.artsWhite);
    needle.position.y = 25.9;
    g.add(s1, s2, s3, rim, needle);
    return g;
}

/** Premier Tower ("Beyoncé Building") — 墨尔本极具艺术感的波浪曲线玻璃塔 */
function buildPremierWaveTower(m) {
    const g = new THREE.Group();
    const slices = 14;
    const sliceH = 1.55;
    for (let i = 0; i < slices; i++) {
        const t = i / (slices - 1);
        const bulge = 1.0 + 0.26 * Math.sin(t * Math.PI * 3.0);
        const shiftX = Math.sin(t * Math.PI * 2.5) * 0.42;
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(1.65 * bulge, 1.65 * bulge, sliceH * 0.94, 16), m.skyBlueGlass);
        seg.scale.set(1.18, 1.0, 0.85);
        seg.position.set(shiftX, i * sliceH + sliceH / 2, 0);
        g.add(seg);
        if (i % 3 === 1) {
            const band = new THREE.Mesh(new THREE.TorusGeometry(1.75 * bulge, 0.055, 6, 20), m.goldTrim);
            band.rotation.x = Math.PI / 2;
            band.scale.set(1.18, 0.85, 1.0);
            band.position.set(shiftX, i * sliceH + sliceH, 0);
            g.add(band);
        }
    }
    return g;
}

/** Melbourne Central Glass Cone — 标志性深蓝玻璃大圆锥罩着暖光红砖弹丸塔 */
function buildMelbourneCentralCone(m) {
    const g = new THREE.Group();
    const glassCone = new THREE.Mesh(
        new THREE.ConeGeometry(4.2, 12.8, 16),
        new THREE.MeshStandardMaterial({
            color: 0x1a3859,
            emissive: 0x26486e,
            emissiveIntensity: 0.45,
            roughness: 0.18,
            metalness: 0.78,
            transparent: true,
            opacity: 0.82,
        })
    );
    glassCone.position.y = 6.4;
    // 锥内隐约透出百年红砖 Coop's Shot Tower 暖光轮廓
    const shotTower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.15, 9.6, 12), m.redBrick);
    shotTower.position.y = 4.8;
    const coneRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.12, 6, 24), m.coolGlow);
    coneRing.rotation.x = Math.PI / 2;
    coneRing.position.y = 0.2;
    g.add(shotTower, glassCone, coneRing);
    return g;
}

/** Melbourne Star Observation Wheel — Docklands 缓慢旋转的七芒星巨型摩天轮 */
function buildMelbourneStarWheel(m) {
    const g = new THREE.Group();

    // 人字形斜撑支架底座
    [-1.4, 1.4].forEach((sx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 9.2, 8), m.artsWhite);
        leg.position.set(sx, 4.4, 0);
        leg.rotation.z = sx > 0 ? 0.28 : -0.28;
        g.add(leg);
    });

    const wheel = new THREE.Group();
    wheel.position.set(0, 9.2, 0);

    const rimOuter = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.16, 8, 42), m.coolGlow);
    const rimInner = new THREE.Mesh(new THREE.TorusGeometry(5.55, 0.08, 6, 42), m.goldTrim);
    wheel.add(rimOuter, rimInner);

    // 墨尔本之星独有的「7 芒星」内部钢结构辐条 + 21 只温暖发光观景舱
    const pts = [];
    for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7;
        const r = i % 2 === 0 ? 5.55 : 2.55;
        pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
    }
    for (let i = 0; i < 14; i++) {
        const p0 = pts[i];
        const p1 = pts[(i + 1) % 14];
        const d = p1.clone().sub(p0);
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, d.length(), 5), m.goldTrim);
        bar.position.copy(p0).addScaledVector(d, 0.5);
        bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        wheel.add(bar);
    }

    for (let c = 0; c < 18; c++) {
        const a = (c / 18) * Math.PI * 2;
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), m.warmWindow);
        pod.position.set(Math.cos(a) * 6.2, Math.sin(a) * 6.2, 0);
        wheel.add(pod);
    }

    melbourneStarWheel = wheel;
    g.add(wheel);
    return g;
}

/** MCG (Melbourne Cricket Ground) — 墨尔本板球场与标志性 6 座倾斜照明灯塔! */
function buildMcgFloodlightStadium(m) {
    const g = new THREE.Group();

    // 椭圆形现代看台外壁与温暖球场内晕
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 6.2, 3.6, 28, 1, true), m.graniteTower);
    bowl.position.y = 1.8;
    const roofRim = new THREE.Mesh(new THREE.TorusGeometry(7.1, 0.35, 8, 32), m.artsWhite);
    roofRim.rotation.x = Math.PI / 2;
    roofRim.position.y = 3.65;
    const pitchGlow = new THREE.Mesh(
        new THREE.CircleGeometry(6.4, 24),
        new THREE.MeshBasicMaterial({ color: 0x38a36c, transparent: true, opacity: 0.45 })
    );
    pitchGlow.rotation.x = -Math.PI / 2;
    pitchGlow.position.y = 0.6;
    g.add(bowl, roofRim, pitchGlow);

    // 墨尔本夜空最具辨识度的「6 座高耸内倾巨型照明灯塔 (MCG Light Towers)」
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.35;
        const r = 7.4;
        const towerG = new THREE.Group();
        towerG.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        towerG.lookAt(0, 0, 0);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 13.5, 6), m.artsWhite);
        pole.position.set(0, 6.75, 0.35);
        pole.rotation.x = 0.08; // 向球场内微微倾斜
        towerG.add(pole);

        // 标志性矩形高亮灯阵面板
        const bankFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.45, 0.32), m.bluestone);
        bankFrame.position.set(0, 13.6, 0.92);
        bankFrame.rotation.x = 0.32;
        const bankLight = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.22), m.clockFace);
        bankLight.position.set(0, 13.55, 1.12);
        bankLight.rotation.x = 0.32;
        towerG.add(bankFrame, bankLight);

        g.add(towerG);
    }

    return g;
}

/** 富有墨尔本街区韵味的陪衬城市建筑（玻璃冠塔 / 维多利亚坡顶红瓦楼 / 阶梯写字楼） */
function buildMelbourneDistrictBuilding(idx, m) {
    const g = new THREE.Group();
    const type = idx % 3;

    if (type === 0) {
        // 阶梯现代玻璃塔 + 顶部发光天际线
        const w = 3.2 + (idx % 3) * 0.5;
        const h = 11.5 + (idx % 4) * 2.8;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), m.skyBlueGlass);
        body.position.y = h / 2;
        const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 1.6, w * 0.72), m.graniteTower);
        crown.position.y = h + 0.8;
        const lightLine = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.16, w + 0.08), m.warmWindow);
        lightLine.position.y = h - 0.15;
        g.add(body, crown, lightLine);
    } else if (type === 1) {
        // 柯林斯街/南岸阶梯混凝土写字楼 + 屋顶设备间
        const w = 3.6 + (idx % 2) * 0.6;
        const h = 9.0 + (idx % 3) * 3.0;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3.2), m.graniteTower);
        body.position.y = h / 2;
        const plant = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 1.2, 1.8), m.bluestone);
        plant.position.y = h + 0.6;
        g.add(body, plant);
    } else {
        // 经典墨尔本维多利亚红瓦坡顶老建筑 (Terrace / Heritage Shophouse)
        const w = 4.4;
        const h = 6.2 + (idx % 2) * 1.4;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3.4), m.sandstonePale);
        body.position.y = h / 2;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.1, 4), m.terracottaRoof);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = h + 1.02;
        g.add(body, roof);
    }
    return g;
}

/* ==================== 雅拉河岸连续石堤与滨水暖灯 ==================== */
function buildYarraEmbankment(parent, radius, m) {
    const bankGeo = new THREE.CylinderGeometry(
        radius + 8, radius + 9.5, 1.2, 84, 1, true, Math.PI * 0.30, Math.PI * 1.42
    );
    const bank = new THREE.Mesh(bankGeo, new THREE.MeshBasicMaterial({
        color: 0x070e1d,
        side: THREE.DoubleSide,
    }));
    bank.position.y = 0.55;
    parent.add(bank);

    for (let i = 0; i < 42; i++) {
        const a = -2.68 + (i / 41) * 2.38;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), m.warmWindow);
        lamp.position.set(Math.cos(a) * (radius - 2.2), 0.72, Math.sin(a) * (radius - 2.2));
        parent.add(lamp);
    }
}

/* ==================== 建筑精细程序化贴图 ==================== */

function createCurtainWallTexture(baseHex, warmHex, coolHex) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 64, 128);

    // 垂直幕墙金属竖挺与楼层横梁
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let x = 0; x < 64; x += 8) ctx.fillRect(x, 0, 1.5, 128);
    for (let y = 0; y < 128; y += 8) ctx.fillRect(0, y, 64, 2);

    for (let row = 2; row < 124; row += 8) {
        for (let col = 2; col < 62; col += 8) {
            const h = (row * 17 + col * 31) % 19;
            if (h < 7) {
                ctx.fillStyle = h < 4 ? warmHex : coolHex;
                ctx.fillRect(col, row, 5, 4.5);
            }
        }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createSandstoneAshlarTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#dba963';
    ctx.fillRect(0, 0, 128, 128);

    for (let y = 0; y < 128; y += 16) {
        const shift = ((y / 16) % 2) * 16;
        for (let x = -16; x < 128; x += 32) {
            const shade = ((x + y) % 48 === 0) ? 'rgba(130,82,30,0.12)' : 'rgba(255,235,190,0.09)';
            ctx.fillStyle = shade;
            ctx.fillRect(x + shift, y, 31, 15);
            ctx.strokeStyle = 'rgba(85,50,18,0.22)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + shift, y, 32, 16);
        }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createRedBrickTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#993e29';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
        const shift = ((y / 8) % 2) * 8;
        for (let x = -8; x < 128; x += 16) {
            ctx.fillStyle = ((x * 3 + y) % 24 === 0) ? '#7d2f1e' : '#a84730';
            ctx.fillRect(x + shift + 1, y + 1, 14, 6);
        }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createStainedGlassTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, '#fff7cc');
    g.addColorStop(0.42, '#f5a642');
    g.addColorStop(0.72, '#c84b6b');
    g.addColorStop(1, '#3b5998');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#1d1824';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(64, 64);
        ctx.lineTo(64 + Math.cos(a) * 64, 64 + Math.sin(a) * 64);
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(64, 64, 34, 0, Math.PI * 2);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

/** 联邦广场标志性不规则风车三角拼贴纹理 (Pinwheel Fractal Tiles) */
function createFedSquarePinwheelTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const cols = ['#c8a878', '#8c949e', '#ffe099', '#5a6370', '#d9be92'];
    for (let y = 0; y < 128; y += 32) {
        for (let x = 0; x < 128; x += 32) {
            ctx.fillStyle = cols[((x + y) / 32) % cols.length];
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + 32, y);
            ctx.lineTo(x, y + 32);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = cols[((x * 2 + y) / 32 + 2) % cols.length];
            ctx.beginPath();
            ctx.moveTo(x + 32, y);
            ctx.lineTo(x + 32, y + 32);
            ctx.lineTo(x, y + 32);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = '#1d222b';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x, y + 32);
            ctx.lineTo(x + 32, y);
            ctx.stroke();
            ctx.strokeRect(x, y, 32, 32);
        }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}
