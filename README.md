# CutCut · 像素切割动画生成器

[在线使用 CutCut](https://fireschain.org/cutcut/) · [FiresChain 工具目录](https://fireschain.org/tools/)

把照片或插画做成果冻像素切割视频。拖入图片后裁剪画面，选择刀具、切割精度、回弹和音效，再预览并导出。浏览器支持时导出 MP4，也可回退到 WebM。图片和最近使用记录保留在本机。

![CutCut 编辑器截图](share.png)

## 本地运行

在项目根目录执行 `python -m http.server 8791 --bind 127.0.0.1`，访问 <http://127.0.0.1:8791/>。无需安装前端依赖。运行 `node --test tests/motion.test.cjs` 检查切割动画。

## 部署

GitHub Pages 使用 GitHub Actions 作为发布源。推送到 main 后，工作流检查脚本和动画测试，再发布静态页面。站点沿用 FiresChain 的域名。

MP4 封装使用 [mp4-muxer](https://github.com/Vanilagy/mp4-muxer)，许可见 [vendor/LICENSE](vendor/LICENSE)。
