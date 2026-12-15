// 《光嶼微瀾》v4.0 核心資料：
// 9 座浮島九宮格正方形合體、8 種植栽(全含隱藏變異版)、9 件小物、10 位訪客、11 套服裝與山岳河流高耗資地形造景

export const DIRS = [
  { dx: 0, dz: -1, rotY: 0 },           // 0: 北 (-Z)
  { dx: 1, dz: 0, rotY: -Math.PI / 2 }, // 1: 東 (+X)
  { dx: 0, dz: 1, rotY: Math.PI },      // 2: 南 (+Z)
  { dx: -1, dz: 0, rotY: Math.PI / 2 }  // 3: 西 (-X)
];

export const MOODS = {
  morning: {
    id: 'morning',
    label: '晨霧',
    icon: '🌅',
    hemiSky: 0xfff4e0,
    hemiGround: 0x9ab0a8,
    hemiIntensity: 1.05,
    sunColor: 0xffebc4,
    sunIntensity: 1.25,
    sunPos: [10, 15, 8],
    ambientGlow: 0.2,
    fogColor: 0xe6ece7,
    cloudColor: 0xffffff,
    cloudOpacity: 0.78,
    waterColor: 0x9ec5c4
  },
  day: {
    id: 'day',
    label: '晴空',
    icon: '☀️',
    hemiSky: 0xe8f4ff,
    hemiGround: 0x98b5a4,
    hemiIntensity: 1.15,
    sunColor: 0xfff8e7,
    sunIntensity: 1.38,
    sunPos: [7, 18, 9],
    ambientGlow: 0.15,
    fogColor: 0xd9e8f0,
    cloudColor: 0xffffff,
    cloudOpacity: 0.85,
    waterColor: 0x8cc2d4
  },
  dusk: {
    id: 'dusk',
    label: '暮色',
    icon: '🌇',
    hemiSky: 0xf7b9a4,
    hemiGround: 0x6f5d78,
    hemiIntensity: 0.92,
    sunColor: 0xffae73,
    sunIntensity: 1.32,
    sunPos: [-11, 9, 7],
    ambientGlow: 0.55,
    fogColor: 0xe1b2b3,
    cloudColor: 0xfce0d4,
    cloudOpacity: 0.72,
    waterColor: 0xa48da8
  },
  night: {
    id: 'night',
    label: '星夜',
    icon: '🌙',
    hemiSky: 0x6f8cc2,
    hemiGround: 0x24314a,
    hemiIntensity: 0.72,
    sunColor: 0xb9d7ff,
    sunIntensity: 0.85,
    sunPos: [9, 14, -7],
    ambientGlow: 1.0,
    fogColor: 0x1e2a45,
    cloudColor: 0x5c7299,
    cloudOpacity: 0.45,
    waterColor: 0x456b8c
  }
};

export const MOOD_ORDER = ['morning', 'day', 'dusk', 'night'];

// 8 種各具特色、專屬旋律與正／負取捨效果的氣候
export const WEATHERS = {
  clear: {
    id: 'clear',
    label: '微風',
    icon: '☁️',
    effectText: '凝露 +15%',
    melodyName: '清風撥弦',
    growthMult: 1.0,
    yieldMult: 1.0,
    dewSpeedMult: 1.15,
    wearMult: 1.0,
    saveHarvestChance: 0,
    upkeepExtra: 0,
    giftBonus: 0
  },
  mist: {
    id: 'mist',
    label: '薄霧',
    icon: '🌫️',
    effectText: '成長 +15% · 25%護花不扣次',
    melodyName: '霧谷長笛',
    growthMult: 1.15,
    yieldMult: 1.0,
    dewSpeedMult: 1.0,
    wearMult: 0.85,
    saveHarvestChance: 0.25,
    upkeepExtra: 0,
    giftBonus: 0
  },
  rain: {
    id: 'rain',
    label: '細雨',
    icon: '🌧️',
    effectText: '成長 +25% · 露珠 +5%',
    melodyName: '雨滴木琴',
    growthMult: 1.25,
    yieldMult: 1.05,
    dewSpeedMult: 1.0,
    wearMult: 1.0,
    saveHarvestChance: 0,
    upkeepExtra: 0,
    giftBonus: 0
  },
  stardust: {
    id: 'stardust',
    label: '星塵',
    icon: '✨',
    effectText: '露珠 +20% · 訪客禮 +2',
    melodyName: '星鈴鐘琴',
    growthMult: 1.05,
    yieldMult: 1.2,
    dewSpeedMult: 1.0,
    wearMult: 1.0,
    saveHarvestChance: 0,
    upkeepExtra: 0,
    giftBonus: 2
  },
  sunbeam: {
    id: 'sunbeam',
    label: '暖陽',
    icon: '🌤️',
    effectText: '成長 +20% · 耐久微耗 +15%',
    melodyName: '暖陽豎琴',
    growthMult: 1.2,
    yieldMult: 1.05,
    dewSpeedMult: 1.0,
    wearMult: 1.15,
    saveHarvestChance: 0,
    upkeepExtra: 0,
    giftBonus: 0
  },
  gale: {
    id: 'gale',
    label: '疾風',
    icon: '💨',
    effectText: '凝露 +25% · 成長 -15%',
    melodyName: '疾風笛鳴',
    growthMult: 0.85,
    yieldMult: 1.0,
    dewSpeedMult: 1.25,
    wearMult: 1.1,
    saveHarvestChance: 0,
    upkeepExtra: 0,
    giftBonus: 0
  },
  storm: {
    id: 'storm',
    label: '雷雨',
    icon: '⛈️',
    effectText: '露珠 +35% · 供養消耗 +1',
    melodyName: '遠雷雨鐘',
    growthMult: 1.1,
    yieldMult: 1.35,
    dewSpeedMult: 1.0,
    wearMult: 1.2,
    saveHarvestChance: 0,
    upkeepExtra: 1,
    giftBonus: 1
  },
  snow: {
    id: 'snow',
    label: '靜雪',
    icon: '❄️',
    effectText: '耐久減耗 -35% · 成長 -20%',
    melodyName: '靜雪鋼片琴',
    growthMult: 0.8,
    yieldMult: 1.05,
    dewSpeedMult: 0.95,
    wearMult: 0.65,
    saveHarvestChance: 0.15,
    upkeepExtra: 0,
    giftBonus: 1
  }
};

export const WEATHER_ORDER = ['clear', 'mist', 'rain', 'stardust', 'sunbeam', 'gale', 'storm', 'snow'];

