(function () {
  // =========================================================================
  // 1. Pluggable Content Bootstrap (loaded from content/*.json via MCP server!)
  // =========================================================================
  const CONTENT = window.__VIBE_CONTENT__ || {
    ranks: [{ level: 1, zh: "Prompt 见习生", en: "Prompt Apprentice" }],
    medalTiers: [{ id: "spark", minEpoch: 1, zh: "银芒星徽", en: "Silver Spark", color: "#cbd5e1" }],
    balance: {
      expCurve: { base: 180, exponent: 1.48, midStartLevel: 15, midSlope: 0.025, lateStartLevel: 45, lateSlope: 0.045, maxLevelBeforeAscend: 99 },
      spawnTiming: { idleSpawnMs: 18000, activeBaseSpawnMs: 12000, minActiveSpawnMs: 3800, hookStarCooldownMs: 3800, maxOnScreen: 8, overclockMult: 0.76, antigravityMult: 0.56, minAntigravitySpawnMs: 950 },
      prestige: { expMultPerEpoch: 0.3, starMultPerEpoch: 0.15, workMultPerEpoch: 0.25 },
      clicker: {
        starBaseExp: { soft: 6, surge: 16, gold: 45 },
        starBaseStars: { soft: 1, surge: 2, gold: 4 },
        precisionCritMult: 1.5, comboStep: 0.08, comboMaxSteps: 12,
        overclockExpMult: 2.0, overclockStarMult: 1.25,
        eventRewards: { bug: { exp: 90, stars: 6 }, overclock: { exp: 35, stars: 3 }, harvest: { exp: 130, stars: 8 } }
      },
      upgrades: {
        magnet: { baseCost: 18, costGrowth: 2.15, maxLevel: 10, baseRadius: 58, radiusPerLevel: 18, basePullSpeed: 95, pullSpeedPerLevel: 24 },
        refraction: { baseCost: 20, costGrowth: 1.78, maxLevel: 25, expMultPerLevel: 0.2 },
        antigravity: { baseCost: 30, costGrowth: 2.05, maxLevel: 15, baseChance: 0.18, chancePerLevel: 0.04, maxChance: 0.6, baseDuration: 8.0, durationPerLevel: 0.8, maxDuration: 18.0, baseExpMult: 2.0, expMultPerLevel: 0.3, baseStarMult: 1.25, starMultPerLevel: 0.08, baseSpeed: 1.45, speedPerLevel: 0.08, baseCooldown: 26.0, cooldownReductionPerLevel: 1.2, minCooldown: 10.0 },
        collector: { baseCost: 28, costGrowth: 2.1, maxLevel: 10, baseIntervalMs: 9500, intervalReductionMs: 650, minIntervalMs: 3600, baseYield: 0.7, yieldPerLevel: 0.03, maxYield: 0.97 }
      }
    },
    toolMapping: { domains: {} },
    tracks: {},
    inboxEvents: [],
    agentsRules: [],
    mcpSets: [],
    mcps: [],
  };

  const RANKS = CONTENT.ranks || [];
  const MEDAL_TIERS = CONTENT.medalTiers || [];
  const BAL = CONTENT.balance || {};
  const TOOL_DOMAINS = (CONTENT.toolMapping && CONTENT.toolMapping.domains) || {};
  const TRACK_DEFS = CONTENT.tracks || {};
  const AGENTS_RULES = CONTENT.agentsRules || [];
  const MCP_SETS = CONTENT.mcpSets || [];
  const MCPS = CONTENT.mcps || [];
  const ARTIFACTS = CONTENT.artifacts || [];
  const MECHANICS_DEF = BAL.mechanics || {};
  const THEME_ELEMENTS = (CONTENT.themes && CONTENT.themes.elements) || [];
  const THEME_BY_ID = Object.fromEntries(THEME_ELEMENTS.map((e) => [e.id, e]));
  const RULES_BY_ID = Object.fromEntries(AGENTS_RULES.map((r) => [r.id, r]));
  const SETS_BY_ID = Object.fromEntries(MCP_SETS.map((s) => [s.id, s]));
  const MCPS_BY_ID = Object.fromEntries(MCPS.map((m) => [m.id, m]));
  const ARTS_BY_ID = Object.fromEntries(ARTIFACTS.map((a) => [a.id, a]));
  const LOADOUT_CFG = BAL.loadout || { maxRuleSlots: 3, maxMcpSlots: 3, ruleForgeCostStars: 28, ruleForge5CostStars: 125, ruleForgeCostCurrency: 1 };

  const APP_VERSION = "0.1.0";
  const I18N = {
    zh: {
      labBtn: "产线",
      upBtn: "升级",
      langToggle: "EN",
      upTitle: "✦ 星芒升级工坊",
      medalTitle: "◈ 转生勋章殿堂",
      wsTitle: "⊞ VIBE // LAB 双轨工作台",
      wsSub: "Agent 工具调用直接驱动对应产线 · 星芒注入算力燃料",
      synergyFeedLabel: "⚡ Agent 工具实时联动",
      synergyEmpty: "等待 Agent 调用工具（read_file → 调研 · edit_file → 研发 · run_command → 验证）",
      inboxHead: "📬 收件箱",
      inboxEmpty: "暂无待处理消息 · 交付项目后将收到评审与工程决策通知",
      pipelineHead: "📋 当前赛道里程碑",
      rewardLabel: "交付奖励",
      matchTag: "⚡ 1.5× 契合",
      simReal: "真实监听",
      reset: "重置",
      resetConfirm: "确认重置?",
      hideDev: "🔒 隐藏",
      artHead: "🖼 成果交付画廊",
      artUnlockedBanner: (name) => `🖼 解锁交付成果：${name}`,
      devOnBanner: "🔓 Konami Code · 开发者调试栏已解锁",
      devOffBanner: "🔒 开发者调试栏已隐藏",
      telTitle: "⚡ 真实 Vibecoding 战绩",
      statusIdle: "Idle · 微光",
      statusThinking: "运行中",
      statusOverdrive: "深度思考",
      statusCooldown: "余温收菜",
      statusAntigravity: "反重力!",
      hintHtml: "精准点击飘落的星芒触发 1.5× 暴击<br>Agent 读文件/写代码/跑命令同步推进项目！",
      teleIdle: "发呆偶发微星 · 派发 Agent 任务自动联动",
      teleCooldown: "Agent 已交付 · 趁热收掉剩余星芒",
      teleThinking: (sec, tool) => `Agent 思考中 (${sec}s)${tool ? " · " + tool : ""}`,
      teleSim: (eff, rate) => `测试模式 (${eff}) · 掉落倍率 ×${rate}`,
      teleAg: (mult, left) => `↑ 反重力模式激活！底端升星 · EXP ×${mult} (${left}s)`,
      agPill: (mult, left) => `↑ 反重力 ×${mult} · ${left}s`,
      agCdPill: (left) => `⏳ 反重力冷却 ${left}s`,
      ocPill: (left) => `☕ 2× 过载 · ${left}s`,
      levelUp: (lvStr, rank) => `✦ 升级！${lvStr} ${rank}`,
      projectDone: (name, exp, st) => `🎉 项目交付：${name}！+${exp} EXP · +${st}✦`,
      ascendTitle: (roman) => `✦ EPOCH ${roman} 飞升达成！`,
      ascendSub: (medalName) => `跨过 Lv.99 自动转生回 Lv.01 · 解锁「${medalName}」`,
      ascendBanner: (roman, medalName) => `✦ 飞升 Epoch ${roman}！获得「${medalName}」`,
      epochZeroTitle: "Epoch 0 · 初代算力纪元",
      epochZeroDesc: "满 Lv.99 进入 Lv.100 自动转生回 Lv.01，获永久勋章与跨周目加成",
      epochActiveTitle: (roman, medalName) => `Epoch ${roman} · ${medalName}`,
      epochActiveDesc: "每枚勋章永久提升 +30% EXP、+15% 星芒、+25% 产线效率",
      agTriggered: (mult, dur) => `↑ ANTIGRAVITY 反重力模式 · EXP ×${mult} (${dur}s)`,
      ocTriggered: (sec) => `☕ 2× 星芒过载已激活 (${sec}s)!`,
      bugSquashed: (exp, st) => `🐞 拍扁 Bug! +${exp} EXP · +${st}✦`,
      harvestClaimed: (exp, st) => `🎁 完工收菜! +${exp} EXP · +${st}✦`,
      boughtBanner: (name, lv) => `✓ 已升级 ${name} · Lv.${lv}`,
      staleNotice: `⚠ 当前 MCP 后端仍为旧版进程：请到 Antigravity 的 Plugins → VIBE // IDLE 中刷新「vibe-idle」服务（或重启客户端）以启用 v${APP_VERSION}。`,
      staleToast: "⚠ 请先在插件设置中刷新 vibe-idle 服务",
      unlockBadge: "新模块解锁",
      previewOn: "🔓 全解锁预览中",
      previewOff: "🔓 预览全部",
      jumpDone: "✓ 已全部解锁",
      jumpNext: (lbl) => `⏭ 解锁: ${lbl}`,
      mcpTierTeaser: (tNum, rep, curRep) => `🔒 累计声望达到 ${rep} 解锁 T${tNum} 套装（当前 ${curRep} · 不消耗声望）`,
      hintZenHtml: "点击飘落的星芒获取经验<br>Agent 思考工作时，星雨会自动加速",
      tabLab: "🚀 产线",
      tabRules: "🎴 算力词条",
      tabMcps: "🔌 MCP 套装",
      agentsPreviewHead: "🎴 已装备词条槽（仅游戏内加成）",
      forgeHead: "🎴 词条卡锻造台（零重复 · 120 张）",
      forge1: "锻造 1×",
      forge5: "五连锻造",
      forgeCurAcad: "论文定向 1×",
      forgeCurInd: "上线定向 1×",
      forgeLuckTag: "高稀缺率",
      emptyRuleSlot: "空词条槽",
      equip: "装备",
      equipped: "✓ 已生效",
      loadMcp: "装载",
      loadedMcp: "✓ 已装载",
      unlockMcp: "解锁",
      slotsFull: "槽位已满，请先卸下 1 张",
      allRulesCollected: "🎉 120 张算力词条已全收集！",
      forgedBanner: (n, topName) => (n > 1 ? `🎴 五连锻造成功！获得「${topName}」等 ${n} 张新词条` : `🎴 锻造新词条：「${topName}」`),
      noBonusesYet: "装备算力词条卡或虚拟 MCP 套装即可同时强化星芒与产线",
      mcpSlotsHead: "🔌 虚拟 MCP 槽位 & 套装羁绊",
      emptyMcpSlot: "空 MCP 槽位",
      setHintEmpty: "装备同套装 2 件或 3 件虚拟 MCP 激活强力羁绊（反重力/暴击/金星/产线）",
      walletRepNote: "仅游戏内虚拟羁绊 · 声望为解锁门槛不消耗",
      unlockedMcpBanner: (name) => `🔌 已解锁 MCP：${name}`,
      setActivatedBanner: (name, cnt) => `⚡ 激活套装羁绊：${name} (${cnt}/3)！`,
      filterAll: "全部",
      filterOwned: "已拥有",
      rarityLabels: { common: "普通", rare: "稀有", epic: "史诗", legendary: "传说" },
      evTagOc: "2× 过载",
      evTagHv: "✦ 完工收菜",
      maxLv: "已满级",
      critTag: "暴击",
      rescueTag: "巡航",
      bugFled: "💨 Bug 溜走了",
      statLabels: { epochs: "转生", stars: "累计星芒", bugs: "拍扁Bug", ag: "反重力", combo: "最高连击" },
      upgrades: {
        magnet: {
          name: "🧲 引力牵引场",
          desc: "聚拢光标周边的飘落星芒，助你轻松连出 1.5× 精准暴击",
          stat: (s) => (s.magnetRadius ? `半径 ${s.magnetRadius}px` : "未激活"),
        },
        refraction: {
          name: "✨ 星芒折光",
          desc: "折射放大每颗星芒的能量，每级提升 +20% EXP 收益",
          stat: (s) => `EXP ×${s.refractionMult.toFixed(2)}`,
        },
        antigravity: {
          name: "↑ Antigravity",
          desc: "精准连击 Combo ≥ 4 概率触发重力反转：底部高速升星，EXP 与星芒大幅倍增",
          stat: (s) =>
            s.antigravityLevel > 0
              ? `${Math.round(s.antigravityChance * 100)}% · ×${s.antigravityMult} · ${Math.round(s.antigravityCooldown)}s`
              : "未激活",
        },
        collector: {
          name: "🤖 星轨巡航代理",
          desc: "在星幕自动巡航，替你抢收濒临消散或星雨溢出时的星芒，专注代码也不漏收益",
          stat: (s) => (s.collectorBots > 0 ? `${(s.collectorIntervalMs / 1000).toFixed(1)}s · ${Math.round(s.collectorYield * 100)}%` : "未激活"),
        },
      },
    },
    en: {
      labBtn: "Lab",
      upBtn: "Shop",
      langToggle: "中",
      upTitle: "✦ Starlight Workshop",
      medalTitle: "◈ Epoch Medals",
      wsTitle: "⊞ VIBE // LAB Dual-Track Hub",
      wsSub: "Agent tool calls feed matching stages · Starlights pour compute fuel",
      synergyFeedLabel: "⚡ Live Agent Tool Synergy",
      synergyEmpty: "Waiting for agent tools (read_file → Research · edit_file → Build · run_command → Verify)",
      inboxHead: "📬 Inbox",
      inboxEmpty: "Inbox zero · Shipping a project delivers review and engineering decisions",
      pipelineHead: "📋 Track Project Roadmap",
      rewardLabel: "Rewards",
      matchTag: "⚡ 1.5× MATCH",
      simReal: "Live Hook",
      reset: "Reset",
      resetConfirm: "Confirm?",
      hideDev: "🔒 Hide",
      artHead: "🖼 Delivery Artifacts",
      artUnlockedBanner: (name) => `🖼 Artifact Unlocked: ${name}`,
      devOnBanner: "🔓 Konami Code · Developer Console Unlocked",
      devOffBanner: "🔒 Developer Console Hidden",
      telTitle: "⚡ Real Vibecoding Telemetry",
      statusIdle: "Idle · Ambient",
      statusThinking: "Running",
      statusOverdrive: "Deep Think",
      statusCooldown: "Harvest Glow",
      statusAntigravity: "Antigravity!",
      hintHtml: "Precision-click Starlights for 1.5× CRIT<br>Agent reads, edits & runs drive your project!",
      teleIdle: "Gentle idle starlight · Dispatch an agent task to surge",
      teleCooldown: "Agent turn complete · Harvest remaining glow",
      teleThinking: (sec, tool) => `Agent thinking (${sec}s)${tool ? " · " + tool : ""}`,
      teleSim: (eff, rate) => `Sim (${eff}) · Spawn Rate ×${rate}`,
      teleAg: (mult, left) => `↑ ANTIGRAVITY! Rising stars · EXP ×${mult} (${left}s)`,
      agPill: (mult, left) => `↑ ANTIGRAVITY ×${mult} · ${left}s`,
      agCdPill: (left) => `⏳ AG CD ${left}s`,
      ocPill: (left) => `☕ 2× OVERCLOCK · ${left}s`,
      levelUp: (lvStr, rank) => `✦ LEVEL UP · ${lvStr} ${rank}`,
      projectDone: (name, exp, st) => `🎉 Shipped: ${name}! +${exp} EXP · +${st}✦`,
      ascendTitle: (roman) => `✦ EPOCH ${roman} ASCENSION!`,
      ascendSub: (medalName) => `Crossed Lv.99 → Reborn at Lv.01 · Unlocked "${medalName}"`,
      ascendBanner: (roman, medalName) => `✦ Ascended to Epoch ${roman}! Earned "${medalName}"`,
      epochZeroTitle: "Epoch 0 · Genesis Run",
      epochZeroDesc: "Reach Lv.100 to auto-ascend back to Lv.01 with permanent Medals & boosts",
      epochActiveTitle: (roman, medalName) => `Epoch ${roman} · ${medalName}`,
      epochActiveDesc: "Each Medal grants +30% EXP, +15% Stars & +25% Project Speed",
      agTriggered: (mult, dur) => `↑ ANTIGRAVITY MODE · EXP ×${mult} (${dur}s)`,
      ocTriggered: (sec) => `☕ 2× Overclock Active (${sec}s)!`,
      bugSquashed: (exp, st) => `🐞 Bug Squashed! +${exp} EXP · +${st}✦`,
      harvestClaimed: (exp, st) => `🎁 Turn Harvest! +${exp} EXP · +${st}✦`,
      boughtBanner: (name, lv) => `✓ Upgraded ${name} · Lv.${lv}`,
      staleNotice: `⚠ Old MCP server process still running: refresh "vibe-idle" in Antigravity Plugins → VIBE // IDLE (or restart app) to enable v${APP_VERSION}.`,
      staleToast: "⚠ Refresh \"vibe-idle\" in Plugins settings first",
      unlockBadge: "NEW UNLOCK",
      previewOn: "🔓 Preview: ALL",
      previewOff: "🔓 Preview All",
      jumpDone: "✓ All Unlocked",
      jumpNext: (lbl) => `⏭ Next: ${lbl}`,
      mcpTierTeaser: (tNum, rep, curRep) => `🔒 Reach ${rep} Total Rep to reveal Tier ${tNum} Sets (now ${curRep} · never spent)`,
      hintZenHtml: "Click drifting Starlights to earn EXP<br>Starfall accelerates while your agent works",
      tabLab: "🚀 Lab",
      tabRules: "🎴 Vibe Cards",
      tabMcps: "🔌 MCP Sets",
      agentsPreviewHead: "🎴 Active Vibe Slots (In-Game Only)",
      forgeHead: "🎴 Vibe Card Forge (No Dupes · 120)",
      forge1: "Forge 1×",
      forge5: "Forge 5×",
      forgeCurAcad: "Paper Forge",
      forgeCurInd: "Launch Forge",
      forgeLuckTag: "Rare+",
      emptyRuleSlot: "Empty Slot",
      equip: "Equip",
      equipped: "✓ Active",
      loadMcp: "Equip",
      loadedMcp: "✓ Loaded",
      unlockMcp: "Unlock",
      slotsFull: "Slots full — unequip one first",
      allRulesCollected: "🎉 All 120 Vibe Cards collected!",
      forgedBanner: (n, topName) => (n > 1 ? `🎴 Forged ${n} Vibe Cards including "${topName}"!` : `🎴 Forged Vibe Card: "${topName}"`),
      noBonusesYet: "Equip Vibe Cards or virtual MCP sets to buff both Starlights & Lab",
      mcpSlotsHead: "🔌 Virtual MCP Slots & Set Synergies",
      emptyMcpSlot: "Empty MCP Slot",
      setHintEmpty: "Equip 2 or 3 virtual MCPs from the same set for Clicker + Lab synergies",
      walletRepNote: "In-game virtual synergy · Rep gate never spent",
      unlockedMcpBanner: (name) => `🔌 Unlocked MCP: ${name}`,
      setActivatedBanner: (name, cnt) => `⚡ Set Synergy Active: ${name} (${cnt}/3)!`,
      filterAll: "All",
      filterOwned: "Owned",
      rarityLabels: { common: "Common", rare: "Rare", epic: "Epic", legendary: "Legendary" },
      evTagOc: "2× BOOST",
      evTagHv: "✦ HARVEST",
      maxLv: "MAX",
      critTag: "CRIT",
      rescueTag: "ORBIT",
      bugFled: "💨 Bug fled",
      statLabels: { epochs: "Epochs", stars: "Total ✦", bugs: "Bugs", ag: "Antigravity", combo: "Best Combo" },
      upgrades: {
        magnet: {
          name: "🧲 Tractor Magnet",
          desc: "Draws nearby starlights toward your cursor for effortless 1.5× precision crits",
          stat: (s) => (s.magnetRadius ? `Radius ${s.magnetRadius}px` : "Locked"),
        },
        refraction: {
          name: "✨ Refraction",
          desc: "Amplifies every starlight harvested (+20% EXP per level)",
          stat: (s) => `EXP ×${s.refractionMult.toFixed(2)}`,
        },
        antigravity: {
          name: "↑ Antigravity",
          desc: "Precision Combo ≥ 4 can invert gravity: rising starlight surge with multiplied EXP & ✦",
          stat: (s) =>
            s.antigravityLevel > 0
              ? `${Math.round(s.antigravityChance * 100)}% · ×${s.antigravityMult} · ${Math.round(s.antigravityCooldown)}s`
              : "Locked",
        },
        collector: {
          name: "🤖 Orbit Agent",
          desc: "Patrols the sky to catch fading stars and handle surge overflows while you focus on code",
          stat: (s) => (s.collectorBots > 0 ? `${(s.collectorIntervalMs / 1000).toFixed(1)}s · ${Math.round(s.collectorYield * 100)}%` : "Locked"),
        },
      },
    },
  };

  function fmtLv(lv) { return "Lv." + String(Math.max(1, Math.min(99, Number(lv) || 1))).padStart(2, "0"); }

  function toRoman(num) {
    const n = Math.max(1, Math.floor(num));
    if (n >= 40) return String(n);
    const vals = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    let rem = n, out = "";
    for (const [v, s] of vals) { while (rem >= v) { out += s; rem -= v; } }
    return out;
  }

  function medalForEpoch(ep) {
    if (!ep || ep <= 0 || !MEDAL_TIERS.length) return null;
    let out = MEDAL_TIERS[0];
    for (const m of MEDAL_TIERS) if (ep >= m.minEpoch) out = m;
    return out;
  }

  function expNeedFor(lv) {
    const c = BAL.expCurve || { base: 65, exponent: 1.24, midStartLevel: 25, midSlope: 0.01, lateStartLevel: 65, lateSlope: 0.016, maxLevelBeforeAscend: 99 };
    const x = Math.max(1, Math.min(c.maxLevelBeforeAscend || 99, Number(lv) || 1));
    return Math.round(c.base * Math.pow(x, c.exponent) * (1 + Math.max(0, x - c.midStartLevel) * c.midSlope) * (1 + Math.max(0, x - c.lateStartLevel) * c.lateSlope));
  }

  function rankPairFor(lv) {
    if (!RANKS.length) return ["Prompt 见习生", "Prompt Apprentice"];
    const idx = Math.max(0, Math.min(RANKS.length - 1, (Number(lv) || 1) - 1));
    return [RANKS[idx].zh, RANKS[idx].en];
  }

  function localUpStats(u, ldBonuses) {
    const ucfg = BAL.upgrades || {};
    const ld = ldBonuses || {};
    const um = u.magnet || 0, ur = u.refraction || 0, ua = u.antigravity || 0, uc = u.collector || 0;
    const costs = {}, maxLevels = {};
    Object.keys(ucfg).forEach((k) => {
      costs[k] = Math.round(ucfg[k].baseCost * Math.pow(ucfg[k].costGrowth, u[k] || 0));
      maxLevels[k] = ucfg[k].maxLevel;
    });
    const mc = ucfg.magnet || {}, rc = ucfg.refraction || {}, ac = ucfg.antigravity || {}, cc = ucfg.collector || {};
    const baseMag = um === 0 ? 0 : mc.baseRadius + (um - 1) * mc.radiusPerLevel;
    const baseAg = ua === 0 ? 0 : Math.min(ac.maxDuration || 18, Number(((ac.baseDuration || 8) + (ua - 1) * (ac.durationPerLevel || 0.8)).toFixed(1)));
    return {
      magnetRadius: baseMag === 0 ? 0 : baseMag + (ld.magnetPxBonus || 0),
      magnetPullSpeed: um === 0 ? 0 : mc.basePullSpeed + (um - 1) * mc.pullSpeedPerLevel,
      refractionMult: Number((1 + ur * (rc.expMultPerLevel || 0.2)).toFixed(2)),
      antigravityLevel: ua,
      antigravityChance: ua === 0 ? 0 : Math.min(ac.maxChance || 0.6, Number(((ac.baseChance || 0.18) + (ua - 1) * (ac.chancePerLevel || 0.04)).toFixed(3))),
      antigravityDuration: baseAg === 0 ? 0 : Number((baseAg + (ld.agDurationBonus || 0)).toFixed(1)),
      antigravityMult: ua === 0 ? 1 : Number(((ac.baseExpMult || 2) + (ua - 1) * (ac.expMultPerLevel || 0.3)).toFixed(2)),
      antigravityStarMult: ua === 0 ? 1 : Number(((ac.baseStarMult || 1.25) + (ua - 1) * (ac.starMultPerLevel || 0.08)).toFixed(2)),
      antigravitySpeed: ua === 0 ? 1 : Number(((ac.baseSpeed || 1.45) + (ua - 1) * (ac.speedPerLevel || 0.08)).toFixed(2)),
      antigravityCooldown: ua === 0 ? 0 : Math.max(ac.minCooldown || 10, Number(((ac.baseCooldown || 26) - (ua - 1) * (ac.cooldownReductionPerLevel || 1.2)).toFixed(1))),
      collectorBots: uc,
      collectorIntervalMs: uc === 0 ? 0 : Math.max(cc.minIntervalMs || 3600, (cc.baseIntervalMs || 9500) - (uc - 1) * (cc.intervalReductionMs || 650)),
      collectorYield: uc === 0 ? 0 : Math.min(cc.maxYield || 0.97, Number(((cc.baseYield || 0.7) + (uc - 1) * (cc.yieldPerLevel || 0.03)).toFixed(2))),
      costs,
      maxLevels,
    };
  }

  function computeLocalLoadoutBonuses(ld) {
    const t = { expMultBonus: 0, starMultBonus: 0, workMultBonus: 0, critBonus: 0, goldChanceBonus: 0, agDurationBonus: 0, magnetPxBonus: 0, activeSets: [], mechanics: [] };
    const mechSet = new Set();
    const add = (eff) => {
      if (!eff) return;
      t.expMultBonus += Number(eff.expMult || 0);
      t.starMultBonus += Number(eff.starMult || 0);
      t.workMultBonus += Number(eff.workMult || 0);
      t.critBonus += Number(eff.critBonus || 0);
      t.goldChanceBonus += Number(eff.goldChance || 0);
      t.agDurationBonus += Number(eff.agDuration || 0);
      t.magnetPxBonus += Number(eff.magnetPx || 0);
      if (typeof eff.mechanic === "string" && eff.mechanic) mechSet.add(eff.mechanic);
      if (Array.isArray(eff.mechanics)) eff.mechanics.forEach((m) => { if (typeof m === "string" && m) mechSet.add(m); });
    };
    (ld.equippedRules || []).forEach((id) => { if (RULES_BY_ID[id]) add(RULES_BY_ID[id].effects); });
    const sc = {};
    (ld.equippedMcps || []).forEach((id) => {
      const m = MCPS_BY_ID[id];
      if (m) { add(m.effects); if (m.setId) sc[m.setId] = (sc[m.setId] || 0) + 1; }
    });
    Object.keys(sc).forEach((sid) => {
      const cnt = sc[sid], sdef = SETS_BY_ID[sid];
      if (!sdef || cnt < 2) return;
      const eff = cnt >= 3 ? sdef.bonus3 : sdef.bonus2;
      add(eff);
      t.activeSets.push({ setId: sid, nameZh: sdef.nameZh, nameEn: sdef.nameEn, count: Math.min(3, cnt), effects: eff || {} });
    });
    t.expMultBonus = Number(t.expMultBonus.toFixed(3));
    t.starMultBonus = Number(t.starMultBonus.toFixed(3));
    t.workMultBonus = Number(t.workMultBonus.toFixed(3));
    t.critBonus = Number(t.critBonus.toFixed(3));
    t.goldChanceBonus = Number(Math.min(0.45, t.goldChanceBonus).toFixed(3));
    t.agDurationBonus = Number(Math.min(12, t.agDurationBonus).toFixed(1));
    t.magnetPxBonus = Math.min(140, Math.round(t.magnetPxBonus));
    t.mechanics = Array.from(mechSet).sort();
    return t;
  }

  function formatEffectChips(eff, zh, isTotal) {
    if (!eff) return [];
    const out = [];
    const mechs = [];
    if (typeof eff.mechanic === "string" && eff.mechanic) mechs.push(eff.mechanic);
    if (Array.isArray(eff.mechanics)) eff.mechanics.forEach((m) => { if (m && !mechs.includes(m)) mechs.push(m); });
    mechs.forEach((mid) => {
      const md = MECHANICS_DEF[mid];
      if (md) out.push({ cls: "mech", txt: `${md.icon || "⚡"} ${zh ? md.zh : md.en}`, title: zh ? md.descZh : md.descEn });
    });
    const exp = isTotal ? eff.expMultBonus : eff.expMult;
    const star = isTotal ? eff.starMultBonus : eff.starMult;
    const work = isTotal ? eff.workMultBonus : eff.workMult;
    const crit = isTotal ? eff.critBonus : eff.critBonus;
    const gold = isTotal ? eff.goldChanceBonus : eff.goldChance;
    const ag = isTotal ? eff.agDurationBonus : eff.agDuration;
    const mag = isTotal ? eff.magnetPxBonus : eff.magnetPx;
    if (exp > 0) out.push({ cls: "cyan", txt: `EXP +${Math.round(exp * 100)}%` });
    if (work > 0) out.push({ cls: "", txt: `${zh ? "产线" : "Lab"} +${Math.round(work * 100)}%` });
    if (star > 0) out.push({ cls: "gold", txt: `✦ +${Math.round(star * 100)}%` });
    if (crit > 0) out.push({ cls: "gold", txt: `${zh ? "暴击" : "Crit"} +${Math.round(crit * 100)}%` });
    if (gold > 0) out.push({ cls: "gold", txt: `${zh ? "金星" : "Gold"} +${(gold * 100).toFixed(1)}%` });
    if (ag > 0) out.push({ cls: "violet", txt: `${zh ? "反重力" : "AG"} +${Number(ag).toFixed(1)}s` });
    if (mag > 0) out.push({ cls: "cyan", txt: `${zh ? "牵引" : "Magnet"} +${Math.round(mag)}px` });
    return out;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // =========================================================================
  // 2. SEP-1865 MCP Apps JSON-RPC Bridge
  // =========================================================================
  const isEmbedded = window.parent && window.parent !== window;
  let rpcId = 1;
  const pendingRpc = new Map();
  let hostConnected = false;
  let hostLocale = navigator.language || "zh-CN";
  let hostColorScheme = (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark";
  if (window.matchMedia) {
    try {
      const mq = window.matchMedia("(prefers-color-scheme: light)");
      mq.addEventListener("change", (ev) => {
        if (!hostConnected) { hostColorScheme = ev.matches ? "light" : "dark"; renderHud(); }
      });
    } catch (_) {}
  }

  function applyHostStyles(ctx) {
    if (!ctx) return;
    if (ctx.locale) hostLocale = ctx.locale;
    if (ctx.theme === "light" || ctx.theme === "dark") hostColorScheme = ctx.theme;
    const vars = ctx.styles && ctx.styles.variables;
    if (vars && typeof vars === "object") {
      Object.keys(vars).forEach((k) => {
        if (typeof vars[k] === "string") document.documentElement.style.setProperty(k, vars[k]);
      });
    }
  }

  window.addEventListener("message", (ev) => {
    const msg = ev.data;
    if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0") return;
    if (msg.method && msg.id !== undefined) {
      if (msg.method === "ping") window.parent.postMessage({ jsonrpc: "2.0", id: msg.id, result: {} }, "*");
      else window.parent.postMessage({ jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: "Not implemented" } }, "*");
      return;
    }
    if (msg.method && msg.id === undefined) {
      if (msg.method === "ui/notifications/host-context-changed") { applyHostStyles(msg.params); renderHud(); }
      else if (msg.method === "ui/notifications/tool-result") {
        const sc = extractStructured(msg.params);
        if (sc) ingestSnapshot(sc, false);
      }
      return;
    }
    if (msg.id !== undefined && pendingRpc.has(msg.id)) {
      const { resolve, reject, timer } = pendingRpc.get(msg.id);
      clearTimeout(timer);
      pendingRpc.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || "RPC error"));
      else resolve(msg.result);
    }
  });

  function sendRpc(method, params, timeoutMs) {
    return new Promise((resolve, reject) => {
      if (!isEmbedded) { reject(new Error("standalone")); return; }
      const id = rpcId++;
      const timer = setTimeout(() => { pendingRpc.delete(id); reject(new Error("RPC timeout")); }, timeoutMs || 6000);
      pendingRpc.set(id, { resolve, reject, timer });
      window.parent.postMessage({ jsonrpc: "2.0", id, method, params: params || {} }, "*");
    });
  }

  function extractStructured(res) {
    if (!res || typeof res !== "object") return null;
    if (res.structuredContent && typeof res.structuredContent === "object") return res.structuredContent;
    if (Array.isArray(res.content)) {
      for (const blk of res.content) {
        if (blk && blk.type === "text" && typeof blk.text === "string") {
          try { const p = JSON.parse(blk.text); if (p && (p.progress || p.assets)) return p; } catch (_) {}
        }
      }
    }
    return null;
  }

  async function callServerTool(name, args) {
    if (!hostConnected) return null;
    const result = await sendRpc("tools/call", { name, arguments: args || {} }, 5000);
    return extractStructured(result);
  }

  async function connectToHost() {
    if (!isEmbedded) return;
    try {
      const initRes = await sendRpc(
        "ui/initialize",
        { protocolVersion: "2026-01-26", appInfo: { name: "VIBE // IDLE", version: APP_VERSION }, appCapabilities: {} },
        4000
      );
      hostConnected = true;
      if (initRes && initRes.hostContext) applyHostStyles(initRes.hostContext);
      window.parent.postMessage({ jsonrpc: "2.0", method: "ui/notifications/initialized", params: {} }, "*");
      const snap = await callServerTool("vibe_poll_state", {});
      if (snap) ingestSnapshot(snap, true);
    } catch (_) {
      hostConnected = false;
    }
  }

  // =========================================================================
  // 3. Web Audio Synth
  // =========================================================================
  let audioCtx = null;
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

  function ensureAudio() {
    if (!state.sound) return null;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch (_) { return null; }
  }

  function playStarChime(tier, combo, inAg, mode) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, (combo - 1) % PENTATONIC.length));
    const modePitch = mode === "bot" ? 0.78 : mode === "magnet" ? 0.92 : 1.05;
    const freq = PENTATONIC[idx] * (tier === "gold" ? 1.25 : tier === "surge" ? 1.0 : 0.86) * (inAg ? 1.15 : 1.0) * modePitch;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = mode === "precision" && tier !== "soft" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * (inAg ? 1.32 : 1.16), now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(mode === "bot" ? 0.04 : tier === "gold" ? 0.1 : 0.072, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.28);
  }

  function playHitSound(killed) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = killed ? "sawtooth" : "square";
    osc.frequency.setValueAtTime(killed ? 280 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(killed ? 680 : 95, now + (killed ? 0.18 : 0.08));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (killed ? 0.22 : 0.09));
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.24);
  }

  function playChord(notes, stepSec) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = "triangle";
      const t0 = now + i * stepSec;
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.09, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(t0); osc.stop(t0 + 0.4);
    });
  }

  // =========================================================================
  // 4. Unified State (Clicker + Idler + Dual-Surface)
  // =========================================================================
  function defaultIdlerState() {
    const firstTid = TRACK_DEFS.academia ? "academia" : Object.keys(TRACK_DEFS)[0] || "academia";
    const tdef = TRACK_DEFS[firstTid] || { projects: [] };
    const fp = (tdef.projects && tdef.projects[0]) || { id: "", tier: 1, nameZh: "Workshop", nameEn: "Workshop", flavorZh: "", flavorEn: "", goals: { research: 70, build: 90, verify: 80 }, rewards: { exp: 260, stars: 24, currency: 1, rep: 18 } };
    const tracks = {};
    Object.keys(TRACK_DEFS).forEach((k) => {
      const p0 = (TRACK_DEFS[k].projects && TRACK_DEFS[k].projects[0]) || { id: "" };
      tracks[k] = { projectId: p0.id, unlockedTier: 1, completedCount: 0, currency: 0, rep: 0, progress: { research: 0, build: 0, verify: 0 } };
    });
    return {
      activeTrack: firstTid,
      activeProject: { ...fp, progress: { research: 0, build: 0, verify: 0 }, overallPct: 0, neededDomain: "research" },
      tracks,
      inbox: [],
      unreadInbox: 0,
      domainCounts: { research: 0, build: 0, verify: 0 },
      recentSynergies: [],
    };
  }

  function defaultLoadoutState() {
    const starters = AGENTS_RULES.filter((r) => r.starter).map((r) => r.id);
    if (!starters.length && AGENTS_RULES.length) starters.push(AGENTS_RULES[0].id);
    const ld = {
      ownedRules: starters.slice(),
      equippedRules: starters.slice(0, 1),
      ownedMcps: [],
      equippedMcps: [],
      totals: { rules: AGENTS_RULES.length, mcps: MCPS.length, sets: MCP_SETS.length },
    };
    ld.bonuses = computeLocalLoadoutBonuses(ld);
    return ld;
  }

  const initRank = rankPairFor(1);
  const state = {
    epoch: 0, epochExpMult: 1.0, epochStarMult: 1.0, epochWorkMult: 1.0,
    level: 1, rankZh: initRank[0], rankEn: initRank[1],
    exp: 0, expNeed: expNeedFor(1), stars: 0, totalStars: 0, totalRep: 0,
    bestCombo: 0, bugsSquashed: 0, antigravityTriggers: 0,
    upgrades: { magnet: 0, refraction: 0, antigravity: 0, collector: 0 },
    upgradeStats: localUpStats({ magnet: 0, refraction: 0, antigravity: 0, collector: 0 }),
    loadout: defaultLoadoutState(),
    idler: defaultIdlerState(),
    progression: { unlocked: {}, unlockedIds: [], pendingTips: [], unseenBadges: [], previewAll: false, nextMilestone: null, mcpVisibleMaxTier: 1, nextMcpTier: { tier: 2, rep: 12 } },
    wsTab: "lab", ruleFilter: "all", mcpFilter: "all", lastForged: [],
    pendingHarvests: 0, unlockedArtifacts: [], selectedArtifactId: null, artFlipped: false,
    telemetry: { harvestsClaimed: 0, totalRealTurns: 0, modelElementTurns: {} },
    devUnlocked: !!CONTENT.devMode,
    sound: true, lang: "auto", theme: "auto", colorScheme: "auto", serverStale: false, simMode: "real",
    live: { phase: "idle", modelName: "auto", modelElement: "default", effortLabel: "Auto", spawnRateMult: 1.0, thinkingSecs: 0, lastTool: "", pulseSeq: 0 },
    lastSeenPulseSeq: -1, combo: 0, lastClickAt: 0,
    antigravityUntil: 0, antigravityCooldownUntil: 0,
    antigravityActiveMult: 2.0, antigravityActiveStarMult: 1.25, antigravityActiveSpeed: 1.45,
    overclockUntil: 0,
  };

  function activeLang() {
    if (state.lang === "zh" || state.lang === "en") return state.lang;
    return String(hostLocale || "").toLowerCase().startsWith("zh") ? "zh" : "en";
  }
  function activeColorScheme() {
    if (state.colorScheme === "light" || state.colorScheme === "dark") return state.colorScheme;
    return hostColorScheme === "light" ? "light" : "dark";
  }
  function isLightTheme() { return activeColorScheme() === "light"; }
  function hasMechanic(mid) {
    const arr = (state.loadout && state.loadout.bonuses && state.loadout.bonuses.mechanics) || [];
    return arr.includes(mid);
  }
  function t() { return I18N[activeLang()]; }

  const els = {
    shell: document.getElementById("shell"),
    pulseDot: document.getElementById("pulse-dot"),
    statusTitle: document.getElementById("status-title"),
    elemPill: document.getElementById("elem-pill"),
    effortPill: document.getElementById("effort-pill"),
    btnLab: document.getElementById("btn-lab"),
    lblLabBtn: document.getElementById("lbl-lab-btn"),
    inboxDot: document.getElementById("inbox-dot"),
    btnUpgrades: document.getElementById("btn-upgrades"),
    lblUpBtn: document.getElementById("lbl-up-btn"),
    affordDot: document.getElementById("afford-dot"),
    btnMedals: document.getElementById("btn-medals"),
    btnLang: document.getElementById("btn-lang"),
    btnSim: document.getElementById("btn-sim"),
    btnSound: document.getElementById("btn-sound"),
    upDrawer: document.getElementById("up-drawer"),
    lblUpTitle: document.getElementById("lbl-up-title"),
    upBalance: document.getElementById("up-balance"),
    staleNotice: document.getElementById("stale-notice"),
    upGrid: document.getElementById("up-grid"),
    medalDrawer: document.getElementById("medal-drawer"),
    lblMedalTitle: document.getElementById("lbl-medal-title"),
    medalProgress: document.getElementById("medal-progress"),
    epochBannerTitle: document.getElementById("epoch-banner-title"),
    epochBannerDesc: document.getElementById("epoch-banner-desc"),
    epochBonusPill: document.getElementById("epoch-bonus-pill"),
    medalGrid: document.getElementById("medal-grid"),
    lifeStats: document.getElementById("life-stats"),
    vibeTelemetryBox: document.getElementById("vibe-telemetry-box"),
    btnHideDev: document.getElementById("btn-hide-dev"),
    wsArtifactsCard: document.getElementById("ws-artifacts-card"),
    lblArtHead: document.getElementById("lbl-art-head"),
    artCountPill: document.getElementById("art-count-pill"),
    artPreview: document.getElementById("art-preview"),
    artGrid: document.getElementById("art-grid"),
    simDrawer: document.getElementById("sim-drawer"),
    simReal: document.getElementById("sim-real"),
    btnReset: document.getElementById("btn-reset"),
    sky: document.getElementById("sky"),
    skyThemeArt: document.getElementById("sky-theme-art"),
    bgStars: document.getElementById("bg-stars"),
    magnetRing: document.getElementById("magnet-ring"),
    collectorBot: document.getElementById("collector-bot"),
    agPill: document.getElementById("ag-pill"),
    agCdPill: document.getElementById("ag-cd-pill"),
    ocPill: document.getElementById("oc-pill"),
    setPill: document.getElementById("set-pill"),
    comboBadge: document.getElementById("combo-badge"),
    centerToast: document.getElementById("center-toast"),
    ascendOverlay: document.getElementById("ascend-overlay"),
    ascendIcon: document.getElementById("ascend-icon"),
    ascendTitle: document.getElementById("ascend-title"),
    ascendSub: document.getElementById("ascend-sub"),
    ascendBonus: document.getElementById("ascend-bonus"),
    skyHint: document.getElementById("sky-hint"),
    skyHintText: document.getElementById("sky-hint-text"),
    expDock: document.getElementById("exp-dock"),
    medalPill: document.getElementById("medal-pill"),
    lvBadge: document.getElementById("lv-badge"),
    rankName: document.getElementById("rank-name"),
    expNums: document.getElementById("exp-nums"),
    expTrack: document.getElementById("exp-track"),
    expFill: document.getElementById("exp-fill"),
    telemetryLine: document.getElementById("telemetry-line"),
    starCounter: document.getElementById("star-counter"),
    miniProjStrip: document.getElementById("mini-proj-strip"),
    miniProjName: document.getElementById("mini-proj-name"),
    miniProjSynergy: document.getElementById("mini-proj-synergy"),
    miniProjPct: document.getElementById("mini-proj-pct"),
    miniInboxBadge: document.getElementById("mini-inbox-badge"),
    workspaceCol: document.getElementById("workspace-col"),
    btnWsClose: document.getElementById("btn-ws-close"),
    wsTitle: document.getElementById("ws-title"),
    wsSubtitle: document.getElementById("ws-subtitle"),
    trackTabs: document.getElementById("track-tabs"),
    trackKpis: document.getElementById("track-kpis"),
    projTitle: document.getElementById("proj-title"),
    projFlavor: document.getElementById("proj-flavor"),
    projOverall: document.getElementById("proj-overall"),
    domainBars: document.getElementById("domain-bars"),
    projRewards: document.getElementById("proj-rewards"),
    lblSynergyFeed: document.getElementById("lbl-synergy-feed"),
    synergyFeed: document.getElementById("synergy-feed"),
    lblInboxHead: document.getElementById("lbl-inbox-head"),
    inboxCountPill: document.getElementById("inbox-count-pill"),
    inboxList: document.getElementById("inbox-list"),
    lblPipelineHead: document.getElementById("lbl-pipeline-head"),
    pipelineGrid: document.getElementById("pipeline-grid"),
    wsNav: document.getElementById("ws-nav"),
    lblTabLab: document.getElementById("lbl-tab-lab"),
    tabLabBadge: document.getElementById("tab-lab-badge"),
    lblTabRules: document.getElementById("lbl-tab-rules"),
    tabRulesBadge: document.getElementById("tab-rules-badge"),
    lblTabMcps: document.getElementById("lbl-tab-mcps"),
    tabMcpsBadge: document.getElementById("tab-mcps-badge"),
    wsPaneLab: document.getElementById("ws-pane-lab"),
    wsPaneRules: document.getElementById("ws-pane-rules"),
    wsPaneMcps: document.getElementById("ws-pane-mcps"),
    lblAgentsPreview: document.getElementById("lbl-agents-preview"),
    rulesSlotPill: document.getElementById("rules-slot-pill"),
    agentsCodePreview: document.getElementById("agents-code-preview"),
    loadoutBonusStrip: document.getElementById("loadout-bonus-strip"),
    lblForgeHead: document.getElementById("lbl-forge-head"),
    forgeWallet: document.getElementById("forge-wallet"),
    forgeActions: document.getElementById("forge-actions"),
    forgeResult: document.getElementById("forge-result"),
    rulesFilterBar: document.getElementById("rules-filter-bar"),
    rulesGrid: document.getElementById("rules-grid"),
    lblMcpSlots: document.getElementById("lbl-mcp-slots"),
    mcpSlotPill: document.getElementById("mcp-slot-pill"),
    mcpActiveSlots: document.getElementById("mcp-active-slots"),
    mcpActiveSets: document.getElementById("mcp-active-sets"),
    mcpWalletBar: document.getElementById("mcp-wallet-bar"),
    mcpFilterBar: document.getElementById("mcp-filter-bar"),
    mcpSetsList: document.getElementById("mcp-sets-list"),
    mcpTierTeaser: document.getElementById("mcp-tier-teaser"),
    wsInboxCard: document.getElementById("ws-inbox-card"),
    wsPipelineCard: document.getElementById("ws-pipeline-card"),
    unlockCard: document.getElementById("unlock-card"),
    unlockCardBadge: document.getElementById("unlock-card-badge"),
    unlockCardTitle: document.getElementById("unlock-card-title"),
    unlockCardTip: document.getElementById("unlock-card-tip"),
    btnUnlockCta: document.getElementById("btn-unlock-cta"),
    btnUnlockDismiss: document.getElementById("btn-unlock-dismiss"),
    btnJumpStage: document.getElementById("btn-jump-stage"),
    btnPreviewAll: document.getElementById("btn-preview-all"),
    presetPill: document.getElementById("preset-pill"),
    themeRow: document.getElementById("theme-row"),
    themeAuto: document.getElementById("theme-auto"),
    themeOff: document.getElementById("theme-off"),
    schemeRow: document.getElementById("scheme-row"),
    schemeAuto: document.getElementById("scheme-auto"),
    schemeDark: document.getElementById("scheme-dark"),
    schemeLight: document.getElementById("scheme-light"),
    themePop: document.getElementById("theme-pop"),
    popThemeAuto: document.getElementById("pop-theme-auto"),
    popThemeOff: document.getElementById("pop-theme-off"),
    popSchemeAuto: document.getElementById("pop-scheme-auto"),
    popSchemeDark: document.getElementById("pop-scheme-dark"),
    popSchemeLight: document.getElementById("pop-scheme-light"),
  };

  for (let i = 0; i < 24; i++) {
    const dot = document.createElement("div");
    dot.className = "bg-dot";
    dot.style.left = (Math.random() * 96 + 2).toFixed(1) + "%";
    dot.style.top = (Math.random() * 94 + 3).toFixed(1) + "%";
    dot.style.animationDelay = (Math.random() * 4).toFixed(2) + "s";
    dot.style.opacity = (0.14 + Math.random() * 0.45).toFixed(2);
    els.bgStars.appendChild(dot);
  }

  let toastTimer = null;
  function showBanner(text, tone) {
    els.centerToast.textContent = text;
    els.centerToast.className = "center-toast " + (tone || "") + " show";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.centerToast.classList.remove("show"), 2800);
  }

  let ascendTimer = null;
  function playAscensionCeremony(epochNum) {
    const lang = t();
    const m = medalForEpoch(epochNum) || MEDAL_TIERS[0];
    const roman = toRoman(epochNum);
    const mName = activeLang() === "zh" ? m.zh : m.en;
    els.ascendIcon.innerHTML = medalSvg(m.id, 46);
    els.ascendTitle.textContent = lang.ascendTitle(roman);
    els.ascendSub.textContent = lang.ascendSub(mName);
    els.ascendBonus.textContent = `EXP ×${(1 + epochNum * 0.3).toFixed(2)} · ✦ ×${(1 + epochNum * 0.15).toFixed(2)}`;
    els.shell.classList.add("ascend-flash");
    els.ascendOverlay.classList.add("show");
    playChord([523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98], 0.065);
    showBanner(lang.ascendBanner(roman, mName), "gold-ascend");
    clearTimeout(ascendTimer);
    ascendTimer = setTimeout(() => { els.ascendOverlay.classList.remove("show"); els.shell.classList.remove("ascend-flash"); }, 3800);
  }
  els.ascendOverlay.addEventListener("click", () => { els.ascendOverlay.classList.remove("show"); els.shell.classList.remove("ascend-flash"); });

  function isAntigravityActive() { return Date.now() < state.antigravityUntil; }
  function isAntigravityOnCooldown() { return !isAntigravityActive() && Date.now() < state.antigravityCooldownUntil; }
  function isOverclockActive() { return Date.now() < state.overclockUntil; }

  function effectiveLive() {
    if (state.simMode === "low") return { phase: "thinking", effortLabel: "Low", spawnRateMult: 1.8, lastTool: "read_file", thinkingSecs: 4.2 };
    if (state.simMode === "high") return { phase: "thinking", effortLabel: "High", spawnRateMult: 3.4, lastTool: "edit_file", thinkingSecs: 14.5 };
    if (state.simMode === "xhigh") return { phase: "thinking", effortLabel: "Extra High", spawnRateMult: 5.5, lastTool: "run_command", thinkingSecs: 28.0 };
    return state.live;
  }

  // =========================================================================
  // 5. Vector SVGs
  // =========================================================================
  let svgUid = 1;
  function medalSvg(tierId, size) {
    const s = size || 20, u = svgUid++;
    if (tierId === "singularity") return `<svg width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="mS_${u}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f472b6"/><stop offset="50%" stop-color="#a78bfa"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient></defs><circle cx="16" cy="16" r="13" fill="none" stroke="url(#mS_${u})" stroke-width="2"/><ellipse cx="16" cy="16" rx="14" ry="5.5" fill="none" stroke="#fde047" stroke-width="1.3" transform="rotate(-24 16 16)"/><circle cx="16" cy="16" r="5" fill="#0b0c0e" stroke="#f472b6" stroke-width="1.6"/></svg>`;
    if (tierId === "astral") return `<svg width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,2 28,9 28,23 16,30 4,23 4,9" fill="rgba(52,211,153,0.16)" stroke="#34d399" stroke-width="1.8"/><path d="M16 6 C17.5 13 19 14.5 26 16 C19 17.5 17.5 19 16 26 C14.5 19 13 17.5 6 16 C13 14.5 14.5 13 16 6 Z" fill="#6ee7b7"/></svg>`;
    if (tierId === "dyson") return `<svg width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" fill="none" stroke="#fbbf24" stroke-width="1.8" stroke-dasharray="5 2.5"/><circle cx="16" cy="16" r="8" fill="none" stroke="#fde047" stroke-width="1.3"/><path d="M16 7 C17.2 13 19 14.8 25 16 C19 17.2 17.2 19 16 25 C14.8 19 13 17.2 7 16 C13 14.8 14.8 13 16 7 Z" fill="#fef08a"/></svg>`;
    if (tierId === "halo") return `<svg width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="16" cy="16" rx="13" ry="6" fill="none" stroke="#a78bfa" stroke-width="1.8" transform="rotate(-22 16 16)"/><path d="M16 5 C17.3 12.5 19.5 14.7 27 16 C19.5 17.3 17.3 19.5 16 27 C14.7 19.5 12.5 17.3 5 16 C12.5 14.7 14.7 12.5 16 5 Z" fill="#ddd6fe"/></svg>`;
    if (tierId === "prism") return `<svg width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,3 28,16 16,29 4,16" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.8"/><path d="M16 8 C17 13.5 18.5 15 24 16 C18.5 17 17 18.5 16 24 C15 18.5 13.5 17 8 16 C13.5 15 15 13.5 16 8 Z" fill="#bae6fd"/></svg>`;
    return `<svg width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" fill="rgba(203,213,225,0.1)" stroke="#cbd5e1" stroke-width="1.6"/><path d="M16 6 C17.3 13 19 14.7 26 16 C19 17.3 17.3 19 16 26 C14.7 19 13 17.3 6 16 C13 14.7 14.7 13 16 6 Z" fill="#f1f5f9"/></svg>`;
  }

  function resolveActiveElement() {
    if (state.theme === "off") return "default";
    if (state.theme && state.theme !== "auto" && THEME_BY_ID[state.theme]) return state.theme;
    const liveEl = (state.live && state.live.modelElement) || "";
    if (liveEl && THEME_BY_ID[liveEl]) return liveEl;
    const low = String((state.live && state.live.modelName) || "").toLowerCase();
    for (const el of THEME_ELEMENTS) {
      if ((el.keywords || []).some((kw) => low.includes(String(kw).toLowerCase()))) return el.id;
    }
    return "default";
  }

  function buildElementThemeSvg(elemId, light) {
    if (elemId === "hydrogen") {
      if (light) {
        return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="hNeb1L" cx="24%" cy="18%" r="54%"><stop offset="0%" stop-color="#f43f5e" stop-opacity="0.14"/><stop offset="55%" stop-color="#fb7185" stop-opacity="0.04"/><stop offset="100%" stop-color="#faf7f8" stop-opacity="0"/></radialGradient>
            <radialGradient id="hNeb2L" cx="76%" cy="82%" r="50%"><stop offset="0%" stop-color="#0284c7" stop-opacity="0.11"/><stop offset="100%" stop-color="#faf7f8" stop-opacity="0"/></radialGradient>
            <radialGradient id="hMaskGL" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff" stop-opacity="1"/><stop offset="72%" stop-color="#fff" stop-opacity="0.5"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
            <mask id="hMaskL"><rect width="800" height="600" fill="url(#hMaskGL)"/></mask>
          </defs>
          <rect width="800" height="600" fill="url(#hNeb1L)"/>
          <rect width="800" height="600" fill="url(#hNeb2L)"/>
          <g mask="url(#hMaskL)">
            <circle cx="400" cy="300" r="115" fill="none" stroke="#e11d48" stroke-width="0.7" stroke-opacity="0.18" stroke-dasharray="3 6"/>
            <g class="elem-spin-cw">
              <ellipse cx="400" cy="300" rx="235" ry="96" fill="none" stroke="#e11d48" stroke-width="0.9" stroke-opacity="0.24" transform="rotate(-24 400 300)"/>
              <circle cx="614" cy="204" r="3.2" fill="#e11d48" fill-opacity="0.62"/>
            </g>
            <g class="elem-spin-ccw">
              <ellipse cx="400" cy="300" rx="215" ry="88" fill="none" stroke="#0284c7" stroke-width="0.8" stroke-opacity="0.22" transform="rotate(34 400 300)"/>
              <circle cx="222" cy="180" r="2.6" fill="#0284c7" fill-opacity="0.58"/>
            </g>
            <circle cx="400" cy="300" r="3.5" fill="#e11d48" fill-opacity="0.32" class="elem-breathe"/>
          </g>
        </svg><span class="sky-theme-wm" style="color:#be123c">01 · H · 656nm</span>`;
      }
      return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="hNeb1" cx="24%" cy="18%" r="54%"><stop offset="0%" stop-color="#fb7185" stop-opacity="0.18"/><stop offset="55%" stop-color="#f43f5e" stop-opacity="0.04"/><stop offset="100%" stop-color="#09090d" stop-opacity="0"/></radialGradient>
          <radialGradient id="hNeb2" cx="76%" cy="82%" r="50%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.13"/><stop offset="100%" stop-color="#09090d" stop-opacity="0"/></radialGradient>
          <radialGradient id="hMaskG" cx="50%" cy="50%" r="48%"><stop offset="0%" stop-color="#fff" stop-opacity="1"/><stop offset="72%" stop-color="#fff" stop-opacity="0.45"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
          <mask id="hMask"><rect width="800" height="600" fill="url(#hMaskG)"/></mask>
        </defs>
        <rect width="800" height="600" fill="url(#hNeb1)"/>
        <rect width="800" height="600" fill="url(#hNeb2)"/>
        <g mask="url(#hMask)">
          <circle cx="400" cy="300" r="115" fill="none" stroke="#fda4af" stroke-width="0.6" stroke-opacity="0.14" stroke-dasharray="3 6"/>
          <g class="elem-spin-cw">
            <ellipse cx="400" cy="300" rx="235" ry="96" fill="none" stroke="#fb7185" stroke-width="0.75" stroke-opacity="0.2" transform="rotate(-24 400 300)"/>
            <circle cx="614" cy="204" r="3" fill="#fda4af" fill-opacity="0.65"/>
          </g>
          <g class="elem-spin-ccw">
            <ellipse cx="400" cy="300" rx="215" ry="88" fill="none" stroke="#38bdf8" stroke-width="0.65" stroke-opacity="0.16" transform="rotate(34 400 300)"/>
            <circle cx="222" cy="180" r="2.2" fill="#7dd3fc" fill-opacity="0.55"/>
          </g>
          <circle cx="400" cy="300" r="3.5" fill="#fb7185" fill-opacity="0.32" class="elem-breathe"/>
        </g>
      </svg><span class="sky-theme-wm" style="color:#fda4af">01 · H · 656nm</span>`;
    }
    if (elemId === "helium") {
      if (light) {
        return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="heSunL" cx="50%" cy="-2%" r="72%"><stop offset="0%" stop-color="#f59e0b" stop-opacity="0.2"/><stop offset="40%" stop-color="#fbbf24" stop-opacity="0.08"/><stop offset="100%" stop-color="#fbf9f3" stop-opacity="0"/></radialGradient>
            <radialGradient id="heArcFadeL" cx="50%" cy="14%" r="82%"><stop offset="0%" stop-color="#fff" stop-opacity="0.98"/><stop offset="68%" stop-color="#fff" stop-opacity="0.52"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
            <mask id="heMaskL"><rect width="800" height="600" fill="url(#heArcFadeL)"/></mask>
          </defs>
          <rect width="800" height="600" fill="url(#heSunL)"/>
          <g mask="url(#heMaskL)" class="elem-breathe">
            <circle cx="400" cy="-20" r="155" fill="none" stroke="#d97706" stroke-width="1.05" stroke-opacity="0.36"/>
            <circle cx="400" cy="-20" r="245" fill="none" stroke="#b45309" stroke-width="0.95" stroke-opacity="0.28" stroke-dasharray="3 9"/>
            <circle cx="400" cy="-20" r="340" fill="none" stroke="#d97706" stroke-width="0.85" stroke-opacity="0.24"/>
            <circle cx="400" cy="-20" r="440" fill="none" stroke="#b45309" stroke-width="0.7" stroke-opacity="0.18" stroke-dasharray="2 12"/>
            <line x1="400" y1="0" x2="400" y2="335" stroke="#b45309" stroke-width="0.7" stroke-opacity="0.2"/>
            <line x1="280" y1="0" x2="170" y2="295" stroke="#d97706" stroke-width="0.65" stroke-opacity="0.18"/>
            <line x1="520" y1="0" x2="630" y2="295" stroke="#d97706" stroke-width="0.65" stroke-opacity="0.18"/>
            <circle cx="227" cy="153" r="3" fill="#d97706" fill-opacity="0.7"/>
            <circle cx="640" cy="220" r="2.6" fill="#b45309" fill-opacity="0.6"/>
          </g>
        </svg><span class="sky-theme-wm" style="color:#92400e">02 · He · 587nm</span>`;
      }
      return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="heSun" cx="50%" cy="-2%" r="72%"><stop offset="0%" stop-color="#fde047" stop-opacity="0.24"/><stop offset="36%" stop-color="#f59e0b" stop-opacity="0.11"/><stop offset="72%" stop-color="#d97706" stop-opacity="0.03"/><stop offset="100%" stop-color="#0b0a08" stop-opacity="0"/></radialGradient>
          <radialGradient id="heArcFade" cx="50%" cy="14%" r="82%"><stop offset="0%" stop-color="#fff" stop-opacity="0.98"/><stop offset="68%" stop-color="#fff" stop-opacity="0.52"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
          <mask id="heMask"><rect width="800" height="600" fill="url(#heArcFade)"/></mask>
        </defs>
        <rect width="800" height="600" fill="url(#heSun)"/>
        <g mask="url(#heMask)" class="elem-breathe">
          <circle cx="400" cy="-20" r="155" fill="none" stroke="#fef08a" stroke-width="0.9" stroke-opacity="0.3"/>
          <circle cx="400" cy="-20" r="245" fill="none" stroke="#fbbf24" stroke-width="0.85" stroke-opacity="0.24" stroke-dasharray="3 9"/>
          <circle cx="400" cy="-20" r="340" fill="none" stroke="#f59e0b" stroke-width="0.75" stroke-opacity="0.2"/>
          <circle cx="400" cy="-20" r="440" fill="none" stroke="#fde68a" stroke-width="0.65" stroke-opacity="0.14" stroke-dasharray="2 12"/>
          <line x1="400" y1="0" x2="400" y2="335" stroke="#fde68a" stroke-width="0.6" stroke-opacity="0.15"/>
          <line x1="280" y1="0" x2="170" y2="295" stroke="#fbbf24" stroke-width="0.55" stroke-opacity="0.13"/>
          <line x1="520" y1="0" x2="630" y2="295" stroke="#fbbf24" stroke-width="0.55" stroke-opacity="0.13"/>
          <circle cx="227" cy="153" r="2.6" fill="#fde047" fill-opacity="0.62"/>
          <circle cx="640" cy="220" r="2.2" fill="#fbbf24" fill-opacity="0.52"/>
        </g>
      </svg><span class="sky-theme-wm" style="color:#fde68a">02 · He · 587nm</span>`;
    }
    if (elemId === "carbon") {
      if (light) {
        return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="cHexL" width="56" height="97" patternUnits="userSpaceOnUse">
              <path d="M28 0 L56 16.2 L56 48.5 L28 64.7 L0 48.5 L0 16.2 Z M28 64.7 L28 97 M0 48.5 L-28 64.7 M56 48.5 L84 64.7" fill="none" stroke="#059669" stroke-width="0.9" stroke-opacity="0.28"/>
              <circle cx="28" cy="0" r="1.6" fill="#047857" fill-opacity="0.4"/>
              <circle cx="56" cy="16.2" r="1.3" fill="#64748b" fill-opacity="0.34"/>
              <circle cx="28" cy="64.7" r="1.6" fill="#047857" fill-opacity="0.4"/>
            </pattern>
            <radialGradient id="cGlowL" cx="50%" cy="48%" r="54%"><stop offset="0%" stop-color="#10b981" stop-opacity="0.11"/><stop offset="65%" stop-color="#0f766e" stop-opacity="0.02"/><stop offset="100%" stop-color="#f5faf8" stop-opacity="0"/></radialGradient>
            <radialGradient id="cMaskGL" cx="50%" cy="48%" r="48%"><stop offset="0%" stop-color="#fff" stop-opacity="0.92"/><stop offset="62%" stop-color="#fff" stop-opacity="0.35"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
            <mask id="cMaskL"><rect width="800" height="600" fill="url(#cMaskGL)"/></mask>
          </defs>
          <rect width="800" height="600" fill="url(#cGlowL)"/>
          <rect width="800" height="600" fill="url(#cHexL)" mask="url(#cMaskL)" class="elem-breathe"/>
        </svg><span class="sky-theme-wm" style="color:#047857">06 · C · sp²</span>`;
      }
      return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="cHex" width="56" height="97" patternUnits="userSpaceOnUse">
            <path d="M28 0 L56 16.2 L56 48.5 L28 64.7 L0 48.5 L0 16.2 Z M28 64.7 L28 97 M0 48.5 L-28 64.7 M56 48.5 L84 64.7" fill="none" stroke="#34d399" stroke-width="0.7" stroke-opacity="0.2"/>
            <circle cx="28" cy="0" r="1.4" fill="#6ee7b7" fill-opacity="0.28"/>
            <circle cx="56" cy="16.2" r="1.2" fill="#94a3b8" fill-opacity="0.24"/>
            <circle cx="28" cy="64.7" r="1.4" fill="#6ee7b7" fill-opacity="0.28"/>
          </pattern>
          <radialGradient id="cGlow" cx="50%" cy="48%" r="54%"><stop offset="0%" stop-color="#10b981" stop-opacity="0.14"/><stop offset="65%" stop-color="#0f172a" stop-opacity="0.03"/><stop offset="100%" stop-color="#090c0c" stop-opacity="0"/></radialGradient>
          <radialGradient id="cMaskG" cx="50%" cy="48%" r="48%"><stop offset="0%" stop-color="#fff" stop-opacity="0.88"/><stop offset="62%" stop-color="#fff" stop-opacity="0.32"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
          <mask id="cMask"><rect width="800" height="600" fill="url(#cMaskG)"/></mask>
        </defs>
        <rect width="800" height="600" fill="url(#cGlow)"/>
        <rect width="800" height="600" fill="url(#cHex)" mask="url(#cMask)" class="elem-breathe"/>
      </svg><span class="sky-theme-wm" style="color:#6ee7b7">06 · C · sp²</span>`;
    }
    if (elemId === "argon") {
      if (light) {
        return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="arCurtainL" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#6366f1" stop-opacity="0.16"/>
              <stop offset="50%" stop-color="#0ea5e9" stop-opacity="0.09"/>
              <stop offset="100%" stop-color="#4f46e5" stop-opacity="0"/>
            </linearGradient>
            <linearGradient id="arRayL" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#4338ca" stop-opacity="0.26"/>
              <stop offset="65%" stop-color="#0284c7" stop-opacity="0.08"/>
              <stop offset="100%" stop-color="#f5f7fc" stop-opacity="0"/>
            </linearGradient>
            <filter id="arBlurL"><feGaussianBlur stdDeviation="24"/></filter>
          </defs>
          <path d="M-40 160 C 160 60, 360 220, 560 95 C 670 30, 760 80, 860 40 L 860 290 C 660 240, 440 340, 220 260 C 110 220, 20 280, -40 250 Z" fill="url(#arCurtainL)" filter="url(#arBlurL)" class="elem-drift"/>
          <g opacity="0.72" class="elem-breathe">
            <rect x="148" y="0" width="1.2" height="340" fill="url(#arRayL)"/>
            <rect x="286" y="0" width="0.9" height="280" fill="url(#arRayL)"/>
            <rect x="462" y="0" width="1.5" height="390" fill="url(#arRayL)"/>
            <rect x="594" y="0" width="1" height="310" fill="url(#arRayL)"/>
            <rect x="682" y="0" width="0.9" height="250" fill="url(#arRayL)"/>
          </g>
        </svg><span class="sky-theme-wm" style="color:#4338ca">18 · Ar · 420nm</span>`;
      }
      return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="arCurtain" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#818cf8" stop-opacity="0.2"/>
            <stop offset="50%" stop-color="#38bdf8" stop-opacity="0.1"/>
            <stop offset="100%" stop-color="#6366f1" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="arRay" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#a5b4fc" stop-opacity="0.28"/>
            <stop offset="65%" stop-color="#38bdf8" stop-opacity="0.07"/>
            <stop offset="100%" stop-color="#080a11" stop-opacity="0"/>
          </linearGradient>
          <filter id="arBlur"><feGaussianBlur stdDeviation="24"/></filter>
        </defs>
        <path d="M-40 160 C 160 60, 360 220, 560 95 C 670 30, 760 80, 860 40 L 860 290 C 660 240, 440 340, 220 260 C 110 220, 20 280, -40 250 Z" fill="url(#arCurtain)" filter="url(#arBlur)" class="elem-drift"/>
        <g opacity="0.65" class="elem-breathe">
          <rect x="148" y="0" width="1.2" height="340" fill="url(#arRay)"/>
          <rect x="286" y="0" width="0.8" height="280" fill="url(#arRay)"/>
          <rect x="462" y="0" width="1.5" height="390" fill="url(#arRay)"/>
          <rect x="594" y="0" width="1" height="310" fill="url(#arRay)"/>
          <rect x="682" y="0" width="0.8" height="250" fill="url(#arRay)"/>
        </g>
      </svg><span class="sky-theme-wm" style="color:#a5b4fc">18 · Ar · 420nm</span>`;
    }
    if (elemId === "neon") {
      if (light) {
        return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="neHorizL" cx="50%" cy="98%" r="76%">
              <stop offset="0%" stop-color="#ea580c" stop-opacity="0.18"/>
              <stop offset="40%" stop-color="#e11d48" stop-opacity="0.08"/>
              <stop offset="100%" stop-color="#fcf7f5" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="neTopGlowL" cx="78%" cy="10%" r="48%">
              <stop offset="0%" stop-color="#f43f5e" stop-opacity="0.09"/>
              <stop offset="100%" stop-color="#fcf7f5" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="neLineL" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#ea580c" stop-opacity="0"/>
              <stop offset="22%" stop-color="#ea580c" stop-opacity="0.24"/>
              <stop offset="50%" stop-color="#e11d48" stop-opacity="0.34"/>
              <stop offset="78%" stop-color="#ea580c" stop-opacity="0.24"/>
              <stop offset="100%" stop-color="#ea580c" stop-opacity="0"/>
            </linearGradient>
            <radialGradient id="neMaskGL" cx="50%" cy="76%" r="68%"><stop offset="0%" stop-color="#fff" stop-opacity="1"/><stop offset="68%" stop-color="#fff" stop-opacity="0.48"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
            <mask id="neMaskL"><rect width="800" height="600" fill="url(#neMaskGL)"/></mask>
          </defs>
          <rect width="800" height="600" fill="url(#neHorizL)"/>
          <rect width="800" height="600" fill="url(#neTopGlowL)"/>
          <g mask="url(#neMaskL)" class="elem-breathe">
            <ellipse cx="400" cy="625" rx="540" ry="365" fill="none" stroke="#ea580c" stroke-width="0.95" stroke-opacity="0.26"/>
            <ellipse cx="400" cy="625" rx="430" ry="278" fill="none" stroke="#e11d48" stroke-width="0.8" stroke-opacity="0.22"/>
            <ellipse cx="400" cy="625" rx="320" ry="196" fill="none" stroke="#c2410c" stroke-width="0.75" stroke-opacity="0.2" stroke-dasharray="4 7"/>
            <rect x="65" y="346" width="670" height="1" fill="url(#neLineL)"/>
            <rect x="125" y="428" width="550" height="0.9" fill="url(#neLineL)" opacity="0.82"/>
            <circle cx="178" cy="346" r="2.6" fill="#ea580c" fill-opacity="0.65"/>
            <circle cx="622" cy="346" r="2.4" fill="#e11d48" fill-opacity="0.6"/>
            <circle cx="400" cy="260" r="2.8" fill="#c2410c" fill-opacity="0.58"/>
          </g>
        </svg><span class="sky-theme-wm" style="color:#c2410c">10 · Ne · 640nm</span>`;
      }
      return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="neHoriz" cx="50%" cy="98%" r="76%">
            <stop offset="0%" stop-color="#fb923c" stop-opacity="0.26"/>
            <stop offset="38%" stop-color="#f43f5e" stop-opacity="0.12"/>
            <stop offset="72%" stop-color="#9f1239" stop-opacity="0.035"/>
            <stop offset="100%" stop-color="#0c0909" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="neTopGlow" cx="78%" cy="10%" r="48%">
            <stop offset="0%" stop-color="#fb7185" stop-opacity="0.11"/>
            <stop offset="100%" stop-color="#0c0909" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="neLine" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#fb923c" stop-opacity="0"/>
            <stop offset="22%" stop-color="#fb923c" stop-opacity="0.24"/>
            <stop offset="50%" stop-color="#fda4af" stop-opacity="0.38"/>
            <stop offset="78%" stop-color="#fb923c" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="#fb923c" stop-opacity="0"/>
          </linearGradient>
          <radialGradient id="neMaskG" cx="50%" cy="76%" r="68%"><stop offset="0%" stop-color="#fff" stop-opacity="1"/><stop offset="68%" stop-color="#fff" stop-opacity="0.48"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
          <mask id="neMask"><rect width="800" height="600" fill="url(#neMaskG)"/></mask>
        </defs>
        <rect width="800" height="600" fill="url(#neHoriz)"/>
        <rect width="800" height="600" fill="url(#neTopGlow)"/>
        <g mask="url(#neMask)" class="elem-breathe">
          <ellipse cx="400" cy="625" rx="540" ry="365" fill="none" stroke="#fb923c" stroke-width="0.85" stroke-opacity="0.28"/>
          <ellipse cx="400" cy="625" rx="430" ry="278" fill="none" stroke="#fda4af" stroke-width="0.75" stroke-opacity="0.23"/>
          <ellipse cx="400" cy="625" rx="320" ry="196" fill="none" stroke="#fb923c" stroke-width="0.7" stroke-opacity="0.22" stroke-dasharray="4 7"/>
          <rect x="65" y="346" width="670" height="0.9" fill="url(#neLine)"/>
          <rect x="125" y="428" width="550" height="0.85" fill="url(#neLine)" opacity="0.82"/>
          <circle cx="178" cy="346" r="2.4" fill="#fb923c" fill-opacity="0.65"/>
          <circle cx="622" cy="346" r="2.2" fill="#fda4af" fill-opacity="0.6"/>
          <circle cx="400" cy="260" r="2.6" fill="#fdba74" fill-opacity="0.55"/>
        </g>
      </svg><span class="sky-theme-wm" style="color:#fdba74">10 · Ne · 640nm</span>`;
    }
    return "";
  }

  let lastAppliedThemeKey = "";
  let lastAppliedScheme = "";
  function renderElementTheme() {
    const elemId = resolveActiveElement();
    const scheme = activeColorScheme();
    const light = scheme === "light";
    const zh = activeLang() === "zh";

    if (scheme !== lastAppliedScheme) {
      lastAppliedScheme = scheme;
      document.documentElement.dataset.colorScheme = scheme;
      if (typeof refreshFloatingItemSvgs === "function") refreshFloatingItemSvgs();
    }

    const key = `${elemId}|${state.theme}|${state.colorScheme}|${scheme}|${zh}`;
    if (key === lastAppliedThemeKey) return;
    lastAppliedThemeKey = key;

    ["hydrogen", "helium", "carbon", "argon", "neon"].forEach((id) => {
      els.shell.classList.toggle(`theme-${id}`, elemId === id);
    });
    els.skyThemeArt.innerHTML = buildElementThemeSvg(elemId, light);

    const def = THEME_BY_ID[elemId];
    const defaultDot = light ? "rgba(71, 85, 105, 0.24)" : "rgba(255, 255, 255, 0.35)";
    if (def) {
      const col = (light && def.lightAccent) || def.accent;
      els.elemPill.textContent = def.symbol;
      els.elemPill.style.color = col;
      els.elemPill.style.borderColor = col + (light ? "55" : "66");
      els.elemPill.style.background = col + (light ? "14" : "18");
      els.elemPill.title = `${zh ? def.nameZh : def.nameEn} · ${zh ? "点击切换主题/明暗" : "Click to switch theme"}`;
      els.bgStars.querySelectorAll(".bg-dot").forEach((d) => { d.style.background = (light ? def.lightDotColor : def.dotColor) || defaultDot; });
    } else {
      els.elemPill.textContent = "◎";
      els.elemPill.style.color = "";
      els.elemPill.style.borderColor = "";
      els.elemPill.style.background = "";
      els.elemPill.title = zh ? "点击切换元素主题 / 明暗模式" : "Click to switch elemental theme / appearance";
      els.bgStars.querySelectorAll(".bg-dot").forEach((d) => { d.style.background = defaultDot; });
    }

    const elemBtnLabels = {
      hydrogen: zh ? "H 氢" : "H",
      helium: zh ? "He 氦" : "He",
      carbon: zh ? "C 碳" : "C",
      argon: zh ? "Ar 氩" : "Ar",
      neon: zh ? "Ne 氖" : "Ne",
    };
    document.querySelectorAll("[data-theme]").forEach((b) => {
      const th = b.dataset.theme;
      b.classList.toggle("active", th === state.theme);
      if (elemBtnLabels[th]) {
        b.textContent = elemBtnLabels[th];
        const tdef = THEME_BY_ID[th];
        if (tdef) b.title = zh ? `${tdef.symbol} · ${tdef.nameZh}` : `${tdef.symbol} · ${tdef.nameEn}`;
      }
    });
    document.querySelectorAll("[data-scheme]").forEach((b) => {
      b.classList.toggle("active", b.dataset.scheme === state.colorScheme);
    });
    document.documentElement.lang = zh ? "zh-CN" : "en";
    if (els.themeAuto) els.themeAuto.textContent = zh ? "🎨 自动" : "🎨 Auto";
    if (els.themeOff) els.themeOff.textContent = zh ? "关" : "Off";
    if (els.popThemeAuto) els.popThemeAuto.textContent = zh ? "🎨 自动" : "🎨 Auto";
    if (els.popThemeOff) els.popThemeOff.textContent = zh ? "关" : "Off";
    if (els.schemeAuto) els.schemeAuto.textContent = zh ? "🌗 自动" : "🌗 Auto";
    if (els.schemeDark) els.schemeDark.textContent = zh ? "🌙 暗色" : "🌙 Dark";
    if (els.schemeLight) els.schemeLight.textContent = zh ? "☀️ 浅色" : "☀️ Light";
    if (els.popSchemeAuto) els.popSchemeAuto.textContent = zh ? "🌗 跟随宿主" : "🌗 Host";
    if (els.popSchemeDark) els.popSchemeDark.textContent = zh ? "🌙 暗色" : "🌙 Dark";
    if (els.popSchemeLight) els.popSchemeLight.textContent = zh ? "☀️ 浅色" : "☀️ Light";
    if (typeof refreshFloatingItemLabels === "function") refreshFloatingItemLabels();
  }

  function starSvgMarkup(tier) {
    const u = svgUid++;
    const light = isLightTheme();
    if (tier === "gemini") {
      return `<svg class="star-svg" viewBox="0 0 64 64" aria-hidden="true"><defs><clipPath id="gemF_${u}"><path d="M32 6 C34.5 22 42 29.5 58 32 C42 34.5 34.5 42 32 58 C29.5 42 22 34.5 6 32 C22 29.5 29.5 22 32 6 Z"/></clipPath><radialGradient id="gfB_${u}" cx="50%" cy="10%" r="54%"><stop offset="0%" stop-color="#4285f4"/><stop offset="52%" stop-color="#4285f4" stop-opacity="0.85"/><stop offset="100%" stop-color="#4285f4" stop-opacity="0"/></radialGradient><radialGradient id="gfR_${u}" cx="10%" cy="50%" r="54%"><stop offset="0%" stop-color="#ea4335"/><stop offset="52%" stop-color="#ea4335" stop-opacity="0.85"/><stop offset="100%" stop-color="#ea4335" stop-opacity="0"/></radialGradient><radialGradient id="gfY_${u}" cx="50%" cy="90%" r="54%"><stop offset="0%" stop-color="#fbbc05"/><stop offset="52%" stop-color="#fbbc05" stop-opacity="0.88"/><stop offset="100%" stop-color="#fbbc05" stop-opacity="0"/></radialGradient><radialGradient id="gfG_${u}" cx="90%" cy="50%" r="54%"><stop offset="0%" stop-color="#34a853"/><stop offset="52%" stop-color="#34a853" stop-opacity="0.85"/><stop offset="100%" stop-color="#34a853" stop-opacity="0"/></radialGradient></defs><g clip-path="url(#gemF_${u})"><rect width="64" height="64" fill="#ffffff"/><rect width="64" height="64" fill="url(#gfB_${u})"/><rect width="64" height="64" fill="url(#gfR_${u})"/><rect width="64" height="64" fill="url(#gfY_${u})"/><rect width="64" height="64" fill="url(#gfG_${u})"/><circle cx="32" cy="32" r="7" fill="#ffffff" fill-opacity="0.7"/></g></svg>`;
    }
    if (tier === "gold") {
      if (light) return `<svg class="star-svg" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="gGL_${u}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fbbf24" stop-opacity="0.45"/><stop offset="58%" stop-color="#f59e0b" stop-opacity="0.16"/><stop offset="100%" stop-color="#d97706" stop-opacity="0"/></radialGradient><linearGradient id="gCL_${u}" x1="15%" y1="10%" x2="85%" y2="90%"><stop offset="0%" stop-color="#fef08a"/><stop offset="38%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs><circle cx="32" cy="32" r="28" fill="url(#gGL_${u})"/><path d="M32 6 C34 22 42 30 58 32 C42 34 34 42 32 58 C30 42 22 34 6 32 C22 30 30 22 32 6 Z" fill="url(#gCL_${u})" stroke="#92400e" stroke-width="0.9" stroke-opacity="0.38"/><circle cx="32" cy="32" r="4.5" fill="#fffbeb" fill-opacity="0.95"/></svg>`;
      return `<svg class="star-svg" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="gG_${u}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fef9c3" stop-opacity="0.95"/><stop offset="50%" stop-color="#fbbf24" stop-opacity="0.35"/><stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/></radialGradient><linearGradient id="gC_${u}" x1="15%" y1="10%" x2="85%" y2="90%"><stop offset="0%" stop-color="#fff"/><stop offset="45%" stop-color="#fde047"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs><circle cx="32" cy="32" r="28" fill="url(#gG_${u})"/><path d="M32 6 C34 22 42 30 58 32 C42 34 34 42 32 58 C30 42 22 34 6 32 C22 30 30 22 32 6 Z" fill="url(#gC_${u})"/><circle cx="32" cy="32" r="4.5" fill="#fff" fill-opacity="0.92"/></svg>`;
    }
    if (tier === "surge") {
      if (light) return `<svg class="star-svg" viewBox="0 0 56 56" aria-hidden="true"><defs><radialGradient id="bGL_${u}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.42"/><stop offset="58%" stop-color="#0284c7" stop-opacity="0.14"/><stop offset="100%" stop-color="#2563eb" stop-opacity="0"/></radialGradient><linearGradient id="bCL_${u}" x1="15%" y1="10%" x2="85%" y2="90%"><stop offset="0%" stop-color="#bae6fd"/><stop offset="42%" stop-color="#0284c7"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs><circle cx="28" cy="28" r="24" fill="url(#bGL_${u})"/><path d="M28 6 C29.8 19.5 36.5 26.2 50 28 C36.5 29.8 29.8 36.5 28 50 C26.2 36.5 19.5 29.8 6 28 C19.5 26.2 26.2 19.5 28 6 Z" fill="url(#bCL_${u})" stroke="#1e40af" stroke-width="0.7" stroke-opacity="0.3"/><circle cx="28" cy="28" r="3.4" fill="#f0f9ff" fill-opacity="0.9"/></svg>`;
      return `<svg class="star-svg" viewBox="0 0 56 56" aria-hidden="true"><defs><radialGradient id="bG_${u}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.85"/><stop offset="55%" stop-color="#38bdf8" stop-opacity="0.26"/><stop offset="100%" stop-color="#5b8cff" stop-opacity="0"/></radialGradient><linearGradient id="bC_${u}" x1="15%" y1="10%" x2="85%" y2="90%"><stop offset="0%" stop-color="#fff"/><stop offset="50%" stop-color="#7dd3fc"/><stop offset="100%" stop-color="#5b8cff"/></linearGradient></defs><circle cx="28" cy="28" r="24" fill="url(#bG_${u})"/><path d="M28 6 C29.8 19.5 36.5 26.2 50 28 C36.5 29.8 29.8 36.5 28 50 C26.2 36.5 19.5 29.8 6 28 C19.5 26.2 26.2 19.5 28 6 Z" fill="url(#bC_${u})"/></svg>`;
    }
    if (light) return `<svg class="star-svg" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="sGL_${u}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#64748b" stop-opacity="0.28"/><stop offset="65%" stop-color="#94a3b8" stop-opacity="0.08"/><stop offset="100%" stop-color="#94a3b8" stop-opacity="0"/></radialGradient><linearGradient id="sCL_${u}" x1="15%" y1="10%" x2="85%" y2="90%"><stop offset="0%" stop-color="#64748b"/><stop offset="55%" stop-color="#334155"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><circle cx="24" cy="24" r="20" fill="url(#sGL_${u})"/><path d="M24 6 C25.4 17 31 22.6 42 24 C31 25.4 25.4 31 24 42 C22.6 31 17 25.4 6 24 C17 22.6 22.6 17 24 6 Z" fill="url(#sCL_${u})"/><circle cx="24" cy="24" r="2.6" fill="#f8fafc" fill-opacity="0.88"/></svg>`;
    return `<svg class="star-svg" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="sG_${u}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#f8fafc" stop-opacity="0.65"/><stop offset="65%" stop-color="#94a3b8" stop-opacity="0.16"/><stop offset="100%" stop-color="#94a3b8" stop-opacity="0"/></radialGradient></defs><circle cx="24" cy="24" r="20" fill="url(#sG_${u})"/><path d="M24 6 C25.4 17 31 22.6 42 24 C31 25.4 25.4 31 24 42 C22.6 31 17 25.4 6 24 C17 22.6 22.6 17 24 6 Z" fill="#e2e8f0"/></svg>`;
  }

  function specialSvgMarkup(kind) {
    const u = svgUid++;
    const light = isLightTheme();
    if (kind === "bug") {
      if (light) return `<svg class="star-svg" viewBox="0 0 56 56" aria-hidden="true"><defs><radialGradient id="bugGL_${u}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#f43f5e" stop-opacity="0.32"/><stop offset="100%" stop-color="#e11d48" stop-opacity="0"/></radialGradient></defs><circle cx="28" cy="28" r="25" fill="url(#bugGL_${u})"/><polygon points="28,8 44,19 40,42 28,48 16,42 12,19" fill="#fff1f2" stroke="#e11d48" stroke-width="2.2"/><circle cx="22" cy="25" r="3" fill="#be123c"/><circle cx="34" cy="25" r="3" fill="#be123c"/><path d="M20 35 L28 31 L36 35" fill="none" stroke="#e11d48" stroke-width="2" stroke-linecap="round"/></svg>`;
      return `<svg class="star-svg" viewBox="0 0 56 56" aria-hidden="true"><defs><radialGradient id="bugG_${u}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fb7185" stop-opacity="0.55"/><stop offset="100%" stop-color="#e11d48" stop-opacity="0"/></radialGradient></defs><circle cx="28" cy="28" r="25" fill="url(#bugG_${u})"/><polygon points="28,8 44,19 40,42 28,48 16,42 12,19" fill="#2a0f18" stroke="#fb7185" stroke-width="2"/><circle cx="22" cy="25" r="3" fill="#fda4af"/><circle cx="34" cy="25" r="3" fill="#fda4af"/><path d="M20 35 L28 31 L36 35" fill="none" stroke="#fb7185" stroke-width="2" stroke-linecap="round"/></svg>`;
    }
    if (kind === "overclock") {
      if (light) return `<svg class="star-svg" viewBox="0 0 56 56" aria-hidden="true"><defs><radialGradient id="ocGL_${u}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.35"/><stop offset="100%" stop-color="#0284c7" stop-opacity="0"/></radialGradient></defs><circle cx="28" cy="28" r="25" fill="url(#ocGL_${u})"/><polygon points="28,6 48,28 28,50 8,28" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/><path d="M29 14 L20 30 H28 L25 43 L37 26 H29 Z" fill="#d97706"/></svg>`;
      return `<svg class="star-svg" viewBox="0 0 56 56" aria-hidden="true"><defs><radialGradient id="ocG_${u}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.65"/><stop offset="100%" stop-color="#0284c7" stop-opacity="0"/></radialGradient></defs><circle cx="28" cy="28" r="25" fill="url(#ocG_${u})"/><polygon points="28,6 48,28 28,50 8,28" fill="#0d1e2e" stroke="#38bdf8" stroke-width="2"/><path d="M29 14 L20 30 H28 L25 43 L37 26 H29 Z" fill="#fde047"/></svg>`;
    }
    // Persistent 4-Color Gemini Prismatic Harvest Beacon (4 distinct vivid tips: Blue/Red/Gold/Green meeting in pearl core)
    const auraOp = light ? "0.18" : "0.32";
    const ringOp = light ? "0.42" : "0.34";
    const ringCol1 = light ? "#2563eb" : "#93c5fd";
    const ringCol2 = light ? "#d97706" : "#fde68a";
    const strokeRim = light ? "rgba(15,23,42,0.14)" : "rgba(255,255,255,0.45)";
    return `<svg class="star-svg" viewBox="0 0 96 96" aria-hidden="true">
      <defs>
        <clipPath id="hvClip_${u}">
          <path d="M48 14 C51.6 34.8 61.2 44.4 82 48 C61.2 51.6 51.6 61.2 48 82 C44.4 61.2 34.8 51.6 14 48 C34.8 44.4 44.4 34.8 48 14 Z"/>
        </clipPath>
        <radialGradient id="hvAuraB_${u}" cx="50%" cy="28%" r="36%"><stop offset="0%" stop-color="#4285f4" stop-opacity="${auraOp}"/><stop offset="100%" stop-color="#4285f4" stop-opacity="0"/></radialGradient>
        <radialGradient id="hvAuraR_${u}" cx="28%" cy="50%" r="36%"><stop offset="0%" stop-color="#ea4335" stop-opacity="${auraOp}"/><stop offset="100%" stop-color="#ea4335" stop-opacity="0"/></radialGradient>
        <radialGradient id="hvAuraY_${u}" cx="50%" cy="72%" r="36%"><stop offset="0%" stop-color="#fbbc05" stop-opacity="${auraOp}"/><stop offset="100%" stop-color="#fbbc05" stop-opacity="0"/></radialGradient>
        <radialGradient id="hvAuraG_${u}" cx="72%" cy="50%" r="36%"><stop offset="0%" stop-color="#34a853" stop-opacity="${auraOp}"/><stop offset="100%" stop-color="#34a853" stop-opacity="0"/></radialGradient>
        <radialGradient id="hvTipB_${u}" cx="50%" cy="14%" r="48%"><stop offset="0%" stop-color="#4285f4"/><stop offset="48%" stop-color="#4285f4" stop-opacity="0.92"/><stop offset="100%" stop-color="#4285f4" stop-opacity="0"/></radialGradient>
        <radialGradient id="hvTipR_${u}" cx="14%" cy="50%" r="48%"><stop offset="0%" stop-color="#ea4335"/><stop offset="48%" stop-color="#ea4335" stop-opacity="0.92"/><stop offset="100%" stop-color="#ea4335" stop-opacity="0"/></radialGradient>
        <radialGradient id="hvTipY_${u}" cx="50%" cy="86%" r="48%"><stop offset="0%" stop-color="#fbbc05"/><stop offset="50%" stop-color="#fbbc05" stop-opacity="0.94"/><stop offset="100%" stop-color="#fbbc05" stop-opacity="0"/></radialGradient>
        <radialGradient id="hvTipG_${u}" cx="86%" cy="50%" r="48%"><stop offset="0%" stop-color="#34a853"/><stop offset="48%" stop-color="#34a853" stop-opacity="0.92"/><stop offset="100%" stop-color="#34a853" stop-opacity="0"/></radialGradient>
        <radialGradient id="hvCore_${u}" cx="50%" cy="50%" r="22%"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.96"/><stop offset="55%" stop-color="#ffffff" stop-opacity="0.38"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill="url(#hvAuraB_${u})"/>
      <circle cx="48" cy="48" r="46" fill="url(#hvAuraR_${u})"/>
      <circle cx="48" cy="48" r="46" fill="url(#hvAuraY_${u})"/>
      <circle cx="48" cy="48" r="46" fill="url(#hvAuraG_${u})"/>
      <g class="harvest-ring-cw">
        <circle cx="48" cy="48" r="40" fill="none" stroke="${ringCol1}" stroke-width="0.9" stroke-opacity="${ringOp}" stroke-dasharray="3 6"/>
        <circle cx="48" cy="8" r="2.5" fill="#4285f4"/>
        <circle cx="88" cy="48" r="2.3" fill="#34a853"/>
        <circle cx="48" cy="88" r="2.5" fill="#fbbc05"/>
        <circle cx="8" cy="48" r="2.3" fill="#ea4335"/>
      </g>
      <g class="harvest-ring-ccw">
        <circle cx="48" cy="48" r="32" fill="none" stroke="${ringCol2}" stroke-width="0.75" stroke-opacity="${ringOp}" stroke-dasharray="14 8"/>
      </g>
      <g class="harvest-core-pulse">
        <g clip-path="url(#hvClip_${u})">
          <rect width="96" height="96" fill="#ffffff"/>
          <rect width="96" height="96" fill="url(#hvTipB_${u})"/>
          <rect width="96" height="96" fill="url(#hvTipR_${u})"/>
          <rect width="96" height="96" fill="url(#hvTipY_${u})"/>
          <rect width="96" height="96" fill="url(#hvTipG_${u})"/>
          <circle cx="48" cy="48" r="22" fill="url(#hvCore_${u})"/>
        </g>
        <path d="M48 14 C51.6 34.8 61.2 44.4 82 48 C61.2 51.6 51.6 61.2 48 82 C44.4 61.2 34.8 51.6 14 48 C34.8 44.4 44.4 34.8 48 14 Z" fill="none" stroke="${strokeRim}" stroke-width="1"/>
      </g>
    </svg>`;
  }

  // =========================================================================
  // 6. In-Place Upgrade Cards, Medals & Dual-Surface Idler Workspace Renderer
  // =========================================================================
  const UP_ORDER = ["magnet", "refraction", "antigravity", "collector"];
  const upCardRefs = {};

  function ensureUpgradeCards() {
    if (Object.keys(upCardRefs).length === UP_ORDER.length) return;
    els.upGrid.innerHTML = "";
    UP_ORDER.forEach((uid) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "up-card" + (uid === "antigravity" ? " ag-card" : "");
      card.dataset.buy = uid;
      card.innerHTML = `<div class="up-top"><span class="up-name"></span><span class="up-lv"></span></div><div class="up-desc"></div><div class="up-foot"><span class="up-stat"></span><span class="up-cost"></span></div>`;
      els.upGrid.appendChild(card);
      upCardRefs[uid] = {
        card,
        name: card.querySelector(".up-name"),
        lv: card.querySelector(".up-lv"),
        desc: card.querySelector(".up-desc"),
        stat: card.querySelector(".up-stat"),
        cost: card.querySelector(".up-cost"),
      };
    });
  }

  function renderUpgradesDrawer() {
    ensureUpgradeCards();
    const lang = t();
    els.lblUpTitle.textContent = lang.upTitle;
    els.upBalance.textContent = `✦ ${state.stars}`;
    els.staleNotice.textContent = lang.staleNotice;
    els.staleNotice.classList.toggle("show", !!state.serverStale);
    const stats = state.upgradeStats;
    let canAffordAny = false;

    UP_ORDER.forEach((uid) => {
      const ref = upCardRefs[uid];
      const advLocked = (uid === "antigravity" || uid === "collector") && !isUnlocked("advanced_upgrades");
      ref.card.classList.toggle("prog-hidden", advLocked);
      if (advLocked) return;
      const cur = state.upgrades[uid] || 0;
      const max = (stats.maxLevels && stats.maxLevels[uid]) || 10;
      const cost = (stats.costs && stats.costs[uid]) || 18;
      const isMax = cur >= max;
      const afford = !isMax && state.stars >= cost;
      if (afford) canAffordAny = true;
      const meta = lang.upgrades[uid];

      ref.card.classList.toggle("affordable", afford);
      ref.card.disabled = !afford;
      ref.name.textContent = meta.name;
      ref.lv.textContent = `Lv.${cur}/${max}`;
      ref.desc.textContent = meta.desc;
      ref.stat.textContent = meta.stat(stats);
      ref.cost.textContent = isMax ? lang.maxLv : "✦ " + cost;
      ref.cost.classList.toggle("cant", !afford);
    });
    els.affordDot.classList.toggle("show", canAffordAny && isUnlocked("shop"));
  }

  function isUnlocked(stageId) {
    const p = state.progression;
    if (!p || !p.unlocked) return false;
    return !!p.unlocked[stageId];
  }
  function hasUnseen(stageId) {
    const arr = (state.progression && state.progression.unseenBadges) || [];
    return arr.includes(stageId);
  }
  function sendProgAction(action, stageId) {
    if (hostConnected) {
      callServerTool("vibe_progression_action", stageId ? { action, stageId } : { action })
        .then((snap) => { if (snap) ingestSnapshot(snap, false); })
        .catch(() => {});
    } else if (state.progression) {
      if (action === "ack_tip" && stageId) {
        state.progression.pendingTips = (state.progression.pendingTips || []).filter((x) => x.id !== stageId);
      } else if (action === "visit" && stageId) {
        state.progression.pendingTips = (state.progression.pendingTips || []).filter((x) => x.id !== stageId);
        state.progression.unseenBadges = (state.progression.unseenBadges || []).filter((x) => x !== stageId);
      } else if (action === "toggle_preview") {
        state.progression.previewAll = !state.progression.previewAll;
        const allIds = ["shop", "advanced_upgrades", "lab", "inbox", "pipeline", "agents_rules", "mcp_sets", "medals"];
        allIds.forEach((id) => { state.progression.unlocked[id] = state.progression.previewAll; });
        state.progression.mcpVisibleMaxTier = state.progression.previewAll ? 6 : 1;
      }
      renderHud();
    }
  }
  function markVisitedStages(ids) {
    ids.forEach((sid) => {
      const pending = (state.progression && state.progression.pendingTips || []).some((x) => x.id === sid);
      if (hasUnseen(sid) || pending) sendProgAction("visit", sid);
    });
  }

  function renderProgressionGate() {
    const lang = t(), zh = activeLang() === "zh";
    const prog = state.progression || {};
    const labOpen = isUnlocked("lab");
    const shopOpen = isUnlocked("shop");
    const medalsOpen = isUnlocked("medals") || state.epoch > 0;
    const rulesOpen = isUnlocked("agents_rules");
    const mcpsOpen = isUnlocked("mcp_sets");

    els.shell.classList.toggle("lab-locked", !labOpen);
    els.btnUpgrades.classList.toggle("prog-hidden", !shopOpen);
    els.btnMedals.classList.toggle("prog-hidden", !medalsOpen);
    els.btnLab.classList.toggle("prog-hidden", !labOpen);
    els.miniProjStrip.classList.toggle("prog-hidden", !labOpen);
    els.wsInboxCard.classList.toggle("prog-hidden", !isUnlocked("inbox"));
    els.wsPipelineCard.classList.toggle("prog-hidden", !isUnlocked("pipeline"));

    els.wsNav.classList.toggle("prog-hidden", !rulesOpen);
    els.wsNav.classList.toggle("two-cols", rulesOpen && !mcpsOpen);
    const rulesTabBtn = els.wsNav.querySelector('[data-wstab="rules"]');
    const mcpsTabBtn = els.wsNav.querySelector('[data-wstab="mcps"]');
    if (mcpsTabBtn) mcpsTabBtn.classList.toggle("prog-hidden", !mcpsOpen);

    if (!rulesOpen && state.wsTab !== "lab") state.wsTab = "lab";
    if (!mcpsOpen && state.wsTab === "mcps") state.wsTab = "lab";

    // Soft breathing highlight pulse on newly unlocked entrypoints
    els.btnUpgrades.classList.toggle("unlock-pulse", shopOpen && (hasUnseen("shop") || hasUnseen("advanced_upgrades")));
    els.btnLab.classList.toggle("unlock-pulse", labOpen && (hasUnseen("lab") || hasUnseen("inbox")));
    els.btnMedals.classList.toggle("unlock-pulse", medalsOpen && hasUnseen("medals"));
    if (rulesTabBtn) rulesTabBtn.classList.toggle("unlock-pulse", rulesOpen && hasUnseen("agents_rules"));
    if (mcpsTabBtn) mcpsTabBtn.classList.toggle("unlock-pulse", mcpsOpen && hasUnseen("mcp_sets"));

    // Non-blocking Unlock Whisper Card
    const tip = (prog.pendingTips || [])[0] || null;
    els.unlockCard.classList.toggle("show", !!tip);
    if (tip) {
      els.unlockCard.dataset.stageId = tip.id;
      els.unlockCard.dataset.action = tip.action || "";
      els.unlockCardBadge.textContent = `${tip.icon || "✨"} ${lang.unlockBadge}`;
      els.unlockCardTitle.textContent = zh ? tip.titleZh : tip.titleEn;
      els.unlockCardTip.textContent = zh ? tip.tipZh : tip.tipEn;
      els.btnUnlockCta.textContent = `${zh ? (tip.ctaZh || "立即查看") : (tip.ctaEn || "Explore")} →`;
    }

    // Test Drawer progression controls
    if (els.presetPill) els.presetPill.textContent = `⏱ ${prog.activePreset || BAL.activePreset || "marathon"}`;
    els.btnPreviewAll.textContent = prog.previewAll ? lang.previewOn : lang.previewOff;
    els.btnPreviewAll.classList.toggle("active", !!prog.previewAll);
    const nm = prog.nextMilestone;
    if (nm) {
      const parts = [];
      if (nm.minLevel) parts.push(`Lv.${String(nm.minLevel).padStart(2, "0")}`);
      if (nm.minRealTools) parts.push(`🛠≥${nm.minRealTools}`);
      const cond = parts.length ? parts.join("·") + " " : "";
      els.btnJumpStage.textContent = lang.jumpNext(`${cond}${zh ? nm.titleZh : nm.titleEn}`);
      els.btnJumpStage.disabled = false;
    } else {
      els.btnJumpStage.textContent = lang.jumpDone;
      els.btnJumpStage.disabled = true;
    }
  }

  let lastMedalKey = "";
  function renderMedalsDrawer() {
    const lang = t(), zh = activeLang() === "zh";
    const domC = (state.idler && state.idler.domainCounts) || { research: 0, build: 0, verify: 0 };
    const tel = state.telemetry || { harvestsClaimed: 0, totalRealTurns: 0, modelElementTurns: {} };
    const key = JSON.stringify({
      l: activeLang(), ep: state.epoch, lv: state.level, st: state.totalStars,
      bg: state.bugsSquashed, ag: state.antigravityTriggers, cb: state.bestCombo,
      domC, tel, arts: state.unlockedArtifacts.length,
    });
    if (key === lastMedalKey) return;
    lastMedalKey = key;

    els.lblMedalTitle.textContent = lang.medalTitle;
    els.medalProgress.textContent = `${fmtLv(state.level)} / 99 → Lv.100`;
    const m = medalForEpoch(state.epoch);
    if (state.epoch > 0 && m) {
      els.epochBannerTitle.textContent = lang.epochActiveTitle(toRoman(state.epoch), zh ? m.zh : m.en);
      els.epochBannerDesc.textContent = lang.epochActiveDesc;
      els.epochBonusPill.textContent = `EXP ×${state.epochExpMult.toFixed(2)} · ✦ ×${state.epochStarMult.toFixed(2)}`;
    } else {
      els.epochBannerTitle.textContent = lang.epochZeroTitle;
      els.epochBannerDesc.textContent = lang.epochZeroDesc;
      els.epochBonusPill.textContent = "EXP ×1.00";
    }
    els.medalGrid.innerHTML = MEDAL_TIERS.map((tier) => `
      <div class="medal-tile ${state.epoch >= tier.minEpoch ? "unlocked" : ""}">
        ${medalSvg(tier.id, 22)}
        <div class="medal-tile-name">${esc(zh ? tier.zh : tier.en)}</div>
        <div class="medal-tile-req">Epoch ${toRoman(tier.minEpoch)}</div>
      </div>`).join("");
    const sl = lang.statLabels;
    els.lifeStats.innerHTML = `
      <span class="life-stat-chip">${sl.epochs}: ${state.epoch}</span>
      <span class="life-stat-chip">${sl.stars}: ${state.totalStars}</span>
      <span class="life-stat-chip">${sl.bugs}: ${state.bugsSquashed}</span>
      <span class="life-stat-chip">${sl.ag}: ${state.antigravityTriggers}</span>
      <span class="life-stat-chip">${sl.combo}: ×${state.bestCombo}</span>`;

    // Real Vibecoding Telemetry summary
    if (els.vibeTelemetryBox) {
      const rCnt = Number(domC.research || 0), bCnt = Number(domC.build || 0), vCnt = Number(domC.verify || 0);
      const totTools = rCnt + bCnt + vCnt;
      const rPct = totTools ? ((rCnt / totTools) * 100).toFixed(1) : 33.3;
      const bPct = totTools ? ((bCnt / totTools) * 100).toFixed(1) : 33.3;
      const vPct = totTools ? ((vCnt / totTools) * 100).toFixed(1) : 33.4;
      const elTurns = tel.modelElementTurns || {};
      const elChips = Object.keys(elTurns)
        .filter((k) => elTurns[k] > 0 && THEME_BY_ID[k])
        .sort((a, b) => elTurns[b] - elTurns[a])
        .map((k) => `<span class="tel-chip" style="color:${isLightTheme() ? THEME_BY_ID[k].lightAccent : THEME_BY_ID[k].accent}">${THEME_BY_ID[k].symbol} ×${elTurns[k]}</span>`)
        .join("");
      els.vibeTelemetryBox.innerHTML = `
        <div class="tel-head">
          <span>${esc(lang.telTitle)}</span>
          <span>${zh ? "工具" : "Tools"}: ${totTools} · ${zh ? "收菜" : "Harvests"}: ${tel.harvestsClaimed || 0}</span>
        </div>
        <div class="tel-bar" title="Research ${rCnt} / Build ${bCnt} / Verify ${vCnt}">
          <span class="tel-seg-r" style="width:${rPct}%"></span>
          <span class="tel-seg-b" style="width:${bPct}%"></span>
          <span class="tel-seg-v" style="width:${vPct}%"></span>
        </div>
        <div class="tel-chips">
          <span class="tel-chip">📚 ${rCnt}</span>
          <span class="tel-chip">💻 ${bCnt}</span>
          <span class="tel-chip">🧪 ${vCnt}</span>
          <span class="tel-chip">🖼 ${state.unlockedArtifacts.length}/${ARTIFACTS.length || 16}</span>
          ${elChips}
        </div>`;
    }
  }

  let lastWsKey = "";
  let lastRulesKey = "";
  let lastMcpsKey = "";
  const artifactAssetCache = {};
  const artifactAssetInFlight = new Set();
  let artifactAssetRev = 0;

  function ensureArtifactAssets(ids) {
    if (!hostConnected || !Array.isArray(ids) || !ids.length) return;
    const missing = ids.filter((id) => id && !artifactAssetCache[id] && !artifactAssetInFlight.has(id) && ARTS_BY_ID[id] && ARTS_BY_ID[id].image);
    if (!missing.length) return;
    missing.forEach((id) => artifactAssetInFlight.add(id));
    callServerTool("vibe_get_artifact_assets", { ids: missing })
      .then((res) => {
        const map = res && res.assets;
        if (map && typeof map === "object") {
          let changed = false;
          Object.keys(map).forEach((k) => {
            if (typeof map[k] === "string" && map[k].startsWith("data:image/")) {
              artifactAssetCache[k] = map[k];
              changed = true;
            }
          });
          if (changed) {
            artifactAssetRev += 1;
            renderWorkspace();
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        missing.forEach((id) => artifactAssetInFlight.delete(id));
      });
  }

  function artifactMediaHtml(a) {
    const uri = a && artifactAssetCache[a.id];
    if (uri) return `<img src="${uri}" alt="${esc(a.nameEn || a.id)}" draggable="false" />`;
    return (a && a.svg) || "";
  }

  function renderRulesTab() {
    const lang = t(), zh = activeLang() === "zh";
    const ld = state.loadout || defaultLoadoutState();
    const idl = state.idler || defaultIdlerState();
    const tid = idl.activeTrack || "academia";
    const tdef = TRACK_DEFS[tid] || Object.values(TRACK_DEFS)[0] || { currencyIcon: "📄" };
    const tstate = (idl.tracks && idl.tracks[tid]) || { currency: 0 };
    const key = JSON.stringify({
      l: activeLang(), stars: state.stars, cur: tstate.currency || 0, tid,
      f: state.ruleFilter, owned: ld.ownedRules, eq: ld.equippedRules,
      bonuses: ld.bonuses, lf: state.lastForged.map((x) => x.id),
    });
    if (key === lastRulesKey) return;
    lastRulesKey = key;

    const maxR = LOADOUT_CFG.maxRuleSlots || 3;
    els.lblAgentsPreview.textContent = lang.agentsPreviewHead;
    els.rulesSlotPill.textContent = `${ld.equippedRules.length} / ${maxR}`;

    // 3-Slot Active Vibe Cards Deck (Pure In-Game Loadout)
    const slotCards = [];
    for (let i = 0; i < maxR; i++) {
      const rid = ld.equippedRules[i];
      const r = rid ? RULES_BY_ID[rid] : null;
      if (r) {
        const effChips = formatEffectChips(r.effects, zh, false);
        const topMeta = effChips.slice(0, 2).map((c) => c.txt).join(" · ") || (lang.rarityLabels[r.rarity] || r.rarity);
        slotCards.push(`<button type="button" class="rule-slot-box filled rar-${esc(r.rarity || "common")}" data-toggle-rule="${esc(r.id)}" title="${esc(zh ? "点击卸下此词条" : "Click to unequip card")}">
          <span class="rule-slot-head">
            <span class="rule-slot-name">${esc(zh ? r.nameZh : r.nameEn)}</span>
            <span class="rule-slot-rm">✕</span>
          </span>
          <span class="rule-slot-meta">${esc(topMeta)}</span>
        </button>`);
      } else {
        slotCards.push(`<div class="rule-slot-box empty"><span>+ ${esc(lang.emptyRuleSlot)}</span></div>`);
      }
    }
    els.agentsCodePreview.innerHTML = slotCards.join("");

    // Combined Loadout Bonus Chips
    const bChips = formatEffectChips(ld.bonuses, zh, true);
    els.loadoutBonusStrip.innerHTML = bChips.length
      ? bChips.map((c) => `<span class="bonus-chip ${c.cls}" ${c.title ? `title="${esc(c.title)}"` : ""}>${esc(c.txt)}</span>`).join("")
      : `<span class="bonus-chip muted">${esc(lang.noBonusesYet)}</span>`;

    // Forge Bar
    const unownedCnt = Math.max(0, AGENTS_RULES.length - ld.ownedRules.length);
    const c1 = LOADOUT_CFG.ruleForgeCostStars || 28;
    const c5 = LOADOUT_CFG.ruleForge5CostStars || 125;
    const cCur = LOADOUT_CFG.ruleForgeCostCurrency || 1;
    els.lblForgeHead.textContent = lang.forgeHead;
    els.forgeWallet.textContent = `✦ ${state.stars} · ${tdef.currencyIcon} ${tstate.currency || 0} · ${ld.ownedRules.length}/${AGENTS_RULES.length}`;

    if (unownedCnt === 0) {
      els.forgeActions.innerHTML = `<div class="bonus-chip gold" style="grid-column:1/-1;text-align:center;padding:6px;">${esc(lang.allRulesCollected)}</div>`;
    } else {
      const curTitle = tid === "academia" ? lang.forgeCurAcad : lang.forgeCurInd;
      els.forgeActions.innerHTML = `
        <button type="button" class="forge-btn" data-forge="1" ${state.stars < c1 ? "disabled" : ""}>
          <span class="forge-btn-title">🎴 ${esc(lang.forge1)}</span>
          <span class="forge-btn-cost">✦ ${c1}</span>
        </button>
        <button type="button" class="forge-btn" data-forge="5" ${state.stars < c5 || unownedCnt < 2 ? "disabled" : ""}>
          <span class="forge-btn-title">🎴 ${esc(lang.forge5)}</span>
          <span class="forge-btn-cost">✦ ${c5}</span>
        </button>
        <button type="button" class="forge-btn luck" data-forge="cur" ${(tstate.currency || 0) < cCur ? "disabled" : ""}>
          <span class="forge-btn-title">${tdef.currencyIcon} ${esc(curTitle)}</span>
          <span class="forge-btn-cost">${tdef.currencyIcon} ${cCur} · ${esc(lang.forgeLuckTag)}</span>
        </button>`;
    }

    els.forgeResult.classList.toggle("show", state.lastForged.length > 0);
    if (state.lastForged.length > 0) {
      els.forgeResult.innerHTML = state.lastForged.map((fr) => `<span class="forged-pill rar-${esc(fr.rarity || "common")}">✨ ${esc(zh ? fr.nameZh : fr.nameEn)}</span>`).join("");
    }

    // Rarity Filter Bar
    const filters = ["all", "legendary", "epic", "rare", "common"];
    els.rulesFilterBar.innerHTML = filters.map((f) => {
      const lbl = f === "all" ? `${lang.filterAll} (${ld.ownedRules.length})` : lang.rarityLabels[f];
      return `<button type="button" class="filter-pill ${state.ruleFilter === f ? "active" : ""}" data-rule-filter="${f}">${esc(lbl)}</button>`;
    }).join("");

    // Owned Rule Cards (equipped first, then higher rarity)
    const rarRank = { legendary: 4, epic: 3, rare: 2, common: 1 };
    const eqSet = new Set(ld.equippedRules);
    const ownedObjs = ld.ownedRules
      .map((id) => RULES_BY_ID[id])
      .filter((r) => r && (state.ruleFilter === "all" || r.rarity === state.ruleFilter))
      .sort((a, b) => (eqSet.has(b.id) ? 1 : 0) - (eqSet.has(a.id) ? 1 : 0) || (rarRank[b.rarity] || 0) - (rarRank[a.rarity] || 0));

    if (!ownedObjs.length) {
      els.rulesGrid.innerHTML = `<div class="inbox-empty">${zh ? "当前稀有度暂无已拥有词条卡，去上方锻造台抽取吧！" : "No owned Vibe Cards in this rarity yet — forge above!"}</div>`;
    } else {
      const full = ld.equippedRules.length >= maxR;
      els.rulesGrid.innerHTML = ownedObjs.map((r) => {
        const isEq = eqSet.has(r.id);
        const chips = formatEffectChips(r.effects, zh, false);
        const rLbl = lang.rarityLabels[r.rarity] || r.rarity;
        return `<div class="rule-card rar-${esc(r.rarity)} ${isEq ? "equipped" : ""}">
          <div class="rule-card-top">
            <span class="rule-name">${esc(zh ? r.nameZh : r.nameEn)}</span>
            <span class="rar-tag rar-${esc(r.rarity)}">${esc(rLbl)}</span>
          </div>
          <div class="rule-clause">“${esc(r.clause)}”</div>
          <div class="rule-card-foot">
            <div class="bonus-chip-row">${chips.map((c) => `<span class="bonus-chip ${c.cls}" ${c.title ? `title="${esc(c.title)}"` : ""}>${esc(c.txt)}</span>`).join("")}</div>
            <button type="button" class="mini-action-btn ${isEq ? "equipped" : ""}" data-toggle-rule="${esc(r.id)}" ${!isEq && full ? "disabled" : ""}>${esc(isEq ? lang.equipped : lang.equip)}</button>
          </div>
        </div>`;
      }).join("");
    }
  }

  function renderMcpsTab() {
    const lang = t(), zh = activeLang() === "zh";
    const ld = state.loadout || defaultLoadoutState();
    const maxVisTier = Number((state.progression && state.progression.mcpVisibleMaxTier) || 1);
    const nextTierInfo = (state.progression && state.progression.nextMcpTier) || null;
    if (state.mcpFilter !== "all" && state.mcpFilter !== "owned" && Number(state.mcpFilter) > maxVisTier) {
      state.mcpFilter = "all";
    }
    const key = JSON.stringify({
      l: activeLang(), stars: state.stars, rep: state.totalRep, maxVisTier,
      f: state.mcpFilter, owned: ld.ownedMcps, eq: ld.equippedMcps, bonuses: ld.bonuses,
    });
    if (key === lastMcpsKey) return;
    lastMcpsKey = key;

    const maxM = LOADOUT_CFG.maxMcpSlots || 3;
    els.lblMcpSlots.textContent = lang.mcpSlotsHead;
    els.mcpSlotPill.textContent = `${ld.equippedMcps.length} / ${maxM}`;

    // 3 Active MCP Slots
    const slotHtml = [];
    for (let i = 0; i < maxM; i++) {
      const mid = ld.equippedMcps[i];
      const m = mid ? MCPS_BY_ID[mid] : null;
      if (m) {
        const sdef = SETS_BY_ID[m.setId];
        slotHtml.push(`<button type="button" class="mcp-slot-box filled" data-toggle-mcp="${esc(m.id)}" title="${esc(lang.loadedMcp)}">
          <span class="mcp-slot-name">🔌 ${esc(m.name)}</span>
          <span class="mcp-slot-set">${esc(sdef ? (zh ? sdef.nameZh : sdef.nameEn) : m.setId)} · ✕</span>
        </button>`);
      } else {
        slotHtml.push(`<div class="mcp-slot-box"><span>[ ${esc(lang.emptyMcpSlot)} ]</span></div>`);
      }
    }
    els.mcpActiveSlots.innerHTML = slotHtml.join("");

    // Active Set Synergies
    const actSets = (ld.bonuses && ld.bonuses.activeSets) || [];
    if (!actSets.length) {
      els.mcpActiveSets.innerHTML = `<span class="bonus-chip muted">${esc(lang.setHintEmpty)}</span>`;
    } else {
      els.mcpActiveSets.innerHTML = actSets.map((as) => {
        const chips = formatEffectChips(as.effects, zh, false);
        return `<div class="active-set-banner">
          <strong>⚡ ${esc(zh ? as.nameZh : as.nameEn)} (${as.count}/3)</strong>
          <div class="bonus-chip-row">${chips.map((c) => `<span class="bonus-chip ${c.cls}">${esc(c.txt)}</span>`).join("")}</div>
        </div>`;
      }).join("");
    }

    els.mcpWalletBar.innerHTML = `
      <span>✦ ${state.stars} · 🏆 ${zh ? "累计声望" : "Total Rep"}: <b>${state.totalRep}</b></span>
      <span>${esc(lang.walletRepNote)}</span>`;

    // Progressive Filter Pills (only show tiers up to maxVisTier)
    const revealedSets = MCP_SETS.filter((s) => Number(s.tier || 1) <= maxVisTier);
    const mFilters = ["all", "owned"];
    for (let tr = 1; tr <= maxVisTier; tr++) mFilters.push(String(tr));
    els.mcpFilterBar.innerHTML = mFilters.map((f) => {
      const lbl = f === "all" ? `${lang.filterAll} (${revealedSets.length})` : f === "owned" ? `${lang.filterOwned} (${ld.ownedMcps.length})` : `T${f}`;
      return `<button type="button" class="filter-pill ${state.mcpFilter === f ? "active" : ""}" data-mcp-filter="${f}">${esc(lbl)}</button>`;
    }).join("");

    const ownedSet = new Set(ld.ownedMcps);
    const eqSet = new Set(ld.equippedMcps);
    const full = ld.equippedMcps.length >= maxM;

    // Group MCPs by Set
    const mcpsBySet = {};
    MCPS.forEach((m) => { (mcpsBySet[m.setId] = mcpsBySet[m.setId] || []).push(m); });

    const visibleSets = revealedSets.filter((s) => {
      if (state.mcpFilter === "all") return true;
      if (state.mcpFilter === "owned") return (mcpsBySet[s.id] || []).some((m) => ownedSet.has(m.id));
      return String(s.tier) === state.mcpFilter;
    });

    els.mcpTierTeaser.classList.toggle("show", !!nextTierInfo);
    if (nextTierInfo) {
      els.mcpTierTeaser.textContent = lang.mcpTierTeaser(nextTierInfo.tier, nextTierInfo.rep, state.totalRep);
    }

    if (!visibleSets.length) {
      els.mcpSetsList.innerHTML = `<div class="inbox-empty">${zh ? "还没有解锁任何 MCP 插件，切到 T1 套装解锁第一套羁绊吧！" : "No MCP plugins unlocked yet — switch to T1 sets to unlock your first synergy!"}</div>`;
      return;
    }

    els.mcpSetsList.innerHTML = visibleSets.map((s) => {
      const pieces = mcpsBySet[s.id] || [];
      const eqCnt = pieces.filter((m) => eqSet.has(m.id)).length;
      const litCls = eqCnt >= 3 ? "lit3" : eqCnt >= 2 ? "lit2" : "";
      const b2Chips = formatEffectChips(s.bonus2, zh, false).map((c) => c.txt).join(" · ");
      const b3Chips = formatEffectChips(s.bonus3, zh, false).map((c) => c.txt).join(" · ");

      const piecesHtml = pieces.map((m) => {
        const isOwned = ownedSet.has(m.id);
        const isEq = eqSet.has(m.id);
        const chips = formatEffectChips(m.effects, zh, false);
        const repReq = Number(m.costRep || 0);
        const repOk = state.totalRep >= repReq;
        const canBuy = !isOwned && repOk && state.stars >= Number(m.costStars || 0);

        let btnHtml;
        if (isEq) {
          btnHtml = `<button type="button" class="mini-action-btn equipped" data-toggle-mcp="${esc(m.id)}">${esc(lang.loadedMcp)}</button>`;
        } else if (isOwned) {
          btnHtml = `<button type="button" class="mini-action-btn" data-toggle-mcp="${esc(m.id)}" ${full ? "disabled" : ""}>${esc(lang.loadMcp)}</button>`;
        } else {
          btnHtml = `<button type="button" class="mini-action-btn ${canBuy ? "unlockable" : ""}" data-unlock-mcp="${esc(m.id)}" ${canBuy ? "" : "disabled"}>${esc(lang.unlockMcp)} ✦${m.costStars}</button>`;
        }

        return `<div class="mcp-piece-row ${isEq ? "equipped" : ""}">
          <div class="mcp-piece-info">
            <div class="mcp-piece-name">${esc(m.name)}</div>
            <div class="mcp-piece-desc">${esc(zh ? m.descZh : m.descEn)}</div>
            <div class="mcp-piece-meta">
              ${chips.map((c) => `<span class="bonus-chip ${c.cls}">${esc(c.txt)}</span>`).join("")}
              ${!isOwned && repReq > 0 ? `<span class="rep-req-tag ${repOk ? "met" : "unmet"}">🏆≥${repReq}</span>` : ""}
            </div>
          </div>
          ${btnHtml}
        </div>`;
      }).join("");

      return `<section class="mcp-set-card ${litCls}">
        <div class="mcp-set-head">
          <div class="mcp-set-title">
            <span class="tier-pill">T${s.tier}</span>
            <span>${esc(zh ? s.nameZh : s.nameEn)}</span>
          </div>
          <span class="set-count-pill ${litCls}">${eqCnt}/3</span>
        </div>
        <div class="set-bonus-lines">
          <div class="set-bonus-line ${eqCnt >= 2 ? "active" : ""}"><span>[2/3]</span><span>${esc(b2Chips)}</span></div>
          <div class="set-bonus-line ${eqCnt >= 3 ? "active" : ""}"><span>[3/3]</span><span>${esc(b3Chips)}</span></div>
        </div>
        <div class="mcp-piece-list">${piecesHtml}</div>
      </section>`;
    }).join("");
  }

  function renderWorkspace() {
    const lang = t(), zh = activeLang() === "zh";
    const idl = state.idler || defaultIdlerState();
    const ld = state.loadout || defaultLoadoutState();
    const tid = idl.activeTrack || "academia";
    const tdef = TRACK_DEFS[tid] || Object.values(TRACK_DEFS)[0];
    const tstate = (idl.tracks && idl.tracks[tid]) || { unlockedTier: 1, completedCount: 0, currency: 0, rep: 0 };
    const proj = idl.activeProject || {};
    const unread = Number(idl.unreadInbox || 0);

    // Update Workspace header + Sub-Tab bar labels, badges & active pane visibility
    els.wsTitle.textContent = lang.wsTitle;
    els.wsSubtitle.textContent = lang.wsSub;
    els.lblTabLab.textContent = lang.tabLab;
    els.lblTabRules.textContent = lang.tabRules;
    els.lblTabMcps.textContent = lang.tabMcps;
    els.tabLabBadge.textContent = String(unread);
    els.tabLabBadge.classList.toggle("show", unread > 0);
    els.tabRulesBadge.textContent = `${ld.ownedRules.length}/${AGENTS_RULES.length || 120}`;
    const actSets = (ld.bonuses && ld.bonuses.activeSets) || [];
    els.tabMcpsBadge.textContent = actSets.length ? `⚡${actSets[0].count}/3` : `${ld.ownedMcps.length}/${MCPS.length || 72}`;
    els.tabMcpsBadge.classList.toggle("set-lit", actSets.length > 0);

    els.wsNav.querySelectorAll("[data-wstab]").forEach((b) => b.classList.toggle("active", b.dataset.wstab === state.wsTab));
    els.wsPaneLab.classList.toggle("active", state.wsTab === "lab");
    els.wsPaneRules.classList.toggle("active", state.wsTab === "rules");
    els.wsPaneMcps.classList.toggle("active", state.wsTab === "mcps");

    // Update narrow-pane slim strip + unread badges on every change
    els.lblLabBtn.textContent = lang.labBtn;
    els.inboxDot.classList.toggle("show", unread > 0);
    els.miniInboxBadge.classList.toggle("show", unread > 0);
    els.miniInboxBadge.textContent = `📬 ${unread}`;
    const tIcon = tdef ? tdef.icon : "🎓";
    els.miniProjName.textContent = `${tIcon} ${zh ? (proj.nameZh || "") : (proj.nameEn || "")}`;
    els.miniProjPct.textContent = `${Number(proj.overallPct || 0).toFixed(0)}%`;
    const lastSyn = (idl.recentSynergies || [])[(idl.recentSynergies || []).length - 1];
    if (lastSyn) {
      const dIcon = (TOOL_DOMAINS[lastSyn.domain] && TOOL_DOMAINS[lastSyn.domain].icon) || "⚡";
      els.miniProjSynergy.textContent = `${dIcon} ${lastSyn.tool}`;
    } else {
      els.miniProjSynergy.textContent = "";
    }

    if (state.wsTab === "rules") { renderRulesTab(); return; }
    if (state.wsTab === "mcps") { renderMcpsTab(); return; }

    // Memoize heavy Lab DOM rebuilds so buttons never flicker mid-click!
    const wsKey = JSON.stringify({
      l: activeLang(), tid, pId: proj.id, prog: proj.progress, pct: proj.overallPct,
      wm: state.epochWorkMult, tracks: idl.tracks, inbox: (idl.inbox || []).map((x) => x.uid),
      syn: (idl.recentSynergies || []).map((s) => `${s.tool}:${s.amount}:${s.splashed ? 1 : 0}`),
      arts: state.unlockedArtifacts, selArt: state.selectedArtifactId, flip: state.artFlipped, arev: artifactAssetRev,
    });
    if (wsKey === lastWsKey) return;
    lastWsKey = wsKey;

    els.lblSynergyFeed.textContent = lang.synergyFeedLabel;
    els.lblInboxHead.textContent = lang.inboxHead;
    els.lblPipelineHead.textContent = lang.pipelineHead;
    els.inboxCountPill.textContent = String(unread);

    // Track Switcher Tabs
    els.trackTabs.innerHTML = Object.values(TRACK_DEFS).map((td) => {
      const ts = (idl.tracks && idl.tracks[td.id]) || { currency: 0 };
      const isAct = td.id === tid;
      return `<button type="button" class="track-tab ${td.id} ${isAct ? "active" : ""}" data-track="${esc(td.id)}">
        <span>${td.icon} ${esc(zh ? td.nameZh : td.nameEn)}</span>
        <span class="track-tab-stat">${td.currencyIcon} ${ts.currency || 0}</span>
      </button>`;
    }).join("");

    // Track KPIs
    if (tdef) {
      els.trackKpis.innerHTML = `
        <div class="kpi-chip"><span>${tdef.currencyIcon} ${esc(zh ? tdef.currencyZh : tdef.currencyEn)}</span><b>${tstate.currency || 0}</b></div>
        <div class="kpi-chip"><span>${tdef.repIcon} ${esc(zh ? tdef.repZh : tdef.repEn)}</span><b>${tstate.rep || 0}</b></div>
        <div class="kpi-chip"><span>⚡ ${zh ? "产线倍率" : "Work Mult"}</span><b>×${state.epochWorkMult.toFixed(2)}</b></div>`;
    }

    // Active Project Card
    els.projTitle.textContent = `${tIcon} ${zh ? (proj.nameZh || "") : (proj.nameEn || "")}`;
    els.projFlavor.textContent = zh ? (proj.flavorZh || "") : (proj.flavorEn || "");
    els.projOverall.textContent = `${Number(proj.overallPct || 0).toFixed(0)}%`;

    const goals = proj.goals || { research: 1, build: 1, verify: 1 };
    const prog = proj.progress || { research: 0, build: 0, verify: 0 };
    els.domainBars.innerHTML = ["research", "build", "verify"].map((dom) => {
      const dcfg = TOOL_DOMAINS[dom] || { icon: "⚡", color: "#38bdf8", zh: dom, en: dom, tools: [] };
      const label = tid === "academia" ? (zh ? dcfg.academiaZh : dcfg.academiaEn) : (zh ? dcfg.industryZh : dcfg.industryEn);
      const cur = Math.min(goals[dom], Number(prog[dom] || 0));
      const pct = Math.min(100, (cur / Math.max(1, goals[dom])) * 100);
      const isNeeded = proj.neededDomain === dom && pct < 100;
      const sampleTools = (dcfg.tools || []).slice(0, 3).join(" · ");
      return `<div class="dom-row">
        <div class="dom-top">
          <div class="dom-label">
            <span>${dcfg.icon} ${esc(label || (zh ? dcfg.zh : dcfg.en))}</span>
            ${isNeeded ? `<span class="dom-match-tag">${lang.matchTag}</span>` : ""}
          </div>
          <span class="dom-nums">${Math.round(cur)} / ${goals[dom]}</span>
        </div>
        <div class="dom-track"><div class="dom-fill" style="width:${pct.toFixed(1)}%;background:${dcfg.color}"></div></div>
        <div class="dom-tools">${esc(sampleTools)}</div>
      </div>`;
    }).join("");

    const rw = proj.rewards || {};
    els.projRewards.innerHTML = `<span>${lang.rewardLabel}:</span><span>+${rw.exp || 0} EXP</span><span>+${rw.stars || 0}✦</span><span>+${rw.currency || 1} ${tdef ? tdef.currencyIcon : ""}</span><span>+${rw.rep || 0} ${tdef ? tdef.repIcon : ""}</span>`;

    // Real-Agent Tool Synergy Feed
    const syns = idl.recentSynergies || [];
    if (!syns.length) {
      els.synergyFeed.innerHTML = `<span class="syn-empty">${esc(lang.synergyEmpty)}</span>`;
    } else {
      els.synergyFeed.innerHTML = syns.slice().reverse().map((s) => {
        const dcfg = TOOL_DOMAINS[s.domain] || { icon: "⚡" };
        return `<span class="syn-chip ${s.matched ? "matched" : ""}">${dcfg.icon} ${esc(s.tool)} +${Math.round(s.amount)}${s.matched ? " ⚡" : ""}${s.splashed ? " 🌊" : ""}</span>`;
      }).join("");
    }

    // Delivery Artifact Gallery (Linear frosted-glass WebP + 3D tilt/flip showcase, shown once >=1 unlocked)
    if (els.wsArtifactsCard) {
      const unlockedList = state.unlockedArtifacts.map((id) => ARTS_BY_ID[id]).filter(Boolean);
      const showArt = unlockedList.length > 0;
      els.wsArtifactsCard.classList.toggle("prog-hidden", !showArt);
      if (showArt) {
        ensureArtifactAssets(state.unlockedArtifacts);
        els.lblArtHead.textContent = lang.artHead;
        els.artCountPill.textContent = `${unlockedList.length} / ${ARTIFACTS.length || 16}`;
        const sel = state.selectedArtifactId && ARTS_BY_ID[state.selectedArtifactId] ? ARTS_BY_ID[state.selectedArtifactId] : unlockedList[unlockedList.length - 1];
        els.artPreview.classList.toggle("show", !!sel);
        if (sel) {
          const title = zh ? sel.nameZh : sel.nameEn;
          const cap = zh ? sel.captionZh : sel.captionEn;
          const catTag = sel.category === "academia" ? (zh ? "学术里程碑" : "ACADEMIA RELIC") : sel.category === "industry" ? (zh ? "工业里程碑" : "INDUSTRY RELIC") : (zh ? "伴生成就" : "COMPANION FEAT");
          const flipHint = state.artFlipped ? (zh ? "↻ 点击展台翻回徽章" : "↻ Click to view emblem") : (zh ? "↻ 悬停倾斜 · 点击翻面铭文" : "↻ Hover tilt · Click to flip");
          els.artPreview.innerHTML = `
            <div class="art-stage-scene" data-art-flip="1" title="${esc(flipHint)}">
              <div class="art-stage-card ${state.artFlipped ? "flipped" : ""}">
                <div class="art-stage-face art-stage-front">
                  ${artifactMediaHtml(sel)}
                  <div class="art-sheen"></div>
                </div>
                <div class="art-stage-face art-stage-back">
                  <div class="art-back-top"><span>✦ ${esc(sel.badge || "")}</span><span>${esc(catTag)}</span></div>
                  <div class="art-back-title">${esc(title)}</div>
                  <div class="art-back-cap">${esc(cap)}</div>
                  <div class="art-back-foot"><span>${esc(sel.filename || "")}</span><span>VIBE // IDLE</span></div>
                </div>
              </div>
            </div>
            <div class="art-preview-info">
              <div class="art-preview-meta"><span>${esc(sel.badge || "")}</span><span>${esc(sel.filename || "")}</span></div>
              <div class="art-preview-title">${esc(title)}</div>
              <div class="art-preview-cap">${esc(cap)}</div>
              <span class="art-flip-hint">${esc(flipHint)}</span>
            </div>`;
        }
        els.artGrid.innerHTML = unlockedList.slice().reverse().map((a) => `
          <button type="button" class="art-tile ${sel && sel.id === a.id ? "active" : ""}" data-art-id="${esc(a.id)}">
            <div class="art-tile-thumb">${artifactMediaHtml(a)}</div>
            <span class="art-tile-badge">${esc(a.badge || "")}</span>
            <span class="art-tile-name">${esc(zh ? a.nameZh : a.nameEn)}</span>
          </button>`).join("");
      }
    }

    // Decision Inbox
    const inbox = idl.inbox || [];
    if (!inbox.length) {
      els.inboxList.innerHTML = `<div class="inbox-empty">${esc(lang.inboxEmpty)}</div>`;
    } else {
      els.inboxList.innerHTML = inbox.map((mail) => `
        <div class="mail-card">
          <div class="mail-from">${esc(zh ? mail.fromZh : mail.fromEn)}</div>
          <div class="mail-subj">${esc(zh ? mail.subjectZh : mail.subjectEn)}</div>
          <div class="mail-body">${esc(zh ? mail.bodyZh : mail.bodyEn)}</div>
          <div class="mail-choices">
            ${(mail.choices || []).map((ch, idx) => `<button type="button" class="mail-choice-btn" data-mail-uid="${esc(mail.uid)}" data-choice="${idx}">▸ ${esc(zh ? ch.labelZh : ch.labelEn)}</button>`).join("")}
          </div>
        </div>`).join("");
    }

    // Track Project Pipeline
    if (tdef && Array.isArray(tdef.projects)) {
      const unlocked = Number(tstate.unlockedTier || 1);
      els.pipelineGrid.innerHTML = tdef.projects.map((p) => {
        const locked = p.tier > unlocked;
        const active = p.id === proj.id;
        return `<button type="button" class="pipe-card ${active ? "active" : ""}" data-select-proj="${esc(p.id)}" ${locked ? "disabled" : ""}>
          <div class="pipe-top"><span>Tier ${p.tier}</span><span>${locked ? "🔒" : active ? "●" : "✓"}</span></div>
          <div class="pipe-name">${esc(zh ? p.nameZh : p.nameEn)}</div>
        </button>`;
      }).join("");
    }
  }

  let lastMedalPillKey = "";
  function renderHud() {
    const lang = t(), eff = effectiveLive();
    const inAg = isAntigravityActive(), agCd = isAntigravityOnCooldown(), inOc = isOverclockActive();
    const isHot = eff.phase === "thinking", isOver = isHot && eff.spawnRateMult >= 3.2, isCool = eff.phase === "cooldown";

    els.shell.classList.toggle("antigravity-on", inAg);
    els.shell.classList.toggle("overclock-on", inOc);
    els.shell.classList.toggle("dev-unlocked", !!state.devUnlocked);

    els.lblUpBtn.textContent = lang.upBtn;
    els.btnLang.textContent = lang.langToggle;
    els.simReal.textContent = lang.simReal;
    if (!resetConfirmTimer) els.btnReset.textContent = lang.reset;
    if (els.btnHideDev) els.btnHideDev.textContent = lang.hideDev;
    els.skyHintText.innerHTML = isUnlocked("lab") ? lang.hintHtml : lang.hintZenHtml;

    els.pulseDot.className = "pulse-dot " + (inAg ? "antigravity" : isOver ? "overdrive" : isHot ? "thinking" : isCool ? "cooldown" : "");
    els.statusTitle.textContent = inAg ? lang.statusAntigravity : isOver ? lang.statusOverdrive : isHot ? lang.statusThinking : isCool ? lang.statusCooldown : lang.statusIdle;

    if (inAg) {
      els.effortPill.textContent = `↑ ×${state.antigravityActiveMult.toFixed(1)}`;
      els.effortPill.className = "effort-pill violet";
    } else {
      const shortEff = eff.effortLabel === "Extra High" ? "XHigh" : (eff.effortLabel || "Auto");
      els.effortPill.textContent = `✦ ${shortEff} · ×${Number(eff.spawnRateMult || 1).toFixed(1)}`;
      els.effortPill.className = "effort-pill " + (isOver ? "gold" : isHot ? "hot" : "");
    }

    const agLeft = Math.max(0, (state.antigravityUntil - Date.now()) / 1000);
    const agCdLeft = Math.max(0, (state.antigravityCooldownUntil - Date.now()) / 1000);
    const ocLeft = Math.max(0, (state.overclockUntil - Date.now()) / 1000);

    els.agPill.classList.toggle("show", inAg);
    if (inAg) els.agPill.textContent = lang.agPill(state.antigravityActiveMult.toFixed(1), agLeft.toFixed(1));
    const showCd = !inAg && agCd && (state.upgradeStats.antigravityLevel || 0) > 0;
    els.agCdPill.classList.toggle("show", showCd);
    if (showCd) els.agCdPill.textContent = lang.agCdPill(Math.ceil(agCdLeft));
    els.ocPill.classList.toggle("show", inOc);
    if (inOc) els.ocPill.textContent = lang.ocPill(Math.ceil(ocLeft));

    const actSets = (state.loadout && state.loadout.bonuses && state.loadout.bonuses.activeSets) || [];
    const actMechs = (state.loadout && state.loadout.bonuses && state.loadout.bonuses.mechanics) || [];
    els.setPill.classList.toggle("show", actSets.length > 0 || actMechs.length > 0);
    if (actSets.length > 0) {
      const topSet = actSets[0];
      const mechTag = actMechs.length > 0 ? ` · ⚡${actMechs.length}` : "";
      els.setPill.textContent = `🔌 ${activeLang() === "zh" ? topSet.nameZh : topSet.nameEn} ${topSet.count}/3${mechTag}`;
    } else if (actMechs.length > 0) {
      const m0 = MECHANICS_DEF[actMechs[0]];
      els.setPill.textContent = m0 ? `${m0.icon || "⚡"} ${activeLang() === "zh" ? m0.zh : m0.en}` : `⚡ ${actMechs.length}`;
    }

    const isZh = activeLang() === "zh";
    els.btnSound.textContent = state.sound ? "🔊" : "🔇";
    els.btnSound.title = isZh ? (state.sound ? "音效：开" : "音效：关") : (state.sound ? "Sound: On" : "Sound: Off");
    if (els.btnLab) els.btnLab.title = isZh ? "项目工作台" : "VIBE // LAB Workspace";
    if (els.btnUpgrades) els.btnUpgrades.title = isZh ? "星芒升级工坊" : "Starlight Workshop";
    if (els.btnMedals) els.btnMedals.title = isZh ? "转生勋章与遥测" : "Epoch Medals & Telemetry";
    if (els.btnLang) els.btnLang.title = isZh ? "切换为英文" : "Switch to Chinese";
    if (els.btnSim) els.btnSim.title = isZh ? "开发者调试抽屉" : "Developer Console";
    if (els.btnUnlockDismiss) els.btnUnlockDismiss.title = isZh ? "稍后" : "Later";
    if (els.btnWsClose) els.btnWsClose.title = isZh ? "返回星幕" : "Back to Sky";

    const m = medalForEpoch(state.epoch);
    const pillKey = state.epoch > 0 && m ? `${state.epoch}|${m.id}|${activeLang()}` : "none";
    if (pillKey !== lastMedalPillKey) {
      lastMedalPillKey = pillKey;
      if (state.epoch > 0 && m) {
        els.medalPill.classList.add("show");
        els.medalPill.style.borderColor = m.color + "88";
        els.medalPill.style.color = m.color;
        els.medalPill.innerHTML = `${medalSvg(m.id, 13)}<span>${toRoman(state.epoch)}</span>`;
        els.medalPill.title = `Epoch ${toRoman(state.epoch)} · ${activeLang() === "zh" ? m.zh : m.en}`;
      } else {
        els.medalPill.classList.remove("show");
      }
    }

    els.lvBadge.textContent = fmtLv(state.level);
    els.rankName.textContent = activeLang() === "zh" ? state.rankZh : state.rankEn;
    els.expNums.textContent = `${state.exp} / ${state.expNeed} EXP`;
    els.expFill.style.width = Math.min(100, (state.exp / Math.max(1, state.expNeed)) * 100).toFixed(1) + "%";
    els.starCounter.textContent = `✦ ${state.stars}`;

    els.telemetryLine.textContent = inAg
      ? lang.teleAg(state.antigravityActiveMult.toFixed(1), agLeft.toFixed(1))
      : state.simMode !== "real"
      ? lang.teleSim(eff.effortLabel, eff.spawnRateMult.toFixed(1))
      : isHot
      ? lang.teleThinking(eff.thinkingSecs || 0, eff.lastTool)
      : isCool
      ? lang.teleCooldown
      : lang.teleIdle;

    els.collectorBot.classList.toggle("show", (state.upgradeStats.collectorBots || 0) > 0);
    if (state.totalStars > 0) els.skyHint.classList.add("faded");
    renderElementTheme();
    renderProgressionGate();
    renderUpgradesDrawer();
    renderMedalsDrawer();
    renderWorkspace();
  }

  function triggerAntigravityMode(fromTest) {
    const stats = state.upgradeStats;
    const lv = Math.max(fromTest ? 1 : 0, stats.antigravityLevel || 0);
    if (lv <= 0) return;
    const durSec = lv === stats.antigravityLevel ? stats.antigravityDuration : 8.0;
    const mult = lv === stats.antigravityLevel ? stats.antigravityMult : 2.0;
    const starMult = lv === stats.antigravityLevel ? stats.antigravityStarMult : 1.25;
    const spd = lv === stats.antigravityLevel ? stats.antigravitySpeed : 1.45;
    const cdSec = lv === stats.antigravityLevel ? stats.antigravityCooldown : 26.0;

    state.antigravityActiveMult = mult;
    state.antigravityActiveStarMult = starMult;
    state.antigravityActiveSpeed = spd;
    state.antigravityUntil = Date.now() + durSec * 1000;
    state.antigravityCooldownUntil = state.antigravityUntil + cdSec * 1000;

    activeItems.forEach((it) => { if (it.kind === "star") { it.reverse = true; it.landedAt = 0; it.el.classList.add("ag-boost"); } });
    playChord([523.25, 659.25, 783.99, 987.77, 1046.5], 0.055);
    showBanner(t().agTriggered(mult.toFixed(1), durSec.toFixed(1)), "violet");
    for (let i = 0; i < 4; i++) setTimeout(() => spawnStar(i === 3 ? "gold" : "surge", true), i * 160);
    if (hostConnected) callServerTool("vibe_collect_event", { kind: "antigravity_trigger" }).catch(() => {});
    renderHud();
  }

  function triggerOverclockMode(sec) {
    const dur = Math.max(5, Number(sec || 20));
    state.overclockUntil = Math.max(state.overclockUntil, Date.now() + dur * 1000);
    playChord([587.33, 783.99, 1174.66], 0.06);
    showBanner(t().ocTriggered(dur), "");
    renderHud();
  }

  function ingestSnapshot(snap, isInitial) {
    if (!snap) return;
    if (snap.idler) state.idler = snap.idler;
    if (snap.loadout) state.loadout = snap.loadout;
    const prevPendingLen = (state.progression && state.progression.pendingTips || []).length;
    if (snap.progression) {
      state.progression = snap.progression;
      if (!isInitial && (snap.progression.pendingTips || []).length > prevPendingLen) {
        playChord([523.25, 659.25, 783.99, 1046.5], 0.055);
      }
    }
    if (snap.progress) {
      const prevLv = state.level, prevEpoch = state.epoch, p = snap.progress;
      state.epoch = Math.max(0, Number(p.epoch || 0));
      state.epochExpMult = Number(p.epochExpMult || (1 + state.epoch * 0.3));
      state.epochStarMult = Number(p.epochStarMult || (1 + state.epoch * 0.15));
      state.epochWorkMult = Number(p.epochWorkMult || (1 + state.epoch * 0.25));
      state.level = Math.max(1, Math.min(99, Number(p.level || 1)));
      const [fZh, fEn] = rankPairFor(state.level);
      state.rankZh = p.rankZh || p.rank || fZh;
      state.rankEn = p.rankEn || fEn;
      state.exp = Number(p.exp || 0);
      state.expNeed = Number(p.expNeed || expNeedFor(state.level));
      state.stars = p.stars !== undefined ? Number(p.stars) : Number(p.totalStars || 0);
      state.totalStars = Number(p.totalStars || 0);
      if (p.totalRep !== undefined) state.totalRep = Number(p.totalRep || 0);
      else if (snap.idler && snap.idler.tracks) {
        state.totalRep = Object.values(snap.idler.tracks).reduce((acc, ts) => acc + Number((ts && ts.rep) || 0), 0);
      }
      state.bestCombo = Number(p.bestCombo || 0);
      state.bugsSquashed = Number(p.bugsSquashed || 0);
      state.antigravityTriggers = Number(p.antigravityTriggers || 0);

      if (p.upgrades && p.serverVersion && /^0\.[6789]|^[1-9]\./.test(p.serverVersion)) {
        state.upgrades = p.upgrades;
        state.serverStale = false;
      } else if (hostConnected) {
        if (p.upgrades) state.upgrades = p.upgrades;
        state.serverStale = !snap.progression;
      }
      if (p.upgradeStats) state.upgradeStats = p.upgradeStats;
      state.sound = p.sound !== false;
      if (p.lang) state.lang = p.lang;
      if (p.theme) state.theme = p.theme;
      if (p.colorScheme) state.colorScheme = p.colorScheme;
      if (p.devMode) state.devUnlocked = true;
      if (p.telemetry) state.telemetry = p.telemetry;
      if (Array.isArray(p.unlockedArtifacts)) state.unlockedArtifacts = p.unlockedArtifacts;
      if (typeof p.pendingHarvests === "number") {
        state.pendingHarvests = Math.max(0, p.pendingHarvests);
      }
      if (!isInitial && Array.isArray(p.newlyUnlockedArtifacts) && p.newlyUnlockedArtifacts.length > 0) {
        const na = p.newlyUnlockedArtifacts[p.newlyUnlockedArtifacts.length - 1];
        state.selectedArtifactId = na.id;
        showBanner(t().artUnlockedBanner(activeLang() === "zh" ? na.nameZh : na.nameEn), "emerald");
      }

      if (!isInitial && (p.ascended || state.epoch > prevEpoch)) {
        state.antigravityUntil = 0; state.antigravityCooldownUntil = 0;
        playAscensionCeremony(state.epoch);
      } else if (!isInitial && Array.isArray(p.completedProjects) && p.completedProjects.length > 0) {
        const cp = p.completedProjects[p.completedProjects.length - 1];
        playChord([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.055);
        showBanner(t().projectDone(activeLang() === "zh" ? cp.nameZh : cp.nameEn, cp.exp, cp.stars), "emerald");
      } else if (!isInitial && (p.leveledUp || state.level > prevLv)) {
        playChord([523.25, 659.25, 783.99, 1046.5], 0.07);
        els.shell.classList.add("level-flash");
        setTimeout(() => els.shell.classList.remove("level-flash"), 900);
        showBanner(t().levelUp(fmtLv(state.level), activeLang() === "zh" ? state.rankZh : state.rankEn), "");
      }
    }
    if (snap.live) {
      const prevSeq = state.lastSeenPulseSeq;
      const nextSeq = Number(snap.live.pulseSeq || 0);
      state.live = snap.live;
      if (prevSeq >= 0 && nextSeq > prevSeq && state.simMode === "real") {
        const fresh = (snap.live.recentEvents || []).filter((e) => Number(e.seq) > prevSeq);
        const nowMs = Date.now();
        const hookCd = Number((BAL.spawnTiming && BAL.spawnTiming.hookStarCooldownMs) || 3800);
        const stopEv = fresh.find((e) => e.kind === "stop" && e.reason !== "ERROR");
        const errEv = fresh.find((e) => e.kind === "tool" && e.error);
        const toolEv = fresh.find((e) => e.kind === "tool" && !e.error);
        if (stopEv && state.pendingHarvests <= 0) {
          spawnSpecialEvent("harvest");
        } else if (errEv && nowMs - lastBugSpawnAt >= 6500) {
          lastBugSpawnAt = nowMs;
          spawnSpecialEvent("bug");
        } else if (toolEv && nowMs - lastHookStarAt >= hookCd) {
          lastHookStarAt = nowMs;
          spawnAccMs = 0;
          if (["edit_file", "write_file"].includes(toolEv.tool) && Math.random() < 0.12) spawnSpecialEvent("overclock");
          else spawnStar(pickTierForEffort(snap.live));
        }
      }
      state.lastSeenPulseSeq = nextSeq;
    }
    renderHud();
    if (state.pendingHarvests > 0) syncPersistentHarvestBeacon(state.pendingHarvests);
  }

  // =========================================================================
  // 7. Clicker Physics, Tractor-Beam Magnet, Rescue Bot & 10s Raid Bug
  // =========================================================================
  const activeItems = [];
  let itemSeq = 1;
  let lastHookStarAt = 0;
  let lastBugSpawnAt = 0;
  function maxOnScreenLimit() {
    return Number((BAL.spawnTiming && BAL.spawnTiming.maxOnScreen) || 8);
  }

  function pickTierForEffort(eff) {
    const goldBonus = (state.loadout && state.loadout.bonuses && state.loadout.bonuses.goldChanceBonus) || 0;
    if (isAntigravityActive()) return Math.random() < Math.min(0.75, 0.34 + goldBonus) ? "gold" : "surge";
    if (eff.phase === "idle") {
      if (goldBonus > 0 && Math.random() < goldBonus * 0.5) return "gold";
      return Math.random() < 0.16 ? "surge" : "soft";
    }
    const goldChance = Math.min(0.65, Math.max(0.07, (Number(eff.spawnRateMult || 1.5) - 1.4) * 0.085) + goldBonus);
    const r = Math.random();
    return r < goldChance ? "gold" : r < goldChance + 0.6 ? "surge" : "soft";
  }

  function spawnStar(forcedTier, forceReverse) {
    if (activeItems.length >= maxOnScreenLimit()) return;
    const rect = els.sky.getBoundingClientRect();
    if (rect.width < 60 || rect.height < 80) return;

    const eff = effectiveLive(), reverse = forceReverse || isAntigravityActive();
    const tier = forcedTier || pickTierForEffort(eff);
    const size = tier === "gold" ? 52 : tier === "surge" ? 42 : 34;
    const margin = Math.max(22, size * 0.6);
    const baseX = margin + Math.random() * Math.max(20, rect.width - margin * 2 - size);
    const targetY = rect.height * (0.3 + Math.random() * 0.48) - size * 0.5;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `star-token ${tier} ${reverse ? "ag-boost" : ""}`;
    btn.innerHTML = starSvgMarkup(tier);
    els.sky.appendChild(btn);

    const item = {
      id: itemSeq++, kind: "star", el: btn, tier, size, baseX, x: baseX,
      y: reverse ? rect.height + 6 : -12,
      targetY: Math.max(36, Math.min(rect.height - size - 20, targetY)),
      fallSpeed: (tier === "gold" ? 76 : tier === "surge" ? 90 : 72) + Math.random() * 22,
      swayAmp: 9 + Math.random() * 11, swayFreq: 1.2 + Math.random() * 0.8,
      phaseOff: Math.random() * Math.PI * 2, bornAt: performance.now(), landedAt: 0,
      restDurationMs: tier === "gold" ? 11500 : 9500, coreDwellMs: 0, reverse, collected: false,
    };
    const onHit = (e) => { e.preventDefault(); e.stopPropagation(); collectStarItem(item, "precision"); };
    btn.addEventListener("pointerdown", onHit);
    btn.addEventListener("click", onHit);
    activeItems.push(item);
  }

  function refreshFloatingItemSvgs() {
    for (const it of activeItems) {
      if (it.collected || !it.el) continue;
      const oldSvg = it.el.querySelector(".star-svg");
      if (!oldSvg) continue;
      const tmp = document.createElement("div");
      tmp.innerHTML = it.kind === "star" ? starSvgMarkup(it.tier) : specialSvgMarkup(it.kind);
      if (tmp.firstElementChild) oldSvg.replaceWith(tmp.firstElementChild);
    }
  }
  function refreshFloatingItemLabels() {
    const lang = t();
    for (const it of activeItems) {
      if (it.collected || !it.el) continue;
      if (it.kind === "harvest") {
        const tag = it.el.querySelector(".ev-tag.hv");
        if (tag) tag.textContent = it.stacks > 1 ? `${lang.evTagHv} ×${it.stacks}` : lang.evTagHv;
      } else if (it.kind === "overclock") {
        const tag = it.el.querySelector(".ev-tag.oc");
        if (tag) tag.textContent = lang.evTagOc;
      }
    }
  }

  function syncPersistentHarvestBeacon(targetStacks) {
    const cnt = Math.max(1, Math.min(20, Number(targetStacks || 1)));
    const existing = activeItems.find((it) => it.kind === "harvest" && !it.collected);
    if (existing) {
      if (cnt > existing.stacks) {
        existing.stacks = cnt;
        const tag = existing.el.querySelector(".ev-tag.hv");
        if (tag) tag.textContent = cnt > 1 ? `${t().evTagHv} ×${cnt}` : t().evTagHv;
        existing.el.classList.remove("hit-shake");
        void existing.el.offsetWidth;
        existing.el.classList.add("hit-shake");
      }
      return;
    }
    spawnSpecialEvent("harvest", cnt);
  }

  function spawnSpecialEvent(kind, initialStacks) {
    const rect = els.sky.getBoundingClientRect();
    if (rect.width < 60 || rect.height < 80) return;

    // Persistent Harvest Beacon: stack cleanly into existing hovering beacon instead of cluttering or expiring!
    if (kind === "harvest") {
      const existing = activeItems.find((it) => it.kind === "harvest" && !it.collected);
      if (existing) {
        existing.stacks = Math.min(20, (existing.stacks || 1) + Math.max(1, Number(initialStacks || 1)));
        const tag = existing.el.querySelector(".ev-tag.hv");
        if (tag) tag.textContent = `${t().evTagHv} ×${existing.stacks}`;
        existing.el.classList.remove("hit-shake");
        void existing.el.offsetWidth;
        existing.el.classList.add("hit-shake");
        return;
      }
    } else if (activeItems.length >= maxOnScreenLimit() + 2) {
      return;
    }

    const stacksInit = kind === "harvest" ? Math.max(1, Math.min(20, Number(initialStacks || 1))) : 1;
    const size = kind === "harvest" ? 76 : 48, margin = kind === "harvest" ? 36 : 30;
    const baseX = kind === "harvest"
      ? Math.max(margin, Math.min(rect.width - margin - size, rect.width * (0.36 + Math.random() * 0.28) - size * 0.5))
      : margin + Math.random() * Math.max(20, rect.width - margin * 2 - size);
    const targetY = rect.height * (kind === "harvest" ? 0.36 : 0.34 + Math.random() * 0.34);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `star-token ev-${kind}`;
    const lang = t();
    const hvTxt = stacksInit > 1 ? `${lang.evTagHv} ×${stacksInit}` : lang.evTagHv;
    const subHtml = kind === "bug"
      ? `<div class="hp-pips"><span class="hp-pip"></span><span class="hp-pip"></span><span class="hp-pip"></span></div>`
      : kind === "overclock" ? `<span class="ev-tag oc">${lang.evTagOc}</span>`
      : kind === "harvest" ? `<span class="ev-tag hv">${hvTxt}</span>` : "";
    btn.innerHTML = specialSvgMarkup(kind) + subHtml;
    els.sky.appendChild(btn);

    const item = {
      id: itemSeq++, kind, el: btn,
      tier: kind === "harvest" ? "gold" : kind === "overclock" ? "surge" : "bug",
      size, hp: kind === "bug" ? 3 : 1, stacks: stacksInit, persistent: kind === "harvest",
      baseX, x: baseX, y: kind === "harvest" ? 18 : -18,
      targetY: Math.max(48, Math.min(rect.height - size - 36, targetY)),
      fallSpeed: kind === "harvest" ? 54 : 68,
      swayAmp: kind === "bug" ? 16 : kind === "harvest" ? 6 : 8,
      swayFreq: kind === "bug" ? 2.4 : kind === "harvest" ? 0.85 : 1.1,
      phaseOff: Math.random() * Math.PI * 2, bornAt: performance.now(), landedAt: 0,
      restDurationMs: kind === "harvest" ? Infinity : kind === "bug" ? 10000 : 12000,
      nextBiteAt: 0, reverse: false, collected: false,
    };
    const onHit = (e) => { e.preventDefault(); e.stopPropagation(); interactSpecialEvent(item); };
    btn.addEventListener("pointerdown", onHit);
    btn.addEventListener("click", onHit);
    activeItems.push(item);
  }

  function spawnSparks(cx, cy, color, count) {
    const n = count || 6;
    const palette = Array.isArray(color) ? color : [color];
    for (let i = 0; i < n; i++) {
      const sp = document.createElement("div");
      sp.className = "spark"; sp.style.background = palette[i % palette.length]; sp.style.left = cx + "px"; sp.style.top = cy + "px";
      document.body.appendChild(sp);
      const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.35, d = (n > 8 ? 28 : 18) + Math.random() * 26;
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d, t0 = performance.now();
      function step(now) {
        const p = Math.min(1, (now - t0) / 420), ease = 1 - Math.pow(1 - p, 3);
        sp.style.transform = `translate(${(dx * ease).toFixed(1)}px, ${(dy * ease).toFixed(1)}px) scale(${(1 - p).toFixed(2)})`;
        sp.style.opacity = String(1 - p);
        if (p < 1) requestAnimationFrame(step); else sp.remove();
      }
      requestAnimationFrame(step);
    }
  }

  function spawnHarvestBurst(cx, cy) {
    const ring = document.createElement("div");
    ring.className = "harvest-burst-ring";
    ring.style.left = cx + "px";
    ring.style.top = cy + "px";
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 650);
    spawnSparks(cx, cy, ["#4285f4", "#ea4335", "#fbbc05", "#34a853"], 12);
  }

  function spawnFloatText(cx, cy, text, tone) {
    const el = document.createElement("div");
    el.className = `float-exp ${tone}`; el.style.left = cx + "px"; el.style.top = cy - 8 + "px";
    el.textContent = text; document.body.appendChild(el);
    setTimeout(() => el.remove(), 840);
  }

  function animateFlyToExpBar(startX, startY, tier, size, onArrive) {
    const tr = els.expTrack.getBoundingClientRect();
    const endX = tr.left + Math.max(14, tr.width * Math.min(1, state.exp / Math.max(1, state.expNeed)));
    const endY = tr.top + tr.height / 2;
    const ctrlX = (startX + endX) * 0.5 + (startX < endX ? -44 : 44), ctrlY = Math.min(startY, endY) - 48;
    const flyer = document.createElement("div");
    flyer.className = "flying-star";
    flyer.innerHTML = starSvgMarkup(tier === "bug" ? "gold" : tier);
    const svg = flyer.querySelector("svg");
    if (svg) { svg.style.width = size + "px"; svg.style.height = size + "px"; svg.style.animation = "none"; }
    document.body.appendChild(flyer);
    const t0 = performance.now();
    function frame(now) {
      const p = Math.min(1, (now - t0) / 360);
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, u = 1 - ease;
      const x = u * u * startX + 2 * u * ease * ctrlX + ease * ease * endX;
      const y = u * u * startY + 2 * u * ease * ctrlY + ease * ease * endY;
      flyer.style.transform = `translate(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px) scale(${(1 - ease * 0.62).toFixed(2)}) rotate(${(ease * 190).toFixed(0)}deg)`;
      flyer.style.opacity = String(1 - ease * 0.25);
      if (p < 1) requestAnimationFrame(frame); else { flyer.remove(); onArrive(); }
    }
    requestAnimationFrame(frame);
  }

  let comboHideTimer = null;
  function bumpCombo(allowAgRoll) {
    const now = Date.now();
    state.combo = now - state.lastClickAt <= 3200 ? Math.min(15, state.combo + 1) : 1;
    state.lastClickAt = now;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    if (state.combo >= 2) {
      els.comboBadge.textContent = `COMBO ×${state.combo}`;
      els.comboBadge.classList.add("show");
      clearTimeout(comboHideTimer);
      comboHideTimer = setTimeout(() => els.comboBadge.classList.remove("show"), 3200);
    }
    const agChance = state.upgradeStats.antigravityChance || 0;
    if (allowAgRoll && state.combo >= 4 && agChance > 0 && !isAntigravityActive() && !isAntigravityOnCooldown()) {
      if (Math.random() < agChance) triggerAntigravityMode(false);
    }
  }

  function applyLocalAward(expGain, starGain) {
    state.exp += expGain; state.stars += starGain; state.totalStars += starGain;
    let leveled = false, ascended = false;
    while (state.exp >= state.expNeed) {
      state.exp -= state.expNeed; state.level += 1; leveled = true;
      if (state.level >= 100) {
        state.epoch += 1; state.epochExpMult = Number((1 + state.epoch * 0.3).toFixed(2));
        state.epochStarMult = Number((1 + state.epoch * 0.15).toFixed(2));
        state.epochWorkMult = Number((1 + state.epoch * 0.25).toFixed(2));
        state.level = 1; state.exp = 0; state.stars = 0;
        state.upgrades = { magnet: 0, refraction: 0, antigravity: 0, collector: 0 };
        state.upgradeStats = localUpStats(state.upgrades, state.loadout.bonuses);
        state.expNeed = expNeedFor(1);
        const [zh, en] = rankPairFor(1); state.rankZh = zh; state.rankEn = en;
        ascended = true; break;
      }
      state.expNeed = expNeedFor(state.level);
      const [zh, en] = rankPairFor(state.level); state.rankZh = zh; state.rankEn = en;
    }
    renderHud();
    if (ascended) playAscensionCeremony(state.epoch);
    else if (leveled) {
      playChord([523.25, 659.25, 783.99, 1046.5], 0.07);
      els.shell.classList.add("level-flash");
      setTimeout(() => els.shell.classList.remove("level-flash"), 900);
      showBanner(t().levelUp(fmtLv(state.level), activeLang() === "zh" ? state.rankZh : state.rankEn), "");
    }
  }

  function collectStarItem(item, mode) {
    if (item.collected) return;
    item.collected = true;
    const m = mode || "precision";
    if (m === "precision") bumpCombo(true);

    const inAg = isAntigravityActive(), inOc = isOverclockActive();
    const box = item.el.getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    item.el.remove();
    const idx = activeItems.indexOf(item);
    if (idx >= 0) activeItems.splice(idx, 1);

    const c = BAL.clicker || {};
    const ldB = (state.loadout && state.loadout.bonuses) || {};
    const ldExp = 1 + (ldB.expMultBonus || 0), ldStar = 1 + (ldB.starMultBonus || 0);
    const critMult = 1.5 + (ldB.critBonus || 0);
    const baseExp = (c.starBaseExp && c.starBaseExp[item.tier]) || 6;
    const baseStars = (c.starBaseStars && c.starBaseStars[item.tier]) || 1;
    const refMult = state.upgradeStats.refractionMult || 1;
    const agExp = inAg ? state.antigravityActiveMult : 1, agStar = inAg ? state.antigravityActiveStarMult : 1;
    const ocExp = inOc ? 2 : 1, ocStar = inOc ? 1.25 : 1;

    let estExp, estStars;
    const botHasCrit = m === "bot" && hasMechanic("botCrit");
    if (m === "bot") {
      if (botHasCrit) {
        estExp = Math.max(1, Math.round(baseExp * critMult * refMult * ldExp * agExp * ocExp * state.epochExpMult));
        estStars = Math.max(1, Math.round(baseStars * ldStar * agStar * ocStar * state.epochStarMult));
      } else {
        estExp = Math.max(1, Math.round(baseExp * (state.upgradeStats.collectorYield || 0.7) * refMult * ldExp * ocExp * state.epochExpMult));
        estStars = Math.max(1, Math.round(1 * ldStar * state.epochStarMult));
      }
    } else if (m === "magnet") {
      estExp = Math.max(1, Math.round(baseExp * refMult * ldExp * agExp * ocExp * state.epochExpMult));
      estStars = Math.max(1, Math.round(baseStars * ldStar * agStar * ocStar * state.epochStarMult));
    } else {
      const comboMult = 1 + Math.min(12, Math.max(0, state.combo - 1)) * 0.08;
      estExp = Math.max(1, Math.round(baseExp * critMult * comboMult * refMult * ldExp * agExp * ocExp * state.epochExpMult));
      estStars = Math.max(1, Math.round(baseStars * ldStar * agStar * ocStar * state.epochStarMult));
    }

    playStarChime(item.tier, Math.max(1, state.combo), inAg, botHasCrit ? "precision" : m);
    spawnSparks(cx, cy, m === "bot" ? "#34d399" : inAg ? "#c4b5fd" : item.tier === "gold" ? "#fde047" : item.tier === "surge" ? "#7dd3fc" : "#e2e8f0");
    const lbl = botHasCrit
      ? `🤖 ${t().critTag} +${estExp} · +${estStars}✦`
      : m === "bot"
      ? `🤖 ${t().rescueTag} +${estExp}`
      : m === "precision" && (item.tier === "gold" || inAg)
      ? `✦ ${t().critTag} +${estExp} · +${estStars}✦`
      : `+${estExp} EXP · +${estStars}✦`;
    spawnFloatText(cx, cy, lbl, botHasCrit ? "gold" : m === "bot" ? "emerald" : inAg ? "violet" : item.tier);

    // Mechanic: Star Split — precision clicking a Gold Star shatters into 2 bonus stars!
    if (m === "precision" && item.tier === "gold" && hasMechanic("starSplit")) {
      const splitCnt = Number((MECHANICS_DEF.starSplit && MECHANICS_DEF.starSplit.splitCount) || 2);
      for (let k = 0; k < splitCnt; k++) {
        setTimeout(() => spawnStar(k === 0 ? "surge" : "soft", inAg), 80 + k * 90);
      }
      spawnFloatText(cx, cy - 18, `✦ SPLIT ×${splitCnt}`, "violet");
    }

    let arrived = false, serverSnap = null, applied = false;
    function commit() {
      if (applied) return;
      applied = true;
      const glow = inAg ? "absorb-violet" : item.tier === "gold" ? "absorb-gold" : "absorb-glow";
      els.expDock.classList.add(glow); setTimeout(() => els.expDock.classList.remove(glow), 260);
      if (serverSnap) ingestSnapshot(serverSnap, false);
      else if (!hostConnected) applyLocalAward(estExp, estStars);
    }

    if (hostConnected) {
      callServerTool("vibe_collect_star", { tier: item.tier, combo: Math.max(1, state.combo), antigravity: inAg, overclock: inOc, auto: m === "bot", mode: m })
        .then((snap) => { serverSnap = snap; if (arrived && snap) ingestSnapshot(snap, false); })
        .catch(() => { if (arrived) applyLocalAward(estExp, estStars); });
    }
    animateFlyToExpBar(cx, cy, item.tier, item.size, () => { arrived = true; commit(); });
  }

  function interactSpecialEvent(item) {
    if (item.collected) return;
    const box = item.el.getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    if (item.kind === "bug") {
      item.hp -= 1;
      const pips = item.el.querySelectorAll(".hp-pip");
      if (pips[item.hp]) pips[item.hp].classList.add("lost");
      item.el.classList.remove("hit-shake"); void item.el.offsetWidth; item.el.classList.add("hit-shake");
      spawnSparks(cx, cy, "#fb7185");
      if (item.hp > 0) { playHitSound(false); spawnFloatText(cx, cy, `HIT! (${item.hp}/3)`, "rose"); return; }
      playHitSound(true);
    }
    item.collected = true; bumpCombo(true); item.el.remove();
    const idx = activeItems.indexOf(item); if (idx >= 0) activeItems.splice(idx, 1);

    const inAg = isAntigravityActive(), inOc = isOverclockActive();
    const ldB = (state.loadout && state.loadout.bonuses) || {};
    const ldExp = 1 + (ldB.expMultBonus || 0), ldStar = 1 + (ldB.starMultBonus || 0);
    const agExp = inAg ? state.antigravityActiveMult : 1, agStar = inAg ? state.antigravityActiveStarMult : 1;
    const refMult = state.upgradeStats.refractionMult || 1;
    const evRwMap = (BAL.clicker && BAL.clicker.eventRewards) || {};
    const rwDef = evRwMap[item.kind] || { exp: 90, stars: 6 };
    let estExp = Number(rwDef.exp || 90), estStars = Number(rwDef.stars || 6);
    if (item.kind === "bug") {
      estExp = Math.round(estExp * refMult * ldExp * agExp * (inOc ? 2 : 1) * state.epochExpMult);
      estStars = Math.round(estStars * ldStar * agStar * state.epochStarMult);
      showBanner(t().bugSquashed(estExp, estStars), "");
      for (let i = 0; i < 2; i++) setTimeout(() => spawnStar(i === 1 ? "gold" : "surge"), i * 110);
      // Mechanic: Bug Purge Overclock — squashing a bug grants 12s of 2× Overclock!
      if (hasMechanic("bugOverclock")) {
        const ocSec = Number((MECHANICS_DEF.bugOverclock && MECHANICS_DEF.bugOverclock.overclockSec) || 12);
        triggerOverclockMode(ocSec);
        spawnFloatText(cx, cy - 18, `⚡ PURGE 2× (${ocSec}s)`, "surge");
      }
    } else if (item.kind === "overclock") {
      estExp = Math.round(estExp * refMult * ldExp * agExp * state.epochExpMult);
      estStars = Math.round(estStars * ldStar * agStar * state.epochStarMult);
      triggerOverclockMode(20);
    } else if (item.kind === "harvest") {
      const stacks = Math.max(1, Number(item.stacks || 1));
      state.pendingHarvests = 0;
      estExp = Math.round(estExp * refMult * ldExp * agExp * (inOc ? 2 : 1) * state.epochExpMult) * stacks;
      estStars = Math.round(estStars * ldStar * agStar * state.epochStarMult) * stacks;
      playChord([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.05);
      spawnHarvestBurst(cx, cy);
      animateFlyToExpBar(cx, cy, "gemini", 44, () => {
        els.expDock.classList.add("absorb-gold");
        setTimeout(() => els.expDock.classList.remove("absorb-gold"), 320);
      });
      showBanner(t().harvestClaimed(estExp, estStars), "");
      for (let i = 0; i < Math.min(4, 2 + stacks); i++) setTimeout(() => spawnStar(i >= 2 ? "gold" : "surge"), i * 110);
      // Mechanic: Harvest Resonance — claiming Harvest Beacon immediately triggers Antigravity!
      if (hasMechanic("harvestResonance")) {
        triggerAntigravityMode(true);
        spawnFloatText(cx, cy - 18, "↑ RESONANCE!", "violet");
      }
    }
    spawnFloatText(cx, cy, `+${estExp} EXP · +${estStars}✦`, item.kind === "bug" ? "rose" : "gold");

    if (hostConnected) {
      const evPayload = { kind: item.kind, combo: Math.max(1, state.combo), antigravity: inAg, overclock: inOc };
      if (item.kind === "harvest" && item.stacks > 1) evPayload.count = item.stacks;
      callServerTool("vibe_collect_event", evPayload)
        .then((snap) => { if (snap) ingestSnapshot(snap, false); })
        .catch(() => applyLocalAward(estExp, estStars));
    } else applyLocalAward(estExp, estStars);
  }

  let pointerActive = false, pointerX = 0, pointerY = 0;
  els.sky.addEventListener("pointermove", (e) => {
    const rect = els.sky.getBoundingClientRect();
    pointerX = e.clientX - rect.left; pointerY = e.clientY - rect.top; pointerActive = true;
    const r = state.upgradeStats.magnetRadius || 0;
    if (r > 0) {
      els.magnetRing.style.width = r * 2 + "px"; els.magnetRing.style.height = r * 2 + "px";
      els.magnetRing.style.transform = `translate(${(pointerX - r).toFixed(1)}px, ${(pointerY - r).toFixed(1)}px)`;
      els.magnetRing.classList.add("active");
    } else els.magnetRing.classList.remove("active");
  });
  els.sky.addEventListener("pointerleave", () => { pointerActive = false; els.magnetRing.classList.remove("active"); });

  let botX = 120, botY = 180, botCooldownMs = 0, lastFrameAt = performance.now(), spawnAccMs = 0, hudTickMs = 0;

  function getNextSpawnIntervalMs() {
    const eff = effectiveLive();
    const st = BAL.spawnTiming || {};
    const idleMs = Number(st.idleSpawnMs || 16000);
    const actBase = Number(st.activeBaseSpawnMs || 8200);
    const actMin = Number(st.minActiveSpawnMs || 1500);
    const ocMult = Number(st.overclockMult || 0.72);
    const agMult = Number(st.antigravityMult || 0.46);
    const agMin = Number(st.minAntigravitySpawnMs || 520);
    let ms = eff.phase === "idle" ? idleMs : Math.max(actMin, Math.round(actBase / Math.max(1, Number(eff.spawnRateMult || 1.5))));
    if (isOverclockActive()) ms = Math.round(ms * ocMult);
    if (isAntigravityActive()) ms = Math.max(agMin, Math.round(ms * agMult));
    return ms;
  }

  let rafHandle = 0;
  function tick(now) {
    if (document.hidden) { rafHandle = 0; return; }
    const dt = Math.min(0.1, (now - lastFrameAt) / 1000);
    lastFrameAt = now;
    const rect = els.sky.getBoundingClientRect();

    spawnAccMs += dt * 1000;
    if (spawnAccMs >= getNextSpawnIntervalMs()) { spawnAccMs = 0; spawnStar(); }

    hudTickMs += dt * 1000;
    if (hudTickMs >= 250) {
      hudTickMs = 0;
      if (isAntigravityActive() || isAntigravityOnCooldown() || isOverclockActive() || els.shell.classList.contains("antigravity-on") || els.shell.classList.contains("overclock-on") || els.agCdPill.classList.contains("show")) {
        renderHud();
      }
    }

    const colInterval = state.upgradeStats.collectorIntervalMs || 0;
    if (colInterval > 0 && rect.width > 80) {
      botCooldownMs += dt * 1000;
      const tSec = now / 1000;
      const liveStars = activeItems.filter((it) => it.kind === "star" && !it.collected);
      let targetStar = liveStars.find((it) => it.landedAt > 0 && (it.restDurationMs - (now - it.landedAt)) <= 3800);
      if (!targetStar && liveStars.length >= 4) targetStar = liveStars.find((it) => it.y > 26 && it.y < rect.height - 24);
      let goalX = rect.width * 0.5 + Math.cos(tSec * 0.85) * (rect.width * 0.34);
      let goalY = rect.height * 0.46 + Math.sin(tSec * 1.35) * (rect.height * 0.22);
      const chasing = !!(targetStar && botCooldownMs >= colInterval * 0.65);
      if (chasing) { goalX = targetStar.x + targetStar.size / 2; goalY = targetStar.y + targetStar.size / 2; }
      els.collectorBot.classList.toggle("rescuing", chasing);
      botX += (goalX - botX) * Math.min(1, dt * (chasing ? 5.6 : 3.2));
      botY += (goalY - botY) * Math.min(1, dt * (chasing ? 5.6 : 3.2));
      els.collectorBot.style.transform = `translate(${(botX - 7).toFixed(1)}px, ${(botY - 7).toFixed(1)}px)`;
      if (targetStar && botCooldownMs >= colInterval && Math.hypot(botX - (targetStar.x + targetStar.size / 2), botY - (targetStar.y + targetStar.size / 2)) < 26) {
        botCooldownMs = 0; collectStarItem(targetStar, "bot");
      }
    }

    const agSpeed = isAntigravityActive() ? state.antigravityActiveSpeed : 1;
    const magRadius = pointerActive ? (state.upgradeStats.magnetRadius || 0) : 0;
    const magPull = state.upgradeStats.magnetPullSpeed || 0;

    for (let i = activeItems.length - 1; i >= 0; i--) {
      const s = activeItems[i];
      if (s.collected) continue;
      if (rect.width > s.size + 24) {
        const maxX = rect.width - s.size - 12;
        if (s.baseX > maxX) { s.baseX = maxX; s.x = Math.min(s.x, maxX); }
        else if (s.baseX < 12) { s.baseX = 12; s.x = Math.max(s.x, 12); }
      }
      const age = (now - s.bornAt) / 1000;

      if (s.kind === "bug" && s.landedAt > 0 && s.nextBiteAt > 0 && now >= s.nextBiteAt) {
        s.nextBiteAt = now + 3500;
        const victim = activeItems.find((it) => it.kind === "star" && !it.collected && it.tier !== "gold");
        if (victim) {
          victim.collected = true;
          const vb = victim.el.getBoundingClientRect();
          victim.el.remove();
          const vIdx = activeItems.indexOf(victim);
          if (vIdx >= 0) activeItems.splice(vIdx, 1);
          spawnSparks(vb.left + vb.width / 2, vb.top + vb.height / 2, "#fb7185");
          spawnFloatText(vb.left + vb.width / 2, vb.top + vb.height / 2, "🐞 -✦", "rose");
          if (vIdx < i) i--;
          continue;
        }
      }

      let beingPulled = false;
      if (s.kind === "star" && magRadius > 0) {
        const dx = pointerX - (s.x + s.size / 2), dy = pointerY - (s.y + s.size / 2), dist = Math.hypot(dx, dy);
        if (dist <= magRadius) {
          beingPulled = true;
          if (dist > 10) {
            const step = Math.min(dist - 8, magPull * (0.55 + 0.45 * (1 - dist / magRadius)) * dt);
            s.x += (dx / dist) * step; s.y += (dy / dist) * step; s.baseX = s.x;
            if (!s.reverse) s.targetY = Math.max(36, Math.min(rect.height - s.size - 20, s.y));
          }
          if (s.tier !== "gold" && dist <= 15) {
            s.coreDwellMs += dt * 1000;
            if (s.coreDwellMs >= 280) { collectStarItem(s, "magnet"); continue; }
          } else s.coreDwellMs = Math.max(0, s.coreDwellMs - dt * 600);
        } else s.coreDwellMs = 0;
      }
      if (s.kind === "star") s.el.classList.toggle("magnet-pulled", beingPulled);

      if (s.reverse) {
        if (!beingPulled) { s.y -= s.fallSpeed * agSpeed * 1.22 * dt; s.x = s.baseX + Math.sin(age * s.swayFreq * 1.6 + s.phaseOff) * s.swayAmp; }
        s.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`;
        if (s.y < -s.size - 16) { s.el.remove(); activeItems.splice(i, 1); }
        continue;
      }

      if (!beingPulled && s.y < s.targetY) {
        s.y = Math.min(s.targetY, s.y + s.fallSpeed * dt);
        s.x = s.baseX + Math.sin(age * s.swayFreq + s.phaseOff) * s.swayAmp;
        s.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`;
      } else {
        if (!s.landedAt) { s.landedAt = now; if (s.kind === "bug") s.nextBiteAt = now + 3500; }
        const restElapsed = now - s.landedAt;
        if (s.persistent && rect.width > 80 && rect.height > 100) {
          s.x = Math.max(18, Math.min(rect.width - s.size - 18, s.x));
          s.targetY = Math.max(44, Math.min(rect.height - s.size - 34, s.targetY));
        }
        const renderY = beingPulled ? s.y : s.targetY + Math.sin(age * (s.persistent ? 1.5 : 2.2) + s.phaseOff) * (s.persistent ? 5.2 : 3.5);
        s.el.style.transform = `translate(${s.x.toFixed(1)}px, ${renderY.toFixed(1)}px)`;
        if (s.persistent) continue;
        if (restElapsed >= s.restDurationMs - 2400 && !s.el.classList.contains("expiring")) s.el.classList.add("expiring");
        if (restElapsed >= s.restDurationMs) {
          if (s.kind === "bug") {
            const b = s.el.getBoundingClientRect();
            spawnFloatText(b.left + b.width / 2, b.top + b.height / 2, t().bugFled, "soft");
          }
          s.el.remove(); activeItems.splice(i, 1);
        }
      }
    }
    rafHandle = requestAnimationFrame(tick);
  }

  // =========================================================================
  // 8. Controls, Workspace Actions & Polling
  // =========================================================================
  function toggleDrawer(target) {
    [[els.upDrawer, els.btnUpgrades], [els.medalDrawer, els.btnMedals], [els.simDrawer, els.btnSim]].forEach(([dr, btn]) => {
      const nextOpen = dr === target ? !dr.classList.contains("open") : false;
      dr.classList.toggle("open", nextOpen); btn.classList.toggle("active", nextOpen);
    });
  }

  function toggleWorkspace(force) {
    const next = force !== undefined ? !!force : !els.workspaceCol.classList.contains("open");
    els.workspaceCol.classList.toggle("open", next);
    els.btnLab.classList.toggle("active", next);
  }

  els.btnLab.addEventListener("click", () => { toggleWorkspace(); markVisitedStages(["lab", "inbox", "pipeline"]); });
  els.btnWsClose.addEventListener("click", () => toggleWorkspace(false));
  els.miniProjStrip.addEventListener("click", () => { if (window.innerWidth < 720) toggleWorkspace(true); markVisitedStages(["lab", "inbox", "pipeline"]); });
  els.btnUpgrades.addEventListener("click", () => { toggleDrawer(els.upDrawer); markVisitedStages(["shop", "advanced_upgrades"]); });
  els.btnMedals.addEventListener("click", () => { toggleDrawer(els.medalDrawer); markVisitedStages(["medals"]); });
  els.medalPill.addEventListener("click", () => { toggleDrawer(els.medalDrawer); markVisitedStages(["medals"]); });
  els.btnSim.addEventListener("click", () => toggleDrawer(els.simDrawer));

  // Non-blocking Unlock Whisper Card actions
  els.btnUnlockDismiss.addEventListener("click", () => {
    const sid = els.unlockCard.dataset.stageId;
    if (sid) sendProgAction("ack_tip", sid);
  });
  els.btnUnlockCta.addEventListener("click", () => {
    const sid = els.unlockCard.dataset.stageId;
    const act = els.unlockCard.dataset.action;
    if (sid) sendProgAction("visit", sid);
    if (act === "open_upgrades") {
      if (!els.upDrawer.classList.contains("open")) toggleDrawer(els.upDrawer);
    } else if (act === "open_medals") {
      if (!els.medalDrawer.classList.contains("open")) toggleDrawer(els.medalDrawer);
    } else if (act === "open_lab") {
      state.wsTab = "lab";
      if (window.innerWidth < 720) toggleWorkspace(true);
      renderWorkspace();
    } else if (act === "open_rules") {
      state.wsTab = "rules";
      if (window.innerWidth < 720) toggleWorkspace(true);
      renderWorkspace();
    } else if (act === "open_mcps") {
      state.wsTab = "mcps";
      if (window.innerWidth < 720) toggleWorkspace(true);
      renderWorkspace();
    }
  });

  els.btnJumpStage.addEventListener("click", () => sendProgAction("jump_next_stage"));
  els.btnPreviewAll.addEventListener("click", () => sendProgAction("toggle_preview"));

  els.btnLang.addEventListener("click", () => {
    state.lang = activeLang() === "zh" ? "en" : "zh";
    renderHud();
    if (hostConnected) callServerTool("vibe_set_pref", { lang: state.lang }).catch(() => {});
  });

  els.btnSound.addEventListener("click", () => {
    state.sound = !state.sound;
    renderHud();
    if (hostConnected) callServerTool("vibe_set_pref", { sound: state.sound }).catch(() => {});
  });

  let buyingInFlight = false;
  els.upGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-buy]");
    if (!btn || btn.disabled || buyingInFlight) return;
    const uid = btn.dataset.buy;
    const cost = (state.upgradeStats.costs && state.upgradeStats.costs[uid]) || 999999;
    if (state.stars < cost) return;
    if (hostConnected && state.serverStale) { showBanner(t().staleToast, ""); renderUpgradesDrawer(); return; }

    const flash = (lv) => {
      btn.classList.remove("bought-flash"); void btn.offsetWidth; btn.classList.add("bought-flash");
      showBanner(t().boughtBanner(t().upgrades[uid].name, lv), uid === "antigravity" ? "violet" : "");
    };
    if (hostConnected) {
      buyingInFlight = true;
      callServerTool("vibe_buy_upgrade", { upgradeId: uid })
        .then((snap) => {
          if (!snap) { state.serverStale = true; showBanner(t().staleToast, ""); renderUpgradesDrawer(); return; }
          if (snap.ok === false) { ingestSnapshot(snap, false); showBanner(snap.error || t().staleToast, ""); return; }
          playChord([659.25, 880, 1046.5], 0.05); ingestSnapshot(snap, false); flash(snap.newLevel || state.upgrades[uid] || 1);
        })
        .catch(() => { state.serverStale = true; showBanner(t().staleToast, ""); renderUpgradesDrawer(); })
        .finally(() => { buyingInFlight = false; });
    } else {
      playChord([659.25, 880, 1046.5], 0.05);
      state.stars -= cost; state.upgrades[uid] = (state.upgrades[uid] || 0) + 1;
      state.upgradeStats = localUpStats(state.upgrades, state.loadout.bonuses); renderHud(); flash(state.upgrades[uid]);
    }
  });

  // Workspace Sub-Tabs Switcher
  els.wsNav.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-wstab]");
    if (!btn) return;
    state.wsTab = btn.dataset.wstab;
    if (state.wsTab === "rules") markVisitedStages(["agents_rules"]);
    else if (state.wsTab === "mcps") markVisitedStages(["mcp_sets"]);
    else markVisitedStages(["lab", "inbox", "pipeline"]);
    renderWorkspace();
  });

  // Loadout Helpers & Handlers (Vibe Cards + Virtual MCP Synergy Sets)
  let loadoutInFlight = false;
  function notifyNewSynergies(prevSets, nextSets) {
    const prevMap = Object.fromEntries((prevSets || []).map((s) => [s.setId, s.count]));
    const gained = (nextSets || []).find((s) => s.count > (prevMap[s.setId] || 0));
    if (gained) {
      playChord([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.05);
      showBanner(t().setActivatedBanner(activeLang() === "zh" ? gained.nameZh : gained.nameEn, gained.count), "gold-ascend");
    }
  }

  function handleRuleToggle(ruleId) {
    if (!ruleId || loadoutInFlight) return;
    if (hostConnected) {
      loadoutInFlight = true;
      callServerTool("vibe_toggle_rule", { ruleId })
        .then((snap) => {
          if (!snap) return;
          ingestSnapshot(snap, false);
          if (snap.ok === false) showBanner(snap.error || t().slotsFull, "");
          else playChord([587.33, 880], 0.04);
        })
        .catch(() => {})
        .finally(() => { loadoutInFlight = false; });
    } else {
      const eq = state.loadout.equippedRules, maxR = LOADOUT_CFG.maxRuleSlots || 3;
      const idx = eq.indexOf(ruleId);
      if (idx >= 0) eq.splice(idx, 1);
      else if (eq.length < maxR) eq.push(ruleId);
      else { showBanner(t().slotsFull, ""); return; }
      state.loadout.bonuses = computeLocalLoadoutBonuses(state.loadout);
      state.upgradeStats = localUpStats(state.upgrades, state.loadout.bonuses);
      state.epochWorkMult = Number(((1 + state.epoch * 0.25) * (1 + state.loadout.bonuses.workMultBonus)).toFixed(2));
      playChord([587.33, 880], 0.04);
      renderHud();
    }
  }

  els.agentsCodePreview.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-toggle-rule]");
    if (btn) handleRuleToggle(btn.dataset.toggleRule);
  });
  els.rulesGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-toggle-rule]");
    if (btn && !btn.disabled) handleRuleToggle(btn.dataset.toggleRule);
  });
  els.rulesFilterBar.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-rule-filter]");
    if (!btn) return;
    state.ruleFilter = btn.dataset.ruleFilter;
    renderRulesTab();
  });

  els.forgeActions.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-forge]");
    if (!btn || btn.disabled || loadoutInFlight) return;
    const mode = btn.dataset.forge;
    const args = mode === "cur" ? { useCurrency: true } : { count: mode === "5" ? 5 : 1 };
    if (hostConnected) {
      loadoutInFlight = true;
      callServerTool("vibe_forge_rule", args)
        .then((snap) => {
          if (!snap) return;
          if (snap.ok === false) { ingestSnapshot(snap, false); showBanner(snap.error || "", ""); return; }
          const forged = snap.forged || [];
          state.lastForged = forged;
          ingestSnapshot(snap, false);
          playChord([523.25, 659.25, 783.99, 1046.5], 0.05);
          if (forged.length) {
            const top = forged[0];
            showBanner(t().forgedBanner(forged.length, activeLang() === "zh" ? top.nameZh : top.nameEn), "violet");
          }
        })
        .catch(() => {})
        .finally(() => { loadoutInFlight = false; });
    } else {
      const owned = new Set(state.loadout.ownedRules);
      const pool = AGENTS_RULES.filter((r) => !owned.has(r.id));
      if (!pool.length) return;
      const cnt = mode === "5" ? Math.min(5, pool.length) : 1;
      const cost = mode === "5" ? (LOADOUT_CFG.ruleForge5CostStars || 125) : (LOADOUT_CFG.ruleForgeCostStars || 28);
      if (mode !== "cur" && state.stars < cost) return;
      if (mode !== "cur") state.stars -= cost;
      const forged = [];
      for (let i = 0; i < cnt && pool.length; i++) {
        const pick = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
        state.loadout.ownedRules.push(pick.id);
        forged.push({ id: pick.id, nameZh: pick.nameZh, nameEn: pick.nameEn, rarity: pick.rarity });
      }
      state.lastForged = forged;
      playChord([523.25, 659.25, 783.99, 1046.5], 0.05);
      if (forged.length) showBanner(t().forgedBanner(forged.length, activeLang() === "zh" ? forged[0].nameZh : forged[0].nameEn), "violet");
      renderHud();
    }
  });

  function handleMcpToggle(mcpId) {
    if (!mcpId || loadoutInFlight) return;
    const prevSets = (state.loadout.bonuses && state.loadout.bonuses.activeSets) || [];
    if (hostConnected) {
      loadoutInFlight = true;
      callServerTool("vibe_toggle_mcp", { mcpId })
        .then((snap) => {
          if (!snap) return;
          ingestSnapshot(snap, false);
          if (snap.ok === false) showBanner(snap.error || t().slotsFull, "");
          else {
            playChord([587.33, 880], 0.04);
            notifyNewSynergies(prevSets, snap.loadout && snap.loadout.bonuses && snap.loadout.bonuses.activeSets);
          }
        })
        .catch(() => {})
        .finally(() => { loadoutInFlight = false; });
    } else {
      const eq = state.loadout.equippedMcps, maxM = LOADOUT_CFG.maxMcpSlots || 3;
      const idx = eq.indexOf(mcpId);
      if (idx >= 0) eq.splice(idx, 1);
      else if (eq.length < maxM) eq.push(mcpId);
      else { showBanner(t().slotsFull, ""); return; }
      state.loadout.bonuses = computeLocalLoadoutBonuses(state.loadout);
      state.upgradeStats = localUpStats(state.upgrades, state.loadout.bonuses);
      state.epochWorkMult = Number(((1 + state.epoch * 0.25) * (1 + state.loadout.bonuses.workMultBonus)).toFixed(2));
      playChord([587.33, 880], 0.04);
      notifyNewSynergies(prevSets, state.loadout.bonuses.activeSets);
      renderHud();
    }
  }

  function handleMcpUnlock(mcpId) {
    if (!mcpId || loadoutInFlight) return;
    const prevSets = (state.loadout.bonuses && state.loadout.bonuses.activeSets) || [];
    if (hostConnected) {
      loadoutInFlight = true;
      callServerTool("vibe_unlock_mcp", { mcpId })
        .then((snap) => {
          if (!snap) return;
          ingestSnapshot(snap, false);
          if (snap.ok === false) { showBanner(snap.error || "", ""); return; }
          playChord([659.25, 880, 1046.5], 0.05);
          showBanner(t().unlockedMcpBanner(snap.unlockedMcp || mcpId), "emerald");
          notifyNewSynergies(prevSets, snap.loadout && snap.loadout.bonuses && snap.loadout.bonuses.activeSets);
        })
        .catch(() => {})
        .finally(() => { loadoutInFlight = false; });
    } else {
      const m = MCPS_BY_ID[mcpId];
      if (!m || state.stars < m.costStars || state.totalRep < m.costRep) return;
      state.stars -= m.costStars;
      state.loadout.ownedMcps.push(mcpId);
      if (state.loadout.equippedMcps.length < (LOADOUT_CFG.maxMcpSlots || 3)) state.loadout.equippedMcps.push(mcpId);
      state.loadout.bonuses = computeLocalLoadoutBonuses(state.loadout);
      state.upgradeStats = localUpStats(state.upgrades, state.loadout.bonuses);
      state.epochWorkMult = Number(((1 + state.epoch * 0.25) * (1 + state.loadout.bonuses.workMultBonus)).toFixed(2));
      playChord([659.25, 880, 1046.5], 0.05);
      showBanner(t().unlockedMcpBanner(m.name), "emerald");
      notifyNewSynergies(prevSets, state.loadout.bonuses.activeSets);
      renderHud();
    }
  }

  els.mcpActiveSlots.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-toggle-mcp]");
    if (btn) handleMcpToggle(btn.dataset.toggleMcp);
  });
  els.mcpFilterBar.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-mcp-filter]");
    if (!btn) return;
    state.mcpFilter = btn.dataset.mcpFilter;
    renderMcpsTab();
  });
  els.mcpSetsList.addEventListener("click", (e) => {
    const uBtn = e.target.closest("[data-unlock-mcp]");
    if (uBtn && !uBtn.disabled) { handleMcpUnlock(uBtn.dataset.unlockMcp); return; }
    const tBtn = e.target.closest("[data-toggle-mcp]");
    if (tBtn && !tBtn.disabled) handleMcpToggle(tBtn.dataset.toggleMcp);
  });

  // Workspace Track Switcher
  els.trackTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-track]");
    if (!btn) return;
    const tid = btn.dataset.track;
    if (hostConnected) {
      callServerTool("vibe_switch_track", { trackId: tid }).then((s) => { if (s) ingestSnapshot(s, false); }).catch(() => {});
    } else {
      state.idler.activeTrack = tid;
      const td = TRACK_DEFS[tid];
      if (td && td.projects && td.projects[0]) state.idler.activeProject = { ...td.projects[0], progress: { research: 0, build: 0, verify: 0 }, overallPct: 0, neededDomain: "research" };
      renderHud();
    }
  });

  // Workspace Project Selector
  els.pipelineGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-select-proj]");
    if (!btn || btn.disabled) return;
    const pid = btn.dataset.selectProj;
    if (hostConnected) {
      callServerTool("vibe_select_project", { projectId: pid }).then((s) => { if (s) ingestSnapshot(s, false); }).catch(() => {});
    }
  });

  // Workspace Inbox Decision Handler
  els.inboxList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-mail-uid]");
    if (!btn) return;
    const uid = btn.dataset.mailUid, choiceIndex = Number(btn.dataset.choice || 0);
    if (hostConnected) {
      callServerTool("vibe_resolve_inbox", { uid, choiceIndex })
        .then((snap) => {
          if (!snap) return;
          playChord([587.33, 783.99, 1046.5], 0.05);
          ingestSnapshot(snap, false);
          if (snap.overclockSec > 0) triggerOverclockMode(snap.overclockSec);
          const msg = activeLang() === "zh" ? snap.replyZh : snap.replyEn;
          if (msg) showBanner(msg, "emerald");
        })
        .catch(() => {});
    }
  });

  function applyThemeSelection(nextTheme) {
    state.theme = nextTheme;
    renderElementTheme();
    if (hostConnected) callServerTool("vibe_set_pref", { theme: state.theme }).catch(() => {});
  }
  function applySchemeSelection(nextScheme) {
    state.colorScheme = nextScheme;
    renderElementTheme();
    if (hostConnected) callServerTool("vibe_set_pref", { colorScheme: state.colorScheme }).catch(() => {});
  }

  // Clickable topbar element pill popover
  els.elemPill.addEventListener("click", (e) => {
    e.stopPropagation();
    els.themePop.classList.toggle("open");
  });
  els.themePop.addEventListener("click", (e) => {
    e.stopPropagation();
    const tBtn = e.target.closest("[data-theme]");
    if (tBtn) { applyThemeSelection(tBtn.dataset.theme); return; }
    const sBtn = e.target.closest("[data-scheme]");
    if (sBtn) { applySchemeSelection(sBtn.dataset.scheme); return; }
  });
  document.addEventListener("click", (e) => {
    if (els.themePop.classList.contains("open") && !els.themePop.contains(e.target) && e.target !== els.elemPill) {
      els.themePop.classList.remove("open");
    }
  });

  // Test Drawer Controls
  els.simDrawer.addEventListener("click", (e) => {
    const tBtn = e.target.closest("[data-theme]");
    if (tBtn) { applyThemeSelection(tBtn.dataset.theme); return; }
    const sBtn = e.target.closest("[data-scheme]");
    if (sBtn) { applySchemeSelection(sBtn.dataset.scheme); return; }
    const btn = e.target.closest("[data-sim]");
    if (!btn) return;
    state.simMode = btn.dataset.sim;
    els.simDrawer.querySelectorAll("[data-sim]").forEach((b) => b.classList.toggle("active", b.dataset.sim === state.simMode));
    spawnAccMs = getNextSpawnIntervalMs() * 0.72;
    renderHud();
    if (state.simMode !== "real") spawnStar(state.simMode === "xhigh" ? "gold" : state.simMode === "high" ? "surge" : "soft");
  });

  document.getElementById("btn-drop-one").addEventListener("click", () => spawnStar());
  document.getElementById("btn-drop-bug").addEventListener("click", () => spawnSpecialEvent("bug"));
  document.getElementById("btn-drop-oc").addEventListener("click", () => spawnSpecialEvent("overclock"));
  document.getElementById("btn-drop-hv").addEventListener("click", () => spawnSpecialEvent("harvest"));
  document.getElementById("btn-trigger-ag").addEventListener("click", () => triggerAntigravityMode(true));

  const simTool = (tool) => {
    if (hostConnected) callServerTool("vibe_sim_tool", { tool }).then((s) => { if (s) ingestSnapshot(s, false); }).catch(() => {});
  };
  document.getElementById("btn-sim-read").addEventListener("click", () => simTool("read_file"));
  document.getElementById("btn-sim-edit").addEventListener("click", () => simTool("edit_file"));
  document.getElementById("btn-sim-run").addEventListener("click", () => simTool("run_command"));
  document.getElementById("btn-sim-inbox").addEventListener("click", () => simTool("__inbox__"));

  // Artifact Gallery Thumbnail Selector + 3D Tilt / Specular Sheen / Click-to-Flip Showcase
  if (els.artGrid) {
    els.artGrid.addEventListener("click", (e) => {
      const tile = e.target.closest("[data-art-id]");
      if (!tile) return;
      state.selectedArtifactId = tile.dataset.artId;
      state.artFlipped = false;
      renderWorkspace();
    });
  }
  if (els.artPreview) {
    els.artPreview.addEventListener("mousemove", (e) => {
      const scene = e.target.closest(".art-stage-scene");
      if (!scene || state.artFlipped) return;
      const card = scene.querySelector(".art-stage-card");
      if (!card) return;
      const rect = scene.getBoundingClientRect();
      const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
      const rx = ((0.5 - py) * 14).toFixed(2);
      const ry = ((px - 0.5) * 18).toFixed(2);
      card.classList.add("tilting");
      card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) scale(1.015)`;
      const sheen = card.querySelector(".art-sheen");
      if (sheen) {
        sheen.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        sheen.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
        sheen.style.setProperty("--sheen", "1");
      }
    });
    els.artPreview.addEventListener("mouseleave", () => {
      const card = els.artPreview.querySelector(".art-stage-card");
      if (!card) return;
      card.classList.remove("tilting");
      if (!state.artFlipped) card.style.transform = "";
      const sheen = card.querySelector(".art-sheen");
      if (sheen) sheen.style.setProperty("--sheen", "0");
    });
    els.artPreview.addEventListener("click", (e) => {
      const scene = e.target.closest("[data-art-flip]");
      if (!scene) return;
      state.artFlipped = !state.artFlipped;
      playChord(state.artFlipped ? [587.33, 880] : [659.25, 523.25], 0.035);
      const card = scene.querySelector(".art-stage-card");
      if (card) {
        card.classList.remove("tilting");
        card.style.transform = "";
        card.classList.toggle("flipped", state.artFlipped);
      }
      renderWorkspace();
    });
  }

  // Konami Code Secret Backdoor (↑ ↑ ↓ ↓ ← → ← → B A) for Developer Console
  const KONAMI_SEQ = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let konamiIdx = 0;
  window.addEventListener("keydown", (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === KONAMI_SEQ[konamiIdx]) {
      konamiIdx += 1;
      if (konamiIdx === KONAMI_SEQ.length) {
        konamiIdx = 0;
        state.devUnlocked = !state.devUnlocked;
        playChord(state.devUnlocked ? [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5] : [659.25, 523.25, 392.0], 0.055);
        showBanner(state.devUnlocked ? t().devOnBanner : t().devOffBanner, state.devUnlocked ? "violet" : "");
        if (!state.devUnlocked && els.simDrawer.classList.contains("open")) toggleDrawer(els.simDrawer);
        else if (state.devUnlocked && !els.simDrawer.classList.contains("open")) toggleDrawer(els.simDrawer);
        renderHud();
      }
    } else {
      konamiIdx = key === KONAMI_SEQ[0] ? 1 : 0;
    }
  });

  if (els.btnHideDev) {
    els.btnHideDev.addEventListener("click", () => {
      state.devUnlocked = false;
      if (els.simDrawer.classList.contains("open")) toggleDrawer(els.simDrawer);
      showBanner(t().devOffBanner, "");
      renderHud();
    });
  }

  // Two-step confirmation on Reset to prevent accidental save wipes
  let resetConfirmTimer = null;
  els.btnReset.addEventListener("click", () => {
    if (!resetConfirmTimer) {
      els.btnReset.textContent = t().resetConfirm;
      els.btnReset.classList.add("danger");
      resetConfirmTimer = setTimeout(() => {
        resetConfirmTimer = null;
        els.btnReset.classList.remove("danger");
        els.btnReset.textContent = t().reset;
      }, 3200);
      return;
    }
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = null;
    els.btnReset.classList.remove("danger");
    els.btnReset.textContent = t().reset;
    state.antigravityUntil = 0; state.antigravityCooldownUntil = 0; state.overclockUntil = 0;
    state.pendingHarvests = 0; state.unlockedArtifacts = []; state.selectedArtifactId = null;
    state.telemetry = { harvestsClaimed: 0, totalRealTurns: 0, modelElementTurns: {} };
    if (hostConnected) {
      callServerTool("vibe_reset_progress", {}).then((s) => { if (s) ingestSnapshot(s, true); }).catch(() => {});
    } else {
      state.epoch = 0; state.epochExpMult = 1; state.epochStarMult = 1; state.epochWorkMult = 1;
      state.level = 1; const [zh, en] = rankPairFor(1); state.rankZh = zh; state.rankEn = en;
      state.exp = 0; state.expNeed = expNeedFor(1); state.stars = 0; state.totalStars = 0;
      state.upgrades = { magnet: 0, refraction: 0, antigravity: 0, collector: 0 };
      state.loadout = defaultLoadoutState();
      state.progression = { unlocked: {}, unlockedIds: [], pendingTips: [], unseenBadges: [], previewAll: false, nextMilestone: null, mcpVisibleMaxTier: 1, nextMcpTier: { tier: 2, rep: 12 } };
      state.wsTab = "lab";
      state.lastForged = [];
      state.totalRep = 0;
      state.upgradeStats = localUpStats(state.upgrades, state.loadout.bonuses);
      state.idler = defaultIdlerState();
      els.skyHint.classList.remove("faded"); renderHud();
    }
  });

  // Power-saving visibility handling: pause rAF & polling when pane is hidden; resume & poll cleanly when visible
  let pollInFlight = false;
  function pollOnce() {
    if (!hostConnected || pollInFlight || document.hidden) return;
    pollInFlight = true;
    callServerTool("vibe_poll_state", {})
      .then((snap) => { if (snap) ingestSnapshot(snap, false); })
      .catch(() => {})
      .finally(() => { pollInFlight = false; });
  }
  setInterval(pollOnce, 1250);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      lastFrameAt = performance.now();
      if (!rafHandle) rafHandle = requestAnimationFrame(tick);
      pollOnce();
    }
  });

  renderHud();
  connectToHost();
  rafHandle = requestAnimationFrame(tick);
  setTimeout(() => { if (activeItems.length === 0 && !document.hidden) spawnStar("soft"); }, 850);
})();
