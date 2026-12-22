import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import {
  SUBSYSTEMS,
  CATEGORIES,
  BODY_META,
  SERVO_INFO,
  PART_CATALOG,
  ASSEMBLY_STEPS,
  PROJECT_SUMMARY,
  getBodyExplodeVector,
  getPartLocalExplodeVector
} from './parts-db.js?v=20261123';

// ============================================================================
// 工具函数
// ============================================================================
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const mjQuat = q => new THREE.Quaternion(q[1], q[2], q[3], q[0]);

/**
 * 生成轻量程序化摄影棚 HDR 环境贴图，让金属轴承、铝合金加固板与光学镜头拥有真实质感高光
 */
function createStudioEnvMap(renderer, isDark) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(isDark ? 0x111a2c : 0xe8eef5);

  const addPanel = (color, pos, scale) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    m.scale.set(...scale);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };

  addPanel(isDark ? 0xffffff : 0xffffff, [0, 0, 6], [8, 8, 1]);
  addPanel(isDark ? 0x7dd3fc : 0xf8fafc, [5, -5, 3], [6, 5, 1]);
  addPanel(isDark ? 0xfdba74 : 0xfff7ed, [-5, 5, 2], [5, 5, 1]);
  addPanel(isDark ? 0x1e293b : 0xcbd5e1, [0, 0, -5], [10, 10, 1]);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

/**
 * 构建 fanhao375/microduck-replica 复刻特有的三块自制电路板 3D 精致模型
 * 尺寸与安装方向严格对齐 hardware/新版/README.md、STEP 实测与 microduck-community-kit CAD 边框
 */
function createReplicaBoardMesh(boardKey) {
  const group = new THREE.Group();

  const addBox = (w, d, h, color, pos, rough = 0.35, metal = 0.2) => {
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: rough,
      metalness: metal
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, d, h), mat);
    mesh.position.set(...pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.baseColor = new THREE.Color(color);
    mesh.userData.isDetailSub = true;
    group.add(mesh);
    return mesh;
  };

  const addCyl = (r, h, color, pos, rotX = 0, rotY = 0, rotZ = 0) => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.2, metalness: 0.88 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), mat);
    mesh.position.set(...pos);
    mesh.rotation.set(rotX, rotY, rotZ);
    mesh.castShadow = true;
    mesh.userData.baseColor = new THREE.Color(color);
    mesh.userData.isDetailSub = true;
    group.add(mesh);
    return mesh;
  };

  if (boardKey === 'replica_imu_to_dxl') {
    // 总线 IMU 板 imu_to_dxl_1V0A：27.1 × 30.2 mm 竖装 PCB（法线沿 +X，对齐官方 imu site；元件面朝前，白色总线端子朝上 +Z）
    const pcb = addBox(0.0016, 0.0271, 0.0302, 0x0369a1, [0, 0, 0], 0.34, 0.22);
    pcb.userData.isDetailSub = false;
    // 四角 M2 安装孔装饰环（轴线沿 X，绕 Z 转 90°）
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addCyl(0.0014, 0.0019, 0x0f172a, [0, sy * 0.0108, sz * 0.0124], 0, 0, Math.PI / 2);
      }
    }
    // J1: 上左 A2007WR-3P 白色弯插总线座 & J2: 上右 1.2mm ACH 3P 卧贴座（朝上 +Z 方便直连上方 HUB）
    addBox(0.0042, 0.0082, 0.0064, 0xf8fafc, [0.0028,  0.0035, 0.0108], 0.45, 0.05);
    addBox(0.0034, 0.0062, 0.0048, 0xf8fafc, [0.0024, -0.0052, 0.0112], 0.45, 0.05);
    // U2: LSM6DSV16X 6轴 IMU 传感器（正中央，紧贴官方 imu site）
    addBox(0.0010, 0.0032, 0.0032, 0x0f172a, [0.0013, 0.0, 0.0005], 0.28, 0.22);
    // U1: STM32G031 TSSOP-20 主控（中下部，朝 +X）
    addBox(0.0012, 0.0064, 0.0066, 0x1e293b, [0.0014, 0.0005, -0.0055], 0.3, 0.16);
    // U3/U4: 半双工收发器 & 3.3V LDO
    addBox(0.0011, 0.0032, 0.0036, 0x1e293b, [0.0013, -0.0078, -0.0015], 0.32, 0.18);
    addBox(0.0013, 0.0044, 0.0032, 0x1e293b, [0.0014,  0.0076, -0.0042], 0.32, 0.18);
    // J3: 下边 6P SWD/UART 调试焊盘排针（沿 +X 伸出，绕 Z 转 90°）
    for (let i = 0; i < 6; i++) {
      addCyl(0.0005, 0.0042, 0xfacc15, [0.0024, -0.00635 + i * 0.00254, -0.0122], 0, 0, Math.PI / 2);
    }
  } else if (boardKey === 'replica_wire_hub') {
    // 舵机总线 HUB 板（28.4 × 22.5 mm）：平放在 10/20 号舵机上方；正面朝上（脖子口、电容、电池焊盘），背面朝下（双腿+IMU 三口）
    const pcb = addBox(0.0284, 0.0225, 0.0016, 0x0284c7, [0, 0, 0], 0.36, 0.22);
    pcb.userData.isDetailSub = false;
    // 顶面：脖子 3P 舵机口 + 电源滤波电容 C1 + 电池进线端子/焊盘
    addBox(0.0076, 0.0048, 0.0052, 0xf8fafc, [ 0.0015,  0.0030, 0.0034], 0.45, 0.05);
    addCyl(0.0036, 0.0085, 0x1e293b, [-0.0098,  0.0025, 0.0050], Math.PI / 2, 0, 0);
    addBox(0.0055, 0.0062, 0.0042, 0x16a34a, [-0.0102, -0.0045, 0.0029], 0.42, 0.08);
    // 背面朝下 (-Z)：三路 3P 总线口（右腿 10 / 左腿 20 / 背面 IMU 200）
    addBox(0.0076, 0.0046, 0.0052, 0xf8fafc, [ 0.0082,  0.0042, -0.0034], 0.45, 0.05);
    addBox(0.0076, 0.0046, 0.0052, 0xf8fafc, [ 0.0082, -0.0042, -0.0034], 0.45, 0.05);
    addBox(0.0076, 0.0046, 0.0052, 0xf8fafc, [-0.0015, -0.0045, -0.0034], 0.45, 0.05);
  } else if (boardKey === 'replica_pogo_pin') {
    // 电池香蕉接口板（39.24 × 6.84 mm）：横放在电池仓顶部锁扣处，两根 2.5mm 香蕉铜柱朝下(-Z)直插电池触点孔
    const pcb = addBox(0.00684, 0.03924, 0.0016, 0x15803d, [0, 0, 0], 0.34, 0.26);
    pcb.userData.isDetailSub = false;
    // 左右两根 2.5mm 镀金/紫铜香蕉插针（中心距 33.8 mm，长 11.5 mm 朝下 -Z 插入电池顶孔）
    addCyl(0.0015, 0.0115, 0xd97706, [0,  0.0169, -0.0065], Math.PI / 2, 0, 0);
    addCyl(0.0015, 0.0115, 0xd97706, [0, -0.0169, -0.0065], Math.PI / 2, 0, 0);
    // 顶面中央两块电源焊线盘（间距 4.0 mm）
    addBox(0.0042, 0.0024, 0.0006, 0xe2e8f0, [0,  0.0020, 0.0011], 0.22, 0.88);
    addBox(0.0042, 0.0024, 0.0006, 0xe2e8f0, [0, -0.0020, 0.0011], 0.22, 0.88);
  }

  return group;
}

// ============================================================================
// 全局状态管理
// ============================================================================
const state = {
  isDark: false,
  dockMode: 'explode',      // 'explode' | 'assembly'
  explodeMode: 'chain',     // 'chain' | 'vertical' | 'radial'
  materialMode: 'realistic',// 'realistic' | 'colorcode' | 'xray'
  explodeScope: 'all',      // 'all' | 'head' | 'neck' | 'trunk' | 'left_leg' | 'right_leg'
  isolatedScope: false,
  showGuideLines: true,
  showCallouts: false,
  showReplicaBoards: true,
  poseMode: 'zero',         // 'zero' | 'home'
  treeView: 'subsystem',    // 'subsystem' | 'category'
  searchQuery: '',
  hiddenCategories: new Set(),

  // 爆炸插值状态
  targetExplode: 0.0,
  currentExplode: 0.0,
  isPlayingExplode: false,
  playDirection: 1,

  // 装机向导状态
  assemblyStep: 1,
  assemblyStepProgress: 0,  // 当前步骤的飞入进度 0 -> 1
  isPlayingAssembly: false,
  assemblyAutoTimer: 0,

  // 选中与悬停
  selectedPartUid: null,
  hoveredPartUid: null,

  // 相机平滑飞行目标
  camAnim: null
};

// 模型运行时索引
let mjModel = null;
const bodyNodes = [];          // [{ idx, name, meta, data, group, pivot, inner, basePos, worldCenter, parts: [] }]
const allParts = [];           // 全部 73 个零件对象列表
const partByUid = new Map();
const pickableMeshes = [];     // 用于 Raycaster 拾取的全部 THREE.Mesh
const jointMap = {};           // servoId -> { pivot, axis, currentDeg, targetDeg }

// ============================================================================
// Three.js 场景与灯光系统
// ============================================================================
const viewportEl = document.getElementById('viewport');
const canvas = document.getElementById('canvas3d');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
let studioEnvLight = createStudioEnvMap(renderer, false);
let studioEnvDark = createStudioEnvMap(renderer, true);
scene.environment = studioEnvLight;

const camera = new THREE.PerspectiveCamera(36, 1, 0.01, 20);
camera.up.set(0, 0, 1); // 与 MuJoCo / CAD 保持一致：X 正前、Y 正左、Z 正上

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.minDistance = 0.14;
controls.maxDistance = 2.4;

// 三点影棚布光 + 柔和阴影
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.05);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfffcf5, 1.55);
keyLight.position.set(0.75, -0.65, 1.35);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.2;
keyLight.shadow.camera.far = 3.2;
keyLight.shadow.camera.left = -0.65;
keyLight.shadow.camera.right = 0.65;
keyLight.shadow.camera.top = 0.65;
keyLight.shadow.camera.bottom = -0.65;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.65);
fillLight.position.set(-0.85, 0.75, 0.55);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xfed7aa, 0.45);
rimLight.position.set(-0.4, -0.8, -0.15);
scene.add(rimLight);

