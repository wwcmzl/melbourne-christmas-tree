/**
 * 墨尔本标志性建筑精细 3D 雕刻模块 (Sculpted Melbourne Architectural Landmarks)
 *
 * 在雅拉河岸环景精心雕刻 6 座最具代表性的墨尔本地标建筑：
 * 1. Flinders Street Station (弗林德斯街火车站) — 铜绿肋条大穹顶、中央主拱门、排钟立面、伊丽莎白街钟楼、双侧角亭
 * 2. St Paul's Cathedral (圣保罗大教堂) — 哥特复兴砂岩主尖塔与双西塔、尖拱玫瑰窗、飞扶壁与彩色玻璃暖光
 * 3. Arts Centre Melbourne (墨尔本艺术中心) — 白色放射褶皱帐篷裙座、三段式镂空桁架高塔与灯塔塔尖
 * 4. Eureka Tower (尤里卡大厦) — 三阶错落蓝玻幕墙、顶部 10 层 24K 鎏金皇冠、标志性红线、88 层悬空玻璃立方体 (The Edge)
 * 5. State Library Victoria (维州州立图书馆) — 8 根古典科林斯柱廊、三角山墙、台阶广场与八角肋拱圆顶
 * 6. Princes Bridge & Southbank Embankment (王子桥三孔石拱与复古维多利亚街灯长廊)
 */
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { scene } from './scene.js';

let landmarksRoot = null;
let beaconMesh = null;
let artsSkirtGlowMat = null;

export function buildSculptedMelbourneLandmarks() {
    landmarksRoot = new THREE.Group();
    landmarksRoot.position.y = CONFIG.tree.waterY - 0.08;

    const mats = createArchitecturalMaterials();
    const radius = 44; // 更贴近雅拉河岸，让建筑雕刻细节清晰震撼且不抢前景圣诞树风头

    // 1. 雅拉河南北岸连续深青石堤坝与温暖河岸路灯带
    buildYarraEmbankment(landmarksRoot, radius, mats);

    // 2. 标志性地标沿后半圆黄金视觉位精心布局（面向中心微偏，360° 旋转每一处都有风景）
    // 左侧：尤里卡大厦 (Eureka Tower) + 墨尔本艺术中心 (Arts Centre)
    placeLandmark(landmarksRoot, buildEurekaTower(mats), -2.26, radius + 2.5, 1.0);
    placeLandmark(landmarksRoot, buildArtsCentreSpire(mats), -1.94, radius - 0.5, 1.0);

    // 左中前岸：雅拉河王子桥三孔石拱与河岸路灯
    placeLandmark(landmarksRoot, buildPrincesBridge(mats), -1.62, radius - 6.5, 0.96);

    // 右中黄金位：弗林德斯街火车站 (Flinders St Station) + 紧邻的圣保罗大教堂 (St Paul's Cathedral)
    placeLandmark(landmarksRoot, buildFlindersStreetStation(mats), -1.24, radius - 1.5, 1.05);
    placeLandmark(landmarksRoot, buildStPaulsCathedral(mats), -0.92, radius + 1.0, 1.02);

    // 远右翼：维州州立图书馆古典柱廊与圆顶 (State Library Victoria)
    placeLandmark(landmarksRoot, buildStateLibraryVictoria(mats), -0.58, radius + 2.5, 0.95);

    // 3. 错落陪衬的 CBD & Southbank 现代玻璃幕墙建筑群（退后一层烘托六大地标）
    buildContextualSkyline(landmarksRoot, radius + 10.5, mats);

    scene.add(landmarksRoot);
}

function placeLandmark(parent, group, angle, r, scale = 1) {
    group.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    group.lookAt(0, 0, 0);
    group.scale.setScalar(scale);
    parent.add(group);
}

export function updateMelbourneLandmarks(elapsed) {
    if (beaconMesh) {
        const pulse = 0.75 + 0.35 * Math.sin(elapsed * 2.8);
        beaconMesh.scale.setScalar(pulse);
    }
    if (artsSkirtGlowMat) {
        // 墨尔本艺术中心塔裙夜晚标志性的柔和紫金渐变呼吸灯效
        const h = (0.78 + 0.08 * Math.sin(elapsed * 0.45)) % 1.0;
        artsSkirtGlowMat.emissive.setHSL(h, 0.62, 0.42);
    }
}

