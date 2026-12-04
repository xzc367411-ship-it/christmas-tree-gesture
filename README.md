# 星愿圣诞树 · 3D 手势交互体验

基于 **Three.js** 与 **MediaPipe HandLandmarker** 构建的纯前端 3D 粒子圣诞树 Web 应用，支持摄像头实时手势识别、星云变形、多主题切换、照片卡片悬浮聚焦与 Web Audio 圣诞八音盒。

## 手势控制

- ✊ **握拳**：聚拢成圣诞树
- 🖐️ **张开手掌**：散开成 3D 星云，移动手掌控制旋转视角
- 🤏 **双指捏合**：聚焦放大心愿卡片 / 上传的照片
- ✌️ **比耶手势**：切换灯光主题（经典金绿 / 冰雪奇缘 / 玫瑰红金 / 极光幻彩）
- ☝️ **食指上指**：释放星光烟花特效

## Cloudflare Pages 部署说明

本项目为纯静态前端项目（无构建步骤），可直接连接 GitHub 仓库部署到 **Cloudflare Pages**：

- **Framework preset**: `None`
- **Build command**: *(留空)*
- **Build output directory**: `/`
