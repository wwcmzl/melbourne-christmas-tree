/**
 * 墨尔本 3D 明信片画廊 & 独立拍立得照片相册引擎
 *
 * 【双轨彻底分离设计】
 * 1. kind = 'postcard' — 🖼️ 墨尔本三风格高定明信片（8 张常驻、绝不被上传照片覆盖）
 *    - 复古澳洲旅行海报 / 宫崎骏暖调水彩 / 孔版印刷 35mm 夜景
 *    - 依据每张插画实际画面精修中英双语诗意标题
 *    - 立体香槟烫金外框 + 金色小挂夹 + 澳洲航空邮票/墨尔本邮戳/七角星火漆印背面
 *    - 支持好友定制链接 (?to=&msg=) 独立印字
 *
 * 2. kind = 'photo' — 📸 我的拍立得照片挂件（完全独立浏览、独立管理）
 *    - 清爽珍珠白拍立得相纸 + 拉丝银色立体相框与银夹（与金色明信片一眼区分）
 *    - 智能过滤 IMG_/微信图片 等无意义相机文件名，自动赋予墨尔本盛夏留影名
 *    - 独立「照片背面手记」页面（无航空邮票），支持随时自定义修改照片名称与回忆备注、随时移出
 */
import * as THREE from 'three';
import { CONFIG, STATE } from './config.js';
import { mainGroup, camera, scene } from './scene.js';
import { renderArtworkById } from './artworks.js';
import {
    loadSavedLocalPhotos,
    saveLocalPhotoRecord,
    updateLocalPhotoRecord,
    deleteLocalPhotoRecord,
} from './storage.js';

export const photoCards = [];

const _invMatrix = new THREE.Matrix4();
const _camDir = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _worldFocusPos = new THREE.Vector3();
const _localTarget = new THREE.Vector3();
const _tmpScale = new THREE.Vector3();
const _axisCenter = new THREE.Vector3();
const _quatBase = new THREE.Quaternion();
const _quatFlip = new THREE.Quaternion();
const _quatTilt = new THREE.Quaternion();
const _eulerTilt = new THREE.Euler(0, 0, 0, 'YXZ');
const _upAxis = new THREE.Vector3(0, 1, 0);

let paperBumpTex = null;
let focusStudioLight = null;
let currentFlipAngle = 0;
let userPhotoSeq = 0;

export const ART_STYLES = {
    poster: {
        id: 'poster',
        badge: '🎨 复古旅行海报 · Art Deco Poster',
        paperTop: '#ebe0c9',
        paperBottom: '#ddd0b3',
        accent: '#c48b2c',
        textDark: '#231b12',
        textMuted: '#634f36',
    },
    watercolor: {
        id: 'watercolor',
        badge: '🌸 暖调水彩手绘 · Studio Watercolor',
        paperTop: '#f0eadc',
        paperBottom: '#e4dccb',
        accent: '#4a8c7a',
        textDark: '#26231d',
        textMuted: '#5e5b52',
    },
    riso: {
        id: 'riso',
        badge: '✨ 孔版印刷胶片 · Risograph 35mm',
        paperTop: '#e3dcd0',
        paperBottom: '#d2c9ba',
        accent: '#c85549',
        textDark: '#1b1d2b',
        textMuted: '#4e5063',
    },
};

/** 依据每张插画实际绘制内容精修的 8 张墨尔本收藏明信片 */
const MELBOURNE_POSTCARDS = [
    {
        id: 'flinders',
        style: 'poster',
        title: '钟楼暮色 · 叮叮电车',
        subtitle: 'Flinders St Station · 铜绿穹顶与 35 路复古电车',
        stampCode: 'VIC 3000',
        backLines: [
            'Meet me under the clocks at twilight!',
            '在墨尔本 28°C 的盛夏晚风里，',
            '听着 35 路复古电车的叮叮铃声，',
            '把一份南半球的金色圣诞寄给你。',
        ],
    },
    {
        id: 'brighton',
        style: 'poster',
        title: '彩虹小屋 · 盛夏海风',
        subtitle: 'Brighton Beach · 彩条木屋、桉树花环与白帆',
        stampCode: 'VIC 3186',
        backLines: [
            'No snowballs here—just sunny waves!',
            '十二月的圣诞节不一定只有漫天飞雪，',
            '也可以是菲利普湾的蓝天、沙滩，',
            '和彩条小屋门上挂着的桉树花环。',
        ],
    },
    {
        id: 'yarra',
        style: 'poster',
        title: '雅拉星河 · 河畔烟火',
        subtitle: 'Yarra River · 尤里卡金顶、艺术中心尖塔与王子桥',
        stampCode: 'VIC 3006',
        backLines: [
            'Gold reflections on the Yarra River.',
            '当尤里卡金顶和艺术中心尖塔同时亮起，',
            '河面碎成一整个夏夜的香槟星火，',
            '愿你新的一年如雅拉河畔般璀璨自由。',
        ],
    },
    {
        id: 'coffee',
        style: 'watercolor',
        title: '蓝石小巷 · 圣诞拉花',
        subtitle: 'Laneway Flat White · 暖灯木桌与圣诞树拉花咖啡',
        stampCode: 'VIC 3000',
        backLines: [
            'One Flat White, extra holiday warmth.',
            '墨尔本的灵魂藏在蓝石小巷的咖啡香里，',
            '愿这杯带着圣诞树拉花的 Flat White，',
            '替我陪你度过每一个松弛美好的清晨。',
        ],
    },
    {
        id: 'wattle',
        style: 'watercolor',
        title: '金合欢畔 · 瞌睡考拉',
        subtitle: 'Eucalyptus & Koala · 银桉枝头、金合欢与红千层',
        stampCode: 'VIC 3777',
        backLines: [
            'Warm hugs from eucalyptus treetops!',
            '把澳洲国花金合欢的明媚与银桉的清香，',
            '连同树梢打盹的小考拉一起打包寄出，',
            '愿你平安喜乐，日子松弛又闪光。',
        ],
    },
    {
        id: 'stkilda',
        style: 'watercolor',
        title: '栈桥珊瑚霞 · 归巢企鹅',
        subtitle: 'St Kilda Pier · 棕榈落日、海滨凉亭与小蓝企鹅',
        stampCode: 'VIC 3182',
        backLines: [
            'Coral skies & tiny penguins at dusk.',
            '夕阳沉入圣基尔达栈桥尽头的时候，',
            '归巢的小蓝企鹅正摇摇晃晃走过礁石，',
            '愿所有温柔与浪漫都如期向你奔赴。',
        ],
    },
    {
        id: 'crux',
        style: 'riso',
        title: '桉林仰望 · 南十字银河',
        subtitle: 'Southern Cross · 孔版银河与南半球守望星夜',
        stampCode: '37.81° S',
        backLines: [
            'Guided by the Southern Cross tonight.',
            '抬起头就能在墨尔本夜空看见南十字星，',
            '哪怕相隔万里，我们仍在同一片星海下，',
            '祝你圣诞快乐，所念皆有回响。',
        ],
    },
    {
        id: 'greeting',
        style: 'riso',
        title: '联邦七角星 · 仲夏花环',
        subtitle: 'Commonwealth Star · 蓝花楹、金合欢与圣诞徽章',
        stampCode: 'MEL 2026',
        backLines: [
            'Season’s greetings from Down Under!',
            '愿七角联邦星的微光与盛夏的蓝花楹，',
            '点亮你 2026 年的圣诞夜与全新旅程。',
            'Merry Christmas from Melbourne! ✨',
        ],
    },
];