/* ==================== 建筑材质库 ==================== */

function createArchitecturalMaterials() {
    const modernWinTex = createModernWindowTexture();
    const sandstoneTex = createSandstoneTexture();
    const stainedGlassTex = createStainedGlassTexture();

    return {
        sandstone: new THREE.MeshStandardMaterial({
            color: 0xd9a866,
            map: sandstoneTex,
            roughness: 0.72,
            metalness: 0.08,
            emissive: 0x3a250e,
            emissiveIntensity: 0.36,
        }),
        sandstoneDark: new THREE.MeshStandardMaterial({
            color: 0xa66b38,
            roughness: 0.78,
            metalness: 0.08,
            emissive: 0x291508,
            emissiveIntensity: 0.30,
        }),
        terracotta: new THREE.MeshStandardMaterial({
            color: 0x8f3a27,
            roughness: 0.72,
            metalness: 0.08,
            emissive: 0x290d07,
            emissiveIntensity: 0.30,
        }),
        verdigrisDome: new THREE.MeshStandardMaterial({
            color: 0x3ea38e,
            roughness: 0.38,
            metalness: 0.45,
            emissive: 0x164a40,
            emissiveIntensity: 0.58,
        }),
        creamMarble: new THREE.MeshStandardMaterial({
            color: 0xe6dcc8,
            roughness: 0.65,
            metalness: 0.06,
            emissive: 0x332b20,
            emissiveIntensity: 0.34,
        }),
        bluestone: new THREE.MeshStandardMaterial({
            color: 0x2b3446,
            roughness: 0.85,
            metalness: 0.12,
            emissive: 0x0b101a,
            emissiveIntensity: 0.25,
        }),
        eurekaGlass: new THREE.MeshStandardMaterial({
            color: 0x1b3358,
            emissive: 0x26354f,
            emissiveMap: modernWinTex,
            emissiveIntensity: 0.85,
            roughness: 0.24,
            metalness: 0.72,
        }),
        eurekaGold: new THREE.MeshStandardMaterial({
            color: 0xffd562,
            emissive: 0xd4961a,
            emissiveIntensity: 0.78,
            roughness: 0.16,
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
        clockFace: new THREE.MeshBasicMaterial({ color: 0xfff6d9 }),
        stainedGlass: new THREE.MeshStandardMaterial({
            map: stainedGlassTex,
            emissive: 0xffc670,
            emissiveMap: stainedGlassTex,
            emissiveIntensity: 0.95,
            roughness: 0.3,
        }),
        artsWhite: new THREE.MeshStandardMaterial({
            color: 0xf6f1e6,
            emissive: 0xc2b28f,
            emissiveIntensity: 0.55,
            roughness: 0.38,
            metalness: 0.25,
        }),
        crimsonStripe: new THREE.MeshBasicMaterial({ color: 0xe63946 }),
        bgTower: new THREE.MeshStandardMaterial({
            color: 0x111c32,
            emissive: 0x262118,
            emissiveMap: modernWinTex,
            emissiveIntensity: 0.52,
            roughness: 0.82,
            metalness: 0.22,
        }),
    };
}

/* ==================== 1. 弗林德斯街火车站 (Flinders Street Station) ==================== */
function buildFlindersStreetStation(m) {
    const g = new THREE.Group();

    // 基座台阶
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.8, 5.2), m.bluestone);
    plinth.position.y = 0.4;
    g.add(plinth);

    // 主体砂岩立面（左右双翼 + 中央主楼）
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(14.2, 4.4, 4.4), m.sandstone);
    mainBody.position.y = 3.0;
    g.add(mainBody);

    // 红砖水平饰带与顶檐护墙
    const brickBandMid = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.34, 4.6), m.terracotta);
    brickBandMid.position.y = 3.4;
    const brickCornice = new THREE.Mesh(new THREE.BoxGeometry(14.7, 0.42, 4.75), m.terracotta);
    brickCornice.position.y = 5.3;
    g.add(brickBandMid, brickCornice);

    // 标志性中央圆拱主入口亭 (Swanston St Corner Entrance)
    const centerPav = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.4, 4.9), m.sandstone);
    centerPav.position.set(0, 3.5, 0.18);
    g.add(centerPav);

    // 中央三角山墙与主玻璃半圆拱门
    const archBack = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.3, 18, 1, false, 0, Math.PI), m.warmWindow);
    archBack.rotation.z = Math.PI / 2;
    archBack.rotation.y = Math.PI / 2;
    archBack.position.set(0, 1.9, 2.58);
    g.add(archBack);

    const archDoor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 0.24), m.warmWindow);
    archDoor.position.set(0, 1.5, 2.55);
    g.add(archDoor);

    // 拱门外部雕刻砂岩门框双柱
    [-1.65, 1.65].forEach((px) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 3.6, 10), m.creamMarble);
        col.position.set(px, 2.6, 2.68);
        g.add(col);
    });

    // 著名“车站排钟 (Under the Clocks)” — 6 只精致发光圆钟
    for (let i = 0; i < 6; i++) {
        const cx = -1.65 + i * 0.66;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14), m.goldTrim);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(cx, 4.25, 2.68);
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.17, 14), m.clockFace);
        face.position.set(cx, 4.25, 2.76);
        g.add(rim, face);
    }

    // 标志性中央铜绿大穹顶（底座鼓楼 + 半球铜绿穹顶 + 10 根金色经线肋条 + 顶灯笼亭）
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.35, 1.25, 16), m.sandstone);
    drum.position.set(0, 6.6, 0.1);
    g.add(drum);

    const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.2, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        m.verdigrisDome
    );
    dome.position.set(0, 7.18, 0.1);
    g.add(dome);

    // 穹顶表面雕刻金色弧形肋条
    for (let r = 0; r < 6; r++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.045, 6, 24, Math.PI), m.goldTrim);
        rib.position.set(0, 7.18, 0.1);
        rib.rotation.y = (r / 6) * Math.PI;
        g.add(rib);
    }

    // 穹顶采光小亭与金色旗杆
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 0.72, 8), m.warmWindow);
    lantern.position.set(0, 9.55, 0.1);
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.55, 8), m.verdigrisDome);
    lanternCap.position.set(0, 10.12, 0.1);
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.35, 6), m.goldTrim);
    finial.position.set(0, 10.9, 0.1);
    g.add(lantern, lanternCap, finial);

    // 左侧标志性高耸伊丽莎白街钟楼 (Elizabeth St Clock Tower)
    const towerBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8.8, 2.6), m.sandstone);
    towerBase.position.set(-5.9, 5.2, 0.2);
    g.add(towerBase);
    const towerCap = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.36, 2.9), m.terracotta);
    towerCap.position.set(-5.9, 9.7, 0.2);
    const towerDome = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        m.verdigrisDome
    );
    towerDome.position.set(-5.9, 9.85, 0.2);
    const towerSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 1.2, 6), m.goldTrim);
    towerSpire.position.set(-5.9, 11.4, 0.2);
    g.add(towerCap, towerDome, towerSpire);

    // 钟楼四面大发光时钟
    [[0, 1.34, 0], [0, -1.34, Math.PI], [1.34, 0, Math.PI / 2], [-1.34, 0, -Math.PI / 2]].forEach(([dx, dz, ry]) => {
        const cf = new THREE.Mesh(new THREE.CircleGeometry(0.62, 18), m.clockFace);
        cf.position.set(-5.9 + dx, 8.15, 0.2 + dz);
        cf.rotation.y = ry;
        g.add(cf);
    });

    // 右侧对称角楼小铜绿穹顶
    const rightCupola = new THREE.Mesh(
        new THREE.SphereGeometry(1.18, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        m.verdigrisDome
    );
    rightCupola.position.set(5.9, 5.5, 0.2);
    g.add(rightCupola);

    // 两翼整齐排列的暖光拱形窗户
    [-4.1, -3.0, 3.0, 4.1, 5.2, 6.2].forEach((wx) => {
        const wUpper = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.05, 0.14), m.warmWindow);
        wUpper.position.set(wx, 4.35, 2.24);
        const wLower = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.35, 0.14), m.warmWindow);
        wLower.position.set(wx, 2.15, 2.24);
        g.add(wUpper, wLower);
    });

    return g;
}

