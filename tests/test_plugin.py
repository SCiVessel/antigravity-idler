"""Zero-dependency cross-platform verification suite for VIBE // IDLE."""
import json
import os
import pathlib
import subprocess
import sys
import tempfile
import unittest

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent

ALLOWED_PLUGIN_FIELDS = {
    "name",
    "displayName",
    "version",
    "description",
    "logo",
    "suggestedPrompts",
    "author",
    "homepage",
    "repository",
    "disabled",
}


class TestPluginManifestsAndAssets(unittest.TestCase):
    def test_plugin_json_schema_and_versions(self):
        plugin = json.loads((REPO_ROOT / "plugin.json").read_text(encoding="utf-8"))
        manifest = json.loads((REPO_ROOT / "content" / "manifest.json").read_text(encoding="utf-8"))

        unknown = set(plugin.keys()) - ALLOWED_PLUGIN_FIELDS
        self.assertEqual(unknown, set(), f"Unknown plugin.json fields: {unknown}")
        self.assertEqual(plugin["name"], "vibe-idle")
        self.assertTrue((REPO_ROOT / plugin["logo"]).is_file(), "plugin logo missing")
        self.assertLessEqual(len(plugin.get("suggestedPrompts", [])), 3)
        self.assertEqual(plugin["version"], manifest["packVersion"])

        sys.path.insert(0, str(REPO_ROOT / "server"))
        import game_engine
        self.assertEqual(plugin["version"], game_engine.SERVER_VERSION)

    def test_mcp_config_and_hooks_json(self):
        mc = json.loads((REPO_ROOT / "mcp_config.json").read_text(encoding="utf-8"))
        servers = mc.get("mcpServers", {})
        self.assertIn("vibe-idle", servers, "MCP server must use namespaced key 'vibe-idle'")
        self.assertNotIn("companion", servers)

        hk = json.loads((REPO_ROOT / "hooks.json").read_text(encoding="utf-8"))
        self.assertIn("vibe-idle-activity", hk)
        for ev in ("SessionStart", "PreInvocation", "PostToolUse", "PostInvocation", "Stop"):
            self.assertIn(ev, hk["vibe-idle-activity"])

    def test_content_jsons_and_16_webp_artifacts(self):
        for jf in sorted((REPO_ROOT / "content").glob("*.json")):
            json.loads(jf.read_text(encoding="utf-8"))

        arts = json.loads((REPO_ROOT / "content" / "artifacts.json").read_text(encoding="utf-8"))["artifacts"]
        self.assertEqual(len(arts), 16)
        for art in arts:
            p = REPO_ROOT / art["image"]
            self.assertTrue(p.is_file(), f"Missing artifact WebP: {p}")
            hdr = p.read_bytes()[:12]
            self.assertEqual(hdr[:4], b"RIFF")
            self.assertEqual(hdr[8:12], b"WEBP")

    def test_shell_lf_and_zero_copy_leaks(self):
        self.assertNotIn(b"\r", (REPO_ROOT / "install.sh").read_bytes(), "install.sh must use LF line endings")
        for sub in ("ui", "content", "server"):
            for p in (REPO_ROOT / sub).rglob("*"):
                if p.is_file() and p.suffix in (".html", ".css", ".js", ".json", ".py"):
                    txt = p.read_text(encoding="utf-8")
                    self.assertNotIn("agents.md", txt.lower(), f"Unexpected AGENTS.md mention in {p}")
                    self.assertNotIn("真 Agent", txt, f"Unexpected copy in {p}")
                    self.assertNotIn("C:\\Users\\", txt, f"Hardcoded Windows user path in {p}")
                    self.assertNotIn("/Users/", txt, f"Hardcoded macOS user path in {p}")


