# 🐷 小猪记账本（PWA）

一个轻量的手机记账应用：记收入/支出、按月统计、分类占比、数据本地保存、支持导出/导入备份。

## 功能

- ➕ 记一笔：支出 / 收入、9+5 个分类、日期、备注
- 📅 按月查看：上月/下月切换，月支出、月收入、结余汇总
- 📊 本月支出分类占比条形图
- 🗑️ 点击某条记录即可删除
- 📤📤 数据导出 / 导入（JSON 备份）
- 📱 PWA：手机浏览器「添加到主屏幕」后像原生 App 一样全屏使用
- 🔒 数据只存在设备本地（localStorage），不上传服务器

## 本地运行

```bash
python -m http.server 8899 --bind 0.0.0.0
```

然后：

- 电脑访问 <http://localhost:8899>
- 手机（同一 Wi-Fi）访问 `http://<电脑局域网IP>:8899`

## 目录结构

```
jizhang-pwa/
├── index.html      页面结构
├── style.css       样式（移动端优先）
├── app.js          逻辑（记账/统计/备份/PWA 注册）
├── manifest.json   PWA 清单
├── sw.js           Service Worker 离线缓存
├── icons/          应用图标（脚本生成）
└── tools/gen_icons.py  图标生成脚本
```

## 备注

- 局域网 `http://IP` 属于非安全上下文，Service Worker 不会注册，但功能全部可用；
  想要完整离线体验，可部署到任意 HTTPS 静态托管（GitHub Pages 等）。
