# IDOL · Power Couple

用 Remotion 和 TypeScript 重建的竖屏卡片动画。前景纸牌掠过镜头，中央问答卡减速、逆时针旋转，随后向上离场。背景是有深度差的纸牌和酒红到珊瑚红的渐变光场。

[MotionFace 参考片段](https://motionface.cc/?recording=4cd33198-04ab-4e7b-80f7-ede5411dcd4f) · 合成名 `PowerCouple` · 720 × 1280 · 25 fps · 65 帧 · 2.60 秒 · 静音 H.264

## 在电脑上预览

安装 Node.js 和 npm。本项目在 Node.js 24 上测试。下载仓库后，在项目目录运行以下命令。首次安装需要联网，首次渲染时 Remotion 可能会下载 Chromium。

```sh
npm ci
npm run studio
```

在浏览器中选择 **PowerCouple**，拖动时间线查看。实时预览速度取决于电脑性能。按 Ctrl+C 可停止预览。

## 导出和检查

在项目目录中运行以下命令。

```sh
npm run typecheck
npm run render
npm run verify
```

成片在 `out/power-couple.mp4`。检查命令会读取导出的文件，核对画幅、帧率、总时长、编码和音轨。只需要一张预览图时运行 `npm run still`，它会输出 `out/card.png`。

## 改文字、配色和动作

| 想改的内容 | 打开哪个文件 |
| --- | --- |
| 三行俄文 | [PowerCouple.tsx](src/PowerCouple.tsx) 顶部的 `copy` 对象。依次修改 `first`、`second` 和 `third` |
| 字号、行距、角标和卡背花纹 | [print.ts](src/print.ts) 中的 `makePrint` 和 `engraving` |
| 主卡转角、入场速度、离场拖影 | [motion.ts](src/motion.ts) 中的 `keyPoses`、`lift` 和 `exposure` |
| 背景色和每张远景卡的位置 | [set.ts](src/set.ts) 中的 `cyclorama` 和 `deck` |
| 曲面投影、景深和纸面反光 | [paper.ts](src/paper.ts) 中的 `surface` 和 `paint` |

## 画面与节奏

帧号从 0 开始。开头两帧是虚焦遮挡。第 2–14 帧主卡由下方快速进入，逐渐减速。第 15–54 帧画面保持连续，主卡缓慢上移，纸边弯曲，文字保持清晰。第 55–64 帧镜头再次加速，运动模糊随速度加强。

卡面使用本地打包的 Montserrat Bold。程序把字形和矢量花纹绘制到纹理，再投影到弯曲的三角网格。每张背景卡有独立的透视、视差与虚化量。所有帧都由当前帧号计算，可以单独渲染。

这是独立实现的视觉近似。字体、角标、卡背装饰、遮挡和运动模糊与参考会有差异。渲染无需原片或网络媒体。仓库不包含参考视频、逐帧图片、原音频或成片。
