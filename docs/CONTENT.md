# 内容维护

网站通过本地 Markdown 和图片文件维护内容，无需数据库或后台。日常新增文章、作品、知识条目不需要修改页面组件或手动维护 JavaScript 数组。

## Blog 文章

- 文章存放在 `src/blogs/posts/`，每篇文章一个 `.md` 文件。
- 新文章可复制 `article.tmplate`，将副本改名为 `.md` 后填写内容；原始模板不会加入文章列表。
- Blog 图片统一放在 `src/blogs/posts/assets/`，正文使用 `./assets/图片.png` 等相对路径。
- 文章通过文件头部设置标题、发布日期、分类、摘要等信息，正文使用 Markdown。支持多分类、图片、表格、代码块和自动目录，也兼容编辑器生成的 `<img>` / `zoom` 图片缩放写法。
- 首页“最近的碎碎念”只展示按发布日期排序的最新三篇已发布文章摘要。摘要优先取 `excerpt`，未填写时由正文首段生成。
- 阅读地址为 `blog.html#文章slug`，可直接分享。发布后尽量保持文件名或显式 `slug` 不变。

完整写作规则见 [BLOG.md](./BLOG.md)。

## 作品

作品存放在 `src/works/`，每个作品一个文件夹，介绍文件必须名为 `index.md`。封面和详情图片与作品放在一起，例如：

```text
src/works/
├─ template/
└─ 04-my-project/
   ├─ index.md
   ├─ cover.png
   └─ screenshots/
      ├─ overview.png
      └─ detail.png
```

复制整个 `template` 文件夹并重命名即可准备新作品；`template` 本身不会加载。文件夹编号用于管理文件，页面顺序仍由 `order` 控制。

主页与作品页共用同一份 `index.md`：`summary`、封面等用于卡片，正文与详情图片用于打开后的展示。`featured: true` 同时在主页和作品页展示，`featured: false` 仅在作品页展示；`draft: true` 两处均不展示。

卡片封面与详情图片可以不同，多张详情图片使用轮播。图片路径相对于该作品的 `index.md`。新增内容无需再运行独立 Demo 的生成脚本。

完整字段说明见 [WORKS.md](./WORKS.md)。

## Knowledge 知识站

知识条目存放在 `src/knowledge/`，每个领域通过 `domain.yml` 定义分类，每个条目独立一个文件夹，包含 `index.md`、可选的 `Visualization.vue` 和 `assets/`。条目所属领域由目录决定，分类由头部的 `topic` 指定。复制模板、改名并填写内容后，将 `draft: true` 改为 `false` 即可发布。

当前保留三个领域、六个分类，正式条目总数为 0。分类计数由有效的已发布条目自动计算；草稿、模板和校验失败的条目均不计入。完整规则见 [KNOWLEDGE.md](./KNOWLEDGE.md)。

## 页面按需加载

`build/contentPlugin.js` 和 `build/knowledgePlugin.js` 在 Vite 开发服务或正式构建阶段解析 Markdown 和 YAML，并生成不同页面需要的内容模块。浏览器不再下载 Markdown 解析器，也不再在打开主页时解析全部文章、作品和知识正文。各页面入口独立加载对应内容。

| 场景 | 加载内容 |
| --- | --- |
| 首页 | 最新三篇 Blog 的摘要、主页精选作品的卡片信息，以及文章/作品总数 |
| Blog 列表 | 文章列表信息、分类、摘要、阅读时长等，不包含全部正文 |
| 打开某篇文章 | 按需加载该文章已生成的正文和目录 |
| Blog 正文搜索 | 输入搜索条件后，按需加载全文搜索索引 |
| 作品页 | 全部已发布作品的卡片信息，不包含全部详细介绍和轮播图列表 |
| 打开作品详情 | 按需加载该作品的详细介绍及详情图片地址 |
| 知识站总览 | 领域、分类和计数，不包含条目列表或正文 |
| 打开知识领域 | 按需加载该领域的条目摘要 |
| 打开知识条目 | 按需加载该条目正文、资源，以及存在时的可视化组件 |

图片由实际展示位置和延迟加载设置决定下载时机；打包图片地址不等于立即下载所有图片。内容仍会影响对应列表或搜索索引的大小，但正文增加不会再直接扩大首页的初始内容包。

单篇文章或作品的配置错误会被隔离，本地页面显示提示，其他内容正常加载。修正并保存后，开发服务会自动更新；新增或删除内容文件也无需手动改数组。

## 创意体验室

导航页顶部的像素电视和有线手柄由 `src/components/PlaygroundArcade.vue` 控制，绘制、输入和游戏逻辑在 `src/lib/arcade/`。三款游戏每 12 秒轮播一次。按下移动键或动作键即可接管当前游戏，连续 24 秒无操作后恢复演示。开启系统的减少动态效果偏好时默认暂停。

