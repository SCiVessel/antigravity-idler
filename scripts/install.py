#!/usr/bin/env python3
"""Cross-platform installer for VIBE // IDLE (Windows, macOS, Linux).

Copies the plugin bundle into ~/.gemini/config/plugins/vibe-idle/, stamps the
verified Python 3 interpreter path into mcp_config.json and hooks.json so
Antigravity launches reliably without PATH quirks, removes legacy unused files,
and runs a quick MCP initialize + tools/list self-check.
"""
import argparse
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile


def check_python_version():
    if sys.version_info < (3, 9):
        print(f"[ERROR] Python 3.9+ required, found {sys.version.split()[0]}", file=sys.stderr)
        sys.exit(1)


def copy_plugin_files(src_root: pathlib.Path, dst_root: pathlib.Path):
    copy_items = [
        "plugin.json",
        "assets",
        "content",
        "hooks",
        "server",
        "ui",
    ]
    dst_root.mkdir(parents=True, exist_ok=True)
    for name in copy_items:
        src = src_root / name
        dst = dst_root / name
        if not src.exists():
            continue
        if src.is_dir():
            shutil.copytree(
                src,
                dst,
                dirs_exist_ok=True,
                ignore=shutil.ignore_patterns("__pycache__", "*.pyc", "*.pyo", ".DS_Store"),
            )
        else:
            shutil.copy2(src, dst)

    # Clean legacy unused v0.3 single-file HTML if present
    legacy = dst_root / "ui" / "app.html"
    if legacy.exists():
        try:
            legacy.unlink()
        except OSError:
            pass


def stamp_runtime_configs(src_root: pathlib.Path, dst_root: pathlib.Path, py_exe: str):
    py_norm = py_exe.replace("\\", "/")

    # 1. mcp_config.json
    mc = json.loads((src_root / "mcp_config.json").read_text(encoding="utf-8"))
    for srv in mc.get("mcpServers", {}).values():
        if isinstance(srv, dict):
            srv["command"] = py_exe
    (dst_root / "mcp_config.json").write_text(
        json.dumps(mc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # 2. hooks.json (quote interpreter path if it contains spaces)
    quoted_py = f'"{py_exe}"' if " " in py_exe else py_exe
    hk = json.loads((src_root / "hooks.json").read_text(encoding="utf-8"))
    for _ev, arr in hk.get("vibe-idle-activity", {}).items():
        for item in arr:
            handlers = item.get("hooks") if isinstance(item, dict) and "hooks" in item else [item]
            for h in handlers:
                cmd = h.get("command", "")
                for prefix in ("python3 -S ", "python -S "):
                    if cmd.startswith(prefix):
                        h["command"] = f"{quoted_py} -S " + cmd[len(prefix):]
                        break
    (dst_root / "hooks.json").write_text(
        json.dumps(hk, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return py_norm


def self_check_mcp(dst_root: pathlib.Path, py_exe: str):
    with tempfile.TemporaryDirectory() as td:
        proc = subprocess.Popen(
            [py_exe, "-u", str(dst_root / "server" / "mcp_server.py"), f"--data_dir={td}"],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
        )
        try:
            def rpc(req):
                proc.stdin.write(json.dumps(req) + "\n")
                proc.stdin.flush()
                line = proc.stdout.readline()
                if not line:
                    raise RuntimeError(f"MCP server closed unexpectedly: {proc.stderr.read()}")
                return json.loads(line)

            r_init = rpc({
                "jsonrpc": "2.0",
                "id": 1,
                "method": "initialize",
                "params": {"protocolVersion": "2026-01-26", "clientInfo": {"name": "installer", "version": "1.0"}, "capabilities": {}},
            })
            ver = r_init["result"]["serverInfo"]["version"]
            r_tools = rpc({"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}})
            tools = r_tools["result"]["tools"]
            visible = [t["name"] for t in tools if "app" not in (((t.get("_meta") or {}).get("ui") or {}).get("visibility") or [])]
            return ver, len(tools), visible
        finally:
            proc.terminate()
            try:
                proc.wait(timeout=3)
            except Exception:
                proc.kill()


def main():
    check_python_version()
    parser = argparse.ArgumentParser(description="Install VIBE // IDLE Antigravity plugin")
    parser.add_argument(
        "--target",
        default=str(pathlib.Path.home() / ".gemini" / "config" / "plugins" / "vibe-idle"),
        help="Destination plugin directory (default: ~/.gemini/config/plugins/vibe-idle)",
    )
    parser.add_argument("--no-check", action="store_true", help="Skip MCP server self-check")
    args = parser.parse_args()

    src_root = pathlib.Path(__file__).resolve().parent.parent
    dst_root = pathlib.Path(args.target).expanduser().resolve()
    py_exe = os.path.abspath(sys.executable)

    print(f"[VIBE // IDLE] Source : {src_root}")
    print(f"[VIBE // IDLE] Target : {dst_root}")
    print(f"[VIBE // IDLE] Python : {py_exe} ({sys.version.split()[0]})")

    copy_plugin_files(src_root, dst_root)
    stamp_runtime_configs(src_root, dst_root, py_exe)

    if not args.no_check:
        ver, total_tools, visible = self_check_mcp(dst_root, py_exe)
        print(f"[PASS] MCP self-check OK: v{ver} ({total_tools} tools total, model-visible: {visible})")

    print("[DONE] Installed cleanly! Refresh \"vibe-idle\" in Antigravity Plugins -> VIBE // IDLE (or restart app).")


if __name__ == "__main__":
    main()
