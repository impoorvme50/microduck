# Microduck 工作区工程与交接指南

本工作区（`/Users/johnliu/microduck`）是 **Pollen Robotics Microduck** 复刻项目的综合本地工程区，聚合了：
1. 选型调研与复刻验收文档（`docs/`）
2. 自建离线交互工具（`duck-exploded/`、`duck-wiring/`、`servo-anatomy/`、`xiaoxiaobai-assembly/`、`knowledge-tree/`）
3. Apple Silicon Mac 本地 CPU 强化学习训练环境（`local-training/`）
4. 15 个上游官方与社区独立仓库（`repos/`）

---

## 一、目录地图

| 目录 | 定位 | 维护方式 |
|---|---|---|
| `README.md` | 总资料库导航 | 根仓维护 |
| `docs/` | 官方博文存档、平替方案对比、实施与验收清单 | 根仓维护 |
| `diagrams/` | 架构图与飞书预览导出 | 根仓维护 |
| `duck-exploded/` | 3D 鸭子爆炸图交互页（端口 `8808`） | 双击 `打开鸭子爆炸图.command` |
| `duck-wiring/` | 接线台交互页（端口 `8818`） | 双击 `打开接线台.command` |
| `servo-anatomy/` | 舵机解剖台交互页（端口 `8799`） | 双击 `打开舵机解剖台.command` |
| `xiaoxiaobai-assembly/` | 小小白组装教程页（端口 `8828`） | 双击 `打开小小白组装教程.command` |
| `knowledge-tree/` | 12 个月学习知识树与飞书画板生成器（自有 `.git`，已被根 `.gitignore` 忽略） | 数据唯一入口为 `data.json`，通过 `node board.gen.cjs` 同步产物，目录内独立 Git 维护 |
| `local-training/` | Mac 本地 `mjlab` + `MuJoCo` + `RSL-RL` CPU 训练环境 | 使用独立 `.venv`（Python 3.12），双击 `运行本地训练.command` 试跑 |
| `repos/` | 15 个独立上游/社区 Git 仓库（已被根 `.gitignore` 忽略） | 各自独立 Git 管理，其中主开发仓为 `repos/microduck-replica` |
| `runs/`、`worktrees/` | 运行产物与临时工作树目录（已被 `.gitignore` 忽略） | 临时目录 |

---

## 二、已验证的本机工具链与常用命令

### 1. 工具链位置
- Python 3.12（训练与测试）：`/opt/homebrew/bin/python3.12` / `local-training/.venv/bin/python`（`Python 3.12.14`、`mujoco 3.10.0`、`torch 2.9.1`、`mjlab 1.3.0`）
- 包管理：`uv`（`/opt/homebrew/bin/uv`）
- Node.js：`v26.8.2`（`/opt/homebrew/bin/node`）
- Rust：`cargo 1.95.0`（`~/.cargo/bin/cargo`，用于 `repos/microduck` 机载运行时）

### 2. 知识树校验与生成
```zsh
node knowledge-tree/board.gen.cjs --verify
# 修改 knowledge-tree/data.json 后重新同步 index.html 与 board.json：
node knowledge-tree/board.gen.cjs
```

### 3. 本地强化学习训练与 `duck-4981` 评测
```zsh
# 查看已注册训练任务（含 Mjlab-VelocityStraight-Flat-MicroDuck-HD1910-Duck4981）
local-training/.venv/bin/list-envs

# 运行默认 64 环境 × 5 轮短试跑
local-training/运行本地训练.command

# 本机 3D 试驾 duck-4981 最新直行模型（详见 docs/duck-4981-直行训练与PK验收记录.md）
(cd repos/microduck-replica/software/training && \
  ~/microduck/local-training/.venv/bin/mjpython scripts/infer_policy.py \
  --walking ~/microduck/runs/duck4981_straight/duck4981_straight_5000.onnx \
  --new-cmd-obs --lin-vel-x 0.30)

# 当 repos/microduck-replica/software/training 依赖变更后同步虚拟环境
UV_PROJECT_ENVIRONMENT="$HOME/microduck/local-training/.venv" uv sync \
  --project "$HOME/microduck/repos/microduck-replica/software/training" \
  --locked --python /opt/homebrew/bin/python3.12
```

### 4. `repos/microduck-replica` 核心子模块单元测试
```zsh
# Training Studio（94 项测试）
(cd repos/microduck-replica/software/training-studio && \
  /Users/johnliu/microduck/local-training/.venv/bin/python -m unittest discover -s tests)

# Studio 单文件测试（复用自带 deps/ 中的 pyserial/starlette 等依赖）
PYTHONPATH="repos/microduck-replica/software/studio/deps:repos/microduck-replica/software/studio:repos/microduck-replica/software/studio/dev" \
  /opt/homebrew/bin/python3.12 -m unittest discover -s repos/microduck-replica/software/studio/tests -p "test_servo.py" -v

# Servo-Web 同步读写测试
PYTHONPATH="repos/microduck-replica/software/studio/deps:repos/microduck-replica/tools/servo-web" \
  /opt/homebrew/bin/python3.12 -m unittest discover -s repos/microduck-replica/tools/servo-web -p "test_feetech_sync.py" -v
```

---

## 三、开发边界与注意事项

1. **不要将 `repos/` 加入根仓提交**：`repos/` 内含 15 个独立上游仓库，每个仓库独立管理版本。
2. **`repos/microduck-replica` 本地存在未提交改动**：操作前先运行 `git -C repos/microduck-replica status -sb` 核查，避免覆盖 `studio`、`training-studio`（含 Colab 接入）及 `tools/servo-web` 中的本地修改。
3. **`studio/run_tests.py` 注意网络/端口环境**：在无端口绑定权限的沙箱中全量运行 `run_tests.py` 可能阻塞；调试单个模块时按上述 `PYTHONPATH` 方式定向运行。
4. **硬件实机操作前先读文档**：任何涉及舵机通电、IMU 标定或整机上电的步骤，先对照 `docs/Microduck-复刻实施与验收清单.md` 与 `docs/平替与低成本自组方案汇总.md`。
