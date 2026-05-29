# doc-link-by-path - 文档链接助手

**中文名：** 文档链接助手  
**版本：** v1.0  
**创建时间：** 2026-04-01  
**作者：** 开发小王

---

## 📋 功能描述

通过文件物理路径直接获取文档访问链接，无需手动查找文档 ID。

**工作流程：**
1. 接收文件路径
2. 查询数据库是否有该文件
3. 如果不存在，自动刷新文件夹
4. 返回文档直接访问链接（手机可打开）

---

## 🎯 触发条件

当用户提到以下关键词时触发：
- "发我 XXX 的链接"
- "XXX 文档链接"
- "手机看 XXX 文档"
- "XXX 文件访问地址"
- "把 XXX 链接发我"

**前提条件：**
- 用户已经知道文件路径（或 AI 知道刚创建的文件路径）
- 文件位于 `/root/workspace-openclaw/` 目录下

---

## 💬 使用示例

### 示例 1：直接要链接

**用户：** 把 CDP API 使用指南的链接发我

**AI：** 
```
📄 CDP API 使用指南.md
📍 路径：/root/workspace-openclaw/项目管理/skill 开发与管理/浏览器使用说明/CDP API 使用指南.md

🔗 访问链接：http://120.26.127.160/api/documents/doc/doc-xxxxx

📱 手机可直接打开访问 👆
```

---

### 示例 2：刚创建的文档

**用户：** 刚刚写的浏览器使用说明文档链接给我

**AI：**
```
📄 浏览器使用说明 README.md
📍 路径：/root/workspace-openclaw/项目管理/skill 开发与管理/浏览器使用说明/README.md

✅ 已刷新文件夹并注册到数据库

🔗 访问链接：http://120.26.127.160/api/documents/doc/doc-xxxxx

📱 手机可直接打开访问 👆
```

---

### 示例 3：文件不存在

**用户：** 发我不存在的文档链接

**AI：**
```
❌ 文件不存在

📍 路径：/root/workspace-openclaw/不存在的文件.md

请确认文件路径是否正确，或文件是否已保存
```

---

## 🔧 技术实现

### 核心函数

```javascript
// 主函数
async function getDocLinkByPath(filePath)

// 查询文件 ID
async function queryFileByPath(filePath)

// 刷新文件夹
async function refreshFolder(folderPath)
```

### API 调用

1. **查询文件：** `GET /api/documents/documents?path={文件路径}`
2. **刷新文件夹：** `POST /api/documents/scan-folder`
3. **访问链接：** `http://120.26.127.160/api/documents/doc/{文档 ID}`

---

## 📁 文件结构

```
doc-link-by-path/
├── index.js          # 主程序
├── SKILL.md          # Skill 说明
├── README.md         # 使用文档
└── package.sh        # 打包脚本
```

---

## ⚙️ 配置说明

### 配置文件路径

在 Skill 中硬编码（可根据需要改为配置文件）：

```javascript
const CONFIG = {
  baseUrl: 'http://120.26.127.160',
  workspaceBase: '/root/workspace-openclaw',
  docApiBase: 'http://127.0.0.1:3000/api/documents'
};
```

---

## 🧪 测试方法

### 命令行测试

```bash
cd /root/workspace-openclaw/项目管理/skill 开发与管理/doc-link-by-path

# 测试已有文件
node index.js "/root/workspace-openclaw/HEARTBEAT.md"

# 测试需要刷新的文件
node index.js "/root/workspace-openclaw/项目管理/skill 开发与管理/doc-link-by-path/index.js"
```

### 预期输出

```json
{
  "success": true,
  "link": "http://120.26.127.160/api/documents/doc/doc-xxxxx",
  "fileName": "HEARTBEAT.md",
  "filePath": "/root/workspace-openclaw/HEARTBEAT.md",
  "fileId": "doc-xxxxx",
  "refreshed": false,
  "message": "📄 **HEARTBEAT.md**\n\n📍 路径：...\n\n🔗 **访问链接：** ...\n\n📱 手机可直接打开访问 👆"
}
```

---

## 🚨 错误处理

### 错误 1：文件不存在

```json
{
  "success": false,
  "error": "文件不存在",
  "filePath": "/xxx/xxx",
  "suggestion": "请确认文件路径是否正确，或文件是否已保存"
}
```

### 错误 2：刷新失败

```json
{
  "success": false,
  "error": "刷新文件夹失败",
  "folderPath": "/xxx/xxx",
  "detail": "后端服务不可用",
  "suggestion": "请稍后重试，或检查文档系统后端服务是否正常"
}
```

### 错误 3：文件未注册

```json
{
  "success": false,
  "error": "文件未在数据库中注册",
  "filePath": "/xxx/xxx",
  "refreshed": true,
  "suggestion": "刷新后仍未找到文件，请确认文件是否在正确的工作区目录内"
}
```

---

## 📝 更新日志

| 版本 | 日期 | 更新内容 |
|------|------|---------|
| v1.0 | 2026-04-01 | 初始版本，支持文件路径直接获取链接 |

---

## 🔗 相关文档

- [project-doc-link](../project-doc-link/SKILL.md) - 项目文档链接助手（前一版本）
- [文档管理系统 API](../../项目管理系统/产品设计文档_v1.1.md) - 后端 API 说明

---

**最后更新：** 2026-04-01  
**维护者：** 开发小王 👨‍💻
