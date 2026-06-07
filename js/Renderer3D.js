/**
 * Renderer3D.js
 * 3D 渲染器，使用 three.js 代替 Canvas2D
 * 依赖: THREE, CONFIG
 */
 
class Renderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.width = CONFIG.CANVAS_WIDTH;
    this.height = CONFIG.CANVAS_HEIGHT;
 
    this.renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
 
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xfff3e6);
 
    this.camera = new THREE.PerspectiveCamera(45, this.width / this.height, 0.1, 5000);
    this.camera.position.set(0, 220, 720);
    this.camera.lookAt(0, 0, 0);
    this.baseCameraY = this.camera.position.y;
    this.followY = 0;
 
    this.root = new THREE.Group();
    this.scene.add(this.root);
 
    this.cylinderGroup = new THREE.Group();
    this.root.add(this.cylinderGroup);
 
    this.effectsGroup = new THREE.Group();
    this.scene.add(this.effectsGroup);

    this.diskMeshes = new Map();
    this.hiddenDiskKeys = new Set();
    this.activeDiskBreaks = new Map();
    this.lastSeenDiskPassEventId = 0;
    this.lastSeenPassedDiskLayerIndex = null;
    this.lastRenderTimeMs = 0;
    this.ballMesh = null;
    this.skins = { ...((CONFIG && CONFIG.DEFAULT_SKINS) ? CONFIG.DEFAULT_SKINS : { disk: 'blue', ball: 'yellow', cylinder: 'gray' }), background: 'default' };
    this.skinOverrides = { disk: null, ball: null, cylinder: null };
    this.bgLayer = document.getElementById('bgLayer');
    this._bgOffset = 0;
 
    this._initLights();
    this._initCylinder();
    this._initBall();
    this.setSkins(this.skins);
 
    this.setCanvasSize();
  }
 
  _initLights() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(ambient);
 
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(300, 600, 500);
    this.scene.add(key);
 
    const fill = new THREE.DirectionalLight(0x88aaff, 0.35);
    fill.position.set(-400, 300, 200);
    this.scene.add(fill);
  }
 
  _initCylinder() {
    const radius = 30;
    const height = 20000;
    const geo = new THREE.CylinderGeometry(radius, radius, height, 48, 1, false);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x757575,
      metalness: 0.15,
      roughness: 0.35
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 0, 0);
    this.cylinderGroup.add(mesh);
    this.cylinderMesh = mesh;
  }
 
  _initBall() {
    const geo = new THREE.SphereGeometry(CONFIG.BALL_RADIUS, 32, 20);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfff200,
      metalness: 0.0,
      roughness: 0.65,
      emissive: 0xfff200,
      emissiveIntensity: 0.22
    });
    this.ballMesh = new THREE.Mesh(geo, mat);
    this.root.add(this.ballMesh);
  }
 
  setSkins(next) {
    if (!next) return;
    this.skins = { ...(this.skins || {}), ...next };
    this._applyCylinderSkin();
    this._applyBallSkin();
    this._applyDiskSkin();
    this._applyBackgroundSkin();
  }

  setSkinOverrides(next) {
    if (!next) return;
    this.skinOverrides = { ...(this.skinOverrides || {}), ...next };
    this._applyCylinderSkin();
    this._applyBallSkin();
    this._applyDiskSkin();
    this._applyBackgroundSkin();
  }

  _applyBackgroundSkin() {
    const key = this.skins ? this.skins.background : null;
    if (key === 'macaron' || key === 'morandi') {
      this._updateMorandiBackground(0);
      this.scene.background = null;
      return;
    }
    if (this.bgLayer) {
      this.bgLayer.style.backgroundImage = '';
      this.bgLayer.style.backgroundSize = '';
      this.bgLayer.style.backgroundPosition = '';
      this.bgLayer.style.backgroundColor = '#fff3e6';
    }
    this.scene.background = new THREE.Color(0xfff3e6);
  }

  _updateMorandiBackground(worldY) {
    if (!this.bgLayer) return;
    const gradient = 'repeating-linear-gradient(180deg, #ffd1dc 0%, #c9f5d0 16.66%, #bde0fe 33.33%, #fff1b6 50%, #e0bbff 66.66%, #ffdac1 83.33%, #ffd1dc 100%)';
    const speed = 0.22;
    const cycle = Math.max(1200, Math.round((window.innerHeight || 800) * 3));
    const targetOffset = -(((worldY || 0) * speed) % cycle);
    const alpha = 0.08;
    this._bgOffset = this._bgOffset + (targetOffset - this._bgOffset) * alpha;
    this.bgLayer.style.backgroundColor = '';
    this.bgLayer.style.backgroundImage = gradient;
    this.bgLayer.style.backgroundRepeat = 'repeat';
    this.bgLayer.style.backgroundSize = `100% ${cycle}px`;
    this.bgLayer.style.backgroundPosition = `0px ${this._bgOffset.toFixed(2)}px`;
  }

  _getDiskSkin() {
    const diskSkins = (CONFIG && CONFIG.SKINS && CONFIG.SKINS.disk) ? CONFIG.SKINS.disk : null;
    if (!diskSkins) return null;
    if (this.skins && this.skins.disk === 'random' && this.skinOverrides && this.skinOverrides.disk) return this.skinOverrides.disk;
    return diskSkins[this.skins && this.skins.disk] || diskSkins[(CONFIG.DEFAULT_SKINS && CONFIG.DEFAULT_SKINS.disk)] || null;
  }

  _getBallSkin() {
    const skins = (CONFIG && CONFIG.SKINS && CONFIG.SKINS.ball) ? CONFIG.SKINS.ball : null;
    if (!skins) return null;
    if (this.skins && this.skins.ball === 'random' && this.skinOverrides && this.skinOverrides.ball) return this.skinOverrides.ball;
    return skins[this.skins && this.skins.ball] || skins[(CONFIG.DEFAULT_SKINS && CONFIG.DEFAULT_SKINS.ball)] || null;
  }

  _getCylinderSkin() {
    const skins = (CONFIG && CONFIG.SKINS && CONFIG.SKINS.cylinder) ? CONFIG.SKINS.cylinder : null;
    if (!skins) return null;
    if (this.skins && this.skins.cylinder === 'random' && this.skinOverrides && this.skinOverrides.cylinder) return this.skinOverrides.cylinder;
    return skins[this.skins && this.skins.cylinder] || skins[(CONFIG.DEFAULT_SKINS && CONFIG.DEFAULT_SKINS.cylinder)] || null;
  }

  _applyCylinderSkin() {
    if (!this.cylinderMesh || !this.cylinderMesh.material) return;
    const skin = this._getCylinderSkin();
    if (!skin) return;
    const mat = this.cylinderMesh.material;
    if (mat.color) mat.color.setHex(skin.color);
    if (typeof skin.metalness === 'number') mat.metalness = skin.metalness;
    if (typeof skin.roughness === 'number') mat.roughness = skin.roughness;
    mat.needsUpdate = true;
  }

  _applyBallSkin() {
    if (!this.ballMesh || !this.ballMesh.material) return;
    const skin = this._getBallSkin();
    if (!skin) return;
    const mat = this.ballMesh.material;
    if (mat.color) mat.color.setHex(skin.color);
    if (mat.emissive && typeof skin.emissive === 'number') mat.emissive.setHex(skin.emissive);
    if (typeof skin.emissiveIntensity === 'number') mat.emissiveIntensity = skin.emissiveIntensity;
    if (typeof skin.metalness === 'number') mat.metalness = skin.metalness;
    if (typeof skin.roughness === 'number') mat.roughness = skin.roughness;
    mat.needsUpdate = true;
  }

  _applyDiskSkin() {
    const skin = this._getDiskSkin();
    if (!skin) return;
    const applyTo = (root) => {
      if (!root) return;
      root.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const segType = o.userData ? o.userData.segmentType : null;
        if (segType !== 'safe' && segType !== 'danger') return;
        const src = segType === 'safe' ? skin.safe : skin.danger;
        const mat = o.material;
        const setOne = (m) => {
          if (m.color) m.color.setHex(src.color);
          if (m.emissive && typeof src.emissive === 'number') m.emissive.setHex(src.emissive);
          if (typeof src.emissiveIntensity === 'number') m.emissiveIntensity = src.emissiveIntensity;
          m.needsUpdate = true;
        };
        if (Array.isArray(mat)) {
          for (const m of mat) setOne(m);
        } else {
          setOne(mat);
        }
      });
    };
    applyTo(this.cylinderGroup);
    applyTo(this.effectsGroup);
  }

  setCanvasSize() {
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
  }
 
  _toWorldY(y2d) {
    return (CONFIG.CANVAS_HEIGHT / 2) - y2d;
  }
 
  _createDiskMesh(disk) {
    const outerR = CONFIG.DISK_RADIUS;
    const innerR = 30;
    const thickness = CONFIG.DISK_THICKNESS || 12;
    const makeSegment = (startDeg, endDeg, color, materialOptions = null, segmentType = null) => {
      const start = THREE.MathUtils.degToRad(startDeg);
      let end = THREE.MathUtils.degToRad(endDeg);
      if (end <= start) end += Math.PI * 2;

      const shape = new THREE.Shape();
      shape.moveTo(outerR * Math.cos(start), outerR * Math.sin(start));
      shape.absarc(0, 0, outerR, start, end, false);
      shape.lineTo(innerR * Math.cos(end), innerR * Math.sin(end));
      shape.absarc(0, 0, innerR, end, start, true);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: thickness,
        steps: 1,
        bevelEnabled: false
      });
      geo.translate(0, 0, -thickness / 2);
      geo.rotateX(-Math.PI / 2);

      const mat = new THREE.MeshStandardMaterial({
        color: color,
        metalness: 0.05,
        roughness: 0.85,
        ...(materialOptions || {})
      });
      const mesh = new THREE.Mesh(geo, mat);
      if (segmentType) mesh.userData.segmentType = segmentType;
      return mesh;
    };

    const group = new THREE.Group();
    const diskSkin = this._getDiskSkin();
    const safeSkin = diskSkin && diskSkin.safe ? diskSkin.safe : { color: 0x1e66ff, emissive: 0x1e66ff, emissiveIntensity: 0.75 };
    const dangerSkin = diskSkin && diskSkin.danger ? diskSkin.danger : { color: 0xe8eef6, emissive: 0xe8eef6, emissiveIntensity: 0.4 };
    if (disk.safeSegments && disk.safeSegments.length > 0) {
      for (let i = 0; i < disk.safeSegments.length; i++) {
        const seg = disk.safeSegments[i];
        group.add(makeSegment(seg.start, seg.end, safeSkin.color, { transparent: true, opacity: 0.55, depthWrite: false, emissive: safeSkin.emissive, emissiveIntensity: safeSkin.emissiveIntensity }, 'safe'));
      }
    }
    if (disk.dangerSegments && disk.dangerSegments.length > 0) {
      for (let i = 0; i < disk.dangerSegments.length; i++) {
        const seg = disk.dangerSegments[i];
        group.add(makeSegment(seg.start, seg.end, dangerSkin.color, { emissive: dangerSkin.emissive, emissiveIntensity: dangerSkin.emissiveIntensity }, 'danger'));
      }
    }
    return group;
  }
 
  _syncDisks(disks) {
    const alive = new Set();
    for (let i = 0; i < disks.length; i++) {
      const d = disks[i];
      const key = String(d.layerIndex);
      alive.add(key);
      if (this.hiddenDiskKeys.has(key)) continue;
      let mesh = this.diskMeshes.get(key);
      if (!mesh) {
        mesh = this._createDiskMesh(d);
        mesh.userData.layerIndex = d.layerIndex;
        this.diskMeshes.set(key, mesh);
        this.cylinderGroup.add(mesh);
      }
      if (mesh.userData) mesh.userData.layerIndex = d.layerIndex;
      mesh.position.set(0, this._toWorldY(d.yPosition), 0);
    }
 
    for (const [key, mesh] of this.diskMeshes.entries()) {
      if (!alive.has(key)) {
        this.cylinderGroup.remove(mesh);
        mesh.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) {
              for (const m of obj.material) m.dispose();
            } else {
              obj.material.dispose();
            }
          }
        });
        this.diskMeshes.delete(key);
      }
    }

    for (const key of Array.from(this.hiddenDiskKeys)) {
      if (!alive.has(key)) this.hiddenDiskKeys.delete(key);
    }
  }
 
  _disposeObject(obj) {
    obj.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (Array.isArray(o.material)) {
          for (const m of o.material) m.dispose();
        } else {
          o.material.dispose();
        }
      }
    });
  }

  resetWorldState() {
    if (this.diskMeshes) {
      for (const mesh of this.diskMeshes.values()) {
        this.cylinderGroup.remove(mesh);
        this._disposeObject(mesh);
      }
      this.diskMeshes.clear();
    }
    if (this.hiddenDiskKeys) this.hiddenDiskKeys.clear();
    if (this.activeDiskBreaks) {
      for (const state of this.activeDiskBreaks.values()) {
        if (state && state.group) {
          this.effectsGroup.remove(state.group);
          this._disposeObject(state.group);
        }
      }
      this.activeDiskBreaks.clear();
    }
    if (this.effectsGroup) {
      while (this.effectsGroup.children.length > 0) {
        const child = this.effectsGroup.children[0];
        this.effectsGroup.remove(child);
        this._disposeObject(child);
      }
    }
    this.lastSeenDiskPassEventId = 0;
    this.lastSeenPassedDiskLayerIndex = null;
    this.lastRenderTimeMs = 0;
  }

  _findDiskMesh(layerIndex) {
    const key = String(layerIndex);
    const fromMap = this.diskMeshes.get(key);
    if (fromMap) return fromMap;
    for (let i = 0; i < this.cylinderGroup.children.length; i++) {
      const child = this.cylinderGroup.children[i];
      if (child && child.userData && child.userData.layerIndex === layerIndex) return child;
    }
    return null;
  }

  _startDiskBreak(layerIndex, ballY, layerHeight) {
    if (typeof layerIndex !== 'number') return;
    if (typeof ballY === 'number' && typeof layerHeight === 'number' && layerHeight > 0) {
      const diskHalfThickness = (CONFIG.DISK_THICKNESS || 0) * 0.5;
      const contactOffset = diskHalfThickness + (CONFIG.BALL_RADIUS || 0);
      const diskY = layerIndex * layerHeight;
      if (!(ballY <= (diskY - contactOffset - 0.5))) return;
    }
    const key = String(layerIndex);
    if (this.hiddenDiskKeys.has(key)) return;
    const mesh = this._findDiskMesh(layerIndex);
    if (!mesh) return;

    mesh.updateMatrixWorld(true);
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    mesh.matrixWorld.decompose(pos, quat, scale);

    this.cylinderGroup.remove(mesh);
    this.diskMeshes.delete(key);
    this.hiddenDiskKeys.add(key);

    this.effectsGroup.add(mesh);
    mesh.position.copy(pos);
    mesh.quaternion.copy(quat);
    mesh.scale.copy(scale);

    const pieces = [];
    mesh.traverse((o) => {
      if (!o.isMesh) return;
      const mat = o.material;
      if (mat) {
        if (Array.isArray(mat)) {
          for (const m of mat) {
            m.transparent = true;
            m.depthWrite = false;
            if (typeof m.opacity !== 'number') m.opacity = 1;
          }
        } else {
          mat.transparent = true;
          mat.depthWrite = false;
          if (typeof mat.opacity !== 'number') mat.opacity = 1;
        }
      }

      const a = Math.random() * Math.PI * 2;
      const speed = 180 + Math.random() * 220;
      const vel = new THREE.Vector3(Math.cos(a) * speed, -140 - Math.random() * 120, Math.sin(a) * speed);
      const rotVel = new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);

      let startOpacity = 1;
      if (mat) {
        if (Array.isArray(mat)) startOpacity = mat[0] && typeof mat[0].opacity === 'number' ? mat[0].opacity : 1;
        else startOpacity = typeof mat.opacity === 'number' ? mat.opacity : 1;
      }

      pieces.push({ mesh: o, vel, rotVel, startOpacity });
    });

    this.activeDiskBreaks.set(key, { group: mesh, elapsed: 0, duration: 0.65, pieces });
  }

  _updateDiskBreaks(dt) {
    if (dt <= 0) return;
    for (const [key, state] of this.activeDiskBreaks.entries()) {
      state.elapsed += dt;
      const t = Math.min(1, state.elapsed / state.duration);
      const fade = 1 - t;

      for (let i = 0; i < state.pieces.length; i++) {
        const p = state.pieces[i];
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += p.rotVel.x * dt;
        p.mesh.rotation.y += p.rotVel.y * dt;
        p.mesh.rotation.z += p.rotVel.z * dt;

        const mat = p.mesh.material;
        if (mat) {
          if (Array.isArray(mat)) {
            for (const m of mat) m.opacity = p.startOpacity * fade;
          } else {
            mat.opacity = p.startOpacity * fade;
          }
        }
      }

      if (t >= 1) {
        this.effectsGroup.remove(state.group);
        this._disposeObject(state.group);
        this.activeDiskBreaks.delete(key);
      }
    }
  }

  render(gameState) {
    const now = performance.now();
    const dt = this.lastRenderTimeMs ? (now - this.lastRenderTimeMs) / 1000 : 0;
    this.lastRenderTimeMs = now;

    const w = gameState.world;
    if (w && w.disks) {
      this._syncDisks(w.disks);
      const rotRad = THREE.MathUtils.degToRad(w.rotation || 0);
      this.cylinderGroup.rotation.y = rotRad;
    }
 
    if (typeof gameState.diskPassEventId === 'number' && gameState.diskPassEventId !== this.lastSeenDiskPassEventId) {
      this.lastSeenDiskPassEventId = gameState.diskPassEventId;
      this._startDiskBreak(
        gameState.lastPassedDiskLayerIndex,
        gameState.ball ? gameState.ball.y : null,
        gameState.world ? gameState.world.layerHeight : null
      );
    }
    if (typeof gameState.lastPassedDiskLayerIndex === 'number' && gameState.lastPassedDiskLayerIndex !== this.lastSeenPassedDiskLayerIndex) {
      this.lastSeenPassedDiskLayerIndex = gameState.lastPassedDiskLayerIndex;
      this._startDiskBreak(
        gameState.lastPassedDiskLayerIndex,
        gameState.ball ? gameState.ball.y : null,
        gameState.world ? gameState.world.layerHeight : null
      );
    }
    this._updateDiskBreaks(dt);

    const b = gameState.ball;
    if (b) {
      const ballWorldY = this._toWorldY(b.y || 0);
      this.ballMesh.position.set(b.x || 0, ballWorldY, b.z || 0);
      this.followY = THREE.MathUtils.lerp(this.followY, ballWorldY, 0.08);
      this.camera.position.y = this.baseCameraY + this.followY;
      this.camera.lookAt(0, this.followY, 0);
      if (this.cylinderMesh) this.cylinderMesh.position.y = this.followY;
    }
 
    if (this.skins && (this.skins.background === 'macaron' || this.skins.background === 'morandi')) {
      this._updateMorandiBackground(this.followY);
    }
    this.renderer.render(this.scene, this.camera);
  }
}
