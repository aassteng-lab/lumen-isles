// 《光嶼微瀾》v4.0 遊戲狀態引擎：
// 9 島九宮正方形合體擴容、山岳河流高耗資造景規劃、8 種植栽(全含隱藏變異)、9 件小物、10 位訪客與 11 套服裝

import { ISLANDS, PLANTS, DECORATIONS, TERRAINS, GIFTS, BOND_LEVELS, OUTFITS, VISITORS, WEATHERS, TUTORIAL_STEPS } from './data.js';

const SAVE_KEY = 'lumen_isles_save_v1';
export const UPKEEP_INTERVAL_MS = 35000;
const ROSTER_REFRESH_MS = 120000; // 每 2 分鐘或氣候變化時溫柔輪替 2~3 位訪客

function createDefaultIslandState(islandDef) {
  const opticsDirs = {};
  for (const opt of islandDef.optics) {
    if (opt.type === 'prism' || opt.type === 'splitter') {
      opticsDirs[opt.id] = opt.dir;
    }
  }
  return {
    unlocked: islandDef.unlockRequirement === null,
    awakened: false,
    opticsDirs,
    plants: {},
    decorations: {}
  };
}

export class GameState {
  constructor() {
    this.lumen = 16;
    this.essence = 0;
    this.currentIslandId = 'starter';
    this.mood = 'morning';
    this.weather = 'clear';
    this.autoCycle = true;
    this.discoveredPlants = [];
    this.discoveredPlantVariants = []; // 已發現的隱藏異色植栽 ID（對應 5 種植物）
    this.discoveredVisitors = [];
    this.unlockedSecrets = [];
    this.unlockedOutfits = ['default'];
    this.equippedOutfit = 'default';
    this.giftDailyLog = { date: this._getTodayKey(), counts: {} };
    this.visitorCooldowns = {};
    this.visitorBondExp = {};
    this.visitorDepartedUntil = {};
    this.islandVisitorRoster = {}; // islandId -> { ids: string[], weather: string, refreshedAt: number }
    this.lastUpkeepAt = Date.now();
    this.blessingUntil = 0;
    this.blessingLabel = '';
    this.tutorialStep = 0;
    this.tutorialDone = false;
    this.terrainEdits = {}; // "gx,gz" -> 'hill' | 'peak' | 'river' | 'bridge'
    this.islands = {};
    this.lastActiveAt = Date.now();
    this.lastTickAt = Date.now();
    this.offlineGift = 0;
    this.offlineDays = 0;

    for (const def of ISLANDS) {
      this.islands[def.id] = createDefaultIslandState(def);
    }

    this.load();
  }

  getIslandDef(id = this.currentIslandId) {
    return ISLANDS.find((i) => i.id === id) || ISLANDS[0];
  }

  getIslandState(id = this.currentIslandId) {
    return this.islands[id];
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved.lumen === 'number') this.lumen = saved.lumen;
      if (typeof saved.essence === 'number') this.essence = saved.essence;
      if (saved.currentIslandId && this.islands[saved.currentIslandId]) {
        this.currentIslandId = saved.currentIslandId;
      }
      if (saved.mood) this.mood = saved.mood;
      if (saved.weather && WEATHERS[saved.weather]) {
        this.weather = saved.weather;
      } else if (saved.rain) {
        this.weather = 'rain';
      }
      if (typeof saved.autoCycle === 'boolean') this.autoCycle = saved.autoCycle;
      if (Array.isArray(saved.discoveredPlants)) this.discoveredPlants = saved.discoveredPlants;
      if (Array.isArray(saved.discoveredPlantVariants)) this.discoveredPlantVariants = saved.discoveredPlantVariants;
      if (Array.isArray(saved.discoveredVisitors)) this.discoveredVisitors = saved.discoveredVisitors;
      if (Array.isArray(saved.unlockedSecrets)) this.unlockedSecrets = saved.unlockedSecrets;
      if (Array.isArray(saved.unlockedOutfits) && saved.unlockedOutfits.length > 0) {
        this.unlockedOutfits = Array.from(new Set(['default', ...saved.unlockedOutfits]));
      }
      if (saved.equippedOutfit && this.unlockedOutfits.includes(saved.equippedOutfit)) {
        this.equippedOutfit = saved.equippedOutfit;
      }
      if (saved.giftDailyLog && typeof saved.giftDailyLog === 'object') {
        if (saved.giftDailyLog.date === this._getTodayKey() && saved.giftDailyLog.counts) {
          this.giftDailyLog = {
            date: saved.giftDailyLog.date,
            counts: { ...saved.giftDailyLog.counts }
          };
        }
      }
      if (saved.visitorCooldowns && typeof saved.visitorCooldowns === 'object') {
        this.visitorCooldowns = saved.visitorCooldowns;
      }
      if (saved.visitorBondExp && typeof saved.visitorBondExp === 'object') {
        this.visitorBondExp = saved.visitorBondExp;
      } else if (saved.visitorInteractions && typeof saved.visitorInteractions === 'object') {
        this.visitorBondExp = { ...saved.visitorInteractions };
      }
      if (typeof saved.tutorialStep === 'number') {
        this.tutorialStep = Math.min(saved.tutorialStep, TUTORIAL_STEPS.length - 1);
      }
      if (typeof saved.tutorialDone === 'boolean') this.tutorialDone = saved.tutorialDone;
      if (saved.terrainEdits && typeof saved.terrainEdits === 'object') {
        this.terrainEdits = { ...saved.terrainEdits };
      }

      if (saved.islands) {
        for (const def of ISLANDS) {
          const s = saved.islands[def.id];
          if (s) {
            const normalizedPlants = {};
            for (const [k, p] of Object.entries(s.plants || {})) {
              const pDef = PLANTS.find((x) => x.id === p.plantId);
              const maxH = pDef?.maxHarvests || 8;
              const fallbackAge = pDef ? Math.max(0, (Date.now() - (p.plantedAt || Date.now())) / 1000) : 0;
              const harvestsLeft =
                typeof p.harvestsLeft === 'number' ? Math.max(0, Math.min(maxH, p.harvestsLeft)) : maxH;
              // v2.6：植物不枯萎，舊存檔中已耗盡次數的植栽直接化光消失並自動發放精華
              if (p.withered || harvestsLeft <= 0) {
                this.essence += (pDef?.recycleEssenceFull || 1) + (p.variant ? 1 : 0);
                continue;
              }
              normalizedPlants[k] = {
                plantId: p.plantId,
                variant: Boolean(p.variant),
                plantedAt: p.plantedAt || Date.now(),
                growthSec: typeof p.growthSec === 'number' ? p.growthSec : fallbackAge,
                harvestsLeft,
                withered: false,
                stage: Math.min(3, typeof p.stage === 'number' ? p.stage : 0),
                dewReady: Boolean(p.dewReady),
                dewProgressSec: typeof p.dewProgressSec === 'number' ? p.dewProgressSec : 0
              };
            }

            const normalizedDecos = {};
            for (const [k, d] of Object.entries(s.decorations || {})) {
              const dDef = DECORATIONS.find((x) => x.id === d.decoId);
              const maxDur = dDef?.durabilitySeconds || 6 * 3600;
              // 舊版分鐘制存檔（<= 2000s 且未損壞）自動平滑升級為新版小時制耐久
              let dur = typeof d.durabilitySec === 'number' ? d.durabilitySec : maxDur;
              if (!d.worn && dur <= 2000 && maxDur >= 6 * 3600) {
                dur = maxDur;
              }
              normalizedDecos[k] = {
                decoId: d.decoId,
                placedAt: d.placedAt || Date.now(),
                durabilitySec: Math.max(0, Math.min(maxDur, dur)),
                worn: Boolean(d.worn || dur <= 0)
              };
            }

            this.islands[def.id] = {
              unlocked: Boolean(s.unlocked || def.unlockRequirement === null),
              awakened: Boolean(s.awakened),
              opticsDirs: { ...this.islands[def.id].opticsDirs, ...(s.opticsDirs || {}) },
              plants: normalizedPlants,
              decorations: normalizedDecos
            };
          }
        }
        this.islands.starter.unlocked = true;
        for (const def of ISLANDS) {
          if (def.unlockRequirement && this.islands[def.unlockRequirement]?.awakened) {
            this.islands[def.id].unlocked = true;
          }
        }
        this._migrateAwakenedToSanctuary();
      }

