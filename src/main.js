// 《光嶼微瀾》v4.0 主控制器：
// 九宮正方形合體大浮島、山岳靈峰河流木橋高耗資造景、8 植栽(全含隱藏變異)、9 小物、10 訪客、11 套服裝與 13 步教學

import { ISLANDS, MOODS, MOOD_ORDER, WEATHERS, PLANTS, DECORATIONS, TERRAINS, GIFTS, OUTFITS, VISITORS, TUTORIAL_STEPS } from './data.js';
import { CozyAudio } from './audio.js';
import { GameState } from './state.js';
import { LumenEngine } from './engine.js';

const audio = new CozyAudio();
const state = new GameState();

// DOM 參考
const el = {
  canvasContainer: document.getElementById('canvas-container'),
  islandSubtitle: document.getElementById('island-subtitle'),
  lumenPill: document.getElementById('lumen-pill'),
  lumenCount: document.getElementById('lumen-count'),
  upkeepTag: document.getElementById('upkeep-tag'),
  essencePill: document.getElementById('essence-pill'),
  essenceCount: document.getElementById('essence-count'),
  blessingPill: document.getElementById('blessing-pill'),
  blessingText: document.getElementById('blessing-text'),
  btnHarvestAll: document.getElementById('btn-harvest-all'),
  harvestBadge: document.getElementById('harvest-badge'),
  btnFieldGuide: document.getElementById('btn-field-guide'),
  guideCount: document.getElementById('guide-count'),
  btnWardrobe: document.getElementById('btn-wardrobe'),
  btnTutorial: document.getElementById('btn-tutorial'),
  btnPhotoMode: document.getElementById('btn-photo-mode'),
  btnAudio: document.getElementById('btn-audio'),
  btnToggleLeft: document.getElementById('btn-toggle-left'),
  btnToggleRight: document.getElementById('btn-toggle-right'),
  btnMobileHint: document.getElementById('btn-mobile-hint'),
  mobileIslandName: document.getElementById('mobile-island-name'),
  mobileMoodLabel: document.getElementById('mobile-mood-label'),
  leftPanel: document.getElementById('left-panel'),
  rightPanel: document.getElementById('right-panel'),
  islandTabs: document.getElementById('island-tabs'),
  moodBtns: Array.from(document.querySelectorAll('.mood-btn[data-mood]')),
  weatherBtns: Array.from(document.querySelectorAll('.mood-btn[data-weather]')),
  weatherEffectTag: document.getElementById('weather-effect-tag'),
  btnAutoCycle: document.getElementById('btn-auto-cycle'),
  tabSeed: document.getElementById('tab-seed'),
  tabDeco: document.getElementById('tab-deco'),
  tabTerrain: document.getElementById('tab-terrain'),
  tabGift: document.getElementById('tab-gift'),
  tabSeedCap: document.getElementById('tab-seed-cap'),
  tabDecoCap: document.getElementById('tab-deco-cap'),
  seedButtons: document.getElementById('seed-buttons'),
  decoButtons: document.getElementById('deco-buttons'),
  terrainButtons: document.getElementById('terrain-buttons'),
  giftButtons: document.getElementById('gift-buttons'),
  tutorialBanner: document.getElementById('tutorial-banner'),
  tutorialStepBadge: document.getElementById('tutorial-step-badge'),
  tutorialText: document.getElementById('tutorial-text'),
  btnTutorialSkip: document.getElementById('btn-tutorial-skip'),
  toastContainer: document.getElementById('toast-container'),
  photoBar: document.getElementById('photo-bar'),
  btnSnapPhoto: document.getElementById('btn-snap-photo'),
  btnExitPhoto: document.getElementById('btn-exit-photo'),
  wardrobeModal: document.getElementById('wardrobe-modal'),
  btnCloseWardrobe: document.getElementById('btn-close-wardrobe'),
  wardrobeGrid: document.getElementById('wardrobe-grid'),
  guideModal: document.getElementById('guide-modal'),
  btnCloseGuide: document.getElementById('btn-close-guide'),
  guidePlants: document.getElementById('guide-plants'),
  guideVisitors: document.getElementById('guide-visitors'),
  guideDecos: document.getElementById('guide-decos'),
  welcomeOverlay: document.getElementById('welcome-overlay'),
  btnEnterWorld: document.getElementById('btn-enter-world')
};

let selectedTool = 'interact';
let activeDockTab = 'seed';
let harvestCombo = 0;
let autoCycleTimer = null;
let highlightedEl = null;
let hasEnteredWorld = false;
let toastTimer = null;
let toastRemoveTimer = null;

function isCompactScreen() {
  return window.innerWidth <= 820;
}

function formatCooldown(sec) {
  if (sec <= 0) return '可互動';
  const h = Math.floor(sec / 3600);
  const m = Math.ceil((sec % 3600) / 60);
  if (h > 0 && m > 0) return `${h}小時${m}分`;
  if (h > 0) return `${h}小時`;
  return `${Math.max(1, m)}分`;
}

function hexCss(num) {
  return `#${num.toString(16).padStart(6, '0')}`;
}

function showToast(text, duration = 2300) {
  clearTimeout(toastTimer);
  clearTimeout(toastRemoveTimer);
  el.toastContainer.innerHTML = '';

  const div = document.createElement('div');
  div.className = 'toast';
  div.textContent = text;
  el.toastContainer.appendChild(div);

  toastTimer = setTimeout(() => {
    div.classList.add('fade-out');
    toastRemoveTimer = setTimeout(() => {
      if (div.parentNode) div.remove();
    }, 360);
  }, duration);
}

function announceSecrets(secrets) {
  if (!secrets || secrets.length === 0) return;
  const first = secrets[0];
  audio.playIslandAwake();
  if (first.kind === 'plant') {
    showToast(`🌟 領悟隱藏植栽《${first.item.name}》！已加入 🌱 植栽列`, 3400);
  } else if (first.kind === 'deco') {
    showToast(`🌟 解鎖隱藏裝置《${first.item.name}》！已加入 🏮 佈置列`, 3400);
  }
}

// ==================== 手機收合式抽屜 ====================

function closeDrawers() {
  el.leftPanel.classList.remove('drawer-open');
  el.rightPanel.classList.remove('drawer-open');
}

function toggleDrawer(side) {
  const target = side === 'left' ? el.leftPanel : el.rightPanel;
  const other = side === 'left' ? el.rightPanel : el.leftPanel;
  other.classList.remove('drawer-open');
  target.classList.toggle('drawer-open');
  renderTutorial();
}

// ==================== 12 步驟全功能實作式新手導覽 ====================

function clearTutorialHighlight() {
  if (highlightedEl) {
    highlightedEl.classList.remove('guide-highlight');
    highlightedEl = null;
  }
}

function setTutorialHighlight(selector) {
  clearTutorialHighlight();
  if (!selector) return;
  const node = document.querySelector(selector);
  if (node) {
    node.classList.add('guide-highlight');
    highlightedEl = node;
  }
}

