import copy
import json
import os

PLUGIN_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT_DIR = os.path.join(PLUGIN_ROOT, "content")

_CACHE = {
    "sig": None,
    "data": None,
}


def _read_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def _deep_merge(base, patch):
    if not isinstance(base, dict) or not isinstance(patch, dict):
        return copy.deepcopy(patch)
    out = copy.deepcopy(base)
    for k, v in patch.items():
        if k in out and isinstance(out[k], dict) and isinstance(v, dict):
            out[k] = _deep_merge(out[k], v)
        else:
            out[k] = copy.deepcopy(v)
    return out


def _merge_by_key(base_list, extra_list, key):
    out = [copy.deepcopy(x) for x in base_list]
    idx = {item.get(key): i for i, item in enumerate(out) if isinstance(item, dict) and key in item}
    for item in extra_list:
        if not isinstance(item, dict):
            continue
        k = item.get(key)
        if k in idx:
            out[idx[k]] = _deep_merge(out[idx[k]], item)
        else:
            idx[k] = len(out)
            out.append(copy.deepcopy(item))
    return out


def _apply_extra_pack(bundle, pack):
    if not isinstance(pack, dict):
        return bundle
    if "balance" in pack and isinstance(pack["balance"], dict):
        bundle["balance"] = _deep_merge(bundle["balance"], pack["balance"])
    if "toolMapping" in pack and isinstance(pack["toolMapping"], dict):
        bundle["toolMapping"] = _deep_merge(bundle["toolMapping"], pack["toolMapping"])
    if "ranks" in pack and isinstance(pack["ranks"], list):
        bundle["ranks"] = _merge_by_key(bundle["ranks"], pack["ranks"], "level")
        bundle["ranks"].sort(key=lambda r: int(r.get("level") or 0))
    if "medalTiers" in pack and isinstance(pack["medalTiers"], list):
        bundle["medalTiers"] = _merge_by_key(bundle["medalTiers"], pack["medalTiers"], "id")
        bundle["medalTiers"].sort(key=lambda m: int(m.get("minEpoch") or 0))
    if "tracks" in pack and isinstance(pack["tracks"], dict):
        for tid, tdata in pack["tracks"].items():
            if tid not in bundle["tracks"]:
                bundle["tracks"][tid] = copy.deepcopy(tdata)
            else:
                merged_track = _deep_merge(bundle["tracks"][tid], {k: v for k, v in tdata.items() if k != "projects"})
                if isinstance(tdata.get("projects"), list):
                    merged_track["projects"] = _merge_by_key(
                        bundle["tracks"][tid].get("projects") or [],
                        tdata["projects"],
                        "id",
                    )
                bundle["tracks"][tid] = merged_track
    if "events" in pack and isinstance(pack["events"], list):
        bundle["inboxEvents"] = _merge_by_key(bundle["inboxEvents"], pack["events"], "id")
    if "inboxEvents" in pack and isinstance(pack["inboxEvents"], list):
        bundle["inboxEvents"] = _merge_by_key(bundle["inboxEvents"], pack["inboxEvents"], "id")
    if "rules" in pack and isinstance(pack["rules"], list):
        bundle["agentsRules"] = _merge_by_key(bundle["agentsRules"], pack["rules"], "id")
    if "agentsRules" in pack and isinstance(pack["agentsRules"], list):
        bundle["agentsRules"] = _merge_by_key(bundle["agentsRules"], pack["agentsRules"], "id")
    if "sets" in pack and isinstance(pack["sets"], list):
        bundle["mcpSets"] = _merge_by_key(bundle["mcpSets"], pack["sets"], "id")
    if "mcps" in pack and isinstance(pack["mcps"], list):
        bundle["mcps"] = _merge_by_key(bundle["mcps"], pack["mcps"], "id")
    if "themes" in pack and isinstance(pack["themes"], dict):
        if isinstance(pack["themes"].get("elements"), list):
            bundle["themes"]["elements"] = _merge_by_key(
                bundle["themes"].get("elements") or [],
                pack["themes"]["elements"],
                "id",
            )
    if "artifacts" in pack and isinstance(pack["artifacts"], list):
        bundle["artifacts"] = _merge_by_key(bundle.get("artifacts") or [], pack["artifacts"], "id")
    if "devMode" in pack and isinstance(pack["devMode"], bool):
        bundle["devMode"] = pack["devMode"]
    if "progression" in pack and isinstance(pack["progression"], dict):
        pp = pack["progression"]
        if "activePreset" in pp and isinstance(pp["activePreset"], str):
            bundle["progression"]["activePreset"] = pp["activePreset"]
        if isinstance(pp.get("presets"), dict):
            bundle["progression"]["presets"] = _deep_merge(
                bundle["progression"].get("presets") or {},
                pp["presets"],
            )
        if isinstance(pp.get("stages"), list):
            bundle["progression"]["stages"] = _merge_by_key(
                bundle["progression"].get("stages") or [],
                pp["stages"],
                "id",
            )
            bundle["progression"]["stages"].sort(key=lambda s: int(s.get("order") or 99))
    return bundle