const FRIENDLY_PHOTO_TITLES = [
    '墨尔本盛夏留影',
    '南半球圣诞瞬间',
    '雅拉河畔好时光',
    '圣诞树下的记忆',
    '盛夏晚风与你',
    '墨城光影日记',
    '南十字星夜纪念',
    '十二月的暖阳',
];

export function buildMelbournePostcards() {
    paperBumpTex = createCottonPaperBumpTexture();

    // 柔和侧向金属高光灯，专门用来勾勒明信片/相框的立体边框光泽，绝不照射纸面过曝
    focusStudioLight = new THREE.PointLight(0xffe7b8, 0.0, 18, 1.8);
    scene.add(focusStudioLight);

    const personal = STATE.personalization || {};

    MELBOURNE_POSTCARDS.forEach((item, index) => {
        const isHeroPersonalized = index === 0 && (personal.to || personal.msg);
        const customBackLines = isHeroPersonalized && personal.msg
            ? wrapMessageLines(personal.msg, 'A special holiday note from Melbourne:')
            : item.backLines;

        const frontTex = createPostcardFrontTexture(item);
        const backTex = createPostcardBackTexture(item, customBackLines, personal.to);

        addCardMeshes(frontTex, backTex, {
            id: item.id,
            kind: 'postcard',
            frameTheme: 'gold',
            title: item.title,
            subtitle: item.subtitle,
            style: item.style,
            styleBadge: ART_STYLES[item.style].badge,
            itemData: item,
        });
    });

    layoutPhotoCards();
}

/** 更新墨尔本明信片背面的专属好友名字与祝福语（绝不影响用户独立照片） */
export function refreshPersonalizationOnCards(toName, customMsg) {
    STATE.personalization = { to: toName || '', msg: customMsg || '' };
    const postcards = getPostcards();
    postcards.forEach((card, idx) => {
        if (!card.itemData) return;
        const lines = (idx === 0 && customMsg)
            ? wrapMessageLines(customMsg, 'A special holiday note from Melbourne:')
            : card.itemData.backLines;
        const newBack = createPostcardBackTexture(card.itemData, lines, toName);
        swapCardTexture(card.backMat, newBack);
    });
}

/** 识别常见手机/微信自动文件名，自动美化为温暖可读的相片名称 */
function inferFriendlyPhotoTitle(fileName, seq) {
    const raw = (fileName || '').replace(/\.[^.]+$/, '').trim();
    const looksAutoGenerated =
        !raw ||
        /^(img|dsc|dscn|pxl|mvimg|mmexport|wechat|wx_camera|screenshot|screen_shot|photo|pic|media|image|capture|snap|heic|tmp|file|微信图片|新建图片|未命名|屏幕截图)[_\-\s\da-f]*$/i.test(raw) ||
        /^[\d_\-\s]+$/.test(raw) ||
        /^[0-9a-f]{12,}$/i.test(raw) ||
        /^\d{4}[-_]\d{2}[-_]\d{2}/.test(raw);

    if (looksAutoGenerated) {
        const base = FRIENDLY_PHOTO_TITLES[(seq - 1) % FRIENDLY_PHOTO_TITLES.length];
        return seq <= FRIENDLY_PHOTO_TITLES.length ? base : `${base} #${seq}`;
    }

    return raw.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 22);
}

function formatPhotoDate(file) {
    const d = file?.lastModified ? new Date(file.lastModified) : new Date();
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

/** 从 assets/photos/albums.json 加载多照片库清单 */
export async function loadAlbumManifest() {
    try {
        const res = await fetch('./assets/photos/albums.json', { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        STATE.albums = Array.isArray(data.albums) ? data.albums : [];
        return data;
    } catch {
        STATE.albums = [];
        return { version: 1, defaultAlbum: 'public', albums: [] };
    }
}

/** 释放单张卡片 GPU 资源并从场景移除 */
function disposeCardObject(card) {
    mainGroup.remove(card.mesh);
    card.mesh.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
                if (m.map) m.map.dispose();
                if (m.emissiveMap && m.emissiveMap !== m.map) m.emissiveMap.dispose();
                m.dispose();
            });
        }
    });
}

function loadImageElement(src) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

/**
 * 方案 A 核心：按 ?album=<id> 加载对应的预设照片库（不同好友看到不同相册）
 * 会清除之前加载的预设相册卡片，但完好保留 8 张明信片与用户本地 IndexedDB 照片。
 */
