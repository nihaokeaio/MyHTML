# 星辰之树 · 完整体验 V1.0

已将 iframe 替换为本地源码，完成约 13.2 秒的连续开场：流星雨 → 镜头推进 → 虚拟水面撞击 → 彩色气泡升起 → 旋转聚合 → 星顶点亮 → 互动圣诞树。用户在 V0.2 后要求一次完成后续体验，并增强粒子层次；本轮按该新要求执行。原作和授权记录见 [UPSTREAM.md](UPSTREAM.md)。

右上角可跳过；进入圣诞树后，回转箭头可重播；Escape 也可跳过。配色、聚散、拖动旋转、演示、飘雪与主动开启的手势功能保留。系统设置减少动态效果时直接进入树形并隐藏重播；后台标签页暂停时间轴。没有音频、视频、外部运行资源或新增依赖。

## 目录与构建

- `src/`：HTML 模板、样式、渲染器、场景、手势、交互与本站分享配置。
- `tests/`：上游离线手势与移动场景测试。
- `build.cjs`：无依赖单文件构建器。
- `index.html`：提交到 Pages 的产物，修改 src 后必须重新生成。
- `CHRISTMAS_HANDOFF.md`：本轮使用的原交接方案。

在独立工作区根目录执行（需要 Node.js，无需 npm install）：

```powershell
node christmas/build.cjs
node christmas/tests/hand.cjs
node christmas/tests/mobile.cjs
node christmas/tests/intro.cjs
node christmas/build.cjs --check
python -m http.server 8765 --bind 127.0.0.1
```

打开 http://127.0.0.1:8765/christmas/。也可以直接打开 christmas/index.html；摄像头需浏览器支持的安全上下文和用户主动点击授权。文件方式打开时分享链接使用 site.json 中的正式站点地址，HTTP 方式使用当前页面地址并移除查询参数和 hash。本地预览链接仅供本机使用。

GitHub Pages 沿用仓库 main 分支根目录的静态文件布局，无需改变主页入口或添加构建依赖；构建器不生成 /docs 目录。正式网址为 https://nihaokeaio.github.io/MyHTML/christmas/。

复现降级检查可运行 `node christmas/tests/preview.cjs`，打开 http://127.0.0.1:8766/MyHTML/christmas/?checks=1 。该独立测试服务模拟无 WebGL、减少动画和摄像头拒绝权限，不会申请真实摄像头。

## 渲染链与后续接入点

`sky.js` 提供数学工具和静态 Canvas 星空；`particles.js` 生成树形与散开目标，以每粒子 12 个 float 保存位置/大小、颜色/类型、轨道/种子，静态上传 WebGL buffer。vertex shader 用种子生成水面出生点与上升轨道，之后将同一粒子连续插值到树形目标；气泡尺寸、颜色与透明边缘同时变化。fragment shader 使用薄膜彩虹边缘、菲涅尔近似和高光呈现气泡；饰球保留少量珠光。无 WebGL 时降级为 Canvas 2D，使用相同时间轴与位置公式。

`scene.js` 生成程序化星顶、倒影和飘雪素材；`app.js` 的唯一 requestAnimationFrame 循环维护 delta time、旋转、聚散、镜头偏移和缩放，调用粒子与场景绘制。

`intro.js` 的 IntroTimeline 管理 MeteorShower（0–2.5s）、CameraApproach（2.5–4.8s）、WaterImpact（4.8–6.2s）、BubbleRise（6.2–8.2s）、TreeFormation（8.2–11.9s）、Starlight（11.9–13.2s）与 InteractiveTree。桌面 1500 个、竖屏 1050 个固定种子星点，48 条不同深度与尾迹的流星，经透视投影从左向右划过。星点与流星使用蓝、金、紫、绿、粉五套颜色。水面使用逐圈衰减的椭圆波纹、局部高光和弹道飞溅近似，无昂贵流体模拟。

主流星从左侧飞到最终树底。meteorDestination 将最终树底屏幕坐标逆投影到 z=12.1、镜头 z=8.4 的世界位置，确保撞击点准确。ceremonyLayout 全程保留最终构图，树形相机距离固定 3.85，水面与气泡发射区域不再平移。气泡抽样约 3.8% 的种子，初始点精灵尺寸参数为 6–19（之前为 16–51），使气泡更细密、大小接近树上饰球；其余细粒子随聚合进度出现。11.9s 后每个粒子回到原树形数据，位置、镜头和材质都不切换缓冲区。

最终树形增强树枝亮点、180 组珠光饰球和伴随光晕，降低金线相对亮度，增加柔和体积光与外围轨道光尘。DPR 仍限制到原有像素预算；流星阶段不绘制树形粒子。单一 requestAnimationFrame 驱动全部效果，不在每帧重建粒子 buffer。

桌面布局为左侧英文标题与祝福、中间圣诞树、右侧手势提示/按钮/配色。树中心从画布宽度 67.2% 移到 56%。窄屏使用标题、祝福、树、操作区的纵向排布，短屏隐藏祝福的收尾一句以保留树顶空间。当前临时祝福文案为：愿你心有星河，眼里有光。所念皆如愿，所行皆坦途。这个冬天，温暖与你同在。

## 验收与回滚

自动测试与浏览器实测记录见 VALIDATION.md。已检查桌面、390×844 和 320×568 尺寸、完整自然播放、跳过/重播、减少动画、Canvas 降级和模拟摄像头拒绝。真实手机性能、真实相机和跨浏览器尚未实测。

开发使用 feature/christmas-local 独立分支，起点为 origin/main 的 f135b00。用户已确认画面并授权发布；发布提交基于远程最新 main，仅更新 christmas/。原 JobRadar 工作区及其未提交文件保持原状。

本次仅修改 christmas/。回滚时将 christmas/index.html 恢复为 f135b00 中的 iframe 页面即可恢复原体验；其余新文件可在确认后移除。已有主页圣诞入口不变。
