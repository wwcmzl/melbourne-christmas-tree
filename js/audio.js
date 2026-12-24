/**
 * 纯 Web Audio API + 本地音频支持的墨尔本盛夏音效与可选曲目音乐盒引擎：
 * 1. 复古 W-Class 叮叮电车经典铜铃 "Ding-Ding!"
 * 2. 5 首可选圣诞八音盒精选曲目（不同节拍、音色质感与低音伴奏）：
 *    - silentNight    : 平安夜 · Silent Night（温柔南十字星八音盒）
 *    - jingleBells    : 铃儿响叮当 · Jingle Bells（盛夏欢快庆典）
 *    - weWish         : 祝你圣诞快乐 · We Wish You a Merry Christmas（温暖圣诞颂）
 *    - oChristmasTree : 圣诞树之歌 · O Tannenbaum（复古欧洲钟琴）
 *    - carolOfBells   : 钟声颂歌 · Carol of the Bells（晶莹烟花夜铃音）
 * 3. 支持用户自由导入本地音频文件 (MP3 / WAV / M4A / OGG) 循环播放与音量调节
 * 4. 星云切换微风铃、明信片纸质翻面声、雅拉河烟花微爆裂声
 */

let ctx = null;
let musicGainNode = null;
let musicTimer = null;
let noteIndex = 0;
let activeTrackId = 'silentNight';
let musicVolume = 0.78;
let isMusicRunning = false;

let customAudioEl = null;
let customAudioUrl = null;
let customAudioName = '';

// 标准音名频率表 (Hz)
const N = {
    _: 0,
    G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Gs4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.00,
};