/* ==================== 2. 圣保罗大教堂 (St Paul's Cathedral — 致敬图一哥特尖塔与玫瑰窗!) ==================== */
function buildStPaulsCathedral(m) {
    const g = new THREE.Group();

    // 哥特教堂主体殿堂（暖砂岩墙体 + 墨尔本特色蓝石水平条纹）
    const nave = new THREE.Mesh(new THREE.BoxGeometry(8.8, 6.8, 6.4), m.sandstone);
    nave.position.y = 3.4;
    g.add(nave);

    // 墨尔本圣保罗大教堂标志性的黄砂岩与深蓝石双色条纹带
    [1.8, 3.6, 5.4].forEach((by) => {
        const band = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.28, 6.6), m.bluestone);
        band.position.y = by;
        g.add(band);
    });

    // 陡峭哥特人字坡屋顶与正面三角山墙（与图一背景几乎如出一辙！）
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-3.2, 0);
    gableShape.lineTo(0, 4.4);
    gableShape.lineTo(3.2, 0);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.6, bevelEnabled: false });
    const gable = new THREE.Mesh(gableGeo, m.sandstone);
    gable.position.set(0, 6.6, 2.95);
    g.add(gable);

    // 山墙顶小型十字架与四叶草玫瑰窗
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 0.16), m.goldTrim);
    crossV.position.set(0, 11.4, 3.25);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.16), m.goldTrim);
    crossH.position.set(0, 11.55, 3.25);
    g.add(crossV, crossH);

    // 正面大型发光哥特彩绘玻璃玫瑰窗 + 三联尖拱窗
    const roseOuter = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.12, 8, 24), m.sandstoneDark);
    roseOuter.position.set(0, 5.1, 3.28);
    const roseGlass = new THREE.Mesh(new THREE.CircleGeometry(1.22, 24), m.stainedGlass);
    roseGlass.position.set(0, 5.1, 3.24);
    g.add(roseOuter, roseGlass);

    [-1.4, 0, 1.4].forEach((lx) => {
        const lancet = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 0.12), m.stainedGlass);
        lancet.position.set(lx, 2.1, 3.24);
        g.add(lancet);
    });

    // 辅助函数：雕刻一座完整哥特八角尖塔（方塔座 + 四个角小尖顶 + 八棱锥主尖塔 + 金十字）
    const makeGothicSpire = (baseW, baseH, spireH, x, z) => {
        const sg = new THREE.Group();
        sg.position.set(x, 0, z);

        const shaft = new THREE.Mesh(new THREE.BoxGeometry(baseW, baseH, baseW), m.sandstone);
        shaft.position.y = baseH / 2;
        sg.add(shaft);

        // 塔身细长哥特百叶窗
        const slit = new THREE.Mesh(new THREE.BoxGeometry(baseW * 0.28, baseH * 0.34, baseW + 0.1), m.stainedGlass);
        slit.position.y = baseH * 0.72;
        sg.add(slit);

        // 主八角尖塔（带精致棱线感）
        const spire = new THREE.Mesh(new THREE.ConeGeometry(baseW * 0.56, spireH, 8), m.sandstoneDark);
        spire.position.y = baseH + spireH / 2;
        sg.add(spire);

        // 四个护角哥特小尖顶 (Pinnacles)
        const off = baseW * 0.44;
        [[-off, -off], [off, -off], [-off, off], [off, off]].forEach(([px, pz]) => {
            const pin = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.1, 6), m.sandstone);
            pin.position.set(px, baseH + 1.0, pz);
            sg.add(pin);
        });

        // 塔尖金色十字架
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6), m.goldTrim);
        tip.position.y = baseH + spireH + 0.45;
        sg.add(tip);
        return sg;
    };

    // 圣保罗大教堂著名的「三尖塔组合」：高耸中央主尖塔 + 前方双西塔！
    g.add(makeGothicSpire(3.1, 10.2, 11.2, 0, -1.1));     // 中央高塔
    g.add(makeGothicSpire(2.3, 8.8, 7.6, -3.5, 1.9));     // 左西塔
    g.add(makeGothicSpire(2.3, 8.8, 7.6, 3.5, 1.9));      // 右西塔

    return g;
}