// 精致的工业陈列圆盘底座 + 柔和阴影接收面
const stageGroup = new THREE.Group();
scene.add(stageGroup);

const shadowFloor = new THREE.Mesh(
  new THREE.CircleGeometry(0.45, 64),
  new THREE.ShadowMaterial({ opacity: 0.14 })
);
shadowFloor.receiveShadow = true;
shadowFloor.position.z = 0.0002;
stageGroup.add(shadowFloor);

const gridHelper = new THREE.PolarGridHelper(0.32, 12, 6, 64, 0x94a3b8, 0xcbd5e1);
gridHelper.rotation.x = Math.PI / 2;
gridHelper.material.transparent = true;
gridHelper.material.opacity = 0.34;
stageGroup.add(gridHelper);

// 机器人根节点
const robotRoot = new THREE.Group();
scene.add(robotRoot);

// 复用型 CAD 装配引导虚线对象（每帧高效原地更新顶点缓冲）
const MAX_GUIDE_SEGMENTS = 160;
const guidePositions = new Float32Array(MAX_GUIDE_SEGMENTS * 2 * 3);
const guideGeo = new THREE.BufferGeometry();
guideGeo.setAttribute('position', new THREE.BufferAttribute(guidePositions, 3));
guideGeo.setDrawRange(0, 0);
const guideMat = new THREE.LineDashedMaterial({
  color: 0xea580c,
  dashSize: 0.007,
  gapSize: 0.005,
  transparent: true,
  opacity: 0.55,
  depthTest: true
});
const guideLines = new THREE.LineSegments(guideGeo, guideMat);
guideLines.frustumCulled = false;
scene.add(guideLines);

// ============================================================================
// 相机预设与基于真实 Box3 + vFOV/hFOV 的防裁切自动构图引擎
// ============================================================================
const CAM_PRESET_DIRS = {
  iso:   new THREE.Vector3(0.70, -0.64, 0.30).normalize(),
  front: new THREE.Vector3(1.00,  0.00, 0.08).normalize(),
  side:  new THREE.Vector3(0.02, -1.00, 0.08).normalize(),
  back:  new THREE.Vector3(-1.00, 0.00, 0.12).normalize(),
  top:   new THREE.Vector3(0.12, -0.02, 0.99).normalize()
};

let currentCamPreset = 'iso';

function animateCameraTo(posVec, targetVec, duration = 0.55) {
  state.camAnim = {
    startPos: camera.position.clone(),
    startTarget: controls.target.clone(),
    endPos: posVec.clone(),
    endTarget: targetVec.clone(),
    t: 0,
    duration
  };
}

/**
 * 计算严格不裁切的黄金构图相机位姿（同时适配画布宽高比、顶部两行 HUD 与底部控制坞安全区）
 */
function frameObjectsInViewport(objList, options = {}) {
  const {
    dir = null,
    marginV = 1.48,
    marginH = 1.28,
    instant = false,
    minRadius = 0.04
  } = options;

  if (!objList || !objList.length) return;
  robotRoot.updateMatrixWorld(true);

  const box = new THREE.Box3();
  objList.forEach(o => box.expandByObject(o));
  if (box.isEmpty()) return;

  const center = new THREE.Vector3();
  box.getCenter(center);

  // 决定观察方向（默认沿当前相机方向，或使用预设方向）
  const viewDir = dir
    ? dir.clone().normalize()
    : camera.position.clone().sub(controls.target).normalize();
  if (viewDir.lengthSq() < 0.01) viewDir.copy(CAM_PRESET_DIRS.iso);

  const camFwd = viewDir.clone().negate().normalize();
  const worldUp = Math.abs(camFwd.z) > 0.96 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  const camRight = new THREE.Vector3().crossVectors(camFwd, worldUp).normalize();
  const camUp = new THREE.Vector3().crossVectors(camRight, camFwd).normalize();

  // 将包围盒 8 个角点精确投影到相机局部坐标系，算出真实视口半宽/半高/深度
  const corners = [
    new THREE.Vector3(box.min.x, box.min.y, box.min.z),
    new THREE.Vector3(box.min.x, box.min.y, box.max.z),
    new THREE.Vector3(box.min.x, box.max.y, box.min.z),
    new THREE.Vector3(box.min.x, box.max.y, box.max.z),
    new THREE.Vector3(box.max.x, box.min.y, box.min.z),
    new THREE.Vector3(box.max.x, box.min.y, box.max.z),
    new THREE.Vector3(box.max.x, box.max.y, box.min.z),
    new THREE.Vector3(box.max.x, box.max.y, box.max.z)
  ];

  let maxRight = minRadius;
  let maxUp = minRadius;
  let maxDepth = minRadius;
  corners.forEach(c => {
    const rel = c.sub(center);
    maxRight = Math.max(maxRight, Math.abs(rel.dot(camRight)));
    maxUp = Math.max(maxUp, Math.abs(rel.dot(camUp)));
    maxDepth = Math.max(maxDepth, Math.abs(rel.dot(viewDir)));
  });

  const aspect = Math.max(viewportEl.clientWidth / Math.max(viewportEl.clientHeight, 1), 0.45);
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const tanHalfV = Math.tan(vFov / 2);
  const tanHalfH = tanHalfV * aspect;

  const distV = (maxUp * marginV) / tanHalfV;
  const distH = (maxRight * marginH) / tanHalfH;
  const dist = clamp(Math.max(distV, distH) + maxDepth * 0.85, 0.16, 2.15);

  const endPos = center.clone().addScaledVector(viewDir, dist);

  if (instant) {
    camera.position.copy(endPos);
    controls.target.copy(center);
    controls.update();
    state.camAnim = null;
  } else {
    animateCameraTo(endPos, center, 0.55);
  }
}

function getVisibleHolders(scope = 'all') {
  return allParts
    .filter(p => p.holder.visible && (scope === 'all' || p.subsystem === scope))
    .map(p => p.holder);
}

/**
 * 预演某目标爆炸值后的包围盒并平滑将相机框选居中（绝不会把头或脚裁出画面）
 */
function frameAtTargetExplode(targetVal, presetName = null, instant = false) {
  const savedCur = state.currentExplode;
  const savedTarget = state.targetExplode;
  state.currentExplode = targetVal;
  state.targetExplode = targetVal;
  layoutRobotAtCurrentState();

  const holders = getVisibleHolders(state.explodeScope === 'all' ? 'all' : state.explodeScope);
  const dir = presetName ? CAM_PRESET_DIRS[presetName] : null;
  frameObjectsInViewport(holders.length ? holders : getVisibleHolders('all'), {
    dir,
    marginV: state.explodeScope === 'all' ? 1.54 : 1.62,
    marginH: 1.32,
    instant
  });

  // 还原当前插值起点，让视觉继续丝滑过渡
  state.currentExplode = savedCur;
  state.targetExplode = savedTarget;
  layoutRobotAtCurrentState();
}

function setCameraPreset(preset, instant = false) {
  currentCamPreset = preset;
  document.querySelectorAll('#camRail .cam-btn[data-cam]').forEach(b => {
    b.classList.toggle('active', b.dataset.cam === preset);
  });
  if (state.dockMode === 'explode') {
    frameAtTargetExplode(state.targetExplode, preset, instant);
  } else {
    const holders = getVisibleHolders('all');
    frameObjectsInViewport(holders, { dir: CAM_PRESET_DIRS[preset], marginV: 1.54, marginH: 1.32, instant });
  }
}

function focusOnObjects(objList, margin = 1.75) {
  frameObjectsInViewport(objList, { marginV: clamp(margin, 1.45, 2.35), marginH: clamp(margin * 0.9, 1.30, 2.15), instant: false });
}