class TestMcpProtocolAndHooks(unittest.TestCase):
    def test_mcp_stdio_visibility_and_lazy_assets(self):
        plugin = json.loads((REPO_ROOT / "plugin.json").read_text(encoding="utf-8"))
        with tempfile.TemporaryDirectory(prefix="vibe_mcp_test_") as td:
            proc = subprocess.Popen(
                [sys.executable, "-u", str(REPO_ROOT / "server" / "mcp_server.py"), f"--data_dir={td}"],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                encoding="utf-8",
            )
            reqs = [
                {
                    "jsonrpc": "2.0",
                    "id": 1,
                    "method": "initialize",
                    "params": {
                        "protocolVersion": "2026-01-26",
                        "capabilities": {},
                        "clientInfo": {"name": "unittest", "version": "1.0"},
                    },
                },
                {"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}},
                {"jsonrpc": "2.0", "id": 3, "method": "resources/read", "params": {"uri": "ui://vibe-idle/app.html"}},
                {
                    "jsonrpc": "2.0",
                    "id": 4,
                    "method": "tools/call",
                    "params": {
                        "name": "vibe_get_artifact_assets",
                        "arguments": {"ids": ["art_arxiv_pdf", "art_first_harvest"]},
                    },
                },
                {
                    "jsonrpc": "2.0",
                    "id": 5,
                    "method": "tools/call",
                    "params": {"name": "vibe_poll_state", "arguments": {}},
                },
                {
                    "jsonrpc": "2.0",
                    "id": 6,
                    "method": "tools/call",
                    "params": {"name": "open_vibe_idle", "arguments": {}},
                },
            ]
            out, err = proc.communicate("\n".join(json.dumps(r) for r in reqs) + "\n", timeout=20)
            self.assertEqual(proc.returncode, 0, err)
            resps = [json.loads(ln) for ln in out.strip().splitlines() if ln.strip()]
            self.assertEqual(resps[0]["result"]["serverInfo"]["version"], plugin["version"])

            tools = resps[1]["result"]["tools"]
            visible = [
                t["name"]
                for t in tools
                if "app" not in (((t.get("_meta") or {}).get("ui") or {}).get("visibility") or [])
            ]
            self.assertEqual(len(tools), 17)
            self.assertEqual(visible, ["open_vibe_idle"])

            html = resps[2]["result"]["contents"][0]["text"]
            self.assertNotIn("data:image/webp;base64,", html, "WebPs must be lazy-loaded, not inlined")
            self.assertNotIn("agents.md", html.lower())

            assets = resps[3]["result"]["structuredContent"]["assets"]
            self.assertEqual(set(assets.keys()), {"art_arxiv_pdf", "art_first_harvest"})
            for uri in assets.values():
                self.assertTrue(uri.startswith("data:image/webp;base64,"))

            snap = resps[4]["result"]["structuredContent"]
            self.assertEqual(snap["progress"]["level"], 1)

            open_summary = resps[5]["result"]["content"][0]["text"]
            self.assertIn("Prompt Apprentice", open_summary)
            self.assertNotIn("当前项目", open_summary)
            self.assertNotIn("Active project", open_summary)

    def test_hook_outputs_zero_tokens_and_ignores_self_tools(self):
        with tempfile.TemporaryDirectory(prefix="vibe_hook_test_") as td:
            env = dict(os.environ, PLUGIN_DATA=td)
            hook_script = str(REPO_ROOT / "hooks" / "record_activity.py")

            def run_hook(payload):
                return subprocess.run(
                    [sys.executable, "-S", hook_script],
                    input=json.dumps(payload),
                    capture_output=True,
                    text=True,
                    encoding="utf-8",
                    env=env,
                    timeout=10,
                )

            # 1) Normal agent tool call -> strictly "{}"
            r1 = run_hook({
                "hookEventName": "PostToolUse",
                "modelName": "Gemini Argon (High)",
                "toolCall": {"name": "edit_file"},
                "error": False,
            })
            self.assertEqual(r1.returncode, 0, r1.stderr)
            self.assertEqual(r1.stdout.strip(), "{}")

            # 2) Self companion tool call -> ignored, strictly "{}"
            r2 = run_hook({
                "hookEventName": "PostToolUse",
                "modelName": "Gemini Argon (High)",
                "toolCall": {"name": "vibe-idle_vibe_poll_state"},
            })
            self.assertEqual(r2.returncode, 0, r2.stderr)
            self.assertEqual(r2.stdout.strip(), "{}")

            # 3) Stop event -> strictly '{"decision":"stop"}'
            r3 = run_hook({
                "hookEventName": "Stop",
                "modelName": "Gemini Argon (High)",
                "terminationReason": "NO_TOOL_CALL",
            })
            self.assertEqual(r3.returncode, 0, r3.stderr)
            self.assertEqual(r3.stdout.strip(), '{"decision":"stop"}')

            lines = [json.loads(x) for x in (pathlib.Path(td) / "events.ndjson").read_text(encoding="utf-8").splitlines() if x.strip()]
            self.assertEqual([e["kind"] for e in lines], ["tool", "stop"])
            self.assertEqual(lines[0]["tool"], "edit_file")

    def test_cross_platform_installer(self):
        with tempfile.TemporaryDirectory(prefix="vibe_inst_test_") as td:
            target = pathlib.Path(td) / "vibe-idle"
            res = subprocess.run(
                [sys.executable, str(REPO_ROOT / "scripts" / "install.py"), "--target", str(target)],
                capture_output=True,
                text=True,
                encoding="utf-8",
                timeout=30,
            )
            self.assertEqual(res.returncode, 0, f"{res.stdout}\n{res.stderr}")
            self.assertIn("17 tools total", res.stdout)
            self.assertIn("['open_vibe_idle']", res.stdout)
            self.assertEqual(len(list((target / "assets" / "artifacts").glob("*.webp"))), 16)
            mc = json.loads((target / "mcp_config.json").read_text(encoding="utf-8"))
            self.assertEqual(mc["mcpServers"]["vibe-idle"]["command"], os.path.abspath(sys.executable))


if __name__ == "__main__":
    unittest.main()