export async function applyPresetAlbum(albumId) {
    // 1. 清除旧的预设相册照片
    for (let i = photoCards.length - 1; i >= 0; i--) {
        if (photoCards[i].kind === 'photo' && photoCards[i].source === 'album') {
            const [removed] = photoCards.splice(i, 1);
            disposeCardObject(removed);
        }
    }

    const cleanId = String(albumId || '').trim();
    STATE.albumId = cleanId;

    if (!cleanId || cleanId === 'none') {
        layoutPhotoCards();
        return { album: null, cards: [] };
    }

    const album = (STATE.albums || []).find((a) => a.id === cleanId);
    if (!album || !Array.isArray(album.photos) || album.photos.length === 0) {
        layoutPhotoCards();
        return { album: album || null, cards: [] };
    }

    const loadedCards = [];
    for (let i = 0; i < album.photos.length; i++) {
        const entry = album.photos[i];
        if (!entry?.src) continue;
        const img = await loadImageElement(entry.src);
        if (!img) continue;

        const title = String(entry.title || `墨尔本盛夏留影 #${i + 1}`).trim().slice(0, 24);
        const dateLabel = String(entry.date || 'DEC 2026').trim();
        const noteText = String(entry.note || '把这份珍贵的墨尔本盛夏回忆挂在圣诞树上，愿圣诞快乐！').trim();

        const itemData = {
            id: `album-${album.id}-${i}`,
            title,
            dateLabel,
            noteText,
            albumLabel: album.label || album.id,
            isAlbumPhoto: true,
            subtitle: `${dateLabel} · ${album.label || '专属圣诞相册'}`,
        };

        const frontTex = createPolaroidPhotoFrontTexture(itemData, img);
        const backTex = createPolaroidPhotoBackTexture(itemData);

        const card = addCardMeshes(frontTex, backTex, {
            id: itemData.id,
            kind: 'photo',
            source: 'album',
            albumId: album.id,
            albumLabel: itemData.albumLabel,
            frameTheme: 'silver',
            title: itemData.title,
            subtitle: itemData.subtitle,
            noteText: itemData.noteText,
            dateLabel: itemData.dateLabel,
            style: 'polaroid',
            styleBadge: `📸 ${itemData.albumLabel}`,
            itemData,
            sourceImg: img,
        });
        loadedCards.push(card);
    }

    layoutPhotoCards();
    return { album, cards: loadedCards };
}

/** 从浏览器 IndexedDB 自动恢复当前设备本地上传的拍立得照片（刷新不丢！） */
export async function restoreSavedLocalPhotos() {
    const records = await loadSavedLocalPhotos();
    if (!records.length) return [];

    const restored = [];
    for (let i = 0; i < records.length; i++) {
        const rec = records[i];
        if (!rec?.blob) continue;
        const url = URL.createObjectURL(rec.blob);
        const img = await loadImageElement(url);
        URL.revokeObjectURL(url);
        if (!img) continue;

        userPhotoSeq += 1;
        const itemData = {
            id: rec.id,
            title: rec.title || inferFriendlyPhotoTitle('', userPhotoSeq),
            dateLabel: rec.dateLabel || 'DEC 2026',
            noteText: rec.noteText || '把属于我们的珍贵瞬间装进拍立得，挂在这棵盛夏圣诞树上。',
            isAlbumPhoto: false,
            subtitle: `${rec.dateLabel || 'DEC 2026'} · 我的圣诞拍立得相片`,
        };

        const frontTex = createPolaroidPhotoFrontTexture(itemData, img);
        const backTex = createPolaroidPhotoBackTexture(itemData);

        const card = addCardMeshes(frontTex, backTex, {
            id: itemData.id,
            kind: 'photo',
            source: 'local',
            frameTheme: 'silver',
            title: itemData.title,
            subtitle: itemData.subtitle,
            noteText: itemData.noteText,
            dateLabel: itemData.dateLabel,
            style: 'polaroid',
            styleBadge: '📸 我的拍立得相片 · 已保存本机',
            itemData,
            sourceImg: img,
        });
        restored.push(card);
    }

    if (restored.length) {
        layoutPhotoCards();
    }
    return restored;
}

/** 上传用户私人照片：独立成组（kind = 'photo'），自动持久化至 IndexedDB，绝不覆盖明信片 */
export function addUserPhotoFiles(files, onComplete = null) {
    const valid = Array.from(files || []).filter((f) => f.type && f.type.startsWith('image/'));
    if (!valid.length) return 0;

    const batch = valid.slice(0, 24);
    let remaining = batch.length;
    const addedCards = [];

    batch.forEach((file) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            userPhotoSeq += 1;
            const id = `user-photo-${Date.now()}-${userPhotoSeq}`;
            const title = inferFriendlyPhotoTitle(file.name, userPhotoSeq);
            const dateLabel = formatPhotoDate(file);
            const defaultNote = '把属于我们的珍贵瞬间装进拍立得，挂在这棵盛夏圣诞树上。';

            const customItem = {
                id,
                title,
                dateLabel,
                noteText: defaultNote,
                isAlbumPhoto: false,
                subtitle: `${dateLabel} · 我的圣诞拍立得相片`,
            };

            const frontTex = createPolaroidPhotoFrontTexture(customItem, img);
            const backTex = createPolaroidPhotoBackTexture(customItem);
            URL.revokeObjectURL(url);

            const card = addCardMeshes(frontTex, backTex, {
                id: customItem.id,
                kind: 'photo',
                source: 'local',
                frameTheme: 'silver',
                title: customItem.title,
                subtitle: customItem.subtitle,
                noteText: customItem.noteText,
                dateLabel: customItem.dateLabel,
                style: 'polaroid',
                styleBadge: '📸 我的拍立得相片 · 已保存本机',
                itemData: customItem,
                sourceImg: img,
            });
            addedCards.push(card);
            layoutPhotoCards();

            // 持久化到本地 IndexedDB，刷新网页后自动恢复
            saveLocalPhotoRecord({
                id,
                blob: file,
                title,
                dateLabel,
                noteText: defaultNote,
                createdAt: Date.now() + userPhotoSeq,
            });

            remaining -= 1;
            if (remaining === 0 && typeof onComplete === 'function') {
                onComplete(addedCards);
            }
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            remaining -= 1;
            if (remaining === 0 && typeof onComplete === 'function') {
                onComplete(addedCards);
            }
        };
        img.src = url;
    });

    return batch.length;
}