// ============================================================================
// 模型加载与 73 零件装配树构建
// ============================================================================
async function loadRobotModel() {
  const [mj, bin] = await Promise.all([
    fetch('./model/model.json').then(r => r.json()),
    fetch('./model/meshes.bin').then(r => r.arrayBuffer())
  ]);
  mjModel = mj;

  // 1. 反量化 38 种 STL 网格
  const geometries = {};
  for (const [name, m] of Object.entries(mj.meshes)) {
    const q = new Int16Array(bin, m.voff, m.nverts * 3);
    const pos = new Float32Array(m.nverts * 3);
    for (let i = 0; i < m.nverts; i++) {
      for (let k = 0; k < 3; k++) {
        const span = (m.bbox_max[k] - m.bbox_min[k]) || 1;
        pos[i * 3 + k] = m.bbox_min[k] + ((q[i * 3 + k] + 32768) / 65535) * span;
      }
    }
    const idx = m.index_bytes === 2
      ? new Uint16Array(bin, m.ioff, m.ntris * 3)
      : new Uint32Array(bin, m.ioff, m.ntris * 3);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setIndex(new THREE.BufferAttribute(idx, 1));
    geom.computeVertexNormals();
    geom.computeBoundingBox();
    geometries[name] = geom;
  }

  // 2. 构建 16 个刚体节点与 70 个 CAD 视觉零件
  let uidSeq = 0;
  mj.bodies.forEach((b, bodyIdx) => {
    const meta = BODY_META[b.name] || { cn: b.name, subsystem: 'trunk', order: 99, palette: '#94a3b8', step: 1 };
    const group = new THREE.Group();
    group.name = b.name;
    group.position.set(...b.pos);
    group.quaternion.copy(mjQuat(b.quat));

    let inner = group;
    let pivot = null;
    if (b.joint) {
      pivot = new THREE.Group();
      pivot.name = 'joint_' + b.joint.name;
      group.add(pivot);
      inner = pivot;
      if (b.joint.id != null) {
        jointMap[b.joint.id] = {
          pivot,
          axis: new THREE.Vector3(...b.joint.axis).normalize(),
          currentDeg: 0,
          targetDeg: 0
        };
      }
    }

    const bodyRec = {
      idx: bodyIdx,
      name: b.name,
      meta,
      data: b,
      group,
      pivot,
      inner,
      basePos: new THREE.Vector3(...b.pos),
      worldCenter: [0, 0, 0],
      parts: []
    };
    bodyNodes.push(bodyRec);

    if (b.parent < 0) {
      robotRoot.add(group);
    } else {
      bodyNodes[b.parent].inner.add(group);
    }

    // 挂载该刚体内的全部视觉零件
    b.geoms.forEach((g, geomIdx) => {
      const catInfo = PART_CATALOG[g.mesh] || {
        cn: g.mesh, category: 'frame', material: '结构件', qty: '1 件',
        bomPrice: '-', realisticColor: '#cbd5e1', roughness: 0.45, metalness: 0.1, step: meta.step,
        role: 'Microduck 装配零件', mount: meta.cn, tip: ''
      };

      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(catInfo.realisticColor),
        roughness: catInfo.roughness ?? 0.42,
        metalness: catInfo.metalness ?? 0.08
      });

      const mesh = new THREE.Mesh(geometries[g.mesh], mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // 用独立包装节点包裹零件，确保爆炸偏移与原旋转彻底解耦
      const holder = new THREE.Group();
      holder.position.set(...g.pos);
      holder.quaternion.copy(mjQuat(g.quat));
      holder.add(mesh);
      inner.add(holder);

      const uid = `p_${uidSeq++}`;
      const servoId = g.servo_id ?? null;
      const displayCn = servoId != null && SERVO_INFO[servoId]
        ? `ID ${servoId} · ${SERVO_INFO[servoId].cn}`
        : catInfo.cn;

      // 零件在装机流程中的归属步骤（外壳在 Step 7 封箱，内部件跟随所属刚体步骤）
      let partStep = catInfo.step ?? meta.step;
      if (g.mesh === 'xl330' || g.mesh.startsWith('seeed_bearing')) {
        partStep = meta.step;
      }

      const partObj = {
        uid,
        bodyIdx,
        bodyName: b.name,
        bodyCn: meta.cn,
        subsystem: meta.subsystem,
        meshName: g.mesh,
        geomIdx,
        servoId,
        cn: displayCn,
        baseCn: catInfo.cn,
        category: catInfo.category,
        catalog: catInfo,
        step: partStep,
        isReplicaBoard: false,
        holder,
        meshes: [mesh],
        baseLocalPos: new THREE.Vector3(...g.pos),
        worldCenter: [0, 0, 0],
        localGeomCenter: new THREE.Vector3(),
        userHidden: false,
        currentWorldPos: new THREE.Vector3(),
        assembledWorldPos: new THREE.Vector3()
      };

      geometries[g.mesh].boundingBox.getCenter(partObj.localGeomCenter);
      mesh.userData.partRef = partObj;
      mesh.userData.baseColor = new THREE.Color(catInfo.realisticColor);

      bodyRec.parts.push(partObj);
      allParts.push(partObj);
      partByUid.set(uid, partObj);
      pickableMeshes.push(mesh);
    });
  });

  // 3. 注入 fanhao375/microduck-replica 复刻特有的三块自制躯干电路板（毫米级对齐官方 wiring3d 与 MJCF imu site）
  const trunkBody = bodyNodes[0];
  const replicaBoardsSpec = [
    { key: 'replica_imu_to_dxl', pos: [-0.0210, 0.0001, -0.0147] },  // 电池仓背板竖装，精确落在官方 MJCF imu 站点 (-21.0, 0.07, -14.7) mm
    { key: 'replica_wire_hub',   pos: [-0.0015, 0.0,     0.0320] },  // 平装于 10/20 号双髋偏航舵机 (Z_max=26mm) 顶面之上，背面三口朝下
    { key: 'replica_pogo_pin',   pos: [-0.0304, 0.0,     0.0350] }   // 横置于电池仓顶部官方锁扣处 (-30.4, 0, 35.0) mm，香蕉铜柱朝下插电池
  ];

  replicaBoardsSpec.forEach(spec => {
    const catInfo = PART_CATALOG[spec.key];
    const boardGroup = createReplicaBoardMesh(spec.key);
    const holder = new THREE.Group();
    holder.position.set(...spec.pos);
    holder.add(boardGroup);
    trunkBody.inner.add(holder);

    const uid = `p_${uidSeq++}`;
    const subMeshes = [];
    boardGroup.traverse(obj => {
      if (obj.isMesh) subMeshes.push(obj);
    });

    const partObj = {
      uid,
      bodyIdx: 0,
      bodyName: 'trunk_base',
      bodyCn: trunkBody.meta.cn,
      subsystem: 'trunk',
      meshName: spec.key,
      geomIdx: -1,
      servoId: null,
      cn: catInfo.cn,
      baseCn: catInfo.cn,
      category: 'electronics',
      catalog: catInfo,
      step: 1,
      isReplicaBoard: true,
      holder,
      meshes: subMeshes,
      baseLocalPos: new THREE.Vector3(...spec.pos),
      worldCenter: [0, 0, 0],
      localGeomCenter: new THREE.Vector3(0, 0, 0),
      userHidden: false,
      currentWorldPos: new THREE.Vector3(),
      assembledWorldPos: new THREE.Vector3()
    };

    subMeshes.forEach(m => {
      m.userData.partRef = partObj;
      pickableMeshes.push(m);
    });

    trunkBody.parts.push(partObj);
    allParts.push(partObj);
    partByUid.set(uid, partObj);
  });

  // 4. 在零位基准态对齐脚底至 Z=0 并精确采样全部刚体与零件的世界质心
  robotRoot.updateMatrixWorld(true);
  const fullBox = new THREE.Box3().setFromObject(robotRoot);
  robotRoot.position.z = -fullBox.min.z;
  robotRoot.updateMatrixWorld(true);
  const baseRootZ = robotRoot.position.z;
  robotRoot.userData.baseRootZ = baseRootZ;

  // 采样每个零件和刚体的零位世界中心（用于准确计算方向与引导虚线）
  bodyNodes.forEach(b => {
    const wp = new THREE.Vector3();
    b.group.getWorldPosition(wp);
    b.worldCenter = [wp.x, wp.y, wp.z];

    b.parts.forEach(p => {
      const wc = p.localGeomCenter.clone().applyMatrix4(p.holder.matrixWorld);
      p.worldCenter = [wc.x, wc.y, wc.z];
      // 若同网格出现多次（如两片 neck 侧板、两颗轴承），为中文名补上直观方位区分
      if (p.meshName === 'neck') {
        p.cn = wc.y >= 0 ? '颈部左侧连杆板' : '颈部右侧连杆板';
      } else if (p.meshName === 'seeed_bearing__configuration__22x16x4') {
        if (b.name === 'trunk_base') p.cn = wc.y >= 0 ? '左髋偏航轴承 (16×22×4)' : '右髋偏航轴承 (16×22×4)';
        else if (b.name === 'yaw_roll_motion') p.cn = wc.x > 0.026 ? '头横滚前轴承 (16×22×4)' : '头横滚后轴承 (16×22×4)';
        else p.cn = `${b.meta.cn}轴承 (16×22×4)`;
      } else if (p.meshName === 'seeed_bearing__configuration_default') {
        if (b.name === 'jaw_soft') p.cn = '鸟喙下颌副轴承 (10×15×3)';
        else p.cn = `${b.meta.cn}副轴承 (10×15×3)`;
      } else if (p.meshName === 'upper_leg_rigidity_plate') {
        p.cn = b.name === 'upper_leg_left' ? '左大腿金属加固板 (2mm)' : '右大腿金属加固板 (2mm)';
      } else if (p.meshName === 'leg') {
        p.cn = b.name === 'leg' ? '左小腿结构件' : '右小腿结构件';
      } else if (p.meshName === 'yaw2roll') {
        p.cn = b.name === 'yaw2roll' ? '左髋 yaw→roll 转接架' : '右髋 yaw→roll 转接架';
      } else if (p.meshName === 'bearing_roll') {
        p.cn = b.name === 'yaw2roll' ? '左髋轴承压盖 (3.5mm)' : '右髋轴承压盖 (3.5mm)';
      } else if (p.meshName === 'hip_l') {
        p.cn = b.name === 'hip_l' ? '左髋 roll 十字件' : '右髋 roll 十字件';
      }
    });
  });

  // 5. 初始化 UI 与视角（直接按 52% 黄金半爆炸构图定位相机，加载后优雅由 0% 舒展至 52%）
  document.getElementById('partCountBadge').textContent = `${allParts.length} 件`;
  buildCategoryChips();
  buildTreeSidebar();
  buildAssemblyStepPills();
  renderRightPanel();
  updatePartVisibilityAndMaterials();
  resizeIfNeeded();

  // 先瞬时对齐相机到 52% 目标爆炸框选位，再从 0% 平滑舒展到 52%
  frameAtTargetExplode(0.52, 'iso', true);

  const overlay = document.getElementById('loadingOverlay');
  overlay.style.opacity = '0';
  setTimeout(() => { overlay.style.display = 'none'; }, 260);

  setTimeout(() => {
    setTargetExplode(0.52, false);
  }, 180);
}

// ============================================================================
// 核心爆炸运动学更新（双级爆炸 + 7 步装机飞入 + 动态虚线）
// ============================================================================
const _tmpParentQuat = new THREE.Quaternion();
const _tmpInvQuat = new THREE.Quaternion();
const _tmpWorldDelta = new THREE.Vector3();
const _tmpLocalDelta = new THREE.Vector3();
const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();

/**
 * 纯几何布局更新：按当前 state.currentExplode / state.assemblyStep 摆正全部 73 个零件与地板高度
 * 保持躯干核心稳坐世界中心，地板圆盘随最低脚底温柔沉降承托，绝不把整机顶飞出画面！
 */
