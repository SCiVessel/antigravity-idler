#!/usr/bin/env sh
set -eu

# Dual-mode installer for VIBE // IDLE (macOS & Linux):
#   1) Local repo mode:   ./install.sh [--target DIR]
#   2) Remote one-liner:  curl -fsSL https://raw.githubusercontent.com/SCiVessel/antigravity-idler/main/install.sh | sh

REPO="${VIBE_IDLE_REPO:-SCiVessel/antigravity-idler}"
BRANCH="${VIBE_IDLE_BRANCH:-main}"
ARCHIVE_URL="${VIBE_IDLE_ARCHIVE_URL:-}"

PY=""
for cand in python3 python /opt/homebrew/bin/python3 /usr/local/bin/python3; do
  if command -v "$cand" >/dev/null 2>&1; then
    if "$cand" -c "import sys; raise SystemExit(0 if sys.version_info >= (3, 9) else 1)" >/dev/null 2>&1; then
      PY="$(command -v "$cand")"
      break
    fi
  fi
done

if [ -z "$PY" ]; then
  echo "[ERROR] Python 3.9+ is required. Install Python 3 and retry." >&2
  exit 1
fi

LOCAL_DIR=""
if [ -z "$ARCHIVE_URL" ] && [ -f "$0" ]; then
  CAND_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
  if [ -f "$CAND_DIR/scripts/install.py" ] && [ -f "$CAND_DIR/plugin.json" ]; then
    LOCAL_DIR="$CAND_DIR"
  fi
fi

if [ -n "$LOCAL_DIR" ]; then
  exec "$PY" "$LOCAL_DIR/scripts/install.py" "$@"
fi

URL="${ARCHIVE_URL:-https://github.com/$REPO/archive/refs/heads/$BRANCH.tar.gz}"
TMP_DIR="$(mktemp -d 2>/dev/null || mktemp -d -t vibe-idle-install)"
trap 'rm -rf "$TMP_DIR"' EXIT INT TERM

echo "[VIBE // IDLE] Downloading bundle from $URL ..."
ARCHIVE_FILE="$TMP_DIR/bundle.tar.gz"
case "$URL" in
  http://*|https://*)
    if command -v curl >/dev/null 2>&1; then
      curl -fsSL "$URL" -o "$ARCHIVE_FILE"
    elif command -v wget >/dev/null 2>&1; then
      wget -qO "$ARCHIVE_FILE" "$URL"
    else
      echo "[ERROR] curl or wget is required for remote installation." >&2
      exit 1
    fi
    ;;
  *)
    cp "$URL" "$ARCHIVE_FILE"
    ;;
esac

mkdir -p "$TMP_DIR/src"
tar -xzf "$ARCHIVE_FILE" -C "$TMP_DIR/src"

SRC_DIR=""
if [ -f "$TMP_DIR/src/scripts/install.py" ]; then
  SRC_DIR="$TMP_DIR/src"
else
  for d in "$TMP_DIR/src"/*; do
    if [ -f "$d/scripts/install.py" ]; then
      SRC_DIR="$d"
      break
    fi
  done
fi

if [ -z "$SRC_DIR" ]; then
  echo "[ERROR] Downloaded archive does not contain scripts/install.py" >&2
  exit 1
fi

"$PY" "$SRC_DIR/scripts/install.py" "$@"