function renderTutorial() {
  clearTutorialHighlight();
  const step = hasEnteredWorld ? state.getCurrentTutorialStep() : null;
  if (!step) {
    el.tutorialBanner.classList.add('hidden');
    return;
  }

  el.tutorialBanner.classList.remove('hidden');
  el.tutorialStepBadge.textContent = `${state.tutorialStep + 1}/${TUTORIAL_STEPS.length}`;

  const curAwakened = state.getIslandState().awakened;
  if (step.id === 'rotate') {
    el.tutorialText.textContent = step.text;
    if (!engine.hintButterfly) engine.showGentleHint();
  } else if (step.id === 'awaken') {
    el.tutorialText.textContent = step.text;
    if (!engine.hintButterfly) engine.showGentleHint();
    setTutorialHighlight('#btn-mobile-hint');
  } else if (step.id === 'plant') {
    if (!curAwakened) {
      el.tutorialText.textContent = '先喚醒這座浮島，或從左上「🏝️ ▾」切回已甦醒浮島播種';
      setTutorialHighlight('#btn-toggle-left');
    } else if (activeDockTab !== 'seed') {
      el.tutorialText.textContent = '【免費植栽與限量】先點下方「🌱 植栽」分頁';
      setTutorialHighlight('#tab-seed');
    } else if (!selectedTool.startsWith('seed:')) {
      el.tutorialText.textContent = step.text;
      setTutorialHighlight('[data-tool="seed:moss"]');
    } else {
      el.tutorialText.textContent = '現在輕點島上任一塊空草地免費種下去！';
    }
  } else if (step.id === 'recycle') {
    if (activeDockTab !== 'seed') {
      el.tutorialText.textContent = '【採集回收工具】先切回「🌱 植栽」分頁';
      setTutorialHighlight('#tab-seed');
    } else {
      el.tutorialText.textContent = step.text;
      setTutorialHighlight('[data-tool="recycle-plant"]');
    }
  } else if (step.id === 'decorate') {
    if (!curAwakened) {
      el.tutorialText.textContent = '先喚醒這座浮島，或從左上「🏝️ ▾」切回已甦醒浮島佈置';
      setTutorialHighlight('#btn-toggle-left');
    } else if (activeDockTab !== 'deco') {
      el.tutorialText.textContent = '【功能佈置小物】先點下方「🏮 佈置」分頁';
      setTutorialHighlight('#tab-deco');
    } else if (!selectedTool.startsWith('deco:')) {
      el.tutorialText.textContent = '點選「🏮 暖光石燈」（小時耐久，可點小物檢視耐久）';
      setTutorialHighlight('[data-tool="deco:lantern"]');
    } else {
      el.tutorialText.textContent = '現在輕點島上任一塊空草地擺放小物！';
    }
  } else if (step.id === 'deco_tools') {
    if (activeDockTab !== 'deco') {
      el.tutorialText.textContent = '【修護與收回小物】先切到「🏮 佈置」分頁';
      setTutorialHighlight('#tab-deco');
    } else {
      el.tutorialText.textContent = step.text;
      setTutorialHighlight('[data-tool="repair-deco"]');
    }
  } else if (step.id === 'terraforming') {
    el.tutorialText.textContent = step.text;
    setTutorialHighlight('#tab-terrain');
  } else if (step.id === 'gift_visitor') {
    el.tutorialText.textContent = step.text;
    setTutorialHighlight('#tab-gift');
  } else if (step.id === 'mood_weather') {
    el.tutorialText.textContent = step.text;
    if (el.rightPanel.classList.contains('drawer-open')) {
      setTutorialHighlight('#right-panel .weather-grid');
    } else {
      setTutorialHighlight('#btn-toggle-right');
    }
  } else if (step.id === 'guide') {
    el.tutorialText.textContent = step.text;
    setTutorialHighlight('#btn-field-guide');
  } else if (step.id === 'wardrobe') {
    el.tutorialText.textContent = step.text;
    setTutorialHighlight('#btn-wardrobe');
  } else if (step.id === 'photo_audio') {
    el.tutorialText.textContent = step.text;
    setTutorialHighlight('#btn-photo-mode');
  } else if (step.id === 'switch_island') {
    el.tutorialText.textContent = step.text;
    if (el.leftPanel.classList.contains('drawer-open')) {
      setTutorialHighlight('#island-tabs');
    } else {
      setTutorialHighlight('#btn-toggle-left');
    }
  }
}

function completeTutorialAction(stepId) {
  if (!hasEnteredWorld) return;
  const wasLast = state.tutorialStep === TUTORIAL_STEPS.length - 1;
  if (state.advanceTutorialIfOn(stepId)) {
    if (stepId === 'plant') {
      if (state.lumen < 22) {
        const bonus = 22 - state.lumen;
        state.lumen += bonus;
        state.save();
        showToast(`🌱 播種獎勵 +${bonus} 微光`, 1800);
      }
      refreshAllUI();
    }
    if (wasLast && state.tutorialDone) {
      state.lumen += 10;
      state.essence += 1;
      state.save();
      audio.playIslandAwake();
      showToast('🎉 全介面導覽完成！+10 微光 +1 🌿精華，盡情探索 6 座浮島吧', 3200);
      refreshAllUI();
    } else {
      audio.playHint();
    }
    renderTutorial();
  }
}

// ==================== 初始化 3D 引擎 ====================