function layoutRobotAtCurrentState() {
  if (!mjModel) return;

  // 先将所有节点复位到基准位置，计算装配态世界位姿（供引导虚线起点与逆旋转使用）
  bodyNodes.forEach(b => {
    b.group.position.copy(b.basePos);
    b.parts.forEach(p => p.holder.position.copy(p.baseLocalPos));
  });
  robotRoot.position.z = robotRoot.userData.baseRootZ;
  robotRoot.updateMatrixWorld(true);

  // 缓存每个刚体父级世界逆旋转
  const bodyParentInvQuats = [];
  bodyNodes.forEach((b, i) => {
    if (b.group.parent) {
      b.group.parent.getWorldQuaternion(_tmpParentQuat);
      bodyParentInvQuats[i] = _tmpParentQuat.clone().invert();
    } else {
      bodyParentInvQuats[i] = new THREE.Quaternion();
    }
  });

  // 逐刚体施加「第一级刚体级世界偏移」
  const bodyWorldOffsets = new Array(bodyNodes.length);
  bodyNodes.forEach((b, i) => {
    let bodyFactor = 0;
    if (state.dockMode === 'explode') {
      const inScope = state.explodeScope === 'all' || b.meta.subsystem === state.explodeScope;
      const rawBodyT = smoothstep(0.0, 0.65, state.currentExplode);
      bodyFactor = inScope ? (state.explodeScope === 'all' ? rawBodyT : rawBodyT * 0.42) : 0;
    } else {
      const bStep = b.meta.step;
      if (bStep === state.assemblyStep) {
        bodyFactor = (1 - smoothstep(0, 1, state.assemblyStepProgress)) * 0.85;
      }
    }

    const baseVec = getBodyExplodeVector(b.name, state.explodeMode, b.worldCenter);
    const parentBodyOff = b.data.parent >= 0 ? bodyWorldOffsets[b.data.parent] : [0, 0, 0];
    const absOff = [baseVec[0] * bodyFactor, baseVec[1] * bodyFactor, baseVec[2] * bodyFactor];
    bodyWorldOffsets[i] = absOff;

    _tmpWorldDelta.set(
      absOff[0] - parentBodyOff[0],
      absOff[1] - parentBodyOff[1],
      absOff[2] - parentBodyOff[2]
    );
    _tmpLocalDelta.copy(_tmpWorldDelta).applyQuaternion(bodyParentInvQuats[i]);
    b.group.position.copy(b.basePos).add(_tmpLocalDelta);
  });

  robotRoot.updateMatrixWorld(true);

  // 记录零件在“刚体已展开、零件尚未二级弹出”时的参考世界坐标（作为二级虚线锚点）
  allParts.forEach(p => {
    p.assembledWorldPos.copy(p.localGeomCenter).applyMatrix4(p.holder.matrixWorld);
  });

  // 逐零件施加「第二级零件级世界偏移」
  bodyNodes.forEach(b => {
    b.inner.getWorldQuaternion(_tmpParentQuat);
    _tmpInvQuat.copy(_tmpParentQuat).invert();

    b.parts.forEach(p => {
      let partFactor = 0;
      if (state.dockMode === 'explode') {
        const inScope = state.explodeScope === 'all' || p.subsystem === state.explodeScope;
        if (inScope) {
          partFactor = state.explodeScope === 'all'
            ? smoothstep(0.26, 1.0, state.currentExplode)
            : smoothstep(0.0, 0.92, state.currentExplode);
        }
      } else {
        if (p.step === state.assemblyStep) {
          partFactor = (1 - smoothstep(0, 1, state.assemblyStepProgress)) * 1.05;
        }
      }

      const vec = getPartLocalExplodeVector(p, state.explodeMode);
      _tmpWorldDelta.set(vec[0] * partFactor, vec[1] * partFactor, vec[2] * partFactor);
      _tmpLocalDelta.copy(_tmpWorldDelta).applyQuaternion(_tmpInvQuat);
      p.holder.position.copy(p.baseLocalPos).add(_tmpLocalDelta);
    });
  });

  robotRoot.updateMatrixWorld(true);

  // 采样每个零件当前世界中心，并让影棚圆盘地板随最低点温柔沉降承托
  let minZ = Infinity;
  allParts.forEach(p => {
    p.currentWorldPos.copy(p.localGeomCenter).applyMatrix4(p.holder.matrixWorld);
    if (p.holder.visible && p.currentWorldPos.z < minZ) {
      minZ = p.currentWorldPos.z;
    }
  });
  const floorZ = Number.isFinite(minZ) ? Math.min(0.0, minZ - 0.022) : 0.0;
  stageGroup.position.z = floorZ;
}

function applyExplodeAndPose(dt) {
  if (!mjModel) return;

  // 1. 平滑过渡关节姿态（机械零位 vs 官方站姿）
  for (const [idStr, j] of Object.entries(jointMap)) {
    const info = SERVO_INFO[idStr];
    j.targetDeg = state.poseMode === 'home' && info ? info.homeDeg : 0.0;
    j.currentDeg += (j.targetDeg - j.currentDeg) * Math.min(1, dt * 10);
    j.pivot.quaternion.setFromAxisAngle(j.axis, THREE.MathUtils.degToRad(j.currentDeg));
  }

  // 2. 自动演示爆炸动画 / 装机步骤推进
  if (state.dockMode === 'explode') {
    if (state.isPlayingExplode) {
      state.targetExplode += state.playDirection * dt * 0.34;
      if (state.targetExplode >= 1.0) {
        state.targetExplode = 1.0;
        state.playDirection = -1;
      } else if (state.targetExplode <= 0.0) {
        state.targetExplode = 0.0;
        state.playDirection = 1;
      }
      syncExplodeSliderUI(state.targetExplode);
    }
    state.currentExplode += (state.targetExplode - state.currentExplode) * Math.min(1, dt * 11);
    if (Math.abs(state.targetExplode - state.currentExplode) < 0.0005) {
      state.currentExplode = state.targetExplode;
    }
  } else {
    // 7 步装机向导：当前步骤零件从空中爆炸位平滑飞入归位
    state.assemblyStepProgress = Math.min(1, state.assemblyStepProgress + dt * 1.05);
    if (state.isPlayingAssembly) {
      state.assemblyAutoTimer += dt;
      if (state.assemblyStepProgress >= 1 && state.assemblyAutoTimer > 2.2) {
        state.assemblyAutoTimer = 0;
        if (state.assemblyStep < 7) {
          setAssemblyStep(state.assemblyStep + 1);
        } else {
          state.isPlayingAssembly = false;
          updateAssemblyPlayBtn();
        }
      }
    }
  }

  layoutRobotAtCurrentState();
  updateGuideLines();
}

function updateGuideLines() {
  const activeExplode = state.dockMode === 'explode'
    ? state.currentExplode > 0.015
    : state.assemblyStepProgress < 0.99;

  if (!state.showGuideLines || !activeExplode) {
    guideLines.visible = false;
    return;
  }

  let segCount = 0;
  const pushSeg = (ax, ay, az, bx, by, bz) => {
    if (segCount >= MAX_GUIDE_SEGMENTS) return;
    const base = segCount * 6;
    guidePositions[base]     = ax;
    guidePositions[base + 1] = ay;
    guidePositions[base + 2] = az;
    guidePositions[base + 3] = bx;
    guidePositions[base + 4] = by;
    guidePositions[base + 5] = bz;
    segCount++;
  };

  // (a) 刚体间运动学链连接虚线（父刚体枢轴 -> 子刚体枢轴）
  bodyNodes.forEach(b => {
    if (b.data.parent < 0 || b.name === 'jaw_hinge') return;
    const anyVis = b.parts.some(p => p.holder.visible);
    if (!anyVis) return;
    const parentBody = bodyNodes[b.data.parent];
    parentBody.group.getWorldPosition(_tmpVecA);
    b.group.getWorldPosition(_tmpVecB);
    if (_tmpVecA.distanceToSquared(_tmpVecB) > 0.00015) {
      pushSeg(_tmpVecA.x, _tmpVecA.y, _tmpVecA.z, _tmpVecB.x, _tmpVecB.y, _tmpVecB.z);
    }
  });

  // (b) 二级零件弹出虚线（零件原刚体内安装点 -> 零件当前弹出质心）
  allParts.forEach(p => {
    if (!p.holder.visible) return;
    if (p.assembledWorldPos.distanceToSquared(p.currentWorldPos) > 0.0002) {
      pushSeg(
        p.assembledWorldPos.x, p.assembledWorldPos.y, p.assembledWorldPos.z,
        p.currentWorldPos.x, p.currentWorldPos.y, p.currentWorldPos.z
      );
    }
  });

  guideGeo.setDrawRange(0, segCount * 2);
  guideGeo.attributes.position.needsUpdate = true;
  guideLines.computeLineDistances();
  guideLines.visible = segCount > 0;
}

// ============================================================================
// 材质渲染模式、可见性与选中高亮系统
// ============================================================================
function isPartVisibleByRules(part) {
  if (part.isReplicaBoard && !state.showReplicaBoards) return false;
  if (part.userHidden) return false;
  if (state.hiddenCategories.has(part.category)) return false;
  if (state.isolatedScope && state.explodeScope !== 'all' && part.subsystem !== state.explodeScope) {
    return false;
  }
  if (state.dockMode === 'assembly' && part.step > state.assemblyStep) {
    return false;
  }
  return true;
}

function updatePartVisibilityAndMaterials() {
  if (!mjModel) return;

  const hasSelection = state.selectedPartUid !== null;
  const selectedPart = hasSelection ? partByUid.get(state.selectedPartUid) : null;

  let anyHidden = state.isolatedScope || state.hiddenCategories.size > 0;
  allParts.forEach(p => {
    if (p.userHidden) anyHidden = true;
  });
  document.getElementById('btnRestoreAll').style.display = anyHidden ? 'inline-flex' : 'none';

  allParts.forEach(part => {
    const visible = isPartVisibleByRules(part);
    part.holder.visible = visible;
    if (!visible) return;

    const isSelected = part.uid === state.selectedPartUid;
    const isHovered = part.uid === state.hoveredPartUid;
    const isSameBodyAsSel = selectedPart && part.bodyIdx === selectedPart.bodyIdx && !isSelected;
    const isNewStepPart = state.dockMode === 'assembly' && part.step === state.assemblyStep;

    const bodyColor = new THREE.Color(BODY_META[part.bodyName]?.palette || '#94a3b8');

    part.meshes.forEach(mesh => {
      const mat = mesh.material;
      const origColor = mesh.userData.baseColor || new THREE.Color(part.catalog.realisticColor);

      // 1. 决定基础着色
      if (state.materialMode === 'colorcode') {
        mat.color.copy(bodyColor);
        mat.roughness = 0.44;
        mat.metalness = 0.08;
      } else {
        mat.color.copy(origColor);
        mat.roughness = part.catalog.roughness ?? 0.42;
        mat.metalness = part.catalog.metalness ?? 0.08;
      }

      // 2. 决定透明度与高亮发光
      mat.emissive.setHex(0x000000);
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.depthWrite = true;

      // X-Ray 外壳透视模式
      if (state.materialMode === 'xray' && part.category === 'shell' && !isSelected) {
        mat.transparent = true;
        mat.opacity = 0.24;
        mat.depthWrite = false;
      }

      // 装机向导当前步零件微高亮提示
      if (isNewStepPart && !isSelected) {
        mat.emissive.setRGB(0.16, 0.06, 0.01);
      }

      // 悬停高亮
      if (isHovered && !isSelected) {
        mat.emissive.setRGB(0.14, 0.14, 0.18);
      }

      // 选中状态：主零件鲜明琥珀高亮，同刚体保持清晰，其余零件温和柔焦退后
      if (hasSelection) {
        if (isSelected) {
          mat.emissive.setRGB(0.38, 0.12, 0.02);
          mat.transparent = false;
          mat.opacity = 1.0;
          mat.depthWrite = true;
        } else if (!isSameBodyAsSel) {
          mat.transparent = true;
          mat.opacity = state.materialMode === 'xray' && part.category === 'shell' ? 0.14 : 0.36;
          mat.depthWrite = mat.opacity > 0.3;
        }
      }
    });
  });

  syncTreeSelectionUI();
}