/* ==================== 3. 墨尔本艺术中心尖塔 (Arts Centre Melbourne Spire) ==================== */
function buildArtsCentreSpire(m) {
    const g = new THREE.Group();

    // 剧院圆石底座与金色灯环
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, 2.4, 16), m.bluestone);
    podium.position.y = 1.2;
    g.add(podium);

    const podiumRing = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.1, 8, 36), m.goldTrim);
    podiumRing.rotation.x = Math.PI / 2;
    podiumRing.position.y = 2.45;
    g.add(podiumRing);

    // 标志性白色放射褶皱大帐篷裙座（克制自发光，让 16 根放射肋条与紫金呼吸灯光清晰可辨）
    artsSkirtGlowMat = new THREE.MeshStandardMaterial({
        color: 0xdad5e3,
        emissive: 0x7b3fb0,
        emissiveIntensity: 0.36,
        roughness: 0.45,
        metalness: 0.12,
        side: THREE.DoubleSide,
    });
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(4.3, 3.8, 16, 1, true), artsSkirtGlowMat);
    skirt.position.y = 4.2;
    g.add(skirt);

    // 16 根白色放射伞骨肋条勾勒帐篷裙
    for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 5.4, 6), m.artsWhite);
        rib.position.set(Math.cos(a) * 2.15, 4.1, Math.sin(a) * 2.15);
        rib.rotation.z = Math.cos(a) * 0.72;
        rib.rotation.x = -Math.sin(a) * 0.72;
        g.add(rib);
    }

    // 三段式精雕镂空钢结构尖塔：8 根主立柱 + 7 层发光水平环圈 + 顶针灯标
    const spireHeight = 19.5;
    const baseY = 5.2;
    const bottomR = 1.9;
    const topR = 0.08;

    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const p0 = new THREE.Vector3(Math.cos(a) * bottomR, baseY, Math.sin(a) * bottomR);
        const p1 = new THREE.Vector3(Math.cos(a) * topR, baseY + spireHeight, Math.sin(a) * topR);
        const dir = p1.clone().sub(p0);
        const len = dir.length();

        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.068, len, 6), m.artsWhite);
        strut.position.copy(p0).addScaledVector(dir, 0.5);
        strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        g.add(strut);
    }

    // 7 层水平环桁架与金白发光环
    for (let k = 0; k < 7; k++) {
        const frac = k / 7;
        const ry = baseY + frac * spireHeight * 0.88;
        const rr = THREE.MathUtils.lerp(bottomR, topR, frac * 0.88);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.045, 6, 20), m.artsWhite);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = ry;
        g.add(ring);
    }

    // 中央发光灯芯与塔顶呼吸信标
    const coreMast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, spireHeight * 0.92, 8), m.warmWindow);
    coreMast.position.y = baseY + spireHeight * 0.46;
    g.add(coreMast);

    beaconMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xfff5cc })
    );
    beaconMesh.position.y = baseY + spireHeight + 0.15;
    g.add(beaconMesh);

    return g;
}

