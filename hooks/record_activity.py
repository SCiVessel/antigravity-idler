import json
import os
import sys
import time


def resolve_data_dir():
    d = os.environ.get("PLUGIN_DATA")
    if d and d.strip():
        return d.strip()
    return os.path.join(os.path.expanduser("~"), ".gemini", "config", "plugin-data", "vibe-idle")


def classify_effort(model_name):
    raw = str(model_name or "auto").strip()
    low = raw.lower()
    if any(k in low for k in ("xhigh", "extra high", "extra_high", "extra-high", "ultra", "max")):
        return "Extra High", 3.2
    if any(k in low for k in ("high", "orchestrator", "pro")):
        return "High", 2.3
    if any(k in low for k in ("medium", "med", "neon", "carbon")):
        return "Medium", 1.7
    if any(k in low for k in ("low", "flash", "lite", "mini")):
        return "Low", 1.2
    return "Auto", 1.6


def safe_load_json(path):
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def safe_write_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = f"{path}.{os.getpid()}.{int(time.time() * 1000000)}.tmp"
    try:
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False)
        for attempt in range(4):
            try:
                os.replace(tmp, path)
                return
            except OSError:
                if attempt < 3:
                    time.sleep(0.02 * (attempt + 1))
    except Exception:
        pass
    finally:
        if os.path.exists(tmp):
            try:
                os.remove(tmp)
            except Exception:
                pass


def append_event_ndjson(path, ev_obj):
    """Append a single compact JSON line atomically so parallel hooks never overwrite each other."""
    try:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        line = json.dumps(ev_obj, ensure_ascii=False, separators=(",", ":")) + "\n"
        with open(path, "a", encoding="utf-8") as f:
            f.write(line)
            f.flush()
    except Exception:
        pass


def main():
    event_name = ""
    try:
        raw_in = sys.stdin.read()
        payload = json.loads(raw_in) if raw_in and raw_in.strip() else {}
    except Exception:
        payload = {}

    try:
        event_name = str(payload.get("hookEventName") or "")
        tool_call = payload.get("toolCall") or {}
        tool_name = str(tool_call.get("name") or "")

        # Never self-trigger on our own companion app-only polling/game tools
        if tool_name.startswith("vibe_") or "_vibe_" in tool_name or ":vibe_" in tool_name:
            sys.stdout.write("{}\n")
            return

        data_dir = resolve_data_dir()
        status_path = os.path.join(data_dir, "live_status.json")
        events_path = os.path.join(data_dir, "events.ndjson")
        now = time.time()
        st = safe_load_json(status_path)

        model_name = payload.get("modelName") or st.get("modelName") or "auto"
        effort_label, effort_mult = classify_effort(model_name)

        t_path = payload.get("transcriptPath") or ""
        t_size = 0
        if t_path and os.path.exists(t_path):
            try:
                t_size = os.path.getsize(t_path)
            except Exception:
                t_size = 0
        prev_t_size = int(st.get("lastTranscriptBytes") or 0)
        delta_bytes = max(0, t_size - prev_t_size) if prev_t_size > 0 else 0

        pulse_seq = int(st.get("pulseSeq") or 0) + 1
        ev_record = None

        st["modelName"] = str(model_name)
        st["effortLabel"] = effort_label
        st["effortMult"] = effort_mult
        st["lastEvent"] = event_name
        st["lastActivityAt"] = now
        st["pulseSeq"] = pulse_seq
        if t_size > 0:
            st["lastTranscriptBytes"] = t_size

        if event_name == "SessionStart":
            st["phase"] = "idle"
            st["invocationNum"] = 0
            st["toolCountThisTurn"] = 0
        elif event_name == "PreInvocation":
            inv = int(payload.get("invocationNum") or 0)
            st["phase"] = "thinking"
            st["invocationNum"] = inv
            if inv == 0 or not st.get("turnStartedAt"):
                st["turnStartedAt"] = now
                st["toolCountThisTurn"] = 0
            ev_record = {
                "seq": pulse_seq,
                "kind": "think",
                "inv": inv,
                "effort": effort_label,
                "modelName": str(model_name),
                "deltaBytes": delta_bytes,
                "ts": now,
            }
        elif event_name == "PostToolUse":
            is_err = bool(payload.get("error"))
            st["phase"] = "thinking"
            st["lastTool"] = tool_name
            st["lastToolError"] = is_err
            st["toolCountThisTurn"] = int(st.get("toolCountThisTurn") or 0) + 1
            if not st.get("turnStartedAt"):
                st["turnStartedAt"] = now
            ev_record = {
                "seq": pulse_seq,
                "kind": "tool",
                "tool": tool_name,
                "error": is_err,
                "modelName": str(model_name),
                "deltaBytes": delta_bytes,
                "ts": now,
            }
        elif event_name == "PostInvocation":
            inv = int(payload.get("invocationNum") or st.get("invocationNum") or 0)
            st["phase"] = "thinking"
            st["invocationNum"] = inv
            ev_record = {
                "seq": pulse_seq,
                "kind": "post_think",
                "inv": inv,
                "modelName": str(model_name),
                "deltaBytes": delta_bytes,
                "ts": now,
            }
        elif event_name == "Stop":
            st["phase"] = "cooldown"
            st["stoppedAt"] = now
            ev_record = {
                "seq": pulse_seq,
                "kind": "stop",
                "reason": str(payload.get("terminationReason") or "NO_TOOL_CALL"),
                "modelName": str(model_name),
                "deltaBytes": delta_bytes,
                "ts": now,
            }

        if ev_record is not None:
            append_event_ndjson(events_path, ev_record)
            events = list(st.get("recentEvents") or [])
            events.append(ev_record)
            st["recentEvents"] = events[-24:]

        safe_write_json(status_path, st)
    except Exception:
        pass

    # Strictly return valid protojson so we NEVER block or fail real agent turns
    if event_name == "Stop":
        sys.stdout.write('{"decision":"stop"}\n')
    else:
        sys.stdout.write("{}\n")
    sys.stdout.flush()


if __name__ == "__main__":
    main()
