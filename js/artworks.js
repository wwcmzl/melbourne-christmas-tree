/**
 * 墨尔本三风格精绘明信片艺术引擎 (High-Detail 3-Style Fine-Art Canvas Engine)
 *
 * 三种截然不同、极具辨识度的艺术质感：
 * 1. poster     — 🎨 1930s 复古澳洲旅行海报风 (Art Deco 放射光芒 + 建筑几何光影 + 复古石版印刷网纹)
 * 2. watercolor — 🌸 宫崎骏暖调水彩手绘风 (多层湿画法水彩晕染 + 纸纹肌理 + 精致水墨勾线与水粉高光)
 * 3. riso       — ✨ 孔版印刷与 35mm 胶片夜景风 (限量专色叠加错位套印 + 斜向半调网点 + 胶片颗粒晕光)
 */

// 确定性伪随机生成器，确保每张明信片细节精致稳定、刷新不闪烁
function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

export function renderArtworkById(id, ctx, x, y, w, h) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(x, y);

    switch (id) {
        // Style 1: 🎨 复古澳洲旅行海报风
        case 'flinders': drawFlindersPoster(ctx, w, h); break;
        case 'brighton': drawBrightonPoster(ctx, w, h); break;
        case 'yarra':    drawYarraPoster(ctx, w, h); break;

        // Style 2: 🌸 暖调水彩手绘风
        case 'coffee':   drawCoffeeWatercolor(ctx, w, h); break;
        case 'wattle':   drawWattleKoalaWatercolor(ctx, w, h); break;
        case 'stkilda':  drawStKildaWatercolor(ctx, w, h); break;

        // Style 3: ✨ 孔版印刷与胶片噪点风
        case 'crux':     drawCruxRisograph(ctx, w, h); break;
        case 'greeting': drawGreetingRisograph(ctx, w, h); break;
        default:         drawGreetingRisograph(ctx, w, h); break;
    }

    ctx.restore();
}

/* =========================================================================
 * STYLE 1: 🎨 1930s 复古澳洲旅行海报风 (Vintage Art Deco Lithograph Poster)
 * ========================================================================= */

function drawArtDecoSunburst(ctx, cx, cy, maxR, rays, c1, c2) {
    ctx.save();
    for (let i = 0; i < rays; i++) {
        const a0 = (i / rays) * Math.PI * 2;
        const a1 = ((i + 0.5) / rays) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, maxR, a0, a1);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
}

function applyLithoPosterFinish(ctx, w, h, seed) {
    const rng = makeRng(seed);
    // 复古印刷轻微颗粒与丝网质感
    ctx.save();
    for (let i = 0; i < 3200; i++) {
        const px = rng() * w;
        const py = rng() * h;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,244,218,0.06)' : 'rgba(20,14,10,0.08)';
        ctx.fillRect(px, py, 1.8, 1.8);
    }
    // 复古海报细微暗角与温润金边光晕
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.25, w * 0.5, h * 0.5, h * 0.72);
    vig.addColorStop(0, 'rgba(255,230,170,0.06)');
    vig.addColorStop(1, 'rgba(18,10,24,0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
}

