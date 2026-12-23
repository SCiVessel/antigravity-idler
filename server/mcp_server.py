import json
import os
import sys

SERVER_DIR = os.path.dirname(os.path.abspath(__file__))
if SERVER_DIR not in sys.path:
    sys.path.insert(0, SERVER_DIR)

from game_engine import GameEngine, SERVER_VERSION

APP_URI = "ui://vibe-idle/app.html"
PLUGIN_ROOT = os.path.dirname(SERVER_DIR)
UI_DIR = os.path.join(PLUGIN_ROOT, "ui")


def resolve_data_dir():
    for arg in sys.argv[1:]:
        if arg.startswith("--data_dir="):
            val = arg.split("=", 1)[1].strip()
            if val:
                return val
    env_dir = os.environ.get("PLUGIN_DATA")
    if env_dir and env_dir.strip():
        return env_dir.strip()
    return os.path.join(os.path.expanduser("~"), ".gemini", "config", "plugin-data", "vibe-idle")


ENGINE = GameEngine(resolve_data_dir())


def assemble_ui_html():
    """Assemble modular ui/{index.html,styles.css,app.js} + pluggable content/*.json into one CSP-safe HTML doc."""
    index_path = os.path.join(UI_DIR, "index.html")
    css_path = os.path.join(UI_DIR, "styles.css")
    js_path = os.path.join(UI_DIR, "app.js")

    with open(index_path, "r", encoding="utf-8") as f:
        tpl = f.read()
    with open(css_path, "r", encoding="utf-8") as f:
        css = f.read()
    with open(js_path, "r", encoding="utf-8") as f:
        js = f.read()

    content_json = json.dumps(ENGINE.content(), ensure_ascii=False).replace("</", "<\\/")
    return (
        tpl.replace("/*__INLINE_CSS__*/", css)
        .replace("/*__INJECTED_CONTENT__*/", f"window.__VIBE_CONTENT__ = {content_json};")
        .replace("/*__INLINE_JS__*/", js)
    )


