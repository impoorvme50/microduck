# `duck-4981`（HD1910）通用全向 + 直行防跑偏训练与 PK 验收记录

- **日期**：2026-12-21
- **目标机台**：`duck-4981`（飞特 HD-1910M，实测总重 `807.1 g`，来源：`src/mjlab_microduck/robot/hd1910/duck-profile-4981.json`）
- **开发分支**：`repos/microduck-replica` → `feat/hd1910-straight-duck4981`
- **部署合同**：61 维观测 → 14 维动作（内嵌观测归一化），`action_scale = 1.0`，`kp = 5 / kd = 0`，`nominal_v = 7.4V`，50 Hz

---

## 一、实机分体称重 vs 官方仿真基线

| 部位 | 原版仿真模型 (XL330) | `duck-4981` 实测 | 差异 |
|---|---:|---:|---|
| **躯干 (`trunk_g`)** | `199.2 g` | **`331.7 g`** | `+132.5 g (+66.5%)` |
| **头部 (`head_g`)** | `279.9 g` | **`224.0 g`** | `-55.9 g (-20.0%)` |
| **左腿 (`leg_left_g`)** | `129.0 g` | **`127.3 g`** | `-1.7 g` |
| **右腿 (`leg_right_g`)** | `129.1 g` | **`124.1 g`** | `-5.0 g`（左腿比右腿重 `3.2 g`） |
| **整机总重** | `737.24 g` | **`807.1 g`** | `+69.9 g (+9.5%)` |

---

## 二、核心算法与训练配方（两阶段，共 5000 轮）

1. **三项直行增强（保留全向与 61→14 合同不变）**：
   - 开启 61 维左右镜像对称损失（`SYMMETRY_CFG`: `use_mirror_loss=True, mirror_loss_coeff=0.5`）；
   - 命令采样器新增互斥 **25% 纯直行采样桶**（`vy=0, wz=0`，80% 前进 `[0.10, 0.40]` / 20% 后退 `[-0.40, -0.10]`，且不稀释站立课程）；
   - 新增直行条件精细奖励：`straight_yaw_fine`（`std=0.15 rad/s`, 权重 `+1.0`）+ `straight_lat_vel_l2`（权重 `-0.5`, 上限 `1.0`）。
2. **Stage 1（0 → 3000 轮，基座训练）**：
   - 任务：`Mjlab-VelocityStraight-Flat-MicroDuck-HD1910`（4096 环境 × 3000 轮，RTX 40 系 24GB，~61k steps/s）
3. **Stage 2（3000 → 5000 轮，`duck-4981` 真实配重 + 宽健壮性热启动微调）**：
   - 任务：`Mjlab-VelocityStraight-Flat-MicroDuck-HD1910-Duck4981`（从 Stage 1 `model_3000.pt` 热启动跑 2000 轮）
   - 注入 `duck-profile-4981.json` 实测分体质量与转动惯量；
   - 拓宽域随机化：躯干/头部/左右大腿独立 `±10%` 质量惯量扰动、`encoder_bias = ±1.15°`、地面摩擦 `0.55–1.35`，并直接锁定满难度平滑与站立课程防止微调退化。

---

## 三、本机产出文件与 SHA-256

存放目录：`runs/duck4981_straight/`（已被根 `.gitignore` 忽略，本地持久保存）

| 文件 | 大小 | SHA-256 |
|---|---:|---|
| `duck4981_straight_5000.onnx` | 775 KB | `525954db712eefe3a717ce932aea1e1046eff7ba471120ac3fa95eb880d25ea3` |
| `model_4999.pt` | 4.6 MB | `c489850efcd6a5292af3bd6d9c1a361a188c2e3d163a5b94ec8cc9ff56a2b649` |

---

## 四、统一物理仿真三方 PK 验收成绩单（`duck-4981` 807.1g + HD1910 BAM M6）

评测脚本：`repos/microduck-replica/software/training/scripts/eval_duck4981_straight.py`（8 并行环境标准测 + 12 并行环境 OOD 魔改压测）

| 测试工况 | **今日新模型 (`duck4981_5000`)** | 社区 5000 轮 (`walk_obs_5k`) | 社区 823g 11000 轮 (`walk_823g_11k`) |
|---|---|---|---|
| **快步直行 `+0.30 m/s` (10s)** | **前进 `2.22m` · 横偏 `13.4cm` · 偏 `4.0°`** | 2.18m · 18.0cm · 7.0° | 2.05m · 41.0cm · 21.2° |
| **慢步直行 `+0.20 m/s` (10s)** | **前进 `1.53m` · 横偏 `24.5cm` · 偏 `15.3°`** | 1.38m · 33.9cm · 16.7° | 1.26m · 20.2cm · 17.2° |
| **纯后退直行 `-0.20 m/s` (10s)** | **后退 `1.62m` · 横偏 `12.1cm` · 偏 `7.1°`** | 1.14m · 92.3cm · 76.5° | 1.72m · 31.6cm · 28.6° |
| **原地转 `±0.50 rad/s` (6s)** | **左 `+0.285` / 右 `-0.383`（差 `0.098`）** | 左 `+0.001` / 右 `-0.621`（差 `0.620`） | 左 `+0.382` / 右 `-0.541`（差 `0.159`） |
| **OOD 魔改压测** *(~870g增重+摩擦0.50+偏重心+歪零位+猛推)* | **存活 `100%` · 前进 `1.46m`** | 存活 100% · 前进 1.18m | 存活 100% · 前进 1.32m |

---

## 五、常用复现与试驾命令

```zsh
# 1. 本机 3D 交互试驾（方向键控制）
cd ~/microduck/repos/microduck-replica/software/training
~/microduck/local-training/.venv/bin/mjpython scripts/infer_policy.py \
  --walking ~/microduck/runs/duck4981_straight/duck4981_straight_5000.onnx \
  --new-cmd-obs --lin-vel-x 0.30

# 2. 重跑三方物理 PK 评测
export MPLCONFIGDIR=/tmp/mpl CUDA_VISIBLE_DEVICES='' MUJOCO_GL=disable OMP_NUM_THREADS=4
~/microduck/local-training/.venv/bin/python \
  ~/microduck/repos/microduck-replica/software/training/scripts/eval_duck4981_straight.py \
  --num-envs 8 \
  --models \
    "duck4981_5000=~/microduck/runs/duck4981_straight/duck4981_straight_5000.onnx" \
    "walk_obs_5k=~/microduck/repos/microduck_rl_hd1910_custom/models/walk_observer_hd1910_5000/policy.onnx" \
    "walk_823g_11k=~/microduck/repos/microduck_rl_hd1910_custom/models/walk_observer_hd1910_823g_ft11000/policy.onnx"
```
