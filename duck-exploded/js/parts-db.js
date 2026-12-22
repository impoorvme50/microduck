/**
 * Microduck 整机爆炸图工程元数据库
 * 数据源：pollen-robotics/microduck_rl (70 个视觉 CAD 零件)
 *      + fanhao375/microduck-replica (飞特 HD-1910 整机复刻方案、三小板硬件、2026-11-02 BOM)
 */

/** 5 大功能子系统定义 */
export const SUBSYSTEMS = [
  {
    id: 'head',
    name: '头部总成',
    en: 'Head & Vision',
    color: '#ef4444',
    desc: '整机大脑与表情核心：容纳 Radxa Zero 3W 主控、RPI Robot HAT、IMX219 摄像头、扬声器、ID 33/34 舵机与可动鸟喙（占整机约 23% 质量）'
  },
  {
    id: 'neck',
    name: '颈部机构',
    en: '3-DOF Neck',
    color: '#8b5cf6',
    desc: '双连杆三自由度颈部：串联 ID 30/31/32 三颗舵机，实现伸脖、点头与 ±170° 水平转头，中间穿行总线与电源线束'
  },
  {
    id: 'trunk',
    name: '躯干核心',
    en: 'Trunk & Power',
    color: '#f59e0b',
    desc: '整机承力基座与供电中心：固定左右髋偏航舵机 (ID 20/10)、外挂 NP-F550 2S 电池及复刻三小板（总线 IMU / HUB / 电池触点板）'
  },
  {
    id: 'left_leg',
    name: '左腿分支',
    en: 'Left Leg (ID 20–24)',
    color: '#10b981',
    desc: '5 自由度左足串联运动链：髋偏航 → 髋横滚 → 髋俯仰 → 膝俯仰 → 踝俯仰，配 2mm 金属加固板与薄壁深沟球轴承'
  },
  {
    id: 'right_leg',
    name: '右腿分支',
    en: 'Right Leg (ID 10–14)',
    color: '#0ea5e9',
    desc: '5 自由度右足串联运动链：与左腿完全镜像对称，承担双足步行重心倒换、原地转向与前滚翻起身支撑'
  }
];

/** 5 种 BOM 零件类别定义 */
export const CATEGORIES = {
  shell:       { id: 'shell',       label: '外观壳体',     badge: 'PLA / TPU', color: '#f97316' },
  frame:       { id: 'frame',       label: '核心结构件',   badge: 'PLA / 铝合金', color: '#64748b' },
  servo:       { id: 'servo',       label: '总线舵机',     badge: 'HD-1910 ×15', color: '#ef4444' },
  bearing:     { id: 'bearing',     label: '薄壁轴承',     badge: '标准件 ×14', color: '#06b6d4' },
  electronics: { id: 'electronics', label: '电控与传感',   badge: 'PCB / 电池', color: '#22c55e' }
};

/**
 * 16 个刚体节点元数据（含对应 microduck-replica/scripts/render_assembly.py 的 15 刚体分色方案）
 */
export const BODY_META = {
  trunk_base:      { cn: '躯干主体',       subsystem: 'trunk',     order: 1,  palette: '#d64541', step: 1 },
  yaw2roll:        { cn: '左髋 yaw→roll',  subsystem: 'left_leg',  order: 2,  palette: '#f08e2a', step: 2 },
  hip_l:           { cn: '左髋 roll 件',    subsystem: 'left_leg',  order: 3,  palette: '#e8c42d', step: 2 },
  upper_leg_left:  { cn: '左大腿',         subsystem: 'left_leg',  order: 4,  palette: '#78b642', step: 3 },
  leg:             { cn: '左小腿',         subsystem: 'left_leg',  order: 5,  palette: '#30a078', step: 4 },
  ankle_left:      { cn: '左踝与脚掌',     subsystem: 'left_leg',  order: 6,  palette: '#3498be', step: 4 },
  neck:            { cn: '颈根双连杆',     subsystem: 'neck',      order: 7,  palette: '#3c69be', step: 5 },
  neck_pitch:      { cn: '颈俯仰 U 架',    subsystem: 'neck',      order: 8,  palette: '#785ac3', step: 5 },
  yaw_roll_motion: { cn: '头 yaw/roll 机构', subsystem: 'neck',    order: 9,  palette: '#be50af', step: 5 },
  jaw_soft:        { cn: '头部主舱总成',   subsystem: 'head',      order: 10, palette: '#e1698c', step: 6 },
  jaw_hinge:       { cn: '鸟喙下颌机构',   subsystem: 'head',      order: 11, palette: '#f43f5e', step: 6 },
  bearing_roll:    { cn: '右髋 yaw→roll',  subsystem: 'right_leg', order: 12, palette: '#966e46', step: 2 },
  hip_l_2:         { cn: '右髋 roll 件',    subsystem: 'right_leg', order: 13, palette: '#5a788c', step: 2 },
  upper_leg_right: { cn: '右大腿',         subsystem: 'right_leg', order: 14, palette: '#c8a05a', step: 3 },
  leg_2:           { cn: '右小腿',         subsystem: 'right_leg', order: 15, palette: '#46afaf', step: 4 },
  ankle_right:     { cn: '右踝与脚掌',     subsystem: 'right_leg', order: 16, palette: '#afaf3c', step: 4 }
};

