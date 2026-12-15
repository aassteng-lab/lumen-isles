// 《光嶼微瀾》3D 等角低多邊形引擎（Three.js）
// 包含正交等角攝影機、浮島地形、光影折射追蹤、色彩暈染喚醒、四階段幾何植物、小旅人與四大光影訪客

import * as THREE from '../vendor/three.module.min.js';
import { DIRS, MOODS, PLANTS, BEAM_COLORS } from './data.js';

const TILE_STEP = 1.12;
const GRID_OFFSET = 3; // 7x7 置中於 (3, 3)
const BEAM_Y = 0.72;

function tileToWorld(x, z) {
  return new THREE.Vector3((x - GRID_OFFSET) * TILE_STEP, 0, (z - GRID_OFFSET) * TILE_STEP);
}

export class LumenEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.cb = callbacks;

    this.scene = new THREE.Scene();
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    // 等角正交攝影機參數
    this.frustumSize = 11.2;
    this.worldCenter = new THREE.Vector3(0, 0, 0);
    this.islandHalfSpan = 3.2;
    this.camAngle = Math.PI / 4;
    this.targetCamAngle = Math.PI / 4;
    this.camPitch = 0.62; // 經典等角仰角
    this.targetCamPitch = 0.62;
    this.camDist = 26;
    this.camZoom = 1.0;
    this.targetCamZoom = 1.0;

    // 場景群組
    this.worldRoot = new THREE.Group();
    this.islandGroup = new THREE.Group();
    this.opticsGroup = new THREE.Group();
    this.beamsGroup = new THREE.Group();
    this.plantsGroup = new THREE.Group();
    this.decorationsGroup = new THREE.Group();
    this.terrainFxGroup = new THREE.Group();
    this.visitorsGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.cloudsGroup = new THREE.Group();
    this.rainGroup = new THREE.Group();
    this.stardustGroup = new THREE.Group();
    this.snowGroup = new THREE.Group();
    this.galeGroup = new THREE.Group();

    this.worldRoot.add(this.islandGroup);
    this.islandGroup.add(this.opticsGroup);
    this.islandGroup.add(this.beamsGroup);
    this.islandGroup.add(this.terrainFxGroup);
    this.islandGroup.add(this.plantsGroup);
    this.islandGroup.add(this.decorationsGroup);
    this.islandGroup.add(this.visitorsGroup);
    this.islandGroup.add(this.fxGroup);
    this.scene.add(this.worldRoot);
    this.scene.add(this.cloudsGroup);
    this.scene.add(this.rainGroup);
    this.scene.add(this.stardustGroup);
    this.scene.add(this.snowGroup);
    this.scene.add(this.galeGroup);

    // 執行期索引
    this.currentDef = null;
    this.currentState = null;
    this.tileMeshes = new Map();       // "x,z" -> { mesh, topMat, x, z, isWater, hasPillar, walkable, plantable, awakeColor, sleepColor, awakenDelay, awakenProgress }
    this.opticNodes = new Map();       // opticId -> { def, group, crystalMat, targetRotY, lit, petals? }
    this.pillarNodes = [];             // [{ group, trimMat, halo, crystal, light, baseHaloY, isMain, lit, phase }]
    this.plantMeshes = new Map();      // "x,z" -> { group, plantId, variant, stage, dewOrb, halo, variantHalo, phase }
    this.decoMeshes = new Map();       // "x,z" -> { group, decoId, phase, popScale, light?, chimePivot?, halo? }
    this.terrainFxMeshes = new Map();  // "x,z" -> { group, kind, cloud?, halo?, phase }
    this.visitorNodes = new Map();     // visitorId -> { group, type, phase, ... }
    this.particles = [];               // 瞬間粒子效果
    this.ripples = [];                 // 喚醒光環波紋
    this.hintButterfly = null;
    this.hoverTileKey = null;
    this.hoverMarker = null;
    this.traveler = null;
    this.ambientMotes = null;
    this.rainDrops = [];
    this.stardustDrops = [];
    this.snowDrops = [];
    this.galeLeaves = [];
    this.rainEnabled = false;
    this.currentWeather = 'clear';
    this.stormFlash = 0;
    this.currentMood = 'morning';
    this.targetMoodData = MOODS.morning;

    // 互動控制
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.isDragging = false;
    this.dragMoved = false;
    this.dragStart = { x: 0, y: 0 };
    this.lastDragPos = { x: 0, y: 0 };
    this.selectedTool = 'interact';

    this._initRenderer();
    this._initCamera();
    this._initLights();
    this._initClouds();
    this._initAmbientMotes();
    this._initRain();
    this._initStardust();
    this._initSnowAndGale();
    this._initHoverMarker();
    this._initTraveler();
    this._bindEvents();
    this._animate();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.container.appendChild(this.renderer.domElement);
  }

  _initCamera() {
    this.camera = new THREE.OrthographicCamera(-5, 5, 5, -5, -30, 80);
    this._updateFrustum();
    this._updateCameraTransform();
  }

  _updateFrustum() {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    // 直向手機螢幕（aspect < 1）自動等比拉遠視野，確保合併擴張後的大浮島不裁切
    const effectiveHeight = aspect < 1 ? Math.max(this.frustumSize, (this.frustumSize * 0.96) / aspect) : this.frustumSize;
    this.camera.left = (-effectiveHeight * aspect) / 2;
    this.camera.right = (effectiveHeight * aspect) / 2;
    this.camera.top = effectiveHeight / 2;
    this.camera.bottom = -effectiveHeight / 2;
    this.camera.updateProjectionMatrix();
  }

  _initLights() {
    const m = MOODS.morning;
    this.hemiLight = new THREE.HemisphereLight(m.hemiSky, m.hemiGround, m.hemiIntensity);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(m.sunColor, m.sunIntensity);
    this.sunLight.position.set(...m.sunPos);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 42;
    const d = 8.5;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // 柔和補光避免背光面死黑
    this.rimLight = new THREE.DirectionalLight(0xd9e8ff, 0.32);
    this.rimLight.position.set(-9, 6, -10);
    this.scene.add(this.rimLight);
  }

  _initClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.78,
      flatShading: true
    });
    this.cloudMaterial = cloudMat;

    for (let i = 0; i < 14; i++) {
      const puffGroup = new THREE.Group();
      const puffs = 2 + (i % 3);
      for (let j = 0; j < puffs; j++) {
        const radius = 0.55 + Math.random() * 0.65;
        const geo = new THREE.IcosahedronGeometry(radius, 1);
        geo.scale(1.45, 0.55, 1.05);
        const mesh = new THREE.Mesh(geo, cloudMat);
        mesh.position.set((j - 1) * 0.72, (Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.45);
        puffGroup.add(mesh);
      }
      const angle = (i / 14) * Math.PI * 2;
      const dist = 5.4 + Math.random() * 5.2;
      puffGroup.position.set(
        Math.cos(angle) * dist,
        -2.6 - Math.random() * 2.2,
        Math.sin(angle) * dist
      );
      puffGroup.userData = {
        speed: 0.045 + Math.random() * 0.055,
        baseY: puffGroup.position.y,
        phase: Math.random() * Math.PI * 2
      };
      this.cloudsGroup.add(puffGroup);
    }
  }

  _initAmbientMotes() {
    const count = 48;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 11;
      positions[i * 3 + 1] = Math.random() * 4.5 + 0.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 11;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfff3c4,
      size: 0.14,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    this.ambientMotes = new THREE.Points(geo, mat);
    this.scene.add(this.ambientMotes);
  }

  _initRain() {
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xd9eeff,
      transparent: true,
      opacity: 0.36
    });
    const dropGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.55, 4);
    for (let i = 0; i < 95; i++) {
      const drop = new THREE.Mesh(dropGeo, rainMat);
      drop.position.set(
        (Math.random() - 0.5) * 13,
        Math.random() * 9,
        (Math.random() - 0.5) * 13
      );
      drop.rotation.z = 0.12;
      drop.userData = { speed: 6.5 + Math.random() * 3.5 };
      this.rainGroup.add(drop);
      this.rainDrops.push(drop);
    }
    this.rainGroup.visible = false;
  }

  _initStardust() {
    const colors = [0xffe7a8, 0xd8b8ff, 0xa8f0ff];
    const geo = new THREE.OctahedronGeometry(0.055, 0);
    for (let i = 0; i < 64; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 0.78
      });
      const flake = new THREE.Mesh(geo, mat);
      flake.position.set(
        (Math.random() - 0.5) * 12,
        Math.random() * 8,
        (Math.random() - 0.5) * 12
      );
      flake.userData = {
        speed: 0.55 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2
      };
      this.stardustGroup.add(flake);
      this.stardustDrops.push(flake);
    }
    this.stardustGroup.visible = false;
  }

  _initSnowAndGale() {
    // ❄️ 靜雪：柔和白雪結晶
    const snowGeo = new THREE.IcosahedronGeometry(0.055, 0);
    const snowMat = new THREE.MeshBasicMaterial({ color: 0xf7fbff, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 72; i++) {
      const s = new THREE.Mesh(snowGeo, snowMat);
      s.position.set((Math.random() - 0.5) * 13, Math.random() * 8.5, (Math.random() - 0.5) * 13);
      s.userData = { speed: 0.65 + Math.random() * 0.55, phase: Math.random() * Math.PI * 2 };
      this.snowGroup.add(s);
      this.snowDrops.push(s);
    }
    this.snowGroup.visible = false;

    // 💨 疾風：斜飛柔和落葉與花瓣粒子
    const leafGeo = new THREE.BoxGeometry(0.14, 0.025, 0.08);
    const leafColors = [0xc9dbb8, 0xf2d3b3, 0xe8c4cc];
    for (let i = 0; i < 48; i++) {
      const l = new THREE.Mesh(
        leafGeo,
        new THREE.MeshBasicMaterial({ color: leafColors[i % leafColors.length], transparent: true, opacity: 0.78 })
      );
      l.position.set((Math.random() - 0.5) * 14, 0.5 + Math.random() * 6, (Math.random() - 0.5) * 12);
      l.userData = { speed: 3.4 + Math.random() * 2.2, phase: Math.random() * Math.PI * 2 };
      this.galeGroup.add(l);
      this.galeLeaves.push(l);
    }
    this.galeGroup.visible = false;
  }

  _initHoverMarker() {
    const geo = new THREE.RingGeometry(0.36, 0.48, 4);
    geo.rotateX(-Math.PI / 2);
    geo.rotateY(Math.PI / 4);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffe49e,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    this.hoverMarker = new THREE.Mesh(geo, mat);
    this.hoverMarker.position.y = 0.21;
    this.hoverMarker.visible = false;
    this.fxGroup.add(this.hoverMarker);
  }

  _initTraveler() {
    const g = new THREE.Group();

    // 圓錐斗篷
    const cloakMat = new THREE.MeshStandardMaterial({ color: 0xf4ece1, roughness: 0.78, flatShading: true });
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 7), cloakMat);
    cloak.position.y = 0.34;
    cloak.castShadow = true;
    g.add(cloak);

    // 領巾柔光環
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.7 });
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 6, 12), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.56;
    g.add(scarf);

    // 圓潤極簡頭像
    const head = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.15, 1),
      new THREE.MeshStandardMaterial({ color: 0x3b4752, roughness: 0.6, flatShading: true })
    );
    head.position.y = 0.72;
    head.castShadow = true;
    g.add(head);

    // 小帽子
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x7c9c8c, roughness: 0.75, flatShading: true });
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.24, 7), hatMat);
    hat.position.y = 0.88;
    hat.rotation.z = 0.1;
    hat.castShadow = true;
    g.add(hat);

    // 手杖與微光提燈
    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.022, 0.72, 6),
      new THREE.MeshStandardMaterial({ color: 0x8f7763, roughness: 0.85 })
    );
    staff.position.set(0.24, 0.46, 0.08);
    staff.rotation.z = -0.14;
    g.add(staff);

    const lanternPivot = new THREE.Group();
    lanternPivot.position.set(0.32, 0.75, 0.1);
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfff0b8,
      emissive: 0xffc666,
      emissiveIntensity: 1.5,
      roughness: 0.2
    });
    const lanternMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), lanternMat);
    lanternMesh.position.y = -0.14;
    lanternPivot.add(lanternMesh);

    const lanternLight = new THREE.PointLight(0xffd282, 1.35, 3.8);
    lanternLight.position.y = -0.14;
    lanternPivot.add(lanternLight);
    g.add(lanternPivot);

    g.userData = { interactType: 'traveler' };
    g.traverse((obj) => {
      obj.userData.interactType = 'traveler';
    });

    this.traveler = {
      group: g,
      cloakMat,
      hatMat,
      scarfMat,
      lanternMat,
      lanternPivot,
      lanternLight,
      pos: new THREE.Vector3(-1.12, 0.18, 1.12),
      target: new THREE.Vector3(-1.12, 0.18, 1.12),
      pauseTimer: 1.5,
      hopVel: 0,
      hopY: 0,
      spinBoost: 0
    };
    g.position.copy(this.traveler.pos);
    this.islandGroup.add(g);
  }

  // ==================== 載入浮島（支援九宮正方形無縫合體與山河造景） ====================

  loadIsland(islandDef, islandState, mergedDefs = null, highlightIslandId = null, terrainEdits = {}) {
    this.currentDef = islandDef;
    this.currentState = islandState;
    this.clearHintButterfly();

    // 清空既有幾何體
    this._clearGroup(this.opticsGroup);
    this._clearGroup(this.beamsGroup);
    this._clearGroup(this.terrainFxGroup);
    this._clearGroup(this.plantsGroup);
    this._clearGroup(this.decorationsGroup);
    this._clearGroup(this.visitorsGroup);
    this._clearGroup(this.fxGroup);
    this.fxGroup.add(this.hoverMarker);

    // 移除舊地形（保留小旅人與各群組）
    for (let i = this.islandGroup.children.length - 1; i >= 0; i--) {
      const child = this.islandGroup.children[i];
      if (child.userData && child.userData.isTerrain) {
        this.islandGroup.remove(child);
      }
    }

    this.tileMeshes.clear();
    this.opticNodes.clear();
    this.pillarNodes = [];
    this.terrainFxMeshes.clear();
    this.plantMeshes.clear();
    this.decoMeshes.clear();
    this.visitorNodes.clear();

    const isAwakened = Boolean(islandState.awakened);
    const isMergedMode = Boolean(isAwakened && Array.isArray(mergedDefs) && mergedDefs.length > 0);
    const sections = isMergedMode ? mergedDefs : [islandDef];
    const activeEdits = isMergedMode ? terrainEdits || {} : {};

    const terrainGroup = new THREE.Group();
    terrainGroup.userData.isTerrain = true;
    this.islandGroup.add(terrainGroup);

    const tileTopGeo = new THREE.BoxGeometry(1.04, 0.36, 1.04);
    const tileSubGeo = new THREE.BoxGeometry(0.96, 0.42, 0.96);

    const walkableTiles = [];
    let minWX = Infinity;
    let maxWX = -Infinity;
    let minWZ = Infinity;
    let maxWZ = -Infinity;

    this.islandSideMat = null;
    this.islandUnderMat = null;

    for (const sec of sections) {
      const ox = isMergedMode ? sec.mergeOffset?.ox || 0 : 0;
      const oz = isMergedMode ? sec.mergeOffset?.oz || 0 : 0;
      const secAwake = isMergedMode ? true : isAwakened;

      // 合併模式下外圍子島填滿 7×7 四角，9 座島合體時拼成 19×19 工整無缺口大正方形！
      const useOmitted = !isMergedMode || sec.id === 'starter';
      const omitted = new Set(useOmitted ? sec.omittedTiles || [] : []);
      const waterSet = new Set(sec.waterTiles || []);
      const pillarMap = new Map();
      // 合併大浮島模式下，僅保留核心起點島的正中央主石柱發光，其餘併入島石柱化光騰出更大空間！
      const keepPillars = !isMergedMode || sec.id === 'starter';
      if (keepPillars) {
        for (const p of sec.pillars || []) {
          pillarMap.set(`${p.x},${p.z}`, p);
        }
      }
      const opticMap = new Map();
      if (!secAwake) {
        for (const o of sec.optics || []) {
          opticMap.set(`${o.x},${o.z}`, o);
        }
      }

      const sideMat = new THREE.MeshStandardMaterial({
        color: secAwake ? sec.awakePalette.side : sec.sleepPalette.side,
        roughness: 0.88,
        flatShading: true
      });
      if (!this.islandSideMat) this.islandSideMat = sideMat;

      for (let x = 0; x < sec.gridSize; x++) {
        for (let z = 0; z < sec.gridSize; z++) {
          const localKey = `${x},${z}`;
          if (omitted.has(localKey)) continue;

          const gx = x + ox;
          const gz = z + oz;
          const gKey = `${gx},${gz}`;
          if (this.tileMeshes.has(gKey)) continue;

          const worldPos = tileToWorld(gx, gz);
          if (worldPos.x < minWX) minWX = worldPos.x;
          if (worldPos.x > maxWX) maxWX = worldPos.x;
          if (worldPos.z < minWZ) minWZ = worldPos.z;
          if (worldPos.z > maxWZ) maxWZ = worldPos.z;

          const isNaturalWater = waterSet.has(localKey);
          const editKind = activeEdits[gKey] || null;
          const isWaterNow = isNaturalWater || editKind === 'river' || editKind === 'bridge';
          const hasPillar = pillarMap.has(localKey);
          const hasOptic = opticMap.has(localKey);
          const checker = (gx + gz) % 2 === 0;

          const sleepHex = checker ? sec.sleepPalette.topA : sec.sleepPalette.topB;
          const awakeHex = checker ? sec.awakePalette.topA : sec.awakePalette.topB;

          const isFreshMerge = Boolean(highlightIslandId && sec.id === highlightIslandId);
          const topMat = new THREE.MeshStandardMaterial({
            color: isWaterNow
              ? MOODS[this.currentMood].waterColor
              : secAwake && !isFreshMerge
                ? awakeHex
                : sleepHex,
            roughness: isWaterNow ? 0.25 : 0.84,
            metalness: isWaterNow ? 0.08 : 0.02,
            transparent: isWaterNow,
            opacity: isWaterNow ? 0.86 : 1.0,
            flatShading: true
          });
          const topMesh = new THREE.Mesh(tileTopGeo, topMat);
          topMesh.position.set(worldPos.x, isWaterNow ? -0.06 : 0, worldPos.z);
          topMesh.scale.y = isWaterNow ? 0.67 : 1.0;
          topMesh.receiveShadow = true;
          topMesh.castShadow = !isWaterNow;
          topMesh.userData = { interactType: 'tile', key: gKey, x: gx, z: gz };
          terrainGroup.add(topMesh);

          const subMesh = new THREE.Mesh(tileSubGeo, sideMat);
          subMesh.position.set(worldPos.x, -0.34, worldPos.z);
          subMesh.receiveShadow = true;
          terrainGroup.add(subMesh);

          const blockedByTerrain = Boolean(editKind && editKind !== 'bridge');
          const plantable = !isNaturalWater && !hasPillar && !hasOptic && !editKind;
          const walkable = (!isNaturalWater && !hasPillar && !hasOptic && !blockedByTerrain) || editKind === 'bridge';
          if (walkable) walkableTiles.push(worldPos);

          const distFromCenter = Math.hypot(x - GRID_OFFSET, z - GRID_OFFSET);
          this.tileMeshes.set(gKey, {
            mesh: topMesh,
            topMat,
            x: gx,
            z: gz,
            isWater: isWaterNow,
            isNaturalWater,
            terrainEdit: editKind,
            hasPillar,
            walkable,
            plantable,
            sleepColor: new THREE.Color(sleepHex),
            awakeColor: new THREE.Color(awakeHex),
            awakenDelay: isFreshMerge && !isWaterNow ? distFromCenter * 0.12 : -1,
            awakenProgress: secAwake && !isFreshMerge ? 1 : 0
          });
        }
      }

      // 每座子島底部的低多邊形倒錐浮岩層
      const secCenter = tileToWorld(GRID_OFFSET + ox, GRID_OFFSET + oz);
      const underMat = new THREE.MeshStandardMaterial({
        color: secAwake ? sec.awakePalette.under : sec.sleepPalette.under,
        roughness: 0.92,
        flatShading: true
      });
      if (!this.islandUnderMat) this.islandUnderMat = underMat;

      const baseR = sec.id === 'starter' ? 3.2 : 3.7;
      const baseSpire = new THREE.Mesh(new THREE.ConeGeometry(baseR, 3.5, 7), underMat);
      baseSpire.rotation.x = Math.PI;
      baseSpire.position.set(secCenter.x, -2.28, secCenter.z);
      terrainGroup.add(baseSpire);

      const sideSpireOffsets = [
        [-1.6, -1.55, 1.2, 1.35, 1.9],
        [1.7, -1.65, -1.1, 1.25, 1.85],
        [-1.1, -1.7, -1.7, 1.05, 1.75],
        [1.3, -1.6, 1.5, 1.15, 2.0]
      ];
      for (const [sx, sy, sz, r, h] of sideSpireOffsets) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), underMat);
        sp.rotation.x = Math.PI;
        sp.position.set(secCenter.x + sx, sy, secCenter.z + sz);
        terrainGroup.add(sp);
      }

      // 裝飾石碑與發光主石柱
      if (keepPillars) {
        (sec.pillars || []).forEach((p, idx) => {
          const wp = tileToWorld(p.x + ox, p.z + oz);
          const isMain = idx === 0;
          const pillarNode = this._buildPillar(p, sec, secAwake, isMain);
          pillarNode.group.position.set(wp.x, 0.18, wp.z);
          terrainGroup.add(pillarNode.group);
          this.pillarNodes.push(pillarNode);
        });
      }

      // 光學解謎機關：僅於尚未甦醒的獨立解謎浮島顯示
      if (!secAwake) {
        for (const o of sec.optics || []) {
          const currentDir =
            islandState.opticsDirs[o.id] !== undefined ? islandState.opticsDirs[o.id] : o.dir || 0;
          const node = this._buildOpticNode(o, currentDir);
          const wp = tileToWorld(o.x + ox, o.z + oz);
          node.group.position.set(wp.x, 0.18, wp.z);
          this.opticsGroup.add(node.group);
          this.opticNodes.set(o.id, node);
        }
      }

      // 新併入大陸的慶祝粒子與光環
      if (highlightIslandId && sec.id === highlightIslandId) {
        this.spawnBurst(new THREE.Vector3(secCenter.x, 0.9, secCenter.z), sec.awakePalette.accent || 0xffe49c, 28);
        const ringGeo = new THREE.RingGeometry(0.35, 0.65, 32);
        ringGeo.rotateX(-Math.PI / 2);
        const ring = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({
            color: sec.awakePalette.accent || 0xffe49c,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: false
          })
        );
        ring.position.set(secCenter.x, 0.28, secCenter.z);
        this.fxGroup.add(ring);
        this.ripples.push({ mesh: ring, age: 0, maxAge: 2.0 });
      }
    }

    // 計算整座浮島（或合併大浮島）的幾何中心與自動適配鏡頭視野
    if (minWX < Infinity) {
      this.worldCenter.set((minWX + maxWX) / 2, 0, (minWZ + maxWZ) / 2);
      const span = Math.max(maxWX - minWX, maxWZ - minWZ);
      this.islandHalfSpan = Math.max(3.0, span / 2);
      this.frustumSize = isMergedMode ? Math.max(11.0, span * 0.82 + 4.4) : 11.2;
      this.targetCamZoom = 1.0;
      this._updateFrustum();

      // 動態調整太陽陰影覆蓋範圍以完整包覆大浮島
      const shadowHalf = Math.max(8.5, this.islandHalfSpan + 5.5);
      this.sunLight.shadow.camera.left = -shadowHalf;
      this.sunLight.shadow.camera.right = shadowHalf;
      this.sunLight.shadow.camera.top = shadowHalf;
      this.sunLight.shadow.camera.bottom = -shadowHalf;
      this.sunLight.shadow.camera.updateProjectionMatrix();
      this.sunLight.target.position.copy(this.worldCenter);
    }

    // 重建既有山河地形造景（疊翠小山、雲海靈峰、靜瀾河流、雅致木橋）
    for (const [key, kind] of Object.entries(activeEdits)) {
      if (this.tileMeshes.has(key)) {
        this._buildTerrainEditMesh(key, kind, false);
      }
    }

    // 重建既有植栽
    for (const [key, entry] of Object.entries(islandState.plants || {})) {
      if (this.tileMeshes.has(key)) {
        this.syncPlantMesh(key, entry, false);
      }
    }

    // 重建既有佈置小物
    for (const [key, entry] of Object.entries(islandState.decorations || {})) {
      if (this.tileMeshes.has(key)) {
        this.syncDecorationMesh(key, entry, false);
      }
    }

    // 重置小旅人位置到安全可走地塊
    if (walkableTiles.length > 0) {
      const startTile = walkableTiles[Math.floor(walkableTiles.length / 2)];
      this.traveler.pos.set(startTile.x, 0.18, startTile.z);
      this.traveler.target.copy(this.traveler.pos);
      this.traveler.group.position.copy(this.traveler.pos);
    }

    if (isAwakened) {
      const totalBuds = (islandDef.optics || []).filter((o) => o.type === 'bud').length;
      if (this.cb.onPuzzleProgress) {
        this.cb.onPuzzleProgress(totalBuds, totalBuds, true);
      }
    } else {
      this.recomputeBeams(false);
    }
  }

  _buildPillar(p, islandDef, isAwakened = false, isMain = true) {
    const g = new THREE.Group();
    const glowHex = islandDef.awakePalette.accent || 0xffe094;
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd6,
      roughness: 0.82,
      flatShading: true
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: glowHex,
      roughness: 0.35,
      emissive: glowHex,
      emissiveIntensity: isAwakened && isMain ? 1.35 : 0.08
    });

    let apexY = p.height + 0.45;
    if (p.style === 'arch') {
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.24, p.height, 0.34), stoneMat);
      left.position.set(-0.28, p.height / 2, 0);
      left.castShadow = true;
      const right = new THREE.Mesh(new THREE.BoxGeometry(0.24, p.height, 0.34), stoneMat);
      right.position.set(0.28, p.height / 2, 0);
      right.castShadow = true;
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 0.4), stoneMat);
      top.position.set(0, p.height, 0);
      top.castShadow = true;
      const centerBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.28), stoneMat);
      centerBlock.position.set(0, 0.42, 0);
      centerBlock.castShadow = true;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), trimMat);
      gem.position.set(0, p.height - 0.35, 0);
      g.add(left, right, top, centerBlock, gem);
      apexY = p.height + 0.36;
    } else {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.66), stoneMat);
      base.position.y = 0.11;
      base.castShadow = true;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, p.height, 4), stoneMat);
      body.position.y = p.height / 2 + 0.15;
      body.rotation.y = Math.PI / 4;
      body.castShadow = true;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.46), trimMat);
      band.position.y = p.height * 0.62;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.32, 4), stoneMat);
      cap.position.y = p.height + 0.3;
      cap.rotation.y = Math.PI / 4;
      g.add(base, body, band, cap);
      apexY = p.height + 0.58;
    }

    // 過關後專屬：中央主石柱頂端浮現發光核心晶石、旋轉光環與溫暖光暈
    let halo = null;
    let crystal = null;
    let light = null;
    if (isMain) {
      halo = new THREE.Group();
      halo.position.y = apexY;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.024, 6, 24),
        new THREE.MeshBasicMaterial({ color: glowHex, transparent: true, opacity: 0.9 })
      );
      ring.rotation.x = Math.PI / 2;
      crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfff8de,
          emissive: glowHex,
          emissiveIntensity: 1.75,
          roughness: 0.15
        })
      );
      halo.add(ring, crystal);
      halo.visible = isAwakened;
      g.add(halo);

      light = new THREE.PointLight(glowHex, isAwakened ? 2.1 : 0, 6.4);
      light.position.y = apexY + 0.12;
      g.add(light);
    }

    return {
      group: g,
      trimMat,
      halo,
      crystal,
      light,
      baseHaloY: apexY,
      isMain,
      lit: isAwakened && isMain,
      phase: Math.random() * Math.PI * 2
    };
  }

  _buildOpticNode(opt, dir) {
    const group = new THREE.Group();
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0xeae5dc,
      roughness: 0.78,
      flatShading: true
    });

    const node = {
      def: opt,
      group,
      dir,
      targetRotY: DIRS[dir] ? DIRS[dir].rotY : 0,
      lit: opt.type === 'source',
      crystalMat: null,
      floatingMesh: null,
      petals: [],
      light: null,
      chimePivot: null
    };

    if (opt.type === 'source') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.34, 6), pedMat);
      base.position.y = 0.17;
      base.castShadow = true;
      group.add(base);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0xffe49c,
        emissive: 0xffc65c,
        emissiveIntensity: 1.4,
        roughness: 0.2,
        flatShading: true
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
      crystal.position.y = 0.56;
      group.add(crystal);

      // 發射方向指示嘴
      const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), crystalMat);
      nozzle.rotation.x = -Math.PI / 2;
      nozzle.position.set(0, 0.54, -0.34);
      group.add(nozzle);

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.025, 6, 20),
        new THREE.MeshBasicMaterial({ color: 0xffdf99, transparent: true, opacity: 0.8 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.54;
      group.add(halo);

      const light = new THREE.PointLight(0xffd782, 1.3, 4.2);
      light.position.y = 0.75;
      group.add(light);

      group.rotation.y = node.targetRotY;
      node.crystalMat = crystalMat;
      node.floatingMesh = crystal;
      node.light = light;
    } else if (opt.type === 'prism') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.24, 8), pedMat);
      base.position.y = 0.12;
      base.castShadow = true;
      group.add(base);

      // 明確的方向指針底座（讓玩家一眼看懂折射出口）
      const arrowMat = new THREE.MeshStandardMaterial({
        color: 0xd9a256,
        emissive: 0xd9a256,
        emissiveIntensity: 0.35,
        roughness: 0.4
      });
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 3), arrowMat);
      arrow.rotation.x = -Math.PI / 2;
      arrow.position.set(0, 0.25, -0.34);
      group.add(arrow);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0xeef5f7,
        emissive: 0xffe094,
        emissiveIntensity: 0.12,
        roughness: 0.18,
        metalness: 0.1,
        transparent: true,
        opacity: 0.9,
        flatShading: true
      });
      const crystal = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 3), crystalMat);
      crystal.position.y = 0.56;
      crystal.rotation.x = -Math.PI / 2;
      crystal.castShadow = true;
      group.add(crystal);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.39, 0.45, 16),
        new THREE.MeshBasicMaterial({ color: 0xebd3a2, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02;
      group.add(ring);

      group.rotation.y = node.targetRotY;
      node.crystalMat = crystalMat;
      node.floatingMesh = crystal;
      node.arrowMat = arrowMat;

      group.traverse((obj) => {
        obj.userData = { interactType: 'optic', opticId: opt.id };
      });
    } else if (opt.type === 'splitter') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.24, 6), pedMat);
      base.position.y = 0.12;
      base.castShadow = true;
      group.add(base);

      const arrowMat = new THREE.MeshStandardMaterial({
        color: 0xd9a256,
        emissive: 0xd9a256,
        emissiveIntensity: 0.4,
        roughness: 0.35
      });
      // 雙向分光指標（前與後 180°）
      const arrowF = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 3), arrowMat);
      arrowF.rotation.x = -Math.PI / 2;
      arrowF.position.set(0, 0.26, -0.35);
      const arrowB = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 3), arrowMat);
      arrowB.rotation.x = Math.PI / 2;
      arrowB.position.set(0, 0.26, 0.35);
      group.add(arrowF, arrowB);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0xf7eef9,
        emissive: 0xffd280,
        emissiveIntensity: 0.18,
        roughness: 0.16,
        transparent: true,
        opacity: 0.92,
        flatShading: true
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.27, 0), crystalMat);
      crystal.scale.set(0.85, 0.95, 1.45);
      crystal.position.y = 0.56;
      crystal.castShadow = true;
      group.add(crystal);

      group.rotation.y = node.targetRotY;
      node.crystalMat = crystalMat;
      node.floatingMesh = crystal;
      node.arrowMat = arrowMat;

      group.traverse((obj) => {
        obj.userData = { interactType: 'optic', opticId: opt.id };
      });
    } else if (opt.type === 'filter') {
      // 色光風鈴門（支援月光藍 moon 與極光紫 aurora）
      const isAurora = opt.tintColor === 'aurora';
      const tintMain = isAurora ? 0xdcb3ff : 0x9ce8ff;
      const tintEmissive = isAurora ? 0xc280ff : 0x6fd8ff;

      const pillarGeo = new THREE.BoxGeometry(0.14, 1.15, 0.14);
      const pL = new THREE.Mesh(pillarGeo, pedMat);
      pL.position.set(-0.36, 0.57, 0);
      pL.castShadow = true;
      const pR = new THREE.Mesh(pillarGeo, pedMat);
      pR.position.set(0.36, 0.57, 0);
      pR.castShadow = true;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.18), pedMat);
      bar.position.set(0, 1.16, 0);
      bar.castShadow = true;
      group.add(pL, pR, bar);

      const chimePivot = new THREE.Group();
      chimePivot.position.set(0, 1.1, 0);
      const crystalMat = new THREE.MeshStandardMaterial({
        color: tintMain,
        emissive: tintEmissive,
        emissiveIntensity: 0.88,
        roughness: 0.18,
        transparent: true,
        opacity: 0.9,
        flatShading: true
      });
      const chime = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crystalMat);
      chime.scale.set(0.75, 1.45, 0.75);
      chime.position.y = -0.5;
      chimePivot.add(chime);
      group.add(chimePivot);

      if (opt.axis === 'x') {
        group.rotation.y = Math.PI / 2;
      }

      node.crystalMat = crystalMat;
      node.chimePivot = chimePivot;
    } else if (opt.type === 'bud') {
      const req = opt.requireColor || 'gold';
      const coreHex = req === 'aurora' ? 0xd8a6ff : req === 'moon' ? 0x8be4ff : 0xffd578;
      const petalHex = req === 'aurora' ? 0xf2e4fa : req === 'moon' ? 0xd2e8f2 : 0xf4ebe2;

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.18, 6), pedMat);
      base.position.y = 0.09;
      group.add(base);

      const coreMat = new THREE.MeshStandardMaterial({
        color: coreHex,
        emissive: coreHex,
        emissiveIntensity: 0.35,
        roughness: 0.25
      });
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), coreMat);
      core.position.y = 0.5;
      group.add(core);

      const petalMat = new THREE.MeshStandardMaterial({
        color: petalHex,
        emissive: coreHex,
        emissiveIntensity: 0.08,
        roughness: 0.65,
        flatShading: true
      });

      const petals = [];
      for (let i = 0; i < 6; i++) {
        const pivot = new THREE.Group();
        pivot.position.y = 0.22;
        pivot.rotation.y = (i / 6) * Math.PI * 2;

        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 4), petalMat);
        petal.position.set(0, 0.26, 0.12);
        petal.rotation.x = -0.25; // 合攏角度
        petal.castShadow = true;
        pivot.add(petal);
        group.add(pivot);
        petals.push(petal);
      }

      const light = new THREE.PointLight(coreHex, 0.0, 4.5);
      light.position.y = 0.85;
      group.add(light);

      node.crystalMat = coreMat;
      node.petalMat = petalMat;
      node.petals = petals;
      node.floatingMesh = core;
      node.light = light;
    }

    return node;
  }

  // ==================== 光影折射追蹤引擎 ====================

  recomputeBeams(notifyCallbacks = true) {
    if (!this.currentDef || !this.currentState) return { litBuds: 0, totalBuds: 0 };

    this._clearGroup(this.beamsGroup);

    const def = this.currentDef;
    const ist = this.currentState;
    const omitted = new Set(def.omittedTiles || []);
    const pillarSet = new Set((def.pillars || []).map((p) => `${p.x},${p.z}`));
    const opticByPos = new Map();
    for (const o of def.optics || []) {
      opticByPos.set(`${o.x},${o.z}`, o);
    }

    // 重置所有非光源機關點亮狀態
    const prevBudLit = new Map();
    for (const [id, node] of this.opticNodes.entries()) {
      if (node.def.type === 'bud') prevBudLit.set(id, node.lit);
      node.lit = node.def.type === 'source';
      node.litColor = node.def.color || null;
    }

    const queue = [];
    for (const o of def.optics || []) {
      if (o.type === 'source') {
        queue.push({ x: o.x, z: o.z, dir: o.dir, color: o.color || 'gold' });
      }
    }

    const visitedEmissions = new Set();
    const segments = [];
    let guard = 0;

    while (queue.length > 0 && guard < 40) {
      guard++;
      const ray = queue.shift();
      const emitKey = `${ray.x},${ray.z},${ray.dir},${ray.color}`;
      if (visitedEmissions.has(emitKey)) continue;
      visitedEmissions.add(emitKey);

      const d = DIRS[ray.dir];
      let cx = ray.x;
      let cz = ray.z;
      let segStartX = cx;
      let segStartZ = cz;
      let currColor = ray.color;

      for (let step = 1; step <= 8; step++) {
        const nx = cx + d.dx;
        const nz = cz + d.dz;
        const key = `${nx},${nz}`;
        const outOfBounds = nx < 0 || nz < 0 || nx >= def.gridSize || nz >= def.gridSize || omitted.has(key);

        if (outOfBounds) {
          // 延伸一點點至雲海邊緣淡出
          segments.push({
            from: tileToWorld(segStartX, segStartZ),
            to: tileToWorld(cx + d.dx * 0.85, cz + d.dz * 0.85),
            color: currColor,
            fadeEnd: true
          });
          break;
        }

        if (pillarSet.has(key)) {
          segments.push({
            from: tileToWorld(segStartX, segStartZ),
            to: tileToWorld(nx - d.dx * 0.32, nz - d.dz * 0.32),
            color: currColor
          });
          break;
        }

        const hitOptic = opticByPos.get(key);
        if (hitOptic) {
          segments.push({
            from: tileToWorld(segStartX, segStartZ),
            to: tileToWorld(nx, nz),
            color: currColor,
            hitPoint: true
          });

          const hitNode = this.opticNodes.get(hitOptic.id);

          if (hitOptic.type === 'filter') {
            hitNode.lit = true;
            currColor = hitOptic.tintColor || 'moon';
            segStartX = nx;
            segStartZ = nz;
            cx = nx;
            cz = nz;
            continue;
          }

          if (hitOptic.type === 'prism') {
            hitNode.lit = true;
            hitNode.litColor = currColor;
            const pDir = ist.opticsDirs[hitOptic.id];
            queue.push({ x: nx, z: nz, dir: pDir, color: currColor });
            break;
          }

          if (hitOptic.type === 'splitter') {
            hitNode.lit = true;
            hitNode.litColor = currColor;
            const sDir = ist.opticsDirs[hitOptic.id];
            queue.push({ x: nx, z: nz, dir: sDir, color: currColor });
            queue.push({ x: nx, z: nz, dir: (sDir + 2) % 4, color: currColor });
            break;
          }

          if (hitOptic.type === 'bud') {
            if (currColor === hitOptic.requireColor) {
              hitNode.lit = true;
              hitNode.litColor = currColor;
            }
            break;
          }

          // 撞到光源本身
          break;
        }

        cx = nx;
        cz = nz;
      }
    }

    // 繪製柔和雙層發光光束
    for (const seg of segments) {
      this._addBeamMesh(seg.from, seg.to, seg.color, seg.hitPoint);
    }

    // 檢查花苞點亮狀態與是否喚醒整座島
    let totalBuds = 0;
    let litBuds = 0;
    let newlyLitBud = false;

    for (const [id, node] of this.opticNodes.entries()) {
      if (node.def.type === 'bud') {
        totalBuds++;
        if (node.lit) {
          litBuds++;
          if (!prevBudLit.get(id)) newlyLitBud = true;
        }
      }
      // 更新稜鏡與水晶發光強度
      if (node.crystalMat && (node.def.type === 'prism' || node.def.type === 'splitter')) {
        const bc = BEAM_COLORS[node.litColor || 'gold'];
        node.crystalMat.emissive.setHex(bc.hex);
        node.crystalMat.emissiveIntensity = node.lit ? 1.15 : 0.14;
      }
    }

    if (notifyCallbacks && newlyLitBud && this.cb.onBudLit) {
      this.cb.onBudLit();
    }

    if (totalBuds > 0 && litBuds === totalBuds && !ist.awakened && notifyCallbacks) {
      this.triggerAwakenWave();
      if (this.cb.onIslandAwakened) {
        this.cb.onIslandAwakened(def.id);
      }
    }

    if (this.cb.onPuzzleProgress) {
      this.cb.onPuzzleProgress(litBuds, totalBuds, ist.awakened);
    }

    return { litBuds, totalBuds };
  }

  _addBeamMesh(from, to, colorKey, hasHitSpark) {
    const start = new THREE.Vector3(from.x, BEAM_Y, from.z);
    const end = new THREE.Vector3(to.x, BEAM_Y, to.z);
    const diff = new THREE.Vector3().subVectors(end, start);
    const len = diff.length();
    if (len < 0.02) return;

    const palette = BEAM_COLORS[colorKey] || BEAM_COLORS.gold;
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.clone().normalize());

    // 內層高亮核心
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, len, 8),
      new THREE.MeshBasicMaterial({ color: palette.core, transparent: true, opacity: 0.96 })
    );
    core.position.copy(mid);
    core.quaternion.copy(quat);
    this.beamsGroup.add(core);

    // 外層柔光光暈
    const aura = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, len, 10),
      new THREE.MeshBasicMaterial({
        color: palette.hex,
        transparent: true,
        opacity: 0.28,
        depthWrite: false
      })
    );
    aura.position.copy(mid);
    aura.quaternion.copy(quat);
    this.beamsGroup.add(aura);

    if (hasHitSpark) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 8, 8),
        new THREE.MeshBasicMaterial({ color: palette.core, transparent: true, opacity: 0.72, depthWrite: false })
      );
      orb.position.copy(end);
      this.beamsGroup.add(orb);
    }
  }

  // ==================== 喚醒色彩暈染波紋 ====================

  triggerAwakenWave() {
    // 1. 光盤機關化作星光粒子消散，並清空所有光束與光學元件，騰出更多可種植與佈置面積！
    for (const node of this.opticNodes.values()) {
      const pos = node.group.position.clone().add(new THREE.Vector3(0, 0.52, 0));
      this.spawnBurst(pos, 0xffe49c, 8);
    }
    this._clearGroup(this.opticsGroup);
    this._clearGroup(this.beamsGroup);
    this.opticNodes.clear();
    this.clearHintButterfly();

    // 2. 解鎖原本被光盤佔據的所有草地格，並依距離中心由內而外綻放色彩
    for (const tile of this.tileMeshes.values()) {
      if (tile.isWater) continue;
      if (!tile.hasPillar) {
        tile.plantable = true;
        tile.walkable = true;
      }
      const dist = Math.hypot(tile.x - GRID_OFFSET, tile.z - GRID_OFFSET);
      tile.awakenDelay = dist * 0.14;
      tile.awakenProgress = 0;
    }

    // 3. 僅點亮中央主石柱的符文光帶、浮空晶石光環與溫暖光暈
    const accentHex = this.currentDef?.awakePalette?.accent || 0xffe49c;
    for (const pNode of this.pillarNodes) {
      if (pNode.isMain) {
        pNode.lit = true;
        if (pNode.halo) pNode.halo.visible = true;
        const pPos = pNode.group.position.clone().add(new THREE.Vector3(0, pNode.baseHaloY, 0));
        this.spawnBurst(pPos, accentHex, 20);
      }
    }

    // 4. 擴散金色光環
    const ringGeo = new THREE.RingGeometry(0.25, 0.52, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe49c,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.24;
    this.fxGroup.add(ring);
    this.ripples.push({ mesh: ring, age: 0, maxAge: 1.8 });

    // 小旅人開心跳躍
    this.makeTravelerHop();
    this.spawnBurst(new THREE.Vector3(0, 0.8, 0), 0xffe394, 24);
  }

  // ==================== 旋轉稜鏡與光蝶提示 ====================

  rotateOpticVisual(opticId, newDir) {
    const node = this.opticNodes.get(opticId);
    if (!node) return;
    node.dir = newDir;
    node.targetRotY = DIRS[newDir].rotY;
    this.spawnBurst(
      new THREE.Vector3(node.group.position.x, 0.65, node.group.position.z),
      0xffdf99,
      6
    );
    this.recomputeBeams(true);
  }

  showGentleHint() {
    if (!this.currentDef || !this.currentState) return false;
    // 找出第一個尚未對準解答方向的稜鏡或分光水晶
    let targetOptic = null;
    for (const o of this.currentDef.optics) {
      if (o.type === 'prism') {
        if (this.currentState.opticsDirs[o.id] !== o.solutionDir) {
          targetOptic = o;
          break;
        }
      } else if (o.type === 'splitter') {
        if (this.currentState.opticsDirs[o.id] % 2 !== o.solutionDir % 2) {
          targetOptic = o;
          break;
        }
      }
    }
    if (!targetOptic) return false;

    this.clearHintButterfly();
    const wp = tileToWorld(targetOptic.x, targetOptic.z);
    const bGroup = new THREE.Group();
    const wingMat = new THREE.MeshBasicMaterial({
      color: 0xfff0a8,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide
    });
    const wingGeo = new THREE.ConeGeometry(0.14, 0.24, 3);
    wingGeo.rotateZ(Math.PI / 2);
    const wL = new THREE.Mesh(wingGeo, wingMat);
    wL.position.x = -0.1;
    const wR = new THREE.Mesh(wingGeo, wingMat);
    wR.rotation.y = Math.PI;
    wR.position.x = 0.1;
    bGroup.add(wL, wR);

    bGroup.position.set(this.traveler.pos.x, 1.35, this.traveler.pos.z);
    this.fxGroup.add(bGroup);

    this.hintButterfly = {
      group: bGroup,
      wL,
      wR,
      target: new THREE.Vector3(wp.x, 1.35, wp.z),
      life: 6.5
    };
    return true;
  }

  clearHintButterfly() {
    if (this.hintButterfly) {
      this.fxGroup.remove(this.hintButterfly.group);
      this.hintButterfly = null;
    }
  }

  // ==================== 幾何植栽建構與成長同步 ====================

  syncPlantMesh(key, entry, withEffect = true) {
    const existing = this.plantMeshes.get(key);
    if (existing) {
      this.plantsGroup.remove(existing.group);
      this.plantMeshes.delete(key);
    }

    const [x, z] = key.split(',').map(Number);
    const wp = tileToWorld(x, z);
    const plantDef = PLANTS.find((p) => p.id === entry.plantId) || PLANTS[0];

    const g = new THREE.Group();
    g.position.set(wp.x, 0.18, wp.z);

    let halo = null;
    let variantHalo = null;
    const isWithered = Boolean(entry.withered);
    const isVariant = Boolean(entry.variant);
    const stage = isWithered ? 3 : entry.stage || 0;
    const mainColor = isVariant && plantDef.variantColor ? plantDef.variantColor : plantDef.color;
    const glowColor = isVariant && plantDef.variantGlow ? plantDef.variantGlow : plantDef.glowColor;

    if (stage === 0) {
      // 階段 0：微光種子（隱藏變異版在種子期就閃耀一圈星芒環）
      const mound = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.12, 6),
        new THREE.MeshStandardMaterial({ color: isVariant ? 0xa9bfa8 : 0x8ea692, roughness: 0.9, flatShading: true })
      );
      mound.position.y = 0.06;
      const seed = new THREE.Mesh(
        new THREE.OctahedronGeometry(isVariant ? 0.12 : 0.1, 0),
        new THREE.MeshStandardMaterial({
          color: glowColor,
          emissive: glowColor,
          emissiveIntensity: isVariant ? 1.35 : 0.65
        })
      );
      seed.position.y = 0.17;
      g.add(mound, seed);
    } else if (entry.plantId === 'moss') {
      const s = 0.65 + stage * 0.22;
      const mat = new THREE.MeshStandardMaterial({
        color: mainColor,
        emissive: isVariant ? glowColor : 0x000000,
        emissiveIntensity: isVariant ? 0.24 : 0,
        roughness: isVariant ? 0.35 : 0.78,
        flatShading: true
      });
      const puffs = [
        [0, 0.14 * s, 0, 0.24 * s],
        [-0.17 * s, 0.1 * s, 0.12 * s, 0.16 * s],
        [0.16 * s, 0.11 * s, -0.1 * s, 0.17 * s]
      ];
      for (const [px, py, pz, r] of puffs) {
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
        m.position.set(px, py, pz);
        m.castShadow = true;
        g.add(m);
      }
      if (stage >= 2) {
        const orb = new THREE.Mesh(
          new THREE.IcosahedronGeometry(isVariant ? 0.1 : 0.085, 0),
          new THREE.MeshStandardMaterial({
            color: glowColor,
            emissive: glowColor,
            emissiveIntensity: stage === 3 ? 1.65 : 1.0
          })
        );
        orb.position.y = 0.44 * s;
        g.add(orb);
        halo = orb;
      }
    } else if (entry.plantId === 'reed') {
      const count = stage === 1 ? 3 : 5;
      const hScale = 0.55 + stage * 0.26;
      const mat = new THREE.MeshStandardMaterial({
        color: mainColor,
        emissive: isVariant ? glowColor : 0x000000,
        emissiveIntensity: isVariant ? 0.2 : 0,
        roughness: isVariant ? 0.4 : 0.7,
        flatShading: true
      });
      const tipMat = new THREE.MeshStandardMaterial({
        color: glowColor,
        emissive: glowColor,
        emissiveIntensity: isVariant ? 1.15 : stage >= 2 ? 0.7 : 0.2
      });
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const h = (0.45 + (i % 3) * 0.16) * hScale;
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.065, h, 3), mat);
        blade.position.set(Math.cos(ang) * 0.14, h / 2, Math.sin(ang) * 0.14);
        blade.rotation.z = Math.cos(ang) * 0.16;
        blade.rotation.x = Math.sin(ang) * 0.16;
        blade.castShadow = true;
        g.add(blade);
        if ((stage >= 2 && i % 2 === 0) || (isVariant && stage >= 1)) {
          const tip = new THREE.Mesh(new THREE.OctahedronGeometry(isVariant ? 0.068 : 0.055, 0), tipMat);
          tip.position.set(Math.cos(ang) * 0.18, h + 0.04, Math.sin(ang) * 0.18);
          g.add(tip);
        }
      }
    } else if (entry.plantId === 'lotus') {
      const s = 0.6 + stage * 0.2;
      const leafMat = new THREE.MeshStandardMaterial({
        color: isVariant ? 0x9ec4b8 : 0x86ab95,
        roughness: 0.78,
        flatShading: true
      });
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * s, 0.28 * s, 0.05, 7), leafMat);
      pad.position.y = 0.03;
      g.add(pad);

      const petalMat = new THREE.MeshStandardMaterial({
        color: mainColor,
        emissive: glowColor,
        emissiveIntensity: isVariant ? 0.42 : stage === 3 ? 0.28 : 0.1,
        roughness: isVariant ? 0.35 : 0.55,
        flatShading: true
      });
      const petals = stage === 1 ? 4 : isVariant ? 8 : 6;
      for (let i = 0; i < petals; i++) {
        const ang = (i / petals) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.ConeGeometry(0.11 * s, 0.34 * s, 4), petalMat);
        p.position.set(Math.cos(ang) * 0.12 * s, 0.18 * s, Math.sin(ang) * 0.12 * s);
        p.rotation.y = -ang;
        p.rotation.z = -0.55;
        p.castShadow = true;
        g.add(p);
      }
      if (stage >= 2) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.18 * s, 0.022, 6, 18),
          new THREE.MeshStandardMaterial({
            color: glowColor,
            emissive: glowColor,
            emissiveIntensity: 1.3
          })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.48 * s;
        g.add(ring);
        halo = ring;
      }
    } else if (entry.plantId === 'starbell') {
      const s = 0.58 + stage * 0.22;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.08, 0.32 * s, 5),
        new THREE.MeshStandardMaterial({ color: isVariant ? 0xb5adb8 : 0x998473, roughness: 0.88 })
      );
      trunk.position.y = 0.16 * s;
      g.add(trunk);

      const foliageMat = new THREE.MeshStandardMaterial({
        color: mainColor,
        emissive: isVariant ? glowColor : 0x000000,
        emissiveIntensity: isVariant ? 0.22 : 0,
        roughness: isVariant ? 0.38 : 0.72,
        flatShading: true
      });
      const tiers = stage === 1 ? 1 : stage === 2 ? 2 : 3;
      for (let t = 0; t < tiers; t++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry((0.32 - t * 0.07) * s, 0.38 * s, 6), foliageMat);
        cone.position.y = (0.38 + t * 0.22) * s;
        cone.castShadow = true;
        g.add(cone);
      }
      if (stage >= 2) {
        const bellMat = new THREE.MeshStandardMaterial({
          color: glowColor,
          emissive: glowColor,
          emissiveIntensity: isVariant ? 1.7 : 1.35
        });
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(isVariant ? 0.105 : 0.085, 0), bellMat);
        star.position.y = (0.4 + tiers * 0.24) * s;
        g.add(star);
        halo = star;
      }
    } else if (entry.plantId === 'moonveil') {
      // 隱藏植栽：月魄晶蓮（隱藏變異版為金紫永恆星輝蓮）
      const s = 0.62 + stage * 0.2;
      const petalMat = new THREE.MeshStandardMaterial({
        color: mainColor,
        emissive: isVariant ? 0xffc675 : 0xa996ff,
        emissiveIntensity: isVariant ? 0.68 : stage === 3 ? 0.55 : 0.25,
        transparent: true,
        opacity: 0.92,
        roughness: 0.18,
        flatShading: true
      });
      const petals = stage === 1 ? 5 : 8;
      for (let i = 0; i < petals; i++) {
        const ang = (i / petals) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.ConeGeometry(0.1 * s, 0.42 * s, 4), petalMat);
        p.position.set(Math.cos(ang) * 0.14 * s, 0.2 * s, Math.sin(ang) * 0.14 * s);
        p.rotation.y = -ang;
        p.rotation.z = -0.52;
        p.castShadow = true;
        g.add(p);
      }
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11 * s, 0),
        new THREE.MeshStandardMaterial({
          color: glowColor,
          emissive: glowColor,
          emissiveIntensity: 1.65
        })
      );
      core.position.y = 0.28 * s;
      g.add(core);

      if (stage >= 2) {
        const ringGroup = new THREE.Group();
        ringGroup.position.y = 0.56 * s;
        const r1 = new THREE.Mesh(
          new THREE.TorusGeometry(0.22 * s, 0.018, 6, 20),
          new THREE.MeshBasicMaterial({ color: isVariant ? 0xffe49e : 0xa6ecff })
        );
        r1.rotation.x = Math.PI / 2.4;
        const r2 = new THREE.Mesh(
          new THREE.TorusGeometry(0.16 * s, 0.015, 6, 18),
          new THREE.MeshBasicMaterial({ color: isVariant ? 0xd9a6ff : 0xffe49e })
        );
        r2.rotation.y = Math.PI / 3;
        ringGroup.add(r1, r2);
        g.add(ringGroup);
        halo = ringGroup;
      }
    } else if (entry.plantId === 'bamboo_sprout') {
      // 🎋 雲竹（隱藏變異版：翠玉金節竹）
      const s = 0.58 + stage * 0.22;
      const stalkMat = new THREE.MeshStandardMaterial({
        color: mainColor,
        emissive: isVariant ? glowColor : 0x000000,
        emissiveIntensity: isVariant ? 0.25 : 0,
        roughness: isVariant ? 0.35 : 0.7,
        flatShading: true
      });
      const leafMat = new THREE.MeshStandardMaterial({
        color: isVariant ? glowColor : 0xa3d4a8,
        emissive: glowColor,
        emissiveIntensity: isVariant ? 0.45 : 0.12,
        flatShading: true
      });
      const stalks = stage === 1 ? [[0, 0, 0.65]] : [[-0.12, 0.06, 0.95], [0.14, -0.06, 0.78], [0.02, -0.14, 0.58]];
      for (const [sx, sz, hBase] of stalks) {
        const h = hBase * s;
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, h, 5), stalkMat);
        cyl.position.set(sx, h / 2, sz);
        cyl.castShadow = true;
        g.add(cyl);
        if (stage >= 2) {
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 3), leafMat);
          leaf.position.set(sx + 0.08, h - 0.04, sz);
          leaf.rotation.z = -0.9;
          g.add(leaf);
        }
      }
      if (stage >= 2) {
        const dew = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.07, 0),
          new THREE.MeshStandardMaterial({ color: glowColor, emissive: glowColor, emissiveIntensity: 1.3 })
        );
        dew.position.y = 1.05 * s;
        g.add(dew);
        halo = dew;
      }
    } else if (entry.plantId === 'sunflower') {
      // 🌻 琥珀陽花（隱藏變異版：日冕星輪花）
      const s = 0.58 + stage * 0.22;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.05, 0.65 * s, 5),
        new THREE.MeshStandardMaterial({ color: 0x7ca682, roughness: 0.78 })
      );
      stem.position.y = 0.32 * s;
      stem.castShadow = true;
      g.add(stem);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.68 * s, 0);
      headGroup.rotation.x = 0.22;
      const centerMat = new THREE.MeshStandardMaterial({
        color: isVariant ? 0xffe49e : 0x7a563e,
        emissive: isVariant ? glowColor : 0x5c3818,
        emissiveIntensity: isVariant ? 1.15 : 0.15,
        flatShading: true
      });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.14 * s, 0.06, 8), centerMat);
      disc.rotation.x = Math.PI / 2;
      headGroup.add(disc);

      const petalMat = new THREE.MeshStandardMaterial({
        color: mainColor,
        emissive: glowColor,
        emissiveIntensity: isVariant ? 0.55 : stage >= 2 ? 0.25 : 0.08,
        roughness: 0.42,
        flatShading: true
      });
      const pCount = stage === 1 ? 6 : isVariant ? 12 : 10;
      for (let i = 0; i < pCount; i++) {
        const ang = (i / pCount) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.ConeGeometry(0.065 * s, 0.22 * s, 3), petalMat);
        p.position.set(Math.cos(ang) * 0.19 * s, Math.sin(ang) * 0.19 * s, 0);
        p.rotation.z = ang - Math.PI / 2;
        headGroup.add(p);
      }
      g.add(headGroup);
      if (stage >= 2) halo = headGroup;
    } else if (entry.plantId === 'prism_tree') {
      // 🌸 隱藏植栽：幻晶櫻木（隱藏變異版：星霜琉璃櫻）
      const s = 0.6 + stage * 0.22;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.09, 0.56 * s, 6),
        new THREE.MeshStandardMaterial({ color: isVariant ? 0xa9b3c4 : 0x8f746c, roughness: 0.85, flatShading: true })
      );
      trunk.position.y = 0.28 * s;
      trunk.castShadow = true;
      g.add(trunk);

      const canopyMat = new THREE.MeshStandardMaterial({
        color: mainColor,
        emissive: glowColor,
        emissiveIntensity: isVariant ? 0.48 : stage === 3 ? 0.3 : 0.14,
        transparent: true,
        opacity: 0.92,
        roughness: 0.28,
        flatShading: true
      });
      const puffs =
        stage === 1
          ? [[0, 0.58 * s, 0, 0.22 * s]]
          : [
              [0, 0.68 * s, 0, 0.28 * s],
              [-0.19 * s, 0.56 * s, 0.11 * s, 0.2 * s],
              [0.18 * s, 0.58 * s, -0.1 * s, 0.21 * s]
            ];
      for (const [cx, cy, cz, r] of puffs) {
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), canopyMat);
        m.position.set(cx, cy, cz);
        m.castShadow = true;
        g.add(m);
      }
      if (stage >= 2) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.28 * s, 0.018, 6, 20),
          new THREE.MeshBasicMaterial({ color: glowColor })
        );
        ring.rotation.x = Math.PI / 2.2;
        ring.position.y = 0.94 * s;
        g.add(ring);
        halo = ring;
      }
    }

    // 隱藏變異版專屬流光星環（所有階段皆清晰辨識為稀有限定變種！）
    if (isVariant && !isWithered) {
      const vh = new THREE.Group();
      const ringRadius = stage === 0 ? 0.2 : 0.28;
      const vRing = new THREE.Mesh(
        new THREE.TorusGeometry(ringRadius, 0.016, 6, 22),
        new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.88 })
      );
      vRing.rotation.x = Math.PI / 2.2;
      const vSpark = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.055, 0),
        new THREE.MeshBasicMaterial({ color: 0xfff8de })
      );
      vSpark.position.set(ringRadius, 0, 0);
      vh.add(vRing, vSpark);
      vh.position.y = stage === 0 ? 0.24 : 0.38 + stage * 0.12;
      g.add(vh);
      variantHalo = vh;
    }

    // 若進入「謝幕歸土期」，將植栽染上柔和暖秋金褐色並浮出歸土精華光球
    let dewOrb = null;
    if (isWithered) {
      g.traverse((obj) => {
        if (obj.isMesh && obj.material && obj.material.color) {
          obj.material = obj.material.clone();
          obj.material.color.lerp(new THREE.Color(0xcab698), 0.72);
          if (obj.material.emissive) obj.material.emissiveIntensity = 0.06;
        }
      });
      g.rotation.x = 0.14;
      dewOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.105, 0),
        new THREE.MeshStandardMaterial({
          color: 0xdff5d8,
          emissive: 0x8fd6a0,
          emissiveIntensity: 1.25,
          roughness: 0.2
        })
      );
      dewOrb.position.y = 0.9;
      dewOrb.userData = { interactType: 'plant', key };
      g.add(dewOrb);
    } else if (entry.dewReady) {
      dewOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfff5c9,
          emissive: 0xffcf6e,
          emissiveIntensity: 1.6,
          roughness: 0.12
        })
      );
      dewOrb.position.y = 0.95;
      dewOrb.userData = { interactType: 'dew', key };
      g.add(dewOrb);
    }

    g.traverse((obj) => {
      if (!obj.userData.interactType) {
        obj.userData = { interactType: 'plant', key };
      }
    });

    this.plantsGroup.add(g);
    this.plantMeshes.set(key, {
      group: g,
      plantId: entry.plantId,
      variant: isVariant,
      stage,
      dewOrb,
      halo,
      variantHalo,
      phase: Math.random() * Math.PI * 2,
      popScale: withEffect ? 0.1 : 1.0
    });

    if (withEffect) {
      if (isVariant) {
        this.spawnBurst(new THREE.Vector3(wp.x, 0.62, wp.z), glowColor, 16);
        this.spawnBurst(new THREE.Vector3(wp.x, 0.5, wp.z), 0xfff8de, 10);
      } else {
        this.spawnBurst(new THREE.Vector3(wp.x, 0.55, wp.z), glowColor, 10);
      }
      this.makeTravelerHop();
    }
  }

  removePlantMesh(key, withEffect = true) {
    const existing = this.plantMeshes.get(key);
    if (!existing) return;
    if (withEffect) {
      this.spawnBurst(existing.group.position.clone().add(new THREE.Vector3(0, 0.45, 0)), 0xbbf2c8, 12);
    }
    this.plantsGroup.remove(existing.group);
    this.plantMeshes.delete(key);
  }

  // ==================== 山岳、靈峰、河流、木橋 3D 造景系統 ====================

  syncTerrainEdit(key, newKind, withEffect = true) {
    const tile = this.tileMeshes.get(key);
    if (!tile) return;

    tile.terrainEdit = newKind || null;
    const isWaterNow = Boolean(tile.isNaturalWater || newKind === 'river' || newKind === 'bridge');
    tile.isWater = isWaterNow;
    tile.plantable = !tile.isNaturalWater && !tile.hasPillar && !newKind;
    tile.walkable = (!tile.isNaturalWater && !tile.hasPillar && (!newKind || newKind === 'bridge')) || newKind === 'bridge';

    if (isWaterNow) {
      tile.topMat.color.setHex(MOODS[this.currentMood].waterColor);
      tile.topMat.roughness = 0.25;
      tile.topMat.metalness = 0.08;
      tile.topMat.transparent = true;
      tile.topMat.opacity = 0.86;
      tile.mesh.position.y = -0.06;
      tile.mesh.scale.y = 0.67;
      tile.mesh.castShadow = false;
    } else {
      tile.topMat.color.copy(tile.awakeColor);
      tile.topMat.roughness = 0.84;
      tile.topMat.metalness = 0.02;
      tile.topMat.transparent = false;
      tile.topMat.opacity = 1.0;
      tile.mesh.position.y = 0;
      tile.mesh.scale.y = 1.0;
      tile.mesh.castShadow = true;
    }
    tile.topMat.needsUpdate = true;

    this._buildTerrainEditMesh(key, newKind, withEffect);
  }

  _buildTerrainEditMesh(key, kind, withEffect = false) {
    const existing = this.terrainFxMeshes.get(key);
    if (existing) {
      this.terrainFxGroup.remove(existing.group);
      this.terrainFxMeshes.delete(key);
    }

    const [x, z] = key.split(',').map(Number);
    const wp = tileToWorld(x, z);

    if (!kind) {
      if (withEffect) this.spawnBurst(new THREE.Vector3(wp.x, 0.35, wp.z), 0xc7e6c3, 10);
      return;
    }

    const g = new THREE.Group();
    g.position.set(wp.x, 0.18, wp.z);
    let cloud = null;
    let halo = null;

    if (kind === 'hill') {
      // ⛰️ 疊翠小山：莫蘭迪青翠雙層低多邊形山峰
      const rockMat = new THREE.MeshStandardMaterial({ color: 0xbcb3a6, roughness: 0.9, flatShading: true });
      const mossMat = new THREE.MeshStandardMaterial({ color: 0x85ab8f, roughness: 0.82, flatShading: true });
      const mainPeak = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.08, 6), mossMat);
      mainPeak.position.set(-0.04, 0.54, -0.04);
      mainPeak.castShadow = true;
      mainPeak.receiveShadow = true;
      const sidePeak = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.68, 5), rockMat);
      sidePeak.position.set(0.24, 0.34, 0.2);
      sidePeak.castShadow = true;
      const smallStone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), rockMat);
      smallStone.position.set(-0.28, 0.12, 0.24);
      g.add(mainPeak, sidePeak, smallStone);
    } else if (kind === 'peak') {
      // 🏔️ 雲海靈峰：高聳雪頂雙峰＋金石光帶＋環繞小浮雲
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.85, flatShading: true });
      const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fafc, roughness: 0.55, flatShading: true });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xffdf91,
        emissive: 0xffc65c,
        emissiveIntensity: 0.9
      });
      const mainBody = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.65, 6), stoneMat);
      mainBody.position.set(0, 0.82, 0);
      mainBody.castShadow = true;
      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.64, 6), snowMat);
      snowCap.position.set(0, 1.38, 0);
      const subPeak = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.98, 5), stoneMat);
      subPeak.position.set(0.26, 0.49, 0.22);
      subPeak.castShadow = true;
      const subSnow = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.35, 5), snowMat);
      subSnow.position.set(0.26, 0.84, 0.22);

      halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 6, 20), goldMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 1.72;

      cloud = new THREE.Group();
      const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.78,
        roughness: 0.9,
        flatShading: true
      });
      const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), cloudMat);
      c1.scale.set(1.5, 0.6, 1.1);
      c1.position.set(0.38, 1.05, 0);
      const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), cloudMat);
      c2.scale.set(1.4, 0.6, 1.0);
      c2.position.set(-0.36, 0.92, 0.14);
      cloud.add(c1, c2);

      g.add(mainBody, snowCap, subPeak, subSnow, halo, cloud);
    } else if (kind === 'river') {
      // 🌊 靜瀾河流：水面流光波紋與岸邊小卵石
      const rippleMat = new THREE.MeshBasicMaterial({
        color: 0xe8fbff,
        transparent: true,
        opacity: 0.58
      });
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.015, 0.06), rippleMat);
      r1.position.set(-0.1, -0.1, -0.14);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.015, 0.05), rippleMat);
      r2.position.set(0.14, -0.1, 0.16);
      const pebbleMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc3, roughness: 0.85, flatShading: true });
      const p1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), pebbleMat);
      p1.scale.set(1.2, 0.55, 1);
      p1.position.set(-0.38, -0.08, 0.36);
      g.add(r1, r2, p1);
      halo = r1;
    } else if (kind === 'bridge') {
      // 🌉 雅致木橋：橫跨河面的莫蘭迪拱橋＋兩側護欄與橋頭小燈
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xc8a382, roughness: 0.78, flatShading: true });
      const railMat = new THREE.MeshStandardMaterial({ color: 0x9c785c, roughness: 0.8, flatShading: true });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.09, 0.62), woodMat);
      deck.position.y = 0.06;
      deck.castShadow = true;
      deck.receiveShadow = true;
      const archCenter = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.6), woodMat);
      archCenter.position.y = 0.11;
      g.add(deck, archCenter);

      for (const rz of [-0.28, 0.28]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.05, 0.05), railMat);
        rail.position.set(0, 0.28, rz);
        g.add(rail);
        for (const rx of [-0.42, 0, 0.42]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), railMat);
          post.position.set(rx, 0.17, rz);
          g.add(post);
        }
      }
      const lamp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.055, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe8a3 })
      );
      lamp.position.set(0, 0.34, 0.28);
      g.add(lamp);
    }

    // 讓所有造景物點擊時都能回傳所屬地塊 key，方便復原草地或架設木橋！
    g.traverse((obj) => {
      obj.userData = { interactType: 'tile', key, x, z };
    });

    this.terrainFxGroup.add(g);
    this.terrainFxMeshes.set(key, {
      group: g,
      kind,
      cloud,
      halo,
      phase: Math.random() * Math.PI * 2,
      popScale: withEffect ? 0.1 : 1.0
    });

    if (withEffect) {
      const burstCol = kind === 'river' ? 0x99e6ff : kind === 'peak' ? 0xffe49e : 0xb5e8b8;
      this.spawnBurst(new THREE.Vector3(wp.x, 0.65, wp.z), burstCol, 18);
      this.makeTravelerHop();
    }
  }

  // ==================== 佈置小物建構與互動 ====================

  syncDecorationMesh(key, entry, withEffect = true) {
    this.removeDecorationMesh(key, false);
    const [x, z] = key.split(',').map(Number);
    const wp = tileToWorld(x, z);
    const g = new THREE.Group();
    g.position.set(wp.x, 0.18, wp.z);

    let light = null;
    let chimePivot = null;
    let halo = null;
    let orreryRings = null;

    if (entry.decoId === 'lantern') {
      // 暖光石燈
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe3ddd3, roughness: 0.85, flatShading: true });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.36), stoneMat);
      base.position.y = 0.06;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), stoneMat);
      post.position.y = 0.28;
      post.castShadow = true;
      const mid = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.34), stoneMat);
      mid.position.y = 0.46;
      const glow = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfff0b8,
          emissive: 0xffbe59,
          emissiveIntensity: 1.55
        })
      );
      glow.position.y = 0.59;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.2, 4), stoneMat);
      roof.position.y = 0.78;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;

      light = new THREE.PointLight(0xffcb78, 1.1, 3.8);
      light.position.y = 0.65;
      g.add(base, post, mid, glow, roof, light);
    } else if (entry.decoId === 'bench') {
      // 木質長椅
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xc29e7e, roughness: 0.82, flatShading: true });
      const legGeo = new THREE.BoxGeometry(0.08, 0.2, 0.28);
      const legL = new THREE.Mesh(legGeo, woodMat);
      legL.position.set(-0.26, 0.1, 0);
      const legR = new THREE.Mesh(legGeo, woodMat);
      legR.position.set(0.26, 0.1, 0);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.32), woodMat);
      seat.position.y = 0.22;
      seat.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.06), woodMat);
      back.position.set(0, 0.36, -0.13);
      back.rotation.x = -0.14;
      back.castShadow = true;
      const cushion = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.06, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x8db4a2, roughness: 0.75, flatShading: true })
      );
      cushion.position.set(0.14, 0.28, 0.01);
      g.add(legL, legR, seat, back, cushion);
    } else if (entry.decoId === 'chime') {
      // 微風風鈴
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xbda289, roughness: 0.8, flatShading: true });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 6), woodMat);
      base.position.y = 0.04;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.88, 6), woodMat);
      pole.position.set(-0.14, 0.48, 0);
      pole.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.045), woodMat);
      arm.position.set(0.02, 0.9, 0);
      g.add(base, pole, arm);

      chimePivot = new THREE.Group();
      chimePivot.position.set(0.14, 0.88, 0);
      const bell = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.65),
        new THREE.MeshStandardMaterial({
          color: 0xc2ecff,
          emissive: 0x89d6ff,
          emissiveIntensity: 0.55,
          transparent: true,
          opacity: 0.88,
          flatShading: true
        })
      );
      bell.position.y = -0.16;
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.22, 0.012),
        new THREE.MeshStandardMaterial({ color: 0xf7dcd8, roughness: 0.6 })
      );
      strip.position.y = -0.36;
      chimePivot.add(bell, strip);
      g.add(chimePivot);
    } else if (entry.decoId === 'cairn') {
      // 微縮石塔
      const colors = [0xd8d3cb, 0xc7c2ba, 0xb8c4bc, 0xe8dfd1];
      let y = 0.08;
      const radii = [0.24, 0.18, 0.13, 0.09];
      radii.forEach((r, idx) => {
        const stone = new THREE.Mesh(
          new THREE.IcosahedronGeometry(r, 1),
          new THREE.MeshStandardMaterial({ color: colors[idx], roughness: 0.86, flatShading: true })
        );
        stone.scale.set(1.15, 0.58, 1.05);
        stone.position.set((idx % 2 === 0 ? 1 : -1) * 0.02, y, 0);
        stone.castShadow = true;
        g.add(stone);
        y += r * 0.98;
      });
      halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.018, 6, 18),
        new THREE.MeshStandardMaterial({ color: 0xffe094, emissive: 0xffc966, emissiveIntensity: 1.2 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = y + 0.08;
      g.add(halo);
    } else if (entry.decoId === 'tent') {
      // 星光帳棚
      const fabricMat = new THREE.MeshStandardMaterial({ color: 0xf5ece0, roughness: 0.78, flatShading: true });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xd99272, roughness: 0.72, flatShading: true });
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.68, 4), fabricMat);
      body.position.y = 0.34;
      body.rotation.y = Math.PI / 4;
      body.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 4), trimMat);
      cap.position.y = 0.6;
      cap.rotation.y = Math.PI / 4;
      const door = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.34, 3),
        new THREE.MeshStandardMaterial({
          color: 0xffebb8,
          emissive: 0xffc66e,
          emissiveIntensity: 1.3
        })
      );
      door.position.set(0, 0.17, 0.23);
      const flag = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.07, 0.015),
        new THREE.MeshBasicMaterial({ color: 0xffd584 })
      );
      flag.position.set(0.07, 0.76, 0);
      light = new THREE.PointLight(0xffcb78, 0.95, 3.4);
      light.position.set(0, 0.32, 0.32);
      g.add(body, cap, door, flag, light);
      chimePivot = flag;
    } else if (entry.decoId === 'orrery') {
      // 隱藏裝置：穹光渾天儀（三軸自轉金銀星環＋核心微光星體）
      const baseMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd6, roughness: 0.72, flatShading: true });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.16, 8), baseMat);
      base.position.y = 0.08;
      base.castShadow = true;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.34, 6), baseMat);
      stem.position.y = 0.28;
      g.add(base, stem);

      const orbCenter = new THREE.Group();
      orbCenter.position.y = 0.66;
      const coreStar = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfff5c9,
          emissive: 0xffd275,
          emissiveIntensity: 1.65
        })
      );
      orbCenter.add(coreStar);

      const ringGold = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.018, 6, 24),
        new THREE.MeshStandardMaterial({ color: 0xf2cd7d, emissive: 0xd9a44c, emissiveIntensity: 0.45, roughness: 0.3 })
      );
      const ringSilver = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.016, 6, 22),
        new THREE.MeshStandardMaterial({ color: 0xd9efff, emissive: 0x89d6ff, emissiveIntensity: 0.55, roughness: 0.25 })
      );
      const ringViolet = new THREE.Mesh(
        new THREE.TorusGeometry(0.17, 0.014, 6, 18),
        new THREE.MeshStandardMaterial({ color: 0xe4c2ff, emissive: 0xc28aff, emissiveIntensity: 0.55, roughness: 0.25 })
      );
      ringGold.rotation.x = 0.6;
      ringSilver.rotation.y = 0.9;
      ringViolet.rotation.z = 0.5;
      orbCenter.add(ringGold, ringSilver, ringViolet);
      g.add(orbCenter);

      light = new THREE.PointLight(0xc2e4ff, 1.15, 4.4);
      light.position.y = 0.68;
      g.add(light);
      orreryRings = [ringGold, ringSilver, ringViolet];
    } else if (entry.decoId === 'fountain') {
      // ⛲ 靜謐光泉（三層石盆＋發光水柱結晶）
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe2ddd6, roughness: 0.82, flatShading: true });
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x99e0f5,
        emissive: 0x6dc7e8,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.88,
        roughness: 0.18
      });
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.16, 8), stoneMat);
      basin.position.y = 0.08;
      basin.castShadow = true;
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.05, 8), waterMat);
      pool.position.y = 0.15;
      const midPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.32, 6), stoneMat);
      midPost.position.y = 0.32;
      const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.1, 8), stoneMat);
      upperBowl.position.y = 0.48;
      const spout = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), waterMat);
      spout.position.y = 0.66;
      light = new THREE.PointLight(0x8be4ff, 0.95, 3.8);
      light.position.y = 0.72;
      g.add(basin, pool, midPost, upperBowl, spout, light);
      halo = spout;
    } else if (entry.decoId === 'pagoda') {
      // 🏯 雲海小亭（四柱莫蘭迪木亭＋飛簷＋簷下暖燈）
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe3dcd2, roughness: 0.86, flatShading: true });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xb38a6e, roughness: 0.78, flatShading: true });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x6f8b88, roughness: 0.72, flatShading: true });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.12, 0.74), stoneMat);
      base.position.y = 0.06;
      base.castShadow = true;
      g.add(base);
      const pillarGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.56, 6);
      for (const [px, pz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) {
        const col = new THREE.Mesh(pillarGeo, woodMat);
        col.position.set(px, 0.38, pz);
        col.castShadow = true;
        g.add(col);
      }
      const roof1 = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.26, 4), roofMat);
      roof1.position.y = 0.78;
      roof1.rotation.y = Math.PI / 4;
      roof1.castShadow = true;
      const finial = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.065, 0),
        new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffc65c, emissiveIntensity: 1.3 })
      );
      finial.position.y = 0.96;
      const lamp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.09, 0),
        new THREE.MeshStandardMaterial({ color: 0xfff0b8, emissive: 0xffc65c, emissiveIntensity: 1.55 })
      );
      lamp.position.y = 0.52;
      light = new THREE.PointLight(0xffcb78, 1.15, 4.4);
      light.position.y = 0.55;
      g.add(roof1, finial, lamp, light);
      chimePivot = lamp;
    } else if (entry.decoId === 'sundial') {
      // 🧭 隱藏裝置：永恆星晷（金銅日晷盤＋交錯旋轉星環指針）
      const baseMat = new THREE.MeshStandardMaterial({ color: 0xebe4da, roughness: 0.7, flatShading: true });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xf2c96d,
        emissive: 0xd9a043,
        emissiveIntensity: 0.65,
        roughness: 0.28,
        metalness: 0.35
      });
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.2, 8), baseMat);
      ped.position.y = 0.1;
      ped.castShadow = true;
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 16), goldMat);
      dial.position.y = 0.24;
      dial.rotation.x = 0.25;
      const gnomon = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 3), goldMat);
      gnomon.position.set(0, 0.44, 0);
      gnomon.rotation.x = -0.35;
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.02, 6, 24), goldMat);
      r1.position.y = 0.68;
      const r2 = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.018, 6, 20),
        new THREE.MeshStandardMaterial({ color: 0xfff0b8, emissive: 0xffd275, emissiveIntensity: 1.1 })
      );
      r2.position.y = 0.68;
      const r3 = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.015, 6, 18),
        new THREE.MeshStandardMaterial({ color: 0xffd0e8, emissive: 0xff9ec8, emissiveIntensity: 0.85 })
      );
      r3.position.y = 0.68;
      light = new THREE.PointLight(0xffd782, 1.35, 5.2);
      light.position.y = 0.76;
      g.add(ped, dial, gnomon, r1, r2, r3, light);
      orreryRings = [r1, r2, r3];
    }

    const isWorn = Boolean(entry.worn);
    let repairMarker = null;
    if (isWorn) {
      g.traverse((obj) => {
        if (obj.isMesh && obj.material && obj.material.color) {
          obj.material = obj.material.clone();
          obj.material.color.lerp(new THREE.Color(0x9ca4ab), 0.58);
          if (obj.material.emissive) obj.material.emissiveIntensity = 0.02;
        }
      });
      if (light) light.intensity = 0;
      g.rotation.z = 0.08;
      repairMarker = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.024, 6, 12),
        new THREE.MeshBasicMaterial({ color: 0xffc875 })
      );
      repairMarker.position.y = 1.08;
      g.add(repairMarker);
    }

    g.traverse((obj) => {
      obj.userData = { interactType: 'deco', key, decoId: entry.decoId };
    });

    this.decorationsGroup.add(g);
    this.decoMeshes.set(key, {
      group: g,
      decoId: entry.decoId,
      light,
      chimePivot,
      halo,
      orreryRings,
      repairMarker,
      worn: isWorn,
      swingBoost: 0,
      phase: Math.random() * Math.PI * 2,
      popScale: withEffect ? 0.1 : 1.0
    });

    if (withEffect) {
      this.spawnBurst(new THREE.Vector3(wp.x, 0.55, wp.z), 0xffe49e, 10);
      this.makeTravelerHop();
    }
  }

  removeDecorationMesh(key, withEffect = true) {
    const existing = this.decoMeshes.get(key);
    if (!existing) return;
    if (withEffect) {
      this.spawnBurst(existing.group.position.clone().add(new THREE.Vector3(0, 0.4, 0)), 0xffe49e, 8);
    }
    this.decorationsGroup.remove(existing.group);
    this.decoMeshes.delete(key);
  }

  pulseDecoration(key) {
    const dm = this.decoMeshes.get(key);
    if (!dm) return;
    dm.swingBoost = 1.0;
    this.spawnBurst(dm.group.position.clone().add(new THREE.Vector3(0, 0.55, 0)), 0xfff0b8, 8);
  }

  // ==================== 四大光影訪客 ====================

  syncVisitors(activeIds) {
    const activeSet = new Set(activeIds);

    // 移除離開的訪客
    for (const [id, node] of this.visitorNodes.entries()) {
      if (!activeSet.has(id)) {
        this.visitorsGroup.remove(node.group);
        this.visitorNodes.delete(id);
      }
    }

    // 新增造訪的光影生物
    for (const id of activeIds) {
      if (this.visitorNodes.has(id)) continue;
      const vNode = this._buildVisitor(id);
      if (vNode) {
        this.visitorsGroup.add(vNode.group);
        this.visitorNodes.set(id, vNode);
        this.spawnBurst(vNode.group.position.clone(), 0xfff0b8, 12);
      }
    }
  }

  _buildVisitor(id) {
    const g = new THREE.Group();
    let extra = {};

    if (id === 'crane') {
      // 紙鶴候鳥
      const mat = new THREE.MeshStandardMaterial({
        color: 0xfff9f0,
        emissive: 0xffe4b3,
        emissiveIntensity: 0.45,
        roughness: 0.4,
        flatShading: true
      });
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.46, 4), mat);
      body.rotation.x = Math.PI / 2;
      g.add(body);

      const wingGeo = new THREE.BoxGeometry(0.42, 0.03, 0.22);
      const wingL = new THREE.Group();
      const meshL = new THREE.Mesh(wingGeo, mat);
      meshL.position.x = -0.2;
      wingL.add(meshL);

      const wingR = new THREE.Group();
      const meshR = new THREE.Mesh(wingGeo, mat);
      meshR.position.x = 0.2;
      wingR.add(meshR);

      g.add(wingL, wingR);
      g.position.set(2.2, 2.35, 0);
      extra = { wingL, wingR, radius: 2.7, height: 2.35 };
    } else if (id === 'deer') {
      // 微光鹿
      const mat = new THREE.MeshStandardMaterial({
        color: 0xe6f6ff,
        emissive: 0x9ce2ff,
        emissiveIntensity: 0.72,
        roughness: 0.3,
        flatShading: true
      });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.48), mat);
      torso.position.y = 0.42;
      g.add(torso);

      const legGeo = new THREE.BoxGeometry(0.055, 0.34, 0.055);
      for (const [lx, lz] of [[-0.08, 0.16], [0.08, 0.16], [-0.08, -0.16], [0.08, -0.16]]) {
        const leg = new THREE.Mesh(legGeo, mat);
        leg.position.set(lx, 0.18, lz);
        g.add(leg);
      }

      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.11), mat);
      neck.position.set(0, 0.62, 0.2);
      neck.rotation.x = 0.25;
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 4), mat);
      head.position.set(0, 0.75, 0.28);
      head.rotation.x = Math.PI / 2;

      const antlerMat = new THREE.MeshBasicMaterial({ color: 0xfff1b5 });
      const antL = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.24, 4), antlerMat);
      antL.position.set(-0.07, 0.88, 0.22);
      antL.rotation.z = 0.35;
      const antR = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.24, 4), antlerMat);
      antR.position.set(0.07, 0.88, 0.22);
      antR.rotation.z = -0.35;

      g.add(neck, head, antL, antR);
      g.position.set(-1.5, 0.18, -1.2);
      extra = { anchor: new THREE.Vector3(-1.5, 0.18, -1.2) };
    } else if (id === 'jelly') {
      // 燈籠水母
      const bellMat = new THREE.MeshStandardMaterial({
        color: 0xffd7ec,
        emissive: 0xffa6d1,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.84,
        roughness: 0.2,
        flatShading: true
      });
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.62), bellMat);
      g.add(bell);

      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.1, 0),
        new THREE.MeshBasicMaterial({ color: 0xfff4bd })
      );
      core.position.y = -0.02;
      g.add(core);

      const tentacleMat = new THREE.MeshBasicMaterial({ color: 0xffe0f2, transparent: true, opacity: 0.75 });
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.006, 0.36, 4), tentacleMat);
        t.position.set(Math.cos(ang) * 0.09, -0.22, Math.sin(ang) * 0.09);
        g.add(t);
      }
      g.position.set(2.1, 1.55, 1.8);
      extra = { basePos: new THREE.Vector3(2.1, 1.55, 1.8) };
    } else if (id === 'whale') {
      // 流雲鯨（在浮島旁雲海優雅巡游）
      const mat = new THREE.MeshStandardMaterial({
        color: 0xcbe3f5,
        emissive: 0x7cb8e8,
        emissiveIntensity: 0.42,
        roughness: 0.45,
        flatShading: true
      });
      const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), mat);
      body.scale.set(0.72, 0.62, 1.85);
      g.add(body);

      const belly = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.62, 1),
        new THREE.MeshStandardMaterial({ color: 0xfff5e4, emissive: 0xffd999, emissiveIntensity: 0.35, flatShading: true })
      );
      belly.scale.set(0.65, 0.32, 1.55);
      belly.position.y = -0.22;
      g.add(belly);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -1.25);
      const fluke = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.38), mat);
      fluke.position.z = -0.22;
      tailPivot.add(fluke);
      g.add(tailPivot);

      const finL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.32), mat);
      finL.position.set(-0.62, -0.1, 0.25);
      finL.rotation.z = 0.25;
      const finR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.32), mat);
      finR.position.set(0.62, -0.1, 0.25);
      finR.rotation.z = -0.25;
      g.add(finL, finR);

      g.position.set(6.0, -1.1, 0);
      extra = { tailPivot, orbitRadius: 6.2, height: -1.15 };
    } else if (id === 'fox') {
      // 星尾狐（新增光影訪客）
      const furMat = new THREE.MeshStandardMaterial({
        color: 0xf6cba2,
        emissive: 0xe69f68,
        emissiveIntensity: 0.32,
        roughness: 0.55,
        flatShading: true
      });
      const creamMat = new THREE.MeshStandardMaterial({
        color: 0xfff5e6,
        emissive: 0xffe2a8,
        emissiveIntensity: 0.65,
        flatShading: true
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.42), furMat);
      body.position.y = 0.28;
      body.castShadow = true;
      g.add(body);

      const legGeo = new THREE.BoxGeometry(0.06, 0.2, 0.06);
      for (const [lx, lz] of [[-0.08, 0.14], [0.08, 0.14], [-0.08, -0.14], [0.08, -0.14]]) {
        const leg = new THREE.Mesh(legGeo, furMat);
        leg.position.set(lx, 0.1, lz);
        g.add(leg);
      }

      const head = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 4), furMat);
      head.position.set(0, 0.44, 0.25);
      head.rotation.x = Math.PI / 2;
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 3), furMat);
      earL.position.set(-0.08, 0.55, 0.18);
      const earR = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 3), furMat);
      earR.position.set(0.08, 0.55, 0.18);
      g.add(head, earL, earR);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.3, -0.22);
      const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 5), furMat);
      tailBase.rotation.x = -Math.PI * 0.65;
      tailBase.position.set(0, 0.08, -0.15);
      const tailTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), creamMat);
      tailTip.position.set(0, 0.19, -0.32);
      tailPivot.add(tailBase, tailTip);
      g.add(tailPivot);

      g.position.set(1.4, 0.18, 1.35);
      extra = { anchor: new THREE.Vector3(1.4, 0.18, 1.35), tailPivot };
    } else if (id === 'butterflies') {
      // 微光蝶群（三隻柔光幾何彩蝶）
      const colors = [0xffe49e, 0xf7b8d0, 0xa8f0e4];
      const members = [];
      colors.forEach((hex, idx) => {
        const bg = new THREE.Group();
        const mat = new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide
        });
        const wGeo = new THREE.ConeGeometry(0.12, 0.22, 3);
        wGeo.rotateZ(Math.PI / 2);
        const wL = new THREE.Mesh(wGeo, mat);
        wL.position.x = -0.09;
        const wR = new THREE.Mesh(wGeo, mat);
        wR.rotation.y = Math.PI;
        wR.position.x = 0.09;
        bg.add(wL, wR);
        g.add(bg);
        members.push({ bg, wL, wR, offset: idx * 2.1, r: 0.75 + idx * 0.32, h: 1.35 + idx * 0.28 });
      });
      g.position.set(0, 0, 0);
      extra = { members };
    } else if (id === 'stardragon') {
      // 隱藏訪客：雲境星龍（5 節月銀金鱗波動游龍＋極光雙角）
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xeaf6ff,
        emissive: 0x9bd8ff,
        emissiveIntensity: 0.72,
        roughness: 0.22,
        flatShading: true
      });
      const hornMat = new THREE.MeshStandardMaterial({
        color: 0xf4d6ff,
        emissive: 0xd096ff,
        emissiveIntensity: 1.1
      });
      const goldMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });

      const segments = [];
      const sizes = [0.22, 0.19, 0.16, 0.13, 0.09];
      for (let i = 0; i < sizes.length; i++) {
        const segGroup = new THREE.Group();
        const mesh = new THREE.Mesh(
          i === 0 ? new THREE.ConeGeometry(sizes[i], 0.44, 5) : new THREE.OctahedronGeometry(sizes[i], 0),
          bodyMat
        );
        if (i === 0) {
          mesh.rotation.x = Math.PI / 2;
          // 極光水晶雙角與背脊光環
          const hL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 4), hornMat);
          hL.position.set(-0.1, 0.16, -0.05);
          hL.rotation.z = 0.35;
          const hR = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 4), hornMat);
          hR.position.set(0.1, 0.16, -0.05);
          hR.rotation.z = -0.35;
          const crown = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.015, 6, 16), goldMat);
          crown.rotation.x = Math.PI / 2;
          crown.position.y = 0.24;
          segGroup.add(hL, hR, crown);
        }
        segGroup.add(mesh);
        g.add(segGroup);
        segments.push(segGroup);
      }
      g.position.set(0, 0, 0);
      extra = { segments, orbitRadius: 3.15, height: 2.75 };
    } else if (id === 'owl') {
      // 🦉 月羽梟（雪白圓潤幾何貓頭鷹＋金眼雙翅）
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xf7f4ee,
        emissive: 0xd9e6f2,
        emissiveIntensity: 0.35,
        roughness: 0.5,
        flatShading: true
      });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd56b });
      const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), bodyMat);
      body.scale.set(0.95, 1.2, 0.9);
      g.add(body);
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 3), bodyMat);
      earL.position.set(-0.11, 0.25, 0.02);
      earL.rotation.z = 0.25;
      const earR = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 3), bodyMat);
      earR.position.set(0.11, 0.25, 0.02);
      earR.rotation.z = -0.25;
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), eyeMat);
      eyeL.position.set(-0.075, 0.08, 0.18);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), eyeMat);
      eyeR.position.set(0.075, 0.08, 0.18);
      const wingGeo = new THREE.BoxGeometry(0.36, 0.04, 0.2);
      const wingL = new THREE.Group();
      const mL = new THREE.Mesh(wingGeo, bodyMat);
      mL.position.x = -0.2;
      wingL.add(mL);
      const wingR = new THREE.Group();
      const mR = new THREE.Mesh(wingGeo, bodyMat);
      mR.position.x = 0.2;
      wingR.add(mR);
      g.add(earL, earR, eyeL, eyeR, wingL, wingR);
      g.position.set(-2.4, 2.45, 1.2);
      extra = { wingL, wingR, radius: 2.9, height: 2.55 };
    } else if (id === 'koi') {
      // 🐟 琉璃錦鯉（紅白金三色浮空光鯉）
      const whiteMat = new THREE.MeshStandardMaterial({
        color: 0xfff8f2,
        emissive: 0xffd2b8,
        emissiveIntensity: 0.48,
        roughness: 0.3,
        flatShading: true
      });
      const redMat = new THREE.MeshStandardMaterial({
        color: 0xf27d6b,
        emissive: 0xe86b58,
        emissiveIntensity: 0.55,
        flatShading: true
      });
      const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), whiteMat);
      body.scale.set(0.75, 0.72, 1.9);
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), redMat);
      spot.position.set(0, 0.05, 0.12);
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.32);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 3), redMat);
      tail.rotation.x = Math.PI / 2;
      tail.position.z = -0.14;
      tailPivot.add(tail);
      g.add(body, spot, tailPivot);
      g.position.set(1.8, 1.25, -1.5);
      extra = { tailPivot, radius: 2.4, height: 1.28 };
    } else if (id === 'phoenix') {
      // 🦚 隱藏訪客：晨曦光鸞（緋金彩羽幾何鳳凰＋三條流光尾羽）
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xffa675,
        emissive: 0xff8c42,
        emissiveIntensity: 0.85,
        roughness: 0.22,
        flatShading: true
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfff0b3,
        emissive: 0xffd266,
        emissiveIntensity: 1.35,
        flatShading: true
      });
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.56, 5), bodyMat);
      body.rotation.x = Math.PI / 2;
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), goldMat);
      crest.position.set(0, 0.16, 0.18);
      crest.rotation.x = -0.4;
      const wingL = new THREE.Group();
      const wlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.28), goldMat);
      wlMesh.position.x = -0.34;
      wingL.add(wlMesh);
      const wingR = new THREE.Group();
      const wrMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.28), goldMat);
      wrMesh.position.x = 0.34;
      wingR.add(wrMesh);
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.28);
      for (const tx of [-0.1, 0, 0.1]) {
        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.56, 4), tx === 0 ? goldMat : bodyMat);
        plume.rotation.x = -Math.PI / 2;
        plume.position.set(tx, 0, -0.28);
        tailPivot.add(plume);
      }
      g.add(body, crest, wingL, wingR, tailPivot);
      g.position.set(0, 3.1, 0);
      extra = { wingL, wingR, tailPivot, radius: 3.4, height: 3.15 };
    } else {
      return null;
    }

    // 訪客頭頂的發光禮物星芒（可領取禮物時亮起）
    const giftStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.095, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff0a3, transparent: true, opacity: 0.92 })
    );
    giftStar.position.set(0, id === 'whale' ? 0.95 : id === 'deer' ? 1.15 : id === 'fox' ? 0.85 : 0.62, 0);
    giftStar.visible = false;
    if (id === 'stardragon' && extra.segments && extra.segments[0]) {
      giftStar.position.set(0, 0.48, 0);
      extra.segments[0].add(giftStar);
    } else {
      g.add(giftStar);
    }

    g.traverse((obj) => {
      obj.userData = { interactType: 'visitor', visitorId: id };
    });

    return {
      id,
      group: g,
      giftStar,
      phase: Math.random() * Math.PI * 2,
      happyTimer: 0,
      ...extra
    };
  }

  syncVisitorGifts(giftReadyMap) {
    for (const [id, v] of this.visitorNodes.entries()) {
      if (v.giftStar) {
        v.giftStar.visible = Boolean(giftReadyMap[id]);
      }
    }
  }

  celebrateVisitor(visitorId) {
    const v = this.visitorNodes.get(visitorId);
    if (!v) return;
    v.happyTimer = 1.2;
    const origin = v.segments && v.segments[0] ? v.segments[0].position.clone() : v.group.position.clone();
    this.spawnBurst(origin.add(new THREE.Vector3(0, 0.4, 0)), 0xfff0b3, 14);
  }

  // ==================== 粒子、日夜光影與互動控制 ====================

  spawnBurst(pos, colorHex = 0xffe49e, count = 10) {
    const geo = new THREE.OctahedronGeometry(0.06, 0);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.6 + Math.random() * 1.4;
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(angle) * speed, 1.2 + Math.random() * 1.4, Math.sin(angle) * speed),
        age: 0,
        maxAge: 0.75 + Math.random() * 0.45
      });
    }
  }

  makeTravelerHop() {
    if (!this.traveler) return;
    this.traveler.hopVel = 3.2;
    this.traveler.spinBoost = Math.PI * 2;
  }

  setMood(moodId) {
    if (!MOODS[moodId]) return;
    this.currentMood = moodId;
    this.targetMoodData = MOODS[moodId];
  }

  setRain(enabled) {
    this.rainEnabled = enabled;
    this.rainGroup.visible = enabled;
  }

  setWeather(weatherId) {
    this.currentWeather = weatherId || 'clear';
    this.rainEnabled = this.currentWeather === 'rain' || this.currentWeather === 'storm';
    this.rainGroup.visible = this.rainEnabled;
    this.stardustGroup.visible = this.currentWeather === 'stardust';
    this.snowGroup.visible = this.currentWeather === 'snow';
    this.galeGroup.visible = this.currentWeather === 'gale';
  }

  setTravelerOutfit(outfitDef, celebrate = false) {
    if (!this.traveler || !outfitDef) return;
    this.traveler.cloakMat.color.setHex(outfitDef.cloak);
    this.traveler.hatMat.color.setHex(outfitDef.hat);
    this.traveler.scarfMat.color.setHex(outfitDef.scarf);
    this.traveler.lanternMat.emissive.setHex(outfitDef.lantern);
    this.traveler.lanternLight.color.setHex(outfitDef.lantern);
    if (celebrate) {
      this.makeTravelerHop();
      this.spawnBurst(this.traveler.pos.clone().add(new THREE.Vector3(0, 0.75, 0)), outfitDef.lantern, 16);
    }
  }

  setSelectedTool(tool) {
    this.selectedTool = tool;
  }

  rotateCameraBy(deltaRad) {
    this.targetCamAngle += deltaRad;
  }

  captureSnapshotDataUrl() {
    this.renderer.render(this.scene, this.camera);
    const glCanvas = this.renderer.domElement;
    const out = document.createElement('canvas');
    out.width = glCanvas.width;
    out.height = glCanvas.height;
    const ctx = out.getContext('2d');

    // 先繪製對應時段的莫蘭迪漸層背景
    const grad = ctx.createLinearGradient(0, 0, 0, out.height);
    if (this.currentMood === 'night') {
      grad.addColorStop(0, '#2c3d5e');
      grad.addColorStop(1, '#12192b');
    } else if (this.currentMood === 'dusk') {
      grad.addColorStop(0, '#f5cca3');
      grad.addColorStop(0.5, '#e0b0b2');
      grad.addColorStop(1, '#8d88a6');
    } else if (this.currentMood === 'day') {
      grad.addColorStop(0, '#f7f5eb');
      grad.addColorStop(1, '#c0d6e4');
    } else {
      grad.addColorStop(0, '#faf2e1');
      grad.addColorStop(1, '#d2dfe2');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(glCanvas, 0, 0);

    // 右下角低調浮水印
    ctx.fillStyle = this.currentMood === 'night' ? 'rgba(255,255,255,0.65)' : 'rgba(51,64,71,0.55)';
    ctx.font = `${Math.round(out.height * 0.024)}px "Noto Serif TC", serif`;
    ctx.textAlign = 'right';
    ctx.fillText(`光嶼微瀾 · ${this.currentDef ? this.currentDef.name : ''}`, out.width - 28, out.height - 24);
    return out.toDataURL('image/png');
  }

  // ==================== 指標與鏡頭事件 ====================

  _bindEvents() {
    const dom = this.renderer.domElement;

    window.addEventListener('resize', () => {
      const w = this.container.clientWidth;
      const h = Math.max(1, this.container.clientHeight);
      this._updateFrustum();
      this.renderer.setSize(w, h);
    });

    dom.addEventListener('contextmenu', (e) => e.preventDefault());

    const activePointers = new Map();
    let prevPinchDist = null;
    let hadMultiTouch = false;

    const getPinchDist = () => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return null;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    dom.addEventListener('pointerdown', (e) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (e.pointerType === 'touch' && dom.setPointerCapture) {
        try { dom.setPointerCapture(e.pointerId); } catch (_) {}
      }
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (activePointers.size === 1) {
        this.isDragging = true;
        this.dragMoved = false;
        hadMultiTouch = false;
        prevPinchDist = null;
        this.dragStart = { x: e.clientX, y: e.clientY };
        this.lastDragPos = { x: e.clientX, y: e.clientY };
      } else if (activePointers.size === 2) {
        hadMultiTouch = true;
        this.dragMoved = true;
        prevPinchDist = getPinchDist();
      }
    });

    window.addEventListener('pointermove', (e) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (activePointers.size >= 2) {
        const dist = getPinchDist();
        if (dist !== null && prevPinchDist !== null) {
          const delta = dist - prevPinchDist;
          this.targetCamZoom = THREE.MathUtils.clamp(this.targetCamZoom + delta * 0.004, 0.55, 2.8);
        }
        prevPinchDist = dist;
        return;
      }

      if (this.isDragging && !hadMultiTouch) {
        const isTouch = e.pointerType === 'touch';
        if (!this.dragMoved) {
          const totalDx = e.clientX - this.dragStart.x;
          const totalDy = e.clientY - this.dragStart.y;
          const moveThreshold = isTouch ? 6 : 5;
          if (Math.hypot(totalDx, totalDy) > moveThreshold) {
            this.dragMoved = true;
            this.lastDragPos = { x: e.clientX, y: e.clientY };
          }
        }
        if (this.dragMoved) {
          const stepX = e.clientX - this.lastDragPos.x;
          const stepY = e.clientY - this.lastDragPos.y;
          // 單指／滑鼠自由 360° 水平旋轉 ＋ 上下柔和俯仰視角
          this.targetCamAngle -= stepX * (isTouch ? 0.0095 : 0.0075);
          this.targetCamPitch = THREE.MathUtils.clamp(
            this.targetCamPitch + stepY * (isTouch ? 0.0055 : 0.0045),
            0.36,
            0.98
          );
          this.lastDragPos = { x: e.clientX, y: e.clientY };
        }
      } else if (!this.isDragging && e.pointerType === 'mouse') {
        this._updateHover();
      }
    });

    const handlePointerEnd = (e) => {
      const wasTracked = activePointers.has(e.pointerId);
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) prevPinchDist = null;
      if (!wasTracked && !this.isDragging) return;

      if (activePointers.size === 0) {
        const shouldClick =
          this.isDragging &&
          !this.dragMoved &&
          !hadMultiTouch &&
          (e.button === 0 || e.pointerType === 'touch') &&
          e.target === dom;
        this.isDragging = false;
        hadMultiTouch = false;
        if (shouldClick) {
          const rect = dom.getBoundingClientRect();
          this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          this._handleClick();
        }
      }
    };

    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);

    dom.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.targetCamZoom = THREE.MathUtils.clamp(this.targetCamZoom - e.deltaY * 0.0008, 0.55, 2.8);
      },
      { passive: false }
    );
  }

  _updateHover() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.islandGroup.children, true);
    let foundTile = null;
    let pointerStyle = 'grab';

    for (const h of hits) {
      const ud = h.object.userData;
      if (!ud || !ud.interactType) continue;
      if (
        ud.interactType === 'optic' ||
        ud.interactType === 'dew' ||
        ud.interactType === 'visitor' ||
        ud.interactType === 'traveler' ||
        ud.interactType === 'deco'
      ) {
        pointerStyle = 'pointer';
        break;
      }
      if (ud.interactType === 'tile') {
        const t = this.tileMeshes.get(ud.key);
        const occupied = this.plantMeshes.has(ud.key) || this.decoMeshes.has(ud.key);
        const isTerrainTool = this.selectedTool.startsWith('terrain:');
        if (t && isTerrainTool && !t.hasPillar && !occupied) {
          foundTile = t;
          pointerStyle = 'pointer';
        } else if (
          t &&
          t.plantable &&
          !occupied &&
          this.selectedTool !== 'interact' &&
          this.selectedTool !== 'remove-deco' &&
          this.selectedTool !== 'repair-deco' &&
          this.selectedTool !== 'recycle-plant' &&
          !this.selectedTool.startsWith('gift:')
        ) {
          foundTile = t;
          pointerStyle = 'pointer';
        }
        break;
      }
    }

    this.container.style.cursor = pointerStyle;

    if (foundTile && this.currentState && this.currentState.awakened) {
      const wp = tileToWorld(foundTile.x, foundTile.z);
      this.hoverMarker.position.set(wp.x, 0.21, wp.z);
      this.hoverMarker.visible = true;
    } else {
      this.hoverMarker.visible = false;
    }
  }

  _handleClick() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.islandGroup.children, true);

    for (const h of hits) {
      const ud = h.object.userData;
      if (!ud || !ud.interactType) continue;

      if (ud.interactType === 'dew') {
        if (this.cb.onDewClick) this.cb.onDewClick(ud.key, h.point);
        return;
      }
      if (ud.interactType === 'visitor') {
        this.celebrateVisitor(ud.visitorId);
        if (this.cb.onVisitorClick) this.cb.onVisitorClick(ud.visitorId);
        return;
      }
      if (ud.interactType === 'traveler') {
        this.makeTravelerHop();
        this.spawnBurst(this.traveler.pos.clone().add(new THREE.Vector3(0, 0.85, 0)), 0xffe296, 8);
        if (this.cb.onTravelerClick) this.cb.onTravelerClick();
        return;
      }
      if (ud.interactType === 'optic') {
        if (this.cb.onOpticClick) this.cb.onOpticClick(ud.opticId);
        return;
      }
      if (ud.interactType === 'plant') {
        if (this.cb.onPlantClick) this.cb.onPlantClick(ud.key, h.point);
        return;
      }
      if (ud.interactType === 'deco') {
        if (this.cb.onDecorationClick) this.cb.onDecorationClick(ud.key, ud.decoId, h.point);
        return;
      }
      if (ud.interactType === 'tile') {
        const t = this.tileMeshes.get(ud.key);
        if (t && this.cb.onTileClick) {
          if (this.selectedTool.startsWith('terrain:') || t.plantable) {
            this.cb.onTileClick(ud.key, {
              hasPillar: t.hasPillar,
              isNaturalWater: t.isNaturalWater,
              terrainEdit: t.terrainEdit
            });
          }
        }
        return;
      }
    }
  }

  _updateCameraTransform() {
    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist;
    const cx = this.worldCenter.x;
    const cz = this.worldCenter.z;
    this.camera.position.set(cx + Math.sin(this.camAngle) * horiz, vert + 0.35, cz + Math.cos(this.camAngle) * horiz);
    this.camera.lookAt(cx, 0.3, cz);
    this.camera.zoom = this.camZoom;
    this.camera.updateProjectionMatrix();
  }

  _clearGroup(group) {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  // ==================== 主動畫迴圈 ====================

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    // 鏡頭平滑插值
    this.camAngle += (this.targetCamAngle - this.camAngle) * Math.min(1, dt * 8);
    this.camPitch += (this.targetCamPitch - this.camPitch) * Math.min(1, dt * 8);
    this.camZoom += (this.targetCamZoom - this.camZoom) * Math.min(1, dt * 8);
    this._updateCameraTransform();

    // 浮島溫柔呼吸漂浮
    this.islandGroup.position.y = Math.sin(this.elapsed * 0.85) * 0.11;

    // 平滑過渡日夜光影（並微調暖陽亮度與雷雨柔和微閃）
    const m = this.targetMoodData;
    if (this.currentWeather === 'storm' && Math.random() < dt * 0.18) {
      this.stormFlash = 0.65;
    }
    if (this.stormFlash > 0) this.stormFlash = Math.max(0, this.stormFlash - dt * 2.2);
    const sunBoost = this.currentWeather === 'sunbeam' ? 0.24 : this.currentWeather === 'storm' ? -0.18 + this.stormFlash : 0;

    this.hemiLight.color.lerp(new THREE.Color(m.hemiSky), dt * 2.2);
    this.hemiLight.groundColor.lerp(new THREE.Color(m.hemiGround), dt * 2.2);
    this.hemiLight.intensity += (m.hemiIntensity + this.stormFlash * 0.45 - this.hemiLight.intensity) * dt * 2.5;
    this.sunLight.color.lerp(new THREE.Color(m.sunColor), dt * 2.2);
    this.sunLight.intensity += (Math.max(0.4, m.sunIntensity + sunBoost) - this.sunLight.intensity) * dt * 2.5;
    this.sunLight.position.lerp(
      new THREE.Vector3(this.worldCenter.x + m.sunPos[0], m.sunPos[1], this.worldCenter.z + m.sunPos[2]),
      dt * 1.8
    );
    this.cloudMaterial.color.lerp(new THREE.Color(m.cloudColor), dt * 2.0);
    const weatherCloudBoost = this.currentWeather === 'mist' ? 0.16 : 0;
    this.cloudMaterial.opacity += (Math.min(0.95, m.cloudOpacity + weatherCloudBoost) - this.cloudMaterial.opacity) * dt * 2.0;

    // 喚醒色彩波紋過渡與水面色調更新
    const waterTarget = new THREE.Color(m.waterColor);
    for (const tile of this.tileMeshes.values()) {
      if (tile.isWater) {
        tile.topMat.color.lerp(waterTarget, dt * 2.2);
        continue;
      }
      if (tile.awakenDelay >= 0) {
        tile.awakenDelay -= dt;
        if (tile.awakenDelay <= 0) {
          tile.awakenProgress = Math.min(1, tile.awakenProgress + dt * 1.9);
          tile.topMat.color.copy(tile.sleepColor).lerp(tile.awakeColor, tile.awakenProgress);
          if (tile.awakenProgress >= 1) tile.awakenDelay = -1;
        }
      }
    }
    if (this.currentState?.awakened && this.currentDef && this.islandSideMat) {
      this.islandSideMat.color.lerp(new THREE.Color(this.currentDef.awakePalette.side), dt * 1.8);
      this.islandUnderMat.color.lerp(new THREE.Color(this.currentDef.awakePalette.under), dt * 1.8);
    }

    // 光學機關旋轉插值、水晶浮動、花苞綻放
    for (const node of this.opticNodes.values()) {
      if (node.def.type === 'prism' || node.def.type === 'splitter') {
        let diff = node.targetRotY - node.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        node.group.rotation.y += diff * Math.min(1, dt * 11);
      }
      if (node.floatingMesh) {
        node.floatingMesh.position.y = 0.56 + Math.sin(this.elapsed * 2.2 + node.group.position.x) * 0.045;
        if (node.def.type === 'source' || node.def.type === 'bud') {
          node.floatingMesh.rotation.y += dt * 0.9;
        }
      }
      if (node.chimePivot) {
        const amp = node.lit ? 0.16 : 0.05;
        node.chimePivot.rotation.z = Math.sin(this.elapsed * 2.4) * amp;
      }
      if (node.def.type === 'bud') {
        const targetOpen = node.lit ? 0.72 : -0.24;
        for (const petal of node.petals) {
          petal.rotation.x += (targetOpen - petal.rotation.x) * Math.min(1, dt * 4.5);
        }
        if (node.light) {
          const targetInt = node.lit ? 1.8 : 0.0;
          node.light.intensity += (targetInt - node.light.intensity) * Math.min(1, dt * 4);
        }
        if (node.petalMat) {
          const targetEm = node.lit ? 0.45 : 0.06;
          node.petalMat.emissiveIntensity += (targetEm - node.petalMat.emissiveIntensity) * dt * 4;
        }
      }
    }

    // 中央主石柱過關發光與光環呼吸動畫
    for (const pNode of this.pillarNodes) {
      if (!pNode.isMain) continue;
      if (pNode.lit) {
        const targetEm = 1.3 + Math.sin(this.elapsed * 2.1 + pNode.phase) * 0.24;
        pNode.trimMat.emissiveIntensity += (targetEm - pNode.trimMat.emissiveIntensity) * Math.min(1, dt * 3.5);
        if (pNode.light) {
          const targetInt = 1.85 + m.ambientGlow * 0.95;
          pNode.light.intensity += (targetInt - pNode.light.intensity) * Math.min(1, dt * 3.0);
        }
        if (pNode.halo) {
          pNode.halo.position.y = pNode.baseHaloY + Math.sin(this.elapsed * 2.0 + pNode.phase) * 0.06;
          pNode.halo.rotation.y += dt * 0.9;
        }
        if (pNode.crystal) {
          pNode.crystal.rotation.y -= dt * 1.4;
          pNode.crystal.rotation.x = Math.sin(this.elapsed * 1.6 + pNode.phase) * 0.18;
        }
      }
    }

    // 山岳雲霧與河流波紋微動動畫
    for (const tf of this.terrainFxMeshes.values()) {
      if (tf.popScale < 1) {
        tf.popScale = Math.min(1, tf.popScale + dt * 4.2);
        const ease = 1 - Math.pow(1 - tf.popScale, 3);
        tf.group.scale.setScalar(ease);
      }
      if (tf.cloud) {
        tf.cloud.rotation.y += dt * 0.35;
      }
      if (tf.halo) {
        if (tf.kind === 'river') {
          tf.halo.position.x = -0.1 + Math.sin(this.elapsed * 1.8 + tf.phase) * 0.12;
        } else {
          tf.halo.rotation.z += dt * 0.9;
        }
      }
    }

    // 植物微風搖曳、隱藏變種星環與露珠浮動
    for (const pm of this.plantMeshes.values()) {
      if (pm.popScale < 1) {
        pm.popScale = Math.min(1, pm.popScale + dt * 4.5);
        const ease = 1 - Math.pow(1 - pm.popScale, 3);
        pm.group.scale.setScalar(ease);
      }
      pm.group.rotation.z = Math.sin(this.elapsed * 1.6 + pm.phase) * 0.045;
      if (pm.halo) {
        pm.halo.rotation.z += dt * 0.8;
        pm.halo.position.y += Math.sin(this.elapsed * 2.4 + pm.phase) * 0.0008;
      }
      if (pm.variantHalo) {
        pm.variantHalo.rotation.y += dt * 1.5;
        pm.variantHalo.rotation.z = Math.sin(this.elapsed * 2.2 + pm.phase) * 0.18;
      }
      if (pm.dewOrb) {
        pm.dewOrb.position.y = 0.96 + Math.sin(this.elapsed * 3 + pm.phase) * 0.08;
        pm.dewOrb.rotation.y += dt * 1.8;
      }
    }

    // 佈置小物動態（燈光亮度、風鈴搖曳、石塔光環）
    for (const dm of this.decoMeshes.values()) {
      if (dm.popScale < 1) {
        dm.popScale = Math.min(1, dm.popScale + dt * 4.5);
        const ease = 1 - Math.pow(1 - dm.popScale, 3);
        dm.group.scale.setScalar(ease);
      }
      if (dm.swingBoost > 0) dm.swingBoost = Math.max(0, dm.swingBoost - dt * 1.4);
      if (dm.repairMarker) {
        dm.repairMarker.rotation.y += dt * 2.2;
        dm.repairMarker.position.y = 1.08 + Math.sin(this.elapsed * 3.2 + dm.phase) * 0.06;
      }
      if (dm.worn) continue;
      if (dm.light) {
        const targetInt = 0.45 + m.ambientGlow * 1.65;
        dm.light.intensity += (targetInt - dm.light.intensity) * dt * 2.5;
      }
      if (dm.chimePivot) {
        const amp = 0.08 + dm.swingBoost * 0.32;
        dm.chimePivot.rotation.z = Math.sin(this.elapsed * (2.6 + dm.swingBoost * 5) + dm.phase) * amp;
      }
      if (dm.halo) {
        dm.halo.rotation.z += dt * 1.1;
      }
      if (dm.orreryRings) {
        const boost = 1 + dm.swingBoost * 3.5;
        dm.orreryRings[0].rotation.y += dt * 0.7 * boost;
        dm.orreryRings[0].rotation.x += dt * 0.25 * boost;
        dm.orreryRings[1].rotation.x -= dt * 0.95 * boost;
        dm.orreryRings[1].rotation.z += dt * 0.35 * boost;
        dm.orreryRings[2].rotation.z -= dt * 1.25 * boost;
        dm.orreryRings[2].rotation.y += dt * 0.45 * boost;
      }
    }

    // 小旅人悠閒散步與提燈搖曳
    this._updateTraveler(dt);

    // 光影訪客動畫
    this._updateVisitors(dt);

    // 提示小光蝶
    if (this.hintButterfly) {
      this.hintButterfly.life -= dt;
      const b = this.hintButterfly;
      b.group.position.lerp(
        new THREE.Vector3(
          b.target.x + Math.cos(this.elapsed * 3.2) * 0.42,
          b.target.y + Math.sin(this.elapsed * 4.4) * 0.14,
          b.target.z + Math.sin(this.elapsed * 3.2) * 0.42
        ),
        dt * 3.5
      );
      b.group.rotation.y = -this.elapsed * 3.2;
      const flap = Math.sin(this.elapsed * 18) * 0.55;
      b.wL.rotation.z = flap;
      b.wR.rotation.z = -flap;
      if (b.life <= 0) this.clearHintButterfly();
    }

    // 雲海緩慢漂流（疾風氣候加速漂移）
    const windSpeedMult = this.currentWeather === 'gale' ? 3.2 : this.currentWeather === 'storm' ? 1.8 : 1.0;
    for (const c of this.cloudsGroup.children) {
      c.position.x += c.userData.speed * windSpeedMult * dt;
      c.position.y = c.userData.baseY + Math.sin(this.elapsed * 0.5 + c.userData.phase) * 0.12;
      if (c.position.x > 11.5) c.position.x = -11.5;
    }

    // 環境漂浮微光微塵
    if (this.ambientMotes) {
      const posAttr = this.ambientMotes.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) + dt * 0.14;
        if (y > 4.8) y = 0.1;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
      this.ambientMotes.material.opacity = 0.35 + m.ambientGlow * 0.5;
    }

    // 細雨／雷雨落下
    if (this.rainEnabled) {
      const rainMult = this.currentWeather === 'storm' ? 1.45 : 1.0;
      for (const drop of this.rainDrops) {
        drop.position.y -= drop.userData.speed * rainMult * dt;
        drop.position.x -= drop.userData.speed * 0.14 * rainMult * dt;
        if (drop.position.y < -1.5) {
          drop.position.y = 7.5 + Math.random() * 2;
          drop.position.x = (Math.random() - 0.5) * 13;
        }
      }
    }

    // 星塵微雪緩緩飄落
    if (this.currentWeather === 'stardust') {
      for (const f of this.stardustDrops) {
        f.position.y -= f.userData.speed * dt;
        f.position.x += Math.sin(this.elapsed * 0.9 + f.userData.phase) * 0.25 * dt;
        f.rotation.y += dt * 1.4;
        if (f.position.y < -1.5) {
          f.position.y = 7.5 + Math.random() * 1.5;
          f.position.x = (Math.random() - 0.5) * 12;
        }
      }
    }

    // ❄️ 靜雪緩落
    if (this.currentWeather === 'snow') {
      for (const s of this.snowDrops) {
        s.position.y -= s.userData.speed * dt;
        s.position.x += Math.sin(this.elapsed * 0.8 + s.userData.phase) * 0.35 * dt;
        if (s.position.y < -1.5) {
          s.position.y = 8.0 + Math.random() * 1.5;
          s.position.x = (Math.random() - 0.5) * 13;
        }
      }
    }

    // 💨 疾風落葉斜飛
    if (this.currentWeather === 'gale') {
      for (const l of this.galeLeaves) {
        l.position.x += l.userData.speed * dt;
        l.position.y -= 0.45 * dt + Math.sin(this.elapsed * 3.5 + l.userData.phase) * 0.35 * dt;
        l.rotation.x += dt * 3.2;
        l.rotation.z += dt * 2.6;
        if (l.position.x > 7.5 || l.position.y < -1.2) {
          l.position.x = -7.5 - Math.random() * 2;
          l.position.y = 1.2 + Math.random() * 5.5;
        }
      }
    }

    // 喚醒波紋光環
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      const t = r.age / r.maxAge;
      const scale = 1 + t * 14;
      r.mesh.scale.set(scale, scale, 1);
      r.mesh.material.opacity = (1 - t) * 0.8;
      if (t >= 1) {
        this.fxGroup.remove(r.mesh);
        this.ripples.splice(i, 1);
      }
    }

    // 瞬間發光粒子
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      p.vel.y -= 2.2 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const t = p.age / p.maxAge;
      p.mesh.scale.setScalar(Math.max(0.01, 1 - t));
      p.mesh.material.opacity = 1 - t;
      if (t >= 1) {
        this.fxGroup.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  _updateTraveler(dt) {
    const tr = this.traveler;
    if (!tr) return;

    // 提燈隨日夜調整柔和亮度
    const targetLamp = 0.8 + this.targetMoodData.ambientGlow * 1.4;
    tr.lanternLight.intensity += (targetLamp - tr.lanternLight.intensity) * dt * 2.5;
    tr.lanternPivot.rotation.z = Math.sin(this.elapsed * 2.6) * 0.14;

    // 開心跳躍物理
    if (tr.hopY > 0 || tr.hopVel > 0) {
      tr.hopY += tr.hopVel * dt;
      tr.hopVel -= 10.5 * dt;
      if (tr.hopY <= 0) {
        tr.hopY = 0;
        tr.hopVel = 0;
      }
    }
    if (tr.spinBoost > 0) {
      const step = Math.min(tr.spinBoost, dt * 9);
      tr.group.rotation.y += step;
      tr.spinBoost -= step;
    }

    // 自主漫步邏輯
    const dist = tr.pos.distanceTo(tr.target);
    if (dist > 0.05) {
      const dir = new THREE.Vector3().subVectors(tr.target, tr.pos).normalize();
      tr.pos.addScaledVector(dir, Math.min(dist, dt * 0.82));
      const wantRot = Math.atan2(dir.x, dir.z);
      let dRot = wantRot - tr.group.rotation.y;
      while (dRot > Math.PI) dRot -= Math.PI * 2;
      while (dRot < -Math.PI) dRot += Math.PI * 2;
      tr.group.rotation.y += dRot * Math.min(1, dt * 6);
      const walkBob = Math.abs(Math.sin(this.elapsed * 7.5)) * 0.07;
      tr.group.position.set(tr.pos.x, tr.pos.y + walkBob + tr.hopY, tr.pos.z);
    } else {
      tr.group.position.set(tr.pos.x, tr.pos.y + tr.hopY, tr.pos.z);
      tr.pauseTimer -= dt;
      if (tr.pauseTimer <= 0) {
        tr.pauseTimer = 3.2 + Math.random() * 4.5;
        const candidates = [];
        for (const [tKey, t] of this.tileMeshes.entries()) {
          if (t.walkable && !this.decoMeshes.has(tKey)) candidates.push(t);
        }
        if (candidates.length > 0) {
          const pick = candidates[Math.floor(Math.random() * candidates.length)];
          const wp = tileToWorld(pick.x, pick.z);
          tr.target.set(wp.x, 0.18, wp.z);
        }
      }
    }
  }

  _updateVisitors(dt) {
    for (const v of this.visitorNodes.values()) {
      const t = this.elapsed + v.phase;
      if (v.happyTimer > 0) v.happyTimer = Math.max(0, v.happyTimer - dt);
      const happyLift = Math.sin(v.happyTimer * Math.PI * 3) * (v.happyTimer > 0 ? 0.22 : 0);

      if (v.id === 'crane') {
        const ang = t * 0.42;
        const r = v.radius + Math.max(0, this.islandHalfSpan - 3.2) * 0.55;
        v.group.position.set(
          this.worldCenter.x + Math.cos(ang) * r,
          v.height + Math.sin(t * 1.4) * 0.22 + happyLift,
          this.worldCenter.z + Math.sin(ang) * r
        );
        v.group.rotation.y = -ang;
        const flap = Math.sin(t * 5.2) * 0.45;
        v.wingL.rotation.z = flap;
        v.wingR.rotation.z = -flap;
      } else if (v.id === 'deer') {
        const ang = t * 0.25;
        v.group.position.set(
          v.anchor.x + Math.cos(ang) * 0.75,
          0.18 + Math.abs(Math.sin(t * 2.2)) * 0.04 + happyLift,
          v.anchor.z + Math.sin(ang) * 0.75
        );
        v.group.rotation.y = -ang;
      } else if (v.id === 'jelly') {
        v.group.position.set(
          v.basePos.x + Math.sin(t * 0.7) * 0.55,
          v.basePos.y + Math.sin(t * 1.5) * 0.28 + happyLift,
          v.basePos.z + Math.cos(t * 0.6) * 0.55
        );
        v.group.rotation.y = t * 0.5;
        const pulse = 1 + Math.sin(t * 2.6) * 0.08;
        v.group.scale.set(pulse, 1 / pulse, pulse);
      } else if (v.id === 'whale') {
        const ang = t * 0.16;
        const r = v.orbitRadius + Math.max(0, this.islandHalfSpan - 3.2) * 0.85;
        v.group.position.set(
          this.worldCenter.x + Math.cos(ang) * r,
          v.height + Math.sin(t * 0.65) * 0.35 + happyLift,
          this.worldCenter.z + Math.sin(ang) * r
        );
        v.group.rotation.y = -ang;
        v.tailPivot.rotation.x = Math.sin(t * 2.1) * 0.32;
      } else if (v.id === 'fox') {
        const ang = t * 0.28;
        v.group.position.set(
          v.anchor.x + Math.cos(ang) * 0.55,
          0.18 + Math.abs(Math.sin(t * 2.8)) * 0.035 + happyLift,
          v.anchor.z + Math.sin(ang) * 0.55
        );
        v.group.rotation.y = -ang;
        v.tailPivot.rotation.y = Math.sin(t * 4.6) * (0.28 + (v.happyTimer > 0 ? 0.35 : 0));
      } else if (v.id === 'butterflies') {
        for (const bm of v.members) {
          const bt = t * 0.85 + bm.offset;
          const bx = this.worldCenter.x + Math.sin(bt) * bm.r * 1.4;
          const bz = this.worldCenter.z + Math.sin(bt * 2) * bm.r * 0.75;
          bm.bg.position.set(bx, bm.h + Math.sin(bt * 2.4) * 0.18 + happyLift, bz);
          bm.bg.rotation.y = Math.atan2(Math.cos(bt) * 1.4, Math.cos(bt * 2) * 1.5);
          const flap = Math.sin(this.elapsed * 16 + bm.offset) * 0.62;
          bm.wL.rotation.z = flap;
          bm.wR.rotation.z = -flap;
        }
      } else if (v.id === 'stardragon') {
        const r = v.orbitRadius + Math.max(0, this.islandHalfSpan - 3.2) * 0.65;
        for (let i = 0; i < v.segments.length; i++) {
          const segAng = t * 0.48 - i * 0.14;
          const sx = this.worldCenter.x + Math.cos(segAng) * r;
          const sz = this.worldCenter.z + Math.sin(segAng) * r;
          const sy = v.height + Math.sin(t * 2.2 - i * 0.65) * 0.32 + happyLift;
          v.segments[i].position.set(sx, sy, sz);
          v.segments[i].rotation.y = -segAng;
        }
      } else if (v.id === 'owl') {
        const ang = -t * 0.34;
        const r = v.radius + Math.max(0, this.islandHalfSpan - 3.2) * 0.5;
        v.group.position.set(
          this.worldCenter.x + Math.cos(ang) * r,
          v.height + Math.sin(t * 1.2) * 0.2 + happyLift,
          this.worldCenter.z + Math.sin(ang) * r
        );
        v.group.rotation.y = -ang + Math.PI;
        const flap = Math.sin(t * 4.2) * 0.42;
        v.wingL.rotation.z = flap;
        v.wingR.rotation.z = -flap;
      } else if (v.id === 'koi') {
        const ang = t * 0.52;
        const r = v.radius + Math.max(0, this.islandHalfSpan - 3.2) * 0.38;
        v.group.position.set(
          this.worldCenter.x + Math.cos(ang) * r,
          v.height + Math.sin(t * 2.0) * 0.18 + happyLift,
          this.worldCenter.z + Math.sin(ang) * r
        );
        v.group.rotation.y = -ang;
        v.tailPivot.rotation.y = Math.sin(t * 7.2) * 0.45;
      } else if (v.id === 'phoenix') {
        const ang = t * 0.38;
        const r = v.radius + Math.max(0, this.islandHalfSpan - 3.2) * 0.68;
        v.group.position.set(
          this.worldCenter.x + Math.cos(ang) * r,
          v.height + Math.sin(t * 1.6) * 0.32 + happyLift,
          this.worldCenter.z + Math.sin(ang) * r
        );
        v.group.rotation.y = -ang;
        const flap = Math.sin(t * 5.6) * 0.52;
        v.wingL.rotation.z = flap;
        v.wingR.rotation.z = -flap;
        v.tailPivot.rotation.x = Math.sin(t * 3.4) * 0.22;
      }

      if (v.giftStar && v.giftStar.visible) {
        v.giftStar.rotation.y += dt * 2.6;
        const baseStarY =
          v.id === 'stardragon' ? 0.48 : v.id === 'whale' ? 0.95 : v.id === 'deer' ? 1.15 : v.id === 'fox' ? 0.85 : 0.62;
        v.giftStar.position.y = baseStarY + Math.sin(this.elapsed * 3.8 + v.phase) * 0.08;
      }
    }
  }
}
