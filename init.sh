#!/bin/bash
# RunJobs App Container Init Script — LLM Wiki 知识库
# 此脚本在 RunJobs App Container 启动时自动执行

set -e

echo "========================================="
echo "  LLM Wiki — AI 知识库"
echo "  基于 Karpathy LLM Wiki 设计思想"
echo "========================================="

REPO_DIR="/app/llm-wiki"
WIKI_DIR="${WIKI_DATA_DIR:-/data/wiki-store}"

# 1. 拉取/更新项目代码
echo "[1/6] 拉取项目代码..."
if [ -d "$REPO_DIR" ]; then
    cd "$REPO_DIR" && git pull --ff-only 2>/dev/null || true
else
    git clone https://github.com/AlexBuildsAlone/runJobs_LLM_WiKi.git "$REPO_DIR"
fi

# 2. 安装后端依赖
echo "[2/6] 安装后端依赖..."
cd "$REPO_DIR/backend"
pip install -q -r requirements.txt

# 3. 构建前端（如果 dist/ 不存在）
echo "[3/6] 构建前端..."
if [ ! -d "$REPO_DIR/frontend/dist" ]; then
    cd "$REPO_DIR/frontend"
    npm install --silent
    npm run build
fi

# 4. 初始化知识库数据目录
echo "[4/6] 初始化数据目录..."
cd "$REPO_DIR/backend"
python init_defaults.py

# 5. 启动 Web 服务
echo "[5/6] 启动服务..."
cd "$REPO_DIR/backend"
uvicorn main:app --host 0.0.0.0 --port 8080 &
SERVER_PID=$!

# 6. 等待服务就绪
echo "[6/6] 等待服务就绪..."
for i in $(seq 1 30); do
    if curl -s http://localhost:8080/api/health > /dev/null 2>&1; then
        echo ""
        echo "✅ LLM Wiki 服务已启动"
        echo "   端口: 8080"
        echo "   数据目录: $WIKI_DIR"
        echo "========================================="
        break
    fi
    sleep 1
done

# 保持前台运行
wait $SERVER_PID