// 植物壽命改採「採收次數（maxHarvests）」；初始植物「光球苔」永久免微光，確保任何情況都不會卡死
export const PLANTS = [
  {
    id: 'moss',
    name: '光球苔',
    emoji: '🟢',
    cost: 0,
    freeStarter: true,
    maxPerIsland: 2,
    stageSeconds: 42,
    maxHarvests: 6,
    dewYield: 3,
    dewInterval: 55,
    stageBonusMax: 1,
    color: 0x8ec4a1,
    glowColor: 0xcdf5cf,
    variantName: '晨露琉璃苔',
    variantColor: 0x8ad6e8,
    variantGlow: 0xfff0b8,
    tag: '免費入門 · 每島限2株 · 6次採收',
    poem: '雲海最溫柔的免費小苔，吸飽晨霧會浮起露珠，陪每位歸來旅人隨時重新起步。'
  },
  {
    id: 'reed',
    name: '三稜草',
    emoji: '🌾',
    cost: 18,
    stageSeconds: 72,
    maxHarvests: 8,
    dewYield: 5,
    dewInterval: 78,
    stageBonusMax: 1,
    color: 0xa7b982,
    glowColor: 0xf5e2a6,
    variantName: '金穗稜草',
    variantColor: 0xebd07f,
    variantGlow: 0xfff6cf,
    tag: '隨風共鳴 · 可採收 8 次',
    poem: '三道稜面在微風中輕輕搖晃，據說紙鶴候鳥特別喜歡停在附近。'
  },
  {
    id: 'lotus',
    name: '浮環花',
    emoji: '🪷',
    cost: 38,
    stageSeconds: 108,
    maxHarvests: 10,
    dewYield: 8,
    dewInterval: 105,
    stageBonusMax: 2,
    color: 0xf5ebe2,
    glowColor: 0xffd584,
    variantName: '櫻華雙環蓮',
    variantColor: 0xf7cbd9,
    variantGlow: 0xffe296,
    tag: '光環綻放 · 可採收 10 次',
    poem: '盛開時花心上方會懸浮一圈淡金幾何光環，微雨天尤其溫柔。'
  },
  {
    id: 'starbell',
    name: '星鈴樹',
    emoji: '🎄',
    cost: 68,
    stageSeconds: 148,
    maxHarvests: 12,
    dewYield: 12,
    dewInterval: 135,
    stageBonusMax: 2,
    color: 0x769f9e,
    glowColor: 0x9de6ff,
    variantName: '極光雪星樹',
    variantColor: 0xd9e8f7,
    variantGlow: 0xd9a8ff,
    tag: '夜光風鈴 · 可採收 12 次',
    poem: '枝葉間懸著細小的結晶鈴鐺，星夜裡會輕輕亮起淡青光暈。'
  },
  {
    id: 'moonveil',
    name: '月魄晶蓮',
    emoji: '🌌',
    secret: true,
    cost: 88,
    maxPerIsland: 2,
    stageSeconds: 165,
    maxHarvests: 14,
    dewYield: 15,
    dewInterval: 150,
    stageBonusMax: 3,
    recycleEssenceFull: 2,
    color: 0xd9c7f7,
    glowColor: 0xa4ecff,
    variantName: '永恆星輝蓮',
    variantColor: 0xffe8b8,
    variantGlow: 0xd9a6ff,
    tag: '隱藏 · 限2 · 可採收 14 次',
    secretHint: '傳聞在「🌙 星夜」且飄落「✨ 星塵」時播種或採集，便會偶遇月魄花種。',
    poem: '八瓣晶透月蓮於星夜綻放，滿開或採滿消散可提煉雙倍「🌿 植萃精華」。'
  },
  {
    id: 'bamboo_sprout',
    name: '雲竹',
    emoji: '🎋',
    cost: 28,
    stageSeconds: 82,
    maxHarvests: 8,
    dewYield: 6,
    dewInterval: 84,
    stageBonusMax: 2,
    color: 0x7fb091,
    glowColor: 0xcff5cf,
    variantName: '翠玉金節竹',
    variantColor: 0xb8d98b,
    variantGlow: 0xffe89e,
    tag: '清風竹影 · 可採收 8 次',
    poem: '三節修長幾何青竹隨風輕叩，月羽梟與紙鶴皆愛停棲竹梢。'
  },
  {
    id: 'sunflower',
    name: '琥珀陽花',
    emoji: '🌻',
    cost: 52,
    stageSeconds: 124,
    maxHarvests: 11,
    dewYield: 10,
    dewInterval: 116,
    stageBonusMax: 2,
    color: 0xf2c66d,
    glowColor: 0xffe699,
    variantName: '日冕星輪花',
    variantColor: 0xffd29e,
    variantGlow: 0xfff5c9,
    tag: '逐光暖盤 · 可採收 11 次',
    poem: '層疊琥珀花瓣向光微傾，在暖陽氣候下宛如掌心小太陽。'
  },
  {
    id: 'prism_tree',
    name: '幻晶櫻木',
    emoji: '🌸',
    secret: true,
    cost: 110,
    maxPerIsland: 2,
    stageSeconds: 180,
    maxHarvests: 16,
    dewYield: 18,
    dewInterval: 160,
    stageBonusMax: 3,
    recycleEssenceFull: 2,
    color: 0xf5c9d6,
    glowColor: 0xffe5b8,
    variantName: '星霜琉璃櫻',
    variantColor: 0xd9e8ff,
    variantGlow: 0xffc9e8,
    tag: '隱藏 · 限2 · 可採收 16 次',
    secretHint: '當合併 6 座以上浮島，且圖鑑已收錄任 1 種植物「隱藏變異版」時領悟。',
    poem: '淡粉晶透櫻木冠上懸浮著光瓣星環，唯有繁盛大浮島方能孕育。'
  }
];