/** 15 颗总线舵机精确信息（与 fanhao375/microduck-replica 实机一致） */
export const SERVO_INFO = {
  10: { cn: '右髋偏航舵机', en: 'right_hip_yaw',   chain: '腹部 HUB → 10 → 11 → 12 → 13 → 14', range: '-30° ~ +25°', homeDeg: 0.0 },
  11: { cn: '右髋横滚舵机', en: 'right_hip_roll',  chain: '腹部 HUB → 10 → 11 → 12 → 13 → 14', range: '-22° ~ +22°', homeDeg: 5.0 },
  12: { cn: '右髋俯仰舵机', en: 'right_hip_pitch', chain: '腹部 HUB → 10 → 11 → 12 → 13 → 14', range: '-90° ~ +90°', homeDeg: 26.2 },
  13: { cn: '右膝俯仰舵机', en: 'right_knee',      chain: '腹部 HUB → 10 → 11 → 12 → 13 → 14', range: '-90° ~ +90°', homeDeg: 0.3 },
  14: { cn: '右踝俯仰舵机', en: 'right_ankle',     chain: '腹部 HUB → 10 → 11 → 12 → 13 → 14', range: '-90° ~ +90°', homeDeg: -26.0 },
  20: { cn: '左髋偏航舵机', en: 'left_hip_yaw',    chain: '腹部 HUB → 20 → 21 → 22 → 23 → 24', range: '-25° ~ +30°', homeDeg: 0.0 },
  21: { cn: '左髋横滚舵机', en: 'left_hip_roll',   chain: '腹部 HUB → 20 → 21 → 22 → 23 → 24', range: '-22° ~ +22°', homeDeg: -5.0 },
  22: { cn: '左髋俯仰舵机', en: 'left_hip_pitch',  chain: '腹部 HUB → 20 → 21 → 22 → 23 → 24', range: '-90° ~ +90°', homeDeg: -26.2 },
  23: { cn: '左膝俯仰舵机', en: 'left_knee',       chain: '腹部 HUB → 20 → 21 → 22 → 23 → 24', range: '-90° ~ +90°', homeDeg: -0.3 },
  24: { cn: '左踝俯仰舵机', en: 'left_ankle',      chain: '腹部 HUB → 20 → 21 → 22 → 23 → 24', range: '-90° ~ +90°', homeDeg: 26.0 },
  30: { cn: '下颈俯仰舵机', en: 'neck_pitch',      chain: '头部 HAT → 30 → 31 → 32 → 33 → 34', range: '-90° ~ +60°', homeDeg: 20.0 },
  31: { cn: '上颈抬头舵机', en: 'head_pitch',      chain: '头部 HAT → 30 → 31 → 32 → 33 → 34', range: '-90° ~ +90°', homeDeg: 20.0 },
  32: { cn: '头部偏航舵机', en: 'head_yaw',        chain: '头部 HAT → 30 → 31 → 32 → 33 → 34', range: '-170° ~ +170°', homeDeg: 0.0 },
  33: { cn: '头部横滚舵机', en: 'head_roll',       chain: '头部 HAT → 30 → 31 → 32 → 33 → 34', range: '-25° ~ +25°', homeDeg: 0.0 },
  34: { cn: '鸟喙开合舵机', en: 'mouth',           chain: '头部 HAT → 30 → 31 → 32 → 33 → 34', range: '-5° ~ +30°', homeDeg: 0.0 }
};

/**
 * 38 种 CAD 网格 + 3 块复刻自制 PCB 的完整工程与 BOM 档案
 * realisticColor: 工业写实材质配色；roughness / metalness: PBR 质感参数
 */