// ============================================================================
// 2D 防重叠全组件标注层 + 单零件悬浮定位气泡
// ============================================================================
const labelsSvg = document.getElementById('labelsSvg');
const labelsContainer = document.getElementById('labelsContainer');
const selectedPinEl = document.getElementById('selectedPin');
let calloutElements = null;

function ensureCalloutElements() {
  if (calloutElements) return;
  calloutElements = [];
  labelsContainer.innerHTML = '';

  // 列出 15 个核心刚体总成（排除合成 0g 节点 jaw_hinge，避免与头部重复）
  bodyNodes.forEach(b => {
    if (b.name === 'jaw_hinge') return;
    const tag = document.createElement('div');
    tag.className = 'callout-tag';
    tag.style.borderColor = b.meta.palette;
    const massG = Math.round((b.data.mass || 0) * 1000);
    tag.innerHTML = `
      <span class="swatch" style="background:${b.meta.palette}"></span>
      <span>${b.meta.cn}</span>
      <span class="mass mono">${massG}g</span>
    `;
    tag.addEventListener('click', e => {
      e.stopPropagation();
      // 选中该刚体的首个可见代表零件并聚焦
      const rep = b.parts.find(p => p.holder.visible) || b.parts[0];
      if (rep) {
        selectPart(rep.uid);
        focusOnObjects(b.parts.filter(p => p.holder.visible).map(p => p.holder), 2.8);
      }
    });
    labelsContainer.appendChild(tag);
    calloutElements.push({ body: b, el: tag });
  });
}

function update2DOverlays() {
  if (!mjModel) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;

  // 1. 单个选中零件气泡
  if (state.selectedPartUid) {
    const part = partByUid.get(state.selectedPartUid);
    if (part && part.holder.visible) {
      const pProj = part.currentWorldPos.clone().project(camera);
      if (pProj.z < 1) {
        const sx = (pProj.x * 0.5 + 0.5) * w;
        const sy = (-pProj.y * 0.5 + 0.5) * h;
        selectedPinEl.style.display = 'block';
        selectedPinEl.style.left = `${sx}px`;
        selectedPinEl.style.top = `${sy}px`;
        selectedPinEl.textContent = part.cn;
      } else {
        selectedPinEl.style.display = 'none';
      }
    } else {
      selectedPinEl.style.display = 'none';
    }
  } else {
    selectedPinEl.style.display = 'none';
  }

  // 2. 全组件防重叠标注层
  if (!state.showCallouts) {
    labelsSvg.innerHTML = '';
    labelsContainer.style.display = 'none';
    return;
  }

  ensureCalloutElements();
  labelsContainer.style.display = 'block';

  const leftItems = [];
  const rightItems = [];

  calloutElements.forEach(item => {
    const visParts = item.body.parts.filter(p => p.holder.visible);
    if (!visParts.length) {
      item.el.style.display = 'none';
      return;
    }
    const avg = new THREE.Vector3();
    visParts.forEach(p => avg.add(p.currentWorldPos));
    avg.divideScalar(visParts.length);

    const proj = avg.project(camera);
    if (proj.z >= 1) {
      item.el.style.display = 'none';
      return;
    }
    const sx = (proj.x * 0.5 + 0.5) * w;
    const sy = (-proj.y * 0.5 + 0.5) * h;
    if (sx < 10 || sx > w - 10 || sy < 70 || sy > h - 105) {
      item.el.style.display = 'none';
      return;
    }

    const entry = { item, sx, sy, ty: sy };
    if (sx < w * 0.5) leftItems.push(entry);
    else rightItems.push(entry);
  });

  // 左右两列各自按 Y 排序并防重叠松弛分布
  const relax = list => {
    list.sort((a, b) => a.sy - b.sy);
    const minGap = 27;
    const minY = 108;
    const maxY = h - 120;
    for (let i = 0; i < list.length; i++) {
      list[i].ty = clamp(list[i].ty, minY, maxY);
      if (i > 0 && list[i].ty - list[i - 1].ty < minGap) {
        list[i].ty = list[i - 1].ty + minGap;
      }
    }
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].ty > maxY) list[i].ty = maxY;
      if (i < list.length - 1 && list[i + 1].ty - list[i].ty < minGap) {
        list[i].ty = list[i + 1].ty - minGap;
      }
    }
  };

  relax(leftItems);
  relax(rightItems);

  const svgParts = [];
  const placeSide = (list, isLeft) => {
    list.forEach(entry => {
      const { item, sx, sy, ty } = entry;
      const color = item.body.meta.palette;
      const tx = isLeft ? Math.max(14, sx - 135) : Math.min(w - 175, sx + 78);

      item.el.style.display = 'inline-flex';
      item.el.style.left = `${tx}px`;
      item.el.style.top = `${ty}px`;
      item.el.style.transform = isLeft ? 'translate(0, -50%)' : 'translate(0, -50%)';

      const anchorX = isLeft ? tx + item.el.offsetWidth : tx;
      svgParts.push(
        `<polyline points="${sx.toFixed(1)},${sy.toFixed(1)} ${((sx + anchorX) * 0.5).toFixed(1)},${ty.toFixed(1)} ${anchorX.toFixed(1)},${ty.toFixed(1)}" fill="none" stroke="${color}" stroke-width="1.6" stroke-opacity="0.78" />` +
        `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3.5" fill="${color}" stroke="#ffffff" stroke-width="1.5" />`
      );
    });
  };

  placeSide(leftItems, true);
  placeSide(rightItems, false);
  labelsSvg.innerHTML = svgParts.join('');
}

// ============================================================================
// 左侧 UI：分类筛选芯片 & 零件结构树
// ============================================================================
function buildCategoryChips() {
  const wrap = document.getElementById('catFilters');
  wrap.innerHTML = '';
  Object.values(CATEGORIES).forEach(cat => {
    const count = allParts.filter(p => p.category === cat.id && (!p.isReplicaBoard || state.showReplicaBoards)).length;
    const btn = document.createElement('button');
    btn.className = 'cat-chip' + (state.hiddenCategories.has(cat.id) ? ' off' : '');
    btn.dataset.cat = cat.id;
    btn.innerHTML = `<span class="dot" style="background:${cat.color}"></span>${cat.label} <span class="mono" style="opacity:0.7">${count}</span>`;
    btn.addEventListener('click', () => {
      if (state.hiddenCategories.has(cat.id)) state.hiddenCategories.delete(cat.id);
      else state.hiddenCategories.add(cat.id);
      btn.classList.toggle('off', state.hiddenCategories.has(cat.id));
      updatePartVisibilityAndMaterials();
      buildTreeSidebar();
    });
    wrap.appendChild(btn);
  });
}

function matchesSearch(part, q) {
  if (!q) return true;
  const text = `${part.cn} ${part.baseCn} ${part.meshName} ${part.bodyCn} ${part.bodyName} ${part.catalog.material} ${part.servoId ? 'ID ' + part.servoId + ' ' + (SERVO_INFO[part.servoId]?.en || '') : ''}`.toLowerCase();
  return text.includes(q);
}

function buildTreeSidebar() {
  const container = document.getElementById('partTree');
  const q = state.searchQuery.trim().toLowerCase();
  container.innerHTML = '';

  const activeParts = allParts.filter(p => (!p.isReplicaBoard || state.showReplicaBoards) && matchesSearch(p, q));

  if (!activeParts.length) {
    container.innerHTML = `<div style="padding:24px 12px;text-align:center;color:var(--muted);font-size:12.5px;">未找到匹配 “${state.searchQuery}” 的零件</div>`;
    return;
  }

  if (state.treeView === 'subsystem') {
    SUBSYSTEMS.forEach(sub => {
      const subParts = activeParts.filter(p => p.subsystem === sub.id);
      if (!subParts.length) return;

      const grp = document.createElement('div');
      grp.className = 'tree-group';

      const hd = document.createElement('div');
      hd.className = 'tree-group-hd';
      hd.innerHTML = `
        <div class="tree-group-left">
          <span class="tree-chevron">▾</span>
          <span class="tree-color-bar" style="background:${sub.color}"></span>
          <span class="tree-group-name">${sub.name}</span>
          <span class="tree-group-meta mono">${subParts.length}件</span>
        </div>
        <div class="tree-group-actions">
          <button class="mini-icon-btn ${state.explodeScope === sub.id ? 'active' : ''}" data-act="explode" title="单独拆解此子系统">💥</button>
          <button class="mini-icon-btn" data-act="focus" title="镜头对准此子系统">🎯</button>
        </div>
      `;

      hd.addEventListener('click', e => {
        const actBtn = e.target.closest('.mini-icon-btn');
        if (actBtn) {
          e.stopPropagation();
          if (actBtn.dataset.act === 'explode') {
            setExplodeScope(sub.id);
            if (state.targetExplode < 0.65) setTargetExplode(0.88);
          } else if (actBtn.dataset.act === 'focus') {
            focusOnObjects(subParts.filter(p => p.holder.visible).map(p => p.holder), 2.5);
          }
          return;
        }
        grp.classList.toggle('collapsed');
      });

      const bodyWrap = document.createElement('div');
      bodyWrap.className = 'tree-group-body';

      // 按刚体节点二次分组
      const subBodies = bodyNodes.filter(b => b.meta.subsystem === sub.id);
      subBodies.forEach(b => {
        const bParts = subParts.filter(p => p.bodyIdx === b.idx);
        if (!bParts.length) return;

        const bSec = document.createElement('div');
        bSec.className = 'tree-body-section';

        const massG = Math.round((b.data.mass || 0) * 1000);
        const bHd = document.createElement('div');
        bHd.className = 'tree-body-hd';
        bHd.innerHTML = `<span>${b.meta.cn}</span><span class="mono" style="font-size:10.5px;color:var(--muted)">${massG > 0 ? massG + 'g · ' : ''}${bParts.length}件</span>`;
        bHd.addEventListener('click', () => {
          focusOnObjects(bParts.filter(p => p.holder.visible).map(p => p.holder), 2.8);
          if (bParts[0]) selectPart(bParts[0].uid);
        });
        bSec.appendChild(bHd);

        bParts.forEach(p => bSec.appendChild(createPartRowEl(p)));
        bodyWrap.appendChild(bSec);
      });

      grp.appendChild(hd);
      grp.appendChild(bodyWrap);
      container.appendChild(grp);
    });
  } else {
    // 按 BOM 类别分组
    Object.values(CATEGORIES).forEach(cat => {
      const catParts = activeParts.filter(p => p.category === cat.id);
      if (!catParts.length) return;

      const grp = document.createElement('div');
      grp.className = 'tree-group';

      const hd = document.createElement('div');
      hd.className = 'tree-group-hd';
      hd.innerHTML = `
        <div class="tree-group-left">
          <span class="tree-chevron">▾</span>
          <span class="tree-color-bar" style="background:${cat.color}"></span>
          <span class="tree-group-name">${cat.label}</span>
          <span class="tree-group-meta mono">${catParts.length}件</span>
        </div>
        <span class="tree-group-meta mono">${cat.badge}</span>
      `;
      hd.addEventListener('click', () => grp.classList.toggle('collapsed'));

      const bodyWrap = document.createElement('div');
      bodyWrap.className = 'tree-group-body';
      bodyWrap.style.paddingLeft = '6px';
      catParts.forEach(p => bodyWrap.appendChild(createPartRowEl(p)));

      grp.appendChild(hd);
      grp.appendChild(bodyWrap);
      container.appendChild(grp);
    });
  }
}