/* ==================== 4. 尤里卡大厦 (Eureka Tower — 阶梯幕墙 + 24K 金顶 + 88层悬空玻璃盒) ==================== */
function buildEurekaTower(m) {
    const g = new THREE.Group();

    // 阶梯错落的三段式主体蓝玻塔身
    const mainShaft = new THREE.Mesh(new THREE.BoxGeometry(3.8, 25.5, 3.8), m.eurekaGlass);
    mainShaft.position.y = 12.75;
    g.add(mainShaft);

    const sideWingL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 21.5, 3.2), m.eurekaGlass);
    sideWingL.position.set(-2.2, 10.75, -0.2);
    const sideWingR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 17.8, 3.0), m.eurekaGlass);
    sideWingR.position.set(2.1, 8.9, 0.25);
    g.add(sideWingL, sideWingR);

    // 标志性顶部 10 层 24K 鎏金玻璃皇冠 + 水平金框层线
    const goldCrown = new THREE.Mesh(new THREE.BoxGeometry(3.92, 4.4, 3.92), m.eurekaGold);
    goldCrown.position.y = 23.3;
    g.add(goldCrown);

    for (let f = 0; f < 4; f++) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.12, 4.02), m.bluestone);
        band.position.y = 21.6 + f * 1.05;
        g.add(band);
    }

    // 标志性贯穿高层的猩红垂直丝带（象征尤里卡栅栏事件）
    const redStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 19.5, 0.18), m.crimsonStripe);
    redStripe.position.set(1.45, 14.5, 1.98);
    g.add(redStripe);

    // 88 层著名的悬空玻璃观景立方体 ("The Edge" Skydeck Cube!)
    const edgeCube = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.82, 1.1),
        new THREE.MeshBasicMaterial({ color: 0xbef2ff, transparent: true, opacity: 0.9 })
    );
    edgeCube.position.set(-0.6, 21.0, 2.25);
    g.add(edgeCube);

    // 顶部白色斜翼鳍片与航标天线
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.4, 2.2), m.artsWhite);
    fin.position.set(0.8, 27.1, 0);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 3.2, 6), m.artsWhite);
    antenna.position.set(-0.6, 27.1, 0);
    g.add(fin, antenna);

    return g;
}