const engine = new LumenEngine(el.canvasContainer, {
  onOpticClick(opticId) {
    closeDrawers();
    const newDir = state.rotateOptic(state.currentIslandId, opticId);
    audio.playPrismRotate();
    engine.rotateOpticVisual(opticId, newDir);
    completeTutorialAction('rotate');
  },

  onBudLit() {
    audio.playBudLit();
  },

  onPuzzleProgress(lit, total, awakened) {
    if (state.isMergedSanctuary()) {
      const homeLabel = state.getSanctuaryDisplayName();
      el.islandSubtitle.textContent = `${homeLabel} · 連通綻放`;
      el.mobileIslandName.textContent = homeLabel;
      el.btnMobileHint.classList.add('hidden');
      return;
    }
    const def = state.getIslandDef();
    el.islandSubtitle.textContent = awakened ? `${def.name} · 微光綻放` : `${def.name} · 花苞 ${lit}/${total}`;
    el.mobileIslandName.textContent = awakened ? def.name : `${def.name} (${lit}/${total})`;
    el.btnMobileHint.classList.toggle('hidden', awakened);
  },

  onIslandAwakened(islandId) {
    const res = state.markIslandAwakened(islandId);
    if (!res) return;
    audio.playIslandAwake();
    const def = state.getIslandDef(islandId);
    const isExpansion = islandId !== 'starter';
    const nextStr = res.unlockedNext.length > 0 ? ` · 解鎖《${res.unlockedNext[0].name}》` : '';
    if (isExpansion) {
      showToast(`✦ 《${def.name}》已併入光嶼家園 +${res.reward} 微光！整座浮島面積擴大${nextStr}`, 3400);
    } else {
      showToast(`✦ ${def.name}甦醒 +${res.reward} 微光${nextStr}`, 2800);
    }
    if (res.secrets && res.secrets.length > 0) {
      setTimeout(() => announceSecrets(res.secrets), 1800);
    }

    if (!state.tutorialDone && state.tutorialStep <= 1) {
      state.tutorialStep = 2;
      state.save();
      renderTutorial();
    }
    refreshAllUI();
    refreshVisitors();

    // 若過關的是擴張新島，於喚醒波紋後自動併入並切回變大的《光嶼家園》！
    if (isExpansion && state.islands.starter?.awakened) {
      setTimeout(() => {
        state.currentIslandId = 'starter';
        state.save();
        loadCurrentIslandView(islandId);
        refreshAllUI();
        refreshVisitors();
      }, 1450);
    }
  },

  onTileClick(key, tileInfo = {}) {
    closeDrawers();
    if (selectedTool === 'interact') return;

    if (selectedTool.startsWith('terrain:')) {
      const terrainId = selectedTool.slice(8);
      const res = state.applyTerrainAt(state.currentIslandId, key, terrainId, tileInfo);
      if (!res.ok) {
        showToast(res.reason, 2600);
        return;
      }
      engine.syncTerrainEdit(key, res.newKind, true);
      if (terrainId === 'clear_terrain') {
        audio.playPlant();
        showToast('🌱 已整平復原為可種植草地（-20 微光）', 2200);
      } else {
        audio.playIslandAwake();
        showToast(`${res.terrain.emoji} 已規劃《${res.terrain.name}》！${res.terrain.tag}`, 2800);
      }
      refreshAllUI();
      refreshVisitors();
      return;
    }

    if (selectedTool === 'remove-deco') {
      showToast('請直接點擊已擺放的小物收回', 1800);
      return;
    }

    if (selectedTool === 'repair-deco') {
      showToast('請直接點擊需要修護的小物恢復耐久', 1800);
      return;
    }

    if (selectedTool === 'recycle-plant') {
      showToast('請直接點擊已種植的植物採集回收', 1800);
      return;
    }

    if (selectedTool.startsWith('gift:')) {
      showToast('請直接點擊島上的光影訪客贈送禮品 🎁', 1900);
      return;
    }

    if (selectedTool.startsWith('seed:')) {
      const plantId = selectedTool.slice(5);
      const result = state.plantAt(state.currentIslandId, key, plantId);
      if (!result.ok) {
        showToast(result.reason, 2300);
        return;
      }
      audio.playPlant();
      const entry = state.getIslandState().plants[key];
      engine.syncPlantMesh(key, entry, true);
      if (result.isVariant) {
        audio.playIslandAwake();
        const firstTag = result.newlyDiscoveredVariant ? ' · 已收錄圖鑑！' : '';
        showToast(`🌟 奇蹟變異！種出了隱藏版《${result.plant.variantName}》（露珠+2 / 精華+1）${firstTag}`, 3600);
        if (result.secrets && result.secrets.length > 0) {
          setTimeout(() => announceSecrets(result.secrets), 1600);
        }
      } else if (result.secrets && result.secrets.length > 0) {
        announceSecrets(result.secrets);
      } else if (result.newlyDiscovered) {
        showToast(`📖 收錄《${result.plant.name}》`, 2200);
      } else if (result.usedEssence) {
        showToast(`🌿 消耗精華半價播種《${result.plant.name}》`, 2000);
      }
      completeTutorialAction('plant');
      refreshAllUI();
      refreshVisitors();
      return;
    }

    if (selectedTool.startsWith('deco:')) {
      const decoId = selectedTool.slice(5);
      const result = state.placeDecorationAt(state.currentIslandId, key, decoId);
      if (!result.ok) {
        showToast(result.reason, 2200);
        return;
      }
      audio.playPlaceDeco();
      const entry = state.getIslandState().decorations[key];
      engine.syncDecorationMesh(key, entry, true);
      showToast(`${result.deco.emoji} ${result.deco.name}：${result.deco.effectShort}`, 2400);
      completeTutorialAction('decorate');
      refreshAllUI();
      refreshVisitors();
    }
  },

  onDecorationClick(key, decoId) {
    closeDrawers();
    if (selectedTool === 'remove-deco') {
      const res = state.removeDecorationAt(state.currentIslandId, key);
      if (!res.ok) {
        showToast(res.reason, 2400);
        return;
      }
      engine.removeDecorationMesh(key, true);
      audio.playPlant();
      showToast(`🧹 已收回《${res.deco?.name || '小物'}》+${res.refund} 微光`, 2000);
      refreshAllUI();
      refreshVisitors();
      return;
    }

    const entry = state.getIslandState().decorations[key];
    if (selectedTool === 'repair-deco' || entry?.worn) {
      const res = state.repairDecorationAt(state.currentIslandId, key);
      if (!res.ok) {
        showToast(res.reason, 2200);
        return;
      }
      engine.syncDecorationMesh(key, state.getIslandState().decorations[key], true);
      audio.playRepair();
      showToast(`🔧 已修護《${res.deco.name}》（-${res.cost} 微光，耐久 100%）`, 2200);
      refreshAllUI();
      refreshVisitors();
      return;
    }

    engine.pulseDecoration(key);
    const deco = DECORATIONS.find((d) => d.id === decoId);
    if (decoId === 'chime' || decoId === 'orrery') {
      audio.playWindChime();
    } else {
      audio.playPlaceDeco();
    }
    if (deco && entry) {
      const pct = state.getDecoDurabilityPct(entry);
      const remText = state.getDecoRemainingText(entry);
      showToast(`${deco.emoji} ${deco.name}（耐久 ${pct}% · ${remText}）`, 2200);
    }
  },

  onPlantClick(key, hitPoint) {
    closeDrawers();
    const entry = state.getIslandState().plants[key];
    if (!entry) return;

    if (selectedTool === 'recycle-plant' || entry.withered) {
      const res = state.recyclePlantAt(state.currentIslandId, key);
      if (!res) return;
      engine.removePlantMesh(key, true);
      audio.playRecycle();
      if (res.secrets && res.secrets.length > 0) {
        announceSecrets(res.secrets);
      } else {
        const prefix = res.withered ? '🍂 謝幕歸土' : '✂️ 採集';
        const displayName = res.isVariant ? `✨ ${res.plant.variantName}` : res.plant.name;
        const lumenStr = res.lumenGain > 0 ? `+${res.lumenGain} 微光` : '釋放空位';
        const essenceStr = res.essenceGain > 0 ? ` +${res.essenceGain} 🌿精華` : '';
        showToast(`${prefix}《${displayName}》${lumenStr}${essenceStr}`, 2400);
      }
      refreshAllUI();
      refreshVisitors();
      return;
    }

    const res = state.harvestDewAt(state.currentIslandId, key);
    if (res.amount > 0) {
      audio.playHarvest(harvestCombo++);
      const displayName = res.isVariant ? `✨ ${res.plant.variantName}` : res.plant.name;
      if (res.vanishedNow) {
        engine.removePlantMesh(key, true);
        if (hitPoint) engine.spawnBurst(hitPoint, 0xffe596, 16);
        showToast(`✦ +${res.amount} 微光 · ✨《${displayName}》已圓滿採收化光消失 +${res.vanishEssence} 🌿精華`, 2800);
        refreshVisitors();
      } else {
        const updated = state.getIslandState().plants[key];
        engine.syncPlantMesh(key, updated, false);
        if (hitPoint) engine.spawnBurst(hitPoint, 0xffe596, 10);
        if (res.savedCharge) {
          showToast(`✦ +${res.amount} 微光（護花未扣採收次數！）`, 2000);
        } else {
          showToast(`✦ +${res.amount} 微光（剩餘採收 ${updated.harvestsLeft} 次）`, 1800);
        }
      }
      refreshAllUI();
    } else {
      audio.playPlant();
      const def = PLANTS.find((p) => p.id === entry.plantId);
      const stageNames = ['種子', '萌芽', '綻放', '滿開'];
      if (def) {
        const displayName = entry.variant ? `✨ ${def.variantName}（隱藏版）` : def.name;
        showToast(`${def.emoji} ${displayName}（${stageNames[entry.stage] || '生長'} · 剩餘採收 ${entry.harvestsLeft}/${def.maxHarvests} 次）`, 2200);
      }
    }
  },

  onDewClick(key, hitPoint) {
    this.onPlantClick(key, hitPoint);
  },

  onVisitorClick(visitorId) {
    closeDrawers();

    if (selectedTool.startsWith('gift:')) {
      const giftId = selectedTool.slice(5);
      const res = state.giveGiftToVisitor(visitorId, giftId, state.currentIslandId);
      if (!res.ok) {
        showToast(res.reason, 2400);
        return;
      }
      audio.playGiftReceived();
      if (res.mysteryOutfit) {
        audio.playIslandAwake();
        showToast(`🎁 神祕小禮物！${res.visitor.emoji} 送你旅人服裝《${res.mysteryOutfit.name}》，快去 🧥 換裝！`, 3800);
      } else if (res.secrets && res.secrets.length > 0) {
        announceSecrets(res.secrets);
      } else {
        const parts = [`${res.gift.emoji} 贈予${res.visitor.name}`];
        if (res.leveledUp) {
          const valText =
            res.visitor.id === 'fox'
              ? `+${res.bond.skillValue}✦`
              : res.visitor.id === 'stardragon'
                ? `+${res.bond.skillValue}秒`
                : `+${Math.round(res.bond.skillValue * 100)}%`;
          parts.push(`🎉 升至 Lv.${res.bond.level}（${res.bond.skillName}${valText}）`);
        } else {
          parts.push(`親密+${res.gift.bondGain} (Lv.${res.bond.level})`);
        }
        if (res.returnLumen > 0) parts.push(`回禮 +${res.returnLumen}✦`);
        showToast(parts.join(' · '), 3000);
      }
      refreshAllUI();
      syncVisitorGiftMarkers();
      completeTutorialAction('gift_visitor');
      return;
    }

    const res = state.interactVisitor(visitorId, state.currentIslandId);
    if (!res) return;

    if (res.mysteryOutfit) {
      audio.playIslandAwake();
      showToast(`🎁 神祕驚喜！${res.visitor.emoji} 送你小旅人服裝《${res.mysteryOutfit.name}》，快去 🧥 換裝！`, 3800);
    } else if (res.secrets && res.secrets.length > 0) {
      announceSecrets(res.secrets);
    } else if (res.leveledUp) {
      audio.playIslandAwake();
      const valText =
        res.visitor.id === 'fox'
          ? `+${res.bond.skillValue}✦`
          : res.visitor.id === 'stardragon'
            ? `+${res.bond.skillValue}秒`
            : `+${Math.round(res.bond.skillValue * 100)}%`;
      showToast(
        `🎉 ${res.visitor.emoji} ${res.visitor.name} 升至 Lv.${res.bond.level} ${res.bond.title}！${res.bond.skillName}${valText}`,
        3000
      );
    } else if (res.giftReady) {
      audio.playGiftReceived();
      const parts = [`+${res.giftLumen} 微光`];
      if (res.isFavWeather) parts.push('喜好氣候+2');
      if (res.giftEssence > 0) parts.push('+1 🌿精華');
      if (res.newlyDiscovered) parts.push(`收錄+${res.discoveryBonus}`);
      showToast(`${res.visitor.emoji} 贈禮 ${parts.join(' ')} · 祝福+25%`, 2600);
    } else {
      audio.playCreatureChime(visitorId === 'whale' || visitorId === 'stardragon');
      const waitText = formatCooldown(res.remainingSec);
      showToast(`${res.visitor.emoji} ${res.visitor.name}小憩中（${waitText}後可再互動）`, 2100);
    }

    refreshAllUI();
    syncVisitorGiftMarkers();
    completeTutorialAction('gift_visitor');
  },

  onTravelerClick() {
    closeDrawers();
    audio.playCreatureChime(false);
    const outfit = state.getOutfitDef();
    showToast(`🏮 小旅人穿著《${outfit.name}》開心地晃了晃提燈`, 1900);
  }
});