function createPartRowEl(part) {
  const row = document.createElement('div');
  const hiddenNow = part.userHidden || state.hiddenCategories.has(part.category);
  row.className = 'part-row'
    + (part.uid === state.selectedPartUid ? ' selected' : '')
    + (hiddenNow ? ' is-hidden' : '');
  row.dataset.uid = part.uid;

  const catColor = CATEGORIES[part.category]?.color || '#94a3b8';
  const badgeHtml = part.servoId != null
    ? `<span class="part-id-badge mono">ID ${part.servoId}</span>`
    : (part.isReplicaBoard ? `<span class="part-id-badge">复刻板</span>` : '');

  row.innerHTML = `
    <div class="part-row-left">
      <span class="part-dot" style="background:${catColor}"></span>
      <span class="part-name" title="${part.cn}">${part.cn}</span>
    </div>
    ${badgeHtml}
    <button class="part-eye-btn" title="${part.userHidden ? '显示此零件' : '隐藏此零件'}">${part.userHidden ? '👁‍🗨' : '👁'}</button>
  `;

  row.addEventListener('click', e => {
    const eye = e.target.closest('.part-eye-btn');
    if (eye) {
      e.stopPropagation();
      part.userHidden = !part.userHidden;
      updatePartVisibilityAndMaterials();
      buildTreeSidebar();
      if (state.selectedPartUid === part.uid) renderRightPanel();
      return;
    }
    selectPart(part.uid);
  });

  row.addEventListener('dblclick', () => {
    selectPart(part.uid);
    focusOnObjects([part.holder], 3.2);
  });

  return row;
}

function syncTreeSelectionUI() {
  document.querySelectorAll('#partTree .part-row').forEach(el => {
    el.classList.toggle('selected', el.dataset.uid === state.selectedPartUid);
  });
}

// ============================================================================
// 右侧 UI：零件工程档案 / 整机复刻总览
// ============================================================================
function renderRightPanel() {
  const panel = document.getElementById('rightPanel');

  if (!state.selectedPartUid) {
    renderProjectOverviewPanel(panel);
    return;
  }

  const part = partByUid.get(state.selectedPartUid);
  if (!part) {
    renderProjectOverviewPanel(panel);
    return;
  }

  const cat = CATEGORIES[part.category] || CATEGORIES.frame;
  const sub = SUBSYSTEMS.find(s => s.id === part.subsystem);
  const body = bodyNodes[part.bodyIdx];
  const bodyMassG = Math.round((body.data.mass || 0) * 1000);
  const sInfo = part.servoId != null ? SERVO_INFO[part.servoId] : null;
  const stepInfo = ASSEMBLY_STEPS.find(s => s.step === part.step);

  const servoExtraHtml = sInfo ? `
    <div class="card">
      <div class="section-hd"><span>⚡ 舵机总线与行程参数</span><span class="mono" style="color:var(--accent)">ID ${part.servoId}</span></div>
      <div class="kv-list">
        <div class="kv-k">关节代号</div><div class="kv-v"><code>${sInfo.en}</code></div>
        <div class="kv-k">总线拓扑</div><div class="kv-v">${sInfo.chain}</div>
        <div class="kv-k">安全行程</div><div class="kv-v mono">${sInfo.range}</div>
        <div class="kv-k">站姿初角</div><div class="kv-v mono">${sInfo.homeDeg >= 0 ? '+' : ''}${sInfo.homeDeg.toFixed(1)}°</div>
      </div>
    </div>
  ` : '';

  panel.innerHTML = `
    <div class="card card-hero">
      <div class="card-title-row">
        <span class="cat-badge" style="background:${cat.color}">${cat.label}</span>
        <button class="mini-icon-btn" id="btnBackOverview" title="返回整机总览" style="font-size:11.5px;font-weight:700;padding:3px 7px;">✕ 整机总览</button>
      </div>
      <div class="detail-h1">${part.cn}</div>
      <div class="detail-en mono">${part.meshName} · 属于 ${part.bodyCn} (${part.bodyName})</div>
    </div>

    <div class="action-grid">
      <button class="action-btn primary" id="actFocusPart">🎯 聚焦此零件</button>
      <button class="action-btn" id="actExplodeSub">💥 拆解${sub ? sub.name : '组件'}</button>
      <button class="action-btn" id="actIsolateSub">👁 仅看${sub ? sub.name : '组件'}</button>
      <button class="action-btn" id="actToggleHide">${part.userHidden ? '👁 恢复显示' : '🙈 隐藏此零件'}</button>
    </div>

    <div class="card">
      <div class="section-hd"><span>📋 BOM 与装配规格</span><span class="mono">Step ${part.step}/7</span></div>
      <div class="kv-list">
        <div class="kv-k">所属子系统</div><div class="kv-v">${sub ? sub.name : '-'} · ${part.bodyCn}</div>
        <div class="kv-k">刚体质量</div><div class="kv-v mono">${bodyMassG > 0 ? `${bodyMassG} g` : '随头部计重'}</div>
        <div class="kv-k">材质/工艺</div><div class="kv-v">${part.catalog.material}</div>
        <div class="kv-k">整机用量</div><div class="kv-v mono">${part.catalog.qty}</div>
        <div class="kv-k">参考成本</div><div class="kv-v mono">${part.catalog.bomPrice}</div>
        <div class="kv-k">装机阶段</div><div class="kv-v">${stepInfo ? stepInfo.title : `第 ${part.step} 步`}</div>
      </div>
    </div>

    ${servoExtraHtml}

    <div class="card">
      <div class="section-hd"><span>🔩 工程作用与装配关系</span></div>
      <div class="body-text" style="margin-bottom:8px;">${part.catalog.role}</div>
      <div class="body-text" style="color:var(--muted);font-size:12px;"><b>装配位置：</b>${part.catalog.mount}</div>
    </div>

    <div class="card tip-card">
      <div class="tip-title">🛠 microduck-replica 实机复刻贴士</div>
      <div class="body-text">${part.catalog.tip || '请核对飞特 HD-1910 与 XL330 版本 CAD，切勿混用结构件。'}</div>
    </div>
  `;

  document.getElementById('btnBackOverview').addEventListener('click', () => selectPart(null));
  document.getElementById('actFocusPart').addEventListener('click', () => focusOnObjects([part.holder], 3.2));
  document.getElementById('actExplodeSub').addEventListener('click', () => {
    setDockMode('explode');
    setExplodeScope(part.subsystem);
    if (state.targetExplode < 0.75) setTargetExplode(0.92);
  });
  document.getElementById('actIsolateSub').addEventListener('click', () => {
    setExplodeScope(part.subsystem);
    state.isolatedScope = true;
    document.getElementById('btnIsolateScope').classList.add('active');
    updatePartVisibilityAndMaterials();
    focusOnObjects(allParts.filter(p => p.subsystem === part.subsystem && p.holder.visible).map(p => p.holder), 2.4);
  });
  document.getElementById('actToggleHide').addEventListener('click', () => {
    part.userHidden = !part.userHidden;
    updatePartVisibilityAndMaterials();
    buildTreeSidebar();
    renderRightPanel();
  });
}