export const PART_CATALOG = {
  // === 外观壳体 (shell) ===
  top_head_shell: {
    cn: '头部上壳', category: 'shell', material: 'PLA 3D 打印', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#f1f5f9', roughness: 0.36, metalness: 0.02, step: 7,
    role: '包裹头部电控舱、扬声器与俯仰/偏航舵机的流线型顶盖。',
    mount: '通过前后 M2 自攻螺丝锁紧在头部下壳与前脸面板上。',
    tip: '整机散热与拆装最频繁的壳体；所有电控、摄像头与 34 号舵机调试完毕后再最终合盖。'
  },
  bottom_head_shell: {
    cn: '头部下壳（上喙一体）', category: 'shell', material: 'PLA 3D 打印', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#f59e0b', roughness: 0.38, metalness: 0.02, step: 6,
    role: '头部主承载底壳并延伸出鸭子上喙造型，底部开孔穿入颈部 yaw/roll 机构。',
    mount: '内部承载电机支架、ID 33/34 舵机及下巴铰链，底部固定前脸面板。',
    tip: '注意底孔边缘给 ±170° 头部偏航线束留出顺滑倒角，防止反复扭头磨破总线绝缘皮。'
  },
  face_part: {
    cn: '前脸面板', category: 'shell', material: 'PLA 3D 打印', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#334155', roughness: 0.45, metalness: 0.08, step: 6,
    role: '头部正面结构件，集成前置广角摄像头开孔、VL53L5X ToF 测距窗与眼睛定位孔。',
    mount: '夹紧在头上下壳前端，背面用 M2 螺丝固定 M12 镜头座与主控堆叠架。',
    tip: '如果使用 VL53L5X V2 ToF 模块，需核对开窗孔径避免红外发射区被 PLA 遮挡导致测距漂移。'
  },
  noenoeil: {
    cn: '眼部装饰环', category: 'shell', material: 'PLA 3D 打印', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#facc15', roughness: 0.32, metalness: 0.05, step: 7,
    role: '环绕摄像头镜头的外装饰圈，赋予 Microduck 标志性的大眼睛神态。',
    mount: '卡扣/粘接于前脸面板镜头口外侧。',
    tip: '可换成鲜黄、荧光橙或双色丝绸 PLA 提升正面辨识度，不影响 160° 广角镜头视野。'
  },
  soft_mouth_top: {
    cn: '软上喙垫 (TPU)', category: 'shell', material: 'TPU 95A 软料（建议）', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#fb923c', roughness: 0.72, metalness: 0.0, step: 7,
    role: '贴合在上喙内沿的柔性防滑垫，用于夹取积木、玩具小球时增大摩擦力并缓冲碰撞。',
    mount: '卡入头部下壳前端上唇槽位。',
    tip: 'BOM 原表特别注明“建议改用 TPU 软料”，若用硬 PLA 夹取光滑物体极易打滑。'
  },
  jaw_soft: {
    cn: '软下喙垫 (TPU)', category: 'shell', material: 'TPU 95A 软料（建议）', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#fb923c', roughness: 0.72, metalness: 0.0, step: 7,
    role: '下颌前端的柔性喙缘，与软上喙闭合形成防滑夹爪，并在跌倒前扑时吸收头部冲击。',
    mount: '卡装于下巴骨架 jaw 前端。',
    tip: '与软上喙成对使用 TPU 打印效果最佳；若改色可做出极具表现力的双色鸭嘴。'
  },
  left_shell: {
    cn: '躯干左侧外壳', category: 'shell', material: 'PLA 3D 打印', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#f1f5f9', roughness: 0.38, metalness: 0.02, step: 7,
    role: '保护躯干左侧线束、总线 IMU 与左髋偏航舵机，兼作跌倒前滚翻时的光滑圆弧滚面。',
    mount: '横向合扣到 trunk_base 与电源支架两侧，以 M2 螺丝紧固。',
    tip: '底部裤口专为左髋 ±22° 横滚与 -25°~+30° 偏航留有净空，切勿私自向下加长包边。'
  },
  right_shell: {
    cn: '躯干右侧外壳', category: 'shell', material: 'PLA 3D 打印', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#f1f5f9', roughness: 0.38, metalness: 0.02, step: 7,
    role: '与左壳镜像对称，包裹躯干右侧电子舱与右髋偏航舵机，提供平滑滚翻轮廓。',
    mount: '横向锁固于躯干底座右侧。',
    tip: '装合前先确认腹部 wire_hub 电池进线端子高度（≤5mm）不顶壳，以免合壳困难。'
  },
  foot_left: {
    cn: '左脚面', category: 'shell', material: 'PLA 3D 打印（高填充）', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#f97316', roughness: 0.42, metalness: 0.02, step: 4,
    role: '左脚掌主受力壳体，将踝关节俯仰力矩均匀传递至地面支撑面。',
    mount: '上方与左脚踝支架 ankle_left 锁合，底部贴合左脚底板 sole_left。',
    tip: '前滚翻着地与原地踏步冲击集中于脚掌，建议 ≥40% 填充打印。'
  },
  foot_right: {
    cn: '右脚面', category: 'shell', material: 'PLA 3D 打印（高填充）', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#f97316', roughness: 0.42, metalness: 0.02, step: 4,
    role: '右脚掌主受力壳体，与左脚面镜像对称。',
    mount: '上方连接右脚踝支架 ankle_right，下方贴合右脚底板 sole_right。',
    tip: '飞特版装配时请核对左右脚镜像编号，避免装反导致重心支撑多边形偏移。'
  },

  // === 核心结构件 (frame) ===
  trunk_base: {
    cn: '躯干主承力底座', category: 'frame', material: '建议 CNC 铝合金（或高强 PLA）', qty: '1 件', bomPrice: '金属件 5件套 ¥45',
    realisticColor: '#475569', roughness: 0.34, metalness: 0.62, step: 1,
    role: '全机骨架的零位基座！直接承受双腿反作用力、颈部惯性力矩与躯干内两颗髋偏航舵机负载。',
    mount: '安装 ID 20 / ID 10 两颗竖直髋偏航舵机、下端两颗 16×22×4 轴承，顶部托起总线 IMU 板。',
    tip: 'BOM 明确标明“建议铝合金”！塑料打印件在频繁摔倒与前滚翻后舵机安装耳易开裂。'
  },
  power_support: {
    cn: '电源电池支架', category: 'frame', material: 'PLA / PETG 3D 打印', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#334155', roughness: 0.50, metalness: 0.08, step: 1,
    role: '位于躯干后部的电池滑轨与定位骨架，夹持外挂的 NP-F550 锂电池包。',
    mount: '锁固在躯干底座后方，内部压接香蕉形电池接口板（pogo_pin / banana_pcb）。',
    tip: 'NP-F550 电池约 71mm 长，有一半以上靠此支架外挂定位，滑轨公差需修整顺滑。'
  },
  banana_pcb_locker: {
    cn: '香蕉形 PCB 锁扣', category: 'frame', material: 'PLA 3D 打印', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#64748b', roughness: 0.48, metalness: 0.1, step: 1,
    role: '从后上方压紧电池接口电路板（POGO_PIN_1V0A），防止拔插电池时接口板松脱移位。',
    mount: '盖压在电池触点板上方并与电源支架锁紧。',
    tip: '安装前先测试电池香蕉插针插拔力度，确保电源正负极零虚接。'
  },
  yaw2roll: {
    cn: '髋偏航→横滚转接架', category: 'frame', material: 'PLA / 飞特专用改件', qty: '2 件（左右同型）', bomPrice: '全套打印约 ¥139',
    realisticColor: '#475569', roughness: 0.45, metalness: 0.18, step: 2,
    role: '将竖直的髋偏航轴（ID 20/10）转换为水平的髋横滚轴（ID 21/11）的核心 L 型转架。',
    mount: '上端接髋偏航舵盘并贴合 16×22×4 轴承，内部卧装髋横滚舵机。',
    tip: '飞特 HD-1910 与 XL330 外形尺寸不同，此件必须严格使用飞特版 CAD 打印，严禁混用！'
  },
  bearing_roll: {
    cn: '髋横滚轴承压盖', category: 'frame', material: '建议 CNC 铝合金（飞特版加厚至 3.5mm）', qty: '2 件', bomPrice: '金属件套 ¥45',
    realisticColor: '#94a3b8', roughness: 0.30, metalness: 0.72, step: 2,
    role: '从前侧固定髋横滚 16×22×4 副支撑轴承，形成双支点简支梁消除舵机单悬臂径向晃动。',
    mount: '扣装在 yaw2roll 前侧面，压紧前端薄壁轴承外圈。',
    tip: '飞特 v2.1 CAD 将该件厚度由 3.0mm 加强至 3.5mm，建议直接上金属件彻底杜绝胯部虚位。'
  },
  hip_l: {
    cn: '髋横滚十字连接件', category: 'frame', material: 'PLA / 加强打印件', qty: '2 件（左右同型）', bomPrice: '全套打印约 ¥139',
    realisticColor: '#cbd5e1', roughness: 0.42, metalness: 0.15, step: 2,
    role: '连接髋横滚输出轴与大腿髋俯仰轴的十字转接块，同时支撑大腿内侧 16×22×4 轴承。',
    mount: '内侧锁死在 ID 21/11 舵盘上，外侧承载大腿髋俯仰轴。',
    tip: '此处承受整条腿侧摆的全部弯矩，螺丝务必点涂乐泰 243 螺纹胶防松。'
  },
  upper_leg_left: {
    cn: '左大腿主结构件', category: 'frame', material: 'PLA / 飞特专用改件', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#e2e8f0', roughness: 0.40, metalness: 0.08, step: 3,
    role: '左腿主承力构件，上下双仓并排嵌装左髋俯仰（ID 22）与左膝俯仰（ID 23）两颗舵机。',
    mount: '内侧配对 2mm 大腿加固板夹紧双舵机，下端内置膝轴 16×22×4 轴承。',
    tip: '飞特版大腿槽位按 HD-1910 机身重新设计；装舵机前先理顺 3P 总线穿槽方向。'
  },
  upper_leg_right: {
    cn: '右大腿主结构件', category: 'frame', material: 'PLA / 飞特专用改件', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#e2e8f0', roughness: 0.40, metalness: 0.08, step: 3,
    role: '右腿主承力构件，与左大腿镜像对称，内置 ID 12（右髋俯仰）和 ID 13（右膝）两颗舵机。',
    mount: '内侧配合右大腿金属加固板锁紧，防止大扭矩蹬地时两颗舵机相对扭转。',
    tip: '左右大腿重量对称度直接影响直线行走不跑偏，请用同一卷耗材同参数打印。'
  },
  upper_leg_rigidity_plate: {
    cn: '大腿金属加固板', category: 'frame', material: '强烈建议 CNC 铝合金（2mm 厚）', qty: '2 件', bomPrice: '金属件套 ¥45',
    realisticColor: '#cbd5e1', roughness: 0.24, metalness: 0.85, step: 3,
    role: '贴合在大腿内侧的刚性加强筋板，把上下两颗舵机锁成一个封闭盒式刚体，极大抑制走路抖腿。',
    mount: '从大腿内侧用平尾螺丝穿入双舵机侧孔紧固。',
    tip: '上游原版仅 1mm 厚，飞特 CAD 仓库实测加厚到 2mm 并强烈推荐 CNC 铝合金，刚性提升立竿见影！'
  },
  leg: {
    cn: '小腿主结构件', category: 'frame', material: 'PLA / 飞特专用改件', qty: '2 件（左右同型）', bomPrice: '全套打印约 ¥139',
    realisticColor: '#cbd5e1', roughness: 0.42, metalness: 0.12, step: 4,
    role: '连接膝关节与脚踝的承力小腿，底部腔体内嵌踝俯仰舵机（左 ID 24 / 右 ID 14）。',
    mount: '上端锁接膝舵机输出舵盘与膝轴承，下端夹装踝舵机并走线至脚踝。',
    tip: '坐姿休息时膝关节弯折近 90°，小腿后侧过线槽不要有毛刺以免划伤舵机线。'
  },
  ankle_left: {
    cn: '左脚踝支架', category: 'frame', material: 'PLA / 飞特专用改件', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#ea580c', roughness: 0.40, metalness: 0.06, step: 4,
    role: '将左踝舵机 ID 24 的俯仰转矩传递至左脚掌，另一侧由 10×15×3 轴承对称支撑。',
    mount: '一侧锁接 ID 24 舵盘，另一侧压入 10×15×3 轴承，底部连接左脚面。',
    tip: '飞特版左右踝结构件与上游体积不同（经适配减重修形），注意区分左右件。'
  },
  ankle_right: {
    cn: '右脚踝支架', category: 'frame', material: 'PLA / 飞特专用改件', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#ea580c', roughness: 0.40, metalness: 0.06, step: 4,
    role: '连接右踝舵机 ID 14 与右脚掌的对称双支点脚踝支架。',
    mount: '一侧锁接 ID 14 舵盘，对侧配 10×15×3 轴承，下端锁固右脚面。',
    tip: '脚踝螺栓松动会直接引发站立高频画圈震荡，装机必涂乐泰 243 螺纹胶。'
  },
  sole_left: {
    cn: '左脚底防滑底板', category: 'frame', material: 'PLA + 外贴黑色水波纹防滑垫', qty: '1 件', bomPrice: '防滑垫 ¥16',
    realisticColor: '#eab308', roughness: 0.65, metalness: 0.0, step: 4,
    role: '构成 54×41 mm 左脚支撑多边形基准，外贴橡胶防滑垫确保桌面起步与转向不打滑。',
    mount: '贴合锁固在左脚面 foot_left 底面。',
    tip: '实机走路稳定性的隐形功臣：BOM 推荐贴黑色水波纹鞋底防滑垫（摩擦系数与仿真更吻合）。'
  },
  sole_right: {
    cn: '右脚底防滑底板', category: 'frame', material: 'PLA + 外贴黑色水波纹防滑垫', qty: '1 件', bomPrice: '防滑垫 ¥16',
    realisticColor: '#eab308', roughness: 0.65, metalness: 0.0, step: 4,
    role: '与左脚底板镜像对称的右脚支撑底面。',
    mount: '贴合锁固在右脚面 foot_right 底面。',
    tip: '裁切防滑垫时边缘平齐勿翘边，避免抬脚仅 1.5~2 cm 步高时蹭地绊倒。'
  },
  neck: {
    cn: '颈部连杆侧板', category: 'frame', material: '建议 CNC 铝合金（2 片成对）', qty: '2 件', bomPrice: '金属件套 ¥45',
    realisticColor: '#94a3b8', roughness: 0.28, metalness: 0.78, step: 5,
    role: '左右两片平行夹板将下颈舵机 (ID 30) 与上颈舵机 (ID 31) 锁成高刚性双连杆脖子。',
    mount: '从左右两侧夹紧 ID 30 与 ID 31 两颗舵机，中心距 50 mm。',
    tip: '头部总成重约 173g 且重心最高，颈板受力杠杆极大，强烈推荐升级铝合金 CNC 件！'
  },
  neck_pitch: {
    cn: '颈部俯仰 U 型架', category: 'frame', material: 'PLA 3D 打印', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#475569', roughness: 0.44, metalness: 0.14, step: 5,
    role: '连接上颈俯仰轴（ID 31）与头部偏航轴（ID 32）的倒 U 型过渡支架。',
    mount: '底部锁在 ID 31 舵盘上，顶部嵌装 16×22×4 水平推力/径向支撑轴承。',
    tip: '头部电控电源线与舵机总线从此处穿过进入头部，装配时确认线束留出顺滑弧度。'
  },
  yaw_roll_motion: {
    cn: '头部偏航/横滚机构座', category: 'frame', material: 'PLA / 飞特专用改件', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#64748b', roughness: 0.42, metalness: 0.16, step: 5,
    role: '精密正交二轴机构座：内部竖装头部偏航舵机 (ID 32)，前后各嵌一颗 16×22×4 轴承支撑头部横滚轴。',
    mount: '下接 neck_pitch 轴承座，前后双轴承托起整个头部主舱左右歪头（±25°）。',
    tip: '2026-10-31 修订重点核对处：这里竖装的是 ID 32 偏航舵机，切勿与 ID 34 嘴巴舵机混淆。'
  },
  motor_support: {
    cn: '头部舵机固定支架', category: 'frame', material: 'PLA 3D 打印', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#38bdf8', roughness: 0.46, metalness: 0.08, step: 6,
    role: '藏在头壳内部的拱桥式压紧架，将头部横滚舵机 (ID 33) 与嘴部舵机 (ID 34) 牢牢固定在头部下壳内。',
    mount: '从上方压合在头部内部两颗舵机壳体上，并与头下壳螺丝锁固。',
    tip: '先装好 yaw_roll_motion 和两颗头内舵机、走好总线，再盖上 motor_support 锁紧。'
  },
  jaw: {
    cn: '下巴骨架（鸟喙下颌）', category: 'frame', material: 'PLA 3D 打印', qty: '1 件', bomPrice: '全套打印约 ¥139',
    realisticColor: '#f59e0b', roughness: 0.40, metalness: 0.04, step: 6,
    role: '可绕水平轴张合 -5°~+30° 的硬质下颌骨架，由 ID 34 嘴巴舵机直接驱动。',
    mount: '一端接 ID 34 舵盘，另一端套入右侧 10×15×3 副轴承形成顺滑双端铰链。',
    tip: '嘴巴舵机不进 14 维强化学习平衡策略，专门负责嘎嘎叫同步张嘴与地面夹取互动。'
  },

  // === 总线舵机 (servo) ===
  xl330: {
    cn: '总线舵机（飞特 HD-1910 / XL330）', category: 'servo', material: '金属齿轮智能串行总线舵机', qty: '15 颗', bomPrice: '¥120 / 颗（共 ¥1800）',
    realisticColor: '#1e293b', roughness: 0.36, metalness: 0.35, step: 2,
    role: '整机核心动力单元，全机共 15 颗（左腿 5 + 右腿 5 + 颈头嘴 5），单线半双工 1 Mbps 总线级联。',
    mount: '直供 NP-F550 2S 电池原压（6.6–8.2V，不经过 5V 降压！），单颗需提前用 URT2 改好唯一 ID。',
    tip: '复刻主线采用飞特 HD-1910M（相比官方 XL330 成本直降且实机跑通站立、行走与前滚翻起身），装机前务必逐颗写入 ID 并测试中位 2048！'
  },

  // === 薄壁轴承 (bearing) ===
  seeed_bearing__configuration__22x16x4: {
    cn: '薄壁深沟球轴承 16×22×4', category: 'bearing', material: '轴承钢（内16 × 外22 × 厚4 mm）', qty: '11 颗', bomPrice: '¥3.5 / 颗（共 ¥38.5）',
    realisticColor: '#e2e8f0', roughness: 0.16, metalness: 0.94, step: 2,
    role: '关节副支撑大口径薄壁轴承，消除舵机单侧输出轴的径向弯矩，大幅延长舵机齿轮寿命并减少关节虚位。',
    mount: '分布于双髋偏航(2)、双髋横滚(2)、双髋俯仰(2)、双膝(2)、颈俯仰顶(1)、头横滚前后(2)，合计 11 颗。',
    tip: '压入打印件轴承座时应均匀施力（切忌暴力硬敲导致 PLA 胀裂），略紧可用 400 目砂纸轻修内孔。'
  },
  seeed_bearing__configuration_default: {
    cn: '薄壁深沟球轴承 10×15×3', category: 'bearing', material: '轴承钢（内10 × 外15 × 厚3 mm）', qty: '3 颗', bomPrice: '¥2.8 / 颗（共 ¥8.4）',
    realisticColor: '#cbd5e1', roughness: 0.16, metalness: 0.94, step: 4,
    role: '小尺寸轻量副支撑轴承，为脚踝与下巴铰链提供低阻顺滑的副端旋转支撑。',
    mount: '分布于左踝副侧(1)、右踝副侧(1)与头部下颌副侧(1)，全机合计 3 颗。',
    tip: '注意区分 10×15×3（3 颗）与 16×22×4（11 颗），此外 6×12×3（4 颗）仅用于选配轮滑鞋。'
  },

  // === 电控与传感 (electronics) ===
  pcb__raspberry_pi_zero_2_w: {
    cn: 'Radxa Zero 3W 主控板（头内大脑）', category: 'electronics', material: 'RK3566 四核 Linux 单板机 (65×30mm)', qty: '1 块', bomPrice: '¥309（2G 带排针）',
    realisticColor: '#15803d', roughness: 0.42, metalness: 0.22, step: 6,
    role: '整机算力核心！运行 Armbian Linux、Rust 50Hz 控制守护进程 robotd、ONNX 强化学习策略推理与 Microduck Studio 网页中控。',
    mount: '重要事实：主控装在“头壳前腔”而非躯干里！通过 40 针排针与后方 RPI Robot HAT 对插（叠层间距 7.3mm）。',
    tip: '排线从主控 MIPI CSI 直连前方摄像头（仅约 13mm，不穿过脖子），烧卡前务必核对 ZERO 3W / Cubie A7Z 主板丝印选择对应镜像！'
  },
  elec_rpi_robot_hat_pcb: {
    cn: 'RPI Robot HAT 机器人扩展板', category: 'electronics', material: '4 层 1.0mm PCB (65×30.9mm · 官方开源)', qty: '1 块', bomPrice: '约 ¥140（嘉立创打样/拼团）',
    realisticColor: '#1d4ed8', roughness: 0.40, metalness: 0.25, step: 6,
    role: '一块板干四件事：① 2S 电池降压 5V 供主控 + 电池原压直供总线舵机；② 半双工 UART 总线驱动；③ 音频编解码/功放/麦克风；④ Stemma I2C 外接 ToF。',
    mount: '紧贴在 Radxa Zero 3W 后侧（40 针直插叠层），位于头部内部正中偏前。',
    tip: 'Pollen Robotics 官方 Apache-2.0 完整开源（含 Gerber/BOM/贴片坐标），舵机直接吃电池原压 7.4V 而不是 5V！'
  },
  m12_lens_holder: {
    cn: 'IMX219 摄像头模块与 M12 镜头座', category: 'electronics', material: 'CMOS 模组 + 铝合金/工程塑料镜头座', qty: '1 套', bomPrice: '¥46.8（160° 广角）',
    realisticColor: '#1f2937', roughness: 0.35, metalness: 0.35, step: 6,
    role: '固定 IMX219 图像传感器与广角镜头光轴，为机载视觉与 Studio 实时图传提供画面输入。',
    mount: '固定在前脸面板背面，紧邻 Radxa Zero 3W 的 MIPI CSI 接口。',
    tip: '排线极短，装配前先插好测试出图，避免全头装完后返工拆线。'
  },
  lens: {
    cn: '160° 广角光学镜头 (M12)', category: 'electronics', material: '多层镀膜光学玻璃 + 金属镜筒', qty: '1 颗', bomPrice: '含于摄像头模组',
    realisticColor: '#0f172a', roughness: 0.12, metalness: 0.65, step: 6,
    role: '大视场角鱼眼/广角镜头，让仅 25 cm 高的小鸭同时看清脚前地面目标与前方行人。',
    mount: '旋入 M12 镜头座，凸出穿过前脸面板与眼睛装饰环中央。',
    tip: '实机通电后可通过 Microduck Studio 实时图传画面微调旋拧焦距，清晰后再点少量胶固定。'
  },
  speaker: {
    cn: '机载扬声器（8Ω 2W）', category: 'electronics', material: '微型腔体喇叭', qty: '1 颗', bomPrice: '¥2.35',
    realisticColor: '#27272a', roughness: 0.48, metalness: 0.30, step: 6,
    role: '发出拟真鸭叫“嘎嘎”音效、本地离线语音交互反馈与系统提示音。',
    mount: '置于头壳后上方空腔内，直接接入 RPI Robot HAT 板载 PAM8406D 功放端子。',
    tip: '音频功放与麦克风均集成在 HAT 板上，无需外接独立声卡模块。'
  },
  np_f970: {
    cn: 'NP-F550 2S 锂电池包', category: 'electronics', material: '7.4V 2S 锂电（6.6–8.2V 相机通用电池）', qty: '1 块', bomPrice: '¥47',
    realisticColor: '#1e293b', roughness: 0.42, metalness: 0.12, step: 7,
    role: '全机动力能源！直接给 15 颗舵机提供 2S 原始电压，并经由头部 HAT 降压 5V 供主控运行。',
    mount: '外挂卡入躯干后下方的电源支架 power_support，前端触点压接 pogo_pin 电池接口板。',
    tip: '注意上游模型文件名为 np_f970，但实际复刻强烈推荐轻量化的 NP-F550（单节配重最接近官方 744g 重心分布）。'
  },

  // === fanhao375/microduck-replica 复刻特有三小板（程序化精确几何叠加） ===
  replica_imu_to_dxl: {
    cn: '总线 IMU 板 (imu_to_dxl 1V0A)', category: 'electronics', material: 'STM32G031 + LSM6DSV16X (27×30mm 竖装 PCB)', qty: '1 块', bomPrice: '¥80（可嘉立创打样/拼团）',
    realisticColor: '#0369a1', roughness: 0.34, metalness: 0.25, step: 1, isReplicaBoard: true,
    role: 'fanhao375 复刻核心突破！把躯干 6 轴 IMU 伪装成总线上的一个“假舵机”（ID 200），与舵机共用单线半双工总线回传躯干真实姿态！',
    mount: '竖直嵌装在电源支架 power_support 背面内腔（即电池背面、紧贴官方 MJCF imu 站点 X=-21mm, Z=-14.7mm），四角 M2 螺丝刚性固连于躯干。',
    tip: '为什么 IMU 装在躯干电池背板而不在头里？因为头会绕颈部三关节转动，RL 策略需要的是“躯干质心系”的姿态角速度；若采用早期 45×22mm 老版板也可经铜柱平装，注意在上位机校准安装旋转矩阵！'
  },
  replica_wire_hub: {
    cn: '舵机总线 HUB 板 (wire_hub 1V0A)', category: 'electronics', material: '22.3 × 28.2 mm 无源集线 PCB（平装）', qty: '1 块', bomPrice: '¥36（含电池接口板）',
    realisticColor: '#0284c7', roughness: 0.36, metalness: 0.25, step: 1, isReplicaBoard: true,
    role: '躯干供电与总线分线枢纽！汇总来自电池的 2S 电源与穿颈而来的主总线，分发至左腿 (20–24)、右腿 (10–14) 与背面总线 IMU (ID 200)。',
    mount: '水平平装在躯干底座 trunk_base 顶部、左右两颗髋偏航舵机 (ID 20/10) 正中央上方凹槽内（Z ≈ +27mm，位于颈根后方）。',
    tip: '踩坑提示：原版绿色螺钉端子 CN1 高 8.4mm 容易顶外壳，该处净空仅约 5mm，建议改用 ≤4.5mm 贴片按压端子或直接焊硅胶线！'
  },
  replica_pogo_pin: {
    cn: '电池香蕉接口板 (POGO_PIN_1V0A)', category: 'electronics', material: '39.19 × 6.79 mm 双针触点 PCB（顶置横装）', qty: '1 块', bomPrice: '含于 HUB 套件',
    realisticColor: '#15803d', roughness: 0.34, metalness: 0.32, step: 1, isReplicaBoard: true,
    role: '对接 NP-F550 电池顶部正负极插孔（中心距 33.8mm），将 7.4V 2S 电池主电引出至躯干顶部总线 HUB。',
    mount: '水平横置在电池 NP-F550 正上方槽口（Z ≈ +33mm），两根 2.5mm 香蕉插针朝下直插电池触点，上方由香蕉形锁扣 banana_pcb_locker 压紧。',
    tip: '焊线务必区分左 GND / 右 Battery 极性并选用能承载 3–5A 的硅胶导线，装电池前先用万用表通断档复核防反接！'
  }
};

