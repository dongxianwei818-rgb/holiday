#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if command -v python3 >/dev/null 2>&1; then
  PY=python3
elif command -v python >/dev/null 2>&1; then
  PY=python
else
  echo "[错误] 未找到 Python，请先安装 Python 3。"
  exit 1
fi

echo "正在检查 Flask >=3.0.0..."
if ! "$PY" -c "import flask,sys; sys.exit(0 if int(flask.__version__.split('.')[0]) >= 3 else 1)" 2>/dev/null; then
  echo "未检测到 Flask >=3.0.0，正在自动安装..."
  "$PY" -m pip install "flask>=3.0.0"
  echo "Flask >=3.0.0 安装完成。"
else
  echo "Flask >=3.0.0 已安装。"
fi

echo
echo "========================================"
echo "  AI未来科技规划师 Web版"
echo "  浏览器打开: http://127.0.0.1:5000"
echo "  可选: export OPENAI_API_KEY=密钥 启用大模型分析"
echo "========================================"
echo

URL="http://127.0.0.1:5000"
if [[ "$(uname -s)" == "Darwin" ]]; then
  open "$URL" >/dev/null 2>&1 || true
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL" >/dev/null 2>&1 || true
fi

exec "$PY" main.py
