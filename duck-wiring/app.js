/* ==========================================================================
   Microduck 接线工位工作台 · 交互逻辑与精密 SVG 蓝图渲染器
   ========================================================================== */

(function () {
  'use strict';

  const DATA = window.WIRING_DATA;
  const STORAGE_KEY = 'microduck_wiring_bench_v1';

  // 应用状态（自动持久化至 localStorage）
  const state = {
    stepIndex: 0,
    viewMode: 'focus', // 'focus' | 'all'
    theme: 'light',    // 'light' | 'dark'
    zoom: 1,
    activeTab: 'step', // 'step' | 'node'
    selectedNodeId: null,
    hatPort: 'official_25',
    hubBoard: 'community_kit',
    headChain: 'split_j14',
    checked: {},        // { [checkId]: true }
    verifiedIds: {},    // { [nodeId]: true } 用于 16 节点点名矩阵
  };

  // DOM 缓存
  const els = {
    selHatPort: document.getElementById('selHatPort'),
    selHubBoard: document.getElementById('selHubBoard'),
    selHeadChain: document.getElementById('selHeadChain'),
    globalProgressText: document.getElementById('globalProgressText'),
    globalProgressFill: document.getElementById('globalProgressFill'),
    btnPinoutModal: document.getElementById('btnPinoutModal'),
    btnThemeToggle: document.getElementById('btnThemeToggle'),
    iconMoon: document.getElementById('iconMoon'),
    iconSun: document.getElementById('iconSun'),
    btnResetProgress: document.getElementById('btnResetProgress'),
    stepList: document.getElementById('stepList'),
    viewModeControl: document.getElementById('viewModeControl'),
    btnZoomOut: document.getElementById('btnZoomOut'),
    btnZoomIn: document.getElementById('btnZoomIn'),
    btnZoomReset: document.getElementById('btnZoomReset'),
    zoomPct: document.getElementById('zoomPct'),
    blueprintStage: document.getElementById('blueprintStage'),
    wiringSvg: document.getElementById('wiringSvg'),
    statusPhaseBadge: document.getElementById('statusPhaseBadge'),
    statusHintText: document.getElementById('statusHintText'),
    tabStepBtn: document.getElementById('tabStepBtn'),
    tabNodeBtn: document.getElementById('tabNodeBtn'),
    selectedNodePill: document.getElementById('selectedNodePill'),
    paneStep: document.getElementById('paneStep'),
    paneNode: document.getElementById('paneNode'),
    inspStepNum: document.getElementById('inspStepNum'),
    inspPhaseTag: document.getElementById('inspPhaseTag'),
    inspCheckCount: document.getElementById('inspCheckCount'),
    inspStepTitle: document.getElementById('inspStepTitle'),
    inspStepSummary: document.getElementById('inspStepSummary'),
    macroCardTitle: document.getElementById('macroCardTitle'),
    macroCardBadge: document.getElementById('macroCardBadge'),
    macroSvgBox: document.getElementById('macroSvgBox'),
    macroCaption: document.getElementById('macroCaption'),
    inspDangerTitle: document.getElementById('inspDangerTitle'),
    inspDangerText: document.getElementById('inspDangerText'),
    btnCheckAllStep: document.getElementById('btnCheckAllStep'),
    inspChecklist: document.getElementById('inspChecklist'),
    inspNotesList: document.getElementById('inspNotesList'),
    nodeDetailContent: document.getElementById('nodeDetailContent'),
    btnPrevStep: document.getElementById('btnPrevStep'),
    btnNextStep: document.getElementById('btnNextStep'),
    pinoutModal: document.getElementById('pinoutModal'),
    btnCloseModal: document.getElementById('btnCloseModal'),
    gpio40TableBody: document.getElementById('gpio40TableBody'),
    toast: document.getElementById('toast'),
  };

  let toastTimer = null;

  /** 读取本地持久化进度 */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved.stepIndex === 'number' && saved.stepIndex >= 0 && saved.stepIndex < DATA.steps.length) {
        state.stepIndex = saved.stepIndex;
      }
      if (saved.viewMode === 'focus' || saved.viewMode === 'all') state.viewMode = saved.viewMode;
      if (saved.theme === 'light' || saved.theme === 'dark') state.theme = saved.theme;
      if (DATA.variants.hatPort[saved.hatPort]) state.hatPort = saved.hatPort;
      if (DATA.variants.hubBoard[saved.hubBoard]) state.hubBoard = saved.hubBoard;
      if (DATA.variants.headChain[saved.headChain]) state.headChain = saved.headChain;
      if (saved.checked && typeof saved.checked === 'object') state.checked = saved.checked;
      if (saved.verifiedIds && typeof saved.verifiedIds === 'object') state.verifiedIds = saved.verifiedIds;
    } catch (_) {
      // 忽略异常存储
    }
  }

  /** 持久化状态到 localStorage */
  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          stepIndex: state.stepIndex,
          viewMode: state.viewMode,
          theme: state.theme,
          hatPort: state.hatPort,
          hubBoard: state.hubBoard,
          headChain: state.headChain,
          checked: state.checked,
          verifiedIds: state.verifiedIds,
        })
      );
    } catch (_) {
      // 忽略隐私模式写入限制
    }
  }

  /** 展示底部轻提示 */
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('show');
    }, 2000);
  }

  /** 统计单步勾选进度 */
  function getStepProgress(step) {
    const total = step.checks.length;
    const done = step.checks.filter((c) => Boolean(state.checked[c.id])).length;
    return { done, total, complete: done === total && total > 0 };
  }

  /** 统计全局勾选进度 */
  function getGlobalProgress() {
    let done = 0;
    let total = 0;
    DATA.steps.forEach((step) => {
      total += step.checks.length;
      step.checks.forEach((c) => {
        if (state.checked[c.id]) done += 1;
      });
    });
    return { done, total };
  }

  /** 应用浅色/暗夜蓝图主题 */
  function applyTheme() {
    const isDark = state.theme === 'dark';
    document.body.classList.toggle('theme-dark', isDark);
    els.iconMoon.style.display = isDark ? 'none' : 'block';
    els.iconSun.style.display = isDark ? 'block' : 'none';
  }

  /** 应用蓝图缩放 */
  function applyZoom() {
    els.blueprintStage.style.transform = `scale(${state.zoom})`;
    els.zoomPct.textContent = `${Math.round(state.zoom * 100)}%`;
  }

  /** 渲染顶部进度和下拉框同步 */
  function renderTopbar() {
    els.selHatPort.value = state.hatPort;
    els.selHubBoard.value = state.hubBoard;
    els.selHeadChain.value = state.headChain;

    const { done, total } = getGlobalProgress();
    els.globalProgressText.textContent = `${done} / ${total}`;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    els.globalProgressFill.style.width = `${pct}%`;

    // 同步聚焦/全局按钮
    els.viewModeControl.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === state.viewMode);
    });
  }

  /** 渲染左侧 8 步导航列表 */
  function renderStepList() {
    els.stepList.innerHTML = DATA.steps
      .map((step, idx) => {
        const prog = getStepProgress(step);
        const isActive = idx === state.stepIndex;
        const phaseCls =
          step.phaseType === 'power' ? 'is-power' : step.phaseType === 'finish' ? 'is-finish' : '';
        const itemCls = `step-item${isActive ? ' active' : ''}${prog.complete ? ' done' : ''}`;
        const badgeContent = prog.complete
          ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
          : step.num;
        return `
          <button type="button" class="${itemCls}" data-step-idx="${idx}">
            <span class="step-badge-num mono">${badgeContent}</span>
            <span class="step-item-body">
              <span class="step-item-top">
                <span class="step-item-phase ${phaseCls}">${step.phase}</span>
                <span class="step-item-prog mono">${prog.done}/${prog.total}</span>
              </span>
              <span class="step-item-title">${step.shortTitle}</span>
            </span>
          </button>
        `;
      })
      .join('');
  }

  /** 渲染中央交互式整机接线拓扑蓝图（SVG） */
  function renderBlueprint() {
    const step = DATA.steps[state.stepIndex];
    const isFocus = state.viewMode === 'focus';
    const hatCfg = DATA.variants.hatPort[state.hatPort];
    const hubCfg = DATA.variants.hubBoard[state.hubBoard];
    const isSplitHead = state.headChain === 'split_j14';

    const nodeActive = (id) => !isFocus || step.highlightNodes.includes(id);
    const wireActive = (id) => !isFocus || step.highlightWires.includes(id);
    const wireCls = (id) => {
      const active = wireActive(id);
      const isHighlightedNow = step.highlightWires.includes(id);
      return `bp-wire${active ? '' : ' dimmed'}${isHighlightedNow ? ' active' : ''}`;
    };
    const nodeCls = (id) =>
      `bp-node${nodeActive(id) ? '' : ' dimmed'}${state.selectedNodeId === id ? ' is-selected' : ''}`;

    /** 辅助：画一颗标准总线舵机卡片 */
    function servoCard(id, x, y, w, h, title, sub, strokeCol) {
      const isVer = Boolean(state.verifiedIds[id]);
      return `
        <g class="${nodeCls(id)}" data-node-id="${id}">
          <rect class="node-box" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"
            fill="var(--svg-node-bg)" stroke="${isVer ? 'var(--green)' : strokeCol}" stroke-width="${isVer ? '2' : '1.5'}"/>
          <rect x="${x + 6}" y="${y + 6}" width="40" height="17" rx="4"
            fill="${isVer ? 'var(--green-soft)' : 'var(--bg-chip)'}"/>
          <text x="${x + 26}" y="${y + 18}" text-anchor="middle" font-size="10.5" font-weight="700"
            class="mono" fill="${isVer ? 'var(--green)' : 'var(--text)'}">${id.replace('s', 'ID ')}</text>
          ${isVer ? `<circle cx="${x + w - 12}" cy="${y + 14}" r="4.5" fill="var(--green)"/>` : ''}
          <text x="${x + 52}" y="${y + 18.5}" font-size="11.5" font-weight="700" fill="var(--text)">${title}</text>
          <text x="${x + 8}" y="${y + 40}" font-size="10.5" fill="var(--muted)">${sub}</text>
        </g>
      `;
    }

    // 根据头颈串法决定过颈线和头部连线几何
    const hatPortShort = state.hatPort === 'official_25' ? 'J13/J14 · 2.5mm EH (1G 2V 3S)' : 'J13/J14 · 2.0mm 改装口 (须测G)';
    const neckBadgeText = state.hatPort === 'official_25' ? '1↔3 交叉 (2.0↔2.5)' : '2.0mm · 实测 Pin6→G';
    const hubTitle = state.hubBoard === 'community_kit' ? 'dxl_hub (community-kit)' : 'wire_hub_1V0A (replica)';
    const hubPwrPin = state.hubBoard === 'community_kit' ? 'J3: 1+BATT · 2GND' : 'CN1: 1V · 2GND';

    const headWiresSvg = isSplitHead
      ? `
        <!-- 过颈总线（分口模式）：dxl_hub 直穿脖子进 HAT J13（裸启阶段不依赖 ID 30） -->
        <g class="${wireCls('w_neck_bus')}">
          <path d="M 454 330 L 454 252 L 394 252 L 394 192" fill="none" stroke="var(--wire-batt)" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M 460 330 L 460 246 L 400 246 L 400 192" fill="none" stroke="var(--wire-data)" stroke-width="2" stroke-linejoin="round" class="wire-flow"/>
          <!-- 转接提示胶囊（精准置于过颈线与 ID 30 之间空隙，不遮挡导线） -->
          <rect x="468" y="240" width="150" height="22" rx="6" fill="var(--bg-panel)" stroke="var(--accent-border)" stroke-width="1.2"/>
          <text x="543" y="255" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--accent)">${neckBadgeText}</text>
        </g>

        <!-- 颈头嘴支路（分口模式）：dxl_hub → ID 30；HAT J14 → 31 → 32 → 33 → 34 -->
        <g class="${wireCls('w_head_chain')}">
          <!-- 躯干顶部连 ID 30 颈俯仰 -->
          <path d="M 556 330 L 556 308 L 692 308 L 692 276" fill="none" stroke="var(--wire-batt)" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M 562 330 L 562 314 L 698 314 L 698 276" fill="none" stroke="var(--wire-data)" stroke-width="1.8" stroke-linejoin="round" class="wire-flow"/>
          <!-- HAT J14 → 31 → 32 → 33 → 34 -->
          <path d="M 578 86 L 626 86" fill="none" stroke="var(--wire-batt)" stroke-width="2.6"/>
          <path d="M 578 91 L 626 91" fill="none" stroke="var(--wire-data)" stroke-width="1.8" class="wire-flow"/>
          <path d="M 750 80 L 774 80" fill="none" stroke="var(--wire-batt)" stroke-width="2.4"/>
          <path d="M 750 85 L 774 85" fill="none" stroke="var(--wire-data)" stroke-width="1.6" class="wire-flow"/>
          <path d="M 836 106 L 836 128" fill="none" stroke="var(--wire-batt)" stroke-width="2.4"/>
          <path d="M 841 106 L 841 128" fill="none" stroke="var(--wire-data)" stroke-width="1.6" class="wire-flow"/>
          <path d="M 774 154 L 750 154" fill="none" stroke="var(--wire-batt)" stroke-width="2.4"/>
          <path d="M 774 159 L 750 159" fill="none" stroke="var(--wire-data)" stroke-width="1.6" class="wire-flow"/>
        </g>
      `
      : `
        <!-- 过颈总线（一串到底模式）：dxl_hub → 30 → 31 → 32 → 33 → 34 → HAT J13 -->
        <g class="${wireCls('w_neck_bus')}">
          <path d="M 488 330 L 488 308 L 692 308 L 692 276" fill="none" stroke="var(--wire-batt)" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M 494 330 L 494 314 L 698 314 L 698 276" fill="none" stroke="var(--wire-data)" stroke-width="2" stroke-linejoin="round" class="wire-flow"/>
          <path d="M 626 154 L 394 154 L 394 192" fill="none" stroke="var(--wire-batt)" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M 626 160 L 400 160 L 400 192" fill="none" stroke="var(--wire-data)" stroke-width="2" stroke-linejoin="round" class="wire-flow"/>
          <rect x="468" y="240" width="150" height="22" rx="6" fill="var(--bg-panel)" stroke="var(--accent-border)" stroke-width="1.2"/>
          <text x="543" y="255" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--accent)">${neckBadgeText}</text>
        </g>

        <!-- 头部支路（一串到底）：30 → 31 → 32 → 33 → 34 -->
        <g class="${wireCls('w_head_chain')}">
          <path d="M 692 226 L 692 106" fill="none" stroke="var(--wire-batt)" stroke-width="2.6"/>
          <path d="M 697 226 L 697 106" fill="none" stroke="var(--wire-data)" stroke-width="1.8" class="wire-flow"/>
          <path d="M 750 80 L 774 80" fill="none" stroke="var(--wire-batt)" stroke-width="2.4"/>
          <path d="M 750 85 L 774 85" fill="none" stroke="var(--wire-data)" stroke-width="1.6" class="wire-flow"/>
          <path d="M 836 106 L 836 128" fill="none" stroke="var(--wire-batt)" stroke-width="2.4"/>
          <path d="M 841 106 L 841 128" fill="none" stroke="var(--wire-data)" stroke-width="1.6" class="wire-flow"/>
          <path d="M 774 154 L 750 154" fill="none" stroke="var(--wire-batt)" stroke-width="2.4"/>
          <path d="M 774 159 L 750 159" fill="none" stroke="var(--wire-data)" stroke-width="1.6" class="wire-flow"/>
        </g>
      `;

    els.wiringSvg.innerHTML = `
      <defs>
        <marker id="arrAmber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 1 2 L 8 5 L 1 8 z" fill="var(--wire-5v)"/>
        </marker>
        <marker id="arrData" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 1 2 L 8 5 L 1 8 z" fill="var(--wire-data)"/>
        </marker>
      </defs>

      <!-- ================= 四个物理区域底框 ================= -->
      <!-- 1. 头部区域 -->
      <rect x="18" y="14" width="904" height="194" rx="14" fill="var(--svg-zone-bg)" stroke="var(--svg-zone-stroke)" stroke-dasharray="5 5"/>
      <text x="34" y="34" font-size="11.5" font-weight="700" fill="var(--muted)">头部 · jaw_soft 刚体（主控 + HAT 40 针叠层 + 头部 4 颗舵机）</text>

      <!-- 2. 颈部走廊 -->
      <rect x="18" y="218" width="904" height="68" rx="12" fill="var(--svg-neck-bg)" stroke="var(--svg-neck-stroke)" stroke-dasharray="6 4"/>
      <text x="34" y="239" font-size="11.5" font-weight="700" fill="var(--accent)">颈部三自由度动态走廊</text>
      <text x="34" y="258" font-size="10.5" fill="var(--text-secondary)">唯一活动弯折区 · 手掰全向极限位确认 S 形余量</text>

      <!-- 3. 躯干区域 -->
      <rect x="18" y="296" width="904" height="174" rx="14" fill="var(--svg-zone-bg)" stroke="var(--svg-zone-stroke)" stroke-dasharray="5 5"/>
      <text x="34" y="316" font-size="11.5" font-weight="700" fill="var(--muted)">躯干 · trunk_base（NP-F550 电源主干 + 腹部集线配电板 + 躯干总线 IMU）</text>

      <!-- 4. 双腿区域（左/右，标题右对齐彻底避让左侧竖直进线） -->
      <rect x="18" y="480" width="442" height="196" rx="14" fill="var(--svg-zone-bg)" stroke="var(--svg-zone-stroke)" stroke-dasharray="5 5"/>
      <text x="446" y="500" text-anchor="end" font-size="11.5" font-weight="700" fill="var(--muted)">左腿菊花链（ID 20 → 24 · 沿左大腿外侧布线留弧度）</text>

      <rect x="480" y="480" width="442" height="196" rx="14" fill="var(--svg-zone-bg)" stroke="var(--svg-zone-stroke)" stroke-dasharray="5 5"/>
      <text x="908" y="500" text-anchor="end" font-size="11.5" font-weight="700" fill="var(--muted)">右腿菊花链（ID 10 → 14 · 沿右大腿外侧布线留弧度）</text>

      <!-- ================= 全部连线层（置于节点下方） ================= -->
      <!-- 电池 ↔ banana_pcb -->
      <g class="${wireCls('w_batt_banana')}">
        <line x1="176" y1="376" x2="206" y2="376" stroke="var(--wire-batt)" stroke-width="4" class="wire-flow"/>
        <line x1="176" y1="398" x2="206" y2="398" stroke="var(--wire-gnd)" stroke-width="4"/>
      </g>

      <!-- banana_pcb → dxl_hub（18 AWG 粗干路 + 建议物理开关） -->
      <g class="${wireCls('w_banana_hub')}">
        <line x1="312" y1="374" x2="392" y2="374" stroke="var(--wire-batt)" stroke-width="4.2" class="wire-flow"/>
        <line x1="312" y1="400" x2="392" y2="400" stroke="var(--wire-gnd)" stroke-width="4.2"/>
        <!-- 开关标记 -->
        <rect x="323" y="362" width="58" height="22" rx="5" fill="var(--bg-panel)" stroke="var(--wire-batt)" stroke-width="1.4"/>
        <text x="352" y="376.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--wire-batt)">≥6A 开关</text>
        <text x="352" y="416" text-anchor="middle" font-size="9.5" font-weight="700" class="mono" fill="var(--muted)">18 AWG 硅胶线</text>
      </g>

      <!-- HAT ↔ Radxa 40 针叠层互联 -->
      <g class="${wireCls('w_hat_radxa')}">
        <line x1="330" y1="84" x2="270" y2="84" stroke="var(--wire-5v)" stroke-width="3" marker-end="url(#arrAmber)" class="wire-flow"/>
        <text x="298" y="77" text-anchor="middle" font-size="9.5" font-weight="700" class="mono" fill="var(--wire-5v)">+5V</text>
        <line x1="266" y1="112" x2="330" y2="112" stroke="var(--wire-gnd)" stroke-width="2.4"/>
        <text x="298" y="106" text-anchor="middle" font-size="9" class="mono" fill="var(--muted)">GND/3V3</text>
        <line x1="270" y1="140" x2="324" y2="140" stroke="var(--wire-data)" stroke-width="2.4" marker-start="url(#arrData)" marker-end="url(#arrData)" class="wire-flow"/>
        <text x="298" y="155" text-anchor="middle" font-size="9" font-weight="700" class="mono" fill="var(--wire-data)">UART2</text>
      </g>

      <!-- 过颈线与头部链 -->
      ${headWiresSvg}

      <!-- dxl_hub → imu_to_dxl（叶子节点独立支路） -->
      <g class="${wireCls('w_hub_imu')}">
        <line x1="616" y1="384" x2="688" y2="384" stroke="var(--wire-batt)" stroke-width="2.8"/>
        <line x1="616" y1="391" x2="688" y2="391" stroke="var(--wire-data)" stroke-width="2" class="wire-flow"/>
        <text x="652" y="376" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--purple)">独立短线</text>
      </g>

      <!-- dxl_hub → 左腿支路 -->
      <g class="${wireCls('w_hub_lleg')}">
        <path d="M 444 450 L 444 466 L 100 466 L 100 514" fill="none" stroke="var(--wire-batt)" stroke-width="3" stroke-linejoin="round"/>
        <path d="M 450 450 L 450 472 L 106 472 L 106 514" fill="none" stroke="var(--wire-data)" stroke-width="2" stroke-linejoin="round" class="wire-flow"/>
      </g>
      <g class="${wireCls('w_lleg_chain')}">
        <!-- 20→21→22→23→24 -->
        <line x1="162" y1="538" x2="178" y2="538" stroke="var(--wire-batt)" stroke-width="2.4"/>
        <line x1="162" y1="543" x2="178" y2="543" stroke="var(--wire-data)" stroke-width="1.6" class="wire-flow"/>
        <line x1="302" y1="538" x2="318" y2="538" stroke="var(--wire-batt)" stroke-width="2.4"/>
        <line x1="302" y1="543" x2="318" y2="543" stroke="var(--wire-data)" stroke-width="1.6" class="wire-flow"/>
        <path d="M 380 568 L 380 583 L 310 583 L 310 600" fill="none" stroke="var(--wire-batt)" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M 385 568 L 385 588 L 315 588 L 315 600" fill="none" stroke="var(--wire-data)" stroke-width="1.6" stroke-linejoin="round" class="wire-flow"/>
        <line x1="248" y1="624" x2="216" y2="624" stroke="var(--wire-batt)" stroke-width="2.4"/>
        <line x1="248" y1="629" x2="216" y2="629" stroke="var(--wire-data)" stroke-width="1.6" class="wire-flow"/>
      </g>

      <!-- dxl_hub → 右腿支路 -->
      <g class="${wireCls('w_hub_rleg')}">
        <path d="M 556 450 L 556 466 L 560 466 L 560 514" fill="none" stroke="var(--wire-batt)" stroke-width="3" stroke-linejoin="round"/>
        <path d="M 562 450 L 562 472 L 566 472 L 566 514" fill="none" stroke="var(--wire-data)" stroke-width="2" stroke-linejoin="round" class="wire-flow"/>
      </g>
      <g class="${wireCls('w_rleg_chain')}">
        <!-- 10→11→12→13→14 -->
        <line x1="624" y1="538" x2="640" y2="538" stroke="var(--wire-batt)" stroke-width="2.4"/>
        <line x1="624" y1="543" x2="640" y2="543" stroke="var(--wire-data)" stroke-width="1.6" class="wire-flow"/>
        <line x1="764" y1="538" x2="780" y2="538" stroke="var(--wire-batt)" stroke-width="2.4"/>
        <line x1="764" y1="543" x2="780" y2="543" stroke="var(--wire-data)" stroke-width="1.6" class="wire-flow"/>
        <path d="M 842 568 L 842 583 L 772 583 L 772 600" fill="none" stroke="var(--wire-batt)" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M 847 568 L 847 588 L 777 588 L 777 600" fill="none" stroke="var(--wire-data)" stroke-width="1.6" stroke-linejoin="round" class="wire-flow"/>
        <line x1="710" y1="624" x2="678" y2="624" stroke="var(--wire-batt)" stroke-width="2.4"/>
        <line x1="710" y1="629" x2="678" y2="629" stroke="var(--wire-data)" stroke-width="1.6" class="wire-flow"/>
      </g>

      <!-- ================= 节点图形层 ================= -->
      <!-- 1. Radxa ZERO 3W -->
      <g class="${nodeCls('radxa')}" data-node-id="radxa">
        <rect class="node-box" x="40" y="48" width="226" height="142" rx="11" fill="var(--svg-node-bg)" stroke="var(--wire-data)" stroke-width="1.8"/>
        <rect x="52" y="59" width="44" height="19" rx="5" fill="var(--wire-data-soft)"/>
        <text x="74" y="72.5" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--wire-data)">主控</text>
        <text x="104" y="73" font-size="13.5" font-weight="700" fill="var(--text)">Radxa ZERO 3W</text>
        <text x="52" y="96" font-size="11" fill="var(--muted)">RK3566 · 40 针叠插 HAT</text>
        <text x="52" y="114" font-size="10.5" class="mono" fill="var(--text-secondary)">/dev/ttyS2 @ 1 Mbps</text>
        <text x="52" y="131" font-size="10.5" class="mono" fill="var(--muted)">Pin 8 TX · Pin 10 RX · Pin 6 GND</text>
        <!-- 防反灌警示 -->
        <rect x="52" y="146" width="202" height="32" rx="6" fill="var(--danger-bg)" stroke="var(--danger-border)"/>
        <text x="153" y="160" text-anchor="middle" font-size="10" font-weight="700" fill="var(--wire-batt)">⚠️ 5V IN / USB-C 防反灌红线</text>
        <text x="153" y="173" text-anchor="middle" font-size="9.5" fill="var(--danger-text)">HAT 接电池供电时禁插电脑 USB 线</text>
      </g>

      <!-- 2. RPI Robot HAT -->
      <g class="${nodeCls('hat')}" data-node-id="hat">
        <rect class="node-box" x="330" y="48" width="248" height="144" rx="11" fill="var(--svg-node-bg)" stroke="var(--wire-5v)" stroke-width="1.8"/>
        <rect x="342" y="59" width="52" height="19" rx="5" fill="var(--wire-5v-soft)"/>
        <text x="368" y="72.5" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--wire-5v)">扩展板</text>
        <text x="402" y="73" font-size="13.5" font-weight="700" fill="var(--text)">RPI Robot HAT</text>
        <text x="342" y="95" font-size="10.5" fill="var(--muted)">AP63205 Buck → +5V · 半双工收发</text>

        <!-- 可用 TTL 口标注 -->
        <rect x="342" y="106" width="224" height="34" rx="6" fill="var(--accent-soft)" stroke="var(--accent-border)"/>
        <text x="350" y="121" font-size="10.5" font-weight="700" class="mono" fill="var(--accent)">${hatPortShort}</text>
        <text x="350" y="134" font-size="9.5" fill="var(--text-secondary)">无独立 DC 口 · 直接从 J13 Pin 2 取 +BATT</text>

        <!-- 留空提示 -->
        <rect x="342" y="148" width="224" height="32" rx="6" fill="var(--bg-subtle)" stroke="var(--border)"/>
        <text x="350" y="162" font-size="9.5" font-weight="700" fill="var(--muted)">✕ J3/J11 (4P RS-485) 勿插</text>
        <text x="350" y="175" font-size="9.5" fill="var(--muted)">○ J5–J8 / Speak. 本次暂空</text>
      </g>

      <!-- 3. 头部 4 颗舵机 (31-34) + 颈部 ID 30 -->
      ${servoCard('s31', 626, 52, 124, 54, '头俯仰', 'head_pitch', 'var(--accent)')}
      ${servoCard('s32', 774, 52, 124, 54, '头偏航', 'head_yaw', 'var(--accent)')}
      ${servoCard('s33', 774, 128, 124, 54, '头横滚', 'head_roll', 'var(--accent)')}
      ${servoCard('s34', 626, 128, 124, 54, '嘴 · 末端', 'mouth (空口留空)', 'var(--accent)')}
      ${servoCard('s30', 626, 226, 152, 50, '颈俯仰', 'neck_pitch · 颈部根部', 'var(--accent)')}

      <!-- 4. NP-F550 电池 -->
      <g class="${nodeCls('battery')}" data-node-id="battery">
        <rect class="node-box" x="40" y="330" width="136" height="120" rx="11" fill="var(--svg-node-bg)" stroke="var(--wire-batt)" stroke-width="1.8"/>
        <rect x="52" y="341" width="44" height="18" rx="5" fill="var(--wire-batt-soft)"/>
        <text x="74" y="353.5" text-anchor="middle" font-size="10" font-weight="700" fill="var(--wire-batt)">2S 电池</text>
        <text x="52" y="376" font-size="13.5" font-weight="700" fill="var(--text)">NP-F550</text>
        <text x="52" y="395" font-size="10.5" class="mono" fill="var(--text-secondary)">6.6 – 8.2 V 带载</text>
        <text x="52" y="413" font-size="10" fill="var(--muted)">调试建议 7.2–7.8V</text>
        <text x="52" y="434" font-size="9.5" font-weight="700" fill="var(--wire-batt)">⚠️ 8.4V 满电零余量</text>
      </g>

      <!-- 5. banana_pcb -->
      <g class="${nodeCls('banana')}" data-node-id="banana">
        <rect class="node-box" x="206" y="344" width="106" height="92" rx="10" fill="var(--svg-node-bg)" stroke="var(--wire-batt)" stroke-width="1.6"/>
        <text x="259" y="366" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">banana_pcb</text>
        <text x="259" y="384" text-anchor="middle" font-size="10" fill="var(--muted)">2.5mm 香蕉针</text>
        <rect x="216" y="396" width="86" height="28" rx="5" fill="var(--danger-bg)" stroke="var(--danger-border)"/>
        <text x="259" y="414" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--wire-batt)">先测极性再焊</text>
      </g>

      <!-- 6. dxl_hub / wire_hub -->
      <g class="${nodeCls('hub')}" data-node-id="hub">
        <rect class="node-box" x="392" y="330" width="224" height="120" rx="11" fill="var(--svg-node-bg)" stroke="var(--wire-batt)" stroke-width="2"/>
        <rect x="404" y="341" width="66" height="18" rx="5" fill="var(--wire-batt-soft)"/>
        <text x="437" y="353.5" text-anchor="middle" font-size="10" font-weight="700" fill="var(--wire-batt)">腹部集线板</text>
        <text x="478" y="354" font-size="11.5" font-weight="700" fill="var(--text)">${hubTitle.split(' ')[0]}</text>
        <text x="404" y="376" font-size="10.5" class="mono" fill="var(--text-secondary)">进电：${hubPwrPin}</text>
        <text x="404" y="394" font-size="10.5" fill="var(--muted)">4 路 3P 全并联 (+BATT/GND/DATA)</text>
        <rect x="404" y="406" width="200" height="32" rx="6" fill="var(--bg-subtle)" stroke="var(--border)"/>
        <text x="504" y="420" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--text-secondary)">推荐并焊 1000–2200µF/16V 电解电容</text>
        <text x="504" y="432" text-anchor="middle" font-size="9.5" fill="var(--muted)">抗 15 舵机发力瞬态压降重启</text>
      </g>

      <!-- 7. imu_to_dxl (ID 200) -->
      <g class="${nodeCls('imu')}" data-node-id="imu">
        <rect class="node-box" x="688" y="334" width="212" height="112" rx="11" fill="var(--svg-node-bg)" stroke="${state.verifiedIds.imu ? 'var(--green)' : 'var(--purple)'}" stroke-width="1.8"/>
        <rect x="700" y="345" width="48" height="18" rx="5" fill="var(--purple-soft)"/>
        <text x="724" y="357.5" text-anchor="middle" font-size="10.5" font-weight="700" class="mono" fill="var(--purple)">ID 200</text>
        <text x="756" y="358" font-size="13" font-weight="700" fill="var(--text)">imu_to_dxl</text>
        <text x="700" y="379" font-size="10.5" fill="var(--muted)">LSM6DSV16X · 刚性固定躯干</text>
        <text x="700" y="395" font-size="10" class="mono" fill="var(--text-secondary)">自动识别 Feetech / DXL 2.0</text>
        <rect x="700" y="406" width="188" height="28" rx="6" fill="var(--danger-bg)" stroke="var(--danger-border)"/>
        <text x="794" y="424" text-anchor="middle" font-size="10" font-weight="700" fill="var(--wire-batt)">⚠️ 叶子节点 · 严禁串联下游舵机</text>
      </g>

      <!-- 8. 左腿 20-24 -->
      ${servoCard('s20', 38, 514, 124, 54, '左髋 yaw', '躯干内左侧', 'var(--wire-data)')}
      ${servoCard('s21', 178, 514, 124, 54, '左髋 roll', '髋横滚关节', 'var(--wire-data)')}
      ${servoCard('s22', 318, 514, 124, 54, '左髋 pitch', '大腿上 · 摆幅大', 'var(--wire-data)')}
      ${servoCard('s23', 248, 600, 124, 54, '左膝 knee', '大腿下 · 避金属板', 'var(--wire-data)')}
      ${servoCard('s24', 84, 600, 132, 54, '左踝 · 末端', 'left_ankle (空口)', 'var(--wire-data)')}

      <!-- 9. 右腿 10-14 -->
      ${servoCard('s10', 500, 514, 124, 54, '右髋 yaw', '躯干内右侧', 'var(--green)')}
      ${servoCard('s11', 640, 514, 124, 54, '右髋 roll', '髋横滚关节', 'var(--green)')}
      ${servoCard('s12', 780, 514, 124, 54, '右髋 pitch', '大腿上 · 摆幅大', 'var(--green)')}
      ${servoCard('s13', 710, 600, 124, 54, '右膝 knee', '大腿下 · 避金属板', 'var(--green)')}
      ${servoCard('s14', 546, 600, 132, 54, '右踝 · 末端', 'right_ankle (空口)', 'var(--green)')}
    `;

    // 底部状态条更新
    els.statusPhaseBadge.textContent = step.phase;
    els.statusPhaseBadge.className = `status-badge${step.phaseType === 'power' ? ' is-power' : step.phaseType === 'finish' ? ' is-finish' : ''}`;
    els.statusHintText.textContent = `当前聚焦 Step ${step.num}：${step.shortTitle} · ${
      hatCfg.needsCross ? 'HAT 为原版 2.5mm（须 1↔3 交叉）' : 'HAT 为 2.0mm 改装口（须蜂鸣档测 GND）'
    } · ${hubCfg.shortLabel}`;
  }

  /** 生成右侧动态微距示意图（随步骤和硬件变体实时联动） */
  function renderMacroDiagram(step) {
    const hatCfg = DATA.variants.hatPort[state.hatPort];
    const hubCfg = DATA.variants.hubBoard[state.hubBoard];

    if (step.pinoutMode === 'overview' || step.pinoutMode === 'final_16') {
      const isFinal = step.pinoutMode === 'final_16';
      els.macroCardTitle.textContent = isFinal ? '16 节点在线体检点名板（点选打勾）' : '15+1 总线节点 ID 核对表（点选核对）';
      const ids = ['s10', 's11', 's12', 's13', 's14', 's20', 's21', 's22', 's23', 's24', 's30', 's31', 's32', 's33', 's34', 'imu'];
      const verifiedCount = ids.filter((id) => state.verifiedIds[id]).length;
      els.macroCardBadge.textContent = `${verifiedCount} / 16 已核`;

      const shortNames = {
        s10: '右髋yaw', s11: '右髋roll', s12: '右髋pitch', s13: '右膝', s14: '右踝',
        s20: '左髋yaw', s21: '左髋roll', s22: '左髋pitch', s23: '左膝', s24: '左踝',
        s30: '颈俯仰', s31: '头俯仰', s32: '头偏航', s33: '头横滚', s34: '嘴', imu: '总线IMU',
      };
      els.macroSvgBox.innerHTML = `
        <div class="node-matrix">
          ${ids
            .map((id) => {
              const label = id === 'imu' ? 'ID 200' : id.replace('s', 'ID ');
              const ver = Boolean(state.verifiedIds[id]);
              return `
                <button type="button" class="matrix-cell${ver ? ' verified' : ''}" data-verify-id="${id}">
                  <span class="matrix-id mono">${ver ? '✓ ' : ''}${label}</span>
                  <span class="matrix-name">${shortNames[id]}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `;
      els.macroCaption.textContent = isFinal
        ? '全机上电后打开 Studio 总览页，扫到一颗点亮一颗；16 颗全绿且无丢包即可进入零位标定。'
        : '点击上方格子可逐颗标记你已核对完位置的关节 ID；点击左/中蓝图节点可看详细走线注意。';
      return;
    }

    if (step.pinoutMode === 'power') {
      els.macroCardTitle.textContent = '电源干路接线微距图（含开关与滤波电容）';
      els.macroCardBadge.textContent = hubCfg.shortLabel;
      const pwrPin = state.hubBoard === 'community_kit' ? 'J3.1 (+BATT)' : 'CN1.1 (V)';
      const gndPin = state.hubBoard === 'community_kit' ? 'J3.2 (GND)' : 'CN1.2 (GND)';
      els.macroSvgBox.innerHTML = `
        <svg viewBox="0 0 340 132" xmlns="http://www.w3.org/2000/svg">
          <rect x="6" y="18" width="84" height="92" rx="8" fill="var(--bg-subtle)" stroke="var(--wire-batt)" stroke-width="1.6"/>
          <text x="48" y="42" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">banana_pcb</text>
          <text x="48" y="60" text-anchor="middle" font-size="9.5" fill="var(--muted)">扣 NP-F550</text>
          <circle cx="80" cy="46" r="4.5" fill="var(--wire-batt)"/>
          <text x="71" y="49" text-anchor="end" font-size="9.5" font-weight="700" fill="var(--wire-batt)">+BATT</text>
          <circle cx="80" cy="86" r="4.5" fill="var(--wire-gnd)"/>
          <text x="71" y="89" text-anchor="end" font-size="9.5" font-weight="700" fill="var(--wire-gnd)">GND</text>

          <!-- 18AWG 红线 + 开关 -->
          <line x1="85" y1="46" x2="122" y2="46" stroke="var(--wire-batt)" stroke-width="3.6"/>
          <rect x="122" y="34" width="66" height="24" rx="5" fill="var(--danger-bg)" stroke="var(--wire-batt)" stroke-width="1.4"/>
          <text x="155" y="49.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--wire-batt)">≥6A 开关</text>
          <line x1="188" y1="46" x2="236" y2="46" stroke="var(--wire-batt)" stroke-width="3.6"/>

          <!-- 18AWG 黑线 -->
          <line x1="85" y1="86" x2="236" y2="86" stroke="var(--wire-gnd)" stroke-width="3.6"/>
          <text x="155" y="102" text-anchor="middle" font-size="9.5" class="mono" fill="var(--muted)">18 AWG 红/黑硅胶线</text>

          <!-- 可选电容 -->
          <line x1="212" y1="46" x2="212" y2="62" stroke="var(--wire-batt)" stroke-width="1.6" stroke-dasharray="3 2"/>
          <line x1="212" y1="70" x2="212" y2="86" stroke="var(--wire-gnd)" stroke-width="1.6" stroke-dasharray="3 2"/>
          <line x1="204" y1="62" x2="220" y2="62" stroke="var(--text)" stroke-width="2"/>
          <line x1="204" y1="70" x2="220" y2="70" stroke="var(--text)" stroke-width="2"/>
          <text x="212" y="25" text-anchor="middle" font-size="8.5" fill="var(--muted)">1000µF 选配</text>

          <!-- HUB 端 -->
          <rect x="236" y="18" width="98" height="92" rx="8" fill="var(--bg-subtle)" stroke="var(--border-strong)" stroke-width="1.6"/>
          <text x="285" y="36" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--text)">${hubCfg.shortLabel.split(' ')[0]}</text>
          <circle cx="246" cy="46" r="4.5" fill="var(--wire-batt)"/>
          <text x="255" y="50" font-size="9.5" font-weight="700" class="mono" fill="var(--wire-batt)">${pwrPin}</text>
          <circle cx="246" cy="86" r="4.5" fill="var(--wire-gnd)"/>
          <text x="255" y="90" font-size="9.5" font-weight="700" class="mono" fill="var(--wire-gnd)">${gndPin}</text>
          <text x="285" y="104" text-anchor="middle" font-size="9" fill="var(--muted)">电池先到躯干!</text>
        </svg>
      `;
      els.macroCaption.textContent = `${hubCfg.powerPort}。${hubCfg.capNote}`;
      return;
    }

    if (step.pinoutMode === 'hat_cross') {
      els.macroCardTitle.textContent = hatCfg.needsCross
        ? '1:1 交叉转接线对照'
        : '2.0mm 改装口蜂鸣档核对';
      els.macroCardBadge.textContent = hatCfg.needsCross ? '1↔3 交叉 · 2 直通' : '测通 Pin 6';

      if (hatCfg.needsCross) {
        els.macroSvgBox.innerHTML = `
          <svg viewBox="0 0 340 156" xmlns="http://www.w3.org/2000/svg">
            <!-- 左侧：飞特 AMP2.0 3P -->
            <text x="64" y="16" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--text)">飞特 HD-1910 端</text>
            <text x="64" y="29" text-anchor="middle" font-size="9" class="mono" fill="var(--muted)">AMP2.0 3P (▲为 Pin 1)</text>
            <rect x="14" y="36" width="100" height="106" rx="8" fill="var(--bg-subtle)" stroke="var(--border-strong)" stroke-width="1.6"/>

            <rect x="22" y="46" width="84" height="24" rx="5" fill="var(--wire-data-soft)" stroke="var(--wire-data)"/>
            <text x="64" y="61.5" text-anchor="middle" font-size="10.5" font-weight="700" class="mono" fill="var(--wire-data)">▲1 · Signal</text>

            <rect x="22" y="77" width="84" height="24" rx="5" fill="var(--wire-batt-soft)" stroke="var(--wire-batt)"/>
            <text x="64" y="92.5" text-anchor="middle" font-size="10.5" font-weight="700" class="mono" fill="var(--wire-batt)">2 · Vcc (+)</text>

            <rect x="22" y="108" width="84" height="24" rx="5" fill="var(--wire-gnd-soft)" stroke="var(--wire-gnd)"/>
            <text x="64" y="123.5" text-anchor="middle" font-size="10.5" font-weight="700" class="mono" fill="var(--wire-gnd)">3 · GND (−)</text>

            <!-- 右侧：官方 HAT J13/J14 -->
            <text x="274" y="16" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--text)">官方 HAT J13/J14</text>
            <text x="274" y="29" text-anchor="middle" font-size="9" class="mono" fill="var(--muted)">JST EH 3P (2.5mm)</text>
            <rect x="224" y="36" width="100" height="106" rx="8" fill="var(--bg-subtle)" stroke="var(--wire-5v)" stroke-width="1.6"/>

            <rect x="232" y="46" width="84" height="24" rx="5" fill="var(--wire-gnd-soft)" stroke="var(--wire-gnd)"/>
            <text x="274" y="61.5" text-anchor="middle" font-size="10.5" font-weight="700" class="mono" fill="var(--wire-gnd)">1 · GND (−)</text>

            <rect x="232" y="77" width="84" height="24" rx="5" fill="var(--wire-batt-soft)" stroke="var(--wire-batt)"/>
            <text x="274" y="92.5" text-anchor="middle" font-size="10.5" font-weight="700" class="mono" fill="var(--wire-batt)">2 · +BATT</text>

            <rect x="232" y="108" width="84" height="24" rx="5" fill="var(--wire-data-soft)" stroke="var(--wire-data)"/>
            <text x="274" y="123.5" text-anchor="middle" font-size="10.5" font-weight="700" class="mono" fill="var(--wire-data)">3 · DATA</text>

            <!-- 交叉连线 -->
            <path d="M 114 58 C 156 58, 182 120, 224 120" fill="none" stroke="var(--wire-data)" stroke-width="3" stroke-linecap="round"/>
            <path d="M 114 120 C 156 120, 182 58, 224 58" fill="none" stroke="var(--wire-gnd)" stroke-width="3" stroke-linecap="round"/>
            <line x1="114" y1="89" x2="224" y2="89" stroke="var(--wire-batt)" stroke-width="3.4"/>
            <rect x="145" y="79" width="48" height="19" rx="4" fill="var(--bg-panel)" stroke="var(--wire-batt)"/>
            <text x="169" y="92" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--wire-batt)">2 直通</text>
          </svg>
        `;
      } else {
        els.macroSvgBox.innerHTML = `
          <svg viewBox="0 0 340 148" xmlns="http://www.w3.org/2000/svg">
            <rect x="12" y="18" width="110" height="110" rx="8" fill="var(--bg-subtle)" stroke="var(--border-strong)" stroke-width="1.5"/>
            <text x="67" y="38" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">HAT 40 针排母</text>
            <rect x="24" y="48" width="86" height="26" rx="5" fill="var(--wire-gnd-soft)" stroke="var(--wire-gnd)"/>
            <text x="67" y="65" text-anchor="middle" font-size="10.5" font-weight="700" class="mono" fill="var(--wire-gnd)">Pin 6 · GND</text>
            <text x="67" y="94" text-anchor="middle" font-size="9.5" fill="var(--muted)">万用表打到蜂鸣档</text>
            <text x="67" y="110" text-anchor="middle" font-size="9.5" fill="var(--muted)">黑表笔顶住 Pin 6</text>

            <path d="M 110 61 C 152 61, 166 105, 214 105" fill="none" stroke="var(--wire-gnd)" stroke-width="2.5" stroke-dasharray="5 3"/>
            <rect x="130" y="66" width="70" height="20" rx="5" fill="var(--bg-panel)" stroke="var(--accent)"/>
            <text x="165" y="79.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--accent)">蜂鸣必响!</text>

            <rect x="214" y="18" width="114" height="110" rx="8" fill="var(--bg-subtle)" stroke="var(--wire-5v)" stroke-width="1.6"/>
            <text x="271" y="36" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--text)">HAT 改装 2.0 座</text>
            <rect x="224" y="44" width="94" height="21" rx="4" fill="var(--wire-data-soft)"/>
            <text x="271" y="58" text-anchor="middle" font-size="9.5" font-weight="700" class="mono" fill="var(--wire-data)">另一边 → 飞特 Pin 1</text>
            <rect x="224" y="70" width="94" height="21" rx="4" fill="var(--wire-batt-soft)"/>
            <text x="271" y="84" text-anchor="middle" font-size="9.5" font-weight="700" class="mono" fill="var(--wire-batt)">中间 → 飞特 Pin 2</text>
            <rect x="224" y="96" width="94" height="21" rx="4" fill="var(--wire-gnd-soft)" stroke="var(--wire-gnd)"/>
            <text x="271" y="110" text-anchor="middle" font-size="9.5" font-weight="700" class="mono" fill="var(--wire-gnd)">响脚 → 飞特 Pin 3</text>
          </svg>
        `;
      }
      els.macroCaption.textContent = `${hatCfg.summary} ${hubCfg.caution}`;
      return;
    }

    if (step.pinoutMode === 'gpio40') {
      els.macroCardTitle.textContent = '40 针叠层对齐与 USB-C 防反灌';
      els.macroCardBadge.textContent = 'Pin 1 对齐';
      els.macroSvgBox.innerHTML = `
        <svg viewBox="0 0 340 132" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="14" width="320" height="104" rx="10" fill="var(--bg-subtle)" stroke="var(--border-strong)" stroke-width="1.5"/>
          <text x="24" y="34" font-size="11" font-weight="700" fill="var(--text)">Radxa ZERO 3W（40 针顶视图 · 关键引脚）</text>
          <!-- 模拟排针前 10 脚 -->
          <rect x="24" y="44" width="292" height="36" rx="6" fill="var(--bg-panel)" stroke="var(--border)"/>
          <circle cx="44" cy="54" r="5" fill="var(--wire-5v)"/><text x="54" y="57.5" font-size="9" class="mono" fill="var(--text)">2/4:+5V</text>
          <circle cx="114" cy="54" r="5" fill="var(--wire-gnd)"/><text x="124" y="57.5" font-size="9" class="mono" fill="var(--text)">6:GND</text>
          <circle cx="176" cy="54" r="5" fill="var(--wire-data)"/><text x="186" y="57.5" font-size="9" class="mono" fill="var(--text)">8:TX · 10:RX (UART2)</text>

          <rect x="39" y="65" width="10" height="10" rx="2" fill="var(--accent)"/><text x="54" y="73.5" font-size="9" font-weight="700" class="mono" fill="var(--accent)">1:Pin1 方焊盘 (+3.3V)</text>
          <text x="186" y="73.5" font-size="9" class="mono" fill="var(--muted)">3/5:I2C3 (本次暂空)</text>

          <rect x="24" y="88" width="292" height="22" rx="5" fill="var(--danger-bg)" stroke="var(--danger-border)"/>
          <text x="170" y="102.5" text-anchor="middle" font-size="10" font-weight="700" fill="var(--wire-batt)">✕ 通电池后，5V IN / USB_OTG 口严禁再插电脑 USB 线</text>
        </svg>
      `;
      els.macroCaption.textContent = '对准 Pin 1 方焊盘和 4 个定位孔压紧；插好 SD 卡后，经颈部预留槽把过颈总线接到 HAT J13。';
      return;
    }

    if (step.pinoutMode === 'power_check') {
      els.macroCardTitle.textContent = '首次裸启正常指标参考（不含舵机/IMU）';
      els.macroCardBadge.textContent = '7.4V · ≤0.5A';
      els.macroSvgBox.innerHTML = `
        <svg viewBox="0 0 340 124" xmlns="http://www.w3.org/2000/svg">
          <rect x="8" y="10" width="102" height="48" rx="8" fill="var(--bg-subtle)" stroke="var(--border)"/>
          <text x="59" y="27" text-anchor="middle" font-size="9.5" fill="var(--muted)">推荐供电电压</text>
          <text x="59" y="48" text-anchor="middle" font-size="15" font-weight="700" class="mono" fill="var(--wire-batt)">7.2–7.8V</text>

          <rect x="119" y="10" width="102" height="48" rx="8" fill="var(--bg-subtle)" stroke="var(--border)"/>
          <text x="170" y="27" text-anchor="middle" font-size="9.5" fill="var(--muted)">裸启正常电流</text>
          <text x="170" y="48" text-anchor="middle" font-size="15" font-weight="700" class="mono" fill="var(--green)">0.25–0.5A</text>

          <rect x="230" y="10" width="102" height="48" rx="8" fill="var(--bg-subtle)" stroke="var(--border)"/>
          <text x="281" y="27" text-anchor="middle" font-size="9.5" fill="var(--muted)">首次开机等待</text>
          <text x="281" y="48" text-anchor="middle" font-size="15" font-weight="700" class="mono" fill="var(--wire-data)">~2–3 min</text>

          <rect x="8" y="68" width="324" height="46" rx="8" fill="var(--wire-data-soft)" stroke="var(--wire-data)"/>
          <text x="20" y="86" font-size="10.5" font-weight="700" fill="var(--text)">热点：Microduck-xxxx　密码：microduck</text>
          <text x="20" y="104" font-size="10.5" class="mono" fill="var(--wire-data)">浏览器打开 → http://10.42.0.1:8000/</text>
        </svg>
      `;
      els.macroCaption.textContent = '绿灯心跳双闪属正常；只有连上 Studio 页面才代表供电、降压、40 针和镜像全部过关。';
      return;
    }

    if (step.pinoutMode === 'imu_leaf') {
      els.macroCardTitle.textContent = '总线 IMU 正确 vs 错误接法对比';
      els.macroCardBadge.textContent = '防烧小板';
      els.macroSvgBox.innerHTML = `
        <svg viewBox="0 0 340 124" xmlns="http://www.w3.org/2000/svg">
          <!-- 正确 -->
          <rect x="8" y="10" width="156" height="104" rx="8" fill="var(--green-soft)" stroke="var(--green)"/>
          <text x="86" y="29" text-anchor="middle" font-size="11" font-weight="700" fill="var(--green)">✓ 正确：独立叶子节点</text>
          <rect x="20" y="44" width="46" height="28" rx="5" fill="var(--bg-panel)" stroke="var(--border-strong)"/>
          <text x="43" y="62" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text)">HUB</text>
          <line x1="66" y1="58" x2="96" y2="58" stroke="var(--green)" stroke-width="2.6"/>
          <rect x="96" y="44" width="56" height="28" rx="5" fill="var(--bg-panel)" stroke="var(--green)"/>
          <text x="124" y="62" text-anchor="middle" font-size="10" font-weight="700" fill="var(--green)">IMU 200</text>
          <text x="86" y="96" text-anchor="middle" font-size="9.5" fill="var(--text-secondary)">仅流过 ~12mA · 另一口留空</text>

          <!-- 错误 -->
          <rect x="176" y="10" width="156" height="104" rx="8" fill="var(--danger-bg)" stroke="var(--danger-border)"/>
          <text x="254" y="29" text-anchor="middle" font-size="11" font-weight="700" fill="var(--wire-batt)">✕ 禁止：串联拖腿舵机</text>
          <rect x="184" y="44" width="36" height="28" rx="5" fill="var(--bg-panel)" stroke="var(--border)"/>
          <text x="202" y="62" text-anchor="middle" font-size="9.5" fill="var(--text)">HUB</text>
          <line x1="220" y1="58" x2="234" y2="58" stroke="var(--wire-batt)" stroke-width="2.4"/>
          <rect x="234" y="44" width="40" height="28" rx="5" fill="var(--bg-panel)" stroke="var(--wire-batt)"/>
          <text x="254" y="62" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--wire-batt)">IMU</text>
          <line x1="274" y1="58" x2="288" y2="58" stroke="var(--wire-batt)" stroke-width="2.4"/>
          <rect x="288" y="44" width="36" height="28" rx="5" fill="var(--bg-panel)" stroke="var(--wire-batt)"/>
          <text x="306" y="62" text-anchor="middle" font-size="9.5" fill="var(--wire-batt)">双腿</text>
          <text x="254" y="96" text-anchor="middle" font-size="9.5" fill="var(--danger-text)">数安培大电流会烧毁小板铜皮!</text>
        </svg>
      `;
      els.macroCaption.textContent = '先断电插上 IMU，再上电在 Studio 里验证 ID 200 读数随机身倾斜变化正常。';
      return;
    }

    // Step 7: leg_chain
    els.macroCardTitle.textContent = '分段接入节奏（断电 → 插一条腿 → 验收）';
    els.macroCardBadge.textContent = '二分排错';
    els.macroSvgBox.innerHTML = `
      <svg viewBox="0 0 340 124" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="12" width="324" height="44" rx="8" fill="var(--green-soft)" stroke="var(--green)"/>
        <text x="20" y="31" font-size="11" font-weight="700" fill="var(--green)">第 1 轮 · 先接右腿（断电插 → 上电验收）</text>
        <text x="20" y="47" font-size="10.5" class="mono" fill="var(--text)">HUB → 10(髋yaw) → 11(roll) → 12(pitch) → 13(膝) → 14(踝)</text>

        <rect x="8" y="66" width="324" height="44" rx="8" fill="var(--wire-data-soft)" stroke="var(--wire-data)"/>
        <text x="20" y="85" font-size="11" font-weight="700" fill="var(--wire-data)">第 2 轮 · 再接左腿（断电插 → 上电验收）</text>
        <text x="20" y="101" font-size="10.5" class="mono" fill="var(--text)">HUB → 20(髋yaw) → 21(roll) → 22(pitch) → 23(膝) → 24(踝)</text>
      </svg>
    `;
    els.macroCaption.textContent = '每条腿插好后先手动掰到“完全伸直”与“极限蹲缩”检查线束不被金属板夹伤，再上电核对 5 颗 ID 在线。';
  }

  /** 渲染右侧步骤工单 */
  function renderInspectorStep() {
    const step = DATA.steps[state.stepIndex];
    const prog = getStepProgress(step);

    els.inspStepNum.textContent = `STEP ${step.num}`;
    els.inspPhaseTag.textContent = step.phase;
    els.inspPhaseTag.className = `phase-tag${step.phaseType === 'power' ? ' is-power' : step.phaseType === 'finish' ? ' is-finish' : ''}`;
    els.inspCheckCount.textContent = `${prog.done} / ${prog.total}`;
    els.inspStepTitle.textContent = step.title;
    els.inspStepSummary.textContent = step.summary;

    renderMacroDiagram(step);

    els.inspDangerTitle.textContent = step.danger.title;
    els.inspDangerText.textContent = step.danger.text;

    els.btnCheckAllStep.textContent = prog.complete ? '取消本步勾选' : '本步全选';

    els.inspChecklist.innerHTML = step.checks
      .map((item) => {
        const isChecked = Boolean(state.checked[item.id]);
        return `
          <li>
            <div class="check-row${isChecked ? ' checked' : ''}" role="checkbox" aria-checked="${isChecked}" tabindex="0" data-check-id="${item.id}">
              <span class="check-box" aria-hidden="true">
                ${
                  isChecked
                    ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
                    : ''
                }
              </span>
              <span class="check-label">${item.text}</span>
            </div>
          </li>
        `;
      })
      .join('');

    els.inspNotesList.innerHTML = step.notes.map((n) => `<li>${n}</li>`).join('');

    // 更新底部按钮
    els.btnPrevStep.disabled = state.stepIndex === 0;
    const isLast = state.stepIndex === DATA.steps.length - 1;
    els.btnNextStep.classList.toggle('is-ready', prog.complete);
    if (isLast) {
      els.btnNextStep.textContent = prog.complete ? '✓ 全部接线与验收已完成' : '检查全部 16 节点并收尾';
    } else {
      els.btnNextStep.textContent = prog.complete
        ? `✓ 本步已核对，进入 Step ${DATA.steps[state.stepIndex + 1].num} →`
        : `下一步：Step ${DATA.steps[state.stepIndex + 1].num} →`;
    }
  }

  /** 渲染右侧「部件详情」Tab */
  function renderInspectorNode() {
    const id = state.selectedNodeId;
    if (!id || !DATA.nodes[id]) {
      els.selectedNodePill.textContent = '未选中';
      els.selectedNodePill.classList.remove('has-node');
      els.nodeDetailContent.innerHTML = `
        <div class="empty-node-state">
          点击中间接线蓝图上的任意一块电路板（如 <b>RPI Robot HAT</b>、<b>dxl_hub</b>、<b>imu_to_dxl</b>）或任意一颗舵机（如 <b>ID 22 左髋</b>），即可在此查看其引脚、前后级连线与避坑细节。
        </div>
      `;
      return;
    }

    const node = DATA.nodes[id];
    els.selectedNodePill.textContent = node.badge;
    els.selectedNodePill.classList.add('has-node');

    // 区分硬件板卡与舵机两种详情格式
    if (node.specs) {
      els.nodeDetailContent.innerHTML = `
        <div class="node-detail-card">
          <div class="node-detail-header">
            <span class="node-detail-badge mono">${node.badge}</span>
            <h3 class="node-detail-name">${node.name}</h3>
            <span class="node-detail-zone">${node.zone}</span>
          </div>
          <div class="spec-kv-list">
            ${node.specs
              .map(
                ([k, v]) => `
              <div class="spec-kv">
                <div class="spec-k">${k}</div>
                <div class="spec-v">${v}</div>
              </div>
            `
              )
              .join('')}
          </div>
          <div class="danger-card">
            <div class="danger-head">避坑要点</div>
            <ul class="notes-list" style="margin-top:2px;">
              ${node.tips.map((t) => `<li style="color:var(--danger-text);">${t}</li>`).join('')}
            </ul>
          </div>
          <button type="button" class="btn-secondary" id="btnBackToStepTab" style="width:100%;">← 返回当前步骤工单</button>
        </div>
      `;
    } else {
      const isVer = Boolean(state.verifiedIds[id]);
      els.nodeDetailContent.innerHTML = `
        <div class="node-detail-card">
          <div class="node-detail-header">
            <span class="node-detail-badge mono">${node.badge}</span>
            <h3 class="node-detail-name">${node.name}</h3>
            <span class="node-detail-zone">${node.zone}</span>
          </div>
          <div class="spec-kv-list">
            <div class="spec-kv">
              <div class="spec-k">上游来线（进线）</div>
              <div class="spec-v">${node.prev}</div>
            </div>
            <div class="spec-kv">
              <div class="spec-k">下游去线（出线）</div>
              <div class="spec-v">${node.next}</div>
            </div>
            <div class="spec-kv">
              <div class="spec-k">飞特 HD-1910 3P 接口定义</div>
              <div class="spec-v mono">1 = Signal (DATA) · 2 = Vcc (+BATT) · 3 = GND</div>
            </div>
            <div class="spec-kv">
              <div class="spec-k">走线与装机注意</div>
              <div class="spec-v">${node.note}</div>
            </div>
          </div>
          <button type="button" class="btn-primary${isVer ? ' is-ready' : ''}" id="btnToggleNodeVerify" data-id="${id}" style="width:100%;">
            ${isVer ? '✓ 已标记为核对通过（点击取消）' : '标记此舵机已核对在线'}
          </button>
          <button type="button" class="btn-secondary" id="btnBackToStepTab" style="width:100%;">← 返回当前步骤工单</button>
        </div>
      `;
    }

    const backBtn = document.getElementById('btnBackToStepTab');
    if (backBtn) {
      backBtn.addEventListener('click', () => switchInspectorTab('step'));
    }
    const verBtn = document.getElementById('btnToggleNodeVerify');
    if (verBtn) {
      verBtn.addEventListener('click', () => {
        toggleVerifiedNode(verBtn.dataset.id);
      });
    }
  }

  /** 切换右栏 Tab */
  function switchInspectorTab(tab) {
    state.activeTab = tab;
    const isStep = tab === 'step';
    els.tabStepBtn.classList.toggle('active', isStep);
    els.tabNodeBtn.classList.toggle('active', !isStep);
    els.tabStepBtn.setAttribute('aria-selected', String(isStep));
    els.tabNodeBtn.setAttribute('aria-selected', String(!isStep));
    els.paneStep.style.display = isStep ? 'flex' : 'none';
    els.paneNode.style.display = isStep ? 'none' : 'flex';
  }

  /** 切换 16 节点点名核对状态 */
  function toggleVerifiedNode(nodeId) {
    state.verifiedIds[nodeId] = !state.verifiedIds[nodeId];
    saveState();
    renderAll();
  }

  /** 跳转到指定步骤 */
  function goToStep(idx) {
    if (idx < 0 || idx >= DATA.steps.length) return;
    state.stepIndex = idx;
    switchInspectorTab('step');
    saveState();
    renderAll();
    // 滚动右栏回顶部
    els.paneStep.scrollTop = 0;
  }

  /** 渲染 40 针速查弹窗静态内容 */
  function renderPinoutModalData() {
    els.gpio40TableBody.innerHTML = DATA.gpio40Used
      .map(
        (row) => `
      <tr>
        <td class="mono"><b>${row.pin}</b></td>
        <td class="mono">${row.name}</td>
        <td>${row.dir}</td>
        <td>${row.note}</td>
      </tr>
    `
      )
      .join('');
  }

  /** 全量重绘 */
  function renderAll() {
    applyTheme();
    applyZoom();
    renderTopbar();
    renderStepList();
    renderBlueprint();
    renderInspectorStep();
    renderInspectorNode();
  }

  /** 绑定全部交互事件 */
  function bindEvents() {
    // 顶栏三个硬件变体选择
    els.selHatPort.addEventListener('change', (e) => {
      state.hatPort = e.target.value;
      saveState();
      renderAll();
      showToast(`已切换：${DATA.variants.hatPort[state.hatPort].shortLabel}`);
    });
    els.selHubBoard.addEventListener('change', (e) => {
      state.hubBoard = e.target.value;
      saveState();
      renderAll();
      showToast(`已切换：${DATA.variants.hubBoard[state.hubBoard].shortLabel}`);
    });
    els.selHeadChain.addEventListener('change', (e) => {
      state.headChain = e.target.value;
      saveState();
      renderAll();
      showToast(`已切换：${DATA.variants.headChain[state.headChain].shortLabel}`);
    });

    // 左侧步骤点击
    els.stepList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-step-idx]');
      if (!btn) return;
      goToStep(Number(btn.dataset.stepIdx));
    });

    // 蓝图聚焦/全局切换
    els.viewModeControl.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.viewMode = btn.dataset.mode;
      saveState();
      renderTopbar();
      renderBlueprint();
    });

    // 蓝图缩放
    els.btnZoomIn.addEventListener('click', () => {
      state.zoom = Math.min(1.5, Number((state.zoom + 0.1).toFixed(2)));
      applyZoom();
    });
    els.btnZoomOut.addEventListener('click', () => {
      state.zoom = Math.max(0.7, Number((state.zoom - 0.1).toFixed(2)));
      applyZoom();
    });
    els.btnZoomReset.addEventListener('click', () => {
      state.zoom = 1;
      applyZoom();
    });

    // 点击蓝图上的板卡或舵机节点
    els.wiringSvg.addEventListener('click', (e) => {
      const nodeEl = e.target.closest('[data-node-id]');
      if (!nodeEl) {
        if (state.selectedNodeId) {
          state.selectedNodeId = null;
          renderBlueprint();
          renderInspectorNode();
          switchInspectorTab('step');
        }
        return;
      }
      state.selectedNodeId = nodeEl.dataset.nodeId;
      renderBlueprint();
      renderInspectorNode();
      switchInspectorTab('node');
    });

    // 右栏 Tab 切换
    els.tabStepBtn.addEventListener('click', () => switchInspectorTab('step'));
    els.tabNodeBtn.addEventListener('click', () => switchInspectorTab('node'));

    // 右栏勾选清单（点击 + 键盘空格/回车）
    function handleCheckToggle(row) {
      const id = row.dataset.checkId;
      state.checked[id] = !state.checked[id];
      saveState();
      renderTopbar();
      renderStepList();
      renderInspectorStep();
      const step = DATA.steps[state.stepIndex];
      if (getStepProgress(step).complete) {
        showToast(`Step ${step.num} 全部检查项已完成`);
      }
    }

    els.inspChecklist.addEventListener('click', (e) => {
      const row = e.target.closest('[data-check-id]');
      if (!row) return;
      handleCheckToggle(row);
    });
    els.inspChecklist.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const row = e.target.closest('[data-check-id]');
      if (!row) return;
      e.preventDefault();
      handleCheckToggle(row);
    });

    // 本步全选/取消
    els.btnCheckAllStep.addEventListener('click', () => {
      const step = DATA.steps[state.stepIndex];
      const allDone = getStepProgress(step).complete;
      step.checks.forEach((c) => {
        state.checked[c.id] = !allDone;
      });
      saveState();
      renderAll();
    });

    // 16 节点点名板点击
    els.macroSvgBox.addEventListener('click', (e) => {
      const cell = e.target.closest('[data-verify-id]');
      if (!cell) return;
      toggleVerifiedNode(cell.dataset.verifyId);
    });

    // 上一步 / 下一步
    els.btnPrevStep.addEventListener('click', () => goToStep(state.stepIndex - 1));
    els.btnNextStep.addEventListener('click', () => {
      if (state.stepIndex < DATA.steps.length - 1) {
        goToStep(state.stepIndex + 1);
      } else {
        const g = getGlobalProgress();
        if (g.done === g.total) {
          showToast('全部 8 步接线验收已完成，可以进入 Studio 做零位标定！');
        } else {
          showToast(`还有 ${g.total - g.done} 项检查未勾选，请核对后收尾`);
        }
      }
    });

    // 主题切换
    els.btnThemeToggle.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      saveState();
      applyTheme();
      showToast(state.theme === 'dark' ? '已切换至暗夜蓝图主题' : '已切换至浅色工位主题');
    });

    // 重置全部进度（防误触二次确认）
    els.btnResetProgress.addEventListener('click', () => {
      if (!window.confirm('确认清空全部 8 步的勾选记录和 16 节点点名状态，重新从 Step 01 开始吗？')) {
        return;
      }
      state.checked = {};
      state.verifiedIds = {};
      state.stepIndex = 0;
      state.selectedNodeId = null;
      saveState();
      switchInspectorTab('step');
      renderAll();
      showToast('已重置全部接线进度');
    });

    // 引脚速查弹窗
    function openModal() {
      els.pinoutModal.classList.add('open');
      els.pinoutModal.setAttribute('aria-hidden', 'false');
    }
    function closeModal() {
      els.pinoutModal.classList.remove('open');
      els.pinoutModal.setAttribute('aria-hidden', 'true');
    }
    els.btnPinoutModal.addEventListener('click', openModal);
    els.btnCloseModal.addEventListener('click', closeModal);
    els.pinoutModal.addEventListener('click', (e) => {
      if (e.target === els.pinoutModal) closeModal();
    });

    // 全局键盘快捷键
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && els.pinoutModal.classList.contains('open')) {
        closeModal();
        return;
      }
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        if (state.stepIndex < DATA.steps.length - 1) goToStep(state.stepIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        if (state.stepIndex > 0) goToStep(state.stepIndex - 1);
      } else if (e.key === 'o' || e.key === 'O') {
        state.viewMode = state.viewMode === 'focus' ? 'all' : 'focus';
        saveState();
        renderTopbar();
        renderBlueprint();
        showToast(state.viewMode === 'focus' ? '蓝图：聚焦当前步骤' : '蓝图：显示全局连线');
      }
    });
  }

  // 初始化入口
  loadState();
  renderPinoutModalData();
  bindEvents();
  renderAll();
})();