/**
 * 7 步渐进式装机向导（对齐 机械行者Robo B站《从零安装教程》与 21 页安装说明书）
 */
export const ASSEMBLY_STEPS = [
  {
    step: 1,
    title: '① 躯干基座与三小板',
    short: '躯干核心',
    desc: '在躯干底座 trunk_base 装入左右髋偏航舵机 (ID 20/10) 与底部轴承；双舵机顶面平装 wire_hub 集线板，后方电源支架背板竖装总线 IMU 板，电池槽顶压装香蕉触点板。',
    focus: 'trunk'
  },
  {
    step: 2,
    title: '② 左右髋部二轴机构',
    short: '双髋关节',
    desc: '依次安装左右 yaw2roll 转接架、髋横滚舵机 (ID 21/11)、加厚轴承压盖与 16×22×4 轴承，接上髋横滚十字架 hip_l 形成灵活双轴髋部。',
    focus: 'all'
  },
  {
    step: 3,
    title: '③ 左右大腿与金属加固板',
    short: '双侧大腿',
    desc: '向左右大腿嵌装髋俯仰 (ID 22/12) 与膝俯仰 (ID 23/13) 舵机及膝轴承，内侧锁紧 2mm 铝合金加固板消除扭转虚位。',
    focus: 'all'
  },
  {
    step: 4,
    title: '④ 小腿、脚踝与防滑脚掌',
    short: '小腿脚掌',
    desc: '装入左右小腿与踝舵机 (ID 24/14)，连接脚踝支架与 10×15×3 副轴承，合装脚面与脚底板并贴好水波纹防滑垫。',
    focus: 'all'
  },
  {
    step: 5,
    title: '⑤ 三自由度双连杆颈部',
    short: '颈部机构',
    desc: '用两片铝合金颈板夹紧下颈 (ID 30) 与上颈 (ID 31) 舵机，顶端装配颈俯仰 U 架、16×22×4 轴承及头 yaw/roll 机构座 (ID 32 + 前后双轴承)。',
    focus: 'neck'
  },
  {
    step: 6,
    title: '⑥ 头部电控舱、视觉与鸟喙',
    short: '头部核心',
    desc: '在头下壳内安装头横滚 (ID 33)、嘴部 (ID 34) 舵机、电机支架与下颌铰链；前腔叠装 RPI Robot HAT + Radxa Zero 3W、IMX219 广角镜头、前脸与扬声器。',
    focus: 'head'
  },
  {
    step: 7,
    title: '⑦ 外观封箱、软喙与电池挂载',
    short: '封箱完工',
    desc: '扣装头部上壳、眼部装饰环、TPU 软上下喙与躯干左右外壳，最后将满电 NP-F550 锂电池推入后方电池滑轨，整机复刻完工！',
    focus: 'all'
  }
];