// ==================== 工具列建構與即時數值同步 ====================

function buildDockButtons() {
  el.seedButtons.innerHTML = '';
  for (const p of PLANTS) {
    if (p.secret && !state.isSecretUnlocked(p.id)) continue;
    const pricing = state.getEffectivePlantCost(p.id);
    const sameCount = p.maxPerIsland ? state.getPlantCountByType(state.currentIslandId, p.id) : 0;
    const atLimit = Boolean(p.maxPerIsland && sameCount >= p.maxPerIsland);
    const btn = document.createElement('button');
    btn.className = `tool-btn ${selectedTool === `seed:${p.id}` ? 'active' : ''} ${atLimit ? 'at-limit' : ''}`;
    btn.dataset.tool = `seed:${p.id}`;
    btn.title = `${p.name}（${p.tag}）：${p.poem}`;
    const pricePart = pricing.isFree ? '免費' : pricing.usedEssence ? `🌿✦${pricing.cost}` : `✦${pricing.cost}`;
    const limitPart = p.maxPerIsland ? ` · ${sameCount}/${p.maxPerIsland}` : '';
    btn.innerHTML = `
      <span class="tool-emoji">${p.emoji}</span>
      <span class="tool-name">${p.name}</span>
      <span class="tool-cost ${pricing.isFree || pricing.usedEssence ? 'discounted' : ''}">${pricePart}${limitPart}</span>
    `;
    btn.addEventListener('click', () => selectTool(`seed:${p.id}`));
    el.seedButtons.appendChild(btn);
  }

  const recycleBtn = document.createElement('button');
  recycleBtn.className = `tool-btn ${selectedTool === 'recycle-plant' ? 'active' : ''}`;
  recycleBtn.dataset.tool = 'recycle-plant';
  recycleBtn.title = '採集並回收植栽：綻放／謝幕植栽可提煉「🌿 植萃精華」（可半價播種或買禮品送訪客！）';
  recycleBtn.innerHTML = `
    <span class="tool-emoji">✂️</span>
    <span class="tool-name">採集</span>
    <span class="tool-cost">回收精華</span>
  `;
  recycleBtn.addEventListener('click', () => selectTool('recycle-plant'));
  el.seedButtons.appendChild(recycleBtn);

  el.decoButtons.innerHTML = '';
  for (const d of DECORATIONS) {
    if (d.secret && !state.isSecretUnlocked(d.id)) continue;
    const curCount = state.getDecoCountByType(state.currentIslandId, d.id);
    const effLimit = state.getEffectiveDecoLimit(d.id, state.currentIslandId);
    const atLimit = d.maxPerIsland && curCount >= effLimit;
    const btn = document.createElement('button');
    btn.className = `tool-btn ${selectedTool === `deco:${d.id}` ? 'active' : ''} ${atLimit ? 'at-limit' : ''}`;
    btn.dataset.tool = `deco:${d.id}`;
    btn.title = `${d.name}（${d.tag}）：${d.effectShort}`;
    btn.innerHTML = `
      <span class="tool-emoji">${d.emoji}</span>
      <span class="tool-name">${d.name}</span>
      <span class="tool-cost">✦${d.cost} · ${curCount}/${effLimit}</span>
    `;
    btn.addEventListener('click', () => selectTool(`deco:${d.id}`));
    el.decoButtons.appendChild(btn);
  }

  const repairBtn = document.createElement('button');
  repairBtn.className = `tool-btn ${selectedTool === 'repair-deco' ? 'active' : ''}`;
  repairBtn.dataset.tool = 'repair-deco';
  repairBtn.title = '花費少量微光修護磨損小物，恢復 100% 耐久與功能';
  repairBtn.innerHTML = `
    <span class="tool-emoji">🔧</span>
    <span class="tool-name">修護</span>
    <span class="tool-cost">恢復耐久</span>
  `;
  repairBtn.addEventListener('click', () => selectTool('repair-deco'));
  el.decoButtons.appendChild(repairBtn);

  const removeBtn = document.createElement('button');
  removeBtn.className = `tool-btn ${selectedTool === 'remove-deco' ? 'active' : ''}`;
  removeBtn.dataset.tool = 'remove-deco';
  removeBtn.title = '依剩餘耐久度等比退還微光';
  removeBtn.innerHTML = `
    <span class="tool-emoji">🧹</span>
    <span class="tool-name">收回</span>
    <span class="tool-cost">依耐久退</span>
  `;
  removeBtn.addEventListener('click', () => selectTool('remove-deco'));
  el.decoButtons.appendChild(removeBtn);

  el.terrainButtons.innerHTML = '';
  for (const t of TERRAINS) {
    const canAfford = state.lumen >= t.lumenCost && state.essence >= t.essenceCost;
    const costLabel = t.essenceCost > 0 ? `✦${t.lumenCost} 🌿${t.essenceCost}` : `✦${t.lumenCost}`;
    const btn = document.createElement('button');
    btn.className = `tool-btn ${selectedTool === `terrain:${t.id}` ? 'active' : ''} ${canAfford ? '' : 'at-limit'}`;
    btn.dataset.tool = `terrain:${t.id}`;
    btn.title = `${t.name}（${t.tag}）：${t.desc}`;
    btn.innerHTML = `
      <span class="tool-emoji">${t.emoji}</span>
      <span class="tool-name">${t.name}</span>
      <span class="tool-cost">${costLabel}</span>
    `;
    btn.addEventListener('click', () => selectTool(`terrain:${t.id}`));
    el.terrainButtons.appendChild(btn);
  }

  el.giftButtons.innerHTML = '';
  for (const g of GIFTS) {
    const rem = state.getGiftDailyRemaining(g.id);
    const canAfford = rem > 0 && state.essence >= g.essenceCost && state.lumen >= g.lumenCost;
    const costLabel =
      rem <= 0
        ? '今日售罄'
        : g.lumenCost > 0
          ? `🌿${g.essenceCost}✦${g.lumenCost} · 剩${rem}`
          : `🌿${g.essenceCost} · 剩${rem}`;
    const btn = document.createElement('button');
    btn.className = `tool-btn ${selectedTool === `gift:${g.id}` ? 'active' : ''} ${canAfford ? '' : 'at-limit'}`;
    btn.dataset.tool = `gift:${g.id}`;
    btn.title = `${g.name}（${g.tag} · 今日剩餘 ${rem}/${g.dailyLimit}）：${g.desc}`;
    btn.innerHTML = `
      <span class="tool-emoji">${g.emoji}</span>
      <span class="tool-name">${g.name}</span>
      <span class="tool-cost">${costLabel}</span>
    `;
    btn.addEventListener('click', () => selectTool(`gift:${g.id}`));
    el.giftButtons.appendChild(btn);
  }
}