function renderProjectOverviewPanel(panel) {
  const counts = {};
  Object.keys(CATEGORIES).forEach(k => { counts[k] = 0; });
  const visiblePool = allParts.filter(p => !p.isReplicaBoard || state.showReplicaBoards);
  visiblePool.forEach(p => { counts[p.category] = (counts[p.category] || 0) + 1; });
  const total = visiblePool.length || 1;

  const segsHtml = Object.values(CATEGORIES).map(cat => {
    const pct = (counts[cat.id] / total) * 100;
    return `<div class="bar-seg" style="width:${pct.toFixed(1)}%;background:${cat.color}" title="${cat.label}: ${counts[cat.id]} 件"></div>`;
  }).join('');

  const legendHtml = Object.values(CATEGORIES).map(cat => `
    <div class="bar-legend-item">
      <span class="bar-legend-left">
        <span class="part-dot" style="background:${cat.color}"></span>
        <span>${cat.label}</span>
      </span>
      <span class="mono" style="font-weight:700">${counts[cat.id]}</span>
    </div>
  `).join('');

  // 五块核心电路板直达卡片
  const boardMeshKeys = [
    'pcb__raspberry_pi_zero_2_w',
    'elec_rpi_robot_hat_pcb',
    'replica_imu_to_dxl',
    'replica_wire_hub',
    'replica_pogo_pin'
  ];

  const boardsHtml = PROJECT_SUMMARY.fiveBoards.map((b, i) => `
    <div class="board-item" data-mesh="${boardMeshKeys[i]}">
      <div class="board-top">
        <span>${b.name}</span>
        <span class="board-loc">${b.loc}</span>
      </div>
      <div class="board-role">${b.role}</div>
    </div>
  `).join('');

  panel.innerHTML = `
    <div class="card card-hero">
      <div class="card-title-row">
        <span class="cat-badge">飞特 HD-1910 实机验证版</span>
        <span class="sub-badge mono">15 DOF</span>
      </div>
      <div class="detail-h1">Microduck 整机复刻档案</div>
      <div class="detail-en">点击 3D 画布中任意零件或左侧结构树，查看单件详细尺寸、BOM 报价与装机避坑指南。</div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-box">
        <div class="kpi-val mono">${PROJECT_SUMMARY.massG}</div>
        <div class="kpi-lbl">整机基准质量</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-val mono">${PROJECT_SUMMARY.bomTotalYuan}</div>
        <div class="kpi-lbl">复刻 BOM 参考总价</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-val mono">${total} 件</div>
        <div class="kpi-lbl">可拆解 3D 零部件</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-val mono">${PROJECT_SUMMARY.heightMm}</div>
        <div class="kpi-lbl">整机站立高度</div>
      </div>
    </div>

    <div class="card">
      <div class="section-hd"><span>🧩 整机零件构成分析</span><span class="mono">43.1万三角面</span></div>
      <div class="bar-track">${segsHtml}</div>
      <div class="bar-legend">${legendHtml}</div>
    </div>

    <div class="card">
      <div class="section-hd"><span>🔌 五块核心电路板（点击定位）</span></div>
      <div class="board-list">${boardsHtml}</div>
    </div>

    <div class="card tip-card">
      <div class="tip-title">💡 三个最容易搞错的硬件真相</div>
      <div class="body-text" style="display:flex;flex-direction:column;gap:5px;">
        <div><b>1. 主控在头里，不在躯干：</b>Radxa Zero 3W 与 RPI Robot HAT 叠装在头壳前腔，摄像头排线仅 13mm 无需穿颈。</div>
        <div><b>2. 舵机吃 7.4V 电池原压：</b>HAT 仅降压 5V 给主控，15 颗舵机直连 NP-F550 2S 电池总电。</div>
        <div><b>3. 躯干 IMU 伪装成舵机：</b>自制 <code>imu_to_dxl</code> 挂在单线总线上（ID 200），随舵机回包躯干真实姿态。</div>
      </div>
    </div>

    <div class="link-row">
      <a class="ext-link" href="${PROJECT_SUMMARY.repoUrl}" target="_blank" rel="noopener">↗ 主仓库 replica</a>
      <a class="ext-link" href="${PROJECT_SUMMARY.cadUrl}" target="_blank" rel="noopener">↗ CAD 与打印件</a>
    </div>
  `;

  panel.querySelectorAll('.board-item').forEach(el => {
    el.addEventListener('click', () => {
      const mKey = el.dataset.mesh;
      const targetPart = allParts.find(p => p.meshName === mKey);
      if (!targetPart) return;
      if (targetPart.isReplicaBoard && !state.showReplicaBoards) {
        state.showReplicaBoards = true;
        document.getElementById('btnReplicaBoards').classList.add('blue-active');
      }
      setDockMode('explode');
      if (state.targetExplode < 0.78) {
        state.targetExplode = 0.86;
        syncExplodeSliderUI(state.targetExplode);
      }
      selectPart(targetPart.uid);
      // 预演到目标爆炸态，平滑飞到该电路板正前方特写
      const savedCur = state.currentExplode;
      state.currentExplode = state.targetExplode;
      layoutRobotAtCurrentState();
      frameObjectsInViewport([targetPart.holder], { marginV: 2.25, marginH: 2.0, minRadius: 0.045 });
      state.currentExplode = savedCur;
      layoutRobotAtCurrentState();
    });
  });
}