/**
 * 计算每个刚体（Body）和每个零件（Part）在三种爆炸模式下的世界空间位移（单位：米，X 前 / Y 左 / Z 上）
 */

/** 模式 1：装配链阶梯双级爆炸（第一级刚体世界偏移，m — 紧凑黄金比例） */
const CHAIN_BODY_OFFSETS = {
  trunk_base:      [0.000,  0.000,  0.000],
  neck:            [0.004,  0.000,  0.030],
  neck_pitch:      [0.007,  0.000,  0.058],
  yaw_roll_motion: [0.010,  0.000,  0.090],
  jaw_soft:        [0.014,  0.000,  0.132],
  jaw_hinge:       [0.014,  0.000,  0.132],

  yaw2roll:        [0.003,  0.018, -0.028],
  hip_l:           [0.006,  0.042, -0.046],
  upper_leg_left:  [0.003,  0.072, -0.070],
  leg:             [-0.004, 0.084, -0.112],
  ankle_left:      [0.003,  0.090, -0.152],

  bearing_roll:    [0.003, -0.018, -0.028],
  hip_l_2:         [0.006, -0.042, -0.046],
  upper_leg_right: [0.003, -0.072, -0.070],
  leg_2:           [-0.004,-0.084, -0.112],
  ankle_right:     [0.003, -0.090, -0.152]
};