/** 实时修改照片的名称与背面回忆备注，并重绘 3D 正反两面贴图（本地照片同步更新 IndexedDB） */
export function updateUserPhotoMeta(cardId, newTitle, newNote) {
    const card = photoCards.find((c) => c.id === cardId && c.kind === 'photo');
    if (!card) return null;

    const cleanTitle = String(newTitle || '').trim().slice(0, 24) || card.title;
    const cleanNote = String(newNote || '').trim().slice(0, 96);

    card.title = cleanTitle;
    card.noteText = cleanNote;
    card.subtitle = card.source === 'album'
        ? `${card.dateLabel || 'DEC 2026'} · ${card.albumLabel || '专属圣诞相册'}`
        : `${card.dateLabel || 'DEC 2026'} · 我的圣诞拍立得相片`;
    card.itemData.title = cleanTitle;
    card.itemData.noteText = cleanNote;
    card.itemData.subtitle = card.subtitle;

    if (card.sourceImg) {
        const nextFront = createPolaroidPhotoFrontTexture(card.itemData, card.sourceImg);
        swapCardTexture(card.frontMat, nextFront);
    }
    const nextBack = createPolaroidPhotoBackTexture(card.itemData);
    swapCardTexture(card.backMat, nextBack);

    if (card.source === 'local') {
        updateLocalPhotoRecord(card.id, { title: cleanTitle, noteText: cleanNote });
    }

    return card;
}

/** 从圣诞树中移出一张照片，释放贴图资源（本地照片同步从 IndexedDB 删除） */
export function removeUserPhoto(cardId) {
    const idx = photoCards.findIndex((c) => c.id === cardId && c.kind === 'photo');
    if (idx < 0) return false;

    const [removed] = photoCards.splice(idx, 1);
    disposeCardObject(removed);
    if (removed.source === 'local') {
        deleteLocalPhotoRecord(cardId);
    }
    layoutPhotoCards();
    return true;
}

function swapCardTexture(mat, nextTex) {
    const oldTex = mat.map;
    mat.map = nextTex;
    mat.emissiveMap = nextTex;
    mat.needsUpdate = true;
    if (oldTex && oldTex !== nextTex) oldTex.dispose();
}

function addCardMeshes(frontTex, backTex, meta) {
    const root = new THREE.Group();
    root.rotation.order = 'YXZ';

    const body = new THREE.Group();
    body.rotation.order = 'YXZ';
    root.add(body);

    const cardW = 2.08;
    const cardH = 2.60;
    const cardD = 0.055;

    // 明信片用香槟烫金框；用户照片用清透拉丝银白框，在树上一眼即可区分
    const isSilver = meta.frameTheme === 'silver';
    const frameMat = new THREE.MeshStandardMaterial({
        color: isSilver ? 0xaab7c6 : 0xd4a94e,
        metalness: isSilver ? 0.72 : 0.90,
        roughness: isSilver ? 0.34 : 0.22,
        envMapIntensity: isSilver ? 0.72 : 1.15,
        emissive: isSilver ? 0x101924 : 0x2b1b05,
        emissiveIntensity: isSilver ? 0.08 : 0.14,
    });
    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(cardW, cardH, cardD), frameMat);
    body.add(frameMesh);

    // 顶部精致 3D 小挂夹
    const clipGroup = new THREE.Group();
    clipGroup.position.set(0, cardH / 2 + 0.06, 0);
    const clipBar = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.12, 0.09), frameMat);
    const clipRing = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.020, 8, 24), frameMat);
    clipRing.position.y = 0.11;
    clipGroup.add(clipBar, clipRing);
    body.add(clipGroup);

    // 正面哑光棉纸/相纸材质（严格压在 Bloom 阈值之下，零过曝泛白）
    const faceGeo = new THREE.PlaneGeometry(cardW - 0.09, cardH - 0.09);
    const frontMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        color: 0x22201d,
        bumpMap: paperBumpTex,
        bumpScale: isSilver ? 0.004 : 0.008,
        roughness: isSilver ? 0.88 : 0.95,
        metalness: 0.0,
        envMapIntensity: 0.05,
        emissive: 0xffffff,
        emissiveMap: frontTex,
        emissiveIntensity: isSilver ? 0.60 : 0.68,
    });
    const frontMesh = new THREE.Mesh(faceGeo, frontMat);
    frontMesh.position.z = cardD / 2 + 0.004;
    body.add(frontMesh);

    // 背面独立材质
    const backMat = new THREE.MeshStandardMaterial({
        map: backTex,
        color: 0x22201d,
        bumpMap: paperBumpTex,
        bumpScale: 0.009,
        roughness: 0.96,
        metalness: 0.0,
        envMapIntensity: 0.05,
        emissive: 0xffffff,
        emissiveMap: backTex,
        emissiveIntensity: isSilver ? 0.60 : 0.66,
    });
    const backMesh = new THREE.Mesh(faceGeo, backMat);
    backMesh.position.z = -(cardD / 2 + 0.004);
    backMesh.rotation.y = Math.PI;
    body.add(backMesh);

    const card = {
        mesh: root,
        body,
        frontMat,
        backMat,
        posTree: new THREE.Vector3(),
        posScatter: new THREE.Vector3(),
        curPos: new THREE.Vector3(),
        baseScale: 0.86,
        phase: Math.random() * Math.PI * 2,
        ...meta,
    };

    root.traverse((child) => { child.userData.photoCard = card; });
    mainGroup.add(root);
    photoCards.push(card);
    return card;
}