WASD 控制左摇杆，J、K、L、I 依次对应 A、B、X、Y。手柄支持鼠标和多点触控。左摇杆或十字键控制方向，彩色键触发当前游戏的动作。右摇杆也可按彩色键的方位触发动作。中间的左右三角键切换游戏，中央的暂停键控制暂停和继续。

| 游戏 | 方向控制 | J / A | K / B | L / X | I / Y |
| --- | --- | --- | --- | --- | --- |
| 星灯迷宫 | 沿通道移动 | 加速 | 护盾 | 震退 | 重开 |
| 贪吃蛇 | 转向 | 加速 | 减速 | 掉头 | 重开 |
| 晶石落块 | 左右移动，上旋转，下加速 | 右旋 | 左旋 | 直落 | 重开 |

游戏顺序、按键提示和目标写在 `src/lib/arcade/display.js`。每款游戏由独立的工厂函数创建，`update(dt, input, auto)` 推进游戏，`draw(ctx)` 绘制 160 × 80 的画面。演示和手动操作共用同一局，接管时仅切换控制方式。

每个互动作品使用一个独立页面和一个卡片目录。以圣诞树为例，独立页面位于 `public/playground/christmas.html`，导航卡片位于 `src/playground/01-christmas/`。

1. 将新作品的静态页面放入 `public/playground/`，用相对地址引用它自己的资源。从同级 HTML 返回导航页的链接为 `../playground.html`。
2. 在 `src/playground/` 下新建作品目录，按目录名前缀排序。参考 `01-christmas/index.json` 填写标题、简介、分类、标签和入口地址。入口相对导航页填写，如 `./playground/christmas.html`。
3. 同目录放置宽高比为 2∶1 的 `cover.webp`。可选的 `preview.webm` 为同构图的无声循环短片，仅在悬停或键盘聚焦时加载。系统偏好减少动态效果时保留静态封面。

有两种以上分类时自动显示筛选按钮。前两件作品用横向卡片，从第三件开始切换为网格。手机始终单列显示。

## 本地预览和发布

在项目根目录运行：

```powershell
# 开发预览：修改内容后自动更新
npm.cmd run dev

# 生成正式静态文件
npm.cmd run build

# 检查最近一次构建生成的 dist
npm.cmd run preview
```

浏览器地址以终端输出为准。网站的五个主页面分别由以下入口加载。

- `index.html`：小站主页，入口为 `src/main.js` / `src/App.vue`。
- `blog.html`：Blog，入口为 `src/blog.js` / `src/Blog.vue`。
- `works.html`：作品页，入口为 `src/works.js` / `src/Works.vue`。
- `knowledge.html`：Knowledge 知识站，入口为 `src/knowledge.js` / `src/Knowledge.vue`。
- `playground.html` 对应创意体验室，入口为 `src/playground.js` 和 `src/Playground.vue`。

`vite.config.js` 会同时构建五个入口，并将资源和按需加载的正文模块输出到 `dist/`。修改 Markdown、图片或其他源文件后，线上网站需要重新构建和部署才会更新。仅修改本地文件不会改变已发布版本。

## 首页打字文本

编辑 `docs/HOME.md`，每行一句。标题、HTML 注释和空行不会参与抽取。组件 `src/components/HomeTyping.vue` 随机逐字打印一句，完整显示约 4 秒后逐字删除，再选择下一句；有多条不同文本时不会连续重复同一句。偏好减少动态效果的设备直接显示完整文本。

此文件是首页的运行内容来源，发布修改时也需要重新构建。

## 时段插画与其他界面设置

`src/components/DayScene.vue` 根据访问者设备的本地时间选择插画，每分钟检查一次，并在重新显示、返回或聚焦页面时更新。图片位于 `src/assets/day-scenes/`，映射位于 `src/data/dayScenes.js`。

八个固定视觉时段为：00–03 午夜、03–06 日出、06–09 早晨、09–12 中午、12–15 下午、15–18 傍晚、18–21 黄昏、21–24 夜晚，包含起始时间、不包含结束时间；不计算当地真实日出日落。

主题选择由 `src/composables/useTheme.js` 统一保存，跨页和刷新后恢复。地图转场时长、风格及路线分别位于 `src/transitions/config.js`、`src/transitions/routes.js`，具体说明见 [TRANSITIONS.md](./TRANSITIONS.md)。

页面布局通常在对应 Vue 组件中修改；首页和 Blog 的基础样式位于 `src/style.css`，作品页样式位于 `src/works.css`。只更新文章或作品内容时，不需要改这些界面文件。
