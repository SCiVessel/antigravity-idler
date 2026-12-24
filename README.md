<div align="center">

<img src="assets/logo.svg" alt="VIBE // IDLE" width="76" height="76" />

# VIBE // IDLE

I got rather bored waiting for my agent to finish, so I had it build a small idle game to pass the time while I wait for it.

[![CI](https://github.com/SCiVessel/antigravity-idler/actions/workflows/ci.yml/badge.svg)](https://github.com/SCiVessel/antigravity-idler/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776AB.svg)](https://www.python.org/)

**English** · [简体中文](README.zh-CN.md)

</div>

<p align="center">
  <img src="docs/images/hero-sky.png" alt="VIBE // IDLE" width="100%" />
</p>

Open the side pane and aimlessly click the drifting stars while your agent works. That's really all there is to it — though if you keep clicking long enough, a few unexpected things might turn up. Who knows.

## Install

Needs **Python 3.9+** (standard library only).

**Ask Antigravity:**
> Install this Antigravity plugin: `https://github.com/SCiVessel/antigravity-idler`

**Or run one line:**

- Windows (PowerShell):
  ```powershell
  irm https://raw.githubusercontent.com/SCiVessel/antigravity-idler/main/install.ps1 | iex
  ```
- macOS / Linux:
  ```bash
  curl -fsSL https://raw.githubusercontent.com/SCiVessel/antigravity-idler/main/install.sh | sh
  ```

**Or via CLI:**
```bash
agy plugin install https://github.com/SCiVessel/antigravity-idler
```
*(If `python3` on Windows opens the Microsoft Store, run the PowerShell line above once afterward.)*

Then enable or refresh `vibe-idle` under **Plugins → VIBE // IDLE**.

## A few quiet promises

- **Entirely local.** No network calls, no background model requests, no extra quota used.
- **Minds its own business.** Never reads your prompts, chat, or code — it only notices when your agent is busy or finished.
- **Strictly a game.** Nothing inside touches your real `AGENTS.md`, repository, or settings.
- **Sleeps when hidden.** Animations pause the moment you look away.

## In action

https://github.com/user-attachments/assets/b2fba9e2-75fe-4a0f-8faa-5ba9d66a648f

<p align="center">
  <sub><sub><sup>DIRECTED BY</sup> SCienceVessel &nbsp;·&nbsp; <sup>DIRECTOR OF PHOTOGRAPHY</sup> GPT-Skydive &nbsp;·&nbsp; <sup>EDITED BY &amp; SPECIAL APPEARANCE</sup> Gemini-Neon</sub></sub>
</p>

<details>
<summary>Spoilers (if you'd rather not wait)</summary>

<p align="center">
  <img src="docs/images/hero-dark-lab.png" alt="Later on — Dark Observatory" width="100%" />
</p>

<p align="center">
  <img src="docs/images/vibe-cards-light.png" alt="Later on — Light Mode & Cards" width="100%" />
</p>

</details>

<details>
<summary>Notes (local install, pacing, uninstall, tests)</summary>

- **From a local clone:** `powershell -ExecutionPolicy Bypass -File .\install.ps1` (Windows) or `./install.sh` (macOS / Linux).
- **Custom pacing:** All data lives as plain JSON under [`content/`](content/). Drop a JSON patch into `~/.gemini/config/plugin-data/vibe-idle/content_overrides/` to switch presets (`marathon` / `standard` / `fast`) or tweak numbers without losing edits on update.
- **Uninstall:** Remove **VIBE // IDLE** in **Plugins** or delete `~/.gemini/config/plugins/vibe-idle/`. Your save lives separately at `~/.gemini/config/plugin-data/vibe-idle/save.json`.
- **Tests:** `python -m unittest discover -s tests -v`

</details>

---

<sub>[MIT](LICENSE) © 2026 SCiVessel</sub>