/** 模式 2：竖直分层爆炸图（参考 SolidWorks 00-microduck装配体爆炸图1.png） */
const VERTICAL_BODY_OFFSETS = {
  trunk_base:      [0.000,  0.000,  0.000],
  neck:            [0.000,  0.000,  0.040],
  neck_pitch:      [0.000,  0.000,  0.078],
  yaw_roll_motion: [0.000,  0.000,  0.116],
  jaw_soft:        [0.000,  0.000,  0.168],
  jaw_hinge:       [0.000,  0.000,  0.152],

  yaw2roll:        [0.000,  0.010, -0.036],
  hip_l:           [0.000,  0.020, -0.062],
  upper_leg_left:  [0.000,  0.032, -0.094],
  leg:             [0.000,  0.036, -0.142],
  ankle_left:      [0.000,  0.038, -0.188],

  bearing_roll:    [0.000, -0.010, -0.036],
  hip_l_2:         [0.000, -0.020, -0.062],
  upper_leg_right: [0.000, -0.032, -0.094],
  leg_2:           [0.000, -0.036, -0.142],
  ankle_right:     [0.000, -0.038, -0.188]
};

/**
 * 获取刚体在指定模式下的基准世界爆炸向量 [dx, dy, dz]（单位 m）
 */
export function getBodyExplodeVector(bodyName, mode, worldCenter) {
  if (mode === 'vertical') {
    return VERTICAL_BODY_OFFSETS[bodyName] || [0, 0, 0];
  }
  if (mode === 'radial') {
    // 以躯干核心 (0, 0, 0.125) 为球心立体发散
    const cx = worldCenter[0] - 0.005;
    const cy = worldCenter[1];
    const cz = worldCenter[2] - 0.125;
    const len = Math.hypot(cx, cy, cz);
    if (len < 1e-4) return [0, 0, 0];
    const scale = 0.055 + len * 0.92;
    return [(cx / len) * scale, (cy / len) * scale, (cz / len) * scale];
  }
  return CHAIN_BODY_OFFSETS[bodyName] || [0, 0, 0];
}