/* ==================== 5. 维州州立图书馆 (State Library Victoria — 八柱廊与经典大圆顶) ==================== */
function buildStateLibraryVictoria(m) {
    const g = new THREE.Group();

    // 著名宽阔前坪大台阶（墨尔本学生最爱晒太阳的地方！）
    for (let s = 0; s < 3; s++) {
        const step = new THREE.Mesh(
            new THREE.BoxGeometry(10.6 - s * 0.7, 0.36, 6.2 - s * 0.5),
            m.creamMarble
        );
        step.position.set(0, 0.18 + s * 0.36, 0.6 - s * 0.2);
        g.add(step);
    }

    // 象牙白新古典建筑主体
    const body = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4.4, 4.6), m.creamMarble);
    body.position.y = 3.2;
    g.add(body);

    // 8 根精细科林斯古典石柱 (Corinthian Portico)
    for (let i = 0; i < 8; i++) {
        const cx = -3.5 + i * 1.0;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 4.1, 10), m.creamMarble);
        col.position.set(cx, 3.1, 2.65);
        g.add(col);
    }

    // 柱廊后暖光高窗
    for (let i = 0; i < 5; i++) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.2, 0.12), m.warmWindow);
        win.position.set(-2.6 + i * 1.3, 3.1, 2.34);
        g.add(win);
    }

    // 古典三角山墙门楣 (Pediment)
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-4.4, 0);
    pedShape.lineTo(0, 1.8);
    pedShape.lineTo(4.4, 0);
    pedShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 0.9, bevelEnabled: false });
    const ped = new THREE.Mesh(pedGeo, m.creamMarble);
    ped.position.set(0, 5.25, 2.05);
    g.add(ped);

    // 著名的拉筹伯阅览室八角鼓座与大圆顶 (La Trobe Reading Room Dome)
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.5, 1.5, 8), m.creamMarble);
    drum.position.set(0, 6.1, -0.4);
    const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.35, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        m.verdigrisDome
    );
    dome.position.set(0, 6.8, -0.4);
    const skylight = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.55, 8), m.warmWindow);
    skylight.position.set(0, 9.2, -0.4);
    g.add(drum, dome, skylight);

    return g;
}