export function layoutPhotoCards() {
    const h = CONFIG.tree.height;
    const baseR = CONFIG.tree.baseRadius;

    const layoutGroup = (cards, angleOffset, rExtra, scatterRadiusBase) => {
        const n = cards.length;
        if (!n) return;
        const loops = Math.max(2, Math.min(3.2, n / 4));
        cards.forEach((card, i) => {
            const frac = (i + 0.5) / n;
            const t = 0.16 + frac * 0.64;
            const y = t * (h - 1.0) - (h - 1.0) / 2 + 0.55;
            const r = baseR * 0.94 * Math.pow(1.0 - t, 0.90) + rExtra;
            const angle = frac * Math.PI * 2 * loops + angleOffset;

            card.posTree.set(Math.cos(angle) * r, y, Math.sin(angle) * r);

            const sr = scatterRadiusBase + (i % 3) * 3.6;
            const sa = (i / n) * Math.PI * 2 + angleOffset;
            const sy = ((i % 4) - 1.5) * 3.4;
            card.posScatter.set(Math.cos(sa) * sr, sy, Math.sin(sa) * sr);

            if (card.curPos.lengthSq() < 0.001) {
                card.curPos.copy(card.posTree);
                card.mesh.position.copy(card.curPos);
            }
        });
    };

    layoutGroup(getPostcards(), 0.45, 1.38, 14.5);
    layoutGroup(getUserPhotos(), 0.45 + Math.PI * 0.62, 1.54, 16.2);
}

export function getPostcards() {
    return photoCards.filter((c) => c.kind === 'postcard');
}

export function getUserPhotos() {
    return photoCards.filter((c) => c.kind === 'photo');
}

export function getCardsByKind(kind) {
    return kind === 'photo' ? getUserPhotos() : getPostcards();
}

export function getCardIndex(mesh, kind = null) {
    const pool = kind ? getCardsByKind(kind) : photoCards;
    return pool.findIndex((c) => c.mesh === mesh);
}

export function pickCardByOffset(currentMesh, delta = 1, kind = null) {
    const pool = kind ? getCardsByKind(kind) : photoCards;
    if (!pool.length) return null;
    const idx = pool.findIndex((c) => c.mesh === currentMesh);
    if (idx < 0) return pool[0];
    const nextIdx = (idx + delta + pool.length) % pool.length;
    return pool[nextIdx];
}

export function updateMelbournePostcards(dt, elapsed) {
    const mode = STATE.mode;
    const focusMesh = STATE.focusTarget;

    mainGroup.updateMatrixWorld();
    camera.getWorldDirection(_camDir);
    _camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    _worldFocusPos
        .copy(camera.position)
        .addScaledVector(_camDir, 11.6)
        .addScaledVector(_camUp, 0.56);
    _invMatrix.copy(mainGroup.matrixWorld).invert();
    _localTarget.copy(_worldFocusPos).applyMatrix4(_invMatrix);

    if (focusStudioLight) {
        focusStudioLight.position
            .copy(_worldFocusPos)
            .addScaledVector(_camDir, -3.2)
            .addScaledVector(_camUp, 3.2);
        focusStudioLight.intensity = THREE.MathUtils.lerp(
            focusStudioLight.intensity,
            mode === 'FOCUS' ? 0.30 : 0.0,
            1 - Math.exp(-6.0 * dt)
        );
    }

    const targetFlip = (mode === 'FOCUS' && STATE.cardFlipped) ? Math.PI : 0;
    currentFlipAngle = THREE.MathUtils.lerp(currentFlipAngle, targetFlip, 1 - Math.exp(-8.5 * dt));

    const kSlow = 1 - Math.exp(-3.4 * dt);
    const kFast = 1 - Math.exp(-9.2 * dt);

    for (let i = 0; i < photoCards.length; i++) {
        const c = photoCards[i];
        const isFocused = mode === 'FOCUS' && c.mesh === focusMesh;

        let targetPos;
        if (isFocused) {
            targetPos = _localTarget;
        } else if (mode === 'TREE') {
            targetPos = c.posTree;
        } else {
            targetPos = c.posScatter;
        }

        c.curPos.lerp(targetPos, isFocused ? kFast : kSlow);
        c.mesh.position.copy(c.curPos);

        if (!isFocused && mode !== 'TREE') {
            c.mesh.position.y += Math.sin(elapsed * 1.4 + c.phase) * 0.2;
        }

        c.mesh.up.set(0, 1, 0);
        if (isFocused) {
            c.mesh.lookAt(camera.position);

            const tiltX = -(STATE.pointerTilt?.y || 0) * 0.16;
            const tiltY = (STATE.pointerTilt?.x || 0) * 0.22;
            const idleFloat = Math.sin(elapsed * 1.6) * 0.025;

            _quatFlip.setFromAxisAngle(_upAxis, currentFlipAngle);
            _eulerTilt.set(tiltX + idleFloat, tiltY, 0, 'YXZ');
            _quatTilt.setFromEuler(_eulerTilt);
            _quatBase.copy(_quatTilt).multiply(_quatFlip);
            c.body.quaternion.slerp(_quatBase, 1 - Math.exp(-10 * dt));
        } else {
            c.body.quaternion.slerp(_quatBase.identity(), kSlow);

            if (mode === 'TREE') {
                _axisCenter.set(0, c.mesh.position.y, 0).applyMatrix4(mainGroup.matrixWorld);
                c.mesh.lookAt(_axisCenter);
                c.mesh.rotateY(Math.PI);
                c.mesh.rotateZ(Math.sin(elapsed * 1.1 + c.phase) * 0.06);
            } else {
                c.mesh.lookAt(camera.position);
                c.mesh.rotateZ(Math.sin(elapsed * 0.9 + c.phase) * 0.08);
            }
        }

        const dstScale = isFocused
            ? 1.66
            : mode === 'SCATTER'
                ? c.baseScale * 1.24
                : mode === 'FOCUS'
                    ? c.baseScale * 0.40
                    : c.baseScale;

        _tmpScale.setScalar(dstScale);
        c.mesh.scale.lerp(_tmpScale, isFocused ? kFast : kSlow);
    }
}