// 小物耐久度全面拉長至「6～18 小時」（僅在線時緩慢計時，離線不磨損）
export const DECORATIONS = [
  {
    id: 'lantern',
    name: '暖光石燈',
    emoji: '🏮',
    cost: 22,
    maxPerIsland: 2,
    durabilityHours: 6,
    durabilitySeconds: 6 * 3600,
    tag: '限2 · 耐久6小時 · 成長+20%',
    effectShort: '本島植物成長 +20%（暮夜額外 +10%）',
    poem: '暮色降臨時亮起暖黃光暈，溫柔催促周遭花苞萌芽。'
  },
  {
    id: 'bench',
    name: '木質長椅',
    emoji: '🪑',
    cost: 28,
    maxPerIsland: 1,
    durabilityHours: 8,
    durabilitySeconds: 8 * 3600,
    tag: '限1 · 耐久8小時 · 冷卻-30%',
    effectShort: '訪客互動冷卻 2 小時 → 1 小時 24 分、禮物微光 +1',
    poem: '擺在雲海邊緣的靜謐長椅，讓光影訪客更常停下腳步。'
  },
  {
    id: 'chime',
    name: '微風風鈴',
    emoji: '🎐',
    cost: 38,
    maxPerIsland: 2,
    durabilityHours: 10,
    durabilitySeconds: 10 * 3600,
    tag: '限2 · 耐久10小時 · 露珠+15%',
    effectShort: '本島植物露珠收益 +15%',
    poem: '隨風敲響當下時段的五聲和弦，讓凝結的微光更加豐盈。'
  },
  {
    id: 'cairn',
    name: '微縮石塔',
    emoji: '🪨',
    cost: 52,
    maxPerIsland: 1,
    durabilityHours: 12,
    durabilitySeconds: 12 * 3600,
    tag: '限1 · 耐久12小時 · 上限+1',
    effectShort: '凝聚島嶼氣場，本島植栽上限 +1 株',
    poem: '四顆平衡疊起的幾何石塔，能承載更多綻放的生命。'
  },
  {
    id: 'tent',
    name: '星光帳棚',
    emoji: '⛺',
    cost: 68,
    maxPerIsland: 1,
    durabilityHours: 14,
    durabilitySeconds: 14 * 3600,
    tag: '限1 · 耐久14小時 · 禮物+3',
    effectShort: '訪客禮物 +3 微光、提升精華掉落並吸引稀客',
    poem: '溫暖的小帳棚是旅人與星尾狐最愛的避風港。'
  },
  {
    id: 'orrery',
    name: '穹光渾天儀',
    emoji: '🔮',
    secret: true,
    cost: 95,
    maxPerIsland: 1,
    durabilityHours: 18,
    durabilitySeconds: 18 * 3600,
    tag: '隱藏 · 限1 · 耐久18小時',
    secretHint: '當 4 座以上浮島重現光芒，且任一訪客親密度達 Lv.2 時解鎖。',
    effectShort: '本島成長 +15% 且露珠收益 +15%，並可引來隱藏訪客雲境星龍',
    poem: '三層金銀星環繞著中心微光緩緩自轉，能調和雲海光譜與星辰韻律。'
  },
  {
    id: 'fountain',
    name: '靜謐光泉',
    emoji: '⛲',
    cost: 55,
    maxPerIsland: 2,
    durabilityHours: 10,
    durabilitySeconds: 10 * 3600,
    tag: '限2 · 耐久10小時 · 凝露+18%',
    effectShort: '凝露加速 +18%、10% 護花不扣次，並吸引琉璃錦鯉',
    poem: '三層莫蘭迪石盤流淌著星光清泉，水波微漾間滋養整片花園。'
  },
  {
    id: 'pagoda',
    name: '雲海小亭',
    emoji: '🏯',
    cost: 85,
    maxPerIsland: 2,
    durabilityHours: 12,
    durabilitySeconds: 12 * 3600,
    tag: '限2 · 耐久12小時 · 上限+2',
    effectShort: '植栽上限 +2、小物上限 +1、訪客互動冷卻額外 -15%',
    poem: '四柱飛簷小亭懸著一盞暖燈，是俯瞰九宮雲海最愜意的歇腳處。'
  },
  {
    id: 'sundial',
    name: '永恆星晷',
    emoji: '🧭',
    secret: true,
    cost: 155,
    maxPerIsland: 1,
    durabilityHours: 20,
    durabilitySeconds: 20 * 3600,
    tag: '隱藏 · 限1 · 耐久20小時',
    secretHint: '當 9 座浮島完成正方形合體，或有 2 位以上訪客親密度達 Lv.3 時解鎖。',
    effectShort: '植物隱藏變異率 +4%、成長 +20%、露珠收益 +20%，並引來晨曦光鸞',
    poem: '金銅日晷與懸浮星環指針記錄著雲海四季，為大浮島凝聚奇蹟光芒。'
  }
];

// 山岳與河流地形造景規劃（高資源消耗，永久塑造專屬大浮島山水地貌並提供全島永久加成）
export const TERRAINS = [
  {
    id: 'hill',
    name: '疊翠小山',
    emoji: '⛰️',
    lumenCost: 120,
    essenceCost: 3,
    target: 'land',
    tag: '✦120 🌿3 · 永久露珠+3%',
    desc: '耗費大量資源將草地隆起為莫蘭迪幾何層峰（每座永久全島露珠 +3%，山岳加成上限 +30%）'
  },
  {
    id: 'peak',
    name: '雲海靈峰',
    emoji: '🏔️',
    lumenCost: 260,
    essenceCost: 6,
    target: 'land',
    tag: '✦260 🌿6 · 露珠+5% 上限+1',
    desc: '雙峰雪頂靈山與浮雲光環（每座永久露珠 +5%、植栽上限 +1，極致奢華山水主景）'
  },
  {
    id: 'river',
    name: '靜瀾河流',
    emoji: '🌊',
    lumenCost: 95,
    essenceCost: 2,
    target: 'land',
    tag: '✦95 🌿2 · 凝露+4% 招錦鯉',
    desc: '開鑿清澈反光河流並與相鄰水格自動連通（每格永久凝露 +4%，並能吸引琉璃錦鯉！）'
  },
  {
    id: 'bridge',
    name: '雅致木橋',
    emoji: '🌉',
    lumenCost: 110,
    essenceCost: 2,
    target: 'water',
    tag: '✦110 🌿2 · 架設於河面',
    desc: '點擊河流格即可架設莫蘭迪拱橋，讓小旅人悠閒漫步跨越河面！'
  },
  {
    id: 'clear_terrain',
    name: '復原草地',
    emoji: '🌱',
    lumenCost: 20,
    essenceCost: 0,
    target: 'edited',
    tag: '✦20 · 整地復原',
    desc: '將已造景的山岳、靈峰、河流或木橋重新整平回可種植草地（不退還原造景資源）'
  }
];

export const GIFTS = [
  {
    id: 'treat',
    name: '晨露蜜球',
    emoji: '🍯',
    essenceCost: 1,
    lumenCost: 0,
    dailyLimit: 2,
    bondGain: 1,
    outfitChance: 0.05,
    triggerReturnGift: false,
    returnMult: 1.0,
    tag: '每日限 2 · 親密度 +1',
    desc: '用植萃精華揉成的微光甜露，點訪客贈送可提升親密度 +1（極低機率獲贈神祕服裝）。'
  },
  {
    id: 'bouquet',
    name: '乾燥花束',
    emoji: '🌸',
    essenceCost: 1,
    lumenCost: 10,
    dailyLimit: 1,
    bondGain: 2,
    outfitChance: 0.08,
    triggerReturnGift: true,
    returnMult: 1.0,
    tag: '每日限 1 · 親密度 +2',
    desc: '贈送後親密度 +2，立刻獲得回禮與祝福，並有小機率獲贈神祕換裝禮盒！'
  },
  {
    id: 'charm',
    name: '星光掛墜',
    emoji: '🎀',
    essenceCost: 2,
    lumenCost: 22,
    dailyLimit: 1,
    bondGain: 4,
    outfitChance: 0.13,
    triggerReturnGift: true,
    returnMult: 1.5,
    tag: '每日限 1 · 親密度 +4',
    desc: '珍貴手作掛墜：親密度 +4、1.5 倍微光回禮，也是最容易打動訪客贈衣的信物！'
  }
];

export const BOND_LEVELS = [
  { level: 1, minExp: 0, title: '初見', giftBonus: 0 },
  { level: 2, minExp: 8, title: '熟識', giftBonus: 2 },
  { level: 3, minExp: 20, title: '信賴', giftBonus: 4 },
  { level: 4, minExp: 40, title: '摯友', giftBonus: 7 }
];

