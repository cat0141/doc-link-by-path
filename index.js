#!/usr/bin/env node

/**
 * doc-link-by-path - 文件路径直接获取文档链接
 * 
 * 功能：
 * 1. 通过文件物理路径查询数据库
 * 2. 如果数据库不存在，自动刷新文件夹
 * 3. 返回文档直接访问链接（手机可打开）
 */

const { exec } = require('child_process');
const { promisify } = require('util');
const http = require('http');
const fs = require('fs');
const path = require('path');

const execAsync = promisify(exec);

// 配置
const CONFIG = {
  baseUrl: 'http://120.26.127.160',
  workspaceBase: '/root/workspace-openclaw',
  docApiBase: 'http://127.0.0.1:3000/api/documents'
};

/**
 * 主函数：通过文件路径获取文档链接
 * @param {string} filePath - 文件物理路径
 * @returns {Promise<Object>}
 */
async function getDocLinkByPath(filePath) {
  try {
    // 1. 验证文件路径格式
    if (!filePath || !filePath.startsWith(CONFIG.workspaceBase)) {
      return {
        success: false,
        error: '无效的文件路径',
        suggestion: `文件路径应该是 ${CONFIG.workspaceBase} 开头的完整路径`,
        examples: [
          `${CONFIG.workspaceBase}/项目管理/skill 开发与管理/doc-link-by-path/index.js`,
          `${CONFIG.workspaceBase}/HEARTBEAT.md`,
          `${CONFIG.workspaceBase}/memory/2026-04-01.md`
        ]
      };
    }

    // 2. 验证文件是否存在
    if (!fs.existsSync(filePath)) {
      return {
        success: false,
        error: '文件不存在',
        filePath: filePath,
        suggestion: '请确认文件路径是否正确，或文件是否已保存'
      };
    }

    // 3. 获取文件信息
    const fileInfo = path.parse(filePath);
    const fileName = fileInfo.base;
    const fileDir = fileInfo.dir;

    // 4. 查询数据库是否有该文件
    let fileId = await queryFileByPath(filePath);
    let needRefresh = false;

    if (!fileId) {
      // 5. 数据库没有，需要刷新文件夹
      console.log(`📡 数据库中未找到文件，开始刷新文件夹...`);
      needRefresh = true;
      
      const refreshResult = await refreshFolder(fileDir);
      if (!refreshResult.success) {
        return {
          success: false,
          error: '刷新文件夹失败',
          filePath: filePath,
          folderPath: fileDir,
          detail: refreshResult.error,
          suggestion: '请稍后重试，或检查文档系统后端服务是否正常'
        };
      }
      
      // 6. 刷新后再次查询
      await sleep(1000); // 等待 1 秒让数据库更新
      fileId = await queryFileByPath(filePath);
    }

    if (!fileId) {
      return {
        success: false,
        error: '文件未在数据库中注册',
        filePath: filePath,
        folderPath: fileDir,
        refreshed: needRefresh,
        suggestion: '刷新后仍未找到文件，请确认文件是否在正确的工作区目录内'
      };
    }

    // 7. 生成直接访问链接
    const directLink = `${CONFIG.baseUrl}/api/documents/doc/${fileId}`;

    // 8. 返回结果
    return {
      success: true,
      link: directLink,
      fileName: fileName,
      filePath: filePath,
      fileId: fileId,
      refreshed: needRefresh,
      message: generateMessage(fileName, filePath, directLink, needRefresh)
    };
  } catch (error) {
    return {
      success: false,
      error: `获取文档链接失败：${error.message}`,
      stack: error.stack
    };
  }
}

/**
 * 查询文件 ID
 * @param {string} filePath - 文件路径
 * @returns {Promise<string|null>}
 */
async function queryFileByPath(filePath) {
  try {
    const fileInfo = path.parse(filePath);
    const folderPath = fileInfo.dir;
    const fileName = fileInfo.base;
    
    // 查询文件夹内容
    const url = `${CONFIG.docApiBase}/documents?path=${encodeURIComponent(folderPath)}`;
    const response = await httpGet(url);
    const result = JSON.parse(response);
    
    if (result.success && Array.isArray(result.data)) {
      // 匹配文件名
      const file = result.data.find(f => f.name === fileName);
      return file ? file.id : null;
    }
    
    return null;
  } catch (error) {
    console.error('查询文件失败:', error.message);
    return null;
  }
}

/**
 * 刷新文件夹
 * @param {string} folderPath - 文件夹路径
 * @returns {Promise<Object>}
 */