/**
 * 获取单个零件相对于其所属刚体的“第二级内部拆解”世界偏移向量 [dx, dy, dz]（单位 m）
 * 严格遵循真实物理装配的螺丝拆卸方向，保证零件不穿模、不遮挡、左右完美镜像
 */
export function getPartLocalExplodeVector(part, mode) {
  const { bodyName, meshName, servoId, worldCenter } = part;
  const s = (bodyName === 'yaw2roll' || bodyName === 'hip_l' || bodyName === 'upper_leg_left' || bodyName === 'leg' || bodyName === 'ankle_left')
    ? 1
    : (bodyName === 'bearing_roll' || bodyName === 'hip_l_2' || bodyName === 'upper_leg_right' || bodyName === 'leg_2' || bodyName === 'ankle_right')
      ? -1
      : (worldCenter[1] >= 0 ? 1 : -1);

  let v = [0, 0, 0];

  if (bodyName === 'trunk_base') {
    if (meshName === 'trunk_base') v = [0, 0, 0];
    else if (meshName === 'left_shell') v = [0.003, 0.058, 0.012];
    else if (meshName === 'right_shell') v = [0.003, -0.058, 0.012];
    else if (meshName === 'power_support') v = [-0.044, 0, -0.004];
    else if (meshName === 'np_f970') v = [-0.098, 0, -0.006];
    else if (meshName === 'banana_pcb_locker') v = [-0.064, 0, 0.044];
    else if (meshName === 'xl330' && servoId === 20) v = [0.014, 0.022, 0.010];
    else if (meshName === 'xl330' && servoId === 10) v = [0.014, -0.022, 0.010];
    else if (meshName === 'seeed_bearing__configuration__22x16x4') v = [0.012, (worldCenter[1] >= 0 ? 0.016 : -0.016), -0.018];
    else if (meshName === 'replica_wire_hub') v = [-0.008, 0, 0.042];
    else if (meshName === 'replica_imu_to_dxl') v = [-0.016, 0, -0.022];
    else if (meshName === 'replica_pogo_pin') v = [-0.052, 0, 0.022];
  } else if (bodyName === 'neck') {
    if (meshName === 'neck') v = [0, worldCenter[1] >= 0 ? 0.028 : -0.028, 0];
    else if (meshName === 'xl330' && servoId === 30) v = [0.014, 0, -0.009];
    else if (meshName === 'xl330' && servoId === 31) v = [0.014, 0, 0.010];
  } else if (bodyName === 'neck_pitch') {
    if (meshName === 'seeed_bearing__configuration__22x16x4') v = [0, 0, 0.018];
  } else if (bodyName === 'yaw_roll_motion') {
    if (meshName === 'xl330') v = [0, -0.026, -0.006];
    else if (meshName === 'seeed_bearing__configuration__22x16x4') {
      v = worldCenter[0] > 0.026 ? [0.028, 0, 0] : [-0.028, 0, 0];
    }
  } else if (bodyName === 'jaw_soft') {
    if (meshName === 'top_head_shell') v = [0, 0, 0.072];
    else if (meshName === 'bottom_head_shell') v = [0, 0, -0.032];
    else if (meshName === 'motor_support') v = [0, 0, 0.030];
    else if (meshName === 'xl330' && servoId === 33) v = [-0.042, 0, -0.003];
    else if (meshName === 'speaker') v = [-0.048, 0.018, 0.034];
    else if (meshName === 'xl330' && servoId === 34) v = [0.005, 0.044, -0.003];
    else if (meshName === 'seeed_bearing__configuration_default') v = [0.005, -0.042, -0.003];
    else if (meshName === 'elec_rpi_robot_hat_pcb') v = [0.028, 0, 0.010];
    else if (meshName === 'pcb__raspberry_pi_zero_2_w') v = [0.056, 0, 0.010];
    else if (meshName === 'm12_lens_holder') v = [0.082, 0, 0.010];
    else if (meshName === 'face_part') v = [0.106, 0, 0.010];
    else if (meshName === 'lens') v = [0.132, 0, 0.010];
    else if (meshName === 'noenoeil') v = [0.152, 0, 0.010];
    else if (meshName === 'soft_mouth_top') v = [0.052, 0, -0.016];
  } else if (bodyName === 'jaw_hinge') {
    if (meshName === 'jaw') v = [0.026, 0, -0.042];
    else if (meshName === 'jaw_soft') v = [0.062, 0, -0.058];
  } else if (bodyName === 'yaw2roll' || bodyName === 'bearing_roll') {
    if (meshName === 'xl330') v = [0, 0, -0.020];
    else if (meshName === 'bearing_roll') v = [0.022, 0, 0];
    else if (meshName === 'seeed_bearing__configuration__22x16x4') v = [0.042, 0, 0];
  } else if (bodyName === 'hip_l' || bodyName === 'hip_l_2') {
    if (meshName === 'seeed_bearing__configuration__22x16x4') v = [0, s * 0.024, 0];
  } else if (bodyName === 'upper_leg_left' || bodyName === 'upper_leg_right') {
    if (meshName === 'upper_leg_left' || meshName === 'upper_leg_right') v = [0, s * 0.032, 0];
    else if (meshName === 'upper_leg_rigidity_plate') v = [0, -s * 0.030, 0];
    else if (meshName === 'xl330' && (servoId === 22 || servoId === 12)) v = [0.020, s * 0.008, 0.018];
    else if (meshName === 'xl330' && (servoId === 23 || servoId === 13)) v = [-0.022, s * 0.008, -0.018];
    else if (meshName === 'seeed_bearing__configuration__22x16x4') v = [-0.010, -s * 0.022, -0.016];
  } else if (bodyName === 'leg' || bodyName === 'leg_2') {
    if (meshName === 'leg') v = [0, -s * 0.016, 0];
    else if (meshName === 'xl330') v = [0, s * 0.024, -0.006];
  } else if (bodyName === 'ankle_left' || bodyName === 'ankle_right') {
    if (meshName === 'seeed_bearing__configuration_default') v = [0, -s * 0.026, 0.010];
    else if (meshName === 'ankle_left' || meshName === 'ankle_right') v = [0, 0, 0.012];
    else if (meshName === 'foot_left' || meshName === 'foot_right') v = [0.012, 0, -0.018];
    else if (meshName === 'sole_left' || meshName === 'sole_right') v = [0.012, 0, -0.044];
  }

  // 竖直分层模式下将头部与躯干的水平伸展适度收束，增强垂向机械图纸感
  if (mode === 'vertical') {
    if (bodyName === 'jaw_soft' && (meshName === 'elec_rpi_robot_hat_pcb' || meshName === 'pcb__raspberry_pi_zero_2_w' || meshName === 'm12_lens_holder' || meshName === 'face_part' || meshName === 'lens' || meshName === 'noenoeil')) {
      return [v[0] * 0.56, v[1], v[2] + (v[0] * 0.24)];
    }
    return [v[0] * 0.72, v[1] * 0.72, v[2] * 1.12];
  }

  // 径向星爆模式下适度增强零件拆散张力
  if (mode === 'radial') {
    return [v[0] * 1.18, v[1] * 1.18, v[2] * 1.18];
  }

  return v;
}