// 主角「小旅人」6 套可更換服裝（預設 1 套 ＋ 5 套由訪客極低機率贈送神祕小禮物解鎖！）
export const OUTFITS = [
  {
    id: 'default',
    name: '晨霧旅人',
    emoji: '🧥',
    defaultUnlocked: true,
    cloak: 0xf4ece1,
    hat: 0x7c9c8c,
    scarf: 0xd99b66,
    lantern: 0xffc666,
    desc: '出發時穿的象牙白斗篷與鼠尾草尖帽，輕盈又耐風。'
  },
  {
    id: 'sakura',
    name: '雲端櫻衣',
    emoji: '🌸',
    cloak: 0xf7dce2,
    hat: 0xe69eb0,
    scarf: 0xffe4a1,
    lantern: 0xffb3c8,
    desc: '訪客悄悄贈送的柔櫻斗篷，走過草地時像落下一片花影。'
  },
  {
    id: 'starlight',
    name: '星夜觀星袍',
    emoji: '🌌',
    cloak: 0x3b4d75,
    hat: 0x283657,
    scarf: 0x99e0ff,
    lantern: 0x8be4ff,
    desc: '織著星光絲線的深霧靛斗篷，配上一盞清澈的青藍月光提燈。'
  },
  {
    id: 'amber',
    name: '琥珀秋楓披風',
    emoji: '🍁',
    cloak: 0xe5a473,
    hat: 0x9e5c3e,
    scarf: 0xfae2b8,
    lantern: 0xffad5c,
    desc: '帶著焙茶與落葉溫度的暖橘披風，最適合暮色時分散步。'
  },
  {
    id: 'aurora',
    name: '極光冰晶斗篷',
    emoji: '❄️',
    cloak: 0xd9f2f0,
    hat: 0xb799e8,
    scarf: 0x9be7ff,
    lantern: 0xd8a6ff,
    desc: '映著極光淡紫與冰薄荷色澤的輕紗斗篷，靜雪天格外動人。'
  },
  {
    id: 'golden',
    name: '流雲金穗禮服',
    emoji: '👑',
    cloak: 0xfff8e6,
    hat: 0xe8bc66,
    scarf: 0xd48b5c,
    lantern: 0xffe07d,
    desc: '傳說級的晨金禮袍，唯有備受雲海訪客喜愛的旅人方能收藏。'
  },
  {
    id: 'bamboo_robe',
    name: '竹煙行者斗篷',
    emoji: '🎋',
    cloak: 0xd4e6d8,
    hat: 0x6f967d,
    scarf: 0xd9c28a,
    lantern: 0xbef5c8,
    desc: '以青竹煙嵐織成的輕盈斗篷，配戴溫潤竹笠與翡翠提燈。'
  },
  {
    id: 'coral_cloak',
    name: '珊瑚潮汐披風',
    emoji: '🪸',
    cloak: 0xf5cfc5,
    hat: 0xd47d6c,
    scarf: 0xfff0d9,
    lantern: 0xffb38a,
    desc: '帶著珊瑚月海氣息的柔橘披風，散發暖洋洋的潮汐餘暉。'
  },
  {
    id: 'aurora_prism',
    name: '極光幻鏡禮服',
    emoji: '🌈',
    cloak: 0xd9ccfa,
    hat: 0x89a8e6,
    scarf: 0xa6f2e8,
    lantern: 0xc299ff,
    desc: '折射極光紫與月藍的幻彩星袍，在星夜浮島上閃耀微光。'
  },
  {
    id: 'cloud_monarch',
    name: '雲海星冠禮袍',
    emoji: '🌟',
    secret: true,
    cloak: 0xfaf7f2,
    hat: 0xf2c96b,
    scarf: 0x99d6ff,
    lantern: 0xffe896,
    secretHint: '隱藏限定：須有訪客親密度達 Lv.3 以上，互動或送禮時極低機率獲贈！',
    desc: '【隱藏秘藏】純白鑲金的雲海星冠盛裝，象徵九宮浮島的守護旅人。'
  },
  {
    id: 'phoenix_mantle',
    name: '晨曦光鸞羽衣',
    emoji: '🔥',
    secret: true,
    cloak: 0xf09375,
    hat: 0xf7d07a,
    scarf: 0xffeef2,
    lantern: 0xffc866,
    secretHint: '隱藏限定：須合併 6 座以上浮島（或與隱藏訪客互動）時極低機率獲贈！',
    desc: '【隱藏秘藏】緋金流火織就的光鸞羽衣，走過之處宛如朝霞初綻。'
  }
];