/** 1. Flinders St Station — 1930s Art Deco 海报：金霞放射天空 + 铜绿大穹顶 + 复古绿金电车 */
function drawFlindersPoster(ctx, w, h) {
    // 暮色天空基底 + Art Deco 落日放射光线
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#121b3a');
    sky.addColorStop(0.42, '#4a264d');
    sky.addColorStop(0.78, '#d4613c');
    sky.addColorStop(1, '#f7ba63');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    drawArtDecoSunburst(ctx, w * 0.52, h * 0.56, h * 0.9, 24, 'rgba(255,212,120,0.12)', 'rgba(255,140,80,0.0)');

    // 柔和落日圆轮
    const sunG = ctx.createRadialGradient(w * 0.52, h * 0.48, 8, w * 0.52, h * 0.48, 130);
    sunG.addColorStop(0, '#fff4cf');
    sunG.addColorStop(0.45, 'rgba(255,198,104,0.85)');
    sunG.addColorStop(1, 'rgba(240,120,65,0)');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.48, 130, 0, Math.PI * 2);
    ctx.fill();

    // 远景城市剪影层
    ctx.fillStyle = '#1f1c3a';
    [[16, 175, 48], [68, 210, 42], [442, 225, 52], [498, 165, 58]].forEach(([bx, bh, bw]) => {
        ctx.fillRect(bx, h * 0.68 - bh, bw, bh);
    });

    const groundY = h * 0.77;

    // 弗林德斯车站精细建筑立面 (Edwardian Baroque)
    // 左侧时钟钟楼
    ctx.fillStyle = '#cf9448';
    ctx.fillRect(w * 0.08, groundY - 228, 72, 228);
    ctx.fillStyle = '#a85a2e';
    ctx.fillRect(w * 0.08 - 4, groundY - 236, 80, 12);
    // 钟楼小铜绿穹顶
    ctx.fillStyle = '#2c7a6e';
    ctx.beginPath();
    ctx.arc(w * 0.08 + 36, groundY - 236, 26, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f5d27b';
    ctx.fillRect(w * 0.08 + 34, groundY - 278, 4, 18);
    // 钟楼大圆钟
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(w * 0.08 + 36, groundY - 190, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3d2214';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.08 + 36, groundY - 190);
    ctx.lineTo(w * 0.08 + 36, groundY - 201);
    ctx.moveTo(w * 0.08 + 36, groundY - 190);
    ctx.lineTo(w * 0.08 + 45, groundY - 187);
    ctx.stroke();

    // 中央标志性铜绿大穹顶 (Layered verdigris dome with golden ribs)
    const domeCx = w * 0.52;
    const domeBaseY = groundY - 168;
    const domeGrad = ctx.createLinearGradient(domeCx - 78, domeBaseY - 75, domeCx + 78, domeBaseY);
    domeGrad.addColorStop(0, '#58b4a1');
    domeGrad.addColorStop(0.5, '#2b7a6d');
    domeGrad.addColorStop(1, '#184a45');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(domeCx, domeBaseY, 76, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    // 穹顶金色肋条与塔尖
    ctx.strokeStyle = 'rgba(255,222,135,0.45)';
    ctx.lineWidth = 2;
    [-0.55, -0.22, 0.22, 0.55].forEach((k) => {
        ctx.beginPath();
        ctx.ellipse(domeCx, domeBaseY, Math.abs(k) * 76, 76, 0, Math.PI, 0);
        ctx.stroke();
    });
    ctx.fillStyle = '#e5b254';
    ctx.fillRect(domeCx - 10, domeBaseY - 94, 20, 20);
    ctx.fillRect(domeCx - 2, domeBaseY - 122, 4, 30);

    // 车站主体砂岩黄建筑群
    const facadeGrad = ctx.createLinearGradient(0, domeBaseY, 0, groundY);
    facadeGrad.addColorStop(0, '#e3aa56');
    facadeGrad.addColorStop(1, '#b87232');
    ctx.fillStyle = facadeGrad;
    ctx.fillRect(w * 0.16, domeBaseY, w * 0.76, groundY - domeBaseY);

    // 红砖饰带与檐口阴影
    ctx.fillStyle = '#8c3b28';
    ctx.fillRect(w * 0.15, domeBaseY - 8, w * 0.78, 14);
    ctx.fillRect(w * 0.16, domeBaseY + 52, w * 0.76, 10);

    // 标志性中央巨型半圆玻璃主拱门
    ctx.fillStyle = '#241826';
    ctx.beginPath();
    ctx.arc(domeCx, groundY, 64, Math.PI, 0);
    ctx.fill();
    // 拱门内金色放射窗格
    const archGlow = ctx.createRadialGradient(domeCx, groundY - 12, 8, domeCx, groundY - 12, 62);
    archGlow.addColorStop(0, '#ffe699');
    archGlow.addColorStop(0.6, '#d47e36');
    archGlow.addColorStop(1, '#3b202b');
    ctx.fillStyle = archGlow;
    ctx.beginPath();
    ctx.arc(domeCx, groundY, 54, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#2e1a18';
    ctx.lineWidth = 2.5;
    for (let r = 0; r <= 6; r++) {
        const ang = Math.PI + (r / 6) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(domeCx, groundY);
        ctx.lineTo(domeCx + Math.cos(ang) * 54, groundY + Math.sin(ang) * 54);
        ctx.stroke();
    }

    // 标志性排钟 (Under the Clocks)
    for (let i = 0; i < 6; i++) {
        const cx = domeCx - 66 + i * 26.4;
        ctx.fillStyle = '#fff5d6';
        ctx.beginPath();
        ctx.arc(cx, domeBaseY + 74, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4a2916';
        ctx.lineWidth = 1.8;
        ctx.stroke();
    }

    // 左右两翼温暖发光拱窗
    [w * 0.22, w * 0.29, w * 0.36, w * 0.68, w * 0.75, w * 0.82].forEach((wx) => {
        ctx.fillStyle = '#ffdf8c';
        ctx.beginPath();
        ctx.arc(wx, domeBaseY + 26, 9, Math.PI, 0);
        ctx.rect(wx - 9, domeBaseY + 26, 18, 20);
        ctx.fill();

        ctx.fillStyle = '#5c2c24';
        ctx.beginPath();
        ctx.arc(wx, groundY - 46, 11, Math.PI, 0);
        ctx.rect(wx - 11, groundY - 46, 22, 46);
        ctx.fill();
    });

    // 街道反光路面 + 铁轨透视
    const roadGrad = ctx.createLinearGradient(0, groundY, 0, h);
    roadGrad.addColorStop(0, '#1e192d');
    roadGrad.addColorStop(1, '#0d1020');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY, w, h - groundY);

    ctx.strokeStyle = 'rgba(255, 208, 112, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 42);
    ctx.lineTo(w, groundY + 62);
    ctx.moveTo(0, groundY + 56);
    ctx.lineTo(w, groundY + 80);
    ctx.stroke();

    // 前景经典复古 W-Class 墨绿金线电车（斜角驶过）
    ctx.save();
    ctx.translate(w * 0.24, groundY + 46);
    // 车底柔和倒影
    ctx.fillStyle = 'rgba(255, 198, 92, 0.22)';
    ctx.fillRect(0, 6, 250, 26);
    // 墨绿下车身
    ctx.fillStyle = '#155436';
    ctx.fillRect(0, -44, 248, 44);
    // 奶油上窗身
    ctx.fillStyle = '#f2e4c4';
    ctx.fillRect(4, -84, 240, 40);
    // 标志性金腰线
    ctx.fillStyle = '#f2be42';
    ctx.fillRect(-2, -46, 252, 7);
    // 车顶天窗 + 受电弓
    ctx.fillStyle = '#1f2b26';
    ctx.fillRect(2, -94, 244, 12);
    ctx.fillStyle = '#155436';
    ctx.fillRect(26, -104, 196, 10);
    ctx.strokeStyle = '#ffd275';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(110, -104);
    ctx.lineTo(124, -124);
    ctx.lineTo(138, -104);
    ctx.moveTo(106, -124);
    ctx.lineTo(142, -124);
    ctx.stroke();
    // 温暖车窗灯光
    for (let i = 0; i < 6; i++) {
        ctx.fillStyle = '#ffea9f';
        ctx.fillRect(16 + i * 37, -77, 26, 26);
    }
    // 车头大灯光束
    const beam = ctx.createRadialGradient(252, -26, 4, 290, -18, 90);
    beam.addColorStop(0, 'rgba(255, 246, 196, 0.92)');
    beam.addColorStop(1, 'rgba(255, 210, 110, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.arc(270, -22, 85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    applyLithoPosterFinish(ctx, w, h, 101);
}

/** 2. Brighton Bathing Boxes — 中世纪复古海滩丝网海报：透视彩条小屋 + 桉树花环 + 菲利普湾帆影 */
function drawBrightonPoster(ctx, w, h) {
    // 盛夏晴空分层海报色带
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
    sky.addColorStop(0, '#16588c');
    sky.addColorStop(0.55, '#3d99bf');
    sky.addColorStop(1, '#a9e2df');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.56);

    drawArtDecoSunburst(ctx, w * 0.78, h * 0.20, h * 0.65, 18, 'rgba(255,242,190,0.16)', 'rgba(255,242,190,0)');

    // 暖金盛夏太阳
    ctx.fillStyle = '#ffe580';
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.20, 44, 0, Math.PI * 2);
    ctx.fill();

    // 丝网印刷风格云朵
    const drawCloud = (cx, cy, s) => {
        ctx.fillStyle = 'rgba(255, 250, 236, 0.88)';
        ctx.beginPath();
        ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2);
        ctx.arc(cx + 26 * s, cy - 8 * s, 30 * s, 0, Math.PI * 2);
        ctx.arc(cx + 58 * s, cy, 22 * s, 0, Math.PI * 2);
        ctx.fillRect(cx, cy, 58 * s, 22 * s);
        ctx.fill();
    };
    drawCloud(58, 112, 1.05);
    drawCloud(285, 152, 0.75);

    // 菲利普湾层叠海面 + 远景白帆
    const seaY = h * 0.50;
    const seaGrad = ctx.createLinearGradient(0, seaY, 0, h * 0.68);
    seaGrad.addColorStop(0, '#0f6a82');
    seaGrad.addColorStop(0.6, '#1a96a6');
    seaGrad.addColorStop(1, '#79d2cf');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, seaY, w, h * 0.20);

    // 白色浪花细线
    ctx.strokeStyle = 'rgba(255, 252, 242, 0.72)';
    ctx.lineWidth = 3;
    for (let row = 0; row < 4; row++) {
        ctx.beginPath();
        const wy = seaY + 20 + row * 22;
        ctx.moveTo(0, wy);
        ctx.bezierCurveTo(w * 0.3, wy - 7, w * 0.7, wy + 7, w, wy - 3);
        ctx.stroke();
    }

    // 两艘小帆船剪影
    [[w * 0.76, seaY + 18, 0.9], [w * 0.88, seaY + 12, 0.65]].forEach(([sx, sy, sc]) => {
        ctx.fillStyle = '#fff9eb';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy - 38 * sc);
        ctx.lineTo(sx + 22 * sc, sy - 4 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1a3654';
        ctx.fillRect(sx - 12 * sc, sy, 32 * sc, 6 * sc);
    });

    // 金色斜坡沙滩与沙影
    const sandGrad = ctx.createLinearGradient(0, h * 0.65, 0, h);
    sandGrad.addColorStop(0, '#f2d9a2');
    sandGrad.addColorStop(0.55, '#e3be7a');
    sandGrad.addColorStop(1, '#c89854');
    ctx.fillStyle = sandGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.66);
    ctx.quadraticCurveTo(w * 0.55, h * 0.62, w, h * 0.68);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // 5 座透视排列的经典布莱顿彩色海滩小屋（近大远小、斜向投影、木板质感、圣诞花环！）
    const huts = [
        { x: 404, y: 392, sc: 0.58, main: '#f4a261', alt: '#fff8e7', roof: '#e76f51', pattern: 'stripe' },
        { x: 326, y: 404, sc: 0.70, main: '#2a9d8f', alt: '#fdf6e3', roof: '#1d6f63', pattern: 'diamond' },
        { x: 234, y: 418, sc: 0.84, main: '#1d4e89', alt: '#ffd166', roof: '#143661', pattern: 'chevron' },
        { x: 122, y: 436, sc: 1.00, main: '#d62828', alt: '#fff9eb', roof: '#9e1b1b', pattern: 'stripe', wreath: true },
        { x: -10, y: 458, sc: 1.16, main: '#ffb703', alt: '#1d4e89', roof: '#fb8500', pattern: 'stripe' },
    ];

    huts.forEach((hut) => {
        const bw = 112 * hut.sc;
        const bh = 132 * hut.sc;
        const hx = hut.x;
        const hy = hut.y - bh;

        // 沙滩长投影
        ctx.fillStyle = 'rgba(72, 46, 28, 0.24)';
        ctx.beginPath();
        ctx.moveTo(hx, hut.y);
        ctx.lineTo(hx + bw, hut.y);
        ctx.lineTo(hx + bw + 44 * hut.sc, hut.y + 38 * hut.sc);
        ctx.lineTo(hx + 34 * hut.sc, hut.y + 38 * hut.sc);
        ctx.closePath();
        ctx.fill();

        // 侧面受光暗壁（立体透视）
        ctx.fillStyle = hut.roof;
        ctx.beginPath();
        ctx.moveTo(hx + bw, hy + 34 * hut.sc);
        ctx.lineTo(hx + bw + 26 * hut.sc, hy + 22 * hut.sc);
        ctx.lineTo(hx + bw + 26 * hut.sc, hut.y - 10 * hut.sc);
        ctx.lineTo(hx + bw, hut.y);
        ctx.closePath();
        ctx.fill();

        // 正面墙体彩绘图案
        ctx.save();
        ctx.beginPath();
        ctx.rect(hx, hy + 34 * hut.sc, bw, bh - 34 * hut.sc);
        ctx.clip();
        ctx.fillStyle = hut.alt;
        ctx.fillRect(hx, hy + 34 * hut.sc, bw, bh - 34 * hut.sc);

        if (hut.pattern === 'stripe') {
            for (let s = 0; s < 5; s += 2) {
                ctx.fillStyle = hut.main;
                ctx.fillRect(hx + s * (bw / 5), hy + 34 * hut.sc, bw / 5 + 1, bh);
            }
        } else if (hut.pattern === 'chevron') {
            ctx.fillStyle = hut.main;
            ctx.fillRect(hx, hy + 34 * hut.sc, bw, bh);
            ctx.strokeStyle = hut.alt;
            ctx.lineWidth = 10 * hut.sc;
            for (let k = 0; k < 4; k++) {
                const cy = hy + (54 + k * 24) * hut.sc;
                ctx.beginPath();
                ctx.moveTo(hx, cy);
                ctx.lineTo(hx + bw / 2, cy - 16 * hut.sc);
                ctx.lineTo(hx + bw, cy);
                ctx.stroke();
            }
        } else {
            ctx.fillStyle = hut.main;
            ctx.fillRect(hx, hy + 34 * hut.sc, bw, bh);
            ctx.fillStyle = hut.alt;
            ctx.beginPath();
            ctx.moveTo(hx + bw / 2, hy + 44 * hut.sc);
            ctx.lineTo(hx + bw - 12 * hut.sc, hy + 84 * hut.sc);
            ctx.lineTo(hx + bw / 2, hy + 124 * hut.sc);
            ctx.lineTo(hx + 12 * hut.sc, hy + 84 * hut.sc);
            ctx.closePath();
            ctx.fill();
        }
        // 木板细缝
        ctx.strokeStyle = 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 1;
        for (let l = 1; l < 7; l++) {
            ctx.beginPath();
            ctx.moveTo(hx + l * (bw / 7), hy + 34 * hut.sc);
            ctx.lineTo(hx + l * (bw / 7), hut.y);
            ctx.stroke();
        }
        ctx.restore();

        // 屋檐三角山墙与经典白饰边
        ctx.fillStyle = hut.roof;
        ctx.beginPath();
        ctx.moveTo(hx - 6 * hut.sc, hy + 36 * hut.sc);
        ctx.lineTo(hx + bw / 2, hy - 4 * hut.sc);
        ctx.lineTo(hx + bw + 6 * hut.sc, hy + 36 * hut.sc);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff9ee';
        ctx.lineWidth = 4 * hut.sc;
        ctx.beginPath();
        ctx.moveTo(hx - 6 * hut.sc, hy + 36 * hut.sc);
        ctx.lineTo(hx + bw / 2, hy - 4 * hut.sc);
        ctx.lineTo(hx + bw + 6 * hut.sc, hy + 36 * hut.sc);
        ctx.stroke();

        // 标志性澳洲桉树圣诞花环挂在主角小屋门上
        if (hut.wreath) {
            const wx = hx + bw / 2;
            const wy = hy + 76 * hut.sc;
            ctx.strokeStyle = '#1f6f54';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.arc(wx, wy, 17, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#6cc4a8';
            ctx.lineWidth = 3;
            ctx.setLineDash([4, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
            // 红色蝴蝶结与金合欢花点
            ctx.fillStyle = '#e63946';
            ctx.beginPath();
            ctx.arc(wx, wy + 17, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffd24c';
            for (let b = 0; b < 6; b++) {
                const ba = (b / 6) * Math.PI * 2;
                ctx.beginPath();
                ctx.arc(wx + Math.cos(ba) * 17, wy + Math.sin(ba) * 17, 2.8, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    });

    // 前景随风摇曳的几簇澳洲海岸沙草剪影
    ctx.strokeStyle = '#5e7845';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
        const gx = w - 120 + i * 11;
        ctx.beginPath();
        ctx.moveTo(gx, h);
        ctx.quadraticCurveTo(gx - 18, h - 42, gx - 32 + (i % 3) * 10, h - 68 - (i % 4) * 10);
        ctx.stroke();
    }

    applyLithoPosterFinish(ctx, w, h, 202);
}

/** 3. Yarra River Twilight — Art Deco 夜景海报：尤里卡金顶 + 艺术中心发光尖塔 + 王子桥石拱 + 雅拉烟花 */
function drawYarraPoster(ctx, w, h) {
    const horizon = h * 0.62;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#070c22');
    sky.addColorStop(0.55, '#19224a');
    sky.addColorStop(1, '#4c2c57');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);

    // 复古几何感烟花星芒
    const drawDecoBurst = (cx, cy, r, col1, col2) => {
        ctx.save();
        for (let i = 0; i < 20; i++) {
            const a = (i / 20) * Math.PI * 2;
            const len = i % 2 === 0 ? r : r * 0.62;
            ctx.strokeStyle = i % 2 === 0 ? col1 : col2;
            ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.5;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8);
            ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
            ctx.stroke();
            ctx.fillStyle = col1;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(a) * (len + 4), cy + Math.sin(a) * (len + 4), 2.4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    };
    drawDecoBurst(w * 0.24, h * 0.18, 56, '#ffd470', '#ff7b54');
    drawDecoBurst(w * 0.78, h * 0.22, 46, '#a78bfa', '#67e8f9');

    // 远景建筑群
    const blds = [
        [14, 108, 54], [74, 152, 44], [192, 134, 48], [248, 96, 46], [428, 148, 52], [486, 118, 66],
    ];
    blds.forEach(([bx, bh, bw]) => {
        ctx.fillStyle = '#0e1730';
        ctx.fillRect(bx, horizon - bh, bw, bh);
        ctx.fillStyle = 'rgba(255, 218, 128, 0.55)';
        for (let r = 12; r < bh - 12; r += 14) {
            for (let c = 8; c < bw - 10; c += 12) {
                if ((bx + r + c) % 3 !== 0) ctx.fillRect(bx + c, horizon - bh + r, 5, 6);
            }
        }
    });

    // 左侧主角：尤里卡大厦 Eureka Tower (金色顶冠 + 标志性红线)
    const ex = w * 0.23, ew = 64, eh = 248;
    const eGrad = ctx.createLinearGradient(ex, horizon - eh, ex + ew, horizon);
    eGrad.addColorStop(0, '#1d3257');
    eGrad.addColorStop(1, '#0b152b');
    ctx.fillStyle = eGrad;
    ctx.fillRect(ex, horizon - eh, ew, eh);
    // 标志性 24K 金顶玻璃
    const goldTop = ctx.createLinearGradient(ex, horizon - eh, ex + ew, horizon - eh + 44);
    goldTop.addColorStop(0, '#ffe694');
    goldTop.addColorStop(0.5, '#f2b838');
    goldTop.addColorStop(1, '#b87616');
    ctx.fillStyle = goldTop;
    ctx.fillRect(ex, horizon - eh, ew, 44);
    // 标志性红色竖线 + 白金窗带
    ctx.fillStyle = '#e63946';
    ctx.fillRect(ex + ew - 10, horizon - eh + 10, 4, eh * 0.78);

    // 右侧主角：墨尔本艺术中心发光白色镂空尖塔 (Arts Centre Spire)
    const sx = w * 0.63;
    // 底座穹裙
    ctx.fillStyle = '#182442';
    ctx.beginPath();
    ctx.moveTo(sx - 56, horizon);
    ctx.lineTo(sx - 38, horizon - 52);
    ctx.lineTo(sx + 38, horizon - 52);
    ctx.lineTo(sx + 56, horizon);
    ctx.closePath();
    ctx.fill();
    // 发光柔和外晕
    const spireAura = ctx.createRadialGradient(sx, horizon - 150, 4, sx, horizon - 140, 120);
    spireAura.addColorStop(0, 'rgba(255, 240, 185, 0.34)');
    spireAura.addColorStop(1, 'rgba(255, 240, 185, 0)');
    ctx.fillStyle = spireAura;
    ctx.fillRect(sx - 120, horizon - 280, 240, 280);
    // 优雅网格尖塔
    ctx.strokeStyle = '#fff2c2';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(sx - 34, horizon - 52);
    ctx.lineTo(sx, horizon - 255);
    ctx.lineTo(sx + 34, horizon - 52);
    ctx.stroke();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = 'rgba(255, 232, 170, 0.72)';
    for (let k = 1; k <= 7; k++) {
        const f = k / 8;
        const yk = horizon - 52 - f * 203;
        const halfW = 34 * (1 - f);
        ctx.beginPath();
        ctx.moveTo(sx - halfW, yk);
        ctx.lineTo(sx + halfW, yk);
        ctx.stroke();
    }
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath();
    ctx.arc(sx, horizon - 258, 5, 0, Math.PI * 2);
    ctx.fill();

    // 中央河岸：王子桥 (Princes Bridge) 标志性暖光石拱
    ctx.fillStyle = '#12182b';
    ctx.fillRect(0, horizon - 24, w, 28);
    for (let a = 0; a < 3; a++) {
        const ax = w * (0.18 + a * 0.32);
        ctx.fillStyle = '#091124';
        ctx.beginPath();
        ctx.arc(ax, horizon + 8, 58, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#ffcf6e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ax, horizon + 6, 56, Math.PI * 1.06, Math.PI * 1.94);
        ctx.stroke();
    }

    // 雅拉河深邃水面与 Art Deco 金波倒影
    const riverGrad = ctx.createLinearGradient(0, horizon, 0, h);
    riverGrad.addColorStop(0, '#0d1936');
    riverGrad.addColorStop(0.5, '#091229');
    riverGrad.addColorStop(1, '#040814');
    ctx.fillStyle = riverGrad;
    ctx.fillRect(0, horizon, w, h - horizon);

    // 尤里卡与艺术中心金色碎波倒影
    for (let i = 0; i < 24; i++) {
        const ry = horizon + 10 + i * 8.5;
        const spread = 1 + i * 0.08;
        ctx.fillStyle = `rgba(255, 206, 94, ${0.42 - i * 0.014})`;
        ctx.fillRect(ex + 10 - i * 0.8 + Math.sin(i * 1.5) * 8, ry, 44 * spread * 0.65, 3);
        ctx.fillStyle = `rgba(255, 240, 185, ${0.45 - i * 0.015})`;
        ctx.fillRect(sx - 18 - i * 0.4 + Math.cos(i * 1.3) * 7, ry, 36 + Math.sin(i) * 14, 2.8);
    }

    applyLithoPosterFinish(ctx, w, h, 303);
}

/* =========================================================================
 * STYLE 2: 🌸 宫崎骏暖调水彩手绘风 (Warm Studio Watercolor & Gouache)
 * ========================================================================= */

function drawWatercolorWash(ctx, cx, cy, rx, ry, colorStops) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
    colorStops.forEach(([stop, col]) => g.addColorStop(stop, col));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function applyWatercolorPaperFinish(ctx, w, h, seed) {
    const rng = makeRng(seed);
    ctx.save();
    // 冷压水彩纸柔和凹凸纸纹与微润水痕
    for (let i = 0; i < 4200; i++) {
        const px = rng() * w;
        const py = rng() * h;
        const r = 0.8 + rng() * 2.2;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,250,238,0.055)' : 'rgba(92,74,56,0.045)';
        ctx.fillRect(px, py, r, r);
    }
    // 水彩画四周微湿晕染边缘
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.28)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.restore();
}

/** 4. Melbourne Laneway Flat White — 暖调手绘水彩：蓝石小巷串灯 + 木桌陶瓷杯 + 圣诞树拉花 + 桉树叶 */
function drawCoffeeWatercolor(ctx, w, h) {
    // 暖琥珀黄昏水彩小巷背景
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#2a223b');
    bg.addColorStop(0.36, '#6e4541');
    bg.addColorStop(0.65, '#c48352');
    bg.addColorStop(1, '#523424');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 湿画法暖光晕染团
    drawWatercolorWash(ctx, w * 0.5, h * 0.28, 220, 150, [
        [0, 'rgba(255, 222, 140, 0.42)'],
        [0.6, 'rgba(235, 148, 86, 0.16)'],
        [1, 'rgba(235, 148, 86, 0)'],
    ]);

    // 两侧水彩墨尔本红砖蓝石巷弄透视墙壁
    ctx.fillStyle = 'rgba(42, 26, 36, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.28, h * 0.14);
    ctx.lineTo(w * 0.26, h * 0.62);
    ctx.lineTo(0, h * 0.68);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w * 0.72, h * 0.14);
    ctx.lineTo(w * 0.74, h * 0.62);
    ctx.lineTo(w, h * 0.68);
    ctx.closePath();
    ctx.fill();

    // 巷弄上方交叉悬挂的暖金圣诞小串灯 (Festoon Fairy Lights)
    const strings = [
        [0, 75, w * 0.5, 138, w, 62],
        [w * 0.08, 130, w * 0.52, 185, w * 0.94, 122],
    ];
    strings.forEach(([x0, y0, cx, cy, x1, y1]) => {
        ctx.strokeStyle = 'rgba(35, 22, 24, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cx, cy, x1, y1);
        ctx.stroke();

        for (let i = 1; i <= 9; i++) {
            const t = i / 10;
            const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
            const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
            drawWatercolorWash(ctx, bx, by + 4, 22, 22, [
                [0, 'rgba(255, 248, 200, 0.95)'],
                [0.35, 'rgba(255, 204, 96, 0.45)'],
                [1, 'rgba(255, 180, 70, 0)'],
            ]);
            ctx.fillStyle = '#fffbe0';
            ctx.beginPath();
            ctx.arc(bx, by + 4, 4.2, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    // 前景温润手绘木质露天咖啡桌（透视俯视角）
    const tableY = h * 0.54;
    const tableGrad = ctx.createLinearGradient(0, tableY, 0, h);
    tableGrad.addColorStop(0, '#96613a');
    tableGrad.addColorStop(0.45, '#734427');
    tableGrad.addColorStop(1, '#422414');
    ctx.fillStyle = tableGrad;
    ctx.fillRect(0, tableY, w, h - tableY);

    // 木纹水彩笔触
    ctx.strokeStyle = 'rgba(42, 20, 10, 0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
        const ty = tableY + 22 + i * 32;
        ctx.beginPath();
        ctx.moveTo(0, ty);
        ctx.bezierCurveTo(w * 0.35, ty + 6, w * 0.65, ty - 6, w, ty + 4);
        ctx.stroke();
    }

    // 桌角点缀一枝银蓝桉树叶与金合欢小花
    ctx.save();
    ctx.translate(w * 0.14, h * 0.84);
    ctx.rotate(-0.45);
    ctx.strokeStyle = '#3b6658';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-25, 40);
    ctx.quadraticCurveTo(30, -10, 95, -55);
    ctx.stroke();
    [[-5, 15, -0.7], [22, 4, 0.6], [46, -18, -0.6], [70, -32, 0.5]].forEach(([lx, ly, lr]) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(lr);
        ctx.fillStyle = '#6db5a0';
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(30,68,56,0.45)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
    });
    [[34, -22], [50, -34], [62, -16]].forEach(([px, py]) => {
        ctx.fillStyle = '#ffd24c';
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();

    // 主角：手工陶瓷 Flat White 咖啡杯与杯碟（俯视 3/4 透视）
    const cx = w * 0.52;
    const cy = h * 0.72;

    // 柔和杯底水彩阴影
    drawWatercolorWash(ctx, cx + 18, cy + 32, 148, 86, [
        [0, 'rgba(28, 14, 8, 0.58)'],
        [0.7, 'rgba(28, 14, 8, 0.22)'],
        [1, 'rgba(28, 14, 8, 0)'],
    ]);

    // 陶瓷碟子
    const saucerGrad = ctx.createLinearGradient(cx - 140, cy - 60, cx + 140, cy + 80);
    saucerGrad.addColorStop(0, '#faf2e1');
    saucerGrad.addColorStop(0.6, '#e5d4b8');
    saucerGrad.addColorStop(1, '#baa383');
    ctx.fillStyle = saucerGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 20, 142, 76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 96, 62, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 陶瓷杯身与杯柄
    ctx.strokeStyle = '#efe3cc';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx + 96, cy - 10, 26, -Math.PI * 0.45, Math.PI * 0.48);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110, 82, 54, 0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const cupGrad = ctx.createLinearGradient(cx - 98, cy - 45, cx + 98, cy + 40);
    cupGrad.addColorStop(0, '#fcf6ea');
    cupGrad.addColorStop(0.55, '#eadbc2');
    cupGrad.addColorStop(1, '#bda484');
    ctx.fillStyle = cupGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 96, cy - 42);
    ctx.quadraticCurveTo(cx - 88, cy + 42, cx, cy + 46);
    ctx.quadraticCurveTo(cx + 88, cy + 42, cx + 96, cy - 42);
    ctx.closePath();
    ctx.fill();

    // 杯口陶瓷厚沿
    ctx.fillStyle = '#fff8ea';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 42, 96, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 102, 66, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 丝绒浓缩咖啡油脂 Crema
    const cremaGrad = ctx.createRadialGradient(cx - 16, cy - 48, 8, cx, cy - 42, 88);
    cremaGrad.addColorStop(0, '#c27b40');
    cremaGrad.addColorStop(0.65, '#965626');
    cremaGrad.addColorStop(1, '#6e3b17');
    ctx.fillStyle = cremaGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 42, 86, 46, 0, 0, Math.PI * 2);
    ctx.fill();

    // 精致丝绒圣诞树拉花 (Latte Art Christmas Tree)
    ctx.fillStyle = '#fff6e3';
    for (let tier = 0; tier < 4; tier++) {
        const ty = cy - 20 - tier * 15;
        const tw = 38 - tier * 7.5;
        ctx.beginPath();
        ctx.ellipse(cx, ty, tw, 7.5 - tier * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    // 拉花顶星小点与拉丝心尖
    ctx.beginPath();
    ctx.arc(cx, cy - 73, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#965626';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 68);
    ctx.lineTo(cx, cy - 12);
    ctx.stroke();

    // 袅袅上升的水彩暖白咖啡热气
    ctx.strokeStyle = 'rgba(255, 246, 224, 0.42)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    [-28, 4, 34].forEach((dx, idx) => {
        ctx.beginPath();
        ctx.moveTo(cx + dx, cy - 95);
        ctx.bezierCurveTo(
            cx + dx - 18, cy - 145 - idx * 10,
            cx + dx + 22, cy - 195,
            cx + dx - 6, cy - 255 + idx * 14
        );
        ctx.stroke();
    });

    applyWatercolorPaperFinish(ctx, w, h, 404);
}

/** 5. Golden Wattle & Koala — 暖调手绘植物水彩：银蓝桉树枝 + 蓬松金合欢 + 红千层 + 树梢瞌睡小考拉 */
function drawWattleKoalaWatercolor(ctx, w, h) {
    // 柔和奶油与淡绿水彩背景晕染
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#f4ebd7');
    bg.addColorStop(0.5, '#e7eadc');
    bg.addColorStop(1, '#d6e3dc');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 背景水彩阳光与淡翠晕染
    drawWatercolorWash(ctx, w * 0.72, h * 0.22, 220, 200, [
        [0, 'rgba(255, 224, 130, 0.55)'],
        [0.6, 'rgba(255, 210, 110, 0.16)'],
        [1, 'rgba(255, 210, 110, 0)'],
    ]);
    drawWatercolorWash(ctx, w * 0.28, h * 0.72, 240, 210, [
        [0, 'rgba(82, 166, 144, 0.34)'],
        [0.7, 'rgba(42, 112, 96, 0.12)'],
        [1, 'rgba(42, 112, 96, 0)'],
    ]);

    // 优雅斜跨画面的老桉树枝干
    ctx.save();
    ctx.strokeStyle = '#6c5848';
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, h * 0.76);
    ctx.quadraticCurveTo(w * 0.42, h * 0.62, w + 20, h * 0.44);
    ctx.stroke();
    ctx.strokeStyle = '#9c8b78';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-10, h * 0.74);
    ctx.quadraticCurveTo(w * 0.42, h * 0.60, w + 10, h * 0.42);
    ctx.stroke();
    // 向上分叉小枝
    ctx.strokeStyle = '#6e5c4c';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(w * 0.32, h * 0.65);
    ctx.quadraticCurveTo(w * 0.18, h * 0.38, w * 0.24, h * 0.14);
    ctx.moveTo(w * 0.68, h * 0.53);
    ctx.quadraticCurveTo(w * 0.80, h * 0.34, w * 0.86, h * 0.16);
    ctx.stroke();
    ctx.restore();

    // 丰富层叠的维州银蓝桉树叶 (Silver-Blue Gum Leaves with delicate veins)
    const drawEucaLeaf = (lx, ly, rot, len, wid, col) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-len * 0.5, 0);
        ctx.quadraticCurveTo(0, -wid, len * 0.5, 0);
        ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(26, 62, 54, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-len * 0.42, 0);
        ctx.lineTo(len * 0.42, 0);
        ctx.stroke();
        ctx.restore();
    };

    const leafSpecs = [
        [95, 220, -0.8, 92, 26, '#4c9482'], [148, 175, -0.3, 86, 24, '#6fb5a2'],
        [82, 310, -1.2, 88, 25, '#2f7363'], [178, 285, 0.4, 82, 22, '#7bc0ad'],
        [390, 170, -0.9, 90, 25, '#4b9180'], [465, 210, 0.5, 96, 26, '#2d7060'],
        [435, 305, -0.4, 88, 24, '#6ab09e'], [120, 445, 0.7, 94, 26, '#397d6d'],
        [350, 415, 0.85, 90, 25, '#599e8c'], [465, 395, 0.3, 86, 23, '#2b6b5c'],
    ];
    leafSpecs.forEach((s) => drawEucaLeaf(...s));

    // 两支热烈明艳的澳洲红千层圣诞花 (Crimson Bottlebrush)
    const drawBottlebrush = (bx, by, rot) => {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(rot);
        for (let i = -32; i <= 32; i += 3.2) {
            const rad = 20 * Math.cos((i / 36) * (Math.PI / 2));
            ctx.strokeStyle = '#d62839';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(i, -rad);
            ctx.lineTo(i, rad);
            ctx.stroke();
            ctx.fillStyle = '#ffd24c';
            ctx.beginPath();
            ctx.arc(i, -rad, 1.8, 0, Math.PI * 2);
            ctx.arc(i, rad, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    };
    drawBottlebrush(w * 0.16, h * 0.24, -0.95);
    drawBottlebrush(w * 0.84, h * 0.36, 0.82);

    // 主角：趴在树枝上打盹的萌系水彩小考拉 (Sleepy Watercolor Koala)
    const kx = w * 0.50;
    const ky = h * 0.50;
    ctx.save();
    // 考拉圆滚滚身体
    const bodyG = ctx.createRadialGradient(kx - 12, ky + 18, 12, kx, ky + 32, 76);
    bodyG.addColorStop(0, '#b5b8ba');
    bodyG.addColorStop(0.7, '#848a8f');
    bodyG.addColorStop(1, '#5c6368');
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.ellipse(kx + 4, ky + 34, 62, 54, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // 软白肚皮与搭在树枝上的小爪子
    ctx.fillStyle = '#edeae4';
    ctx.beginPath();
    ctx.ellipse(kx - 8, ky + 44, 34, 28, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#757c82';
    ctx.beginPath();
    ctx.ellipse(kx - 36, ky + 58, 22, 15, 0.35, 0, Math.PI * 2);
    ctx.ellipse(kx + 44, ky + 42, 24, 16, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // 毛茸茸大圆耳朵
    [[-52, -32, -0.35], [48, -36, 0.35]].forEach(([ex, ey, er]) => {
        ctx.save();
        ctx.translate(kx + ex, ky + ey);
        ctx.rotate(er);
        ctx.fillStyle = '#7e858a';
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#efe9df';
        ctx.beginPath();
        ctx.arc(ex < 0 ? 4 : -4, 4, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });

    // 考拉圆头
    const headG = ctx.createRadialGradient(kx - 10, ky - 34, 10, kx, ky - 24, 58);
    headG.addColorStop(0, '#c2c5c7');
    headG.addColorStop(0.75, '#8c9297');
    headG.addColorStop(1, '#666c71');
    ctx.fillStyle = headG;
    ctx.beginPath();
    ctx.ellipse(kx, ky - 24, 52, 46, 0, 0, Math.PI * 2);
    ctx.fill();

    // 标志性黑润大椭圆鼻头
    ctx.fillStyle = '#2d2b2e';
    ctx.beginPath();
    ctx.ellipse(kx, ky - 18, 13, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(kx - 4, ky - 24, 3.5, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // 温柔笑眯眯闭眼与暖粉腮红
    ctx.strokeStyle = '#2b282b';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(kx - 23, ky - 26, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(kx + 23, ky - 26, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    drawWatercolorWash(ctx, kx - 30, ky - 14, 13, 8, [
        [0, 'rgba(242, 132, 130, 0.55)'],
        [1, 'rgba(242, 132, 130, 0)'],
    ]);
    drawWatercolorWash(ctx, kx + 30, ky - 14, 13, 8, [
        [0, 'rgba(242, 132, 130, 0.55)'],
        [1, 'rgba(242, 132, 130, 0)'],
    ]);

    // 考拉头上小小红白圣诞帽（点睛萌系圣诞元素！）
    ctx.fillStyle = '#d6323e';
    ctx.beginPath();
    ctx.moveTo(kx - 26, ky - 62);
    ctx.quadraticCurveTo(kx + 6, ky - 116, kx + 42, ky - 86);
    ctx.quadraticCurveTo(kx + 18, ky - 72, kx + 26, ky - 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff9ee';
    ctx.beginPath();
    ctx.roundRect(kx - 29, ky - 68, 58, 14, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(kx + 44, ky - 84, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 簇簇蓬松璀璨的澳洲国花金合欢花球 (Fluffy Golden Wattle Puffs)
    const rng = makeRng(505);
    const wattleClusters = [
        [118, 128, 22], [154, 102, 18], [186, 132, 20], [148, 148, 16],
        [365, 118, 24], [405, 100, 19], [435, 136, 21], [392, 154, 17],
        [102, 412, 21], [140, 434, 18], [392, 452, 22], [432, 432, 18],
    ];
    wattleClusters.forEach(([wx, wy, wr]) => {
        const wg = ctx.createRadialGradient(wx - 4, wy - 4, 2, wx, wy, wr);
        wg.addColorStop(0, '#fff6a6');
        wg.addColorStop(0.65, '#ffca28');
        wg.addColorStop(1, '#d98f0c');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(wx, wy, wr, 0, Math.PI * 2);
        ctx.fill();
        // 毛茸茸花蕊点描
        ctx.fillStyle = '#fff9c4';
        for (let d = 0; d < 14; d++) {
            const a = rng() * Math.PI * 2;
            const r = rng() * wr * 0.95;
            ctx.beginPath();
            ctx.arc(wx + Math.cos(a) * r, wy + Math.sin(a) * r, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    // 缠绕树枝的温柔金色圣诞串灯光晕
    [[85, 365], [190, 325], [320, 295], [435, 255], [275, 170]].forEach(([fx, fy]) => {
        drawWatercolorWash(ctx, fx, fy, 24, 24, [
            [0, 'rgba(255, 248, 200, 0.95)'],
            [0.4, 'rgba(255, 204, 80, 0.42)'],
            [1, 'rgba(255, 204, 80, 0)'],
        ]);
        ctx.fillStyle = '#fffef0';
        ctx.beginPath();
        ctx.arc(fx, fy, 3.8, 0, Math.PI * 2);
        ctx.fill();
    });

    applyWatercolorPaperFinish(ctx, w, h, 506);
}

/** 6. St Kilda Pier Sunset — 宫崎骏暖调水彩：珊瑚紫霞 + 经典栈桥凉亭 + 棕榈树 + 归巢小蓝企鹅 */
function drawStKildaWatercolor(ctx, w, h) {
    const seaY = h * 0.62;
    // 层次丰富的珊瑚桃红 → 薰衣草紫 → 暖金落日水彩天幕
    const sky = ctx.createLinearGradient(0, 0, 0, seaY);
    sky.addColorStop(0, '#1f1c45');
    sky.addColorStop(0.28, '#5e3461');
    sky.addColorStop(0.62, '#c85a64');
    sky.addColorStop(0.86, '#f49b5d');
    sky.addColorStop(1, '#ffe08a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, seaY);

    // 柔美水彩晚霞云带
    drawWatercolorWash(ctx, w * 0.28, h * 0.24, 175, 42, [
        [0, 'rgba(255, 186, 148, 0.55)'],
        [1, 'rgba(255, 186, 148, 0)'],
    ]);
    drawWatercolorWash(ctx, w * 0.72, h * 0.34, 195, 46, [
        [0, 'rgba(255, 214, 146, 0.60)'],
        [1, 'rgba(255, 150, 120, 0)'],
    ]);

    // 沉入菲利普湾地平线的金色大夕阳
    const sunG = ctx.createRadialGradient(w * 0.46, seaY - 12, 6, w * 0.46, seaY - 12, 95);
    sunG.addColorStop(0, '#fffce0');
    sunG.addColorStop(0.42, 'rgba(255, 222, 128, 0.92)');
    sunG.addColorStop(1, 'rgba(244, 140, 82, 0)');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(w * 0.46, seaY - 12, 95, Math.PI, 0);
    ctx.fill();

    // 菲利普湾水彩晚霞倒影海面
    const seaGrad = ctx.createLinearGradient(0, seaY, 0, h);
    seaGrad.addColorStop(0, '#d97e5c');
    seaGrad.addColorStop(0.35, '#4c385e');
    seaGrad.addColorStop(1, '#141a33');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, seaY, w, h - seaY);

    // 夕阳在水面的暖金碎光
    for (let i = 0; i < 16; i++) {
        const wy = seaY + 6 + i * 9;
        const ww = 128 - i * 4.5 + Math.sin(i * 1.7) * 20;
        ctx.fillStyle = `rgba(255, 232, 156, ${0.58 - i * 0.03})`;
        ctx.fillRect(w * 0.46 - ww / 2, wy, ww, 3.2);
    }

    // 圣基尔达标志性木栈桥与百年复古凉亭 (St Kilda Pier Pavilion)
    const pierY = seaY + 14;
    ctx.fillStyle = '#1b172c';
    ctx.fillRect(0, pierY, w * 0.78, 12);
    // 栈桥木桩倒影
    for (let px = 24; px < w * 0.76; px += 34) {
        ctx.fillRect(px, pierY + 10, 5, 26);
        ctx.fillStyle = 'rgba(20, 16, 36, 0.35)';
        ctx.fillRect(px, pierY + 36, 5, 22);
        ctx.fillStyle = '#1b172c';
    }

    // 标志性红顶维多利亚式凉亭轮廓 + 暖黄灯窗
    const pavX = w * 0.56;
    ctx.fillStyle = '#1d172e';
    ctx.fillRect(pavX, pierY - 62, 108, 62);
    // 尖塔屋顶
    ctx.beginPath();
    ctx.moveTo(pavX - 10, pierY - 60);
    ctx.lineTo(pavX + 54, pierY - 108);
    ctx.lineTo(pavX + 118, pierY - 60);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(pavX + 52, pierY - 124, 4, 20);
    // 凉亭温暖灯光
    for (let k = 0; k < 4; k++) {
        ctx.fillStyle = '#ffdf88';
        ctx.fillRect(pavX + 14 + k * 23, pierY - 46, 13, 22);
    }

    // 左侧两棵随海风轻摇的圣基尔达海滨棕榈树
    const drawPalm = (bx, by, tx, ty, sc) => {
        ctx.save();
        ctx.strokeStyle = '#161326';
        ctx.lineWidth = 11 * sc;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo((bx + tx) * 0.5 + 14, (by + ty) * 0.5, tx, ty);
        ctx.stroke();

        for (let a = 0; a < 9; a++) {
            const ang = -Math.PI * 1.15 + (a / 8) * Math.PI * 1.85;
            ctx.lineWidth = 4.2 * sc;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.quadraticCurveTo(
                tx + Math.cos(ang) * 46 * sc,
                ty + Math.sin(ang) * 32 * sc - 14 * sc,
                tx + Math.cos(ang) * 84 * sc,
                ty + Math.sin(ang) * 58 * sc + 16 * sc
            );
            ctx.stroke();
        }
        ctx.restore();
    };
    drawPalm(42, h, 96, h * 0.34, 1.05);
    drawPalm(12, h * 0.92, 52, h * 0.48, 0.72);

    // 前景温暖防波堤礁石 + 两只圣基尔达标志性归巢小蓝企鹅 (Fairy Penguins!)
    ctx.fillStyle = '#1b1a2e';
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h);
    ctx.quadraticCurveTo(w * 0.58, h * 0.78, w, h * 0.80);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    // 礁石暖金受光边缘
    ctx.strokeStyle = 'rgba(255, 198, 128, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.36, h * 0.98);
    ctx.quadraticCurveTo(w * 0.60, h * 0.79, w, h * 0.80);
    ctx.stroke();

    const drawPenguin = (px, py, sc, facingLeft) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(facingLeft ? -sc : sc, sc);
        // 蓝灰背羽
        ctx.fillStyle = '#2c4a6b';
        ctx.beginPath();
        ctx.ellipse(0, -24, 15, 24, -0.08, 0, Math.PI * 2);
        ctx.fill();
        // 奶白肚皮
        ctx.fillStyle = '#f5f0e6';
        ctx.beginPath();
        ctx.ellipse(5, -20, 9.5, 19, 0, 0, Math.PI * 2);
        ctx.fill();
        // 小圆头与小尖嘴
        ctx.fillStyle = '#233d59';
        ctx.beginPath();
        ctx.arc(2, -48, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2a65a';
        ctx.beginPath();
        ctx.moveTo(11, -49);
        ctx.lineTo(22, -46);
        ctx.lineTo(11, -43);
        ctx.closePath();
        ctx.fill();
        // 亮眼睛
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(6, -50, 2.2, 0, Math.PI * 2);
        ctx.fill();
        // 舒展小翅膀
        ctx.fillStyle = '#1e354d';
        ctx.beginPath();
        ctx.ellipse(-5, -24, 5, 15, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    };
    drawPenguin(w * 0.68, h * 0.88, 1.05, true);
    drawPenguin(w * 0.81, h * 0.86, 0.92, true);

    applyWatercolorPaperFinish(ctx, w, h, 606);
}

/* =========================================================================
 * STYLE 3: ✨ 孔版印刷与 35mm 胶片夜景风 (Risograph Halftone & Film Nocturne)
 * ========================================================================= */

function drawHalftonePattern(ctx, w, h, color, spacing, maxDot, yStart, yEnd) {
    ctx.save();
    ctx.fillStyle = color;
    for (let y = yStart; y < yEnd; y += spacing) {
        const frac = (y - yStart) / Math.max(1, yEnd - yStart);
        const r = maxDot * Math.sin(frac * Math.PI);
        if (r < 0.5) continue;
        const offset = (Math.floor(y / spacing) % 2) * (spacing * 0.5);
        for (let x = offset; x < w; x += spacing) {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();
}

function applyRisoFilmFinish(ctx, w, h, seed) {
    const rng = makeRng(seed);
    ctx.save();
    // 真实 35mm 胶片颗粒与孔版油墨飞点
    for (let i = 0; i < 5200; i++) {
        const px = rng() * w;
        const py = rng() * h;
        const pick = rng();
        if (pick < 0.33) ctx.fillStyle = 'rgba(255, 224, 145, 0.08)';
        else if (pick < 0.66) ctx.fillStyle = 'rgba(242, 108, 114, 0.065)';
        else ctx.fillStyle = 'rgba(10, 14, 30, 0.10)';
        ctx.fillRect(px, py, 1.6, 1.6);
    }
    // 胶片边角暖红微漏光 (Subtle 35mm film light leak)
    const leak = ctx.createRadialGradient(w * 0.08, h * 0.88, 10, w * 0.08, h * 0.88, 180);
    leak.addColorStop(0, 'rgba(242, 110, 92, 0.22)');
    leak.addColorStop(1, 'rgba(242, 110, 92, 0)');
    ctx.fillStyle = leak;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
}

/** 7. Southern Cross · Crux — 孔版印刷夜景：斜向半调银河 + 错位双色套印南十字星 + 桉树林剪影 */
function drawCruxRisograph(ctx, w, h) {
    // 孔版专色深靛蓝基底
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0b1026');
    bg.addColorStop(0.55, '#191b3d');
    bg.addColorStop(0.86, '#36234a');
    bg.addColorStop(1, '#122436');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 孔版印刷斜向半调网点银河带 (Tilted Riso Milky Way Band)
    ctx.save();
    ctx.translate(w * 0.5, h * 0.42);
    ctx.rotate(-0.42);
    drawHalftonePattern(ctx, w * 1.4, 240, 'rgba(106, 204, 184, 0.22)', 10, 3.2, 0, 240);
    ctx.translate(-w * 0.7, -120);
    drawHalftonePattern(ctx, w * 1.4, 240, 'rgba(245, 116, 118, 0.18)', 12, 2.8, 0, 240);
    ctx.restore();

    // 精致天文星盘金圈装饰线（孔版错位套印效果：红/金双色轻错 2px）
    const cx = w * 0.50;
    const cy = h * 0.40;
    [[-2, 1, 'rgba(242, 106, 102, 0.36)'], [0, 0, 'rgba(255, 212, 112, 0.58)']].forEach(([ox, oy, col]) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, 162, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, 184, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
    });

    // 精确排布的南十字座 5 主星 + 2 颗半人马座指极星
    const stars = [
        { x: cx + 4,   y: cy - 102, r: 15, col: '#ffbe8a' }, // Gacrux
        { x: cx - 4,   y: cy + 106, r: 21, col: '#fff9e6' }, // Acrux
        { x: cx - 78,  y: cy - 16,  r: 14, col: '#d6f5ff' }, // Imai
        { x: cx + 82,  y: cy - 4,   r: 18, col: '#e8f9ff' }, // Mimosa
        { x: cx + 32,  y: cy + 44,  r: 10, col: '#ffd97d' }, // Ginan
        { x: w * 0.84, y: h * 0.60, r: 12, col: '#dff5ff' }, // Hadar
        { x: w * 0.92, y: h * 0.65, r: 14, col: '#ffefb8' }, // Alpha Centauri
    ];

    // 星座连线（微微错位双印）
    ctx.strokeStyle = 'rgba(126, 224, 206, 0.42)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(stars[0].x, stars[0].y);
    ctx.lineTo(stars[1].x, stars[1].y);
    ctx.moveTo(stars[2].x, stars[2].y);
    ctx.lineTo(stars[3].x, stars[3].y);
    ctx.stroke();

    const drawRisoStar = (sx, sy, r, col) => {
        // 35mm 胶片星光红晕 (Halation)
        const halo = ctx.createRadialGradient(sx, sy, 1, sx, sy, r * 2.8);
        halo.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
        halo.addColorStop(0.35, 'rgba(242, 118, 110, 0.35)');
        halo.addColorStop(1, 'rgba(242, 118, 110, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sx, sy, r * 2.8, 0, Math.PI * 2);
        ctx.fill();

        // 四角星芒（微错位套印）
        [[-2, 1.5, 'rgba(242, 106, 102, 0.65)'], [0, 0, col]].forEach(([ox, oy, c]) => {
            ctx.fillStyle = c;
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = (i * Math.PI) / 4;
                const rr = i % 2 === 0 ? r * 1.45 : r * 0.28;
                const px = sx + ox + Math.cos(a) * rr;
                const py = sy + oy + Math.sin(a) * rr;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
        });
    };
    stars.forEach((s) => drawRisoStar(s.x, s.y, s.r, s.col));

    // 满天小星点
    const rng = makeRng(707);
    for (let i = 0; i < 110; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#ffd470' : '#d6f0ff';
        ctx.beginPath();
        ctx.arc(rng() * w, rng() * (h * 0.78), 0.9 + rng() * 1.8, 0, Math.PI * 2);
        ctx.fill();
    }

    // 底部墨尔本海岸线灯火与澳洲桉树林剪影
    const shoreY = h * 0.84;
    ctx.fillStyle = '#070b18';
    ctx.fillRect(0, shoreY, w, h - shoreY);
    // 远岸点点暖金灯光
    for (let i = 0; i < 28; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ffd257' : '#f27a54';
        ctx.beginPath();
        ctx.arc(14 + i * 20, shoreY - 2 + Math.sin(i) * 2, 2.2, 0, Math.PI * 2);
        ctx.fill();
    }
    // 两侧摇曳的澳洲大桉树树冠剪影
    const drawGumSilhouette = (tx, ty, sc) => {
        ctx.fillStyle = '#060914';
        ctx.beginPath();
        ctx.moveTo(tx - 10 * sc, h);
        ctx.quadraticCurveTo(tx - 4 * sc, ty + 40 * sc, tx, ty);
        ctx.quadraticCurveTo(tx + 8 * sc, ty + 40 * sc, tx + 14 * sc, h);
        ctx.fill();
        [[-36, 10, 34], [0, -14, 42], [38, 12, 32], [-18, -32, 30], [22, -28, 28]].forEach(([dx, dy, r]) => {
            ctx.beginPath();
            ctx.arc(tx + dx * sc, ty + dy * sc, r * sc, 0, Math.PI * 2);
            ctx.fill();
        });
    };
    drawGumSilhouette(w * 0.14, shoreY - 46, 1.15);
    drawGumSilhouette(w * 0.88, shoreY - 58, 1.25);

    applyRisoFilmFinish(ctx, w, h, 708);
}

/** 8. Merry Summer Xmas — 孔版印刷与烫金徽章风：七角联邦星 + 澳洲圣诞植物花环（蓝花楹/金合欢/银桉/红千层） */
function drawGreetingRisograph(ctx, w, h) {
    const cx = w * 0.5;
    const cy = h * 0.48;

    // 深邃孔版墨蓝绿基底
    const bg = ctx.createRadialGradient(cx, cy, 30, cx, cy, h * 0.72);
    bg.addColorStop(0, '#183642');
    bg.addColorStop(0.55, '#12203b');
    bg.addColorStop(1, '#090f24');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 孔版半调点阵光晕环
    drawHalftonePattern(ctx, w, h, 'rgba(255, 206, 98, 0.12)', 11, 2.4, h * 0.1, h * 0.9);

    // 放射金光细线
    ctx.save();
    for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const inner = 78;
        const outer = i % 2 === 0 ? 220 : 178;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 214, 112, 0.36)' : 'rgba(242, 114, 108, 0.24)';
        ctx.lineWidth = i % 2 === 0 ? 2 : 1.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        ctx.stroke();
    }
    ctx.restore();

    // 繁茂精致的南半球圣诞植物圆形花环 (Wreath of Eucalyptus, Jacaranda, Golden Wattle & Christmas Bush)
    const wreathR = 166;
    // 花环基础金环（双色孔版微错位）
    [[-2, 1.5, 'rgba(242, 106, 102, 0.48)'], [0, 0, 'rgba(255, 212, 112, 0.75)']].forEach(([ox, oy, col]) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, wreathR, 0, Math.PI * 2);
        ctx.stroke();
    });

    // 绕环生长的 28 片银蓝桉树叶
    for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const lx = cx + Math.cos(a) * wreathR;
        const ly = cy + Math.sin(a) * wreathR;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(a + (i % 2 === 0 ? 0.55 : -0.55));
        ctx.fillStyle = i % 2 === 0 ? '#4ca894' : '#2a7d6c';
        ctx.beginPath();
        ctx.ellipse(0, 0, 28, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        // 孔版错位红边点缀
        ctx.strokeStyle = 'rgba(255, 224, 140, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
    }

    // 绕环交替盛放的：蓝花楹紫花簇、澳洲金合欢花球、澳洲圣诞红花
    for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.15;
        const fx = cx + Math.cos(a) * (wreathR + (i % 2 === 0 ? 10 : -8));
        const fy = cy + Math.sin(a) * (wreathR + (i % 2 === 0 ? 10 : -8));
        const mod = i % 3;

        if (mod === 0) {
            // 金合欢暖金绒球
            [[0, 0, 14], [12, 7, 10], [-10, 9, 10]].forEach(([dx, dy, r]) => {
                ctx.fillStyle = '#ffd24c';
                ctx.beginPath();
                ctx.arc(fx + dx, fy + dy, r, 0, Math.PI * 2);
                ctx.fill();
            });
        } else if (mod === 1) {
            // 蓝花楹梦幻紫花瓣
            for (let p = 0; p < 5; p++) {
                const pa = (p / 5) * Math.PI * 2;
                ctx.fillStyle = '#a78bfa';
                ctx.beginPath();
                ctx.ellipse(fx + Math.cos(pa) * 11, fy + Math.sin(pa) * 11, 9, 5.5, pa, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = '#fff3cf';
            ctx.beginPath();
            ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // 澳洲圣诞红星花 (Christmas Bush)
            for (let p = 0; p < 5; p++) {
                const pa = (p / 5) * Math.PI * 2;
                ctx.fillStyle = '#e84855';
                ctx.beginPath();
                ctx.ellipse(fx + Math.cos(pa) * 12, fy + Math.sin(pa) * 12, 10, 5, pa, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = '#ffd24c';
            ctx.beginPath();
            ctx.arc(fx, fy, 5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // 中央主角：多切面鎏金七角澳洲联邦星 (Faceted 7-Pointed Commonwealth Star)
    const starGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 118);
    starGlow.addColorStop(0, 'rgba(255, 240, 175, 0.72)');
    starGlow.addColorStop(0.55, 'rgba(255, 190, 82, 0.22)');
    starGlow.addColorStop(1, 'rgba(255, 190, 82, 0)');
    ctx.fillStyle = starGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.fill();

    // 孔版错位珊瑚粉底影
    const draw7Star = (sx, sy, outerR, innerR, fill) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        for (let i = 0; i < 14; i++) {
            const a = (i * Math.PI) / 7 - Math.PI / 2;
            const r = i % 2 === 0 ? outerR : innerR;
            const px = sx + Math.cos(a) * r;
            const py = sy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
    };
    draw7Star(cx - 3.5, cy + 3, 86, 36, 'rgba(232, 82, 92, 0.62)');
    draw7Star(cx, cy, 86, 36, '#ffd466');

    // 立体双色切面刻画（令七角星闪耀金属浮雕感）
    for (let i = 0; i < 7; i++) {
        const aTip = (i * 2 * Math.PI) / 7 - Math.PI / 2;
        const aRight = ((i * 2 + 1) * Math.PI) / 7 - Math.PI / 2;
        ctx.fillStyle = '#e09e24';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(aTip) * 86, cy + Math.sin(aTip) * 86);
        ctx.lineTo(cx + Math.cos(aRight) * 36, cy + Math.sin(aRight) * 36);
        ctx.closePath();
        ctx.fill();
    }
    draw7Star(cx, cy, 30, 14, '#fff4cc');

    // 四个角落点缀细碎星辰
    [[64, 68], [w - 64, 68], [64, h - 68], [w - 64, h - 68]].forEach(([sx, sy]) => {
        ctx.fillStyle = '#ffd470';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            const r = i % 2 === 0 ? 16 : 4;
            if (i === 0) ctx.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
            else ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
    });

    applyRisoFilmFinish(ctx, w, h, 808);
}