function setDockTab(tab) {
  activeDockTab = tab;
  el.tabSeed.classList.toggle('active', tab === 'seed');
  el.tabDeco.classList.toggle('active', tab === 'deco');
  el.tabTerrain.classList.toggle('active', tab === 'terrain');
  el.tabGift.classList.toggle('active', tab === 'gift');
  el.seedButtons.classList.toggle('hidden', tab !== 'seed');
  el.decoButtons.classList.toggle('hidden', tab !== 'deco');
  el.terrainButtons.classList.toggle('hidden', tab !== 'terrain');
  el.giftButtons.classList.toggle('hidden', tab !== 'gift');
  if (tab === 'terrain') {
    completeTutorialAction('terraforming');
  } else if (tab === 'gift') {
    completeTutorialAction('gift_visitor');
  }
  renderTutorial();
}

function selectTool(toolId) {
  selectedTool = toolId;
  engine.setSelectedTool(toolId);
  document.querySelectorAll('.tool-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === toolId);
  });
  if (toolId === 'recycle-plant') {
    completeTutorialAction('recycle');
  } else if (toolId === 'repair-deco' || toolId === 'remove-deco') {
    completeTutorialAction('deco_tools');
  }
  renderTutorial();
}

function loadCurrentIslandView(highlightIslandId = null) {
  const ist = state.getIslandState();
  const def = state.getIslandDef();
  const mergedDefs = state.isMergedSanctuary() ? state.getMergedIslandDefs() : null;
  engine.loadIsland(def, ist, mergedDefs, highlightIslandId, state.terrainEdits);
  engine.setTravelerOutfit(state.getOutfitDef(), false);
}

function renderIslandTabs() {
  el.islandTabs.innerHTML = '';
  const mergedCount = state.getMergedIslandDefs().length;
  for (const def of ISLANDS) {
    const ist = state.getIslandState(def.id);
    const btn = document.createElement('button');
    const isStarter = def.id === 'starter';
    const isMergedChild = !isStarter && ist.awakened;
    const isActive = state.currentIslandId === def.id;
    btn.className = `island-tab ${isActive ? 'active' : ''}`;
    btn.disabled = !ist.unlocked;

    const readyHere = Object.values(ist.plants || {}).filter((p) => p.dewReady && !p.withered).length;
    let label = def.name;
    let statusLabel = !ist.unlocked ? '🔒' : '○ 挑戰併入';
    if (isStarter) {
      label = mergedCount >= 2 ? `🏡 光嶼家園 (${mergedCount}/${ISLANDS.length}島)` : def.name;
      statusLabel = !ist.awakened ? '○' : readyHere > 0 ? `✨${readyHere}` : '✦ 主島';
    } else if (isMergedChild) {
      statusLabel = '✓ 已併入';
    }

    btn.innerHTML = `
      <span>${label}</span>
      <span class="island-state-dot">${statusLabel}</span>
    `;
    btn.addEventListener('click', () => switchIsland(def.id));
    el.islandTabs.appendChild(btn);
  }
}

