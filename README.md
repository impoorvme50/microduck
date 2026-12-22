# Microduck 复刻本地资料库导航

本工作区已汇总 **Pollen Robotics Microduck** 官方全栈开源代码、硬件扩展板工程、官方技术博文，以及国内外成熟社区复刻方案（CAD 图纸、3MF 打印盘、PCB 工程、固件与带采购链接的 BOM 清单）。

---

## 一、本地已拉取仓库清单（`repos/`）

### 1. 官方核心仓库（Pollen Robotics / Rhoban）
| 目录 | 说明 | 核心复刻价值 |
|---|---|---|
| [`repos/microduck/`](repos/microduck/) | 官方机载 Rust 运行时与守护进程 | `robotd` 50 Hz 控制环、15 舵机 ID 映射、寄存器配置、传感器驱动与 `duck-sim` 本地仿真 |
| [`repos/microduck_rl/`](repos/microduck_rl/) | 官方 MuJoCo Warp + PPO 训练栈 | 含 Onshape 导出的 **43 种原始 STL 网格**、MJCF 动力学参数（总重 737.2 g）、BAM M6 执行器与齿隙模型 |
| [`repos/microduck_yocto/`](repos/microduck_yocto/) | 官方 Yocto Linux 操作系统 | 原生支持市售替身板 **`Radxa Zero 3W` (`microduck-zero3`)**，并含定制量产板 `rk3566-microduck-beta.dts` 设备树 |
| [`repos/elec_RPI_Robot_HAT/`](repos/elec_RPI_Robot_HAT/) | 官方树莓派/瑞莎机器人扩展板（Apache-2.0） | 含可直接投产打样的 4 层 1.0 mm **Gerber、BOM、SMT 贴片坐标（POS.csv）与原理图** |
| [`repos/microduck-challenges/`](repos/microduck-challenges/) | 官方 Microduck Arena 挑战赛训练环境 | 冲刺、轮滑、爬坡等进阶策略训练模板 |
| [`repos/bam/`](repos/bam/) | Rhoban 高精度舵机物理辨识与仿真模型 | 含 `XL330-M288-T` 等舵机台架实测参数库 |

### 2. 社区硬件复刻与生态仓库
| 目录 | 说明 | 核心复刻价值 |
|---|---|---|
| [`repos/microduck-replica/`](repos/microduck-replica/) | 国内最完整的第三方整机复刻主仓（`fanhao375`） | **飞特 HD-1910 + Radxa Zero 3W 已实机跑通站立/行走/前滚翻起身**；含三块自制 PCB 工程、STM32G031 总线 IMU 固件、烧录镜像、Studio 网页中控与避坑记录 |
| [`repos/microduck-replica-cad/`](repos/microduck-replica-cad/) | 复刻三维图纸与打印工程（机械行者Robo 建模） | 含 **飞特 HD-1910 版排盘 3MF（2026-11-02）**、**21 页装配安装说明书 PDF**、23 张组件爆炸图、最新采购 BOM Excel，以及 Releases 中的可编辑 SolidWorks 源文件链接 |
| [`repos/microduck-community-kit/`](repos/microduck-community-kit/) | 社区补充 PCB 与可在线升级固件套件（`jyg9`） | 提供另一套批量验证过的 `imu_to_dxl`（GD32F303，支持串口在线升级）、`dxl_hub` 腹部集线板与 `banana_pcb` 电池转接板 |
| [`repos/awesome-microduck/`](repos/awesome-microduck/) | 全球 Microduck 开源生态全集索引 | 收录全球 100+ 仿真移植（Isaac Lab / Mac / Docker）、15+ 硬件复刻分支（含宇树 S288、BNO085、RDK X5 等变体）与标定工具 |
| [`repos/Open_Duck_Mini/`](repos/Open_Duck_Mini/) | 官方精神前身 Open Duck Mini V2（`apirrone`） | 42 cm / 2.1 kg 全开源硬件方案（使用飞特 STS3215 + 树莓派 Zero 2W），适合对比参考 |

