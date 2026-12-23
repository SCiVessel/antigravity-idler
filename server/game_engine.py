import base64
import copy
import json
import math
import os
import random
import tempfile
import time

from content_loader import PLUGIN_ROOT, load_content

SERVER_VERSION = "0.1.0"


class GameEngine:
    def __init__(self, data_dir):
        self.data_dir = data_dir
        self._json_cache = {}
        self._asset_cache = {}
        self._ensure_data_dir()

    def _ensure_data_dir(self):
        try:
            os.makedirs(self.data_dir, exist_ok=True)
        except Exception:
            self.data_dir = os.path.join(tempfile.gettempdir(), "vibe-idle-data")
            os.makedirs(self.data_dir, exist_ok=True)
        self.save_path = os.path.join(self.data_dir, "save.json")
        self.live_path = os.path.join(self.data_dir, "live_status.json")
        self.events_path = os.path.join(self.data_dir, "events.ndjson")
        self.override_dir = os.path.join(self.data_dir, "content_overrides")

    def content(self):
        return load_content(override_dir=self.override_dir)

    # ------------------------------------------------------------------
    # JSON I/O (mtime-cached reads + retry-hardened atomic writes)
    # ------------------------------------------------------------------
    def _safe_load(self, path, default):
        try:
            st = os.stat(path)
            sig = (st.st_mtime_ns, st.st_size)
            cached = self._json_cache.get(path)
            if cached is not None and cached[0] == sig:
                return copy.deepcopy(cached[1])
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, dict):
                    self._json_cache[path] = (sig, data)
                    return copy.deepcopy(data)
                return default
        except Exception:
            return default

    def _safe_write(self, path, data):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        tmp = f"{path}.{os.getpid()}.{int(time.time() * 1000000)}.tmp"
        try:
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
            for attempt in range(4):
                try:
                    os.replace(tmp, path)
                    try:
                        st = os.stat(path)
                        self._json_cache[path] = ((st.st_mtime_ns, st.st_size), copy.deepcopy(data))
                    except Exception:
                        self._json_cache.pop(path, None)
                    return
                except OSError:
                    if attempt < 3:
                        time.sleep(0.025 * (attempt + 1))
                    else:
                        raise
        finally:
            if os.path.exists(tmp):
                try:
                    os.remove(tmp)
                except Exception:
                    pass

    # ------------------------------------------------------------------
    # Balance & Content Helpers
    # ------------------------------------------------------------------
    def exp_for_level(self, level):
        cfg = self.content()["balance"]["expCurve"]
        max_lv = int(cfg.get("maxLevelBeforeAscend", 99))
        lv = max(1, min(max_lv, int(level)))
        base = float(cfg["base"]) * math.pow(lv, float(cfg["exponent"]))
        mid = 1.0 + max(0, lv - int(cfg["midStartLevel"])) * float(cfg["midSlope"])
        late = 1.0 + max(0, lv - int(cfg["lateStartLevel"])) * float(cfg["lateSlope"])
        return int(round(base * mid * late))

    def rank_for_level(self, level):
        ranks = self.content()["ranks"]
        idx = max(0, min(len(ranks) - 1, int(level) - 1))
        r = ranks[idx]
        return r["zh"], r["en"]

    def medal_for_epoch(self, epoch):
        ep = max(0, int(epoch))
        if ep <= 0:
            return None
        tiers = self.content()["medalTiers"]
        chosen = tiers[0]
        for tier in tiers:
            if ep >= int(tier["minEpoch"]):
                chosen = tier
        return chosen

    def epoch_bonuses(self, epoch):
        ep = max(0, int(epoch))
        cfg = self.content()["balance"]["prestige"]
        return {
            "expMult": round(1.0 + ep * float(cfg["expMultPerEpoch"]), 2),
            "starMult": round(1.0 + ep * float(cfg["starMultPerEpoch"]), 2),
            "workMult": round(1.0 + ep * float(cfg.get("workMultPerEpoch", 0.25)), 2),
        }

    def upgrade_cost(self, uid, cur_lv):
        cfg = self.content()["balance"]["upgrades"][uid]
        return int(round(float(cfg["baseCost"]) * math.pow(float(cfg["costGrowth"]), max(0, int(cur_lv)))))

    def compute_loadout_bonuses(self, loadout):
        content = self.content()
        rules_by_id = {r["id"]: r for r in content.get("agentsRules") or []}
        mcps_by_id = {m["id"]: m for m in content.get("mcps") or []}
        sets_by_id = {s["id"]: s for s in content.get("mcpSets") or []}

        totals = {
            "expMultBonus": 0.0,
            "starMultBonus": 0.0,
            "workMultBonus": 0.0,
            "critBonus": 0.0,
            "goldChanceBonus": 0.0,
            "agDurationBonus": 0.0,
            "magnetPxBonus": 0,
        }

        mechanics = set()

        def add_eff(eff):
            if not isinstance(eff, dict):
                return
            totals["expMultBonus"] += float(eff.get("expMult") or 0.0)
            totals["starMultBonus"] += float(eff.get("starMult") or 0.0)
            totals["workMultBonus"] += float(eff.get("workMult") or 0.0)
            totals["critBonus"] += float(eff.get("critBonus") or 0.0)
            totals["goldChanceBonus"] += float(eff.get("goldChance") or 0.0)
            totals["agDurationBonus"] += float(eff.get("agDuration") or 0.0)
            totals["magnetPxBonus"] += int(eff.get("magnetPx") or 0)
            m_one = eff.get("mechanic")
            if isinstance(m_one, str) and m_one:
                mechanics.add(m_one)
            for m_item in (eff.get("mechanics") or []):
                if isinstance(m_item, str) and m_item:
                    mechanics.add(m_item)

        for rid in (loadout.get("equippedRules") or []):
            r = rules_by_id.get(rid)
            if r:
                add_eff(r.get("effects"))

        set_counts = {}
        for mid in (loadout.get("equippedMcps") or []):
            m = mcps_by_id.get(mid)
            if m:
                add_eff(m.get("effects"))
                sid = m.get("setId")
                if sid:
                    set_counts[sid] = set_counts.get(sid, 0) + 1

        active_sets = []
        for sid, cnt in set_counts.items():
            sdef = sets_by_id.get(sid)
            if not sdef or cnt < 2:
                continue
            eff = sdef.get("bonus3") if cnt >= 3 else sdef.get("bonus2")
            add_eff(eff)
            active_sets.append({
                "setId": sid,
                "nameZh": sdef.get("nameZh", sid),
                "nameEn": sdef.get("nameEn", sid),
                "count": min(3, cnt),
                "effects": eff or {},
            })

        totals["expMultBonus"] = round(totals["expMultBonus"], 3)
        totals["starMultBonus"] = round(totals["starMultBonus"], 3)
        totals["workMultBonus"] = round(totals["workMultBonus"], 3)
        totals["critBonus"] = round(totals["critBonus"], 3)
        totals["goldChanceBonus"] = round(min(0.45, totals["goldChanceBonus"]), 3)
        totals["agDurationBonus"] = round(min(12.0, totals["agDurationBonus"]), 1)
        totals["magnetPxBonus"] = min(140, int(totals["magnetPxBonus"]))
        totals["activeSets"] = active_sets
        totals["mechanics"] = sorted(mechanics)
        return totals

    def compute_upgrade_stats(self, upgrades, loadout_bonuses=None):
        ucfg = self.content()["balance"]["upgrades"]
        ld = loadout_bonuses or {}
        u_mag = max(0, int(upgrades.get("magnet") or 0))
        u_ref = max(0, int(upgrades.get("refraction") or 0))
        u_ag = max(0, int(upgrades.get("antigravity") or 0))
        u_col = max(0, int(upgrades.get("collector") or 0))

        m_cfg = ucfg["magnet"]
        r_cfg = ucfg["refraction"]
        a_cfg = ucfg["antigravity"]
        c_cfg = ucfg["collector"]

        base_mag_r = 0 if u_mag == 0 else int(m_cfg["baseRadius"] + (u_mag - 1) * m_cfg["radiusPerLevel"])
        mag_r = 0 if base_mag_r == 0 else base_mag_r + int(ld.get("magnetPxBonus") or 0)
        base_ag_dur = 0.0 if u_ag == 0 else min(float(a_cfg["maxDuration"]), round(float(a_cfg["baseDuration"]) + (u_ag - 1) * float(a_cfg["durationPerLevel"]), 1))
        ag_dur = 0.0 if base_ag_dur == 0 else round(base_ag_dur + float(ld.get("agDurationBonus") or 0.0), 1)

        return {
            "magnetRadius": mag_r,
            "magnetPullSpeed": 0 if u_mag == 0 else int(m_cfg["basePullSpeed"] + (u_mag - 1) * m_cfg["pullSpeedPerLevel"]),
            "refractionMult": round(1.0 + u_ref * float(r_cfg["expMultPerLevel"]), 2),
            "antigravityLevel": u_ag,
            "antigravityChance": 0.0 if u_ag == 0 else min(float(a_cfg["maxChance"]), round(float(a_cfg["baseChance"]) + (u_ag - 1) * float(a_cfg["chancePerLevel"]), 3)),
            "antigravityDuration": ag_dur,
            "antigravityMult": 1.0 if u_ag == 0 else round(float(a_cfg["baseExpMult"]) + (u_ag - 1) * float(a_cfg["expMultPerLevel"]), 2),
            "antigravityStarMult": 1.0 if u_ag == 0 else round(float(a_cfg["baseStarMult"]) + (u_ag - 1) * float(a_cfg["starMultPerLevel"]), 2),
            "antigravitySpeed": 1.0 if u_ag == 0 else round(float(a_cfg["baseSpeed"]) + (u_ag - 1) * float(a_cfg["speedPerLevel"]), 2),
            "antigravityCooldown": 0.0 if u_ag == 0 else max(float(a_cfg["minCooldown"]), round(float(a_cfg["baseCooldown"]) - (u_ag - 1) * float(a_cfg["cooldownReductionPerLevel"]), 1)),
            "collectorBots": u_col,
            "collectorIntervalMs": 0 if u_col == 0 else max(int(c_cfg["minIntervalMs"]), int(c_cfg["baseIntervalMs"] - (u_col - 1) * c_cfg["intervalReductionMs"])),
            "collectorYield": 0.0 if u_col == 0 else round(min(float(c_cfg["maxYield"]), float(c_cfg["baseYield"]) + (u_col - 1) * float(c_cfg["yieldPerLevel"])), 2),
            "costs": {uid: self.upgrade_cost(uid, int(upgrades.get(uid) or 0)) for uid in ucfg},
            "maxLevels": {uid: int(cfg["maxLevel"]) for uid, cfg in ucfg.items()},
        }

    def map_tool_to_domain(self, tool_name):
        tmap = self.content()["toolMapping"]
        domains = tmap.get("domains") or {}
        low = str(tool_name or "").lower().strip()
        if low:
            for dom_id, cfg in domains.items():
                for pat in cfg.get("tools") or []:
                    p = str(pat).lower()
                    if low == p or p in low:
                        return dom_id
        return tmap.get("fallbackDomain", "research")

    # ------------------------------------------------------------------
    # Save State & Migration (v1 / v2 / v3 -> v4)
    # ------------------------------------------------------------------
    def _default_track_state(self, track_id):
        tracks = self.content()["tracks"]
        tdef = tracks.get(track_id) or next(iter(tracks.values()))
        first_proj = (tdef.get("projects") or [{}])[0]
        return {
            "projectId": first_proj.get("id", ""),
            "progress": {"research": 0.0, "build": 0.0, "verify": 0.0},
            "unlockedTier": 1,
            "completedCount": 0,
            "currency": 0,
            "rep": 0,
            "completedByProject": {},
        }

    def _starter_rule_ids(self):
        rules = self.content().get("agentsRules") or []
        starters = [r["id"] for r in rules if r.get("starter")]
        if not starters and rules:
            starters = [rules[0]["id"]]
        return starters

    def default_save(self):
        now = time.time()
        tracks = self.content()["tracks"]
        track_states = {tid: self._default_track_state(tid) for tid in tracks}
        first_tid = "academia" if "academia" in tracks else next(iter(tracks.keys()))
        starters = self._starter_rule_ids()
        return {
            "version": 7,
            "epoch": 0,
            "level": 1,
            "exp": 0,
            "totalExp": 0,
            "stars": 0,
            "totalStars": 0,
            "bestCombo": 0,
            "bugsSquashed": 0,
            "antigravityTriggers": 0,
            "realToolCalls": 0,
            "pendingHarvests": 0,
            "unlockedArtifacts": [],
            "telemetry": {
                "harvestsClaimed": 0,
                "totalRealTurns": 0,
                "modelElementTurns": {},
            },
            "starsByTier": {"soft": 0, "surge": 0, "gold": 0},
            "upgrades": {"magnet": 0, "refraction": 0, "antigravity": 0, "collector": 0},
            "progression": {
                "unlockedIds": [],
                "ackedTips": [],
                "visitedIds": [],
                "previewAll": False,
            },
            "loadout": {
                "ownedRules": list(starters),
                "equippedRules": list(starters[:1]),
                "ownedMcps": [],
                "equippedMcps": [],
            },
            "idler": {
                "activeTrack": first_tid,
                "tracks": track_states,
                "inbox": [],
                "seenEventIds": [],
                "lastProcessedHookSeq": 0,
                "lastEventOffset": -1,
                "domainCounts": {"research": 0, "build": 0, "verify": 0},
                "recentSynergies": [],
            },
            "sound": True,
            "lang": "auto",
            "theme": "auto",
            "colorScheme": "auto",
            "createdAt": now,
            "updatedAt": now,
        }

    def load_save(self):
        base = self.default_save()
        raw = self._safe_load(self.save_path, {})
        raw_ver = int(raw.get("version") or 0) if raw else 7
        merged = dict(base)
        merged.update(raw)
        merged["version"] = 7
        merged["pendingHarvests"] = max(0, min(20, int(merged.get("pendingHarvests") or 0)))
        valid_arts = {a["id"] for a in (self.content().get("artifacts") or [])}
        merged["unlockedArtifacts"] = [aid for aid in (raw.get("unlockedArtifacts") or []) if aid in valid_arts]
        raw_tel = raw.get("telemetry") if isinstance(raw.get("telemetry"), dict) else {}
        merged["telemetry"] = {
            "harvestsClaimed": max(0, int(raw_tel.get("harvestsClaimed") or 0)),
            "totalRealTurns": max(0, int(raw_tel.get("totalRealTurns") or 0)),
            "modelElementTurns": dict(raw_tel.get("modelElementTurns") or {}),
        }
        merged["starsByTier"] = dict(base["starsByTier"], **(raw.get("starsByTier") or {}))
        merged["upgrades"] = dict(base["upgrades"], **(raw.get("upgrades") or {}))
        raw_prog = raw.get("progression") if isinstance(raw.get("progression"), dict) else {}
        merged["progression"] = {
            "unlockedIds": list(raw_prog.get("unlockedIds") or []),
            "ackedTips": list(raw_prog.get("ackedTips") or []),
            "visitedIds": list(raw_prog.get("visitedIds") or []),
            "previewAll": bool(raw_prog.get("previewAll", False)),
        }

        # Merge permanent Loadout (v4 -> v5 migration & pluggable pack pruning)
        valid_rules = {r["id"] for r in self.content().get("agentsRules") or []}
        valid_mcps = {m["id"] for m in self.content().get("mcps") or []}
        lcfg = self.content()["balance"].get("loadout") or {}
        max_r = int(lcfg.get("maxRuleSlots", 3))
        max_m = int(lcfg.get("maxMcpSlots", 3))
        raw_ld = raw.get("loadout") if isinstance(raw.get("loadout"), dict) else {}
        starters = self._starter_rule_ids()
        owned_r = []
        for rid in list(starters) + list(raw_ld.get("ownedRules") or []):
            if rid in valid_rules and rid not in owned_r:
                owned_r.append(rid)
        eq_r = []
        raw_eq_r = raw_ld.get("equippedRules") if "equippedRules" in raw_ld else starters[:1]
        for rid in list(raw_eq_r or []):
            if rid in owned_r and rid not in eq_r and len(eq_r) < max_r:
                eq_r.append(rid)
        owned_m = []
        for mid in list(raw_ld.get("ownedMcps") or []):
            if mid in valid_mcps and mid not in owned_m:
                owned_m.append(mid)
        eq_m = []
        for mid in list(raw_ld.get("equippedMcps") or []):
            if mid in owned_m and mid not in eq_m and len(eq_m) < max_m:
                eq_m.append(mid)
        merged["loadout"] = {
            "ownedRules": owned_r,
            "equippedRules": eq_r,
            "ownedMcps": owned_m,
            "equippedMcps": eq_m,
        }

        if raw and int(raw.get("version") or 1) < 2 and "stars" not in raw:
            merged["stars"] = max(0, int(raw.get("totalStars") or 0))

        merged["epoch"] = max(0, int(merged.get("epoch") or 0))
        raw_lv = max(1, int(merged.get("level") or 1))
        if raw_lv >= 100:
            merged["epoch"] += (raw_lv - 1) // 99
            raw_lv = ((raw_lv - 1) % 99) + 1
        merged["level"] = raw_lv

        need = self.exp_for_level(merged["level"])
        merged["exp"] = max(0, min(need - 1, int(merged.get("exp") or 0)))
        merged["totalExp"] = max(0, int(merged.get("totalExp") or 0))
        merged["stars"] = max(0, int(merged.get("stars") or 0))
        merged["totalStars"] = max(0, int(merged.get("totalStars") or 0))
        merged["bestCombo"] = max(0, int(merged.get("bestCombo") or 0))
        merged["bugsSquashed"] = max(0, int(merged.get("bugsSquashed") or 0))
        merged["antigravityTriggers"] = max(0, int(merged.get("antigravityTriggers") or 0))
        if merged.get("lang") not in ("auto", "zh", "en"):
            merged["lang"] = "auto"
        valid_themes = {"auto", "off"} | {el["id"] for el in (self.content().get("themes") or {}).get("elements") or []}
        if merged.get("theme") not in valid_themes:
            merged["theme"] = "auto"
        if merged.get("colorScheme") not in ("auto", "dark", "light"):
            merged["colorScheme"] = "auto"

        # Merge Idler state cleanly (handles v3 -> v4 & dynamically added content tracks!)
        raw_idler = raw.get("idler") if isinstance(raw.get("idler"), dict) else {}
        idler = dict(base["idler"])
        idler.update(raw_idler)
        all_tracks = self.content()["tracks"]
        if idler.get("activeTrack") not in all_tracks:
            idler["activeTrack"] = base["idler"]["activeTrack"]
        merged_tracks = {}
        raw_tracks = raw_idler.get("tracks") if isinstance(raw_idler.get("tracks"), dict) else {}
        for tid in all_tracks:
            ts = self._default_track_state(tid)
            if isinstance(raw_tracks.get(tid), dict):
                ts.update(raw_tracks[tid])
                ts["progress"] = dict(
                    {"research": 0.0, "build": 0.0, "verify": 0.0},
                    **(raw_tracks[tid].get("progress") or {}),
                )
            # Ensure projectId still exists in pluggable tracks.json
            valid_ids = [p["id"] for p in all_tracks[tid].get("projects") or []]
            if ts.get("projectId") not in valid_ids and valid_ids:
                ts["projectId"] = valid_ids[0]
            merged_tracks[tid] = ts
        idler["tracks"] = merged_tracks
        idler["inbox"] = list(idler.get("inbox") or [])[:10]
        idler["seenEventIds"] = list(idler.get("seenEventIds") or [])[-40:]
        idler["domainCounts"] = dict(
            {"research": 0, "build": 0, "verify": 0},
            **(idler.get("domainCounts") or {}),
        )
        idler["recentSynergies"] = list(idler.get("recentSynergies") or [])[-10:]
        idler["lastProcessedHookSeq"] = int(idler.get("lastProcessedHookSeq") or 0)
        idler["lastEventOffset"] = int(idler.get("lastEventOffset") if "lastEventOffset" in idler else -1)
        merged["idler"] = idler
        dom_sum = sum(int(v or 0) for v in (idler.get("domainCounts") or {}).values())
        merged["realToolCalls"] = max(dom_sum, int(merged.get("realToolCalls") or 0))

        # Seamless v1-v5 -> v6+ migration: silently pre-unlock & ack already-reached stages so existing players aren't spammed!
        if raw and raw_ver < 6:
            self._sync_progression(merged, silent_ack=True)
        else:
            self._sync_progression(merged, silent_ack=False)
        self._sync_artifacts(merged)
        return merged

    def _sync_artifacts(self, sv):
        """Unlock SVG Delivery Artifacts for completed projects and companion feats."""
        arts = self.content().get("artifacts") or []
        owned = list(sv.get("unlockedArtifacts") or [])
        owned_set = set(owned)
        completed_pids = set()
        for ts in (sv.get("idler") or {}).get("tracks", {}).values():
            for pid, cnt in (ts.get("completedByProject") or {}).items():
                if int(cnt or 0) > 0:
                    completed_pids.add(pid)
        tel = sv.get("telemetry") or {}
        newly = []
        for art in arts:
            aid = art["id"]
            if aid in owned_set:
                continue
            met = False
            up = art.get("unlockProjectId")
            if up and up in completed_pids:
                met = True
            uf = art.get("unlockFeat")
            if isinstance(uf, dict) and uf:
                feat_ok = True
                if "harvestsClaimed" in uf and int(tel.get("harvestsClaimed") or 0) < int(uf["harvestsClaimed"]):
                    feat_ok = False
                if "bugsSquashed" in uf and int(sv.get("bugsSquashed") or 0) < int(uf["bugsSquashed"]):
                    feat_ok = False
                if "ownedRules" in uf and len((sv.get("loadout") or {}).get("ownedRules") or []) < int(uf["ownedRules"]):
                    feat_ok = False
                if "epoch" in uf and int(sv.get("epoch") or 0) < int(uf["epoch"]):
                    feat_ok = False
                if feat_ok:
                    met = True
            if met:
                owned.append(aid)
                owned_set.add(aid)
                newly.append({"id": aid, "nameZh": art.get("nameZh", aid), "nameEn": art.get("nameEn", aid), "badge": art.get("badge", "")})
        sv["unlockedArtifacts"] = owned
        return newly

    # ------------------------------------------------------------------
    # Progressive Unlock Engine (Melvor x A Dark Room Slow-Burn)
    # ------------------------------------------------------------------
    def _sync_progression(self, sv, silent_ack=False):
        stages = (self.content().get("progression") or {}).get("stages") or []
        pstate = sv["progression"]
        unlocked_set = set(pstate.get("unlockedIds") or [])
        acked_set = set(pstate.get("ackedTips") or [])
        visited_set = set(pstate.get("visitedIds") or [])

        epoch_all = int(sv.get("epoch") or 0) >= 1
        lv = int(sv.get("level") or 1)
        tracks = (sv.get("idler") or {}).get("tracks") or {}
        total_completed = sum(int((ts or {}).get("completedCount") or 0) for ts in tracks.values())
        max_tier = max([int((ts or {}).get("unlockedTier") or 1) for ts in tracks.values()] or [1])
        has_inbox = len((sv.get("idler") or {}).get("inbox") or []) > 0
        has_extra_rules = len((sv.get("loadout") or {}).get("ownedRules") or []) > len(self._starter_rule_ids())
        has_mcps = len((sv.get("loadout") or {}).get("ownedMcps") or []) > 0
        has_upgrades = any(int(v or 0) > 0 for v in (sv.get("upgrades") or {}).values())
        has_adv_upgrades = (int((sv.get("upgrades") or {}).get("antigravity") or 0) > 0 or int((sv.get("upgrades") or {}).get("collector") or 0) > 0)

        changed = False
        for st in stages:
            sid = st["id"]
            if sid in unlocked_set:
                continue
            reqs = st.get("requires") or []
            reqs_ok = all(r in unlocked_set for r in reqs)
            cond_ok = True
            if "minLevel" in st and lv < int(st["minLevel"]):
                cond_ok = False
            if "minRealTools" in st and int(sv.get("realToolCalls") or 0) < int(st["minRealTools"]):
                cond_ok = False
            if "minTotalStars" in st and int(sv.get("totalStars") or 0) < int(st["minTotalStars"]):
                cond_ok = False
            if "minCompletedProjects" in st and total_completed < int(st["minCompletedProjects"]):
                cond_ok = False
            if "minUnlockedTier" in st and max_tier < int(st["minUnlockedTier"]):
                cond_ok = False

            legacy_ok = (
                (sid == "shop" and has_upgrades)
                or (sid == "advanced_upgrades" and has_adv_upgrades)
                or (sid == "lab" and (total_completed > 0 or has_inbox or has_mcps))
                or (sid == "inbox" and has_inbox)
                or (sid == "pipeline" and max_tier >= 2)
                or (sid == "agents_rules" and has_extra_rules)
                or (sid == "mcp_sets" and has_mcps)
            )

            if epoch_all or legacy_ok or (reqs_ok and cond_ok):
                unlocked_set.add(sid)
                changed = True
                if silent_ack or st.get("silent"):
                    acked_set.add(sid)
                    visited_set.add(sid)

        ordered_ids = [st["id"] for st in stages if st["id"] in unlocked_set]
        pstate["unlockedIds"] = ordered_ids
        pstate["ackedTips"] = [sid for sid in ordered_ids if sid in acked_set]
        pstate["visitedIds"] = [sid for sid in ordered_ids if sid in visited_set]
        return changed

    def is_stage_unlocked(self, sv, stage_id):
        pstate = sv.get("progression") or {}
        if pstate.get("previewAll") or int(sv.get("epoch") or 0) >= 1:
            return True
        return stage_id in (pstate.get("unlockedIds") or [])

    def _build_progression_view(self, sv, total_rep):
        stages = (self.content().get("progression") or {}).get("stages") or []
        pstate = sv["progression"]
        unlocked_ids = set(pstate.get("unlockedIds") or [])
        acked = set(pstate.get("ackedTips") or [])
        visited = set(pstate.get("visitedIds") or [])
        preview = bool(pstate.get("previewAll", False))

        unlocked_map = {}
        pending_tips = []
        unseen_badges = []
        next_milestone = None

        for st in stages:
            sid = st["id"]
            is_real = sid in unlocked_ids
            unlocked_map[sid] = is_real or preview
            if is_real and sid not in acked:
                pending_tips.append(st)
            if is_real and sid not in visited:
                unseen_badges.append(sid)
            if not is_real and next_milestone is None and not st.get("silent"):
                next_milestone = {
                    "id": sid,
                    "icon": st.get("icon", "✦"),
                    "titleZh": st.get("titleZh", sid),
                    "titleEn": st.get("titleEn", sid),
                    "minLevel": st.get("minLevel"),
                    "minRealTools": st.get("minRealTools"),
                    "minTotalStars": st.get("minTotalStars"),
                    "minCompletedProjects": st.get("minCompletedProjects"),
                    "minUnlockedTier": st.get("minUnlockedTier"),
                }

        # Progressive MCP Tier Visibility: reveal tiers whose Rep gate is met + at most 1 teaser tier (or all if preview/Epoch>=1)
        tier_rep = {}
        for m in (self.content().get("mcps") or []):
            tr = int(m.get("tier") or 1)
            rep = int(m.get("costRep") or 0)
            if tr not in tier_rep or rep < tier_rep[tr]:
                tier_rep[tr] = rep
        max_avail_tier = max(tier_rep.keys()) if tier_rep else 6
        if preview or int(sv.get("epoch") or 0) >= 1:
            visible_max_tier = max_avail_tier
            next_tier_rep = None
        else:
            reached = 1
            for tr in sorted(tier_rep.keys()):
                if total_rep >= tier_rep[tr]:
                    reached = tr
            visible_max_tier = min(max_avail_tier, reached)
            next_t = visible_max_tier + 1
            next_tier_rep = {"tier": next_t, "rep": tier_rep[next_t]} if next_t in tier_rep else None

        return {
            "activePreset": str((self.content().get("progression") or {}).get("activePreset") or "marathon"),
            "balancePreset": str((self.content().get("balance") or {}).get("activePreset") or "marathon"),
            "realToolCalls": int(sv.get("realToolCalls") or 0),
            "unlocked": unlocked_map,
            "unlockedIds": list(pstate.get("unlockedIds") or []),
            "pendingTips": pending_tips,
            "unseenBadges": unseen_badges,
            "previewAll": preview,
            "nextMilestone": next_milestone,
            "mcpVisibleMaxTier": visible_max_tier,
            "nextMcpTier": next_tier_rep,
        }

    # ------------------------------------------------------------------
    # Live Activity & Real-Agent Tool -> Domain Synergy Engine
    # ------------------------------------------------------------------
    def _load_live_raw(self):
        return self._safe_load(self.live_path, {})

    def detect_model_element(self, model_name):
        low = str(model_name or "").lower()
        for el in (self.content().get("themes") or {}).get("elements") or []:
            for kw in (el.get("keywords") or []):
                if str(kw).lower() in low:
                    return el["id"]
        return "default"

    def compute_live_activity(self, raw=None):
        now = time.time()
        raw = raw if raw is not None else self._load_live_raw()
        phase = str(raw.get("phase") or "idle")
        last_act = float(raw.get("lastActivityAt") or 0)
        turn_start = float(raw.get("turnStartedAt") or last_act or now)
        stopped_at = float(raw.get("stoppedAt") or 0)
        effort_label = str(raw.get("effortLabel") or "Auto")
        effort_mult = float(raw.get("effortMult") or 1.5)
        inv_num = int(raw.get("invocationNum") or 0)
        tool_count = int(raw.get("toolCountThisTurn") or 0)
        model_name = str(raw.get("modelName") or "auto")
        pulse_seq = int(raw.get("pulseSeq") or 0)
        recent_events = list(raw.get("recentEvents") or [])[-16:]

        if phase == "thinking" and (now - last_act) > 95:
            phase = "idle"
        elif phase == "cooldown" and (now - stopped_at) > 16:
            phase = "idle"

        thinking_secs = 0.0
        depth_mult = 1.0
        if phase == "thinking":
            thinking_secs = max(0.0, now - turn_start)
            depth_mult = min(2.2, 1.0 + inv_num * 0.25 + tool_count * 0.12 + thinking_secs / 24.0)
            spawn_rate_mult = round(min(6.5, effort_mult * depth_mult), 2)
        elif phase == "cooldown":
            spawn_rate_mult = round(max(1.45, effort_mult * 0.65), 2)
        else:
            spawn_rate_mult = 1.0

        return {
            "phase": phase,
            "modelName": model_name,
            "modelElement": self.detect_model_element(model_name),
            "effortLabel": effort_label,
            "effortMult": round(effort_mult, 2),
            "depthMult": round(depth_mult, 2),
            "spawnRateMult": spawn_rate_mult,
            "thinkingSecs": round(thinking_secs, 1),
            "invocationNum": inv_num,
            "toolCountThisTurn": tool_count,
            "lastTool": str(raw.get("lastTool") or ""),
            "lastToolError": bool(raw.get("lastToolError")),
            "pulseSeq": pulse_seq,
            "recentEvents": recent_events,
            "serverTime": now,
        }

    def _get_active_project(self, sv):
        idler = sv["idler"]
        tid = idler["activeTrack"]
        tdef = self.content()["tracks"][tid]
        tstate = idler["tracks"][tid]
        projects = tdef.get("projects") or []
        proj = next((p for p in projects if p["id"] == tstate["projectId"]), projects[0])
        return tid, tdef, tstate, proj

    def _most_needed_domain(self, tstate, proj):
        goals = proj["goals"]
        prog = tstate["progress"]
        best_dom = "research"
        best_ratio = 2.0
        for d in ("research", "build", "verify"):
            g = max(1.0, float(goals.get(d, 1)))
            ratio = float(prog.get(d, 0.0)) / g
            if ratio < best_ratio:
                best_ratio = ratio
                best_dom = d
        return best_dom

    def _enqueue_inbox_event(self, sv, track_id):
        max_unread = int(self.content()["balance"]["idler"].get("maxUnreadInbox", 5))
        inbox = sv["idler"]["inbox"]
        if len(inbox) >= max_unread:
            return None
        all_events = self.content()["inboxEvents"]
        in_inbox_ids = {item["eventId"] for item in inbox}
        seen = set(sv["idler"]["seenEventIds"])
        candidates = [
            e for e in all_events
            if e.get("track") in (track_id, "any") and e["id"] not in in_inbox_ids
        ]
        unseen = [e for e in candidates if e["id"] not in seen]
        pool = unseen if unseen else candidates
        if not pool:
            return None
        ev = random.choice(pool)
        item = {
            "uid": f"msg_{int(time.time() * 1000)}_{random.randint(100, 999)}",
            "eventId": ev["id"],
            "track": ev.get("track", track_id),
            "createdAt": time.time(),
        }
        inbox.append(item)
        sv["idler"]["seenEventIds"] = (sv["idler"]["seenEventIds"] + [ev["id"]])[-40:]
        return item

    def _apply_project_work(self, sv, domain, raw_amount, source_label="", is_real_tool=False):
        """Inject work into active project domain; handles synergy match + auto-completion."""
        if not self.is_stage_unlocked(sv, "lab"):
            return None
        tid, tdef, tstate, proj = self._get_active_project(sv)
        goals = proj["goals"]
        prog = tstate["progress"]
        ep_work = self.epoch_bonuses(sv["epoch"])["workMult"]
        ld_bonuses = self.compute_loadout_bonuses(sv["loadout"])
        ld_work = 1.0 + ld_bonuses["workMultBonus"]
        has_splash = "domainSplash" in (ld_bonuses.get("mechanics") or [])
        synergy_mult = float(self.content()["balance"]["idler"].get("synergyMatchMult", 1.5))

        target_dom = domain
        if target_dom not in ("research", "build", "verify"):
            target_dom = self._most_needed_domain(tstate, proj)

        needed_dom = self._most_needed_domain(tstate, proj)
        matched = is_real_tool and (target_dom == needed_dom)
        # If the real tool's domain is already full, spill into the most-needed domain so work is never wasted!
        if float(prog.get(target_dom, 0.0)) >= float(goals.get(target_dom, 1)):
            target_dom = needed_dom
            matched = False

        gain = round(float(raw_amount) * ep_work * ld_work * (synergy_mult if matched else 1.0), 1)
        prog[target_dom] = min(float(goals[target_dom]), round(float(prog.get(target_dom, 0.0)) + gain, 1))

        # Cross-Domain Splash mechanic: splash +35% progress simultaneously into the most-needed stage!
        splashed = False
        if is_real_tool and has_splash:
            splash_ratio = float(((self.content()["balance"].get("mechanics") or {}).get("domainSplash") or {}).get("splashRatio", 0.35))
            sp_dom = self._most_needed_domain(tstate, proj)
            if float(prog.get(sp_dom, 0.0)) < float(goals.get(sp_dom, 1)):
                sp_gain = round(gain * splash_ratio, 1)
                prog[sp_dom] = min(float(goals[sp_dom]), round(float(prog.get(sp_dom, 0.0)) + sp_gain, 1))
                splashed = True

        if is_real_tool:
            sv["idler"]["domainCounts"][domain] = int(sv["idler"]["domainCounts"].get(domain, 0)) + 1
            sv["idler"]["recentSynergies"] = (sv["idler"]["recentSynergies"] + [{
                "tool": source_label,
                "domain": domain,
                "appliedDomain": target_dom,
                "amount": gain,
                "matched": matched,
                "splashed": splashed,
                "ts": time.time(),
            }])[-8:]

        # Check project completion!
        completed_info = None
        if all(float(prog.get(d, 0.0)) >= float(goals[d]) for d in ("research", "build", "verify")):
            rw = proj["rewards"]
            tstate["completedCount"] = int(tstate.get("completedCount") or 0) + 1
            tstate["currency"] = int(tstate.get("currency") or 0) + int(rw.get("currency", 1))
            tstate["rep"] = int(tstate.get("rep") or 0) + int(rw.get("rep", 10))
            by_p = tstate.get("completedByProject") or {}
            by_p[proj["id"]] = int(by_p.get(proj["id"]) or 0) + 1
            tstate["completedByProject"] = by_p

            projects = tdef["projects"]
            cur_idx = next((i for i, p in enumerate(projects) if p["id"] == proj["id"]), 0)
            next_tier = min(len(projects), int(proj["tier"]) + 1)
            tstate["unlockedTier"] = max(int(tstate.get("unlockedTier") or 1), next_tier)

            # Reset progress & smoothly advance to next tier (or loop top tier)
            tstate["progress"] = {"research": 0.0, "build": 0.0, "verify": 0.0}
            if cur_idx + 1 < len(projects):
                tstate["projectId"] = projects[cur_idx + 1]["id"]

            # Enqueue a fresh decision Inbox event!
            self._enqueue_inbox_event(sv, tid)

            completed_info = {
                "trackId": tid,
                "projectId": proj["id"],
                "nameZh": proj["nameZh"],
                "nameEn": proj["nameEn"],
                "exp": int(rw.get("exp", 0)),
                "stars": int(rw.get("stars", 0)),
                "currency": int(rw.get("currency", 1)),
                "rep": int(rw.get("rep", 0)),
            }

        return completed_info

    def _read_fresh_ndjson_events(self, sv):
        """Read new append-only lines from events.ndjson without losing parallel hooks."""
        if not os.path.isfile(self.events_path):
            return None
        try:
            fsize = os.path.getsize(self.events_path)
        except Exception:
            return None

        offset = int(sv["idler"].get("lastEventOffset", -1))
        # First boot with events.ndjson: ingest recent offline activity (<= 64 KB) from 0 so
        # turns finished while the pane was closed still manifest as pendingHarvests; only skip huge logs.
        if offset < 0:
            if fsize > 65536:
                sv["idler"]["lastEventOffset"] = fsize
                return []
            offset = 0
        if fsize < offset:
            offset = 0
        if fsize == offset:
            return []

        fresh = []
        new_offset = offset
        try:
            with open(self.events_path, "rb") as f:
                f.seek(offset)
                raw = f.read()
                new_offset = offset + len(raw)
            for line in raw.decode("utf-8", errors="ignore").splitlines():
                line = line.strip()
                if not line:
                    continue
                try:
                    ev = json.loads(line)
                    if isinstance(ev, dict):
                        fresh.append(ev)
                except Exception:
                    continue
        except Exception:
            return []

        sv["idler"]["lastEventOffset"] = new_offset
        # Compact events.ndjson cleanly once it grows large and is fully consumed
        if new_offset > 262144:
            try:
                with open(self.events_path, "wb") as f:
                    f.truncate(0)
                sv["idler"]["lastEventOffset"] = 0
            except Exception:
                pass
        return fresh

    def ingest_hook_events(self, sv, live_raw):
        nd_events = self._read_fresh_ndjson_events(sv)
        last_seq = int(sv["idler"].get("lastProcessedHookSeq") or 0)
        dirty_anchor = False

        if nd_events is not None:
            fresh = nd_events
            if not fresh and sv["idler"].get("lastEventOffset", 0) > 0 and last_seq == 0:
                last_seq = int(live_raw.get("pulseSeq") or 0)
                sv["idler"]["lastProcessedHookSeq"] = last_seq
                dirty_anchor = True
        else:
            events = list(live_raw.get("recentEvents") or [])
            if last_seq == 0 and events:
                sv["idler"]["lastProcessedHookSeq"] = int(live_raw.get("pulseSeq") or events[-1].get("seq") or 0)
                sv["updatedAt"] = time.time()
                self._safe_write(self.save_path, sv)
                return False, False, [], []
            fresh = [e for e in events if int(e.get("seq") or 0) > last_seq]

        if not fresh:
            if dirty_anchor:
                sv["updatedAt"] = time.time()
                self._safe_write(self.save_path, sv)
            return False, False, [], []

        tmap = self.content()["toolMapping"]["domains"]
        stop_bonus = float(self.content()["balance"]["idler"].get("stopTurnBonusWork", 22))
        leveled_up = False
        ascended = False
        completed_list = []
        tel = sv["telemetry"]

        for ev in fresh:
            seq = int(ev.get("seq") or 0)
            if seq > last_seq:
                last_seq = seq
            kind = ev.get("kind")
            if kind == "tool":
                sv["realToolCalls"] = int(sv.get("realToolCalls") or 0) + 1
                tool_name = str(ev.get("tool") or "")
                dom = self.map_tool_to_domain(tool_name)
                base_work = float((tmap.get(dom) or {}).get("baseWork", 16))
                comp = self._apply_project_work(sv, dom, base_work, source_label=tool_name, is_real_tool=True)
                if comp:
                    completed_list.append(comp)
            elif kind == "stop":
                if str(ev.get("reason") or "") != "ERROR":
                    sv["pendingHarvests"] = min(20, int(sv.get("pendingHarvests") or 0) + 1)
                    tel["totalRealTurns"] = int(tel.get("totalRealTurns") or 0) + 1
                    elem = self.detect_model_element(ev.get("modelName") or live_raw.get("modelName"))
                    if elem and elem != "default":
                        et = tel.get("modelElementTurns") or {}
                        et[elem] = int(et.get(elem) or 0) + 1
                        tel["modelElementTurns"] = et
                comp = self._apply_project_work(sv, "auto", stop_bonus, source_label="Stop", is_real_tool=True)
                if comp:
                    completed_list.append(comp)

        sv["idler"]["lastProcessedHookSeq"] = last_seq

        for comp in completed_list:
            lv_up, asc = self._award_progress_no_save(sv, comp["exp"], comp["stars"], combo=0)
            leveled_up = leveled_up or lv_up
            ascended = ascended or asc

        self._sync_progression(sv, silent_ack=False)
        new_arts = self._sync_artifacts(sv)
        sv["updatedAt"] = time.time()
        self._safe_write(self.save_path, sv)
        return leveled_up, ascended, completed_list, new_arts

    # ------------------------------------------------------------------
    # Progression & Prestige (Lv.01-99 -> Lv.100 Epoch Ascension)
    # ------------------------------------------------------------------
    def _award_progress_no_save(self, sv, exp_gain, star_gain, combo=0):
        sv["exp"] += int(exp_gain)
        sv["totalExp"] += int(exp_gain)
        sv["stars"] += int(star_gain)
        sv["totalStars"] += int(star_gain)
        if combo > sv["bestCombo"]:
            sv["bestCombo"] = combo

        leveled_up = False
        ascended = False
        max_lv = int(self.content()["balance"]["expCurve"].get("maxLevelBeforeAscend", 99))

        while sv["exp"] >= self.exp_for_level(sv["level"]):
            sv["exp"] -= self.exp_for_level(sv["level"])
            sv["level"] += 1
            leveled_up = True

            if sv["level"] > max_lv:
                sv["epoch"] += 1
                sv["level"] = 1
                sv["exp"] = 0
                sv["stars"] = 0
                sv["upgrades"] = {"magnet": 0, "refraction": 0, "antigravity": 0, "collector": 0}
                ascended = True
                break

        return leveled_up, ascended

    def award_progress(self, sv, exp_gain, star_gain, combo=0):
        leveled_up, ascended = self._award_progress_no_save(sv, exp_gain, star_gain, combo=combo)
        self._sync_progression(sv, silent_ack=False)
        sv["updatedAt"] = time.time()
        self._safe_write(self.save_path, sv)
        return leveled_up, ascended

    # ------------------------------------------------------------------
    # Snapshot Builder
    # ------------------------------------------------------------------
    def _build_idler_view(self, sv):
        idler = sv["idler"]
        tid, tdef, tstate, proj = self._get_active_project(sv)
        goals = proj["goals"]
        prog = tstate["progress"]

        total_goal = sum(float(goals[d]) for d in ("research", "build", "verify"))
        total_done = sum(min(float(goals[d]), float(prog.get(d, 0.0))) for d in ("research", "build", "verify"))
        overall_pct = round(min(100.0, (total_done / max(1.0, total_goal)) * 100.0), 1)

        events_by_id = {e["id"]: e for e in self.content()["inboxEvents"]}
        inbox_items = []
        for item in idler["inbox"]:
            ev = events_by_id.get(item["eventId"])
            if ev:
                inbox_items.append({
                    "uid": item["uid"],
                    "eventId": item["eventId"],
                    "createdAt": item.get("createdAt", 0),
                    **ev,
                })

        tracks_summary = {}
        for k, td in self.content()["tracks"].items():
            ts = idler["tracks"][k]
            tracks_summary[k] = {
                "projectId": ts["projectId"],
                "unlockedTier": ts["unlockedTier"],
                "completedCount": ts["completedCount"],
                "currency": ts["currency"],
                "rep": ts["rep"],
                "progress": ts["progress"],
            }

        return {
            "activeTrack": tid,
            "activeProject": {
                "id": proj["id"],
                "tier": proj["tier"],
                "nameZh": proj["nameZh"],
                "nameEn": proj["nameEn"],
                "flavorZh": proj["flavorZh"],
                "flavorEn": proj["flavorEn"],
                "goals": goals,
                "progress": prog,
                "overallPct": overall_pct,
                "neededDomain": self._most_needed_domain(tstate, proj),
                "rewards": proj["rewards"],
            },
            "tracks": tracks_summary,
            "inbox": inbox_items,
            "unreadInbox": len(inbox_items),
            "domainCounts": idler["domainCounts"],
            "recentSynergies": idler["recentSynergies"][-6:],
        }

    def build_snapshot(
        self,
        save_data=None,
        live_raw=None,
        leveled_up=False,
        ascended=False,
        exp_gained=0,
        stars_gained=0,
        completed_projects=None,
        new_artifacts=None,
        extra=None,
    ):
        sv = save_data if save_data is not None else self.load_save()
        live_raw = live_raw if live_raw is not None else self._load_live_raw()
        lv = sv["level"]
        ep = sv["epoch"]
        need = self.exp_for_level(lv)
        rank_zh, rank_en = self.rank_for_level(lv)
        live = self.compute_live_activity(live_raw)
        ld_bonuses = self.compute_loadout_bonuses(sv["loadout"])
        up_stats = self.compute_upgrade_stats(sv["upgrades"], loadout_bonuses=ld_bonuses)
        ep_bonus = self.epoch_bonuses(ep)
        medal = self.medal_for_epoch(ep)
        total_rep = sum(int((ts or {}).get("rep") or 0) for ts in sv["idler"]["tracks"].values())
        self._sync_progression(sv, silent_ack=False)
        prog_view = self._build_progression_view(sv, total_rep)
        synced_arts = self._sync_artifacts(sv)
        merged_new_arts = list(new_artifacts or []) + [a for a in synced_arts if a["id"] not in {x["id"] for x in (new_artifacts or [])}]

        snap = {
            "progress": {
                "serverVersion": SERVER_VERSION,
                "devMode": bool(self.content().get("devMode", False)),
                "epoch": ep,
                "epochExpMult": ep_bonus["expMult"],
                "epochStarMult": ep_bonus["starMult"],
                "epochWorkMult": round(ep_bonus["workMult"] * (1.0 + ld_bonuses["workMultBonus"]), 2),
                "medal": medal,
                "level": lv,
                "levelLabel": f"Lv.{lv:02d}",
                "rank": rank_zh,
                "rankZh": rank_zh,
                "rankEn": rank_en,
                "exp": sv["exp"],
                "expNeed": need,
                "expPct": round(min(100.0, (sv["exp"] / max(1, need)) * 100.0), 2),
                "totalExp": sv["totalExp"],
                "stars": sv["stars"],
                "totalStars": sv["totalStars"],
                "totalRep": total_rep,
                "bestCombo": sv["bestCombo"],
                "bugsSquashed": sv["bugsSquashed"],
                "antigravityTriggers": sv["antigravityTriggers"],
                "realToolCalls": int(sv.get("realToolCalls") or 0),
                "starsByTier": sv["starsByTier"],
                "upgrades": sv["upgrades"],
                "upgradeStats": up_stats,
                "sound": bool(sv.get("sound", True)),
                "lang": sv.get("lang", "auto"),
                "theme": sv.get("theme", "auto"),
                "colorScheme": sv.get("colorScheme", "auto"),
                "pendingHarvests": int(sv.get("pendingHarvests") or 0),
                "unlockedArtifacts": list(sv.get("unlockedArtifacts") or []),
                "newlyUnlockedArtifacts": merged_new_arts,
                "telemetry": sv.get("telemetry") or {"harvestsClaimed": 0, "totalRealTurns": 0, "modelElementTurns": {}},
                "leveledUp": bool(leveled_up),
                "ascended": bool(ascended),
                "expGained": int(exp_gained),
                "starsGained": int(stars_gained),
                "completedProjects": completed_projects or [],
            },
            "loadout": {
                "ownedRules": sv["loadout"]["ownedRules"],
                "equippedRules": sv["loadout"]["equippedRules"],
                "ownedMcps": sv["loadout"]["ownedMcps"],
                "equippedMcps": sv["loadout"]["equippedMcps"],
                "bonuses": ld_bonuses,
                "totals": {
                    "rules": len(self.content().get("agentsRules") or []),
                    "mcps": len(self.content().get("mcps") or []),
                    "sets": len(self.content().get("mcpSets") or []),
                },
            },
            "idler": self._build_idler_view(sv),
            "progression": prog_view,
            "live": live,
        }
        if extra:
            snap.update(extra)
        return snap

    # ------------------------------------------------------------------
    # Tool Handlers
    # ------------------------------------------------------------------
    def handle_poll(self):
        sv = self.load_save()
        live_raw = self._load_live_raw()
        lv_up, asc, completed, new_arts = self.ingest_hook_events(sv, live_raw)
        return self.build_snapshot(
            sv,
            live_raw=live_raw,
            leveled_up=lv_up,
            ascended=asc,
            completed_projects=completed,
            new_artifacts=new_arts,
        )

    def handle_collect_star(self, args):
        sv = self.load_save()
        ld = self.compute_loadout_bonuses(sv["loadout"])
        up_stats = self.compute_upgrade_stats(sv["upgrades"], loadout_bonuses=ld)
        ep_bonus = self.epoch_bonuses(sv["epoch"])
        c_cfg = self.content()["balance"]["clicker"]

        tier = str(args.get("tier") or "soft")
        if tier not in ("soft", "surge", "gold"):
            tier = "soft"
        combo = max(1, min(30, int(args.get("combo") or 1)))
        in_ag = bool(args.get("antigravity"))
        in_oc = bool(args.get("overclock"))
        is_auto = bool(args.get("auto"))

        mode = str(args.get("mode") or ("bot" if is_auto else "precision"))
        if mode not in ("precision", "magnet", "bot"):
            mode = "precision"

        base_exp = float(c_cfg["starBaseExp"][tier])
        base_stars = float(c_cfg["starBaseStars"][tier])
        base_fuel = float(c_cfg["starProjectFuel"][tier])

        ref_mult = up_stats["refractionMult"]
        ld_exp = 1.0 + ld["expMultBonus"]
        ld_star = 1.0 + ld["starMultBonus"]
        oc_exp = float(c_cfg["overclockExpMult"]) if in_oc else 1.0
        oc_star = float(c_cfg["overclockStarMult"]) if in_oc else 1.0
        ag_exp = up_stats["antigravityMult"] if (in_ag and up_stats["antigravityLevel"] > 0) else 1.0
        ag_star = up_stats["antigravityStarMult"] if (in_ag and up_stats["antigravityLevel"] > 0) else 1.0

        if mode == "bot":
            if "botCrit" in (ld.get("mechanics") or []):
                crit = float(c_cfg["precisionCritMult"]) + ld["critBonus"]
                gained_exp = max(1, int(round(base_exp * crit * ref_mult * ld_exp * ag_exp * oc_exp * ep_bonus["expMult"])))
                gained_stars = max(1, int(round(base_stars * ld_star * ag_star * oc_star * ep_bonus["starMult"])))
                fuel_gain = base_fuel * 1.15
            else:
                bot_yield = up_stats["collectorYield"] if up_stats["collectorBots"] > 0 else 0.70
                gained_exp = max(1, int(round(base_exp * bot_yield * ref_mult * ld_exp * oc_exp * ep_bonus["expMult"])))
                gained_stars = max(1, int(round(1 * ld_star * ep_bonus["starMult"])))
                fuel_gain = base_fuel * 0.65
            combo_rec = 0
        elif mode == "magnet":
            gained_exp = max(1, int(round(base_exp * ref_mult * ld_exp * ag_exp * oc_exp * ep_bonus["expMult"])))
            gained_stars = max(1, int(round(base_stars * ld_star * ag_star * oc_star * ep_bonus["starMult"])))
            fuel_gain = base_fuel * (1.2 if in_ag else 1.0)
            combo_rec = combo
        else:
            combo_mult = 1.0 + min(int(c_cfg["comboMaxSteps"]), combo - 1) * float(c_cfg["comboStep"])
            crit = float(c_cfg["precisionCritMult"]) + ld["critBonus"]
            gained_exp = max(1, int(round(base_exp * crit * combo_mult * ref_mult * ld_exp * ag_exp * oc_exp * ep_bonus["expMult"])))
            gained_stars = max(1, int(round(base_stars * ld_star * ag_star * oc_star * ep_bonus["starMult"])))
            fuel_gain = base_fuel * (1.5 if in_ag else 1.15)
            combo_rec = combo

        sv["starsByTier"][tier] = int(sv["starsByTier"].get(tier, 0)) + 1
        completed = []
        comp = self._apply_project_work(sv, "auto", fuel_gain, is_real_tool=False)
        if comp:
            completed.append(comp)
            gained_exp += comp["exp"]
            gained_stars += comp["stars"]

        lv_up, asc = self.award_progress(sv, gained_exp, gained_stars, combo=combo_rec)
        return self.build_snapshot(
            sv,
            leveled_up=lv_up,
            ascended=asc,
            exp_gained=gained_exp,
            stars_gained=gained_stars,
            completed_projects=completed,
        )

    def handle_collect_event(self, args):
        sv = self.load_save()
        ld = self.compute_loadout_bonuses(sv["loadout"])
        up_stats = self.compute_upgrade_stats(sv["upgrades"], loadout_bonuses=ld)
        ep_bonus = self.epoch_bonuses(sv["epoch"])
        c_cfg = self.content()["balance"]["clicker"]
        ev_cfg = c_cfg["eventRewards"]

        kind = str(args.get("kind") or "bug")
        in_ag = bool(args.get("antigravity"))
        in_oc = bool(args.get("overclock"))
        combo = max(1, min(30, int(args.get("combo") or 1)))

        if kind == "antigravity_trigger":
            sv["antigravityTriggers"] += 1
            sv["updatedAt"] = time.time()
            self._safe_write(self.save_path, sv)
            return self.build_snapshot(sv)

        ref_mult = up_stats["refractionMult"]
        ld_exp = 1.0 + ld["expMultBonus"]
        ld_star = 1.0 + ld["starMultBonus"]
        ag_exp = up_stats["antigravityMult"] if (in_ag and up_stats["antigravityLevel"] > 0) else 1.0
        ag_star = up_stats["antigravityStarMult"] if (in_ag and up_stats["antigravityLevel"] > 0) else 1.0
        oc_exp = float(c_cfg["overclockExpMult"]) if in_oc else 1.0

        rw = ev_cfg.get(kind) or {"exp": 25, "stars": 2, "fuel": 12}
        if kind == "harvest":
            pending = int(sv.get("pendingHarvests") or 0)
            req_cnt = max(1, min(20, int(args.get("count") or 1)))
            stacks = max(req_cnt, pending) if pending > 0 else req_cnt
            sv["pendingHarvests"] = 0
            sv["telemetry"]["harvestsClaimed"] = int(sv["telemetry"].get("harvestsClaimed") or 0) + stacks
        else:
            stacks = 1
        if kind == "bug":
            sv["bugsSquashed"] += 1
        gained_exp = max(10, int(round(float(rw["exp"]) * ref_mult * ld_exp * ag_exp * (oc_exp if kind != "overclock" else 1.0) * ep_bonus["expMult"]))) * stacks
        gained_stars = max(2, int(round(float(rw["stars"]) * ld_star * ag_star * ep_bonus["starMult"]))) * stacks

        completed = []
        comp = self._apply_project_work(sv, "auto", float(rw.get("fuel", 16)) * stacks, is_real_tool=False)
        if comp:
            completed.append(comp)
            gained_exp += comp["exp"]
            gained_stars += comp["stars"]

        new_arts = self._sync_artifacts(sv)
        lv_up, asc = self.award_progress(sv, gained_exp, gained_stars, combo=combo)
        return self.build_snapshot(
            sv,
            leveled_up=lv_up,
            ascended=asc,
            exp_gained=gained_exp,
            stars_gained=gained_stars,
            completed_projects=completed,
            new_artifacts=new_arts,
        )

    def handle_buy_upgrade(self, args):
        sv = self.load_save()
        ucfg = self.content()["balance"]["upgrades"]
        uid = str(args.get("upgradeId") or "")
        if uid not in ucfg:
            return self.build_snapshot(sv, extra={"ok": False, "error": "Unknown upgrade"})
        cur_lv = int(sv["upgrades"].get(uid) or 0)
        if cur_lv >= int(ucfg[uid]["maxLevel"]):
            return self.build_snapshot(sv, extra={"ok": False, "error": "Max level reached"})
        cost = self.upgrade_cost(uid, cur_lv)
        if sv["stars"] < cost:
            return self.build_snapshot(sv, extra={"ok": False, "error": "Not enough stars"})
        sv["stars"] -= cost
        sv["upgrades"][uid] = cur_lv + 1
        sv["updatedAt"] = time.time()
        self._safe_write(self.save_path, sv)
        return self.build_snapshot(sv, extra={"ok": True, "bought": uid, "newLevel": cur_lv + 1})

    def handle_switch_track(self, args):
        sv = self.load_save()
        tid = str(args.get("trackId") or "")
        if tid not in self.content()["tracks"]:
            return self.build_snapshot(sv, extra={"ok": False, "error": "Unknown track"})
        sv["idler"]["activeTrack"] = tid
        sv["updatedAt"] = time.time()
        self._safe_write(self.save_path, sv)
        return self.build_snapshot(sv, extra={"ok": True})

    def handle_select_project(self, args):
        sv = self.load_save()
        tid = sv["idler"]["activeTrack"]
        tdef = self.content()["tracks"][tid]
        tstate = sv["idler"]["tracks"][tid]
        pid = str(args.get("projectId") or "")
        proj = next((p for p in tdef["projects"] if p["id"] == pid), None)
        if not proj:
            return self.build_snapshot(sv, extra={"ok": False, "error": "Unknown project"})
        if int(proj["tier"]) > int(tstate.get("unlockedTier") or 1):
            return self.build_snapshot(sv, extra={"ok": False, "error": "Project locked"})
        if tstate["projectId"] != pid:
            tstate["projectId"] = pid
            tstate["progress"] = {"research": 0.0, "build": 0.0, "verify": 0.0}
        sv["updatedAt"] = time.time()
        self._safe_write(self.save_path, sv)
        return self.build_snapshot(sv, extra={"ok": True})

    def handle_resolve_inbox(self, args):
        sv = self.load_save()
        uid = str(args.get("uid") or "")
        choice_idx = int(args.get("choiceIndex") or 0)
        inbox = sv["idler"]["inbox"]
        idx = next((i for i, it in enumerate(inbox) if it["uid"] == uid), -1)
        if idx < 0:
            return self.build_snapshot(sv, extra={"ok": False, "error": "Message already resolved"})

        item = inbox.pop(idx)
        ev = next((e for e in self.content()["inboxEvents"] if e["id"] == item["eventId"]), None)
        if not ev:
            self._safe_write(self.save_path, sv)
            return self.build_snapshot(sv, extra={"ok": True})

        choices = ev.get("choices") or []
        ch = choices[max(0, min(len(choices) - 1, choice_idx))]
        eff = ch.get("effect") or {}

        ep_bonus = self.epoch_bonuses(sv["epoch"])
        exp_gain = int(round(int(eff.get("exp") or 0) * ep_bonus["expMult"]))
        star_gain = int(round(int(eff.get("stars") or 0) * ep_bonus["starMult"]))
        rep_gain = int(eff.get("rep") or 0)
        oc_sec = int(eff.get("overclockSec") or 0)

        tid, _, tstate, proj = self._get_active_project(sv)
        if rep_gain:
            tstate["rep"] = int(tstate.get("rep") or 0) + rep_gain

        completed = []
        boost_pct = float(eff.get("projectBoostPct") or 0.0)
        if boost_pct > 0:
            # Boost all 3 domains proportionally!
            goals = proj["goals"]
            for d in ("research", "build", "verify"):
                comp = self._apply_project_work(sv, d, float(goals[d]) * boost_pct, is_real_tool=False)
                if comp:
                    completed.append(comp)
                    exp_gain += comp["exp"]
                    star_gain += comp["stars"]
                    break

        lv_up, asc = self.award_progress(sv, exp_gain, star_gain, combo=0)
        return self.build_snapshot(
            sv,
            leveled_up=lv_up,
            ascended=asc,
            exp_gained=exp_gain,
            stars_gained=star_gain,
            completed_projects=completed,
            extra={
                "ok": True,
                "replyZh": ch.get("replyZh", ""),
                "replyEn": ch.get("replyEn", ""),
                "overclockSec": oc_sec,
            },
        )

    def handle_sim_tool(self, args):
        """Test-drawer helper: simulate a real Antigravity tool call to test Domain Synergy & Inbox."""
        sv = self.load_save()
        tool_name = str(args.get("tool") or "edit_file")
        if tool_name == "__inbox__":
            self._enqueue_inbox_event(sv, sv["idler"]["activeTrack"])
            sv["updatedAt"] = time.time()
            self._safe_write(self.save_path, sv)
            return self.build_snapshot(sv, extra={"ok": True})

        sv["realToolCalls"] = int(sv.get("realToolCalls") or 0) + 1
        dom = self.map_tool_to_domain(tool_name)
        tmap = self.content()["toolMapping"]["domains"]
        base_work = float((tmap.get(dom) or {}).get("baseWork", 18)) * 1.4
        comp = self._apply_project_work(sv, dom, base_work, source_label=tool_name, is_real_tool=True)
        completed = []
        lv_up = False
        asc = False
        if comp:
            completed.append(comp)
            lv_up, asc = self._award_progress_no_save(sv, comp["exp"], comp["stars"], combo=0)
        self._sync_progression(sv, silent_ack=False)
        sv["updatedAt"] = time.time()
        self._safe_write(self.save_path, sv)
        return self.build_snapshot(sv, leveled_up=lv_up, ascended=asc, completed_projects=completed, extra={"ok": True})

    def handle_progression_action(self, args):
        sv = self.load_save()
        action = str(args.get("action") or "")
        sid = str(args.get("stageId") or "")
        pstate = sv["progression"]

        if action == "ack_tip" and sid:
            if sid not in pstate["ackedTips"]:
                pstate["ackedTips"].append(sid)
        elif action == "visit" and sid:
            if sid not in pstate["ackedTips"]:
                pstate["ackedTips"].append(sid)
            if sid not in pstate["visitedIds"]:
                pstate["visitedIds"].append(sid)
        elif action == "toggle_preview":
            pstate["previewAll"] = not bool(pstate.get("previewAll", False))
        elif action == "jump_next_stage":
            stages = (self.content().get("progression") or {}).get("stages") or []
            unlocked_ids = set(pstate.get("unlockedIds") or [])
            nxt = next((s for s in stages if s["id"] not in unlocked_ids and not s.get("silent")), None)
            if nxt is None:
                nxt = next((s for s in stages if s["id"] not in unlocked_ids), None)
            if nxt:
                pstate["previewAll"] = False
                if "minLevel" in nxt:
                    sv["level"] = max(int(sv["level"]), int(nxt["minLevel"]))
                    sv["exp"] = 0
                    if sv["stars"] < 40:
                        sv["stars"] = 40
                        sv["totalStars"] = max(sv["totalStars"], 40)
                if "minRealTools" in nxt:
                    sv["realToolCalls"] = max(int(sv.get("realToolCalls") or 0), int(nxt["minRealTools"]))
                if "minTotalStars" in nxt:
                    sv["totalStars"] = max(int(sv.get("totalStars") or 0), int(nxt["minTotalStars"]))
                if "minCompletedProjects" in nxt or "minUnlockedTier" in nxt:
                    # Ensure lab is unlocked, then finish active project so inbox & pipeline unlock naturally!
                    if "lab" not in pstate["unlockedIds"]:
                        pstate["unlockedIds"].append("lab")
                    tid, _, tstate, proj = self._get_active_project(sv)
                    for d in ("research", "build", "verify"):
                        tstate["progress"][d] = float(proj["goals"][d])
                    comp = self._apply_project_work(sv, "verify", 1.0, source_label="run_command", is_real_tool=True)
                    if comp:
                        self._award_progress_no_save(sv, comp["exp"], comp["stars"], combo=0)
                self._sync_progression(sv, silent_ack=False)

        sv["updatedAt"] = time.time()
        self._safe_write(self.save_path, sv)
        return self.build_snapshot(sv, extra={"ok": True})

    def handle_forge_rule(self, args):
        sv = self.load_save()
        lcfg = self.content()["balance"].get("loadout") or {}
        all_rules = self.content().get("agentsRules") or []
        owned = set(sv["loadout"]["ownedRules"])
        unowned = [r for r in all_rules if r["id"] not in owned]
        if not unowned:
            return self.build_snapshot(sv, extra={"ok": False, "error": "All 120 Vibe Cards collected!"})

        use_cur = bool(args.get("useCurrency"))
        count = 1 if use_cur else (5 if int(args.get("count") or 1) >= 5 else 1)
        count = min(count, len(unowned))

        if use_cur:
            tid = sv["idler"]["activeTrack"]
            tstate = sv["idler"]["tracks"][tid]
            cur_cost = int(lcfg.get("ruleForgeCostCurrency", 1))
            if int(tstate.get("currency") or 0) < cur_cost:
                return self.build_snapshot(sv, extra={"ok": False, "error": "Not enough Papers / Launches"})
            tstate["currency"] = int(tstate["currency"]) - cur_cost
            # High-luck currency forge favors Rare+ rules!
            weights = {"common": 15, "rare": 42, "epic": 30, "legendary": 13}
        else:
            cost = int(lcfg.get("ruleForge5CostStars", 125)) if count >= 5 else int(lcfg.get("ruleForgeCostStars", 28)) * count
            if sv["stars"] < cost:
                return self.build_snapshot(sv, extra={"ok": False, "error": "Not enough stars"})
            sv["stars"] -= cost
            weights = lcfg.get("rarityWeights") or {"common": 46, "rare": 32, "epic": 16, "legendary": 6}

        forged = []
        pool = list(unowned)
        for _ in range(count):
            if not pool:
                break
            w = [float(weights.get(r.get("rarity", "common"), 10)) for r in pool]
            pick = random.choices(pool, weights=w, k=1)[0]
            pool.remove(pick)
            sv["loadout"]["ownedRules"].append(pick["id"])
            forged.append({
                "id": pick["id"],
                "nameZh": pick["nameZh"],
                "nameEn": pick["nameEn"],
                "rarity": pick.get("rarity", "common"),
            })

        sv["updatedAt"] = time.time()
        self._safe_write(self.save_path, sv)
        return self.build_snapshot(sv, extra={"ok": True, "forged": forged})

    def handle_toggle_rule(self, args):
        sv = self.load_save()
        rid = str(args.get("ruleId") or "")
        if rid not in sv["loadout"]["ownedRules"]:
            return self.build_snapshot(sv, extra={"ok": False, "error": "Rule not owned"})
        eq = sv["loadout"]["equippedRules"]
        max_slots = int((self.content()["balance"].get("loadout") or {}).get("maxRuleSlots", 3))
        if rid in eq:
            eq.remove(rid)
        else:
            if len(eq) >= max_slots:
                return self.build_snapshot(sv, extra={"ok": False, "error": f"Rule slots full ({max_slots}/{max_slots})"})
            eq.append(rid)
        sv["updatedAt"] = time.time()
        self._safe_write(self.save_path, sv)
        return self.build_snapshot(sv, extra={"ok": True})

    def handle_unlock_mcp(self, args):
        sv = self.load_save()
        mid = str(args.get("mcpId") or "")
        mcps = {m["id"]: m for m in self.content().get("mcps") or []}
        m = mcps.get(mid)
        if not m:
            return self.build_snapshot(sv, extra={"ok": False, "error": "Unknown MCP plugin"})
        if mid in sv["loadout"]["ownedMcps"]:
            return self.build_snapshot(sv, extra={"ok": False, "error": "Already unlocked"})

        cost_stars = int(m.get("costStars") or 24)
        req_rep = int(m.get("costRep") or 0)
        total_rep = sum(int((ts or {}).get("rep") or 0) for ts in sv["idler"]["tracks"].values())
        if total_rep < req_rep:
            return self.build_snapshot(sv, extra={"ok": False, "error": f"Requires {req_rep} total Rep"})
        if sv["stars"] < cost_stars:
            return self.build_snapshot(sv, extra={"ok": False, "error": "Not enough stars"})

        sv["stars"] -= cost_stars
        sv["loadout"]["ownedMcps"].append(mid)
        # Auto-equip if a free MCP slot is open!
        max_m = int((self.content()["balance"].get("loadout") or {}).get("maxMcpSlots", 3))
        if len(sv["loadout"]["equippedMcps"]) < max_m:
            sv["loadout"]["equippedMcps"].append(mid)
        sv["updatedAt"] = time.time()
        self._safe_write(self.save_path, sv)
        return self.build_snapshot(sv, extra={"ok": True, "unlockedMcp": m["name"]})

    def handle_toggle_mcp(self, args):
        sv = self.load_save()
        mid = str(args.get("mcpId") or "")
        if mid not in sv["loadout"]["ownedMcps"]:
            return self.build_snapshot(sv, extra={"ok": False, "error": "MCP not unlocked"})
        eq = sv["loadout"]["equippedMcps"]
        max_m = int((self.content()["balance"].get("loadout") or {}).get("maxMcpSlots", 3))
        if mid in eq:
            eq.remove(mid)
        else:
            if len(eq) >= max_m:
                return self.build_snapshot(sv, extra={"ok": False, "error": f"MCP slots full ({max_m}/{max_m})"})
            eq.append(mid)
        sv["updatedAt"] = time.time()
        self._safe_write(self.save_path, sv)
        return self.build_snapshot(sv, extra={"ok": True})

    def handle_set_pref(self, args):
        sv = self.load_save()
        if "sound" in args:
            sv["sound"] = bool(args["sound"])
        if "lang" in args and args["lang"] in ("auto", "zh", "en"):
            sv["lang"] = args["lang"]
        if "theme" in args:
            valid_themes = {"auto", "off"} | {el["id"] for el in (self.content().get("themes") or {}).get("elements") or []}
            if args["theme"] in valid_themes:
                sv["theme"] = args["theme"]
        if "colorScheme" in args and args["colorScheme"] in ("auto", "dark", "light"):
            sv["colorScheme"] = args["colorScheme"]
        sv["updatedAt"] = time.time()
        self._safe_write(self.save_path, sv)
        return self.build_snapshot(sv)

    def handle_reset(self):
        fresh = self.default_save()
        live_raw = self._load_live_raw()
        fresh["idler"]["lastProcessedHookSeq"] = int(live_raw.get("pulseSeq") or 0)
        if os.path.isfile(self.events_path):
            try:
                fresh["idler"]["lastEventOffset"] = os.path.getsize(self.events_path)
            except Exception:
                fresh["idler"]["lastEventOffset"] = 0
        self._safe_write(self.save_path, fresh)
        return self.build_snapshot(fresh, live_raw=live_raw)

    def _read_image_data_uri(self, path):
        try:
            st = os.stat(path)
            if st.st_size <= 0 or st.st_size > 2 * 1024 * 1024:
                return None
            sig = (st.st_mtime_ns, st.st_size)
            cached = self._asset_cache.get(path)
            if cached is not None and cached[0] == sig:
                return cached[1]
            ext = os.path.splitext(path)[1].lower()
            mime = {
                ".webp": "image/webp",
                ".png": "image/png",
                ".jpg": "image/jpeg",
                ".jpeg": "image/jpeg",
            }.get(ext)
            if not mime:
                return None
            with open(path, "rb") as f:
                raw = f.read()
            uri = f"data:{mime};base64," + base64.b64encode(raw).decode("ascii")
            self._asset_cache[path] = (sig, uri)
            return uri
        except Exception:
            return None

    def handle_get_artifact_assets(self, args):
        """Lazy app-only asset loader returning base64 data URIs for requested/unlocked artifact WebP images."""
        sv = self.load_save()
        arts_by_id = {a["id"]: a for a in (self.content().get("artifacts") or []) if isinstance(a, dict) and a.get("id")}
        req_ids = args.get("ids")
        if isinstance(req_ids, list) and req_ids:
            ids = [str(x) for x in req_ids[:32]]
        else:
            ids = list(sv.get("unlockedArtifacts") or [])

        root_real = os.path.realpath(PLUGIN_ROOT)
        override_art_dir = os.path.join(self.override_dir, "artifacts")
        out = {}

        for aid in ids:
            art = arts_by_id.get(aid)
            if not art:
                continue
            chosen_uri = None
            # 1. Check user content_overrides/artifacts/<aid>.{webp,png,jpg,jpeg}
            if os.path.isdir(override_art_dir):
                for ext in (".webp", ".png", ".jpg", ".jpeg"):
                    cand = os.path.join(override_art_dir, f"{aid}{ext}")
                    if os.path.isfile(cand):
                        chosen_uri = self._read_image_data_uri(cand)
                        if chosen_uri:
                            break
            # 2. Check bundled plugin asset path (strictly confined inside PLUGIN_ROOT)
            if not chosen_uri and art.get("image"):
                rel = str(art["image"]).replace("\\", "/").lstrip("/")
                cand = os.path.realpath(os.path.join(root_real, rel))
                if cand.startswith(root_real + os.sep) and os.path.isfile(cand):
                    chosen_uri = self._read_image_data_uri(cand)
            if chosen_uri:
                out[aid] = chosen_uri

        return {"assets": out}
