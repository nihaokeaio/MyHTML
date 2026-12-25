# 上游与授权记录

- 原作：星愿圣诞，Escape167velocity / starlight-christmas-tree。
- 源码：https://github.com/Escape167velocity/starlight-christmas-tree
- 原版体验：https://escape167velocity.github.io/starlight-christmas-tree/
- 迁入版本：`d2452213418428b6787f1f13db8ede497d782e4f`。
- 迁入日期：2026-12-25。

授权依据：用户提供的 CHRISTMAS_HANDOFF.md 记载，用户已获得原作者对个人非商业二次开发的授权。此记录不代替双方授权原文，也不扩展授权范围。

该版本上游未附 LICENSE 或第三方许可文件，源码中未发现额外版权声明。保留原 README 于 UPSTREAM_README.md；保留源码注释及原测试。运行所需图形由 Canvas/WebGL 程序生成，字体使用设备字体，没有新增网络依赖、第三方包、音频或外部图像。未迁入指向原站的分享二维码和贺卡，本站改用链接分享。

本次改动：源码和测试迁入 christmas/；构建目标改为 christmas/index.html；本站标题、导航、可见作者署名和分享地址适配。渲染器、手势识别、配色、雪花、演示和触摸交互沿用上游。源文件中的原始算法注释保留。

V0.2 新增本地原创 intro.js、开场时间轴和流星雨/镜头推进画面，接入原动画循环；加入跳过、重播及相应测试。上游树形渲染器与手势算法保持原样。

完整体验版本进一步修改 particles.js 的顶点/片元着色器与 Canvas 降级，实现气泡到树形的位置和材质过渡，调整树枝/灯带亮度并增加饰球；scene.js 新增程序化氛围光和光尘；intro.js 完成水波、飞溅和完整镜头时间轴。手势识别算法仍沿用上游。原注释与本轮新增说明均保留。