// ============================================================================
// 交互状态变更控制器
// ============================================================================
function selectPart(uid) {
  state.selectedPartUid = uid;
  updatePartVisibilityAndMaterials();
  renderRightPanel();
  if (uid) {
    const row = document.querySelector(`#partTree .part-row[data-uid="${uid}"]`);
    if (row) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

function setTargetExplode(val, autoFrame = false) {
  state.targetExplode = clamp(val, 0, 1);
  syncExplodeSliderUI(state.targetExplode);
  if (autoFrame && mjModel) {
    frameAtTargetExplode(state.targetExplode, null, false);
  }
}

function syncExplodeSliderUI(val) {
  const pct = Math.round(val * 100);
  document.getElementById('explodeSlider').value = pct;
  document.getElementById('explodePct').textContent = `${pct}%`;

  const badge = document.getElementById('stageBadge');
  if (pct <= 2) badge.textContent = '装配完成态';
  else if (pct < 42) badge.textContent = '第一级 · 刚体运动链分离';
  else if (pct < 82) badge.textContent = '双级联动 · 内部组件显现';
  else badge.textContent = '第二级 · 零件全拆解';
}

function setExplodeScope(scope) {
  state.explodeScope = scope;
  document.querySelectorAll('#scopeBar .hud-btn[data-scope]').forEach(b => {
    b.classList.toggle('active', b.dataset.scope === scope);
  });
  if (scope === 'all') {
    state.isolatedScope = false;
    document.getElementById('btnIsolateScope').classList.remove('active');
  }
  updatePartVisibilityAndMaterials();
  buildTreeSidebar();

  if (scope === 'all') {
    frameAtTargetExplode(state.targetExplode, currentCamPreset, false);
  } else {
    frameAtTargetExplode(state.targetExplode, null, false);
  }
}

function setDockMode(mode) {
  state.dockMode = mode;
  document.querySelectorAll('#dockModeSwitch .dock-mode-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.dock === mode);
  });
  const isExplode = mode === 'explode';
  document.getElementById('explodeControls').style.display = isExplode ? 'flex' : 'none';
  document.getElementById('explodeStatusBox').style.display = isExplode ? 'flex' : 'none';
  document.getElementById('assemblyControls').classList.toggle('visible', !isExplode);

  if (!isExplode) {
    state.isPlayingExplode = false;
    updateExplodePlayBtn();
    setAssemblyStep(state.assemblyStep);
  } else {
    state.isPlayingAssembly = false;
    updateAssemblyPlayBtn();
    updatePartVisibilityAndMaterials();
  }
}

function buildAssemblyStepPills() {
  const wrap = document.getElementById('stepPills');
  wrap.innerHTML = '';
  ASSEMBLY_STEPS.forEach(s => {
    const btn = document.createElement('button');
    btn.className = 'step-pill';
    btn.dataset.step = s.step;
    btn.textContent = `${s.step}. ${s.short}`;
    btn.title = s.title;
    btn.addEventListener('click', () => {
      state.isPlayingAssembly = false;
      updateAssemblyPlayBtn();
      setAssemblyStep(s.step);
    });
    wrap.appendChild(btn);
  });
}

function setAssemblyStep(stepNum) {
  state.assemblyStep = clamp(stepNum, 1, 7);
  state.assemblyStepProgress = 0;
  state.assemblyAutoTimer = 0;

  document.querySelectorAll('#stepPills .step-pill').forEach(el => {
    const n = Number(el.dataset.step);
    el.classList.toggle('current', n === state.assemblyStep);
    el.classList.toggle('done', n < state.assemblyStep);
  });

  const info = ASSEMBLY_STEPS[state.assemblyStep - 1];
  document.getElementById('stepDescText').innerHTML = `<b>${info.title}：</b>${info.desc}`;
  updatePartVisibilityAndMaterials();

  // 智能调整视角看清当前装配区域（按装机归位后的包围盒计算，留足上下安全边距）
  const savedProg = state.assemblyStepProgress;
  state.assemblyStepProgress = 1.0;
  layoutRobotAtCurrentState();

  if (info.focus === 'head') {
    frameObjectsInViewport(getVisibleHolders('head'), { marginV: 1.85, marginH: 1.55 });
  } else if (info.focus === 'neck') {
    const holders = [...getVisibleHolders('neck'), ...getVisibleHolders('trunk')];
    frameObjectsInViewport(holders, { marginV: 1.75, marginH: 1.45 });
  } else if (info.focus === 'trunk') {
    frameObjectsInViewport(getVisibleHolders('trunk'), { marginV: 1.85, marginH: 1.55 });
  } else {
    frameObjectsInViewport(getVisibleHolders('all'), { dir: CAM_PRESET_DIRS.iso, marginV: 1.62, marginH: 1.38 });
  }

  state.assemblyStepProgress = savedProg;
  layoutRobotAtCurrentState();
}

function updateExplodePlayBtn() {
  const btn = document.getElementById('btnPlayExplode');
  btn.textContent = state.isPlayingExplode ? '⏸ 暂停' : '▶ 演示';
}

function updateAssemblyPlayBtn() {
  const btn = document.getElementById('btnStepPlay');
  btn.textContent = state.isPlayingAssembly ? '⏸ 暂停' : '▶ 自动装机';
}

function applyTheme(isDark) {
  state.isDark = isDark;
  document.body.classList.toggle('theme-dark', isDark);
  document.getElementById('btnTheme').textContent = isDark ? '☀️' : '🌙';
  scene.environment = isDark ? studioEnvDark : studioEnvLight;
  hemiLight.intensity = isDark ? 0.9 : 1.08;
  shadowFloor.material.opacity = isDark ? 0.28 : 0.14;
  gridHelper.material.opacity = isDark ? 0.22 : 0.34;
  guideMat.color.setHex(isDark ? 0xff7b42 : 0xea580c);
}

// ============================================================================
// UI 控件与键盘快捷键事件绑定
// ============================================================================
function bindEvents() {
  // 折叠左右栏
  const shell = document.getElementById('appShell');
  document.getElementById('btnToggleLeft').addEventListener('click', () => {
    shell.classList.toggle('left-collapsed');
  });
  document.getElementById('btnToggleRight').addEventListener('click', () => {
    shell.classList.toggle('right-collapsed');
  });

  // 主题切换
  document.getElementById('btnTheme').addEventListener('click', () => applyTheme(!state.isDark));

  // 搜索与结构树视图切换
  const searchInput = document.getElementById('searchInput');
  const searchClear = document.getElementById('searchClear');
  searchInput.addEventListener('input', e => {
    state.searchQuery = e.target.value;
    searchClear.style.display = state.searchQuery ? 'block' : 'none';
    buildTreeSidebar();
  });
  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    state.searchQuery = '';
    searchClear.style.display = 'none';
    buildTreeSidebar();
  });

  document.getElementById('treeViewTabs').addEventListener('click', e => {
    const btn = e.target.closest('.seg-tab');
    if (!btn) return;
    state.treeView = btn.dataset.view;
    document.querySelectorAll('#treeViewTabs .seg-tab').forEach(b => b.classList.toggle('active', b === btn));
    buildTreeSidebar();
  });

  // 爆炸模式切换
  document.getElementById('explodeModeBar').addEventListener('click', e => {
    const btn = e.target.closest('.hud-btn');
    if (!btn) return;
    state.explodeMode = btn.dataset.mode;
    document.querySelectorAll('#explodeModeBar .hud-btn').forEach(b => b.classList.toggle('active', b === btn));
    if (state.dockMode === 'explode') {
      const nextVal = state.targetExplode < 0.35 ? 0.72 : state.targetExplode;
      setTargetExplode(nextVal, true);
    }
  });

  // 材质分色模式切换
  document.getElementById('materialModeBar').addEventListener('click', e => {
    const btn = e.target.closest('.hud-btn');
    if (!btn) return;
    state.materialMode = btn.dataset.mat;
    document.querySelectorAll('#materialModeBar .hud-btn').forEach(b => b.classList.toggle('active', b === btn));
    updatePartVisibilityAndMaterials();
  });

  // 辅助功能开关
  document.getElementById('btnGuideLines').addEventListener('click', e => {
    state.showGuideLines = !state.showGuideLines;
    e.currentTarget.classList.toggle('blue-active', state.showGuideLines);
  });

  document.getElementById('btnCallouts').addEventListener('click', e => {
    state.showCallouts = !state.showCallouts;
    e.currentTarget.classList.toggle('blue-active', state.showCallouts);
  });

  document.getElementById('btnReplicaBoards').addEventListener('click', e => {
    state.showReplicaBoards = !state.showReplicaBoards;
    e.currentTarget.classList.toggle('blue-active', state.showReplicaBoards);
    const activeTotal = allParts.filter(p => !p.isReplicaBoard || state.showReplicaBoards).length;
    document.getElementById('partCountBadge').textContent = `${activeTotal} 件`;
    buildCategoryChips();
    buildTreeSidebar();
    updatePartVisibilityAndMaterials();
    if (!state.selectedPartUid) renderRightPanel();
  });

  document.getElementById('btnPoseToggle').addEventListener('click', e => {
    state.poseMode = state.poseMode === 'zero' ? 'home' : 'zero';
    e.currentTarget.classList.toggle('blue-active', state.poseMode === 'home');
    e.currentTarget.textContent = state.poseMode === 'home' ? '🦆 官方站姿' : '🦆 零位/站姿';
  });

  // 子系统局部拆解栏
  document.getElementById('scopeBar').addEventListener('click', e => {
    const btn = e.target.closest('.hud-btn[data-scope]');
    if (!btn) return;
    setDockMode('explode');
    if (btn.dataset.scope !== 'all' && state.targetExplode < 0.72) {
      state.targetExplode = 0.90;
      syncExplodeSliderUI(state.targetExplode);
    }
    setExplodeScope(btn.dataset.scope);
  });

  document.getElementById('btnIsolateScope').addEventListener('click', e => {
    if (state.explodeScope === 'all') {
      // 如果当前是整机，若有选中零件则自动孤立该零件的子系统
      if (state.selectedPartUid) {
        const p = partByUid.get(state.selectedPartUid);
        if (p) setExplodeScope(p.subsystem);
      } else {
        setExplodeScope('head');
      }
    }
    state.isolatedScope = !state.isolatedScope;
    e.currentTarget.classList.toggle('active', state.isolatedScope);
    updatePartVisibilityAndMaterials();
  });

  document.getElementById('btnRestoreAll').addEventListener('click', () => {
    state.isolatedScope = false;
    state.hiddenCategories.clear();
    allParts.forEach(p => { p.userHidden = false; });
    document.getElementById('btnIsolateScope').classList.remove('active');
    buildCategoryChips();
    buildTreeSidebar();
    updatePartVisibilityAndMaterials();
    renderRightPanel();
  });

  // 底部坞模式切换
  document.getElementById('dockModeSwitch').addEventListener('click', e => {
    const btn = e.target.closest('.dock-mode-btn');
    if (!btn) return;
    setDockMode(btn.dataset.dock);
  });

  // 爆炸滑块 & 预设档位 & 播放按钮
  document.getElementById('explodeSlider').addEventListener('input', e => {
    state.isPlayingExplode = false;
    updateExplodePlayBtn();
    setTargetExplode(Number(e.target.value) / 100);
  });

  document.querySelectorAll('.preset-btn[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.isPlayingExplode = false;
      updateExplodePlayBtn();
      setTargetExplode(Number(btn.dataset.preset) / 100, true);
    });
  });

  document.getElementById('btnPlayExplode').addEventListener('click', () => {
    state.isPlayingExplode = !state.isPlayingExplode;
    if (state.isPlayingExplode) {
      state.playDirection = state.targetExplode > 0.92 ? -1 : 1;
    }
    updateExplodePlayBtn();
  });

  // 装机向导按钮
  document.getElementById('btnStepPrev').addEventListener('click', () => {
    state.isPlayingAssembly = false;
    updateAssemblyPlayBtn();
    setAssemblyStep(state.assemblyStep - 1);
  });
  document.getElementById('btnStepNext').addEventListener('click', () => {
    state.isPlayingAssembly = false;
    updateAssemblyPlayBtn();
    setAssemblyStep(state.assemblyStep + 1);
  });
  document.getElementById('btnStepPlay').addEventListener('click', () => {
    state.isPlayingAssembly = !state.isPlayingAssembly;
    if (state.isPlayingAssembly && state.assemblyStep >= 7 && state.assemblyStepProgress >= 1) {
      setAssemblyStep(1);
    }
    updateAssemblyPlayBtn();
  });

  // 相机快捷栏
  document.getElementById('camRail').addEventListener('click', e => {
    const btn = e.target.closest('.cam-btn');
    if (!btn) return;
    const cam = btn.dataset.cam;
    if (cam === 'focus') {
      if (state.selectedPartUid) {
        const p = partByUid.get(state.selectedPartUid);
        if (p) focusOnObjects([p.holder], 3.2);
      } else {
        setCameraPreset('iso');
      }
    } else {
      setCameraPreset(cam);
    }
  });

  // 键盘快捷键（未在输入框聚焦时生效）
  window.addEventListener('keydown', e => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if (e.key === ' ') {
      e.preventDefault();
      if (state.dockMode === 'explode') {
        document.getElementById('btnPlayExplode').click();
      } else {
        document.getElementById('btnStepPlay').click();
      }
    } else if (e.key === '1') setCameraPreset('iso');
    else if (e.key === '2') setCameraPreset('front');
    else if (e.key === '3') setCameraPreset('side');
    else if (e.key === '4') setCameraPreset('back');
    else if (e.key === '5') setCameraPreset('top');
    else if (e.key === 'f' || e.key === 'F') {
      if (state.selectedPartUid) {
        const p = partByUid.get(state.selectedPartUid);
        if (p) focusOnObjects([p.holder], 3.2);
      }
    } else if (e.key === 'Escape') {
      selectPart(null);
    }
  });

  // 3D 模型 Raycaster 鼠标悬停 / 单击选中 / 双击聚焦
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };

  const pickPart = e => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const visibleTargets = pickableMeshes.filter(m => m.userData.partRef?.holder.visible);
    const hits = raycaster.intersectObjects(visibleTargets, false);
    return hits.length ? hits[0].object.userData.partRef : null;
  };

  canvas.addEventListener('pointerdown', e => {
    downPos = { x: e.clientX, y: e.clientY };
    state.camAnim = null; // 用户手动拖拽时立刻让出相机控制权
  });

  canvas.addEventListener('pointermove', e => {
    if (!mjModel) return;
    const hitPart = pickPart(e);
    const nextHover = hitPart ? hitPart.uid : null;
    if (nextHover !== state.hoveredPartUid) {
      state.hoveredPartUid = nextHover;
      updatePartVisibilityAndMaterials();
    }
    const pill = document.getElementById('hoverPill');
    if (hitPart) {
      canvas.style.cursor = 'pointer';
      const cat = CATEGORIES[hitPart.category]?.label || '';
      pill.innerHTML = `<b>${hitPart.cn}</b> · ${hitPart.bodyCn} · <span style="opacity:0.8">${cat}</span>（单击看档案 / 双击特写）`;
      pill.style.opacity = '1';
    } else {
      canvas.style.cursor = 'grab';
      pill.style.opacity = '0';
    }
  });

  canvas.addEventListener('pointerup', e => {
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    if (dist > 5 || !mjModel) return;
    const hitPart = pickPart(e);
    selectPart(hitPart ? hitPart.uid : null);
  });

  canvas.addEventListener('dblclick', e => {
    if (!mjModel) return;
    const hitPart = pickPart(e);
    if (hitPart) {
      selectPart(hitPart.uid);
      focusOnObjects([hitPart.holder], 3.2);
    } else {
      setCameraPreset('iso');
    }
  });
}

// ============================================================================
// 主渲染循环
// ============================================================================
let lastTime = performance.now();

function resizeIfNeeded() {
  const w = viewportEl.clientWidth;
  const h = viewportEl.clientHeight;
  if (w === 0 || h === 0) return;
  const dpr = renderer.getPixelRatio();
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}

function animate(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  resizeIfNeeded();

  // 平滑相机飞行
  if (state.camAnim) {
    state.camAnim.t += dt / state.camAnim.duration;
    const k = smoothstep(0, 1, state.camAnim.t);
    camera.position.lerpVectors(state.camAnim.startPos, state.camAnim.endPos, k);
    controls.target.lerpVectors(state.camAnim.startTarget, state.camAnim.endTarget, k);
    if (state.camAnim.t >= 1) state.camAnim = null;
  }

  applyExplodeAndPose(dt);
  controls.update();
  update2DOverlays();
  renderer.render(scene, camera);

  requestAnimationFrame(animate);
}

// 启动应用
bindEvents();
loadRobotModel().catch(err => {
  console.error(err);
  document.getElementById('loadingOverlay').innerHTML =
    `<div style="color:#ef4444;font-weight:700;font-size:14px;">模型加载失败：${err.message}</div>
     <div style="color:var(--muted);font-size:12px;">请通过本地 HTTP 服务打开（例如运行 打开鸭子爆炸图.command）</div>`;
});
requestAnimationFrame(animate);