function switchIsland(islandId) {
  const ist = state.getIslandState(islandId);
  if (!ist || !ist.unlocked) return;

  // 若點擊已併入家園的子島，直接帶玩家回到合併後的大浮島《光嶼家園》！
  if (islandId !== 'starter' && ist.awakened && state.islands.starter?.awakened) {
    const def = state.getIslandDef(islandId);
    state.currentIslandId = 'starter';
    state.save();
    loadCurrentIslandView(null);
    audio.playHint();
    closeDrawers();
    refreshAllUI();
    refreshVisitors();
    completeTutorialAction('switch_island');
    renderTutorial();
    showToast(`🏡 《${def.name}》已併入光嶼家園，整座大浮島自由探索中！`, 2100);
    return;
  }

  state.currentIslandId = islandId;
  state.save();
  const def = state.getIslandDef(islandId);
  loadCurrentIslandView(null);
  audio.playHint();
  closeDrawers();
  refreshAllUI();
  refreshVisitors();
  completeTutorialAction('switch_island');
  renderTutorial();
  const toastName = state.isMergedSanctuary() ? state.getSanctuaryDisplayName() : def.name;
  showToast(`🏝️ ${toastName}`, 1600);
}

function updateMobileMoodWeatherLabel() {
  const mDef = MOODS[state.mood] || MOODS.morning;
  const wDef = WEATHERS[state.weather] || WEATHERS.clear;
  el.mobileMoodLabel.textContent = `${mDef.icon}${wDef.icon} ${mDef.label}`;
  el.weatherEffectTag.textContent = `${wDef.label}（${wDef.melodyName}）· ${wDef.effectText}`;
}

function applyMood(moodId, silent = false) {
  state.mood = moodId;
  state.save();
  document.body.dataset.mood = moodId;
  engine.setMood(moodId);
  audio.setMood(moodId);
  el.moodBtns.forEach((b) => b.classList.toggle('active', b.dataset.mood === moodId));
  updateMobileMoodWeatherLabel();
  refreshVisitors();
  if (!silent) {
    audio.playPrismRotate();
    closeDrawers();
    completeTutorialAction('mood_weather');
  }
}

function applyWeather(weatherId, silent = false) {
  if (!WEATHERS[weatherId]) return;
  state.weather = weatherId;
  state.save();
  engine.setWeather(weatherId);
  audio.setWeather(weatherId, !silent);
  el.weatherBtns.forEach((b) => b.classList.toggle('active', b.dataset.weather === weatherId));
  updateMobileMoodWeatherLabel();
  refreshVisitors();
  if (!silent) {
    const wDef = WEATHERS[weatherId];
    closeDrawers();
    showToast(`${wDef.icon} ${wDef.label}【${wDef.melodyName}】· ${wDef.effectText}`, 2300);
    completeTutorialAction('mood_weather');
  }
}

function syncAutoCycleTimer() {
  clearInterval(autoCycleTimer);
  el.btnAutoCycle.classList.toggle('active', state.autoCycle);
  el.btnAutoCycle.textContent = state.autoCycle ? '⏳ 時光緩流：開' : '⏳ 時光緩流：關';
  if (state.autoCycle) {
    autoCycleTimer = setInterval(() => {
      const idx = MOOD_ORDER.indexOf(state.mood);
      const nextMood = MOOD_ORDER[(idx + 1) % MOOD_ORDER.length];
      const nextWeather = state.pickNextWeather(nextMood);
      applyMood(nextMood, true);
      applyWeather(nextWeather, true);
    }, 45000);
  }
}

function syncVisitorGiftMarkers() {
  const map = {};
  for (const id of engine.visitorNodes.keys()) {
    map[id] = state.isVisitorGiftReady(id, state.currentIslandId);
  }
  engine.syncVisitorGifts(map);
}

function refreshVisitors() {
  const activeIds = state.getActiveVisitorIds(state.currentIslandId);
  const prevCount = engine.visitorNodes.size;
  engine.syncVisitors(activeIds);
  syncVisitorGiftMarkers();
  if (engine.visitorNodes.size > prevCount) {
    for (const id of activeIds) {
      if (!state.discoveredVisitors.includes(id)) {
        const vDef = VISITORS.find((v) => v.id === id);
        if (vDef) {
          const prefix = vDef.secret ? '🌟 隱藏訪客 ' : '✨ ';
          showToast(`${prefix}${vDef.emoji} ${vDef.name}帶著禮物造訪了`, 2500);
          break;
        }
      }
    }
  }
}

function refreshAllUI() {
  el.lumenCount.textContent = state.lumen;
  el.essenceCount.textContent = state.essence;
  el.essencePill.classList.toggle('hidden', state.essence <= 0);

  const upkeep = state.getVisitorUpkeepDetail(state.currentIslandId);
  if (upkeep.total > 0) {
    el.upkeepTag.textContent = `-${upkeep.total}`;
    el.upkeepTag.classList.remove('hidden');
    const bgStr = upkeep.bgTotal > 0 ? `（含其餘浮島維繫 -${upkeep.bgTotal}）` : '';
    el.lumenPill.title = `微光露珠：全島訪客每 35 秒共消耗 ${upkeep.total} 微光${bgStr}，不足時訪客會暫離`;
  } else {
    el.upkeepTag.classList.add('hidden');
    el.lumenPill.title = '微光露珠';
  }

  const blessSec = state.getBlessingRemainingSec();
  if (blessSec > 0) {
    el.blessingPill.classList.remove('hidden');
    el.blessingText.textContent = `${state.blessingLabel || '✨ 祝福'} ${blessSec}s`;
  } else {
    el.blessingPill.classList.add('hidden');
  }

  const totalReady = state.getTotalReadyDewCount();
  el.harvestBadge.textContent = totalReady;
  el.btnHarvestAll.classList.toggle('hidden', totalReady === 0);

  const prog = state.getDiscoveryProgress();
  el.guideCount.textContent = `${prog.found}/${prog.total}`;

  const caps = state.getIslandCaps(state.currentIslandId);
  el.tabSeedCap.textContent = `${caps.plantCount}/${caps.plantCap}`;
  el.tabDecoCap.textContent = `${caps.decoCount}/${caps.decoCap}`;

  buildDockButtons();
  renderIslandTabs();
  if (hasEnteredWorld && !state.tutorialDone) renderTutorial();
}