export const MUSIC_TRACKS = [
    {
        id: 'silentNight',
        icon: '✨',
        title: '平安夜 · Silent Night',
        mood: '温柔南十字星夜 · 八音盒',
        timbre: 'musicbox',
        notes: [
            [N.G4, N.C4, 620], [N.A4, 0, 240], [N.G4, 0, 420], [N.E4, N.C4, 920],
            [N.G4, N.C4, 620], [N.A4, 0, 240], [N.G4, 0, 420], [N.E4, N.C4, 920],
            [N.D5, N.G4, 720], [N.D5, 0, 360], [N.B4, N.G4, 920],
            [N.C5, N.E4, 720], [N.C5, 0, 360], [N.G4, N.C4, 920],
            [N.A4, N.F4, 720], [N.A4, 0, 360], [N.C5, N.F4, 560], [N.B4, 0, 260], [N.A4, 0, 420],
            [N.G4, N.C4, 560], [N.A4, 0, 260], [N.G4, 0, 420], [N.E4, N.C4, 980],
            [N.D5, N.G4, 720], [N.D5, 0, 360], [N.F5, N.G4, 560], [N.D5, 0, 260], [N.B4, 0, 420],
            [N.C5, N.C4, 920], [N.E5, N.E4, 920],
            [N.C5, N.C4, 540], [N.G4, 0, 300], [N.E4, 0, 420],
            [N.G4, N.G3, 540], [N.F4, 0, 300], [N.D4, 0, 420], [N.C4, N.C4, 1100],
        ],
    },
    {
        id: 'jingleBells',
        icon: '🔔',
        title: '铃儿响叮当 · Jingle Bells',
        mood: '盛夏欢快庆典 · 钢片琴',
        timbre: 'celesta',
        notes: [
            [N.E4, N.C4, 290], [N.E4, 0, 290], [N.E4, N.G3, 580],
            [N.E4, N.C4, 290], [N.E4, 0, 290], [N.E4, N.G3, 580],
            [N.E4, N.C4, 290], [N.G4, 0, 290], [N.C4, N.G3, 410], [N.D4, 0, 170], [N.E4, N.C4, 960],
            [N.F4, N.F4, 290], [N.F4, 0, 290], [N.F4, N.C4, 410], [N.F4, 0, 170],
            [N.F4, N.C4, 290], [N.E4, 0, 290], [N.E4, N.G3, 290], [N.E4, 0, 290],
            [N.E4, N.G3, 290], [N.D4, 0, 290], [N.D4, N.G3, 290], [N.E4, 0, 290], [N.D4, N.G3, 560], [N.G4, N.G3, 560],
            [N.E4, N.C4, 290], [N.E4, 0, 290], [N.E4, N.G3, 580],
            [N.E4, N.C4, 290], [N.E4, 0, 290], [N.E4, N.G3, 580],
            [N.E4, N.C4, 290], [N.G4, 0, 290], [N.C4, N.G3, 410], [N.D4, 0, 170], [N.E4, N.C4, 960],
            [N.F4, N.F4, 290], [N.F4, 0, 290], [N.F4, N.C4, 410], [N.F4, 0, 170],
            [N.F4, N.C4, 290], [N.E4, 0, 290], [N.E4, N.G3, 290], [N.E4, 0, 290],
            [N.G4, N.G3, 290], [N.G4, 0, 290], [N.F4, N.G3, 290], [N.D4, 0, 290], [N.C4, N.C4, 1020],
        ],
    },
    {
        id: 'weWish',
        icon: '🎄',
        title: '祝你圣诞快乐 · We Wish You',
        mood: '温暖圆舞曲 · 音乐盒',
        timbre: 'musicbox',
        notes: [
            [N.G4, N.C4, 340],
            [N.C5, N.C4, 340], [N.C5, 0, 210], [N.D5, 0, 210], [N.C5, 0, 210], [N.B4, 0, 210],
            [N.A4, N.F4, 340], [N.A4, 0, 340], [N.A4, N.F4, 340],
            [N.D5, N.G4, 340], [N.D5, 0, 210], [N.E5, 0, 210], [N.D5, 0, 210], [N.C5, 0, 210],
            [N.B4, N.G4, 340], [N.G4, 0, 340], [N.G4, N.G4, 340],
            [N.E5, N.E4, 340], [N.E5, 0, 210], [N.F5, 0, 210], [N.E5, 0, 210], [N.D5, 0, 210],
            [N.C5, N.A4, 340], [N.A4, 0, 340], [N.G4, 0, 190], [N.G4, 0, 190],
            [N.A4, N.F4, 360], [N.D5, N.G4, 360], [N.B4, N.G4, 360], [N.C5, N.C4, 860],
            [N.G4, N.C4, 340], [N.C5, N.C4, 340], [N.C5, 0, 340], [N.C5, 0, 340], [N.B4, N.G4, 680],
            [N.B4, N.G4, 340], [N.C5, N.A4, 340], [N.B4, 0, 340], [N.A4, 0, 340], [N.G4, N.G4, 680],
            [N.D5, N.G4, 340], [N.E5, N.C4, 340], [N.D5, 0, 340], [N.C5, 0, 340],
            [N.G5, N.G4, 360], [N.G4, 0, 340], [N.G4, 0, 190], [N.G4, 0, 190],
            [N.A4, N.F4, 360], [N.D5, N.G4, 360], [N.B4, N.G4, 360], [N.C5, N.C4, 960],
        ],
    },
    {
        id: 'oChristmasTree',
        icon: '🌟',
        title: '圣诞树之歌 · O Tannenbaum',
        mood: '典雅复古钟琴 · 3/4 拍',
        timbre: 'chime',
        notes: [
            [N.C4, N.C4, 360],
            [N.F4, N.F4, 520], [N.F4, 0, 210], [N.F4, N.C4, 390], [N.G4, 0, 360],
            [N.A4, N.F4, 520], [N.A4, 0, 210], [N.A4, N.C4, 640], [N.A4, 0, 320],
            [N.G4, N.G3, 280], [N.A4, 0, 280], [N.Bb4, N.C4, 420], [N.E4, N.C4, 420], [N.G4, 0, 420], [N.F4, N.F4, 860],
            [N.C5, N.F4, 280], [N.C5, 0, 280], [N.A4, N.F4, 380], [N.D5, N.Bb4, 680],
            [N.C5, N.C4, 280], [N.C5, 0, 280], [N.Bb4, N.C4, 380], [N.Bb4, N.G3, 680],
            [N.Bb4, N.C4, 280], [N.Bb4, 0, 280], [N.G4, N.C4, 380], [N.C5, N.C4, 680],
            [N.Bb4, N.C4, 280], [N.Bb4, 0, 280], [N.A4, N.F4, 380], [N.A4, N.F4, 720],
            [N.C4, N.C4, 340],
            [N.F4, N.F4, 520], [N.F4, 0, 210], [N.F4, N.C4, 390], [N.G4, 0, 360],
            [N.A4, N.F4, 520], [N.A4, 0, 210], [N.A4, N.C4, 640], [N.A4, 0, 320],
            [N.G4, N.G3, 280], [N.A4, 0, 280], [N.Bb4, N.C4, 420], [N.E4, N.C4, 420], [N.G4, 0, 420], [N.F4, N.F4, 1020],
        ],
    },
    {
        id: 'carolOfBells',
        icon: '❄️',
        title: '钟声颂歌 · Carol of the Bells',
        mood: '晶莹雅拉星火 · 铃音八音盒',
        timbre: 'celesta',
        notes: [
            // 经典四音符铃音动机（E 小调明快空灵变奏）
            [N.G4, N.E4, 240], [N.Fs4, 0, 140], [N.G4, 0, 140], [N.E4, 0, 240],
            [N.G4, N.E4, 240], [N.Fs4, 0, 140], [N.G4, 0, 140], [N.E4, 0, 240],
            [N.G4, N.D4, 240], [N.Fs4, 0, 140], [N.G4, 0, 140], [N.E4, 0, 240],
            [N.G4, N.C4, 240], [N.Fs4, 0, 140], [N.G4, 0, 140], [N.E4, 0, 240],
            [N.B4, N.E4, 240], [N.A4, 0, 140], [N.B4, 0, 140], [N.G4, 0, 240],
            [N.B4, N.D4, 240], [N.A4, 0, 140], [N.B4, 0, 140], [N.G4, 0, 240],
            [N.E5, N.C4, 240], [N.E5, 0, 140], [N.E5, 0, 140], [N.D5, 0, 140], [N.C5, 0, 140],
            [N.B4, N.B3, 240], [N.B4, 0, 140], [N.B4, 0, 140], [N.A4, 0, 140], [N.G4, 0, 140],
            [N.A4, N.A3, 240], [N.A4, 0, 140], [N.A4, 0, 140], [N.B4, 0, 140], [N.A4, 0, 140],
            [N.G4, N.E4, 240], [N.Fs4, 0, 140], [N.G4, 0, 140], [N.E4, 0, 320],
            [N.B3, N.B3, 180], [N.Cs5 / 2, 0, 180], [N.Eb4, 0, 180], [N.E4, 0, 180], [N.Fs4, 0, 180], [N.G4, 0, 180], [N.A4, 0, 180], [N.B4, 0, 240],
            [N.A4, N.B3, 280], [N.G4, 0, 280], [N.Fs4, N.B3, 360], [N.E4, N.E4, 680],
        ],
    },
];