### 3. 外观特制化与模型重训工具链仓库
| 目录 | 说明 | 核心复刻价值 |
|---|---|---|
| [`repos/onshape-to-robot/`](repos/onshape-to-robot/) | 官方 CAD → MuJoCo MJCF 导出工具（Rhoban） | 修改 CAD 外观后，一键重新导出带精确 `<inertial>`（质量/质心/惯量）和简化碰撞 STL 的 `robot_*.xml` |
| [`repos/microduck_rl_mac/`](repos/microduck_rl_mac/) | Apple Silicon 原生训练适配版（`keeeeenw`） | 默认 CPU MuJoCo 物理 + MPS PPO，Metal 物理仍为实验路径；仓库验证硬件是 **M1 Max 32GB**，本机型号与训练表现需另测 |
| [`repos/microduck-lab-cloud/`](repos/microduck-lab-cloud/) | Mac 本地实验台 + Google Colab 云端训练套件（`heranhe`） | 内置 `notebooks/microduck_train.ipynb`，专为“Mac 本地预览调试 + Google Colab 云端 GPU 训练导出 ONNX”工作流打造（中英双语） |
| [`repos/microduck_rl_hd1910_custom/`](repos/microduck_rl_hd1910_custom/) | 定制整机（823g 增重版）全技能重训实战仓（`Ley-WL`） | 完整展示如何将自定义 STL/MJCF、新质量惯量与机械限位接入训练栈，含行走、823g 倒地起身、翻滚、拾取、舞蹈全套重训脚本与日志 |

---

## 二、官方深度技术博文存档（`docs/official_articles/`）

- [`01_introducing_microduck.txt`](docs/official_articles/01_introducing_microduck.txt) —— 官方发布文：设计理念与产品定位
- [`02_microduck_odometry.txt`](docs/official_articles/02_microduck_odometry.txt) —— 足式接触里程计：如何仅靠双足关节编码器与 IMU 实现厘米级里程计
- [`03_microduck_slam.txt`](docs/official_articles/03_microduck_slam.txt) —— 机载 SLAM：如何用头部 8×8 ToF 深度传感器与足式里程计建图重定位
- [`04_getting_started.txt`](docs/official_articles/04_getting_started.txt) —— 官方快速上手指南

### 专题调研与方案对比

- [`docs/平替与低成本自组方案汇总.md`](docs/平替与低成本自组方案汇总.md) —— **选型、降本与四条 DIY 路线**（2026-11-17 修订）：以 HD-1910 完整系统为基线，重算历史 BOM，区分上游实机、台架验证和研发设想，补齐主控/IMU/策略兼容约束、分期预算及继续条件。
- [`docs/Microduck-复刻实施与验收清单.md`](docs/Microduck-复刻实施与验收清单.md) —— **采购准备到实机验收的执行模板**：包括版本清单、询价字段、单舵机/IMU 台架、标定与策略接口、50Hz 完整周期、站立行走样本、日志与回滚；均为待执行项目。
- [`docs/平替与低成本自组方案汇总.20261116原稿.md`](docs/平替与低成本自组方案汇总.20261116原稿.md) —— 修订前原稿，用于追溯历史判断；选型以新版为准。

---

## 三、常用高频文件直达

- **21 页图文装配说明书 PDF**：[`repos/microduck-replica-cad/安装说明书/microduck装配安装说明书.pdf`](repos/microduck-replica-cad/安装说明书/microduck装配安装说明书.pdf)
- **最新带淘宝链接 BOM 表（2026-11-02）**：[`repos/microduck-replica-cad/BOM/README.md`](repos/microduck-replica-cad/BOM/README.md) 及同目录 `.xlsx`
- **飞特版 Bambu Studio 一键打印 3MF**：[`repos/microduck-replica-cad/打印/microduck-飞特版-BambuStudio2026-11-02.3mf`](repos/microduck-replica-cad/打印/microduck-飞特版-BambuStudio2026-11-02.3mf)
- **硬件架构图集 PDF**：[`repos/microduck-replica/assets/hw/Microduck硬件图集.pdf`](repos/microduck-replica/assets/hw/Microduck硬件图集.pdf)
- **执行器选型深度对比**：[`repos/microduck-replica/docs/执行器选型.md`](repos/microduck-replica/docs/执行器选型.md)
- **官方 HAT 打样生产文件**：[`repos/elec_RPI_Robot_HAT/production/`](repos/elec_RPI_Robot_HAT/production/)
- **自制三小板（IMU / HUB / 电池触点）工程**：[`repos/microduck-replica/hardware/新版/`](repos/microduck-replica/hardware/新版/)