function renderWardrobe() {
  el.wardrobeGrid.innerHTML = '';
  for (const o of OUTFITS) {
    const unlocked = state.unlockedOutfits.includes(o.id);
    const equipped = state.equippedOutfit === o.id;
    const card = document.createElement('div');
    card.className = `guide-item outfit-card ${unlocked ? '' : 'locked'} ${equipped ? 'equipped' : ''} ${o.secret ? 'secret-item' : ''}`;
    const lockedTag = o.secret ? '✨ 隱藏限定（高階極低機率）' : '訪客神祕禮物（極低機率）';
    const lockedDesc = o.secretHint || '與光影訪客互動或送禮時，有極低機率獲贈這套神祕服裝！';
    card.innerHTML = `
      <div class="guide-item-icon">${unlocked ? o.emoji : o.secret ? '👑' : '🎁'}</div>
      <div class="guide-item-name">${unlocked ? o.name : o.secret ? '？？？ 隱藏限定服裝' : '？？？ 神祕服裝'}</div>
      <div class="guide-item-tag">${equipped ? '✦ 穿著中' : unlocked ? (o.secret ? '✨ 隱藏限定 · 點擊換裝' : '點擊換裝') : lockedTag}</div>
      <div class="guide-item-poem">${unlocked ? o.desc : lockedDesc}</div>
      ${
        unlocked
          ? `<div class="outfit-swatch">
              <span class="swatch-dot" style="background:${hexCss(o.cloak)}"></span>
              <span class="swatch-dot" style="background:${hexCss(o.hat)}"></span>
              <span class="swatch-dot" style="background:${hexCss(o.scarf)}"></span>
            </div>`
          : ''
      }
    `;
    if (unlocked) {
      card.addEventListener('click', () => {
        state.equipOutfit(o.id);
        engine.setTravelerOutfit(o, true);
        audio.playGiftReceived();
        renderWardrobe();
        showToast(`${o.emoji} 小旅人換上了《${o.name}》！`, 2000);
      });
    }
    el.wardrobeGrid.appendChild(card);
  }
}

function renderFieldGuide() {
  el.guidePlants.innerHTML = '';
  for (const p of PLANTS) {
    const unlocked = !p.secret || state.isSecretUnlocked(p.id);
    const found = state.discoveredPlants.includes(p.id);
    const foundVariant = state.discoveredPlantVariants.includes(p.id);
    const costTxt = p.cost === 0 ? '免費' : `✦${p.cost}`;
    const variantLine = foundVariant
      ? `🌟 隱藏版：${p.variantName}（露珠+2 · 精華+1）`
      : '✨ 隱藏版：？？？（播種極低機率觸發變異）';
    const card = document.createElement('div');
    card.className = `guide-item ${found ? '' : 'locked'} ${p.secret || foundVariant ? 'secret-item' : ''}`;
    card.innerHTML = `
      <div class="guide-item-icon">${found ? p.emoji : p.secret ? '🌌' : '❔'}</div>
      <div class="guide-item-name">${found ? p.name : p.secret ? (unlocked ? `${p.name}（未播種）` : '？？？ 隱藏植栽') : '未知植栽'}</div>
      <div class="guide-item-tag">${unlocked ? `${p.tag} · ${costTxt} · 露珠✦${p.dewYield}` : '隱藏線索'}</div>
      <div class="guide-item-poem">${found ? p.poem : p.secret ? p.secretHint : '喚醒浮島後播種即可收錄。採收滿次數會化作星光消失並自動獲得精華。'}<br><span style="color:#b8864b;font-weight:600;">${variantLine}</span></div>
    `;
    el.guidePlants.appendChild(card);
  }

  el.guideVisitors.innerHTML = '';
  for (const v of VISITORS) {
    const found = state.discoveredVisitors.includes(v.id);
    const bond = state.getVisitorBondInfo(v.id);
    const valText =
      v.id === 'fox'
        ? `+${bond.skillValue}微光`
        : v.id === 'stardragon'
          ? `+${bond.skillValue}秒祝福`
          : v.id === 'owl'
            ? `-${Math.round(bond.skillValue * 100)}%耗損`
            : `+${Math.round(bond.skillValue * 100)}%`;
    const nextStr = bond.nextMinExp !== null ? `${bond.exp}/${bond.nextMinExp}` : 'MAX';
    const remSec = state.getVisitorCooldownRemainingSec(v.id, state.currentIslandId);
    const cdText = remSec === 0 ? '✨ 可互動' : `⏳ ${formatCooldown(remSec)}`;
    const upkeepText = `消耗 ✦${v.upkeepCost}/35s`;
    const skillLine =
      bond.level >= 2 ? `${v.bondSkillName} ${valText}（${v.tag} · ${upkeepText}）` : `${v.bondDesc}（${v.tag} · ${upkeepText}）`;
    const card = document.createElement('div');
    card.className = `guide-item ${found ? '' : 'locked'} ${v.secret ? 'secret-item' : ''}`;
    card.innerHTML = `
      <div class="guide-item-icon">${found ? v.emoji : v.secret ? '🐉' : '✨'}</div>
      <div class="guide-item-name">${found ? `${v.name} Lv.${bond.level}` : v.secret ? '？？？ 隱藏訪客' : '神祕訪客'}</div>
      <div class="guide-item-tag">${found ? `${bond.title}（${nextStr}）· ${cdText}` : v.tag}</div>
      <div class="guide-item-poem">${found ? skillLine : v.hint}</div>
    `;
    el.guideVisitors.appendChild(card);
  }

  el.guideDecos.innerHTML = '';
  for (const d of DECORATIONS) {
    const unlocked = !d.secret || state.isSecretUnlocked(d.id);
    const card = document.createElement('div');
    card.className = `guide-item ${unlocked ? '' : 'locked'} ${d.secret ? 'secret-item' : ''}`;
    card.innerHTML = `
      <div class="guide-item-icon">${unlocked ? d.emoji : '🔮'}</div>
      <div class="guide-item-name">${unlocked ? d.name : '？？？ 隱藏裝置'}</div>
      <div class="guide-item-tag">${unlocked ? `✦${d.cost} · ${d.tag}` : '隱藏線索'}</div>
      <div class="guide-item-poem">${unlocked ? d.effectShort : d.secretHint}</div>
    `;
    el.guideDecos.appendChild(card);
  }
}

// ==================== 事件綁定 ====================

document.querySelector('.tool-btn[data-tool="interact"]').addEventListener('click', () => {
  selectTool('interact');
});

el.tabSeed.addEventListener('click', () => setDockTab('seed'));
el.tabDeco.addEventListener('click', () => setDockTab('deco'));
el.tabTerrain.addEventListener('click', () => setDockTab('terrain'));
el.tabGift.addEventListener('click', () => setDockTab('gift'));

el.btnToggleLeft.addEventListener('click', () => toggleDrawer('left'));
el.btnToggleRight.addEventListener('click', () => toggleDrawer('right'));
document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
  btn.addEventListener('click', () => closeDrawers());
});

const triggerGentleHint = () => {
  const ok = engine.showGentleHint();
  if (ok) {
    audio.playHint();
    closeDrawers();
    showToast('🦋 跟隨小光蝶調整稜鏡', 2000);
  }
};
el.btnMobileHint.addEventListener('click', triggerGentleHint);

el.btnTutorial.addEventListener('click', () => {
  closeDrawers();
  state.restartTutorial();
  hasEnteredWorld = true;
  renderTutorial();
  audio.playHint();
});

el.btnTutorialSkip.addEventListener('click', () => {
  state.skipTutorial();
  renderTutorial();
  refreshAllUI();
});