/**
 * 复刻项目总览指标数据（引自 fanhao375/microduck-replica & microduck-replica-cad）
 */
export const PROJECT_SUMMARY = {
  repoUrl: 'https://github.com/fanhao375/microduck-replica',
  cadUrl: 'https://github.com/fanhao375/microduck-replica-cad',
  bomTotalYuan: '¥2,966',
  servoModel: '飞特 HD-1910M ×15',
  mcuModel: 'Radxa Zero 3W (RK3566)',
  batteryModel: 'NP-F550 7.4V 2S 锂电',
  dofCount: 15,
  heightMm: '~255 mm',
  massG: '744 g',
  verifiedDemos: ['稳定站立', '桌面行走', '前滚翻后自主起身'],
  fiveBoards: [
    { name: 'Radxa Zero 3W', loc: '头部前腔', role: '大脑主控 · Linux + ONNX 策略 + Studio' },
    { name: 'RPI Robot HAT', loc: '头部中前', role: '官方开源 · 5V 降压 / 音频 / 舵机总线' },
    { name: 'imu_to_dxl (ID 200)', loc: '电池背板竖装', role: '自制小板 · 躯干 IMU 伪装成总线从机' },
    { name: 'wire_hub', loc: '双髋舵机顶', role: '自制小板 · 电池进线与双腿/颈部集线' },
    { name: 'POGO_PIN_1V0A', loc: '电池顶部槽', role: '自制小板 · NP-F550 香蕉触点顶压板' }
  ]
};
