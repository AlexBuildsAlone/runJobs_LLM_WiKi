# LLM Wiki — AI 知识库

基于 [Karpathy LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) 设计思想的 AI 知识库 Web 应用。部署在 [RunJobs](https://www.runjobs.ai) App Container 上，订阅即用。

## 核心理念

**编译 vs 检索** — 不同于 RAG（每次查询临时检索），LLM Wiki 在文档写入时就让 AI "编译"成结构化的 wiki 页面，查询时直接读取已编译的知识。

> "the wiki is a persistent, compounding artifact" — Andrej Karpathy

## 功能

- **文档编译** — 上传 PDF/MD/TXT 或输入 URL，AI 自动提取信息并编译成 wiki 页面
- **知识查询** — 基于 wiki 内容的对话式问答，回答带 [[wikilink]] 引用链接
- **知识图谱** — sigma.js 力导向图 + Louvain 社区检测，可视化知识关联
- **质量检查** — 自动检测断链、孤立页面、信息矛盾
- **备份恢复** — 一键导出完整快照，随时恢复；支持导出为 Obsidian Vault
- **暗色主题** — 亮色/暗色/跟随系统

## 技术栈

| 层 | 技术 |
|----|------|
| 前端 | React 19 + TypeScript + Vite + Tailwind v4 + shadcn/ui |
| 知识图谱 | sigma.js + graphology + ForceAtlas2 + Louvain |
| 后端 | FastAPI + Python 3.11 |
| LLM | RunJobs LLM Gateway (OpenAI 兼容 API) |
| 存储 | 本地文件系统 (Markdown + YAML frontmatter) |
| 部署 | RunJobs App Container |

## 本地开发

### 后端

```bash
cd backend
pip install -r requirements.txt
WIKI_DEV_MODE=1 OPENAI_API_KEY=your-key OPENAI_BASE_URL=https://api.openai.com/v1 uvicorn main:app --reload --port 8080
```

### 前端

```bash
cd frontend
npm install
npm run dev
```

前端开发服务器会自动将 `/api` 请求代理到 `http://localhost:8080`。

## RunJobs 部署

1. 创建 App Container 项目
2. 将 `init.sh` 内容粘贴为 Init Script
3. 配置端口 8080
4. 设置环境变量：
   - `WIKI_TOPIC` — 知识库主题（如 "AI Agent 生态"）
   - `WIKI_LANGUAGE` — 输出语言（中文 / English）
   - `AUTH_PASSWORD` — 访问密码（可选，建议设置）

## 环境变量

| 变量 | 必填 | 说明 |
|------|------|------|
| `OPENAI_API_KEY` | 是 | RunJobs 自动注入 |
| `OPENAI_BASE_URL` | 是 | RunJobs 自动注入 |
| `WIKI_TOPIC` | 否 | 知识库主题，默认 "通用知识库" |
| `WIKI_LANGUAGE` | 否 | 输出语言，默认 "中文" |
| `AUTH_PASSWORD` | 否 | 访问密码，不设置则无认证 |
| `WIKI_DEV_MODE` | 否 | 设为 1 使用 ./dev-data 而非 /data/ |
| `LLM_MODEL_HEAVY` | 否 | 编译/Lint 用的模型 |
| `LLM_MODEL_LIGHT` | 否 | 提取/查询用的模型 |

## 项目结构

```
├── init.sh              # RunJobs Init Script
├── backend/
│   ├── main.py          # FastAPI 入口
│   ├── config.py        # 配置管理
│   ├── llm.py           # LLM API 封装
│   ├── models.py        # Pydantic 模型
│   ├── prompts/         # LLM System Prompts
│   ├── routers/         # API 路由
│   └── services/        # 业务逻辑
└── frontend/
    ├── src/
    │   ├── components/  # React 组件
    │   ├── stores/      # Zustand 状态管理
    │   ├── lib/         # API 客户端 + 工具函数
    │   └── types/       # TypeScript 类型
    └── package.json
```

## 致谢

- [Andrej Karpathy](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) — LLM Wiki 设计思想
- [nashsu/llm_wiki](https://github.com/nashsu/llm_wiki) — UI 设计参考
- [RunJobs.ai](https://www.runjobs.ai) — 部署平台

## License

MIT