el.btnHarvestAll.addEventListener('click', () => {
  const { total, count, islandsTouched, vanishedCount, vanishEssenceTotal, vanishedKeysByIsland } = state.harvestAllIslandsDew();
  if (count > 0) {
    for (let i = 0; i < Math.min(count, 4); i++) {
      setTimeout(() => audio.playHarvest(i), i * 90);
    }
    const vanishedHere = vanishedKeysByIsland[state.currentIslandId] || [];
    for (const vKey of vanishedHere) {
      engine.removePlantMesh(vKey, true);
    }
    const plants = state.getIslandState().plants;
    for (const [key, entry] of Object.entries(plants)) {
      engine.syncPlantMesh(key, entry, false);
    }
    const scope = islandsTouched > 1 ? `全 ${islandsTouched} 島` : '全島';
    const vNote = vanishedCount > 0 ? ` · ${vanishedCount} 株滿採化光 +${vanishEssenceTotal} 🌿精華` : '';
    showToast(`✨ 一鍵領取${scope} ${count} 份微光 (+${total})${vNote}`, 2600);
    if (vanishedHere.length > 0) refreshVisitors();
    refreshAllUI();
  }
});

el.moodBtns.forEach((btn) => {
  btn.addEventListener('click', () => applyMood(btn.dataset.mood));
});

el.weatherBtns.forEach((btn) => {
  btn.addEventListener('click', () => applyWeather(btn.dataset.weather));
});

el.btnAutoCycle.addEventListener('click', () => {
  state.autoCycle = !state.autoCycle;
  state.save();
  syncAutoCycleTimer();
  showToast(state.autoCycle ? '⏳ 時光與氣候緩流已開啟' : '⏳ 已暫停自動流轉', 1800);
});

el.btnAudio.addEventListener('click', () => {
  const muted = audio.toggleMute();
  el.btnAudio.textContent = muted ? '🔇' : '🔊';
  completeTutorialAction('photo_audio');
});

el.btnWardrobe.addEventListener('click', () => {
  closeDrawers();
  renderWardrobe();
  el.wardrobeModal.classList.remove('hidden');
  completeTutorialAction('wardrobe');
});

el.btnCloseWardrobe.addEventListener('click', () => {
  el.wardrobeModal.classList.add('hidden');
});

el.wardrobeModal.addEventListener('click', (e) => {
  if (e.target === el.wardrobeModal) el.wardrobeModal.classList.add('hidden');
});

el.btnFieldGuide.addEventListener('click', () => {
  closeDrawers();
  renderFieldGuide();
  el.guideModal.classList.remove('hidden');
  completeTutorialAction('guide');
});

el.btnCloseGuide.addEventListener('click', () => {
  el.guideModal.classList.add('hidden');
});

el.guideModal.addEventListener('click', (e) => {
  if (e.target === el.guideModal) el.guideModal.classList.add('hidden');
});

function setPhotoMode(enabled) {
  closeDrawers();
  document.body.classList.toggle('photo-mode', enabled);
  el.photoBar.classList.toggle('hidden', !enabled);
}

el.btnPhotoMode.addEventListener('click', () => {
  setPhotoMode(true);
  completeTutorialAction('photo_audio');
});
el.btnExitPhoto.addEventListener('click', () => setPhotoMode(false));

el.btnSnapPhoto.addEventListener('click', () => {
  let newlyRecorded = [];
  for (const id of engine.visitorNodes.keys()) {
    const newly = state.discoverVisitor(id);
    if (newly) newlyRecorded.push(newly.name);
  }
  const dataUrl = engine.captureSnapshotDataUrl();
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `光嶼微瀾_${state.getIslandDef().name}_${Date.now()}.png`;
  a.click();
  audio.playBudLit();
  refreshAllUI();
  showToast(newlyRecorded.length > 0 ? `📸 已存照並收錄 ${newlyRecorded.join('、')}` : '📸 紀念照已儲存', 2200);
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'q' || e.key === 'Q') engine.rotateCameraBy(-Math.PI / 2);
  if (e.key === 'e' || e.key === 'E') engine.rotateCameraBy(Math.PI / 2);
  if (e.key === 'Escape') {
    closeDrawers();
    el.guideModal.classList.add('hidden');
    el.wardrobeModal.classList.add('hidden');
    setPhotoMode(false);
  }
});

window.addEventListener('resize', () => {
  renderTutorial();
});

// 進入世界按鈕
el.btnEnterWorld.addEventListener('click', () => {
  hasEnteredWorld = true;
  audio.init();
  audio.setMood(state.mood);
  audio.setWeather(state.weather, false);
  audio.playBudLit();
  el.welcomeOverlay.classList.add('fade-out');
  setTimeout(() => el.welcomeOverlay.classList.add('hidden'), 750);

  renderTutorial();

  if (state.offlineGift > 0) {
    const dayStr = state.offlineDays >= 1 ? `久違 ${state.offlineDays} 天，` : '';
    showToast(`✨ ${dayStr}歡迎回來！浮島為你凝聚了 +${state.offlineGift} 微光`, 2800);
    state.offlineGift = 0;
  }
});

// 週期性成長、露珠凝結、祝福倒數、隨機訪客輪替與供養結算
setInterval(() => {
  const now = Date.now();
  const changes = state.tickGrowth(now);
  let needUI = false;
  for (const ch of changes) {
    if (ch.islandId === state.currentIslandId) {
      if (ch.type === 'deco_worn') {
        engine.syncDecorationMesh(ch.key, ch.entry, false);
        showToast(`🔧 《${ch.deco.name}》耐久歸零休眠，點擊即可修護`, 2400);
      } else {
        engine.syncPlantMesh(ch.key, ch.entry, ch.type === 'stage');
      }
    }
    needUI = true;
  }

  const upkeepRes = state.tickVisitorUpkeep(now);
  if (upkeepRes) {
    needUI = true;
    if (upkeepRes.departed) {
      showToast(`✨ 微光不足，${upkeepRes.departed.emoji} ${upkeepRes.departed.name}先飛回雲海休息了`, 2800);
      refreshVisitors();
    }
  }

  if (state.isBlessingActive(now) || !el.blessingPill.classList.contains('hidden')) {
    needUI = true;
  }
  refreshVisitors();
  if (needUI) {
    refreshAllUI();
  }
}, 2000);

// 行動裝置 App 生命週期：切到背景立即存檔與暫停音效，回到前景自動恢復
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    state.save();
    audio.suspendForBackground();
  } else {
    audio.resumeFromBackground();
    const changes = state.tickGrowth(Date.now());
    if (changes.length > 0) {
      for (const ch of changes) {
        if (ch.islandId === state.currentIslandId) {
          if (ch.type === 'deco_worn') {
            engine.syncDecorationMesh(ch.key, ch.entry, false);
          } else {
            engine.syncPlantMesh(ch.key, ch.entry, false);
          }
        }
      }
      refreshAllUI();
    }
  }
});

window.addEventListener('pagehide', () => {
  state.save();
  audio.suspendForBackground();
});

// 初始啟動流程
buildDockButtons();
setDockTab('seed');
applyMood(state.mood, true);
applyWeather(state.weather, true);
syncAutoCycleTimer();
loadCurrentIslandView(null);
refreshAllUI();
refreshVisitors();

// 若於 Capacitor 原生 App 內執行，於首幀繪製完成後隱藏原生啟動畫面
if (window.Capacitor?.Plugins?.SplashScreen) {
  requestAnimationFrame(() => {
    window.Capacitor.Plugins.SplashScreen.hide().catch(() => {});
  });
}
