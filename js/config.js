/**
 * 墨尔本南半球盛夏圣诞树 — 全局配置与「一日四季」主题定义
 */

export const MELBOURNE_THEMES = {
    sunset: {
        id: 'sunset',
        label: '圣基尔达落日 · St Kilda Summer Sunset (29°C)',
        skyTop: '#060f24',
        skyMid: '#24153d',
        skyHorizon: '#b84c35',
        skyGlow: '#f59c4c',
        fogColor: '#161229',
        fogDensity: 0.0075,
        starOpacity: 0.78,
        waterTint: '#0e172c',
        keyLight: '#ffbe78',
        keyIntensity: 2.1,
        rimLight: '#5ec9b3',
        rimIntensity: 1.4,
        bloomStrength: 0.42,
        ambientType: 'wattle',
    },
    southernCross: {
        id: 'southernCross',
        label: '联邦广场南十字星夜 · Southern Cross Night (21°C)',
        skyTop: '#020612',
        skyMid: '#07152b',
        skyHorizon: '#123045',
        skyGlow: '#296b78',
        fogColor: '#050d1c',
        fogDensity: 0.008,
        starOpacity: 1.0,
        waterTint: '#051221',
        keyLight: '#ffd98e',
        keyIntensity: 1.9,
        rimLight: '#52b2e8',
        rimIntensity: 1.7,
        bloomStrength: 0.46,
        ambientType: 'stardust',
    },
    sunshower: {
        id: 'sunshower',
        label: '墨尔本“一日四季”太阳雨 · Four Seasons Sunshower (17°C → 26°C)',
        skyTop: '#091826',
        skyMid: '#1a3145',
        skyHorizon: '#6e5850',
        skyGlow: '#e8b56b',
        fogColor: '#10202e',
        fogDensity: 0.0095,
        starOpacity: 0.35,
        waterTint: '#0c2030',
        keyLight: '#ffe0a8',
        keyIntensity: 1.9,
        rimLight: '#85d6ff',
        rimIntensity: 1.9,
        bloomStrength: 0.38,
        ambientType: 'rain',
    },
    fireworks: {
        id: 'fireworks',
        label: '雅拉河圣诞烟花夜 · Yarra River Fireworks (23°C)',
        skyTop: '#030612',
        skyMid: '#0c0f2b',
        skyHorizon: '#231642',
        skyGlow: '#d94e7a',
        fogColor: '#070a1c',
        fogDensity: 0.0075,
        starOpacity: 0.94,
        waterTint: '#090e24',
        keyLight: '#ffd67a',
        keyIntensity: 1.95,
        rimLight: '#b983ff',
        rimIntensity: 1.65,
        bloomStrength: 0.50,
        ambientType: 'fireworks',
    },
};

export const THEME_ORDER = ['sunset', 'southernCross', 'sunshower', 'fireworks'];

export const TREE_STYLES = {
    city: {
        id: 'city',
        shortLabel: '墨尔本地标树',
        label: '🏙️ 墨尔本城市地标树 · St Paul’s & Swanston St Edition',
        subtitle: '红丝绒蝴蝶结 · 澳网网球 · 橄榄球 · 蓝白路牌 · 迷你地标挂件',
    },
    langham: {
        id: 'langham',
        shortLabel: '朗廷粉金玫瑰',
        label: '🌸 朗廷粉金玫瑰树 · The Langham Blush & Gold Edition',
        subtitle: '腮红粉牡丹玫瑰 · 香槟金圣诞星花 · 珠光银球 · 粉大理石圆毯',
    },
    botanical: {
        id: 'botanical',
        shortLabel: '桉树金合欢',
        label: '🌿 南半球盛夏桉树 · Eucalyptus & Golden Wattle Edition',
        subtitle: '银蓝桉树叶 · 澳洲金合欢 · 蓝花楹紫晶 · 七角联邦星',
    },
};

export const TREE_STYLE_ORDER = ['city', 'langham', 'botanical'];

export const CONFIG = {
    palette: {
        eucalyptusDark: 0x0c3d32,
        eucalyptusSilver: 0x4ea38e,
        goldenWattle: 0xffd24c,
        champagneGold: 0xffe08a,
        bottlebrushRed: 0xe63946,
        jacarandaPurple: 0x9b7bf2,
        tramGreen: 0x145334,
        tramCream: 0xf0e4c8,
        tramGold: 0xf2c249,
    },

    quality: {
        high:   { foliagePoints: 13500, ornamentCount: 1150, ambientCount: 750,  pixelRatio: 2 },
        medium: { foliagePoints: 9000,  ornamentCount: 800,  ambientCount: 520,  pixelRatio: 1.5 },
        low:    { foliagePoints: 5500,  ornamentCount: 500,  ambientCount: 340,  pixelRatio: 1 },
    },

    tree: {
        height: 19.6,
        baseRadius: 7.3,
        centerY: -0.6,
        tramTrackRadius: 11.2,
        tramTrackY: -10.5,
        waterY: -11.0,
    },

    camera: {
        fov: 40,
        initPos: [0, 2.8, 49],
        target: [0, -0.5, 0],
        minDistance: 16,
        maxDistance: 88,
    },

    gestures: {
        fistExtensionRatio: 1.48,
        openExtensionRatio: 1.76,
        pinchRatio: 0.36,
        minHandSize: 0.025,
    },
};

export const STATE = {
    mode: 'TREE',              // 'TREE' | 'SCATTER' | 'FOCUS'
    focusKind: 'postcard',     // 'postcard' | 'photo' — 明信片与我的照片完全独立浏览
    treeStyle: 'city',         // 'city' | 'langham' | 'botanical'
    weather: 'sunset',         // keyof MELBOURNE_THEMES
    focusTarget: null,         // THREE.Object3D (Postcard or Polaroid photo mesh)
    cardFlipped: false,        // 特写模式下是否已翻面（明信片背面祝福 / 照片背面手记）
    pointerTilt: { x: 0, y: 0 }, // 鼠标在特写态下的 3D 烫金视差倾角
    personalization: { to: '', msg: '' }, // URL 参数或用户定制的收件人名字与祝福语
    albumId: '',               // URL ?album= 或预览切换的预设照片库 ID
    albums: [],                // 从 assets/photos/albums.json 加载的预设相册清单
    userControllingCamera: false,
    autoRotateSpeed: 0.16,
    hand: {
        enabled: false,
        detected: false,
        x: 0,
        y: 0,
    },
    rotation: {
        x: 0,
        y: 0,
    },
    tramBoost: 0,
    uiHidden: false,
    musicPlaying: false,
    musicTrack: 'silentNight', // 当前选中的音乐盒曲目 ID 或 'custom'
    musicVolume: 0.78,
};

export function detectQuality() {
    const forced = new URLSearchParams(location.search).get('quality');
    if (forced && Object.prototype.hasOwnProperty.call(CONFIG.quality, forced)) {
        return CONFIG.quality[forced];
    }
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    const cores = navigator.hardwareConcurrency || 4;
    if (isTouch && cores <= 4) return CONFIG.quality.low;
    if (isTouch || cores <= 4) return CONFIG.quality.medium;
    return CONFIG.quality.high;
}