      const now = Date.now();
      const elapsedSec = Math.max(0, (now - (saved.lastActiveAt || now)) / 1000);
      // 多日離線保護：不扣小物耐久、不讓植物枯萎、不扣訪客微光，僅溫和推進成長與凝露
      this.tickGrowth(now, Math.min(elapsedSec, 1200), true);

      if (elapsedSec >= 90) {
        let totalHealthy = 0;
        for (const id of Object.keys(this.islands)) {
          const plants = Object.values(this.islands[id].plants);
          const healthy = plants.filter((p) => !p.withered);
          totalHealthy += healthy.length;
          // 若離開超過 1 小時，確保每座有健康植物的島都至少有 1 顆現成露珠迎接歸來
          if (elapsedSec >= 3600 && healthy.length > 0 && !healthy.some((p) => p.dewReady)) {
            healthy[0].dewReady = true;
          }
        }
        const days = Math.floor(elapsedSec / 86400);
        this.offlineDays = days;
        if (totalHealthy > 0 || days >= 1) {
          const baseGift = Math.floor((elapsedSec / 220) * Math.max(1, totalHealthy));
          const bonus = Math.min(32, Math.max(days >= 1 ? 8 : 2, baseGift));
          this.lumen += bonus;
          this.offlineGift = bonus;
        }
      }
      this.lastActiveAt = now;
      this.lastTickAt = now;
      this.lastUpkeepAt = now;
      this.checkSecretUnlocks('load');
    } catch {
      // 忽略損壞存檔
    }
  }

  save() {
    this.lastActiveAt = Date.now();
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          lumen: this.lumen,
          essence: this.essence,
          currentIslandId: this.currentIslandId,
          mood: this.mood,
          weather: this.weather,
          autoCycle: this.autoCycle,
          discoveredPlants: this.discoveredPlants,
          discoveredPlantVariants: this.discoveredPlantVariants,
          discoveredVisitors: this.discoveredVisitors,
          unlockedSecrets: this.unlockedSecrets,
          unlockedOutfits: this.unlockedOutfits,
          equippedOutfit: this.equippedOutfit,
          giftDailyLog: this.giftDailyLog,
          visitorCooldowns: this.visitorCooldowns,
          visitorBondExp: this.visitorBondExp,
          tutorialStep: this.tutorialStep,
          tutorialDone: this.tutorialDone,
          terrainEdits: this.terrainEdits,
          islands: this.islands,
          lastActiveAt: this.lastActiveAt
        })
      );
    } catch {
      // 忽略私密瀏覽限制
    }
  }

  // ==================== 主角衣櫥與低機率神祕服裝掉落 ====================

  getOutfitDef(id = this.equippedOutfit) {
    return OUTFITS.find((o) => o.id === id) || OUTFITS[0];
  }

  equipOutfit(outfitId) {
    if (!this.unlockedOutfits.includes(outfitId)) return false;
    this.equippedOutfit = outfitId;
    this.save();
    return true;
  }

  _rollMysteryOutfit(baseChance, visitorId) {
    const awakenedCount = this.getAwakenedIslandCount();
    const vDef = VISITORS.find((v) => v.id === visitorId);
    const hasLv3 = this.hasAnyVisitorAtLevel(3);
    const locked = OUTFITS.filter((o) => {
      if (this.unlockedOutfits.includes(o.id)) return false;
      if (o.id === 'cloud_monarch' && !hasLv3) return false;
      if (o.id === 'phoenix_mantle' && awakenedCount < 6 && !vDef?.secret) return false;
      return true;
    });
    if (locked.length === 0) return null;

    const favBonus = vDef && vDef.favoriteWeathers?.includes(this.weather) ? 0.025 : 0;
    const bond = this.getVisitorBondInfo(visitorId);
    const bondBonus = (bond.level - 1) * 0.015;
    // 嚴格保持低機率（約 5% ~ 17%），讓每次收到神祕服裝禮盒都充滿驚喜
    const finalProb = Math.min(0.17, baseChance + favBonus + bondBonus);

    if (Math.random() < finalProb) {
      const picked = locked[Math.floor(Math.random() * locked.length)];
      this.unlockedOutfits.push(picked.id);
      return picked;
    }
    return null;
  }

  // ==================== 隱藏要素解鎖判定 ====================

  isSecretUnlocked(id) {
    return this.unlockedSecrets.includes(id);
  }

  getAwakenedIslandCount() {
    return Object.values(this.islands).filter((i) => i.awakened).length;
  }

  hasAnyVisitorAtLevel(minLevel) {
    return VISITORS.some((v) => this.getVisitorBondInfo(v.id).level >= minLevel);
  }

  countVisitorsAtLevel(minLevel) {
    return VISITORS.filter((v) => this.getVisitorBondInfo(v.id).level >= minLevel).length;
  }

  checkSecretUnlocks(trigger = '') {
    const newly = [];

    if (
      !this.isSecretUnlocked('moonveil') &&
      (trigger === 'plant' || trigger === 'recycle') &&
      this.mood === 'night' &&
      this.weather === 'stardust'
    ) {
      this.unlockedSecrets.push('moonveil');
      newly.push({ kind: 'plant', item: PLANTS.find((p) => p.id === 'moonveil') });
    }

    if (
      !this.isSecretUnlocked('prism_tree') &&
      this.getAwakenedIslandCount() >= 6 &&
      this.discoveredPlantVariants.length >= 1
    ) {
      this.unlockedSecrets.push('prism_tree');
      newly.push({ kind: 'plant', item: PLANTS.find((p) => p.id === 'prism_tree') });
    }

    if (
      !this.isSecretUnlocked('orrery') &&
      this.getAwakenedIslandCount() >= 4 &&
      this.hasAnyVisitorAtLevel(2)
    ) {
      this.unlockedSecrets.push('orrery');
      newly.push({ kind: 'deco', item: DECORATIONS.find((d) => d.id === 'orrery') });
    }

    if (
      !this.isSecretUnlocked('sundial') &&
      (this.getAwakenedIslandCount() >= 9 || this.countVisitorsAtLevel(3) >= 2)
    ) {
      this.unlockedSecrets.push('sundial');
      newly.push({ kind: 'deco', item: DECORATIONS.find((d) => d.id === 'sundial') });
    }

    if (newly.length > 0) this.save();
    return newly;
  }

  // ==================== 訪客親密度系統 ====================

  getVisitorBondInfo(visitorId) {
    const exp = this.visitorBondExp[visitorId] || 0;
    const vDef = VISITORS.find((v) => v.id === visitorId);
    let tier = BOND_LEVELS[0];
    let nextTier = BOND_LEVELS[1];

    for (let i = 0; i < BOND_LEVELS.length; i++) {
      if (exp >= BOND_LEVELS[i].minExp) {
        tier = BOND_LEVELS[i];
        nextTier = BOND_LEVELS[i + 1] || null;
      }
    }

    const skillValue = vDef && vDef.bondTiers ? vDef.bondTiers[tier.level - 1] || 0 : 0;
    return {
      exp,
      level: tier.level,
      title: tier.title,
      giftBonus: tier.giftBonus,
      nextMinExp: nextTier ? nextTier.minExp : null,
      skillValue,
      skillName: vDef ? vDef.bondSkillName : ''
    };
  }

  _addVisitorBondExp(visitorId, amount) {
    const before = this.getVisitorBondInfo(visitorId);
    this.visitorBondExp[visitorId] = (this.visitorBondExp[visitorId] || 0) + amount;
    const after = this.getVisitorBondInfo(visitorId);
    return {
      before,
      after,
      leveledUp: after.level > before.level
    };
  }

  getBlessingDurationMs() {
    const dragonExtraSec = this.discoveredVisitors.includes('stardragon')
      ? this.getVisitorBondInfo('stardragon').skillValue
      : 0;
    return (30 + dragonExtraSec) * 1000;
  }

  // ==================== 隨機 2~3 位訪客輪替（依喜好天氣加權） ====================

  _getRawEligibleVisitorIds(islandId) {
    const ist = this.islands[islandId];
    if (!ist || !ist.awakened) return [];
    const plantEntries = Object.values(ist.plants || {}).filter((p) => !p.withered);
    const decoEntries = Object.values(ist.decorations || {}).filter((d) => !d.worn);
    const plantIds = new Set(plantEntries.map((p) => p.plantId));
    const decoIds = new Set(decoEntries.map((d) => d.decoId));
    const whaleMin = decoIds.has('tent') ? 2 : 3;
    const active = [];

    if (
      plantIds.has('reed') ||
      (plantEntries.length >= 1 && (this.mood === 'morning' || this.mood === 'day' || this.weather === 'gale'))
    ) {
      active.push('crane');
    }
    if (
      (plantIds.has('moss') && (this.mood === 'dusk' || this.mood === 'night' || this.weather === 'mist' || this.weather === 'snow')) ||
      (this.mood === 'night' && plantEntries.length >= 2)
    ) {
      active.push('deer');
    }
    if (plantIds.has('lotus') || this.weather === 'rain' || this.weather === 'storm') {
      active.push('jelly');
    }
    if (decoEntries.length >= 1 || plantEntries.length >= 2) {
      active.push('butterflies');
    }
    if (decoIds.has('lantern') || decoIds.has('tent') || plantIds.has('starbell')) {
      active.push('fox');
    }
    if (plantEntries.length >= whaleMin) {
      active.push('whale');
    }
    if ((plantIds.has('moonveil') || decoIds.has('orrery')) && (this.mood === 'dusk' || this.mood === 'night')) {
      active.push('stardragon');
    }
    if (decoIds.has('pagoda') || plantIds.has('bamboo_sprout') || (this.mood === 'night' && decoEntries.length >= 2)) {
      active.push('owl');
    }
    const hasRiverTerrain = Object.values(this.terrainEdits || {}).some((t) => t === 'river' || t === 'bridge');
    if (decoIds.has('fountain') || hasRiverTerrain || (plantIds.has('lotus') && this.weather === 'rain')) {
      active.push('koi');
    }
    if (this.getAwakenedIslandCount() >= 6 && (plantIds.has('prism_tree') || decoIds.has('sundial'))) {
      active.push('phoenix');
    }
    return active;
  }

  _weightedSampleVisitors(candidates, targetCount) {
    const pool = candidates.map((id) => {
      const vDef = VISITORS.find((v) => v.id === id);
      let weight = 1.2;
      if (vDef?.favoriteWeathers?.includes(this.weather)) weight += 3.2;
      if (vDef?.secret) weight += 2.6;
      return { id, weight };
    });

    const picked = [];
    while (picked.length < targetCount && pool.length > 0) {
      const totalW = pool.reduce((sum, item) => sum + item.weight, 0);
      let r = Math.random() * totalW;
      let chosenIdx = 0;
      for (let i = 0; i < pool.length; i++) {
        r -= pool[i].weight;
        if (r <= 0) {
          chosenIdx = i;
          break;
        }
      }
      picked.push(pool[chosenIdx].id);
      pool.splice(chosenIdx, 1);
    }
    return picked;
  }

  forceRefreshVisitorRoster(islandId = this.currentIslandId) {
    delete this.islandVisitorRoster[islandId];
  }

  getActiveVisitorIds(islandId = this.currentIslandId, now = Date.now()) {
    const eligible = this._getRawEligibleVisitorIds(islandId).filter((id) => {
      const restUntil = this.visitorDepartedUntil[id] || 0;
      if (restUntil <= now) {
        if (restUntil > 0) delete this.visitorDepartedUntil[id];
        return true;
      }
      return false;
    });

    if (eligible.length === 0) {
      delete this.islandVisitorRoster[islandId];
      return [];
    }

    const existing = this.islandVisitorRoster[islandId];
    const expired = !existing || now - existing.refreshedAt >= ROSTER_REFRESH_MS || existing.weather !== this.weather;

    if (!expired) {
      const stillValid = existing.ids.filter((id) => eligible.includes(id));
      // 若場上訪客仍有 2 位以上（或已涵蓋全部合格訪客），維持穩定不亂跳
      if (stillValid.length >= Math.min(2, eligible.length)) {
        existing.ids = stillValid;
        return stillValid;
      }
    }

    // 每座島隨機輪替出現 2~3 種訪客（合格不足 2 種時顯示全部合格訪客）
    const desiredCount = eligible.length <= 2 ? eligible.length : Math.random() < 0.55 ? 2 : 3;
    const picked = this._weightedSampleVisitors(eligible, desiredCount);
    this.islandVisitorRoster[islandId] = {
      ids: picked,
      weather: this.weather,
      refreshedAt: now
    };
    return picked;
  }

  // ==================== 島嶼上限、小物耐久有效加成與八氣候增益 ====================

  isBlessingActive(now = Date.now()) {
    return this.blessingUntil > now;
  }

  getBlessingRemainingSec(now = Date.now()) {
    return Math.max(0, Math.ceil((this.blessingUntil - now) / 1000));
  }

  getDecoCountByType(islandId, decoId) {
    const decos = Object.values(this.islands[islandId]?.decorations || {});
    return decos.filter((d) => d.decoId === decoId).length;
  }

  getActiveDecoCountByType(islandId, decoId) {
    const decos = Object.values(this.islands[islandId]?.decorations || {});
    return decos.filter((d) => d.decoId === decoId && !d.worn).length;
  }

  getPlantCountByType(islandId, plantId) {
    const plants = Object.values(this.islands[islandId]?.plants || {});
    return plants.filter((p) => p.plantId === plantId).length;
  }

  getDecoDurabilityPct(entry) {
    const def = DECORATIONS.find((d) => d.id === entry?.decoId);
    if (!def) return 100;
    const max = def.durabilitySeconds || 6 * 3600;
    const cur = typeof entry.durabilitySec === 'number' ? entry.durabilitySec : max;
    return Math.max(0, Math.min(100, Math.round((cur / max) * 100)));
  }

  getDecoRemainingText(entry) {
    const def = DECORATIONS.find((d) => d.id === entry?.decoId);
    if (!def || entry.worn) return '待修護';
    const cur = typeof entry.durabilitySec === 'number' ? entry.durabilitySec : def.durabilitySeconds;
    if (cur >= 3600) {
      return `約 ${(cur / 3600).toFixed(1)} 小時`;
    }
    return `約 ${Math.max(1, Math.ceil(cur / 60))} 分`;
  }

  getTerrainStats() {
    let hills = 0;
    let peaks = 0;
    let rivers = 0;
    let bridges = 0;
    for (const kind of Object.values(this.terrainEdits || {})) {
      if (kind === 'hill') hills++;
      else if (kind === 'peak') peaks++;
      else if (kind === 'river') rivers++;
      else if (kind === 'bridge') bridges++;
    }
    return { hills, peaks, rivers, bridges, totalWaterways: rivers + bridges };
  }

  getIslandBonuses(islandId = this.currentIslandId, now = Date.now()) {
    const lanterns = this.getActiveDecoCountByType(islandId, 'lantern');
    const benches = this.getActiveDecoCountByType(islandId, 'bench');
    const chimes = this.getActiveDecoCountByType(islandId, 'chime');
    const cairns = this.getActiveDecoCountByType(islandId, 'cairn');
    const tents = this.getActiveDecoCountByType(islandId, 'tent');
    const orreries = this.getActiveDecoCountByType(islandId, 'orrery');
    const fountains = this.getActiveDecoCountByType(islandId, 'fountain');
    const pagodas = this.getActiveDecoCountByType(islandId, 'pagoda');
    const sundials = this.getActiveDecoCountByType(islandId, 'sundial');

    const tStats = this.isMergedSanctuary(islandId)
      ? this.getTerrainStats()
      : { hills: 0, peaks: 0, rivers: 0, bridges: 0, totalWaterways: 0 };

    const w = WEATHERS[this.weather] || WEATHERS.clear;
    const isNightOrDusk = this.mood === 'dusk' || this.mood === 'night';
    const blessed = this.isBlessingActive(now);

    const activeVisitors = this.getActiveVisitorIds(islandId, now);
    const craneBonus = activeVisitors.includes('crane') ? this.getVisitorBondInfo('crane').skillValue : 0;
    const deerBonus = activeVisitors.includes('deer') ? this.getVisitorBondInfo('deer').skillValue : 0;
    const jellyBonus = activeVisitors.includes('jelly') ? this.getVisitorBondInfo('jelly').skillValue : 0;
    const butterflyInfo = activeVisitors.includes('butterflies') ? this.getVisitorBondInfo('butterflies') : null;
    const butterflyRecycleBonus = butterflyInfo ? butterflyInfo.skillValue : 0;
    const butterflySeedlingEssence = Boolean(butterflyInfo && butterflyInfo.level >= 3);
    const foxInfo = activeVisitors.includes('fox') ? this.getVisitorBondInfo('fox') : null;
    const foxGiftBonus = foxInfo ? foxInfo.skillValue : 0;
    const foxEssenceBonus = foxInfo ? [0, 0.1, 0.2, 0.35][foxInfo.level - 1] || 0 : 0;
    const owlWearReduce = activeVisitors.includes('owl') ? this.getVisitorBondInfo('owl').skillValue : 0;
    const koiWaterBonus =
      activeVisitors.includes('koi') && (tStats.totalWaterways > 0 || fountains > 0)
        ? this.getVisitorBondInfo('koi').skillValue
        : 0;
    const phoenixVariantBonus = activeVisitors.includes('phoenix') ? this.getVisitorBondInfo('phoenix').skillValue : 0;

    const whaleInfo = this.getVisitorBondInfo('whale');
    const whaleGlobalBonus = this.discoveredVisitors.includes('whale') ? whaleInfo.skillValue : 0;

    const mountainYieldBonus = Math.min(0.45, tStats.hills * 0.03 + tStats.peaks * 0.05);
    const riverDewBonus = Math.min(0.4, tStats.totalWaterways * 0.04);

    const rawGrowth =
      w.growthMult +
      Math.min(0.6, lanterns * 0.2) +
      (lanterns > 0 && isNightOrDusk ? 0.1 : 0) +
      orreries * 0.15 +
      sundials * 0.2 +
      (blessed ? 0.2 : 0) +
      craneBonus;

    const rawYield =
      w.yieldMult +
      Math.min(0.45, chimes * 0.15) +
      orreries * 0.15 +
      sundials * 0.2 +
      mountainYieldBonus +
      koiWaterBonus +
      (blessed ? 0.25 : 0) +
      deerBonus +
      whaleGlobalBonus;

    const rawDewSpeed =
      (w.dewSpeedMult || 1.0) + Math.min(0.36, fountains * 0.18) + riverDewBonus + jellyBonus;

    let cdSec = benches > 0 ? 5040 : 7200;
    if (pagodas > 0) cdSec = Math.round(cdSec * 0.85);

    return {
      lanterns,
      benches,
      chimes,
      cairns,
      tents,
      orreries,
      fountains,
      pagodas,
      sundials,
      growthMult: Math.max(0.55, Math.min(2.6, rawGrowth)),
      yieldMult: Math.max(0.75, Math.min(2.6, rawYield)),
      dewSpeedMult: Math.max(0.75, Math.min(2.2, rawDewSpeed)),
      wearMult: Math.max(0.35, (w.wearMult || 1.0) * (1 - owlWearReduce)),
      saveHarvestChance: Math.min(0.5, (w.saveHarvestChance || 0) + (fountains > 0 ? 0.1 : 0)),
      variantBonus: (orreries > 0 ? 0.02 : 0) + (sundials > 0 ? 0.04 : 0) + phoenixVariantBonus,
      upkeepExtra: w.upkeepExtra || 0,
      recycleBonus: butterflyRecycleBonus,
      butterflySeedlingEssence,
      extraPlantCap: cairns + pagodas * 2 + tStats.peaks,
      extraDecoCap: pagodas,
      visitorCooldownSec: cdSec,
      visitorGiftBonus: (benches > 0 ? 1 : 0) + (tents > 0 ? 3 : 0) + foxGiftBonus + (w.giftBonus || 0),
      visitorEssenceBonus: (tents > 0 ? 0.22 : 0) + foxEssenceBonus
    };
  }

  _migrateAwakenedToSanctuary() {
    const home = this.islands.starter;
    if (!home) return;
    let migrated = false;
    for (const def of ISLANDS) {
      if (def.id === 'starter') continue;
      const ist = this.islands[def.id];
      if (!ist) continue;
      const ox = def.mergeOffset?.ox || 0;
      const oz = def.mergeOffset?.oz || 0;
      for (const [k, entry] of Object.entries(ist.plants || {})) {
        const [x, z] = k.split(',').map(Number);
        const gk = `${x + ox},${z + oz}`;
        if (!home.plants[gk] && !home.decorations[gk]) {
          home.plants[gk] = entry;
        }
        delete ist.plants[k];
        migrated = true;
      }
      for (const [k, entry] of Object.entries(ist.decorations || {})) {
        const [x, z] = k.split(',').map(Number);
        const gk = `${x + ox},${z + oz}`;
        if (!home.decorations[gk] && !home.plants[gk]) {
          home.decorations[gk] = entry;
        }
        delete ist.decorations[k];
        migrated = true;
      }
    }
    // 若先前停留在已併入家園的分島，自動切回合併後的主浮島
    if (this.currentIslandId !== 'starter' && this.islands[this.currentIslandId]?.awakened && home.awakened) {
      this.currentIslandId = 'starter';
      migrated = true;
    }
    if (migrated) this.save();
  }

  getMergedIslandDefs() {
    return ISLANDS.filter((d) => this.islands[d.id]?.awakened);
  }

  isMergedSanctuary(islandId = this.currentIslandId) {
    return islandId === 'starter' && Boolean(this.islands.starter?.awakened);
  }

  getSanctuaryDisplayName() {
    const count = this.getMergedIslandDefs().length;
    if (count >= ISLANDS.length) return `光嶼九宮聖洲 (${count}/${ISLANDS.length}方洲)`;
    if (count >= 2) return `光嶼家園 (${count}/${ISLANDS.length}島)`;
    return this.getIslandDef('starter').name;
  }

  getEffectiveDecoLimit(decoId, islandId = this.currentIslandId) {
    const deco = DECORATIONS.find((d) => d.id === decoId);
    if (!deco || !deco.maxPerIsland) return 99;
    // 隱藏裝置維持珍貴限額；一般佈置小物隨合併浮島數量擴大單類上限，方便玩家自由配置整座大島！
    if (deco.secret || !this.isMergedSanctuary(islandId)) return deco.maxPerIsland;
    const mergedCount = Math.max(1, this.getMergedIslandDefs().length);
    return deco.maxPerIsland * Math.ceil(mergedCount / 2);
  }

  getIslandCaps(islandId = this.currentIslandId) {
    const ist = this.getIslandState(islandId);
    const bonuses = this.getIslandBonuses(islandId);
    let basePlantCap = this.getIslandDef(islandId).plantCap || 5;
    let baseDecoCap = this.getIslandDef(islandId).decoCap || 3;

    // 合併後的主浮島《光嶼家園》疊加各島容量，並依合併數額外贈與大洲規劃配額！
    if (this.isMergedSanctuary(islandId)) {
      const merged = this.getMergedIslandDefs();
      const extraRegions = Math.max(0, merged.length - 1);
      basePlantCap = merged.reduce((sum, d) => sum + (d.plantCap || 4), 0) + extraRegions * 2;
      baseDecoCap = merged.reduce((sum, d) => sum + (d.decoCap || 2), 0) + extraRegions * 1;
    }

    return {
      plantCount: Object.keys(ist.plants || {}).length,
      plantCap: basePlantCap + (bonuses.extraPlantCap || 0),
      decoCount: Object.keys(ist.decorations || {}).length,
      decoCap: baseDecoCap + (bonuses.extraDecoCap || 0)
    };
  }

  // ==================== 全島嶼訪客微光供養 ====================

  getVisitorUpkeepDetail(currentIslandId = this.currentIslandId, now = Date.now()) {
    if (!this.tutorialDone) {
      return { total: 0, currentTotal: 0, bgTotal: 0, items: [] };
    }

    const w = WEATHERS[this.weather] || WEATHERS.clear;
    const weatherExtra = w.upkeepExtra || 0;
    const items = [];
    let currentTotal = 0;
    let bgTotal = 0;

    const curActive = this.getActiveVisitorIds(currentIslandId, now);
    for (const id of curActive) {
      const vDef = VISITORS.find((v) => v.id === id);
      if (!vDef) continue;
      const cost = Math.max(1, vDef.upkeepCost || 1);
      items.push({ id, vDef, cost, isCurrent: true });
      currentTotal += cost;
    }
    if (curActive.length > 0 && weatherExtra > 0) {
      currentTotal += weatherExtra;
    }

    for (const def of ISLANDS) {
      if (def.id === currentIslandId) continue;
      const ist = this.islands[def.id];
      if (!ist || !ist.awakened) continue;
      const bgActive = this.getActiveVisitorIds(def.id, now);
      if (bgActive.length === 0) continue;
      let rawBg = 0;
      for (const id of bgActive) {
        const vDef = VISITORS.find((v) => v.id === id);
        if (vDef) rawBg += vDef.upkeepCost || 1;
      }
      bgTotal += Math.max(1, Math.round(rawBg * 0.5));
    }

    return {
      total: currentTotal + bgTotal,
      currentTotal,
      bgTotal,
      items
    };
  }

  tickVisitorUpkeep(now = Date.now()) {
    if (!this.tutorialDone) {
      this.lastUpkeepAt = now;
      return null;
    }
    if (now - this.lastUpkeepAt < UPKEEP_INTERVAL_MS) return null;
    this.lastUpkeepAt = now;

    const detail = this.getVisitorUpkeepDetail(this.currentIslandId, now);
    if (detail.total <= 0) return null;

    if (this.lumen >= detail.total) {
      this.lumen -= detail.total;
      this.save();
      return { drained: detail.total, departed: null };
    }

    const needy = detail.items.filter((x) => x.cost > 0).sort((a, b) => b.cost - a.cost);
    if (needy.length > 0) {
      const leaving = needy[0];
      this.visitorDepartedUntil[leaving.id] = now + 45000;
      this.forceRefreshVisitorRoster(this.currentIslandId);
      this.save();
      return { drained: 0, departed: leaving.vDef };
    }

    if (this.lumen > 0) {
      const drained = this.lumen;
      this.lumen = 0;
      this.save();
      return { drained, departed: null };
    }
    return null;
  }

  // ==================== 8 種氣候自然輪替 ====================

  pickNextWeather(nextMood) {
    const poolByMood = {
      morning: ['mist', 'clear', 'sunbeam', 'rain', 'gale'],
      day: ['sunbeam', 'clear', 'gale', 'rain', 'storm'],
      dusk: ['clear', 'stardust', 'mist', 'storm', 'gale'],
      night: ['stardust', 'snow', 'mist', 'rain', 'storm']
    };
    const pool = [...(poolByMood[nextMood] || ['clear'])];
    if (this.currentIslandId === 'aurora') pool.push('snow', 'stardust');
    if (this.currentIslandId === 'starlight') pool.push('rain', 'stardust');
    if (this.currentIslandId === 'amber') pool.push('sunbeam', 'gale');
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // ==================== 新手導覽控制 ====================

  getCurrentTutorialStep() {
    if (this.tutorialDone) return null;
    return TUTORIAL_STEPS[this.tutorialStep] || null;
  }

  advanceTutorialIfOn(stepId) {
    if (this.tutorialDone) return false;
    const cur = TUTORIAL_STEPS[this.tutorialStep];
    if (!cur || cur.id !== stepId) return false;
    this.tutorialStep++;
    if (this.tutorialStep >= TUTORIAL_STEPS.length) {
      this.tutorialDone = true;
      this.lastUpkeepAt = Date.now();
    }
    this.save();
    return true;
  }

  skipTutorial() {
    this.tutorialDone = true;
    this.lastUpkeepAt = Date.now();
    this.save();
  }

  restartTutorial() {
    this.tutorialDone = false;
    this.tutorialStep = this.islands[this.currentIslandId]?.awakened ? 2 : 0;
    this.save();
  }

  // ==================== 機關與喚醒 ====================

  rotateOptic(islandId, opticId) {
    const ist = this.islands[islandId];
    if (!ist || ist.opticsDirs[opticId] === undefined) return 0;
    ist.opticsDirs[opticId] = (ist.opticsDirs[opticId] + 1) % 4;
    this.save();
    return ist.opticsDirs[opticId];
  }

  markIslandAwakened(islandId) {
    const ist = this.islands[islandId];
    if (!ist || ist.awakened) return false;
    const def = this.getIslandDef(islandId);
    const reward = def.awakenReward || 16;
    ist.awakened = true;
    this.lumen += reward;

    const unlockedNext = [];
    for (const d of ISLANDS) {
      if (d.unlockRequirement === islandId && !this.islands[d.id].unlocked) {
        this.islands[d.id].unlocked = true;
        unlockedNext.push(d);
      }
    }
    const secrets = this.checkSecretUnlocks('awaken');
    this.save();
    return { newlyAwakened: true, reward, unlockedNext, secrets };
  }

  // ==================== 播種與採集回收（初始光球苔永久免費） ====================

  getEffectivePlantCost(plantId) {
    const plant = PLANTS.find((p) => p.id === plantId);
    if (!plant) return { cost: 0, usedEssence: false };
    // 免費入門植栽永遠 0 微光，絕不浪費植萃精華
    if (plant.cost === 0 || plant.freeStarter) {
      return { cost: 0, usedEssence: false, baseCost: 0, isFree: true };
    }
    if (this.essence > 0) {
      return { cost: Math.max(1, Math.ceil(plant.cost * 0.5)), usedEssence: true, baseCost: plant.cost };
    }
    return { cost: plant.cost, usedEssence: false, baseCost: plant.cost };
  }

  canPlantAt(islandId, key, plantId) {
    const ist = this.islands[islandId];
    const plant = PLANTS.find((p) => p.id === plantId);
    if (!ist || !plant) return { ok: false, reason: '無效的植栽' };
    if (plant.secret && !this.isSecretUnlocked(plant.id)) {
      return { ok: false, reason: '尚未解鎖此隱藏植栽！' };
    }
    if (!ist.awakened) return { ok: false, reason: '請先喚醒這座浮島！' };
    if (this.isMergedSanctuary(islandId) && this.terrainEdits[key]) {
      return { ok: false, reason: '這塊地已規劃為山河造景，無法直接播種。' };
    }
    if (ist.plants[key]) return { ok: false, reason: '這塊草地已有植栽。' };
    if (ist.decorations[key]) return { ok: false, reason: '這塊地塊已擺放小物。' };

    const caps = this.getIslandCaps(islandId);
    if (caps.plantCount >= caps.plantCap) {
      return {
        ok: false,
        reason: `本島植栽已達上限 ${caps.plantCount}/${caps.plantCap}，可用「✂️ 採集」回收`
      };
    }

    if (plant.maxPerIsland) {
      const same = this.getPlantCountByType(islandId, plantId);
      if (same >= plant.maxPerIsland) {
        return { ok: false, reason: `${plant.name}每座浮島限種 ${plant.maxPerIsland} 株` };
      }
    }

    const pricing = this.getEffectivePlantCost(plantId);
    if (this.lumen < pricing.cost) {
      return { ok: false, reason: `微光不足（需要 ${pricing.cost} 微光；可先免費種植 🟢 光球苔！）` };
    }
    return { ok: true, plant, pricing };
  }

  plantAt(islandId, key, plantId) {
    const check = this.canPlantAt(islandId, key, plantId);
    if (!check.ok) return check;
    const now = Date.now();
    this.lumen -= check.pricing.cost;
    if (check.pricing.usedEssence) {
      this.essence = Math.max(0, this.essence - 1);
    }
    // 低機率（基礎 6%，星塵氣候 +2%、渾天儀/星晷/晨曦光鸞加成，上限 18%）觸發該植物的隱藏異色變種！
    const bonuses = this.getIslandBonuses(islandId);
    const variantChance = Math.min(
      0.18,
      0.06 + (this.weather === 'stardust' ? 0.02 : 0) + (bonuses.variantBonus || 0)
    );
    const isVariant = Math.random() < variantChance;

    this.islands[islandId].plants[key] = {
      plantId,
      variant: isVariant,
      plantedAt: now,
      growthSec: 0,
      harvestsLeft: check.plant.maxHarvests || 8,
      withered: false,
      stage: 0,
      dewReady: false,
      dewProgressSec: 0
    };
    let newlyDiscovered = false;
    if (!this.discoveredPlants.includes(plantId)) {
      this.discoveredPlants.push(plantId);
      newlyDiscovered = true;
    }
    let newlyDiscoveredVariant = false;
    if (isVariant && !this.discoveredPlantVariants.includes(plantId)) {
      this.discoveredPlantVariants.push(plantId);
      newlyDiscoveredVariant = true;
    }
    const secrets = this.checkSecretUnlocks('plant');
    this.save();
    return {
      ok: true,
      plant: check.plant,
      isVariant,
      newlyDiscoveredVariant,
      usedEssence: check.pricing.usedEssence,
      spent: check.pricing.cost,
      newlyDiscovered,
      secrets
    };
  }

  recyclePlantAt(islandId, key) {
    const ist = this.islands[islandId];
    const entry = ist?.plants?.[key];
    if (!entry) return null;
    const def = PLANTS.find((p) => p.id === entry.plantId);
    if (!def) return null;

    const bonuses = this.getIslandBonuses(islandId);
    let lumenGain = 0;
    let essenceGain = 0;

    if (def.freeStarter || def.cost === 0) {
      // 免費光球苔：未綻放回收不產資源（防洗錢），綻放／謝幕歸土可提煉精華與 2 微光（隱藏變種多 +1 精華）
      if (entry.withered || entry.stage >= 2) {
        lumenGain = entry.variant ? 4 : 2;
        essenceGain = entry.variant ? 2 : 1;
      }
    } else {
      let refundRate = 0.65;
      essenceGain = bonuses.butterflySeedlingEssence ? 1 : 0;
      if (entry.withered) {
        refundRate = 0.4;
        essenceGain = (def.recycleEssenceFull || 1) + (entry.variant ? 1 : 0);
      } else if (entry.stage === 2) {
        refundRate = 0.8;
        essenceGain = 1 + (entry.variant ? 1 : 0);
      } else if (entry.stage >= 3) {
        refundRate = 0.95;
        essenceGain = (def.recycleEssenceFull || 1) + (entry.variant ? 1 : 0);
      }
      lumenGain = Math.max(1, Math.round(def.cost * refundRate * (1 + bonuses.recycleBonus)));
    }

    if (entry.dewReady && !entry.withered) {
      const bonusStage = Math.min(def.stageBonusMax || 2, entry.stage);
      lumenGain += Math.max(1, Math.round((def.dewYield + bonusStage) * bonuses.yieldMult));
    }

    delete ist.plants[key];
    this.lumen += lumenGain;
    this.essence += essenceGain;
    const secrets = this.checkSecretUnlocks('recycle');
    this.save();
    return { plant: def, isVariant: Boolean(entry.variant), stage: entry.stage, withered: entry.withered, lumenGain, essenceGain, secrets };
  }

  // ==================== 功能小物擺放、小時耐久修護與收回 ====================

  canPlaceDecorationAt(islandId, key, decoId) {
    const ist = this.islands[islandId];
    const deco = DECORATIONS.find((d) => d.id === decoId);
    if (!ist || !deco) return { ok: false, reason: '無效的佈置小物' };
    if (deco.secret && !this.isSecretUnlocked(deco.id)) {
      return { ok: false, reason: '尚未解鎖此隱藏裝置！' };
    }
    if (!ist.awakened) return { ok: false, reason: '請先喚醒這座浮島！' };
    if (this.isMergedSanctuary(islandId) && this.terrainEdits[key]) {
      return { ok: false, reason: '這塊地已規劃為山河造景，無法直接擺放小物。' };
    }
    if (ist.plants[key]) return { ok: false, reason: '這塊草地已種著植栽。' };
    if (ist.decorations[key]) return { ok: false, reason: '這塊地塊已有小物。' };

    const caps = this.getIslandCaps(islandId);
    if (caps.decoCount >= caps.decoCap) {
      return { ok: false, reason: `本島小物已達上限 ${caps.decoCount}/${caps.decoCap}` };
    }

    const sameCount = this.getDecoCountByType(islandId, decoId);
    const effLimit = this.getEffectiveDecoLimit(decoId, islandId);
    if (deco.maxPerIsland && sameCount >= effLimit) {
      return { ok: false, reason: `${deco.name}目前限擺 ${effLimit} 件（合併更多浮島可擴充上限！）` };
    }

    if (this.lumen < deco.cost) {
      return { ok: false, reason: `微光不足（需要 ${deco.cost} 微光）` };
    }
    return { ok: true, deco };
  }

  placeDecorationAt(islandId, key, decoId) {
    const check = this.canPlaceDecorationAt(islandId, key, decoId);
    if (!check.ok) return check;
    this.lumen -= check.deco.cost;
    this.islands[islandId].decorations[key] = {
      decoId,
      placedAt: Date.now(),
      durabilitySec: check.deco.durabilitySeconds || 6 * 3600,
      worn: false
    };
    this.save();
    return { ok: true, deco: check.deco };
  }

  // ==================== 山岳與河流高耗資地形規劃 ====================

  applyTerrainAt(islandId, key, terrainId, tileInfo = {}) {
    const tDef = TERRAINS.find((t) => t.id === terrainId);
    if (!tDef) return { ok: false, reason: '無效的地形造景' };
    if (!this.isMergedSanctuary(islandId)) {
      return { ok: false, reason: '請回到已甦醒的《光嶼家園》再規劃山岳與河流！' };
    }
    const ist = this.islands[islandId];
    if (tileInfo.hasPillar || key === '3,3') {
      return { ok: false, reason: '中央發光石柱不可改建。' };
    }
    if (ist.plants[key] || ist.decorations[key]) {
      return { ok: false, reason: '請先採集或收回該格的植栽／小物，再進行山河施工。' };
    }

    const existingEdit = this.terrainEdits[key] || null;
    const isWaterTile = Boolean(tileInfo.isNaturalWater || existingEdit === 'river');

    if (terrainId === 'clear_terrain') {
      if (!existingEdit) {
        return { ok: false, reason: '這塊地原本就是自然地形，無須復原。' };
      }
    } else if (terrainId === 'bridge') {
      if (!isWaterTile || existingEdit === 'bridge') {
        return { ok: false, reason: '雅致木橋必須架設在「🌊 河流」或水面格上！' };
      }
    } else {
      if (tileInfo.isNaturalWater || existingEdit) {
        return { ok: false, reason: '這塊地已有山河造景或水景，請先用「🌱 復原草地」整地。' };
      }
    }

    if (this.lumen < tDef.lumenCost) {
      return {
        ok: false,
        reason: `微光不足（${tDef.name}需 ✦${tDef.lumenCost} 微光${tDef.essenceCost ? ` ＋ 🌿${tDef.essenceCost} 精華` : ''}）`
      };
    }
    if (this.essence < tDef.essenceCost) {
      return {
        ok: false,
        reason: `植萃精華不足（${tDef.name}需 🌿${tDef.essenceCost} 精華，採收滿次數或採集植栽可獲得）`
      };
    }

    this.lumen -= tDef.lumenCost;
    this.essence -= tDef.essenceCost;
    if (terrainId === 'clear_terrain') {
      delete this.terrainEdits[key];
    } else {
      this.terrainEdits[key] = terrainId;
    }
    this.save();
    return { ok: true, terrain: tDef, newKind: this.terrainEdits[key] || null };
  }

  getRepairCost(entry) {
    const def = DECORATIONS.find((d) => d.id === entry?.decoId);
    if (!def) return 0;
    const max = def.durabilitySeconds || 6 * 3600;
    const cur = typeof entry.durabilitySec === 'number' ? entry.durabilitySec : max;
    const missingRatio = Math.max(0, 1 - cur / max);
    if (missingRatio <= 0.05) return 0;
    return Math.max(3, Math.ceil(def.cost * 0.35 * missingRatio));
  }

  repairDecorationAt(islandId, key) {
    const entry = this.islands[islandId]?.decorations?.[key];
    if (!entry) return { ok: false, reason: '找不到小物' };
    const def = DECORATIONS.find((d) => d.id === entry.decoId);
    if (!def) return { ok: false, reason: '無效的小物' };
    const cost = this.getRepairCost(entry);
    if (cost <= 0) return { ok: false, reason: `${def.name}狀態非常良好，無需修護！` };
    if (this.lumen < cost) return { ok: false, reason: `修護需要 ${cost} 微光（目前不足）` };

    this.lumen -= cost;
    entry.durabilitySec = def.durabilitySeconds || 6 * 3600;
    entry.worn = false;
    this.save();
    return { ok: true, deco: def, cost };
  }

  removeDecorationAt(islandId, key) {
    const ist = this.islands[islandId];
    const entry = ist?.decorations?.[key];
    if (!entry) return { ok: false, reason: '找不到小物' };
    const deco = DECORATIONS.find((d) => d.id === entry.decoId);

    if (entry.decoId === 'cairn' && !entry.worn) {
      const caps = this.getIslandCaps(islandId);
      if (caps.plantCount > caps.plantCap - 1) {
        return {
          ok: false,
          reason: '需先採集 1 株植栽，才能收回提供容量加成的微縮石塔！'
        };
      }
    }

    const ratio = this.getDecoDurabilityPct(entry) / 100;
    delete ist.decorations[key];
    const refund = deco ? Math.max(2, Math.round(deco.cost * 0.85 * Math.max(0.2, ratio))) : 0;
    this.lumen += refund;
    this.save();
    return { ok: true, deco, refund };
  }

  // ==================== 禮品購買贈送（含低每日購買上限＋低機率神祕服裝） ====================

  _getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  _ensureGiftDailyLogFresh() {
    const today = this._getTodayKey();
    if (!this.giftDailyLog || this.giftDailyLog.date !== today) {
      this.giftDailyLog = { date: today, counts: {} };
    }
  }

  getGiftDailyRemaining(giftId) {
    this._ensureGiftDailyLogFresh();
    const gift = GIFTS.find((g) => g.id === giftId);
    if (!gift) return 0;
    const limit = gift.dailyLimit || 1;
    const used = this.giftDailyLog.counts[giftId] || 0;
    return Math.max(0, limit - used);
  }

  giveGiftToVisitor(visitorId, giftId, islandId = this.currentIslandId) {
    this._ensureGiftDailyLogFresh();
    const gift = GIFTS.find((g) => g.id === giftId);
    const vDef = VISITORS.find((v) => v.id === visitorId);
    if (!gift || !vDef) return { ok: false, reason: '無效的禮品或訪客' };

    const remaining = this.getGiftDailyRemaining(giftId);
    if (remaining <= 0) {
      return { ok: false, reason: `${gift.name}今日已達限購上限（每日限 ${gift.dailyLimit} 次，明日重置）` };
    }

    if (this.essence < gift.essenceCost) {
      return { ok: false, reason: `植萃精華不足（需要 🌿 ${gift.essenceCost}，可採集綻放或謝幕植栽獲得）` };
    }
    if (this.lumen < gift.lumenCost) {
      return { ok: false, reason: `微光不足（需要 ✦ ${gift.lumenCost}）` };
    }

    this.essence -= gift.essenceCost;
    this.lumen -= gift.lumenCost;
    this.giftDailyLog.counts[giftId] = (this.giftDailyLog.counts[giftId] || 0) + 1;

    let newlyDiscovered = false;
    if (!this.discoveredVisitors.includes(visitorId)) {
      this.discoveredVisitors.push(visitorId);
      newlyDiscovered = true;
    }

    const bondRes = this._addVisitorBondExp(visitorId, gift.bondGain);
    delete this.visitorDepartedUntil[visitorId];

    const isFavWeather = Boolean(vDef.favoriteWeathers?.includes(this.weather));
    let returnLumen = 0;
    let grantedBlessing = null;
    if (gift.triggerReturnGift) {
      const bonuses = this.getIslandBonuses(islandId);
      const baseReturn = vDef.giftLumen + bondRes.after.giftBonus + bonuses.visitorGiftBonus + (isFavWeather ? 2 : 0);
      returnLumen = Math.max(2, Math.round(baseReturn * gift.returnMult));
      this.lumen += returnLumen;
      this.blessingUntil = Date.now() + this.getBlessingDurationMs();
      this.blessingLabel = `${vDef.emoji} ${vDef.blessingName}`;
      grantedBlessing = vDef.blessingName;
    }

    const mysteryOutfit = this._rollMysteryOutfit(gift.outfitChance || 0.06, visitorId);
    const secrets = this.checkSecretUnlocks('bond');
    this.save();
    return {
      ok: true,
      gift,
      visitor: vDef,
      newlyDiscovered,
      bond: bondRes.after,
      leveledUp: bondRes.leveledUp,
      returnLumen,
      grantedBlessing,
      mysteryOutfit,
      secrets
    };
  }

  // ==================== 成長、採收次數壽命、小時小物耐久與全島領取 ====================

  tickGrowth(now = Date.now(), forcedDeltaSec = null, isOffline = false) {
    const dtSec =
      forcedDeltaSec !== null
        ? Math.max(0, forcedDeltaSec)
        : Math.max(0, Math.min(30, (now - this.lastTickAt) / 1000));
    this.lastTickAt = now;
    if (dtSec <= 0) return [];

    const changes = [];
    const allowWear = this.tutorialDone && !isOffline;

    for (const islandId of Object.keys(this.islands)) {
      const ist = this.islands[islandId];
      const bonuses = this.getIslandBonuses(islandId, now);

      // 1. 植物成長與凝露（壽命由採收次數決定，不會隨空置時間枯萎）
      const plants = ist.plants || {};
      for (const key of Object.keys(plants)) {
        const entry = plants[key];
        const def = PLANTS.find((p) => p.id === entry.plantId);
        if (!def || entry.withered) continue;

        entry.growthSec = (entry.growthSec || 0) + dtSec * bonuses.growthMult;
        const nextStage = Math.min(3, Math.floor(entry.growthSec / def.stageSeconds));
        if (nextStage !== entry.stage) {
          entry.stage = nextStage;
          changes.push({ type: 'stage', islandId, key, entry });
        }

        if (!entry.dewReady) {
          const speedFactor = (entry.stage >= 2 ? 1.0 : 0.72) * bonuses.dewSpeedMult;
          entry.dewProgressSec = (entry.dewProgressSec || 0) + dtSec * speedFactor;
          if (entry.dewProgressSec >= def.dewInterval) {
            entry.dewReady = true;
            entry.dewProgressSec = 0;
            changes.push({ type: 'dew', islandId, key, entry });
          }
        }
      }

      // 2. 小物小時制耐久緩慢磨損（僅在線時計算，離線零損耗）
      if (allowWear) {
        const decos = ist.decorations || {};
        for (const key of Object.keys(decos)) {
          const dEntry = decos[key];
          if (dEntry.worn) continue;
          const dDef = DECORATIONS.find((d) => d.id === dEntry.decoId);
          if (!dDef) continue;
          const maxDur = dDef.durabilitySeconds || 6 * 3600;
          if (typeof dEntry.durabilitySec !== 'number') dEntry.durabilitySec = maxDur;
          dEntry.durabilitySec = Math.max(0, dEntry.durabilitySec - dtSec * bonuses.wearMult);
          if (dEntry.durabilitySec <= 0) {
            dEntry.worn = true;
            changes.push({ type: 'deco_worn', islandId, key, entry: dEntry, deco: dDef });
          }
        }
      }
    }
    if (changes.length > 0) this.save();
    return changes;
  }

  harvestDewAt(islandId, key) {
    const entry = this.islands[islandId]?.plants?.[key];
    if (!entry || !entry.dewReady || entry.withered) {
      return { amount: 0, vanishedNow: false, vanishEssence: 0, savedCharge: false };
    }
    const def = PLANTS.find((p) => p.id === entry.plantId);
    const bonuses = this.getIslandBonuses(islandId);
    const bonusStage = Math.min(def?.stageBonusMax || 2, entry.stage);
    const isVariant = Boolean(entry.variant);
    const variantBonus = isVariant ? 2 : 0;
    const base = def ? def.dewYield + bonusStage + variantBonus : 3;
    const amount = Math.max(1, Math.round(base * bonuses.yieldMult));
    entry.dewReady = false;
    entry.dewProgressSec = 0;

    // 依採收次數遞減壽命；採滿次數後「不枯萎」，直接化作星光消失並自動獲得精華！
    if (typeof entry.harvestsLeft !== 'number') {
      entry.harvestsLeft = def?.maxHarvests || 8;
    }
    let savedCharge = false;
    let vanishedNow = false;
    let vanishEssence = 0;
    if (this.tutorialDone) {
      if (bonuses.saveHarvestChance > 0 && Math.random() < bonuses.saveHarvestChance) {
        savedCharge = true;
      } else {
        entry.harvestsLeft = Math.max(0, entry.harvestsLeft - 1);
        if (entry.harvestsLeft <= 0) {
          vanishedNow = true;
          vanishEssence = (def?.recycleEssenceFull || 1) + (isVariant ? 1 : 0);
          this.essence += vanishEssence;
          delete this.islands[islandId].plants[key];
        }
      }
    }

    this.lumen += amount;
    this.save();
    return { amount, vanishedNow, vanishEssence, savedCharge, plant: def, isVariant };
  }

  getTotalReadyDewCount() {
    let total = 0;
    for (const id of Object.keys(this.islands)) {
      const plants = this.islands[id]?.plants || {};
      for (const p of Object.values(plants)) {
        if (p.dewReady && !p.withered) total++;
      }
    }
    return total;
  }

  harvestAllIslandsDew() {
    let totalLumen = 0;
    let totalCount = 0;
    let islandsTouched = 0;
    let vanishedCount = 0;
    let vanishEssenceTotal = 0;
    const vanishedKeysByIsland = {};

    for (const id of Object.keys(this.islands)) {
      const plants = this.islands[id]?.plants || {};
      let islandHits = 0;
      for (const key of Object.keys(plants)) {
        if (plants[key] && plants[key].dewReady && !plants[key].withered) {
          const r = this.harvestDewAt(id, key);
          totalLumen += r.amount;
          totalCount++;
          islandHits++;
          if (r.vanishedNow) {
            vanishedCount++;
            vanishEssenceTotal += r.vanishEssence;
            if (!vanishedKeysByIsland[id]) vanishedKeysByIsland[id] = [];
            vanishedKeysByIsland[id].push(key);
          }
        }
      }
      if (islandHits > 0) islandsTouched++;
    }
    return { total: totalLumen, count: totalCount, islandsTouched, vanishedCount, vanishEssenceTotal, vanishedKeysByIsland };
  }

  // ==================== 訪客日常互動（2 小時冷卻＋喜好天氣加成＋低機率神祕服裝） ====================

  getVisitorCooldownRemainingSec(visitorId, islandId = this.currentIslandId, now = Date.now()) {
    const last = this.visitorCooldowns[visitorId] || 0;
    const cdMs = this.getIslandBonuses(islandId, now).visitorCooldownSec * 1000;
    return Math.max(0, Math.ceil((last + cdMs - now) / 1000));
  }

  isVisitorGiftReady(visitorId, islandId = this.currentIslandId, now = Date.now()) {
    return this.getVisitorCooldownRemainingSec(visitorId, islandId, now) === 0;
  }

  interactVisitor(visitorId, islandId = this.currentIslandId) {
    const vDef = VISITORS.find((v) => v.id === visitorId);
    if (!vDef) return null;

    const now = Date.now();
    let newlyDiscovered = false;
    let discoveryBonus = 0;

    if (!this.discoveredVisitors.includes(visitorId)) {
      this.discoveredVisitors.push(visitorId);
      newlyDiscovered = true;
      discoveryBonus = 6;
      this.lumen += discoveryBonus;
    }

    const remainingSec = this.getVisitorCooldownRemainingSec(visitorId, islandId, now);
    const giftReady = remainingSec === 0;
    const isFavWeather = Boolean(vDef.favoriteWeathers?.includes(this.weather));
    let giftLumen = 0;
    let giftEssence = 0;
    let grantedBlessing = null;
    let mysteryOutfit = null;
    let bond = this.getVisitorBondInfo(visitorId);
    let leveledUp = false;

    if (giftReady) {
      const bondRes = this._addVisitorBondExp(visitorId, 1);
      bond = bondRes.after;
      leveledUp = bondRes.leveledUp;

      const bonuses = this.getIslandBonuses(islandId, now);
      this.visitorCooldowns[visitorId] = now;
      giftLumen = vDef.giftLumen + bond.giftBonus + bonuses.visitorGiftBonus + (isFavWeather ? 2 : 0);
      this.lumen += giftLumen;

      const essenceProb = Math.min(0.85, vDef.essenceChance + bonuses.visitorEssenceBonus);
      if (Math.random() < essenceProb) {
        giftEssence = 1;
        this.essence += 1;
      }

      this.blessingUntil = now + this.getBlessingDurationMs();
      this.blessingLabel = `${vDef.emoji} ${vDef.blessingName}`;
      grantedBlessing = vDef.blessingName;

      // 低機率（基礎 6%）由訪客贈送神祕換裝小禮物！
      mysteryOutfit = this._rollMysteryOutfit(0.06, visitorId);
    }

    const secrets = this.checkSecretUnlocks('bond');
    this.save();
    return {
      visitor: vDef,
      newlyDiscovered,
      discoveryBonus,
      giftReady,
      isFavWeather,
      remainingSec,
      giftLumen,
      giftEssence,
      grantedBlessing,
      mysteryOutfit,
      bond,
      leveledUp,
      secrets
    };
  }

  discoverVisitor(visitorId) {
    if (!this.discoveredVisitors.includes(visitorId)) {
      this.discoveredVisitors.push(visitorId);
      this.lumen += 6;
      this.save();
      return VISITORS.find((v) => v.id === visitorId) || null;
    }
    return null;
  }

  getDiscoveryProgress() {
    return {
      found: this.discoveredPlants.length + this.discoveredVisitors.length,
      total: PLANTS.length + VISITORS.length
    };
  }
}