// 7 種光影訪客（各自擁有喜好天氣 favoriteWeathers，每座島隨機造訪 2~3 種）
export const VISITORS = [
  {
    id: 'crane',
    name: '紙鶴候鳥',
    emoji: '🕊️',
    favoriteWeathers: ['clear', 'sunbeam', 'gale'],
    giftLumen: 4,
    essenceChance: 0.24,
    upkeepCost: 1,
    blessingName: '順風共鳴',
    bondSkillName: '順風速長',
    bondTiers: [0, 0.12, 0.24, 0.36],
    bondDesc: '親密被動：本島植栽成長速度 +12% / +24% / +36%',
    tag: '喜：微風·暖陽·疾風',
    hint: '喚醒浮島並種植「三稜草」（或晨晴種任一植栽）即有機會造訪。',
    poem: '摺痕俐落的微光紙鶴，總在微風最輕的時候繞著浮島滑翔兩圈。'
  },
  {
    id: 'deer',
    name: '微光鹿',
    emoji: '🦌',
    favoriteWeathers: ['mist', 'snow'],
    giftLumen: 5,
    essenceChance: 0.3,
    upkeepCost: 2,
    blessingName: '森光庇佑',
    bondSkillName: '森光豐收',
    bondTiers: [0, 0.12, 0.24, 0.36],
    bondDesc: '親密被動：本島微光露珠收益 +12% / +24% / +36%',
    tag: '喜：薄霧·靜雪',
    hint: '種植「光球苔」並在暮色／星夜或薄霧、靜雪氣候時容易踏光而來。',
    poem: '鹿角像兩株會發光的結晶樹枝，每走一步都在草地上留下轉瞬即逝的光痕。'
  },
  {
    id: 'jelly',
    name: '燈籠水母',
    emoji: '🪼',
    favoriteWeathers: ['rain', 'storm'],
    giftLumen: 5,
    essenceChance: 0.28,
    upkeepCost: 2,
    blessingName: '雨露甘霖',
    bondSkillName: '潮汐凝露',
    bondTiers: [0, 0.12, 0.24, 0.36],
    bondDesc: '親密被動：本島露珠凝結速度 +12% / +24% / +36%',
    tag: '喜：細雨·雷雨',
    hint: '種植「浮環花」或逢細雨／雷雨氣候時，會在淺池與花叢上方緩緩飄浮。',
    poem: '半透明的傘蓋裡藏著一盞暖光，聽見雨滴聲就會開心地上下點頭。'
  },
  {
    id: 'butterflies',
    name: '微光蝶群',
    emoji: '🦋',
    favoriteWeathers: ['sunbeam', 'clear'],
    giftLumen: 4,
    essenceChance: 0.35,
    upkeepCost: 1,
    blessingName: '花語授粉',
    bondSkillName: '花語精萃',
    bondTiers: [0, 0.15, 0.3, 0.45],
    bondDesc: '親密被動：採集回收 +15% / +30% / +45%（Lv.3 幼苗也掉精華）',
    tag: '喜：暖陽·微風',
    hint: '擺放任一件「佈置小物」或種滿 2 株植栽，就會成群翩翩飛來。',
    poem: '三隻像摺紙般的微光彩蝶，總愛繞著風鈴與剛綻放的花苞畫出無限符號。'
  },
  {
    id: 'fox',
    name: '星尾狐',
    emoji: '🦊',
    favoriteWeathers: ['stardust', 'snow'],
    giftLumen: 7,
    essenceChance: 0.4,
    upkeepCost: 2,
    blessingName: '星尾暖光',
    bondSkillName: '暖尾饋贈',
    bondTiers: [0, 2, 4, 6],
    bondDesc: '親密被動：本島訪客禮物額外 +2 / +4 / +6 微光，並提高精華掉落率',
    tag: '喜：星塵·靜雪',
    hint: '擺放「暖光石燈」或「星光帳棚」（或種植星鈴樹）後會前來陪伴。',
    poem: '毛茸茸的幾何尾巴尖端閃著星點餘暉，喜歡縮在暖光旁邊安靜搖尾巴。'
  },
  {
    id: 'whale',
    name: '流雲鯨',
    emoji: '🐋',
    favoriteWeathers: ['rain', 'gale'],
    giftLumen: 9,
    essenceChance: 0.5,
    upkeepCost: 3,
    blessingName: '雲海潮汐',
    bondSkillName: '雲海恩澤',
    bondTiers: [0, 0.08, 0.16, 0.25],
    bondDesc: '親密被動：全 6 座浮島露珠收益同步 +8% / +16% / +25%',
    tag: '喜：細雨·疾風',
    hint: '當島上綻放 3 株以上植栽（有星光帳棚僅需 2 株）時，會從雲海深處游來。',
    poem: '溫柔巨大的幾何鯨影，每一次擺尾都會在雲海裡捲起細碎的金色微瀾。'
  },
  {
    id: 'stardragon',
    name: '雲境星龍',
    emoji: '🐉',
    secret: true,
    favoriteWeathers: ['stardust', 'storm', 'mist'],
    giftLumen: 12,
    essenceChance: 0.65,
    upkeepCost: 4,
    blessingName: '星龍垂光',
    bondSkillName: '星龍延福',
    bondTiers: [0, 15, 30, 45],
    bondDesc: '親密被動：全島訪客祝福時間延長 +15 / +30 / +45 秒',
    tag: '隱藏 · 喜：星塵·雷雨·薄霧',
    hint: '唯有在暮色／星夜裡，綻放隱藏植栽「月魄晶蓮」或啟動「穹光渾天儀」之島方能遇見。',
    poem: '月銀與極光交織的幾何游龍，穿梭雲海之間，為久候的旅人延長星辰祝福。'
  },
  {
    id: 'owl',
    name: '月羽梟',
    emoji: '🦉',
    favoriteWeathers: ['mist', 'snow'],
    giftLumen: 6,
    essenceChance: 0.36,
    upkeepCost: 2,
    blessingName: '靜夜守望',
    bondSkillName: '守望護物',
    bondTiers: [0, 0.1, 0.2, 0.3],
    bondDesc: '親密被動：全島小物耐久損耗減緩 -10% / -20% / -30%',
    tag: '喜：薄霧·靜雪',
    hint: '擺放「雲海小亭」或種植「雲竹」後，會安靜飛來高處守望。',
    poem: '圓潤雪白的幾何貓頭鷹，總愛在薄霧裡眨著琥珀大眼守護每一盞暖燈。'
  },
  {
    id: 'koi',
    name: '琉璃錦鯉',
    emoji: '🐟',
    favoriteWeathers: ['rain', 'storm'],
    giftLumen: 7,
    essenceChance: 0.42,
    upkeepCost: 2,
    blessingName: '曲水流觴',
    bondSkillName: '河韻豐澤',
    bondTiers: [0, 0.05, 0.1, 0.15],
    bondDesc: '親密被動：水景與造景河流額外為全島露珠收益 +5% / +10% / +15%',
    tag: '喜：細雨·雷雨',
    hint: '開鑿「🌊 靜瀾河流」或擺放「⛲ 靜謐光泉」時，會乘著水光悠遊而來。',
    poem: '紅白金鱗的浮空光鯉，喜歡沿著你親手規劃的曲折河道輕輕擺尾。'
  },
  {
    id: 'phoenix',
    name: '晨曦光鸞',
    emoji: '🦚',
    secret: true,
    favoriteWeathers: ['sunbeam', 'stardust'],
    giftLumen: 14,
    essenceChance: 0.72,
    upkeepCost: 4,
    blessingName: '朝霞奇蹟',
    bondSkillName: '靈光變異',
    bondTiers: [0, 0.02, 0.04, 0.06],
    bondDesc: '親密被動：全島植物隱藏變異版觸發機率額外 +2% / +4% / +6%',
    tag: '隱藏 · 喜：暖陽·星塵',
    hint: '合併 6 座以上浮島，且種植隱藏「幻晶櫻木」或擺放「永恆星晷」時降臨。',
    poem: '金緋彩羽的雲海靈鳥，展翅時灑落朝霞星點，能喚醒萬物最稀有的變異光華。'
  }
];

