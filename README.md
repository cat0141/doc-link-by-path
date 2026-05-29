# doc-link-by-path

通过文件物理路径直接获取钉钉文档访问链接，无需手动查找文档 ID。

## 功能

1. 接收文件物理路径
2. 查询数据库是否有该文件
3. 如果不存在，自动刷新文件夹
4. 返回文档直接访问链接（手机可打开）

## 使用方法

```bash
node index.js "/path/to/your/file.md"
```

## 配置文件

在 `SKILL.md` 中硬编码了配置：
- `baseUrl`: `http://120.26.127.160`
- `workspaceBase`: `/root/workspace-openclaw`
- `docApiBase`: `http://127.0.0.1:3000/api/documents`