/* ==================== 6. 雅拉河王子桥 (Princes Bridge — 标志性三孔石拱与维多利亚街灯) ==================== */
function buildPrincesBridge(m) {
    const g = new THREE.Group();

    // 桥面与两侧护栏
    const deck = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.72, 2.4), m.bluestone);
    deck.position.y = 2.6;
    g.add(deck);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.25, 2.55), m.goldTrim);
    rail.position.y = 3.05;
    g.add(rail);

    // 4 座厚重蓝石桥墩 + 3 道金色弧形桥拱
    [-6.6, -2.2, 2.2, 6.6].forEach((px) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 2.7), m.bluestone);
        pier.position.set(px, 1.35, 0);
        g.add(pier);

        // 桥墩顶部维多利亚复古暖黄球形街灯
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.6, 6), m.bluestone);
        pole.position.set(px, 3.8, 1.05);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), m.warmWindow);
        lamp.position.set(px, 4.65, 1.05);
        g.add(pole, lamp);
    });

    [-4.4, 0, 4.4].forEach((ax) => {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.14, 8, 20, Math.PI), m.goldTrim);
        arch.position.set(ax, 0.55, 1.18);
        g.add(arch);
    });

    return g;
}

/* ==================== 雅拉河岸连续堤坝与陪衬远景 CBD 建筑群 ==================== */
function buildYarraEmbankment(parent, radius, m) {
    const bankGeo = new THREE.CylinderGeometry(
        radius + 8, radius + 9.5, 1.2, 80, 1, true, Math.PI * 0.35, Math.PI * 1.32
    );
    const bank = new THREE.Mesh(bankGeo, new THREE.MeshBasicMaterial({
        color: 0x070e1d,
        side: THREE.DoubleSide,
    }));
    bank.position.y = 0.55;
    parent.add(bank);

    // 沿河岸点缀一排温暖的南岸滨水漫步灯点
    for (let i = 0; i < 36; i++) {
        const a = -2.55 + (i / 35) * 2.05;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), m.warmWindow);
        lamp.position.set(Math.cos(a) * (radius - 2.2), 0.72, Math.sin(a) * (radius - 2.2));
        parent.add(lamp);
    }
}

function buildContextualSkyline(parent, radius, m) {
    const count = 26;
    for (let i = 0; i < count; i++) {
        const frac = i / (count - 1);
        const angle = -2.72 + frac * 2.34;
        const w = 2.8 + ((i * 19) % 20) * 0.14;
        const h = 5.5 + ((i * 31) % 11) * 1.15;
        const d = 3.0;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m.bgTower);
        mesh.position.set(Math.cos(angle) * radius, h / 2, Math.sin(angle) * radius);
        mesh.lookAt(0, h / 2, 0);
        parent.add(mesh);
    }
}

/* ==================== 程序化建筑精细贴图 ==================== */

function createModernWindowTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#070f1e';
    ctx.fillRect(0, 0, 64, 128);

    for (let row = 4; row < 122; row += 7) {
        for (let col = 4; col < 60; col += 8) {
            if (((row * 7 + col * 13) % 11) < 4) {
                ctx.fillStyle = ((row + col) % 3 === 0) ? '#9be0ff' : '#ffe29c';
                ctx.fillRect(col, row, 5, 4);
            }
        }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createSandstoneTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d9a866';
    ctx.fillRect(0, 0, 128, 128);
    // 精致砂岩砌石横缝纹理
    for (let y = 0; y < 128; y += 16) {
        ctx.fillStyle = (y % 32 === 0) ? 'rgba(130, 82, 34, 0.14)' : 'rgba(255, 232, 185, 0.10)';
        ctx.fillRect(0, y, 128, 15);
        ctx.fillStyle = 'rgba(92, 56, 22, 0.22)';
        ctx.fillRect(0, y + 15, 128, 1);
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
    g.addColorStop(0, '#fff6cc');
    g.addColorStop(0.42, '#f5a642');
    g.addColorStop(0.72, '#c84b6b');
    g.addColorStop(1, '#3b5998');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    // 哥特花窗铅条几何分隔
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
