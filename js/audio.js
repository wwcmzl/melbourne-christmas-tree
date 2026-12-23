/**
 * 纯 Web Audio API 墨尔本盛夏音效引擎：
 * 1. 复古 W-Class 叮叮电车经典铜铃 "Ding-Ding!"
 * 2. 温柔盛夏音乐盒 (Silent Night 梦幻圣诞八音盒)
 * 3. 星云切换微风铃、明信片纸质翻面声、雅拉河烟花微爆裂声
 */

let ctx = null;
let musicTimer = null;
let noteIndex = 0;

function ensureContext() {
    if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
    }
    return ctx;
}

/** 敲响墨尔本复古电车铜铃：清脆的双击金属泛音 "Ding-Ding!" */
export function playTramBell() {
    const ac = ensureContext();
    if (!ac) return;

    const ringOnce = (offsetSec) => {
        const t0 = ac.currentTime + offsetSec;
        const partials = [
            { freq: 1180, gain: 0.16, decay: 0.95 },
            { freq: 2390, gain: 0.09, decay: 0.65 },
            { freq: 3560, gain: 0.05, decay: 0.42 },
            { freq: 5210, gain: 0.025, decay: 0.25 },
        ];
        partials.forEach(({ freq, gain, decay }) => {
            const osc = ac.createOscillator();
            const g = ac.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t0);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
            osc.connect(g);
            g.connect(ac.destination);
            osc.start(t0);
            osc.stop(t0 + decay + 0.05);
        });
    };

    ringOnce(0);
    ringOnce(0.24);
}

/** 明信片 3D 翻面时的柔和纸张摩擦与风铃微音 */
export function playCardFlip() {
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime;

    // 轻柔滤波白噪模拟厚棉纸翻页
    const dur = 0.18;
    const bufferSize = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        const env = Math.sin((i / bufferSize) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.25;
    }

    const noise = ac.createBufferSource();
    noise.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, t0);
    filter.frequency.exponentialRampToValueAtTime(2800, t0 + dur);
    filter.Q.value = 1.6;

    const g = ac.createGain();
    g.gain.setValueAtTime(0.14, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

    noise.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    noise.start(t0);
}

/** 星云切换时的空灵风铃闪烁音 */
export function playShimmer(ascending = true) {
    const ac = ensureContext();
    if (!ac) return;
    const notes = ascending ? [523.25, 659.25, 783.99, 1046.5] : [1046.5, 783.99, 659.25, 523.25];
    notes.forEach((freq, i) => {
        const t = ac.currentTime + i * 0.055;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.045, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.58);
    });
}

/** 雅拉河烟花微爆裂与星辉音 */
export function playFireworkPop() {
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime;

    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, t0);
    osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.24);
    g.gain.setValueAtTime(0.11, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.28);

    [1318.5, 1567.98, 2093.0].forEach((f, idx) => {
        const ts = t0 + 0.05 + idx * 0.04;
        const o = ac.createOscillator();
        const gg = ac.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, ts);
        gg.gain.setValueAtTime(0.0001, ts);
        gg.gain.exponentialRampToValueAtTime(0.025, ts + 0.01);
        gg.gain.exponentialRampToValueAtTime(0.0001, ts + 0.35);
        o.connect(gg);
        gg.connect(ac.destination);
        o.start(ts);
        o.stop(ts + 0.38);
    });
}

const MUSIC_BOX_MELODY = [
    [392.00, 261.63, 620],
    [440.00, 0,      240],
    [392.00, 0,      420],
    [329.63, 261.63, 920],
    [392.00, 261.63, 620],
    [440.00, 0,      240],
    [392.00, 0,      420],
    [329.63, 261.63, 920],
    [587.33, 392.00, 720],
    [587.33, 0,      360],
    [493.88, 392.00, 920],
    [523.25, 329.63, 720],
    [523.25, 0,      360],
    [392.00, 261.63, 920],
    [440.00, 349.23, 720],
    [440.00, 0,      360],
    [523.25, 349.23, 560],
    [493.88, 0,      260],
    [440.00, 0,      420],
    [392.00, 261.63, 560],
    [440.00, 0,      260],
    [392.00, 0,      420],
    [329.63, 261.63, 1050],
];

function playMusicBoxNote(freq, gainPeak = 0.055) {
    const ac = ensureContext();
    if (!ac || !freq) return;
    const t0 = ac.currentTime;

    const osc = ac.createOscillator();
    const overtone = ac.createOscillator();
    const g = ac.createGain();
    const g2 = ac.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 2, t0);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 4, t0);

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.35);

    g2.gain.setValueAtTime(0.0001, t0);
    g2.gain.exponentialRampToValueAtTime(gainPeak * 0.22, t0 + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);

    osc.connect(g);
    overtone.connect(g2);
    g.connect(ac.destination);
    g2.connect(ac.destination);

    osc.start(t0);
    overtone.start(t0);
    osc.stop(t0 + 1.4);
    overtone.stop(t0 + 0.5);
}

export function startMusicBox() {
    ensureContext();
    stopMusicBox();

    const step = () => {
        const [mainFreq, bassFreq, dur] = MUSIC_BOX_MELODY[noteIndex % MUSIC_BOX_MELODY.length];
        playMusicBoxNote(mainFreq, 0.055);
        if (bassFreq) playMusicBoxNote(bassFreq, 0.032);
        noteIndex++;
        musicTimer = setTimeout(step, dur);
    };
    step();
}

export function stopMusicBox() {
    if (musicTimer) {
        clearTimeout(musicTimer);
        musicTimer = null;
    }
}