async function refreshFolder(folderPath) {
  try {
    // 提取文件夹名称和项目名称
    const folderName = path.basename(folderPath);
    const projectName = extractProjectFromPath(folderPath) || 'workspace';
    
    // 获取项目 ID（如果是 workspace 目录，用默认项目 ID）
    let projectId = '055a49b9-250f-4e25-8529-48d97af3f818'; // 默认项目 ID
    if (projectName !== 'workspace') {
      projectId = await getProjectIdByName(projectName) || projectId;
    }
    
    const body = JSON.stringify({
      folderPath: folderPath,
      folderName: folderName,
      projectId: projectId
    });
    
    const url = `${CONFIG.docApiBase}/scan-folder`;
    const response = await httpPost(url, body);
    const result = JSON.parse(response);
    
    return result;
  } catch (error) {
    console.error('刷新文件夹失败:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * 从路径提取项目名
 * @param {string} filePath - 文件路径
 * @returns {string|null}
 */
function extractProjectFromPath(filePath) {
  // /root/workspace-openclaw/项目管理/龙虾分享/01_Docs/xxx.md → 龙虾分享
  // /root/workspace-openclaw/HEARTBEAT.md → workspace
  const match = filePath.match(/\/项目管理\/([^\/]+)\//);
  if (match) {
    return match[1];
  }
  
  // 如果在 workspace 根目录
  if (filePath.startsWith(CONFIG.workspaceBase + '/')) {
    const relative = filePath.substring(CONFIG.workspaceBase.length + 1);
    if (!relative.includes('/')) {
      return 'workspace';
    }
  }
  
  return null;
}

/**
 * 获取项目 ID
 * @param {string} projectName - 项目名称
 * @returns {Promise<string|null>}
 */
async function getProjectIdByName(projectName) {
  try {
    const response = await httpGet(`${CONFIG.baseUrl}/api/projects?limit=100`);
    const result = JSON.parse(response);
    
    if (result.success && Array.isArray(result.data)) {
      const project = result.data.find(p => p.name === projectName);
      return project ? project.id : null;
    }
    
    return null;
  } catch (error) {
    console.error('获取项目 ID 失败:', error.message);
    return null;
  }
}

/**
 * 生成返回消息
 */
function generateMessage(fileName, filePath, link, refreshed) {
  let msg = `📄 **${fileName}**\n\n`;
  msg += `📍 路径：${filePath}\n\n`;
  
  if (refreshed) {
    msg += `✅ 已刷新文件夹并注册到数据库\n\n`;
  }
  
  msg += `🔗 **访问链接：** ${link}\n\n`;
  msg += `📱 手机可直接打开访问 👆`;
  
  return msg;
}

/**
 * HTTP GET 请求
 */
function httpGet(url) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || 80,
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    };

    // ⚠️ Bypass proxy for localhost/127.0.0.1 connections.
    // Without this, http_proxy env var routes localhost requests through
    // the proxy → 502 Bad Gateway or timeouts.
    if (parsedUrl.hostname === '127.0.0.1' || parsedUrl.hostname === 'localhost') {
      const origProxy = process.env.http_proxy;
      delete process.env.http_proxy;
      delete process.env.HTTP_PROXY;
      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => {
          if (origProxy) process.env.http_proxy = origProxy;
          resolve(data);
        });
      });
      req.on('error', (err) => {
        if (origProxy) process.env.http_proxy = origProxy;
        reject(err);
      });
      req.setTimeout(10000, () => {
        if (origProxy) process.env.http_proxy = origProxy;
        req.destroy();
        reject(new Error('请求超时'));
      });
      req.end();
      return;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve(data));
    });

    req.on('error', reject);
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('请求超时'));
    });
    req.end();
  });
}

/**
 * HTTP POST 请求
 */
function httpPost(url, body) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || 80,
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
        'Accept': 'application/json'
      }
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve(data));
    });
    
    req.on('error', reject);
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('请求超时'));
    });
    req.write(body);
    req.end();
  });
}

/**
 * 延时函数
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// 导出模块
module.exports = {
  getDocLinkByPath,
  queryFileByPath,
  refreshFolder
};

// 命令行测试
if (require.main === module) {
  const filePath = process.argv[2];
  
  if (!filePath) {
    console.log('用法：node index.js <文件路径>');
    console.log('');
    console.log('示例：');
    console.log(`  node index.js "${CONFIG.workspaceBase}/HEARTBEAT.md"`);
    console.log(`  node index.js "${CONFIG.workspaceBase}/项目管理/skill 开发与管理/doc-link-by-path/index.js"`);
    process.exit(1);
  }
  
  getDocLinkByPath(filePath).then(result => {
    console.log(JSON.stringify(result, null, 2));
  });
}
