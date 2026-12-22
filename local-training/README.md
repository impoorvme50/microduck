# MicroDuck 本地训练环境

这套环境在 Apple Silicon Mac 上运行原项目的飞特 HD-1910 任务，使用 Python 3.12、mjlab 1.3.0、MuJoCo 3.10.0 和 RSL-RL PPO。仿真和训练都在 CPU 上执行，适合开发新动作和短试跑。

## 开始训练

双击「运行本地训练.command」，或在终端运行以下命令。默认执行原项目的单脚平衡基准任务，左脚支撑，右脚离地 5 毫米，保持 1 秒。短试跑用 64 个并行环境、5 轮，输出训练日志和 PT 检查点。

```zsh
cd "$HOME/microduck/local-training"
./运行本地训练.command
```

日志与检查点在 `logs/rsl_rl/`。首次运行需要编译 MuJoCo Warp 的 CPU 内核。短试跑用来检查仿真和策略更新能否连续运行。动作能否学会要看正式训练后的完整周期评估。

2026-12-02 在本机完成 7,680 次仿真步进，并逐帧核对 PT 与 ONNX 的输出。8 次仿真评估的结果为 0/8。[本机验收记录](logs/rsl_rl/microduck_hd1910_balance/2026-12-02_11-23-16_mac_cpu_smoke64/verification.json)

## 开发原创动作

原训练源码以可编辑方式安装。任务放在 `~/microduck/repos/microduck-replica/software/training/src/mjlab_microduck/tasks/`，在同目录的 `__init__.py` 注册后，用以下命令确认任务名并短试跑。训练参数可以用第二条命令查看。

```zsh
.venv/bin/list-envs
./运行本地训练.command Mjlab-Balance-Flat-MicroDuck-HD1910 --help
```

将任务名替换为自己的动作任务，仍可使用同一个入口。明确指定环境数、训练轮数及本地日志。

```zsh
./运行本地训练.command Mjlab-Balance-Flat-MicroDuck-HD1910 \
  --env.scene.num-envs 64 --agent.max-iterations 5 \
  --agent.logger tensorboard --agent.save-interval 1
```

## 在训练配置更新后同步依赖

```zsh
UV_PROJECT_ENVIRONMENT="$HOME/microduck/local-training/.venv" uv sync \
  --project "$HOME/microduck/repos/microduck-replica/software/training" \
  --locked --python /opt/homebrew/bin/python3.12
```

Mac 本地入口使用命令行。网页 Training Studio 的真实训练模式通过 Linux + NVIDIA CUDA 执行，长训练可以沿用项目的 GPU 环境。
