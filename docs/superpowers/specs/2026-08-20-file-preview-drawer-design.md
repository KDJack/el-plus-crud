# file/upload 附件预览抽屉化设计

日期：2026-08-20
状态：已批准（方案评审通过）

## 背景与决策

`ElPlusFormFile` 与 `ElPlusFormUpload` 的非图片附件预览目前是 `window.open(previewUrl)` 新开浏览器窗口（previewUrl 通常指向 kkFileView）。改为抽屉（rtl）内嵌 iframe。

架构结论：**库内内置，无耦合问题**。`el-drawer` 是 Element Plus 自带组件，本库已依赖 element-plus 且已在用 `el-image-viewer`/`ElMessage` 等，不引入新依赖、不绑定业务实现。

已确认决策：

1. 抽屉内容 = iframe 嵌 previewUrl，库完全内置（不做业务侧接管钩子）
2. 图片维持全屏 `el-image-viewer` 不变
3. file + upload 同步改，逻辑收编公共子组件
4. 配置：`desc.previewDrawer?: boolean | { size?: string; title?: string }`，不传默认抽屉（size 40%），`false` 回退 `window.open`

## 实现

### 新组件 `lib/components/el-plus-form/components/FilePreviewDrawer.vue`

内部子组件，不进 components-list 全局注册。`el-drawer`（rtl、`with-header: false`、append-to-body、destroy-on-close）内嵌 iframe，无标题栏；iframe 全幅铺满抽屉（body 零内边距）；右上角悬浮操作条：文件名 + 「新窗口打开」按钮（iframe 被拒绝嵌套时的手动兜底，不做自动检测）+ 关闭按钮。

暴露 `openPreview(item, cfg)`：取址 `item.raw?.previewUrl || item.previewUrl`，缺失 `ElMessage.warning('暂无预览地址')`；`cfg === false` 回退 `window.open(url, '_blank', 'noopener,noreferrer')`；对象取 `size/title` 覆盖默认（size 默认 `40%`，title 默认文件名，再兜底「附件预览」）。

### 接入

- `ElPlusFormFile.handleCardClick` 非图片分支 → `previewDrawerRef.value?.openPreview(item, props.desc.previewDrawer)`
- `ElPlusFormUpload.handelPreview` 非图片分支同样替换（覆盖 el-upload 原生 onPreview 与 card 点击两个入口）

### 类型

`types/index.d.ts` `IDescItem` 增加 `previewDrawer?: boolean | { size?: string; title?: string }`。

## 验证

example 手动验证（非图片→抽屉、图片→viewer、false→新窗口、对象→size/title 生效、无 url→提示）+ `pnpm build` + `pnpm lint-fix`。

## 扩展：预览层挂到指定容器（2026-12-23）

背景：worker-management-system 的 admin 端做了布局右缘的常驻面板，面板里点附件时预览层的遮罩罩住整个页面，把左侧页面也挡住了。业务侧要遮罩只罩面板。库里原先没有这个能力：抽屉写死 `append-to-body`，图片查看器写死 `teleported`。

决策：`desc.previewDrawer` 的对象形态增加 `appendTo?: string | HTMLElement`（CSS 选择器或元素）。

- 指定后预览层 teleport 进该容器，并改为**绝对定位铺满容器**，遮罩只罩容器；图片查看器同样收进容器。
- 容器需自带定位（`position: relative` 等），且自身不要滚动：预览层是绝对定位，可滚动的容器里会跟着内容滚走、可能整个不可见。显式传 `appendTo: 'body'` 等同不传。
- 此时抽屉宽度默认 `100%`（原 1000px 比常见容器宽），且不锁 body 滚动（`lock-scroll=false`），容器之外照常可操作。
- 不传 `appendTo` 时行为与原先一致：抽屉挂 body 全屏、1000px、锁滚动；图片挂 body 全屏。
- 依赖所用 Element Plus 版本支持抽屉的 `append-to`（库的依赖下限是 `^2.7.3`；worker-management-system 是 2.14.2）。更老的版本不在支持范围：`append-to` 不生效，而 `modal-class` 与全局样式仍会把遮罩改成绝对定位，并非退回原行为。

实现：

- `fileType.ts`：`getPreviewAppendTo(desc)` 统一取值（显式 `'body'` 归一为不传，图片与抽屉口径一致）；对象形态的类型只定义在 `types/index.d.ts`（`IPreviewDrawerConfig`），不另写一份。
- `FilePreviewDrawer.vue`：`openPreview` 按当次 cfg 设 `currentAppendTo`（`shallowRef`，值可能是 DOM 元素）并派生 `isContained`，模板的 `:key` / `:modal-class` / `:lock-scroll` 与默认宽度（容器 `100%`、全屏 `1000px`）都以它为准；`el-drawer` 加 `:append-to`；文件末尾加一段全局样式 `.el-overlay.is-file-preview-contained { position: absolute }`（遮罩层是抽屉的父节点，scoped 选择器够不到）。
  - `:key` 按模式（全屏 / 容器）重建抽屉：Element Plus 的 `lock-scroll` 只在抽屉初始化时读一次（`useDialog` 里 `if (props.lockScroll) useLockscreen(visible)`），而挂载时一律是全屏模式，不重建的话容器模式下锁早已注册、body 照样被锁。
- `FilePreviewImage.vue`（file / upload 共用）：不传容器时仍是 `teleported` 的全屏查看器；传容器时外包一层 `.el-plus-file-preview-host`（绝对定位铺满容器）teleport 进去，并把查看器根节点的 `fixed` 改成 `absolute`。
  - Teleport 写成 `v-if="appendTo && modelValue"`：Teleport 目标只在挂载那一刻解析、之后不重试，容器晚于表单进文档（同一批挂载的路由页、弹窗）时提前解析会落空；打开时才挂载。
  - `el-image-viewer` 内部固定 `useLockscreen`、没有开关：容器模式下打开后等一拍（`nextTick`）手动移除 body 的 `el-popup-parent--hidden` 并还原行内宽度；打开前 body 已被别的弹层锁着时不动。
- `build.js` 按目录扫描生成 components-list，所以这两个内部组件都会被按组件名全局注册（`FilePreviewDrawer` 早已如此，上文「不进 components-list」与构建脚本不符），无副作用。

验证：`/tmp` 一次性脚本（取值函数、`openPreview` 各配置形态、四个 SFC 编译与模板绑定、两条全局样式在位）+ `tsc` 零新增诊断 + `pnpm build` 通过。容器内的实际显示效果待业务侧联调。

二次审查修正（2026-12-23）：抽屉 `lock-scroll` 不生效、图片 Teleport 时序、图片查看器锁 body、类型重复两处，改法见上面「实现」。这一轮只做了静态自查（对照已装的 element-plus 2.14.1 / Vue 3.5.35 源码），未重跑构建与验证脚本。

三次审查（2026-12-24）：`appendTo: 'body'` 归一为不传（原先图片会走容器分支、抽屉走全屏，两边不一致），并在类型注释里写明容器自身不要滚动。同样只做静态自查，未重跑构建。

发布与示例：`0.1.147` 于 2026-12-24 从工作区构建发布，dist 已包含本节全部改动；但源码尚未提交，tag 对应的提交里没有这部分代码。`example/App.vue` 表单分组下方有演示块：`.preview-host` 虚线容器（`position: relative`）里放独立 `ElPlusForm`，`appendTo: '.preview-host'`，选择器与表单同一批挂载，正好覆盖「打开时才挂载 Teleport」的路径。
