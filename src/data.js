// 《光嶼微瀾》v2.4 核心資料：
// 8 種氣候（含正向與負面取捨效果）、採收次數壽命、小時制小物耐久、訪客喜好天氣、免費初始植栽與旅人衣櫥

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
    poem: '八瓣晶透月蓮於星夜綻放，滿開或謝幕歸土可提煉雙倍「🌿 植萃精華」。'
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
    mergeOffset: { ox: 7, oz: 7 },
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
    awakeText: '六座浮島全數甦醒，收集隱藏要素與全部旅人服裝吧！',
    awakePoem: '「金光、月色與極光在花影間重逢，所有的等待都開成了溫柔。」'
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
