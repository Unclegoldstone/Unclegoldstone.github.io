# 页面转场

首页（小站入口）、Blogs、Works 和 Knowledge 共用 `src/components/PageTransition.vue`，各页面根组件挂载一次。

配置位于 `src/transitions/config.js`：

- `style: 'map'` 为地图动画，`'fade'` 为 120ms 短淡入，`'none'` 关闭拦截并使用浏览器直接跳转。
- `durationMs` 控制离开页面前的总动画时长；当前为 2300ms，包含卷轴展开 160ms、移动 2000ms、抵达停留 140ms。网络加载时间不计入动画时长。
- `openingMs`、`arrivalMs` 分别控制展开与抵达停留时间；`walkFps` 调整迈步频率。
- `path` 保留首页至 Blogs 的路径；其他路线、地点位置和手机视图范围集中在 `src/transitions/routes.js`。SVG 虚线和人物共用同一路径数据。

仅拦截本站四个页面之间的普通同标签页链接。保留原始 URL（包含文章与首页锚点）；页内跳转、文章间切换、外链、下载、新标签页及修饰键点击不触发地图。系统偏好减少动态效果时使用短淡入。地图素材加载失败或超过等待上限时也降级为短淡入。返回浏览器历史时清理遮罩，避免恢复到被锁定的页面。

地图、人物帧和独立建筑只在导航意图（悬停、键盘聚焦）或实际跨页面点击时加载、解码，不在每页首次打开时预取。Knowledge 建筑参与同一组解码等待，避免人物已出发而建筑尚未显示。现有浅色/深色主题、时长配置和防止动画中断后滞留的保护继续共用。

正式素材位于 `src/assets/transitions/`，已从设计预览复制，构建和发布不依赖被忽略的 `design-previews/`。

地图与人物动作帧使用内置图像生成工具制作；地图沿用已审核的布局，原来的装饰虚线已清除，正式虚线由路径数据绘制。地图正式使用 `world-map-red-blog-roof.png`（Blogs 书屋为砖红色屋顶，原图 `world-map-transparent.png` 保留）：卷轴外部为透明通道，统一使用转场组件的底色，避免原图深青色矩形背景与遮罩出现色差。

## 四地点地图

Works 铁匠铺使用独立透明素材 `works-smithy.png`；Knowledge 观测所使用已确认的水晶球版本 `knowledge-observatory.png`，原样复制自 `design-previews/knowledge-building-v1/observatory-v3-crystal.png`。两栋独立建筑通过 SVG 叠加到所有地图路线中，不将地点烘焙进背景图。

地图沿用 1672×941 坐标：

| 地点 | 抵达坐标 | 独立建筑范围 |
| --- | --- | --- |
| 小站入口 | 1078, 516 | 底图内置 |
| Blogs | 738, 368 | 底图内置 |
| Works | 440, 493 | x335、y295、210×210 |
| Knowledge | 820, 709 | x735、y545、185×169 |

Knowledge 位于卷轴中部偏下的空地，建筑在纸面范围内，并避开原有地点、树林、河流和首页至 Works 的路线。首页至 Works 的路线从建筑上方经过，三条知识站路线从南侧靠近正门台阶；虚线末端和人物抵达位置均为 820,709。

四个地点两两互通，共六条路径，均可反向使用：首页/Blogs、首页/Works、Blogs/Works、首页/Knowledge、Blogs/Knowledge、Works/Knowledge。当前路径高亮，其余连接显示为较浅虚线，人物始终沿当前高亮路径移动。每条路线单独配置手机裁切范围，包含出发、抵达建筑及人物行走路径。