export const TUTORIAL_STEPS = [
  {
    id: 'rotate',
    text: '【光影解謎】點小光蝶旁的「旋轉稜鏡」讓金光轉向（單指滑動可 360° 自由轉視角）'
  },
  {
    id: 'awaken',
    text: '【喚醒浮島】再點 1 下稜鏡照亮花苞！過關後光盤會消散釋出空地、僅中央石柱發光'
  },
  {
    id: 'plant',
    text: '【免費植栽與限量】點「🟢 光球苔（免費 · 限2株）」種在草地（採滿會化光消失給精華，極低機率出隱藏版！）'
  },
  {
    id: 'recycle',
    text: '【採集回收工具】點下方「✂️ 採集」認識提前回收提煉 🌿 植萃精華（可半價播種或換禮品）'
  },
  {
    id: 'decorate',
    text: '【功能佈置小物】切到「🏮 佈置」放「暖光石燈」（提供全島加成，採小時制耐久）'
  },
  {
    id: 'deco_tools',
    text: '【修護與收回小物】點「🔧 修護」或「🧹 收回」認識小物耐久保養與退還微光功能'
  },
  {
    id: 'terraforming',
    text: '【山河地形造景】點「⛰️ 造景」認識高耗資山岳、靈峰、河流與跨河木橋規劃（後期打造專屬山水！）'
  },
  {
    id: 'gift_visitor',
    text: '【禮品商店與訪客】點「🎁 禮品」認識每日限購送禮，或直接點擊島上訪客互動領禮物與祝福'
  },
  {
    id: 'mood_weather',
    text: '【下拉選單：光影與八種氣候】展開右上「🌅 ▾」下拉選單，切換任一時段或 8 種氣候（各有專屬音樂與效果）'
  },
  {
    id: 'guide',
    text: '【生態圖鑑】點頂部「📖 圖鑑」查看各植物隱藏版、訪客喜好氣候與親密技能'
  },
  {
    id: 'wardrobe',
    text: '【旅人衣櫥】點頂部「🧥 衣櫥」查看小旅人服裝（與訪客互動或送禮有極低機率獲贈神祕換裝！）'
  },
  {
    id: 'photo_audio',
    text: '【觀景拍照與音效】點頂部「📷 拍照」拍純淨明信片，或點「🔊 音效」切換配樂開關'
  },
  {
    id: 'switch_island',
    text: '【下拉選單：探索浮島】展開左上「🏝️ ▾」下拉選單前往《晨霧草嶼》（有露珠時頂部會出現 ✨ 全島領取！）'
  }
];

const STARTER_OMITTED = [];
for (let x = 0; x < 7; x++) {
  for (let z = 0; z < 7; z++) {
    if (x === 0 || x === 6 || z === 0 || z === 6) {
      STARTER_OMITTED.push(`${x},${z}`);
    }
  }
}