export const MUSIC_TRACK_IDS = MUSIC_TRACKS.map((t) => t.id);

export function getTrackInfo(trackId = activeTrackId) {
    if (trackId === 'custom') {
        return {
            id: 'custom',
            icon: '🎧',
            title: customAudioName || '本地音频文件',
            mood: '自定义本地音乐 · 循环播放',
        };
    }
    return MUSIC_TRACKS.find((t) => t.id === trackId) || MUSIC_TRACKS[0];
}

export function getMusicTrack() {
    return activeTrackId;
}

export function getCustomAudioName() {
    return customAudioName;
}

function ensureContext() {
    if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
    }
    if (!musicGainNode && ctx) {
        musicGainNode = ctx.createGain();
        musicGainNode.gain.value = musicVolume;
        musicGainNode.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
    }
    return ctx;
}

export function setMusicVolume(vol) {
    musicVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (musicGainNode && ctx) {
        musicGainNode.gain.setTargetAtTime(musicVolume, ctx.currentTime, 0.04);
    }
    if (customAudioEl) {
        customAudioEl.volume = musicVolume;
    }
}

export function setMusicTrack(trackId, autoPlay = false) {
    const valid = trackId === 'custom'
        ? Boolean(customAudioEl)
        : MUSIC_TRACK_IDS.includes(trackId);
    if (!valid) return false;

    const wasRunning = isMusicRunning;
    activeTrackId = trackId;
    noteIndex = 0;

    if (autoPlay || wasRunning) {
        startMusicBox();
    }
    return true;
}