TOOLS = [
    {
        "name": "open_vibe_idle",
        "title": "VIBE // IDLE",
        "description": "Open the VIBE // IDLE starlight clicker & agent-synced idler companion in the Antigravity side pane or full workspace.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "_meta": {
            "ui": {"resourceUri": APP_URI},
            "ui/resourceUri": APP_URI,
            "com.google.antigravity/ui": {
                "entrypoints": [
                    {"type": "aux_pane", "title": "VIBE // IDLE", "hideFloatingComposer": True},
                    {"type": "global", "title": "VIBE // IDLE"},
                ]
            },
        },
    },
    {
        "name": "vibe_poll_state",
        "title": "Poll VIBE // IDLE live state",
        "description": "App-only: poll live agent activity, tool-to-domain synergies, EXP, stars, upgrades, Idler projects, and Inbox.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_collect_star",
        "title": "Collect starlight token",
        "description": "App-only: collect a starlight token and inject compute fuel into the active project.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "tier": {"type": "string", "enum": ["soft", "surge", "gold"]},
                "combo": {"type": "integer"},
                "antigravity": {"type": "boolean"},
                "overclock": {"type": "boolean"},
                "auto": {"type": "boolean"},
                "mode": {"type": "string", "enum": ["precision", "magnet", "bot"]},
            },
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_collect_event",
        "title": "Resolve special tool drop event",
        "description": "App-only: persist reward from squashed bug, overclock prism, harvest core, or Antigravity trigger.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "kind": {"type": "string", "enum": ["bug", "overclock", "harvest", "antigravity_trigger"]},
                "combo": {"type": "integer"},
                "antigravity": {"type": "boolean"},
                "overclock": {"type": "boolean"},
                "count": {"type": "integer"},
            },
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_buy_upgrade",
        "title": "Buy repeatable companion upgrade",
        "description": "App-only: spend stars to upgrade magnet, refraction, antigravity, or rescue bot.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "upgradeId": {"type": "string", "enum": ["magnet", "refraction", "antigravity", "collector"]},
            },
            "required": ["upgradeId"],
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_switch_track",
        "title": "Switch Idler career track",
        "description": "App-only: switch between Academic PhD and Industry Startup tracks.",
        "inputSchema": {
            "type": "object",
            "properties": {"trackId": {"type": "string"}},
            "required": ["trackId"],
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_select_project",
        "title": "Select unlocked track project",
        "description": "App-only: switch active project within the current track.",
        "inputSchema": {
            "type": "object",
            "properties": {"projectId": {"type": "string"}},
            "required": ["projectId"],
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_resolve_inbox",
        "title": "Resolve inbox decision event",
        "description": "App-only: choose a decision option on an inbox email to claim rewards.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "uid": {"type": "string"},
                "choiceIndex": {"type": "integer"},
            },
            "required": ["uid", "choiceIndex"],
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_sim_tool",
        "title": "Simulate tool-to-domain synergy",
        "description": "App-only: test helper to simulate a real agent tool synergy pulse or inbox message.",
        "inputSchema": {
            "type": "object",
            "properties": {"tool": {"type": "string"}},
            "required": ["tool"],
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_forge_rule",
        "title": "Forge random Vibe Cards",
        "description": "App-only: spend stars or track papers/launches to unlock unowned in-game Vibe Cards.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "count": {"type": "integer"},
                "useCurrency": {"type": "boolean"},
            },
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_toggle_rule",
        "title": "Equip or unequip a Vibe Card",
        "description": "App-only: toggle an owned in-game Vibe Card in the 3 active deck slots.",
        "inputSchema": {
            "type": "object",
            "properties": {"ruleId": {"type": "string"}},
            "required": ["ruleId"],
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_unlock_mcp",
        "title": "Unlock an MCP synergy plugin",
        "description": "App-only: unlock an MCP plugin using stars and reputation threshold.",
        "inputSchema": {
            "type": "object",
            "properties": {"mcpId": {"type": "string"}},
            "required": ["mcpId"],
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_toggle_mcp",
        "title": "Equip or unequip an MCP plugin",
        "description": "App-only: toggle an unlocked MCP plugin to form 2/3 or 3/3 synergy sets.",
        "inputSchema": {
            "type": "object",
            "properties": {"mcpId": {"type": "string"}},
            "required": ["mcpId"],
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_progression_action",
        "title": "Acknowledge unlock tip or toggle progression preview",
        "description": "App-only: dismiss unlock whisper card, clear new-module pulse, toggle preview-all, or jump to next unlock stage.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "action": {"type": "string", "enum": ["ack_tip", "visit", "toggle_preview", "jump_next_stage"]},
                "stageId": {"type": "string"},
            },
            "required": ["action"],
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_set_pref",
        "title": "Update companion preferences",
        "description": "App-only: persist sound, language (zh/en), elemental background theme, and light/dark color scheme preferences.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "sound": {"type": "boolean"},
                "lang": {"type": "string", "enum": ["auto", "zh", "en"]},
                "theme": {"type": "string"},
                "colorScheme": {"type": "string", "enum": ["auto", "dark", "light"]},
            },
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_get_artifact_assets",
        "title": "Load artifact WebP gallery images",
        "description": "App-only: lazily return base64 WebP data URIs for unlocked delivery artifacts.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "ids": {"type": "array", "items": {"type": "string"}},
            },
            "additionalProperties": False,
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "vibe_reset_progress",
        "title": "Reset companion progress",
        "description": "App-only: reset VIBE // IDLE progress.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
]


def tool_response(data, summary_text=None):
    txt = summary_text if summary_text is not None else json.dumps(data, ensure_ascii=False)
    return {
        "content": [{"type": "text", "text": txt}],
        "structuredContent": data,
    }