export const ISLANDS = [
  {
    id: 'starter',
    name: '微光初嶼',
    subtitle: '新手島 · 單稜鏡入門與基礎導覽',
    unlockRequirement: null,
    mergeOffset: { ox: 0, oz: 0 },
    awakenReward: 14,
    plantCap: 4,
    decoCap: 2,
    gridSize: 7,
    awakePalette: {
      topA: 0xbad1b8,
      topB: 0xa9c3a8,
      side: 0xe3dcd0,
      under: 0xc0b9ad,
      accent: 0xf2d99b
    },
    sleepPalette: {
      topA: 0xcdd2d4,
      topB: 0xc3c9cc,
      side: 0xd8dadc,
      under: 0xb2b8bc
    },
    omittedTiles: STARTER_OMITTED,
    waterTiles: ['4,4'],
    pillars: [
      { x: 3, z: 3, height: 1.25, style: 'obelisk' }
    ],
    optics: [
      { id: 'src0', type: 'source', x: 2, z: 4, dir: 0, color: 'gold' },
      { id: 'p0_1', type: 'prism', x: 2, z: 2, dir: 3, solutionDir: 1 },
      { id: 'b0_1', type: 'bud', x: 4, z: 2, requireColor: 'gold' }
    ],
    hintText: '點擊唯一的旋轉稜鏡 2 下，讓金光向右照亮花苞！',
    awakeText: '新手島已甦醒！可播種、擺小物，或前往第 2 島《晨霧草嶼》。',
    awakePoem: '「輕輕一轉，第一束暖光便喚醒了掌心中的小小浮島。」'
  },
  {
    id: 'mist',
    name: '晨霧草嶼',
    subtitle: '第 2 島 · 繞石折射與棲息花園',
    unlockRequirement: 'starter',
    mergeOffset: { ox: 6, oz: 0 },
    awakenReward: 16,
    plantCap: 5,
    decoCap: 3,
    gridSize: 7,
    awakePalette: {
      topA: 0xaec6b1,
      topB: 0x9bb7a0,
      side: 0xd9d2c5,
      under: 0xb6afa3,
      accent: 0xe9cf96
    },
    sleepPalette: {
      topA: 0xc9ced1,
      topB: 0xbec4c8,
      side: 0xd4d6d8,
      under: 0xaeb4b8
    },
    omittedTiles: ['0,0', '6,0', '0,6', '6,6'],
    waterTiles: ['5,4', '5,5'],
    pillars: [
      { x: 3, z: 3, height: 1.55, style: 'obelisk' }
    ],
    optics: [
      { id: 'src1', type: 'source', x: 1, z: 3, dir: 1, color: 'gold' },
      { id: 'p1', type: 'prism', x: 2, z: 3, dir: 2, solutionDir: 0 },
      { id: 'p2', type: 'prism', x: 2, z: 1, dir: 3, solutionDir: 1 },
      { id: 'p3', type: 'prism', x: 5, z: 1, dir: 1, solutionDir: 2 },
      { id: 'b1', type: 'bud', x: 5, z: 3, requireColor: 'gold' }
    ],
    hintText: '轉動 3 座稜鏡繞過中央石碑，照亮東側花苞。',
    awakeText: '已甦醒，可播種植栽與擺放功能小物。',
    awakePoem: '「第一道光繞過靜默的石碑，青草便在雲海之上悄悄醒來。」'
  },
  {
    id: 'amber',
    name: '暮光砂嶼',
    subtitle: '第 3 島 · 分光水晶與雙苞共鳴',
    unlockRequirement: 'mist',
    mergeOffset: { ox: 0, oz: 6 },
    awakenReward: 18,
    plantCap: 5,
    decoCap: 3,
    gridSize: 7,
    awakePalette: {
      topA: 0xdfb99c,
      topB: 0xd4aa8d,
      side: 0xe6d4c3,
      under: 0xb99d8b,
      accent: 0xf0be7d
    },
    sleepPalette: {
      topA: 0xcbc7c4,
      topB: 0xc0bcb9,
      side: 0xd6d2ce,
      under: 0xafa9a5
    },
    omittedTiles: ['0,0', '6,0', '0,6', '6,6', '0,5', '6,5'],
    waterTiles: ['1,5', '2,5'],
    pillars: [
      { x: 3, z: 2, height: 1.45, style: 'arch' },
      { x: 2, z: 2, height: 1.05, style: 'stone' },
      { x: 4, z: 2, height: 1.05, style: 'stone' }
    ],
    optics: [
      { id: 'src2', type: 'source', x: 3, z: 5, dir: 0, color: 'gold' },
      { id: 's1', type: 'splitter', x: 3, z: 3, dir: 0, solutionDir: 1 },
      { id: 'p2_1', type: 'prism', x: 1, z: 3, dir: 3, solutionDir: 0 },
      { id: 'p2_2', type: 'prism', x: 5, z: 3, dir: 1, solutionDir: 0 },
      { id: 'p2_3', type: 'prism', x: 5, z: 1, dir: 0, solutionDir: 3 },
      { id: 'b2_1', type: 'bud', x: 1, z: 1, requireColor: 'gold' },
      { id: 'b2_2', type: 'bud', x: 3, z: 1, requireColor: 'gold' }
    ],
    hintText: '用分光水晶分流，同時點亮兩朵花苞。',
    awakeText: '已甦醒，適合擺放暖燈與帳棚迎接星尾狐。',
    awakePoem: '「一束光分成兩道溫柔的路，原來彼此照亮從不減損半分光芒。」'
  },
  {
    id: 'starlight',
    name: '星垂水嶼',
    subtitle: '第 4 島 · 月光風鈴與雙光譜',
    unlockRequirement: 'amber',
    mergeOffset: { ox: -6, oz: 0 },
    awakenReward: 22,
    plantCap: 6,
    decoCap: 4,
    gridSize: 7,
    awakePalette: {
      topA: 0x97b3bd,
      topB: 0x86a3b0,
      side: 0xcdd8df,
      under: 0x7b8f9e,
      accent: 0x9be2ff
    },
    sleepPalette: {
      topA: 0xc2c8d1,
      topB: 0xb6bec8,
      side: 0xcfd4dc,
      under: 0x9ba4b2
    },
    omittedTiles: ['0,0', '6,0', '0,6', '6,6', '0,1', '6,1'],
    waterTiles: ['2,5', '4,2'],
    pillars: [
      { x: 4, z: 3, height: 1.5, style: 'obelisk' }
    ],
    optics: [
      { id: 'src3', type: 'source', x: 1, z: 3, dir: 1, color: 'gold' },
      { id: 's3_1', type: 'splitter', x: 3, z: 3, dir: 1, solutionDir: 0 },
      { id: 'p3_1', type: 'prism', x: 3, z: 1, dir: 0, solutionDir: 1 },
      { id: 'f3_1', type: 'filter', x: 3, z: 4, tintColor: 'moon' },
      { id: 'p3_2', type: 'prism', x: 3, z: 5, dir: 2, solutionDir: 1 },
      { id: 'p3_3', type: 'prism', x: 5, z: 5, dir: 1, solutionDir: 0 },
      { id: 'b3_1', type: 'bud', x: 5, z: 1, requireColor: 'gold' },
      { id: 'b3_2', type: 'bud', x: 5, z: 3, requireColor: 'moon' }
    ],
    hintText: '一路金光照金苞，另一路穿過藍門照月苞。',
    awakeText: '已甦醒，新浮島《極光冰嶼》已開放。',
    awakePoem: '「金光穿過風鈴化作清澈月色，整片雲海都輕輕哼起了歌。」'
  },
  {
    id: 'aurora',
    name: '極光冰嶼',
    subtitle: '第 5 島 · 極光紫與月色雙濾鏡',
    unlockRequirement: 'starlight',
    mergeOffset: { ox: 0, oz: -6 },
    awakenReward: 26,
    plantCap: 6,
    decoCap: 4,
    gridSize: 7,
    awakePalette: {
      topA: 0xb7d9d8,
      topB: 0xa4cbcd,
      side: 0xe3eef2,
      under: 0x8ea9ba,
      accent: 0xd4a8ff
    },
    sleepPalette: {
      topA: 0xc5cdd2,
      topB: 0xb9c2c9,
      side: 0xd6dce0,
      under: 0x9aa6b0
    },
    omittedTiles: ['0,0', '6,0', '0,6', '6,6'],
    waterTiles: ['2,2', '4,2'],
    pillars: [
      { x: 3, z: 3, height: 1.58, style: 'obelisk' }
    ],
    optics: [
      { id: 'src4', type: 'source', x: 3, z: 5, dir: 0, color: 'gold' },
      { id: 's4_1', type: 'splitter', x: 3, z: 4, dir: 0, solutionDir: 1 },
      { id: 'f4_a', type: 'filter', x: 2, z: 4, tintColor: 'aurora', axis: 'x' },
      { id: 'p4_1', type: 'prism', x: 1, z: 4, dir: 3, solutionDir: 0 },
      { id: 'p4_2', type: 'prism', x: 1, z: 1, dir: 0, solutionDir: 1 },
      { id: 'b4_1', type: 'bud', x: 3, z: 1, requireColor: 'aurora' },
      { id: 'f4_m', type: 'filter', x: 4, z: 4, tintColor: 'moon', axis: 'x' },
      { id: 'p4_3', type: 'prism', x: 5, z: 4, dir: 1, solutionDir: 0 },
      { id: 'b4_2', type: 'bud', x: 5, z: 2, requireColor: 'moon' }
    ],
    hintText: '分光後分別穿過紫門與藍門照亮雙苞。',
    awakeText: '已甦醒，新浮島《花影雲嶼》已開放。',
    awakePoem: '「極光落進冰湖的瞬間，連飄雪都放慢了墜落的腳步。」'
  },
  {
    id: 'blossom',
    name: '花影雲嶼',
    subtitle: '第 6 島 · 雙分光 × 三光譜大共鳴',
    unlockRequirement: 'aurora',
    mergeOffset: { ox: 6, oz: 6 },
    awakenReward: 30,
    plantCap: 6,
    decoCap: 4,
    gridSize: 7,
    awakePalette: {
      topA: 0xecc9cd,
      topB: 0xe2b7be,
      side: 0xf4ebe5,
      under: 0xc29fa6,
      accent: 0xffd584
    },
    sleepPalette: {
      topA: 0xcfc9cb,
      topB: 0xc3bdc0,
      side: 0xdcd6d8,
      under: 0xafa7aa
    },
    omittedTiles: ['0,0', '6,0', '0,6', '6,6'],
    waterTiles: ['2,5', '4,5'],
    pillars: [
      { x: 3, z: 2, height: 1.48, style: 'arch' }
    ],
    optics: [
      { id: 'src5', type: 'source', x: 3, z: 5, dir: 0, color: 'gold' },
      { id: 's5_1', type: 'splitter', x: 3, z: 3, dir: 0, solutionDir: 1 },
      { id: 's5_2', type: 'splitter', x: 1, z: 3, dir: 1, solutionDir: 0 },
      { id: 'b5_1', type: 'bud', x: 1, z: 5, requireColor: 'gold' },
      { id: 'f5_a', type: 'filter', x: 1, z: 2, tintColor: 'aurora' },
      { id: 'p5_1', type: 'prism', x: 1, z: 1, dir: 0, solutionDir: 1 },
      { id: 'b5_2', type: 'bud', x: 3, z: 1, requireColor: 'aurora' },
      { id: 'p5_2', type: 'prism', x: 5, z: 3, dir: 2, solutionDir: 0 },
      { id: 'f5_m', type: 'filter', x: 5, z: 2, tintColor: 'moon' },
      { id: 'b5_3', type: 'bud', x: 5, z: 1, requireColor: 'moon' }
    ],
    hintText: '運用雙分光水晶，同時喚醒金、紫、藍三苞。',
    awakeText: '已併入九宮家園，解鎖第 7 島《竹霧溪嶼》！',
    awakePoem: '「金光、月色與極光在花影間重逢，所有的等待都開成了溫柔。」'
  },
  {
    id: 'bamboo',
    name: '竹霧溪嶼',
    subtitle: '第 7 島 · 青竹月藍雙苞共鳴',
    unlockRequirement: 'blossom',
    mergeOffset: { ox: -6, oz: 6 },
    awakenReward: 34,
    plantCap: 7,
    decoCap: 4,
    gridSize: 7,
    awakePalette: {
      topA: 0x9ec2a8,
      topB: 0x8db599,
      side: 0xd9e0d5,
      under: 0x92a898,
      accent: 0xb9f2c8
    },
    sleepPalette: {
      topA: 0xc4ccc7,
      topB: 0xb8c2bc,
      side: 0xd2d8d4,
      under: 0xa1aba5
    },
    omittedTiles: ['0,0', '6,0', '0,6', '6,6'],
    waterTiles: ['2,4', '2,5'],
    pillars: [
      { x: 3, z: 3, height: 1.5, style: 'obelisk' }
    ],
    optics: [
      { id: 'src6', type: 'source', x: 1, z: 5, dir: 0, color: 'gold' },
      { id: 'p6_1', type: 'prism', x: 1, z: 2, dir: 3, solutionDir: 1 },
      { id: 'f6_m', type: 'filter', x: 3, z: 2, tintColor: 'moon', axis: 'x' },
      { id: 's6_1', type: 'splitter', x: 5, z: 2, dir: 1, solutionDir: 0 },
      { id: 'b6_1', type: 'bud', x: 5, z: 1, requireColor: 'moon' },
      { id: 'p6_2', type: 'prism', x: 5, z: 5, dir: 2, solutionDir: 3 },
      { id: 'b6_2', type: 'bud', x: 3, z: 5, requireColor: 'moon' }
    ],
    hintText: '穿過月光藍門後分光，同時點亮南北兩朵月苞。',
    awakeText: '已併入西南角！解鎖第 8 島《珊瑚月嶼》。',
    awakePoem: '「清溪穿過翠竹微霧，連風聲都變得清澈而悠長。」'
  },
  {
    id: 'coral',
    name: '珊瑚月嶼',
    subtitle: '第 8 島 · 珊瑚雙翼與極光弧門',
    unlockRequirement: 'bamboo',
    mergeOffset: { ox: -6, oz: -6 },
    awakenReward: 38,
    plantCap: 7,
    decoCap: 5,
    gridSize: 7,
    awakePalette: {
      topA: 0xe6b8ad,
      topB: 0xdca79b,
      side: 0xf0ddd5,
      under: 0xb8968f,
      accent: 0xffc7b5
    },
    sleepPalette: {
      topA: 0xcfc7c5,
      topB: 0xc3bab8,
      side: 0xdcd4d2,
      under: 0xaca3a1
    },
    omittedTiles: ['0,0', '6,0', '0,6', '6,6'],
    waterTiles: ['4,2', '4,3'],
    pillars: [
      { x: 3, z: 3, height: 1.5, style: 'arch' }
    ],
    optics: [
      { id: 'src7', type: 'source', x: 3, z: 5, dir: 0, color: 'gold' },
      { id: 's7_1', type: 'splitter', x: 3, z: 4, dir: 0, solutionDir: 1 },
      { id: 'p7_1', type: 'prism', x: 1, z: 4, dir: 2, solutionDir: 0 },
      { id: 'f7_a', type: 'filter', x: 1, z: 3, tintColor: 'aurora' },
      { id: 'p7_2', type: 'prism', x: 1, z: 1, dir: 3, solutionDir: 1 },
      { id: 'b7_1', type: 'bud', x: 3, z: 1, requireColor: 'aurora' },
      { id: 'p7_3', type: 'prism', x: 5, z: 4, dir: 1, solutionDir: 0 },
      { id: 'b7_2', type: 'bud', x: 5, z: 1, requireColor: 'gold' }
    ],
    hintText: '左右分流：西翼穿過極光紫門，東翼直照金苞。',
    awakeText: '已併入西北角！最終拼圖《穹頂星嶼》已解鎖。',
    awakePoem: '「暖粉珊瑚映著星潮，為九宮雲海添上一抹潮汐柔光。」'
  },
  {
    id: 'celestia',
    name: '穹頂星嶼',
    subtitle: '第 9 島 · 九宮方洲壓軸三光譜',
    unlockRequirement: 'coral',
    mergeOffset: { ox: 6, oz: -6 },
    awakenReward: 48,
    plantCap: 8,
    decoCap: 5,
    gridSize: 7,
    awakePalette: {
      topA: 0xb7bad6,
      topB: 0xa6aac9,
      side: 0xe2e4f0,
      under: 0x898da8,
      accent: 0xffe49e
    },
    sleepPalette: {
      topA: 0xc5c6d1,
      topB: 0xb8bac7,
      side: 0xd5d6e0,
      under: 0x9b9da8
    },
    omittedTiles: ['0,0', '6,0', '0,6', '6,6'],
    waterTiles: ['1,1', '1,5'],
    pillars: [
      { x: 3, z: 3, height: 1.65, style: 'obelisk' }
    ],
    optics: [
      { id: 'src8', type: 'source', x: 1, z: 3, dir: 1, color: 'gold' },
      { id: 's8_1', type: 'splitter', x: 2, z: 3, dir: 1, solutionDir: 0 },
      { id: 'p8_1', type: 'prism', x: 2, z: 1, dir: 3, solutionDir: 1 },
      { id: 'f8_a', type: 'filter', x: 3, z: 1, tintColor: 'aurora', axis: 'x' },
      { id: 'b8_1', type: 'bud', x: 5, z: 1, requireColor: 'aurora' },
      { id: 'p8_2', type: 'prism', x: 2, z: 5, dir: 2, solutionDir: 1 },
      { id: 'p8_3', type: 'prism', x: 4, z: 5, dir: 2, solutionDir: 0 },
      { id: 's8_2', type: 'splitter', x: 4, z: 4, dir: 0, solutionDir: 1 },
      { id: 'b8_2', type: 'bud', x: 3, z: 4, requireColor: 'gold' },
      { id: 'p8_4', type: 'prism', x: 5, z: 4, dir: 1, solutionDir: 0 },
      { id: 'f8_m', type: 'filter', x: 5, z: 3, tintColor: 'moon' },
      { id: 'b8_3', type: 'bud', x: 5, z: 2, requireColor: 'moon' }
    ],
    hintText: '巧用雙分光，同時點亮紫、金、藍三朵花苞完成九宮正方形！',
    awakeText: '🎉 九座浮島合體成完美正方形《光嶼九宮聖洲》！盡情規劃你的山水家園吧！',
    awakePoem: '「九座星嶼於雲海歸一成方，山岳與長河皆隨旅人的心意生長。」'
  }
];

export const BEAM_COLORS = {
  gold: {
    hex: 0xffd98a,
    core: 0xfff8de,
    glow: '#ffd98a'
  },
  moon: {
    hex: 0x8fe6ff,
    core: 0xe6fbff,
    glow: '#8fe6ff'
  },
  aurora: {
    hex: 0xd6a6ff,
    core: 0xf7ebff,
    glow: '#d6a6ff'
  }
};