export function loadCustomAudioFile(file) {
    if (!file) return null;
    if (customAudioEl) {
        customAudioEl.pause();
        customAudioEl.src = '';
    }
    if (customAudioUrl) {
        URL.revokeObjectURL(customAudioUrl);
    }

    customAudioUrl = URL.createObjectURL(file);
    customAudioName = file.name.replace(/\.[^.]+$/, '').slice(0, 26) || '我的本地音乐';
    customAudioEl = new Audio(customAudioUrl);
    customAudioEl.loop = true;
    customAudioEl.volume = musicVolume;
    activeTrackId = 'custom';
    startMusicBox();
    return customAudioName;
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

/** 明信片/照片 3D 翻面时的柔和纸张摩擦声 */
export function playCardFlip() {
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime;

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

function playMusicBoxNote(freq, gainPeak = 0.058, timbre = 'musicbox') {
    const ac = ensureContext();
    if (!ac || !musicGainNode || !freq) return;
    const t0 = ac.currentTime;

    const osc = ac.createOscillator();
    const overtone = ac.createOscillator();
    const g = ac.createGain();
    const g2 = ac.createGain();

    const octMult = timbre === 'chime' ? 1.0 : 2.0;
    const decay = timbre === 'celesta' ? 0.95 : timbre === 'chime' ? 1.65 : 1.35;
    const overMult = timbre === 'chime' ? 2.756 : 2.0;

    osc.type = timbre === 'celesta' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq * octMult, t0);

    overtone.type = timbre === 'chime' ? 'sine' : 'triangle';
    overtone.frequency.setValueAtTime(freq * octMult * overMult, t0);

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);

    g2.gain.setValueAtTime(0.0001, t0);
    g2.gain.exponentialRampToValueAtTime(gainPeak * (timbre === 'chime' ? 0.28 : 0.22), t0 + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * 0.38);

    osc.connect(g);
    overtone.connect(g2);
    g.connect(musicGainNode);
    g2.connect(musicGainNode);

    osc.start(t0);
    overtone.start(t0);
    osc.stop(t0 + decay + 0.06);
    overtone.stop(t0 + decay * 0.42 + 0.05);
}

export function startMusicBox() {
    stopMusicBox();
    isMusicRunning = true;

    if (activeTrackId === 'custom' && customAudioEl) {
        customAudioEl.volume = musicVolume;
        customAudioEl.play().catch(() => {});
        return;
    }

    ensureContext();
    const track = getTrackInfo(activeTrackId);
    const notes = track.notes || MUSIC_TRACKS[0].notes;
    const timbre = track.timbre || 'musicbox';

    const step = () => {
        if (!isMusicRunning) return;
        const [mainFreq, bassFreq, dur] = notes[noteIndex % notes.length];
        playMusicBoxNote(mainFreq, 0.062, timbre);
        if (bassFreq) playMusicBoxNote(bassFreq, 0.034, timbre);
        noteIndex++;
        musicTimer = setTimeout(step, dur);
    };
    step();
}

export function stopMusicBox() {
    isMusicRunning = false;
    if (musicTimer) {
        clearTimeout(musicTimer);
        musicTimer = null;
    }
    if (customAudioEl) {
        customAudioEl.pause();
    }
}