def _resolve_presets(bundle):
    """Apply activePreset for balance (expCurve/spawnTiming/idler) and progression stages, preserving explicit overrides."""
    bal = bundle.get("balance") or {}
    b_presets = bal.get("presets") or {}
    b_active = str(bal.get("activePreset") or "marathon")
    b_chosen = b_presets.get(b_active) or next(iter(b_presets.values()), {})
    bal["activePreset"] = b_active
    for sec in ("expCurve", "spawnTiming", "idler"):
        base_sec = copy.deepcopy(b_chosen.get(sec) or {})
        if isinstance(bal.get(sec), dict):
            bal[sec] = _deep_merge(base_sec, bal[sec])
        elif base_sec:
            bal[sec] = base_sec
    bundle["balance"] = bal

    prog = bundle.get("progression") or {}
    p_presets = prog.get("presets") or {}
    p_active = str(prog.get("activePreset") or "marathon")
    p_chosen = p_presets.get(p_active) or next(iter(p_presets.values()), {})
    prog["activePreset"] = p_active
    resolved_stages = []
    for st in (prog.get("stages") or []):
        sid = st.get("id")
        preset_vals = p_chosen.get(sid) if isinstance(p_chosen.get(sid), dict) else {}
        merged = copy.deepcopy(preset_vals)
        merged.update(copy.deepcopy(st))
        resolved_stages.append(merged)
    resolved_stages.sort(key=lambda s: int(s.get("order") or 99))
    prog["stages"] = resolved_stages
    bundle["progression"] = prog
    return bundle


def _collect_paths(content_dir, override_dir=None):
    paths = []
    manifest_path = os.path.join(content_dir, "manifest.json")
    if os.path.isfile(manifest_path):
        paths.append(manifest_path)
        try:
            manifest = _read_json(manifest_path)
        except Exception:
            manifest = {}
        for rel in (manifest.get("files") or {}).values():
            p = os.path.join(content_dir, rel)
            if os.path.isfile(p):
                paths.append(p)
        for rel in manifest.get("extraPacks") or []:
            p = os.path.join(content_dir, rel)
            if os.path.isfile(p):
                paths.append(p)
    if override_dir and os.path.isdir(override_dir):
        for name in sorted(os.listdir(override_dir)):
            if name.endswith(".json"):
                paths.append(os.path.join(override_dir, name))
    return paths


def _signature(paths):
    sig = []
    for p in paths:
        try:
            st = os.stat(p)
            sig.append((p, st.st_mtime_ns, st.st_size))
        except Exception:
            sig.append((p, 0, 0))
    return tuple(sig)


def load_content(content_dir=None, override_dir=None):
    cdir = content_dir or CONTENT_DIR
    paths = _collect_paths(cdir, override_dir)
    sig = _signature(paths)
    if _CACHE["sig"] == sig and _CACHE["data"] is not None:
        return _CACHE["data"]

    manifest = _read_json(os.path.join(cdir, "manifest.json"))
    files = manifest.get("files") or {}

    ranks_doc = _read_json(os.path.join(cdir, files.get("ranks", "ranks.json")))
    balance_doc = _read_json(os.path.join(cdir, files.get("balance", "balance.json")))
    tool_map_doc = _read_json(os.path.join(cdir, files.get("toolMapping", "tool_mapping.json")))
    tracks_doc = _read_json(os.path.join(cdir, files.get("tracks", "tracks.json")))
    inbox_doc = _read_json(os.path.join(cdir, files.get("inboxEvents", "inbox_events.json")))

    rules_path = os.path.join(cdir, files.get("agentsRules", "agents_rules.json"))
    rules_doc = _read_json(rules_path) if os.path.isfile(rules_path) else {"rules": []}
    mcp_path = os.path.join(cdir, files.get("mcpSets", "mcp_sets.json"))
    mcp_doc = _read_json(mcp_path) if os.path.isfile(mcp_path) else {"sets": [], "mcps": []}
    prog_path = os.path.join(cdir, files.get("progression", "progression.json"))
    prog_doc = _read_json(prog_path) if os.path.isfile(prog_path) else {"stages": []}
    prog_stages = sorted(prog_doc.get("stages") or [], key=lambda s: int(s.get("order") or 99))
    themes_path = os.path.join(cdir, files.get("themes", "themes.json"))
    themes_doc = _read_json(themes_path) if os.path.isfile(themes_path) else {"elements": []}
    art_path = os.path.join(cdir, files.get("artifacts", "artifacts.json"))
    art_doc = _read_json(art_path) if os.path.isfile(art_path) else {"artifacts": []}

    bundle = {
        "packName": manifest.get("packName", "VIBE // IDLE"),
        "packVersion": manifest.get("packVersion", "0.7.0"),
        "devMode": False,
        "ranks": sorted(ranks_doc.get("ranks") or [], key=lambda r: int(r.get("level") or 0)),
        "medalTiers": sorted(ranks_doc.get("medalTiers") or [], key=lambda m: int(m.get("minEpoch") or 0)),
        "balance": balance_doc,
        "themes": {"elements": copy.deepcopy(themes_doc.get("elements") or [])},
        "artifacts": copy.deepcopy(art_doc.get("artifacts") or []),
        "progression": {
            "activePreset": prog_doc.get("activePreset", "marathon"),
            "presets": copy.deepcopy(prog_doc.get("presets") or {}),
            "stages": prog_stages,
        },
        "toolMapping": tool_map_doc,
        "tracks": tracks_doc.get("tracks") or {},
        "inboxEvents": inbox_doc.get("events") or [],
        "agentsRules": rules_doc.get("rules") or [],
        "mcpSets": mcp_doc.get("sets") or [],
        "mcps": mcp_doc.get("mcps") or [],
    }

    for rel in manifest.get("extraPacks") or []:
        ep = os.path.join(cdir, rel)
        if os.path.isfile(ep):
            try:
                _apply_extra_pack(bundle, _read_json(ep))
            except Exception:
                pass

    if override_dir and os.path.isdir(override_dir):
        for name in sorted(os.listdir(override_dir)):
            if not name.endswith(".json"):
                continue
            try:
                _apply_extra_pack(bundle, _read_json(os.path.join(override_dir, name)))
            except Exception:
                pass

    _resolve_presets(bundle)
    _CACHE["sig"] = sig
    _CACHE["data"] = bundle
    return bundle
