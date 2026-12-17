# 知识站内容维护

知识站的正式内容位于 `src/knowledge/`。“后端面经”下设“C++”分类，“摄影知识”下设“基础知识”分类。写作模板不会出现在页面、计数或打包内容中。

## 当前目录

```text
src/knowledge/
├─ 01-backend-development/
│  ├─ domain.yml           # 后端面经，分类为 C++（cpp）
│  └─ 01-pointer-const/
│     ├─ index.md          # 指针与 const：四种声明的区别
│     ├─ Visualization.vue # 交互演示
│     └─ pointerModel.mjs  # 指针操作规则
├─ 02-photography/
│  ├─ domain.yml           # 摄影知识，基础知识（basics）按文件夹编号排列
│  ├─ 01-exposure-triangle/ # 相机三大参数
│  └─ 02-focal-length/      # 焦距
└─ template/
   └─ index.md             # 写作模板，始终排除
```

在“后端面经”领域编写条目时，将条目文件夹放在 `src/knowledge/01-backend-development/` 内，并设置 `topic: cpp`。

新增其他领域和分类时，参考以下配置。以下配置和目录名称仅作格式示例，不代表当前存在的内容。

## 新增领域和分类

1. 在 `src/knowledge/` 下创建领域目录，例如 `my-domain/`。
2. 在该目录内创建 `domain.yml`，定义领域及分类，例如：

```yaml
id: my-domain
name: 领域名称
en: DOMAIN NAME
description: 领域说明。
order: 1
topics:
  - id: first-topic
    name: 分类名称
```

`id` 和 `name` 必填；`topics` 必须是列表。只创建领域入口、暂不添加分类时，填写 `topics: []`；发布条目前需先定义其使用的分类。领域 id 全站唯一，分类 id 在当前领域内唯一。修改已有分类 id 时，请同步修改该分类所有条目的 `topic`。领域目录必须直接位于 `src/knowledge/` 下，页面根据 `domain.yml` 展示领域和分类。保留空领域或空分类即可让其继续展示，计数由有效的已发布条目自动计算。

## 新增条目

1. 确认目标领域已有 `domain.yml`，且已定义条目要使用的分类。
2. 将 `src/knowledge/template/` 复制到该领域目录内，并为新文件夹改名，例如 `my-domain/first-entry/`。不要保留 `template` 或 `_template` 这个名称。
3. 修改 `index.md` 顶部的信息，再编写正文。将模板的 `topic` 替换为该领域已定义的分类 id。
4. 将图片放进同一条目的 `assets/`，例如 `![示意图](./assets/diagram.svg)`。附件可以写成 `[下载资料](./assets/notes.pdf)`。
5. 如需交互可视化，在 `index.md` 旁添加 `Visualization.vue`，使用普通 Vue 单文件组件，并提供默认组件导出。图片和其他依赖也放在本条目内，组件中使用相对导入。
6. 确认内容后，将 `draft: true` 改为 `draft: false`。保存后开发预览会自动刷新。
7. 运行 `npm run build` 检查。若出现 `[Knowledge]` 警告，按其中的文件位置修正；有问题的条目会被跳过，其他内容仍可浏览。

每个条目独立一个文件夹。可以按自己的习惯在领域目录内添加中间分类文件夹，领域始终由最近的顶层领域目录决定。文件夹名不参与条目身份识别；请保持 `id` 唯一且稳定。

头部示例（仅说明格式，不会自动成为内容）：

```yaml
---
id: unique-entry-id
title: 条目标题
topic: first-topic
description: 简短介绍这个知识条目。
tags: [标签一, 标签二]
date: 2026-11-26
draft: true
---
```

- 必填：`id`、`title`、`topic`。`id` 可使用中文、英文字母、数字、短横线和下划线，不能包含空格、路径符号，且必须在整个知识站内唯一。
- `topic` 必须使用当前领域 `domain.yml` 内的分类 id。领域由目录决定，不必填写 `domain`。
- 可选：`description`（未填写时取正文首段）、`tags`（文字列表）、`date`（有效的 `YYYY-MM-DD` 日期）。条目默认按日期从新到旧排列，未填日期的排在后面，再按标题排列。
- “摄影知识 → 基础知识”在 `domain.yml` 的对应分类中设置了 `sort: folder`，按文件夹路径中的数字顺序排列。除非特别指定顺序，新增条目沿用下一个编号（`03-…`、`04-…`），依次追加到末尾。发布日期不影响这一分类的顺序。
- `draft: true` 的条目不进入列表、搜索数据、计数、正文或可视化打包。未填写 `draft` 时视为发布，因此建议写作期间保留 `draft: true`。
- 任意名为 `template`、`_template` 或以 `.` 开头的目录都被排除。模板里的示例文字不会被发布。
- Markdown 复用博客的安全渲染、目录与图片查看方式；普通 HTML 不直接执行，编辑器生成的 `<img>` 标签受支持。公式可用文字或代码块表达；当前未额外接入公式渲染器。

## 资源与加载方式

- 推荐条目内的相对路径；图片支持 PNG、JPEG、WebP、GIF、SVG、AVIF。附件链接可使用其他文件格式。
- 支持 `https://`、`http://` 图片和链接。以 `/` 开头的本地资源指向项目 `public/`；生产构建会自动添加网站部署前缀。
- 本地资源不能越出本条目文件夹，不可通过 `../` 引用其他条目。不要将口令、个人资料或未公开文件放进条目的资源目录。
- 首页只加载领域、分类和计数。打开领域时才加载该领域条目摘要；打开条目时才加载正文和资源；打开含可视化的条目时，才加载对应的 Vue 组件。
- Markdown 和 YAML 在开发或构建时解析，浏览器不会加载 Markdown 解析器，也不会一次性导入所有正文。草稿和模板的可视化不进入构建图。
- 发现重复 id、未知分类、无效日期、缺失资源或格式错误时，开发终端或构建终端会显示具体警告，该条目会被排除。`src/data/knowledge.js` 同时导出 `knowledgeErrors` 供维护界面读取。

## 页面数据接口

`src/data/knowledge.js` 提供以下接口；页面不应直接扫描或解析 Markdown。

- `knowledgeDomains`：领域和分类元数据，包含各自的 `count`。
- `knowledgeErrors`：校验警告，包含 `filename` 和 `message`。
- `loadKnowledgeField(domainId)`：异步返回当前领域的条目摘要数组；未知领域返回空数组。
- `loadKnowledgeEntry(entryId)`：异步返回条目详情（摘要字段、`html`、`toc`）；未知条目返回 `null`。
- `getKnowledgeVisualization(entryId)`：异步返回条目的 Vue 组件；没有可视化或 id 不存在时返回 `null`。

条目摘要包含 `id`、`title`、`description`、`domain`、`topic`、`tags`、`date`、`hasVisualization`。组件通过 `getKnowledgeVisualization` 独立获取，不混入正文数据。
