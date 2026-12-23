<div align="center">

<img src="assets/logo.svg" alt="VIBE // IDLE" width="76" height="76" />

# VIBE // IDLE

Agent 干活的间隙我实在是太无聊了，所以我用 Agent 做了一个 Agent 干活时我可以玩的挂机小游戏。

[![CI](https://github.com/SCiVessel/antigravity-idler/actions/workflows/ci.yml/badge.svg)](https://github.com/SCiVessel/antigravity-idler/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776AB.svg)](https://www.python.org/)

[English](README.md) · **简体中文**

</div>

<p align="center">
  <img src="docs/images/hero-sky.png" alt="VIBE // IDLE" width="100%" />
</p>

打开右侧分屏插件面板，在 Agent 干活时漫无目的地点击下落的星星，就这么简单。不过点得够久的话，也许会有有趣的事情发生，谁知道呢。

## 安装

需要 **Python 3.9+**（仅使用标准库）。

**直接让 Antigravity 装：**
> 帮我安装这个 Antigravity 插件：`https://github.com/SCiVessel/antigravity-idler`

**或一行命令：**

- Windows (PowerShell)：
  ```powershell
  irm https://raw.githubusercontent.com/SCiVessel/antigravity-idler/main/install.ps1 | iex
  ```
- macOS / Linux：
  ```bash
  curl -fsSL https://raw.githubusercontent.com/SCiVessel/antigravity-idler/main/install.sh | sh
  ```

**或通过 CLI：**
```bash
agy plugin install https://github.com/SCiVessel/antigravity-idler
```
*（Windows 如果系统 `python3` 指向应用商店，装完再跑一次上面的 PowerShell 命令即可。）*

随后在 **Plugins → VIBE // IDLE** 中启用或刷新 `vibe-idle`。

## 几条安静的承诺

- **完全本地。** 不联网，不发后台模型请求，不额外花额度。
- **不多管闲事。** 不读提示词、聊天内容或源码，只感知 Agent 什么时候在忙、什么时候干完了。
- **只是个游戏。** 里面的一切都不会碰你真实的 `AGENTS.md`、代码仓库或配置。
- **切走就睡。** 面板藏起来时动画自动暂停。

## 实机小剧场

https://github.com/user-attachments/assets/e62bef7f-40cd-4c76-a32a-45760d00b61e

<p align="center">
  <sub><sub><sup>导演</sup> SCienceVessel &nbsp;·&nbsp; <sup>摄影指导</sup> GPT-Skydive &nbsp;·&nbsp; <sup>剪辑 · 友情出演</sup> Gemini-Neon</sub></sub>
</p>

<details>
<summary>剧透（如果你实在不想自己慢慢点出来）</summary>

<p align="center">
  <img src="docs/images/hero-dark-lab.png" alt="之后会发生的事 — 暗色" width="100%" />
</p>

<p align="center">
  <img src="docs/images/vibe-cards-light.png" alt="之后会发生的事 — 浅色与卡组" width="100%" />
</p>

</details>

<details>
<summary>杂项（本地安装、自调节奏、卸载、测试）</summary>

- **本地克隆安装：** `powershell -ExecutionPolicy Bypass -File .\install.ps1`（Windows）或 `./install.sh`（macOS / Linux）。
- **自调节奏：** 所有配置都在 [`content/`](content/) 的 JSON 里；往 `~/.gemini/config/plugin-data/vibe-idle/content_overrides/` 放一个 JSON 补丁即可切换预设（`marathon` / `standard` / `fast`）或微调数值，后续更新不会被覆盖。
- **卸载：** 在 **Plugins** 中移除 **VIBE // IDLE** 或直接删除 `~/.gemini/config/plugins/vibe-idle/`。存档独立存放在 `~/.gemini/config/plugin-data/vibe-idle/save.json`。
- **测试：** `python -m unittest discover -s tests -v`

</details>

---

<sub>[MIT](LICENSE) © 2026 SCiVessel</sub>