/* ==================== 墨尔本三风格明信片正反面 Canvas 合成 ==================== */

function createPostcardFrontTexture(item) {
    const W = 640;
    const H = 800;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const style = ART_STYLES[item.style] || ART_STYLES.watercolor;

    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, style.paperTop);
    bgGrad.addColorStop(1, style.paperBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    drawFinePaperGrain(ctx, W, H, item.style === 'riso' ? 0.055 : 0.032);

    const px = 38;
    const py = 40;
    const pw = W - 76;
    const ph = 576;

    ctx.save();
    ctx.shadowColor = 'rgba(20, 15, 10, 0.25)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#181e2c';
    ctx.fillRect(px, py, pw, ph);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();
    renderArtworkById(item.id, ctx, px, py, pw, ph);
    ctx.restore();

    if (item.style === 'poster') {
        ctx.strokeStyle = '#b88628';
        ctx.lineWidth = 3;
        ctx.strokeRect(px - 6, py - 6, pw + 12, ph + 12);
        ctx.strokeStyle = 'rgba(184, 134, 40, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(18, 18, W - 36, H - 36);
        drawArtDecoCorners(ctx, 18, 18, W - 36, H - 36, '#b88628');
    } else if (item.style === 'watercolor') {
        ctx.strokeStyle = 'rgba(74, 140, 122, 0.42)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px - 2, py - 2, pw + 4, ph + 4);
        ctx.strokeStyle = 'rgba(180, 154, 110, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(20, 20, W - 40, H - 40);
    } else {
        ctx.strokeStyle = 'rgba(200, 85, 73, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(px - 4, py - 4, pw + 8, ph + 8);
        drawRisoRegistrationMarks(ctx, W, H, '#9c4c45');
    }

    ctx.textAlign = 'center';

    ctx.fillStyle = style.accent;
    ctx.font = '600 15px "Inter", sans-serif';
    const styleLabel = item.style === 'poster'
        ? 'VINTAGE TRAVEL POSTER · MELBOURNE'
        : item.style === 'watercolor'
            ? 'HAND-PAINTED WATERCOLOR · MELBOURNE'
            : 'RISOGRAPH 35MM PRINT · MELBOURNE';
    ctx.fillText(styleLabel, W / 2, 654);

    // 精修中英对照主副标题，自动适配字宽确保不截断
    ctx.fillStyle = style.textDark;
    ctx.font = '700 34px "Noto Serif SC", Georgia, serif';
    ctx.fillText(item.title, W / 2, 703, W - 76);

    ctx.fillStyle = style.textMuted;
    ctx.font = '500 19px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(item.subtitle, W / 2, 742, W - 76);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(110, 88, 56, 0.65)';
    ctx.font = '500 13.5px "Inter", sans-serif';
    ctx.fillText('↻ CLICK TO FLIP', W - 36, 776);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

/** 独立背面：澳洲圣诞航空明信片（邮票 + 波浪邮戳 + 手写体祝福 + 专属收件人） */
function createPostcardBackTexture(item, messageLines, recipientName = '') {
    const W = 640;
    const H = 800;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#eee5d2');
    bg.addColorStop(1, '#dfd2b8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    drawFinePaperGrain(ctx, W, H, 0.04);

    ctx.strokeStyle = 'rgba(165, 128, 62, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#8b6a38';
    ctx.font = '700 18px Georgia, serif';
    ctx.fillText('AUSTRALIA AIR MAIL · POST CARD', 48, 66);

    ctx.fillStyle = '#3c6e5f';
    ctx.font = '600 15px "Inter", sans-serif';
    ctx.fillText(`MELBOURNE SUMMER CHRISTMAS · ${item.stampCode || 'VIC 3000'}`, 48, 92);

    drawAustraliaStamp(ctx, W - 166, 44, 118, 144);
    drawMelbournePostmark(ctx, W - 196, 134);

    ctx.strokeStyle = 'rgba(140, 108, 56, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(48, 212);
    ctx.lineTo(W - 48, 212);
    ctx.stroke();

    const displayRecipient = recipientName ? `Dear ${recipientName},` : 'Dear Friend,';
    ctx.fillStyle = '#241c13';
    ctx.font = 'italic 700 32px Georgia, "Noto Serif SC", serif';
    ctx.fillText(displayRecipient, 52, 272);

    const startY = 334;
    const lineGap = 54;
    const lines = (messageLines || []).slice(0, 5);
    for (let i = 0; i < 5; i++) {
        const ly = startY + i * lineGap;
        ctx.strokeStyle = 'rgba(145, 118, 76, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(52, ly + 12);
        ctx.lineTo(W - 52, ly + 12);
        ctx.stroke();

        if (lines[i]) {
            ctx.fillStyle = i === 0 ? '#3c6b5c' : '#2c241b';
            ctx.font = i === 0
                ? 'italic 600 22px Georgia, serif'
                : '500 24px "Noto Serif SC", "PingFang SC", Georgia, serif';
            ctx.fillText(lines[i], 56, ly, W - 112);
        }
    }

    ctx.strokeStyle = 'rgba(140, 108, 56, 0.35)';
    ctx.beginPath();
    ctx.moveTo(48, 634);
    ctx.lineTo(W - 48, 634);
    ctx.stroke();

    ctx.fillStyle = '#735b3a';
    ctx.font = '600 20px "Noto Serif SC", Georgia, serif';
    ctx.fillText(item.title, 52, 678, W - 210);
    ctx.fillStyle = '#4e6f64';
    ctx.font = '500 15.5px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(ART_STYLES[item.style]?.badge || 'Melbourne Keepsake', 52, 708);
    ctx.fillStyle = '#8d7a5e';
    ctx.font = '400 15px monospace';
    ctx.fillText('37.8136° S, 144.9631° E · 25 DEC 2026', 52, 738);

    drawWaxSeal(ctx, W - 102, 700, 42);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

/* ==================== 独立「我的照片」拍立得正面 & 回忆手记背面 ==================== */

function createPolaroidPhotoFrontTexture(item, img) {
    const W = 640;
    const H = 800;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // 清爽哑光珍珠白拍立得相纸底色（亮度柔和防 Bloom 过曝，与复古棉纸明信片一眼区分）
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#e2e5ea');
    bgGrad.addColorStop(1, '#d3d9e1');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);
    drawFinePaperGrain(ctx, W, H, 0.018);

    // 拍立得照片画幅（经典留白下巴比例）
    const px = 42;
    const py = 54;
    const pw = W - 84;
    const ph = 556;

    // 顶部极简拍立得胶片编号
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6c7a89';
    ctx.font = '600 13px monospace';
    ctx.fillText('INSTANT FILM · MY PHOTO', px, 35);
    ctx.textAlign = 'right';
    ctx.fillText(item.dateLabel || 'DEC 2026', W - px, 35);

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 38, 0.24)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#111622';
    ctx.fillRect(px, py, pw, ph);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();

    const imgRatio = img.width / img.height;
    const boxRatio = pw / ph;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (imgRatio > boxRatio) {
        sw = img.height * boxRatio;
        sx = (img.width - sw) / 2;
    } else {
        sh = img.width / boxRatio;
        sy = (img.height - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, px, py, pw, ph);

    // 极轻暖调胶片质感与四角柔暗角，保持照片原色清晰通透
    const warmWash = ctx.createLinearGradient(px, py, px, py + ph);
    warmWash.addColorStop(0, 'rgba(255, 230, 180, 0.05)');
    warmWash.addColorStop(1, 'rgba(20, 26, 44, 0.09)');
    ctx.fillStyle = warmWash;
    ctx.fillRect(px, py, pw, ph);

    const vig = ctx.createRadialGradient(
        px + pw / 2, py + ph / 2, pw * 0.38,
        px + pw / 2, py + ph / 2, pw * 0.86
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(12, 16, 28, 0.18)');
    ctx.fillStyle = vig;
    ctx.fillRect(px, py, pw, ph);
    ctx.restore();

    // 细银色内框线
    ctx.strokeStyle = 'rgba(110, 128, 148, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px - 2, py - 2, pw + 4, ph + 4);

    // 拍立得底部留白区：用户可自定义修改的照片标题
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1e2836';
    ctx.font = '700 34px "Noto Serif SC", "PingFang SC", Georgia, serif';
    ctx.fillText(item.title, W / 2, 682, W - 84);

    ctx.fillStyle = '#5a6b7c';
    ctx.font = '500 18px "Inter", "PingFang SC", sans-serif';
    const frontFoot = item.isAlbumPhoto
        ? `📸 ${item.albumLabel || '专属圣诞照片库'} · Melbourne Christmas`
        : '📸 我的圣诞树照片 · Melbourne Christmas';
    ctx.fillText(frontFoot, W / 2, 724, W - 84);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(90, 108, 126, 0.72)';
    ctx.font = '500 13.5px "Inter", sans-serif';
    ctx.fillText('↻ CLICK FOR PHOTO NOTE', W - 40, 772);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

/** 独立照片背面：极简拍立得回忆手记页（与澳洲航空明信片背面完全区分） */
function createPolaroidPhotoBackTexture(item) {
    const W = 640;
    const H = 800;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#e2e6eb');
    bg.addColorStop(1, '#d2d8e0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    drawFinePaperGrain(ctx, W, H, 0.022);

    ctx.strokeStyle = 'rgba(104, 124, 146, 0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#476878';
    ctx.font = '700 16px monospace';
    ctx.fillText('PHOTO MEMORY NOTE · 拍立得背面手记', 54, 78);

    ctx.fillStyle = '#6f8194';
    ctx.font = '500 15px monospace';
    ctx.fillText(`DATE: ${item.dateLabel || 'DEC 2026'}  ·  MELBOURNE`, 54, 108);

    // 右上角极简相机小徽章
    ctx.save();
    ctx.strokeStyle = 'rgba(71, 104, 120, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(W - 134, 56, 78, 54);
    ctx.beginPath();
    ctx.arc(W - 95, 83, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#476878';
    ctx.fillRect(W - 124, 48, 22, 8);
    ctx.restore();

    ctx.strokeStyle = 'rgba(104, 124, 146, 0.30)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(54, 146);
    ctx.lineTo(W - 54, 146);
    ctx.stroke();

    // 照片标题
    ctx.fillStyle = '#1b2634';
    ctx.font = '700 32px "Noto Serif SC", "PingFang SC", serif';
    ctx.fillText(item.title, 54, 212, W - 108);

    // 备注手记内容（带柔和横格线）
    const noteLines = wrapMessageLines(
        item.noteText || '把属于我们的珍贵瞬间装进拍立得，挂在这棵盛夏圣诞树上。',
        'Captured memory:'
    );
    const startY = 294;
    const lineGap = 58;
    for (let i = 0; i < 5; i++) {
        const ly = startY + i * lineGap;
        ctx.strokeStyle = 'rgba(110, 128, 148, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(54, ly + 14);
        ctx.lineTo(W - 54, ly + 14);
        ctx.stroke();

        if (noteLines[i]) {
            ctx.fillStyle = i === 0 ? '#4a7284' : '#263241';
            ctx.font = i === 0
                ? 'italic 600 21px Georgia, serif'
                : '500 24px "Noto Serif SC", "PingFang SC", sans-serif';
            ctx.fillText(noteLines[i], 58, ly, W - 116);
        }
    }

    ctx.strokeStyle = 'rgba(104, 124, 146, 0.28)';
    ctx.beginPath();
    ctx.moveTo(54, 650);
    ctx.lineTo(W - 54, 650);
    ctx.stroke();

    ctx.fillStyle = '#607387';
    ctx.font = '500 15.5px "Inter", "PingFang SC", sans-serif';
    const backFoot = item.isAlbumPhoto
        ? `${item.albumLabel || '专属照片库'} · 专属定制分享照片`
        : '已自动保存在当前浏览器本地（刷新不丢失）· 点「✏️ 改名/备注」编辑';
    ctx.fillText(backFoot, 54, 696, W - 108);
    ctx.fillStyle = '#8596a8';
    ctx.font = '400 14px monospace';
    ctx.fillText(
        item.isAlbumPhoto
            ? 'MELBOURNE SUMMER CHRISTMAS TREE · CURATED GIFT ALBUM'
            : 'MELBOURNE SUMMER CHRISTMAS TREE · SAVED IN LOCAL BROWSER',
        54,
        730
    );

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

/* ==================== 装饰绘图辅助函数 ==================== */

function drawAustraliaStamp(ctx, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = '#f6f1e6';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#e6dac3';
    for (let px = x + 6; px < x + w; px += 12) {
        ctx.beginPath();
        ctx.arc(px, y, 3.2, 0, Math.PI * 2);
        ctx.arc(px, y + h, 3.2, 0, Math.PI * 2);
        ctx.fill();
    }
    for (let py = y + 6; py < y + h; py += 12) {
        ctx.beginPath();
        ctx.arc(x, py, 3.2, 0, Math.PI * 2);
        ctx.arc(x + w, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = '#185446';
    ctx.fillRect(x + 9, y + 9, w - 18, h - 18);

    ctx.fillStyle = '#ffd257';
    ctx.beginPath();
    const cx = x + w / 2, cy = y + h * 0.48;
    for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7 - Math.PI / 2;
        const r = i % 2 === 0 ? 24 : 10;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff3cf';
    ctx.textAlign = 'center';
    ctx.font = '700 12px sans-serif';
    ctx.fillText('AUSTRALIA', cx, y + 28);
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText('$1.50', cx, y + h - 18);
    ctx.restore();
}

function drawMelbournePostmark(ctx, cx, cy) {
    ctx.save();
    ctx.strokeStyle = 'rgba(72, 54, 38, 0.52)';
    ctx.fillStyle = 'rgba(72, 54, 38, 0.58)';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 31, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '700 11px monospace';
    ctx.fillText('MELBOURNE', cx, cy - 8);
    ctx.font = '700 12px monospace';
    ctx.fillText('25 DEC 26', cx, cy + 7);
    ctx.font = '600 10px monospace';
    ctx.fillText('VIC 3000', cx, cy + 20);

    for (let row = -1; row <= 1; row++) {
        ctx.beginPath();
        const y0 = cy + row * 12;
        for (let dx = 42; dx <= 122; dx += 6) {
            const wy = y0 + Math.sin(dx * 0.25) * 3.5;
            if (dx === 42) ctx.moveTo(cx + dx, wy);
            else ctx.lineTo(cx + dx, wy);
        }
        ctx.stroke();
    }
    ctx.restore();
}

function drawWaxSeal(ctx, cx, cy, r) {
    ctx.save();
    const grad = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, r);
    grad.addColorStop(0, '#c84b3c');
    grad.addColorStop(0.75, '#8f251e');
    grad.addColorStop(1, '#5e1410');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 212, 112, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 7, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f6cc68';
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7 - Math.PI / 2;
        const rr = i % 2 === 0 ? 18 : 8;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        else ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawArtDecoCorners(ctx, x, y, w, h, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    const s = 18;
    const corners = [
        [x, y, 1, 1],
        [x + w, y, -1, 1],
        [x, y + h, 1, -1],
        [x + w, y + h, -1, -1],
    ];
    corners.forEach(([cx, cy, sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy + sy * s);
        ctx.lineTo(cx + sx * s, cy + sy * s);
        ctx.lineTo(cx + sx * s, cy);
        ctx.stroke();
    });
    ctx.restore();
}

function drawRisoRegistrationMarks(ctx, W, H, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    const pts = [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]];
    pts.forEach(([x, y]) => {
        ctx.beginPath();
        ctx.moveTo(x - 7, y);
        ctx.lineTo(x + 7, y);
        ctx.moveTo(x, y - 7);
        ctx.lineTo(x, y + 7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx.stroke();
    });
    ctx.restore();
}

function drawFinePaperGrain(ctx, W, H, alpha) {
    ctx.save();
    ctx.fillStyle = `rgba(75, 58, 36, ${alpha})`;
    for (let i = 0; i < 2400; i++) {
        const gx = (i * 197.3) % W;
        const gy = (i * 353.7) % H;
        ctx.fillRect(gx, gy, 1.5, 1.5);
    }
    ctx.restore();
}

function createCottonPaperBumpTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const imgData = ctx.createImageData(size, size);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
        const v = 115 + Math.floor(Math.random() * 48);
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 4);
    return tex;
}

function wrapMessageLines(text, leadLine = 'A special holiday note from Melbourne:') {
    const clean = String(text).trim();
    if (!clean) return [];
    const out = [leadLine];
    const rawLines = clean.split(/\r?\n/);
    const noLineStart = /^[，。！？、；：!?,.;:）】》」]/;
    rawLines.forEach((seg) => {
        const chars = [...seg];
        let cur = '';
        for (let i = 0; i < chars.length; i++) {
            cur += chars[i];
            const lenWeight = [...cur].reduce((acc, c) => acc + (c.charCodeAt(0) > 127 ? 1 : 0.55), 0);
            const nextCh = chars[i + 1] || '';
            if (lenWeight >= 19.0 && !noLineStart.test(nextCh)) {
                out.push(cur);
                cur = '';
            }
        }
        if (cur) out.push(cur);
    });
    return out.slice(0, 5);
}