def dispatch_request(msg):
    method = msg.get("method")
    msg_id = msg.get("id")
    params = msg.get("params") or {}

    if msg_id is None:
        return None

    if method == "initialize":
        client_ver = params.get("protocolVersion") or "2025-03-26"
        return {
            "jsonrpc": "2.0",
            "id": msg_id,
            "result": {
                "protocolVersion": client_ver,
                "capabilities": {
                    "tools": {"listChanged": False},
                    "resources": {"subscribe": False, "listChanged": False},
                },
                "serverInfo": {"name": "vibe-idle", "version": SERVER_VERSION},
            },
        }

    if method == "ping":
        return {"jsonrpc": "2.0", "id": msg_id, "result": {}}

    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": msg_id, "result": {"tools": TOOLS}}

    if method == "resources/list":
        return {
            "jsonrpc": "2.0",
            "id": msg_id,
            "result": {
                "resources": [
                    {
                        "uri": APP_URI,
                        "name": "VIBE // IDLE Companion",
                        "description": "Antigravity live starlight clicker & agent-synced idler companion.",
                        "mimeType": "text/html;profile=mcp-app",
                        "_meta": {"ui": {"prefersBorder": False}},
                    }
                ]
            },
        }

    if method == "resources/read":
        uri = params.get("uri")
        if uri != APP_URI:
            return {
                "jsonrpc": "2.0",
                "id": msg_id,
                "error": {"code": -32602, "message": f"Unknown resource URI: {uri}"},
            }
        return {
            "jsonrpc": "2.0",
            "id": msg_id,
            "result": {
                "contents": [
                    {
                        "uri": APP_URI,
                        "mimeType": "text/html;profile=mcp-app",
                        "text": assemble_ui_html(),
                        "_meta": {"ui": {"prefersBorder": False}},
                    }
                ]
            },
        }

    if method == "tools/call":
        name = params.get("name")
        args = params.get("arguments") or {}
        if name == "open_vibe_idle":
            snap = ENGINE.handle_poll()
            p = snap["progress"]
            idl = snap["idler"]
            proj = idl["activeProject"]
            prog = snap.get("progression") or {}
            lab_open = bool((prog.get("unlocked") or {}).get("lab"))
            use_zh = str(p.get("lang") or "auto").lower() == "zh"
            rank_label = p["rankZh"] if use_zh else p["rankEn"]
            ep_tag = f" · Epoch {p['epoch']}" if p["epoch"] > 0 else ""
            if lab_open:
                proj_part = (
                    f" · 当前项目: {proj['nameZh']} ({proj['overallPct']}%)"
                    if use_zh
                    else f" · Active project: {proj['nameEn']} ({proj['overallPct']}%)"
                )
            else:
                proj_part = ""
            summary = (
                f"VIBE // IDLE v{SERVER_VERSION}{ep_tag} · {p['levelLabel']} {rank_label} "
                f"({p['exp']}/{p['expNeed']} EXP · ✦ {p['stars']}){proj_part}"
            )
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(snap, summary)}
        if name == "vibe_poll_state":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_poll())}
        if name == "vibe_collect_star":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_collect_star(args))}
        if name == "vibe_collect_event":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_collect_event(args))}
        if name == "vibe_buy_upgrade":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_buy_upgrade(args))}
        if name == "vibe_switch_track":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_switch_track(args))}
        if name == "vibe_select_project":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_select_project(args))}
        if name == "vibe_resolve_inbox":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_resolve_inbox(args))}
        if name == "vibe_sim_tool":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_sim_tool(args))}
        if name == "vibe_forge_rule":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_forge_rule(args))}
        if name == "vibe_toggle_rule":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_toggle_rule(args))}
        if name == "vibe_unlock_mcp":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_unlock_mcp(args))}
        if name == "vibe_toggle_mcp":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_toggle_mcp(args))}
        if name == "vibe_progression_action":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_progression_action(args))}
        if name == "vibe_set_pref":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_set_pref(args))}
        if name == "vibe_get_artifact_assets":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_get_artifact_assets(args))}
        if name == "vibe_reset_progress":
            return {"jsonrpc": "2.0", "id": msg_id, "result": tool_response(ENGINE.handle_reset())}

        return {
            "jsonrpc": "2.0",
            "id": msg_id,
            "error": {"code": -32601, "message": f"Unknown tool: {name}"},
        }

    return {
        "jsonrpc": "2.0",
        "id": msg_id,
        "error": {"code": -32601, "message": f"Method not found: {method}"},
    }


def write_message(obj):
    raw = (json.dumps(obj, ensure_ascii=False) + "\n").encode("utf-8")
    sys.stdout.buffer.write(raw)
    sys.stdout.buffer.flush()


def read_messages():
    buf_in = sys.stdin.buffer
    while True:
        line = buf_in.readline()
        if not line:
            break
        stripped = line.strip()
        if not stripped:
            continue
        if stripped.lower().startswith(b"content-length:"):
            try:
                length = int(stripped.split(b":", 1)[1].strip())
            except Exception:
                continue
            while True:
                hdr = buf_in.readline()
                if not hdr or hdr.strip() == b"":
                    break
            body = buf_in.read(length)
            if not body:
                break
            yield json.loads(body.decode("utf-8"))
        else:
            yield json.loads(stripped.decode("utf-8"))


def main():
    for msg in read_messages():
        try:
            resp = dispatch_request(msg)
            if resp is not None:
                write_message(resp)
        except Exception as exc:
            if msg.get("id") is not None:
                write_message({
                    "jsonrpc": "2.0",
                    "id": msg["id"],
                    "error": {"code": -32603, "message": str(exc)},
                })


if __name__ == "__main__":
    main()
