# 📚 刷题宝（纯静态版）

零后端、零依赖的刷题应用。纯 HTML/CSS/JavaScript，部署到任意静态托管平台即可使用。

## ✨ 特点

- 🚀 **纯静态** — 无需服务器，部署到 Vercel / GitHub Pages / 任意 CDN 即可
- 👥 **多人同时使用** — CDN 分发静态文件，无数并发限制
- 📱 **全平台** — 手机、平板、电脑，浏览器打开即用
- 📝 **分类练习** — 按题型分类，顺序/随机练习，即时显示对错和解析
- 🏁 **模拟考试** — 随机抽题、自动计时、交卷评分、答题详情回顾
- 📂 **题库独立** — 每个题库一个 JSON 文件，更新只需替换文件
- 🔒 **隐私安全** — 所有逻辑在前端运行，数据不离开用户设备
- 📲 **可装到桌面** — 支持 PWA，添加到手机桌面像 App 一样使用

## 📂 目录结构

```
quiz-static/
├── index.html           # 入口页面
├── manifest.json        # PWA 配置
├── css/
│   └── style.css        # 全部样式
├── js/
│   ├── quiz.js          # 核心引擎（题库加载、判分）
│   └── app.js           # 页面路由与交互
├── banks/               # 题库目录
│   ├── index.json       # 题库索引（必须）
│   ├── computer_basics.json
│   ├── python_basics.json
│   └── safety_production.json
├── sample/              # 示例文件
│   └── 题库模板.csv
├── convert_quiz.py      # Excel/CSV → JSON 转换工具
└── README.md
```

## 🚀 部署方式

### 方式一：Vercel（推荐，免费）

1. 注册 [vercel.com](https://vercel.com)（可用 GitHub 账号登录）
2. 把 quiz-static 文件夹上传到 GitHub 仓库
3. 在 Vercel 中导入该仓库，直接部署
4. 获得网址如 `https://quiz-static.vercel.app`，分享给任何人

### 方式二：GitHub Pages

1. 在 GitHub 创建仓库，把 quiz-static 内容上传
2. 仓库 Settings → Pages → Source 选 main 分支
3. 访问 `https://用户名.github.io/仓库名/`

### 方式三：本地测试

直接用 Python 起一个静态服务器：
```bash
cd quiz-static
python3 -m http.server 8080
# 浏览器访问 http://localhost:8080
```

## 📖 添加/更新题库

### 1. 准备 Excel 或 CSV 文件

| 题型 | 题目 | 选项A | 选项B | 选项C | 选项D | 答案 | 解析 | 分类 |
|------|------|-------|-------|-------|-------|------|------|------|
| 单选 | 题干 | A内容 | B内容 | C内容 | D内容 | A | 解析 | 分类 |
| 多选 | 题干 | A内容 | B内容 | C内容 | D内容 | ABD | 解析 | 分类 |
| 判断 | 题干 | 正确 | 错误 | | | T | 解析 | 分类 |

### 2. 转换为 JSON

```bash
python3 convert_quiz.py 你的题库.xlsx banks/我的题库.json --name "我的题库"
```

### 3. 注册到索引

编辑 `banks/index.json`，添加一行：
```json
{
  "id": "我的题库",
  "file": "我的题库.json",
  "name": "我的题库"
}
```

### 4. 重新部署

把更新后的文件推送到 GitHub / Vercel 即可，所有用户立刻看到最新版。

## 📲 添加到手机桌面

- **iOS Safari**：打开网址 → 分享按钮 → 添加到主屏幕
- **Android Chrome**：打开网址 → 菜单 → 添加到主屏幕

添加后图标出现在桌面上，点击直接全屏打开，体验接近原生 App。
