/* ==========================================================================
   Microduck 飞特 HD-1910 接线工位工作台 · 结构化工程数据
   基线配置：15× HD-1910 (已改 ID) + Radxa ZERO 3W + RPI Robot HAT
           + 腹部 dxl_hub / banana_pcb + 总线 imu_to_dxl (ID 200) · 暂不接外设
   ========================================================================== */

window.WIRING_DATA = {
  // 硬件实物变体选项（支持顶部一键切换，联动蓝图丝印与引脚对照图）
  variants: {
    hatPort: {
      official_25: {
        id: 'official_25',
        shortLabel: 'HAT 原版 2.5mm (JST EH)',
        connectorName: 'JST EH 3P（2.5 mm 间距）',
        pinout: [
          { pin: 1, sig: 'GND', label: 'GND 地线', net: 'gnd' },
          { pin: 2, sig: '+BATT', label: '+BATT 电池原压', net: 'batt' },
          { pin: 3, sig: 'DATA', label: 'DATA 单线总线', net: 'data' },
        ],
        needsCross: true,
        summary: '原版 HAT 的 J13/J14 脚序与飞特 HD-1910 完全相反，必须使用 2.0mm↔2.5mm 交叉转接线（1↔3 交叉，2↔2 直通）。',
      },
      mod_20: {
        id: 'mod_20',
        shortLabel: 'HAT 改装 2.0mm 飞特口',
        connectorName: '2.0 mm 3P（商家改焊口，须蜂鸣档实测）',
        pinout: [
          { pin: 1, sig: 'DATA*', label: 'DATA（按实测确认）', net: 'data' },
          { pin: 2, sig: '+BATT', label: '+BATT 中间脚电源', net: 'batt' },
          { pin: 3, sig: 'GND*', label: 'GND（须通 40针 Pin 6）', net: 'gnd' },
        ],
        needsCross: false,
        summary: '部分淘宝飞特套装已改焊 2.0mm 座子。切勿盲插！上电前务必用万用表蜂鸣档定位哪一脚通 40 针 Pin 6 (GND)，再对准飞特线 Pin 3 (GND)。',
      },
    },
    hubBoard: {
      community_kit: {
        id: 'community_kit',
        shortLabel: 'community-kit dxl_hub',
        powerPort: 'J3 焊盘（1 = +BATT，2 = GND）',
        capNote: '板载 C1 预留位可并焊 1000–2200 µF / 16 V 电解电容（注意长脚正极接 +BATT），吸收行走大电流压降。',
        portsNote: '背面 3 个 3P 座接左腿、右腿、IMU；正面 1 个 3P 座向上穿过脖子。所有口三线并联。',
        caution: '焊接 J3 电源线前先用蜂鸣档确认各 3P 座子的 Pin 3 是否通 J3.2 (GND)、Pin 2 是否通 J3.1 (+BATT)。',
      },
      wire_hub_1v0a: {
        id: 'wire_hub_1v0a',
        shortLabel: 'replica wire_hub_1V0A',
        powerPort: 'CN1 端子/焊盘（1 = V / +BATT，2 = GND）',
        capNote: 'CN1 原设计螺钉端子高 8.4 mm 易顶结构，实装建议直接焊 18 AWG 硅胶线或改矮按压端子；输入端可并 1000 µF / 16 V 电容。',
        portsNote: 'J3–J6 为 2.0 mm 3P 飞特座（1=DATA, 2=VDD, 3=GND），J1/J2 为 1.2 mm 细口（1=GND, 2=VDD, 3=DATA，本基线用不到）。',
        caution: '特别注意：wire_hub_1V0A 的 J4 在工程预览图中丝印与焊盘编号有镜像感，插线前务必以万用表测通 CN1.2 (GND) 的实际引脚为准！',
      },
    },
    headChain: {
      split_j14: {
        id: 'split_j14',
        shortLabel: '头颈分口（J13 进 / J14 出）',
        desc: 'dxl_hub → 30(颈俯仰) → 过颈入 HAT J13；HAT J14 → 31 → 32 → 33 → 34（推荐，头部内走短线、过颈仅 1 根线）',
      },
      single_chain: {
        id: 'single_chain',
        shortLabel: '头颈一串到底（仅用 J13）',
        desc: 'dxl_hub → 30 → 31 → 32 → 33 → 34，再从末端或头部就近舵机的空口接 1 根转接线到 HAT J13',
      },
    },
  },

  // 全机 16 个总线节点（15 舵机 + 1 IMU）与 5 块硬件板卡详情
  nodes: {
    radxa: {
      id: 'radxa',
      badge: '主控',
      name: 'Radxa ZERO 3W',
      zone: '头部 · jaw_soft 刚体',
      color: 'blue',
      specs: [
        ['芯片', 'RK3566 四核 A55 · 65 × 30 mm'],
        ['供电输入', '由 HAT 经 40 针 Pin 2 / 4 供 +5V'],
        ['总线串口', 'UART2 (/dev/ttyS2) · Pin 8 (TX) / Pin 10 (RX) @ 1 Mbps'],
        ['系统镜像', '复刻镜像（已配好 uart2-m0 与热点 Microduck-xxxx）'],
      ],
      tips: [
        '40 针 5V 与板载 5V IN / USB_OTG 同网：HAT 通电池电时，严禁再用普通 USB 数据线连电脑！',
        '暂不接摄像头/ToF 时注意头壳散热，避免 RK3566 冲上 85 °C 降频到 408 MHz。',
      ],
    },
    hat: {
      id: 'hat',
      badge: '扩展板',
      name: 'Pollen RPI Robot HAT',
      zone: '头部 · 与主控 40 针叠层',
      color: 'amber',
      specs: [
        ['供电方式', '无独立 DC 座！直接经 J13 / J14 的 Pin 2 (+BATT) 取电池原压'],
        ['板上降压', 'AP63205 Buck (2A) + LM5050-1 理想二极管 → +5V 供主控'],
        ['TTL 总线口', 'J13 / J14（左侧靠外两个 3P 座，3A max）'],
        ['不用接口', 'J3 / J11（4P RS-485 不用）；J5–J8 / Speak. 本次留空'],
      ],
      tips: [
        '官方原版 J13/J14 脚序为 1=GND, 2=+BATT, 3=DATA，与飞特舵机完全相反！',
        '不要把电池直接先接在头部 HAT 再往下拖 10 颗腿舵机，大电流会过载。',
      ],
    },
    battery: {
      id: 'battery',
      badge: '电源',
      name: 'NP-F550 锂电池',
      zone: '躯干后下方外挂',
      color: 'red',
      specs: [
        ['规格', '2S 锂离子 · 标称 7.2–7.4 V（带载 6.6–8.2 V，满电 8.4 V）'],
        ['尺寸', '约 39 × 21 × 71 mm（切勿买成 NP-F970）'],
        ['电压监测', '无独立电量计，运行时直接读取舵机上报的母线电压'],
        ['安全建议', '首次上电调试建议用 7.2–7.8 V 电池或 7.4 V 限流稳压电源'],
      ],
      tips: [
        '8.4 V 满电刚好踩在 HD-1910 电压上限，零余量，切勿满电直接堵转测试！',
        '板上没有充电电路，插主控 USB-C 不会给电池充电，必须拆下用外部座充。',
      ],
    },
    banana: {
      id: 'banana',
      badge: '转接板',
      name: 'banana_pcb 电池转接板',
      zone: '躯干 · NP-F550 电池顶部',
      color: 'red',
      specs: [
        ['电池接触', '2 根 2.5 mm 香蕉插针插入电池正负极孔'],
        ['输出导线', '18 AWG 硅胶红/黑线接往 dxl_hub（严禁细杜邦线）'],
        ['极性核对', '焊接前必须先用万用表实测电池孔正负极与焊盘对应'],
        ['推荐加装', '正极干路串接 ≥6 A 船型开关或 XT30 对插头方便急停断电'],
      ],
      tips: [
        '每次拔插电池很费力且伤卡槽，在 banana_pcb → dxl_hub 之间加一个物理总开关会极大提升调试安全感。',
      ],
    },
    hub: {
      id: 'hub',
      badge: '配电/集线',
      name: 'dxl_hub / wire_hub 腹部集线板',
      zone: '躯干内腔 · 髋偏航舵机上方',
      color: 'red',
      specs: [
        ['电气本质', '无源三线并线配电板（全部 3P 座的 +BATT / GND / DATA 并联）'],
        ['输入电源', '接自 banana_pcb 的 18 AWG 红黑线（6.6–8.4 V）'],
        ['四路分发', '右腿 (10–14) · 左腿 (20–24) · 躯干 IMU (200) · 过颈总线 (→HAT)'],
        ['抗压降优化', '建议在电源进线处并联 1000–2200 µF / 16 V 电解电容'],
      ],
      tips: [
        '上电前用万用表蜂鸣档把每个 3P 座子的 GND 脚、+BATT 脚、DATA 脚通断全部点测一遍，并确认三者互不短路。',
      ],
    },
    imu: {
      id: 'imu',
      badge: 'ID 200',
      name: 'imu_to_dxl 总线 IMU 小板',
      zone: '躯干内腔 / 电池背面',
      color: 'purple',
      specs: [
        ['总线 ID', '200（伪装成总线第 16 个从机，1 Mbps）'],
        ['芯片', 'LSM6DSV16X 六轴 IMU + STM32G031 / GD32F303'],
        ['接线方式', '从 dxl_hub 独立拉 1 根 3P 线，仅作叶子节点'],
        ['协议兼容', '20261023c+ 镜像自动识别 Feetech 与 DXL 2.0 固件'],
      ],
      tips: [
        '严禁把腿部或头部舵机串联经过 IMU 小板的第二个口！小板铜箔不承载整机大电流。',
        '必须刚性锁死在躯干上不能晃动，插头加扎带/少量热熔胶防松；确认商家已预烧固件。',
      ],
    },
    // 右腿 10-14
    s10: { id: 's10', badge: 'ID 10', name: '右髋偏航 right_hip_yaw', zone: '右腿支路 · 第 1 颗（躯干内）', color: 'teal', branch: 'right_leg', prev: 'dxl_hub 右腿口', next: 'ID 11 右髋横滚', note: '固定在躯干底座内腔右侧，从 dxl_hub 就近接入。' },
    s11: { id: 's11', badge: 'ID 11', name: '右髋横滚 right_hip_roll', zone: '右腿支路 · 第 2 颗', color: 'teal', branch: 'right_leg', prev: 'ID 10 右髋偏航', next: 'ID 12 右髋俯仰', note: '跨偏航关节走线留柔和弧度，避免转动拉扯插头。' },
    s12: { id: 's12', badge: 'ID 12', name: '右髋俯仰 right_hip_pitch', zone: '右腿支路 · 第 3 颗（大腿上）', color: 'teal', branch: 'right_leg', prev: 'ID 11 右髋横滚', next: 'ID 13 右膝', note: '摆幅超 100°！沿大腿外侧走线，手动掰到极限蹲缩验余量。' },
    s13: { id: 's13', badge: 'ID 13', name: '右膝 right_knee', zone: '右腿支路 · 第 4 颗（大腿下）', color: 'teal', branch: 'right_leg', prev: 'ID 12 右髋俯仰', next: 'ID 14 右踝', note: '注意勿让导线被大腿铝合金加固板棱角夹伤。' },
    s14: { id: 's14', badge: 'ID 14', name: '右踝 right_ankle', zone: '右腿支路 · 末端（第 5 颗）', color: 'teal', branch: 'right_leg', prev: 'ID 13 右膝', next: '链条末端（另一口空置）', note: '末端空口无需端接电阻，确认插头扣紧不松脱。' },
    // 左腿 20-24
    s20: { id: 's20', badge: 'ID 20', name: '左髋偏航 left_hip_yaw', zone: '左腿支路 · 第 1 颗（躯干内）', color: 'cyan', branch: 'left_leg', prev: 'dxl_hub 左腿口', next: 'ID 21 左髋横滚', note: '固定在躯干底座内腔左侧，与 ID 10 镜像。' },
    s21: { id: 's21', badge: 'ID 21', name: '左髋横滚 left_hip_roll', zone: '左腿支路 · 第 2 颗', color: 'cyan', branch: 'left_leg', prev: 'ID 20 左髋偏航', next: 'ID 22 左髋俯仰', note: '与右腿镜像，检查横滚极限位不夹线。' },
    s22: { id: 's22', badge: 'ID 22', name: '左髋俯仰 left_hip_pitch', zone: '左腿支路 · 第 3 颗（大腿上）', color: 'cyan', branch: 'left_leg', prev: 'ID 21 左髋横滚', next: 'ID 23 左膝', note: '摆幅超 100°！沿左大腿外侧布线，手动蹲缩到底验余量。' },
    s23: { id: 's23', badge: 'ID 23', name: '左膝 left_knee', zone: '左腿支路 · 第 4 颗（大腿下）', color: 'cyan', branch: 'left_leg', prev: 'ID 22 左髋俯仰', next: 'ID 24 左踝', note: '跨膝关节走线避开转动连杆与金属板边缘。' },
    s24: { id: 's24', badge: 'ID 24', name: '左踝 left_ankle', zone: '左腿支路 · 末端（第 5 颗）', color: 'cyan', branch: 'left_leg', prev: 'ID 23 左膝', next: '链条末端（另一口空置）', note: '末端空口留空，确认线束不垂到地面脚底防滑垫处。' },
    // 颈头嘴 30-34
    s30: { id: 's30', badge: 'ID 30', name: '颈俯仰 neck_pitch', zone: '颈头支路 · 第 1 颗', color: 'orange', branch: 'head_neck', prev: 'dxl_hub 过颈口', next: '过脖子去往 HAT J13（或直连 ID 31）', note: '位于颈部根部，颈部前俯/后仰动作幅度大，过颈线务必留 S 形余量。' },
    s31: { id: 's31', badge: 'ID 31', name: '头俯仰 head_pitch', zone: '颈头支路 · 第 2 颗', color: 'orange', branch: 'head_neck', prev: 'HAT J14（分口）或 ID 30（单链）', next: 'ID 32 头偏航', note: '驱动整个头部俯仰，与 ID 30 双连杆联动，确认线束不缠绕轴承。' },
    s32: { id: 's32', badge: 'ID 32', name: '头偏航 head_yaw', zone: '颈头支路 · 第 3 颗', color: 'orange', branch: 'head_neck', prev: 'ID 31 头俯仰', next: 'ID 33 头横滚', note: '注意：软件中 32 是头偏航、34 是嘴，两颗不要混淆位置。' },
    s33: { id: 's33', badge: 'ID 33', name: '头横滚 head_roll', zone: '颈头支路 · 第 4 颗', color: 'orange', branch: 'head_neck', prev: 'ID 32 头偏航', next: 'ID 34 嘴', note: '位于头腔内部机构，理线避开 Radxa 与 HAT 焊脚。' },
    s34: { id: 's34', badge: 'ID 34', name: '嘴 mouth', zone: '颈头支路 · 末端（第 5 颗）', color: 'orange', branch: 'head_neck', prev: 'ID 33 头横滚', next: '链条末端（另一口空置）', note: '不由 RL 步态策略控制但运行时必查 ID 34；贴近主板注意留空气间隙。' },
  },

  // 8 个装机接线与分段上电步骤（顺序推进，自动保存勾选状态）
  steps: [
    {
      id: 'step-1',
      num: '01',
      phase: '断电准备',
      phaseType: 'off',
      title: '清点线材、电源状态与 15 颗舵机 ID',
      shortTitle: '清点线材与 ID',
      summary: '动手插第一根线前，先核对台面物料和电压状态，避免中途返工或满电过压风险。',
      highlightNodes: ['battery', 'banana', 'hub', 'hat', 'radxa', 'imu', 's10', 's20', 's30'],
      highlightWires: [],
      pinoutMode: 'overview',
      danger: {
        title: '不要拿刚充满 8.4 V 的电池做首次调试',
        text: 'NP-F550 满电 8.4 V 刚好踩在飞特 HD-1910 额定电压上限（零余量）。首次接线测试建议先用电量 7.2–7.8 V 的电池，或用 7.4 V（限流 2–3 A）可调直流稳压电源。',
      },
      checks: [
        { id: 'c1_1', text: '确认 15 颗 HD-1910 已按右腿 10–14 / 左腿 20–24 / 颈头嘴 30–34 装在正确关节位置' },
        { id: 'c1_2', text: '备好万用表（蜂鸣通断档 + 直流电压档）、18 AWG 红黑硅胶线及建议加装的 ≥6 A 物理电源开关/XT30' },
        { id: 'c1_3', text: '确认 microSD 卡已烧录 Radxa ZERO 3W 复刻镜像（20261023c 或更新版，支持总线 IMU 自动识别）' },
        { id: 'c1_4', text: '确认顶部两个「硬件变体开关」已切换到与你手头 HAT、dxl_hub 实物一致的型号' },
      ],
      notes: [
        '点击中间蓝图上的任意电路板或舵机方块，可随时查看该部件的详细引脚和避坑说明。',
        '你本次暂不接摄像头、ToF、喇叭，HAT 上的 Qwiic 口和绿色音频端子全程留空即可。',
      ],
    },
    {
      id: 'step-2',
      num: '02',
      phase: '断电焊接',
      phaseType: 'off',
      title: '连接电池干路：NP-F550 → banana_pcb → dxl_hub',
      shortTitle: '电池与腹部干路',
      summary: '用粗硅胶线把躯干电源主干接稳，这一路承载全机 15 颗舵机的峰值电流，严禁用杜邦线。',
      highlightNodes: ['battery', 'banana', 'hub'],
      highlightWires: ['w_batt_banana', 'w_banana_hub'],
      pinoutMode: 'power',
      danger: {
        title: '先测 NP-F550 实测极性，再焊 banana_pcb 导线！',
        text: '先把 banana_pcb 扣到电池上（悬空不连 hub），用万用表直流电压档核对红黑表笔正负，确认 +7.x V 对应板上的 +BATT / Battery 焊盘，再断电池焊接 18 AWG 导线。',
      },
      checks: [
        { id: 'c2_1', text: '实测 NP-F550 极性与 banana_pcb 的 +BATT / GND 焊盘完全一致（读数为正 7.2–7.8 V）' },
        { id: 'c2_2', text: '用 18 AWG 红黑硅胶线连接 banana_pcb 到腹部集线板电源进线端（严禁使用细杜邦线）' },
        { id: 'c2_3', text: '在红色 +BATT 干路上串接 ≥6 A 物理总开关或 XT30 对插头（方便后续急停和分段通电）' },
        { id: 'c2_4', text: '（可选增强）在 hub 电源输入并焊 1000–2200 µF / 16 V 电解电容，注意正负极不可反接' },
        { id: 'c2_5', text: '【断电必测】开关断开时拆下电池，万用表蜂鸣档测 hub 的 +BATT 与 GND 间绝不短路' },
      ],
      notes: [
        '记住：NP-F550 电池必须先接入躯干 dxl_hub，让双腿 10 颗承重舵机就近在腹部取电。',
        '所有焊接点套热缩管绝缘，防止合壳后碰触铝合金躯干底座短路。',
      ],
    },
    {
      id: 'step-3',
      num: '03',
      phase: '断电核针',
      phaseType: 'off',
      title: '制作/核对过颈转接线：dxl_hub ↔ HAT 3P 口',
      shortTitle: '核对 HAT 脚序反转',
      summary: '整机接线中最容易接错的一步！把飞特 2.0 mm 脚序与官方 HAT 2.5 mm 脚序用万用表逐针核死。',
      highlightNodes: ['hub', 'hat'],
      highlightWires: ['w_neck_bus'],
      pinoutMode: 'hat_cross',
      danger: {
        title: '飞特 HD-1910 与官方 HAT 的 1 脚 / 3 脚完全相反！',
        text: '飞特为 1=DATA, 2=Vcc, 3=GND；官方 HAT J13/J14 为 1=GND, 2=+BATT, 3=DATA。严禁按线色直连！中间 Pin 2 错位会当场烧板，插电前必须用万用表蜂鸣档逐针通断验收。',
      },
      checks: [
        { id: 'c3_1', text: '确认只接入 HAT 左侧靠外的 3 针 TTL 座（J13 / J14），4 针 RS-485 座（J3 / J11）保持空置' },
        { id: 'c3_2', text: '用万用表蜂鸣档逐一核对 dxl_hub 四个 3P 座子：找出实际通电源负极的 GND 脚（尤其检查 wire_hub J4）' },
        { id: 'c3_3', text: '端到端蜂鸣档实测过颈线：hub GND ↔ HAT 40 针 Pin 6 (GND) 导通' },
        { id: 'c3_4', text: '端到端蜂鸣档实测过颈线：hub +BATT ↔ HAT J13 Pin 2 (+BATT) 导通' },
        { id: 'c3_5', text: '端到端蜂鸣档实测过颈线：hub DATA ↔ HAT J13 DATA 脚导通，且 GND / +BATT / DATA 三线互不短路' },
      ],
      notes: [
        '官方 HAT 没有单独的电源插座，就是靠这根过颈总线里的 Pin 2 (+BATT) 和 GND 给头部的 HAT + Radxa 供电。',
        '中间 Pin 2 (+BATT) 绝不能接错；1 脚与 3 脚接反虽一般不立刻烧板，但会导致整机完全搜不到舵机。',
      ],
    },
    {
      id: 'step-4',
      num: '04',
      phase: '断电装配',
      phaseType: 'off',
      title: '叠插 Radxa ZERO 3W + HAT 并穿过颈部走线槽',
      shortTitle: '头部叠层与过颈布线',
      summary: '将主板与扩展板正确对插并放进头部支架，把过颈总线穿过三自由度脖子留足活动余量。',
      highlightNodes: ['radxa', 'hat', 'hub'],
      highlightWires: ['w_hat_radxa', 'w_neck_bus'],
      pinoutMode: 'gpio40',
      danger: {
        title: '严防双路 5 V 反灌烧毁 Radxa 主板！',
        text: 'Radxa ZERO 3W 的 40 针 5V 与板载 5V IN / USB_OTG 同网。只要 HAT 接通了电池电源，就绝对不要再把电脑普通 USB 线插进主板的 5V IN 口！',
      },
      checks: [
        { id: 'c4_1', text: '核对 Radxa 与 HAT 的 40 针 Pin 1 标记和 4 个定位孔完全重合，无错位、无反插 180°' },
        { id: 'c4_2', text: '检查两块板背面焊点无金属碎屑桥连，与头部支架固定稳妥且预留散热通风空间' },
        { id: 'c4_3', text: '过颈总线穿过颈部预留走线槽接入 HAT J13；此时【拔掉】dxl_hub 上的左右腿、头颈舵机和 IMU 线' },
        { id: 'c4_4', text: '手动把头部掰到最前低头、最后仰头、左右最大偏航/横滚极限位，确认过颈线有柔和 S 形余量不拉扯' },
        { id: 'c4_5', text: '确认已插入烧好复刻镜像的 microSD 卡，且 Radxa 两个 Type-C 口均未插线' },
      ],
      notes: [
        'RPI Robot HAT 与 Radxa 叠层仅靠 40 针传递 5V 电源、UART2 (Pin 8/10)、I2C3 (Pin 3/5) 等信号，无需额外飞线。',
      ],
    },
    {
      id: 'step-5',
      num: '05',
      phase: '首次通电',
      phaseType: 'power',
      title: '【Step 1 裸启】只亮主控 + HAT，确认热点与 Studio',
      shortTitle: '主控+HAT 首次通电',
      summary: '不挂任何舵机和 IMU，先单独验证“电池 → banana_pcb → dxl_hub → HAT 降压 5V → Radxa 启动”全供电链路。',
      highlightNodes: ['battery', 'banana', 'hub', 'hat', 'radxa'],
      highlightWires: ['w_batt_banana', 'w_banana_hub', 'w_neck_bus', 'w_hat_radxa'],
      pinoutMode: 'power_check',
      danger: {
        title: '上电瞬间手指随时准备断开关，前 3 秒盯紧电流与发热',
        text: '合上总开关瞬间若限流电源保护跳闸、听到异响或闻到焦味，立即断电复查 Step 2–4！正常裸机 7.4 V 侧输入电流约 0.25–0.5 A。',
      },
      checks: [
        { id: 'c5_1', text: '再次确认 dxl_hub 上仅插了「去往 HAT J13」这一根总线，双腿/头颈/IMU 均处于断开状态' },
        { id: 'c5_2', text: '接通 7.4 V 稳压电源（限流 2A）或扣上 7.2–7.8 V 电池并合上开关，板卡无异常发热' },
        { id: 'c5_3', text: '观察 Radxa 绿灯正常心跳闪烁；首次开机等待约 2–3 分钟完成分区扩容' },
        { id: 'c5_4', text: '手机连上鸭子热点 Microduck-xxxx（密码 microduck），浏览器成功打开 http://10.42.0.1:8000/（Microduck Studio）' },
        { id: 'c5_5', text: '验证完成后先软件关机或等待空闲再断开总开关，准备下一步接 IMU' },
      ],
      notes: [
        '若安卓手机打不开 10.42.0.1:8000，先关闭手机移动数据；若电脑开了 Clash TUN 模式，将局域网设为直连。',
        '裸启通过意味着供电系统、HAT 降压、40 针叠层和系统镜像 100% 正常，后续问题就只剩总线设备。',
      ],
    },
    {
      id: 'step-6',
      num: '06',
      phase: '二次通电',
      phaseType: 'power',
      title: '【Step 2 单测 IMU】接入躯干 imu_to_dxl（ID 200）',
      shortTitle: '接入躯干总线 IMU',
      summary: '先断电！在接入 15 颗舵机前，先单独把总线 IMU 挂进 dxl_hub 验证单线半双工通信已彻底打通。',
      highlightNodes: ['battery', 'banana', 'hub', 'hat', 'radxa', 'imu'],
      highlightWires: ['w_batt_banana', 'w_banana_hub', 'w_neck_bus', 'w_hat_radxa', 'w_hub_imu'],
      pinoutMode: 'imu_leaf',
      danger: {
        title: 'imu_to_dxl 只能做叶子节点，严禁串联下游舵机！',
        text: 'IMU 小板只能从 dxl_hub 单独拉一根短线接入，另一个座子必须空置。若把腿部大电流串过 IMU 小板，会直接烧断小板铜箔！',
      },
      checks: [
        { id: 'c6_1', text: '确认总开关已断开（彻底断电），再用一根短 AMP2.0 3P 线把 dxl_hub 独立口接到 imu_to_dxl' },
        { id: 'c6_2', text: '把 imu_to_dxl 刚性拧紧在躯干内腔/电池背面安装位，不晃动，插头加扎带或少量热熔胶防松' },
        { id: 'c6_3', text: '重新上电进入 Microduck Studio 总览/IMU 页：确认扫到总线 ID 200，且协议自动识别成功（Feetech 或 DXL 2.0）' },
        { id: 'c6_4', text: '拿在手里前后俯仰、左右横滚机身，观察 Studio 中的姿态读数平滑变化、无冻结或断连' },
        { id: 'c6_5', text: '验证通过后断开总开关，准备逐条腿接入舵机' },
      ],
      notes: [
        '如果搜不到 ID 200：首先确认买来的小板商家已烧录固件（主板镜像不会自动给 IMU 烧固件）；其次用万用表复查过颈线 1/3 脚是否接反。',
        '旧版镜像会因缺少舵机阻塞 IMU 显示，2026-10-30 及之后的 Studio 支持只接 IMU 独立诊断。',
      ],
    },
    {
      id: 'step-7',
      num: '07',
      phase: '分段接入',
      phaseType: 'power',
      title: '【Step 3 逐腿验收】先右腿 (10–14)，再左腿 (20–24)',
      shortTitle: '逐条腿菊花链验收',
      summary: '一条腿一条腿分次断电接入！逐路验证能在第一时间抓出夹线、松插或重复 ID，绝不 15 颗一起盲猜。',
      highlightNodes: ['hub', 'hat', 'radxa', 'imu', 's10', 's11', 's12', 's13', 's14', 's20', 's21', 's22', 's23', 's24'],
      highlightWires: ['w_batt_banana', 'w_banana_hub', 'w_neck_bus', 'w_hat_radxa', 'w_hub_imu', 'w_hub_rleg', 'w_rleg_chain', 'w_hub_lleg', 'w_lleg_chain'],
      pinoutMode: 'leg_chain',
      danger: {
        title: '插拔任何一条舵机线前，必须先断开电源总开关！',
        text: '总线带电插拔极易产生反电动势尖峰打伤半双工收发芯片或舵机 MCU。同时检查双腿导线：大腿摆幅超 100°，绝不能被金属加固板剪伤。',
      },
      checks: [
        { id: 'c7_1', text: '【断电】串好右腿菊花链：dxl_hub → 10(右髋yaw) → 11(roll) → 12(pitch) → 13(膝) → 14(踝)' },
        { id: 'c7_2', text: '手动把右腿掰到完全伸直与极限折叠（蹲缩），确认所有跨关节线缆留有弧度、不被金属板夹线' },
        { id: 'c7_3', text: '【上电验收右腿】进 Studio 舵机页：确认 ID 10 / 11 / 12 / 13 / 14 全部在线，电压约 7.2–7.8 V，手掰各关节读数平滑变化' },
        { id: 'c7_4', text: '【断电】串好左腿菊花链：dxl_hub → 20(左髋yaw) → 21(roll) → 22(pitch) → 23(膝) → 24(踝)，同样做极限屈伸余量检查' },
        { id: 'c7_5', text: '【上电验收双腿】进 Studio 确认右腿 10–14 + 左腿 20–24 + IMU 200 共 11 个设备全部稳定在线' },
      ],
      notes: [
        '若某条腿一插上去导致原本在线的 IMU 也掉线，立刻断电——说明该腿链路中存在电源短路或 DATA 对地短路，逐节断开二分排查即可。',
        '踝关节（ID 14 / 24）是两条腿的链条末端，空余的一个 3P 口留空即可。',
      ],
    },
    {
      id: 'step-8',
      num: '08',
      phase: '整机合龙',
      phaseType: 'finish',
      title: '【Step 4 全机合龙】接入颈头嘴 (30–34) 与 16 节点体检',
      shortTitle: '颈头嘴合龙与 16 节点体检',
      summary: '接上最后 5 颗颈头嘴舵机，完成 15 舵机 + 1 IMU 全部 16 节点在线体检，安全交接到零位标定阶段。',
      highlightNodes: ['battery', 'banana', 'hub', 'hat', 'radxa', 'imu', 's10', 's11', 's12', 's13', 's14', 's20', 's21', 's22', 's23', 's24', 's30', 's31', 's32', 's33', 's34'],
      highlightWires: ['w_batt_banana', 'w_banana_hub', 'w_neck_bus', 'w_hat_radxa', 'w_hub_imu', 'w_hub_rleg', 'w_rleg_chain', 'w_hub_lleg', 'w_lleg_chain', 'w_head_chain'],
      pinoutMode: 'final_16',
      danger: {
        title: '16 节点全亮后先别点 HOME / 上力！先做零位与方向标定',
        text: '飞特 HD-1910 读数方向与官方 XL330 相反，且未标定本机零位前直接上力可能导致关节猛撞限位甚至扫齿。必须先在手托/悬空状态下完成 Studio 上手清单里的零位与 IMU 方向校准！',
      },
      checks: [
        { id: 'c8_1', text: '【断电】按顶部选定的头颈串法接好 30(颈俯仰) → 31(头俯仰) → 32(头偏航) → 33(头横滚) → 34(嘴)' },
        { id: 'c8_2', text: '确认 HAT J14 若引出飞特线，同样经过了 1↔3 脚序核对（和 Step 3 同标准）' },
        { id: 'c8_3', text: '手动将头颈掰到全向极限位置，确认线束顺滑无缠绕、不碰主板裸露元件，合壳前留出散热通道' },
        { id: 'c8_4', text: '【全机上电】Studio 总览页确认全部 16 个节点（10–14 · 20–24 · 30–34 · 200）在线，无连续超时错误' },
        { id: 'c8_5', text: '逐一轻掰 15 个关节确认位置计数随动、电压/温度正常；暂不接外设时确认 mediad / tofd 未异常空转烤机' },
      ],
      notes: [
        '恭喜完成全部电气接线！下一步请完全照着 Studio 首页「上手清单」顺序做：舵机零位校准 → IMU 方向校准 → 写入主程序 → 配手柄 → 测试 Select 短按急停 → 站立行走。',
      ],
    },
  ],

  // 40 针已占用核心引脚表（供 Pinout 速查）
  gpio40Used: [
    { pin: 'Pin 1 / 17', name: '+3.3V', dir: 'Radxa → HAT', note: '主控回供 HAT 逻辑与收发器 3.3V' },
    { pin: 'Pin 2 / 4', name: '+5V', dir: 'HAT → Radxa', note: 'HAT AP63205 降压给主控供电（勿与 USB 5V 同时供）' },
    { pin: 'Pin 6 / 9 / 14 / 20', name: 'GND', dir: '公共地', note: '测 HAT 3P 口 GND 时的基准参考点（最常用 Pin 6）' },
    { pin: 'Pin 8 / 10', name: 'UART2 TX / RX', dir: 'GPIO14 / 15', note: '/dev/ttyS2 @ 1 Mbps，驱动 15 舵机 + IMU 总线' },
    { pin: 'Pin 3 / 5', name: 'I2C3 SDA / SCL', dir: 'GPIO02 / 03', note: 'HAT 板载音频/IMU 与 Qwiic J5（本次未接外设可闲置）' },
    { pin: 'Pin 31', name: 'GPIO06', dir: 'HAT → Radxa', note: 'LM5050-1 关机检测信号' },
  ],
};
