# 花智宝 · 肇庆花生油 IP 小程序（初版）

> 校企合作项目「花生油产业智能化升级」的**项目展示与调研名录**小程序。
> 本仓库为**初版原型**，用于交给后续开发者继续优化；尚未发布到微信小程序平台。

---

## 1. 它是什么 / 不是什么

**是**：面向校企合作项目组、调研师生与产业服务人员的本机调研工具 + 成果展示窗口；社会公众可浏览科普与名录展示。

**不是**：面向普通消费者的电商 / 下单工具，也不是方案里描述的完整「质量管理 AI 辅助系统」。

对外口径请统一使用「项目展示与调研名录小程序」，不要宣称已实现 AI 辅助系统。方案中的五大功能（拍照识别检验报告、异常规则提示、批次溯源、问答与待办提醒）在本版**均未实现**，见第 8 节。

主要特点：

- 原生微信小程序，无后端、无账号体系、无业务网络请求（可选埋点 SDK 除外）
- 全部业务数据存于 `wx.getStorageSync`，仅本机可见，换设备 / 卸载即丢失
- 调研数据已脱敏：不含手机号、联系人、邮箱；精确坐标仅用于公开经营场所 POI 展示
- 零构建依赖，导入开发者工具即可运行

---

## 2. 快速开始

1. 微信开发者工具 → 导入项目 → 选择本目录
2. AppID 可先用「测试号」或 `touristappid`（游客模式）；`project.config.json` 中当前为占位值，正式提审前替换
3. 点击「编译」即可；**无需 `npm install`，也无需「构建 npm」**
4. 本版无网络请求，「不校验合法域名」勾不勾都不影响

> `app.js` 中的 `@tencent-ai/workbuddy-analytics` 是**可选**埋点依赖，被 `try/catch` 包裹。未执行「构建 npm」时 `require` 会失败并被静默跳过，不影响任何功能。若要启用埋点：开发者工具 → 工具 → 构建 npm，并替换 `applicationId` 占位值。

---

## 3. 目录结构

```
peanut-oil-ip/
├── app.js / app.json / app.wxss      全局逻辑、页面注册与 tabBar、主题色变量
├── project.config.json               开发者工具配置（含 AppID 占位）
├── sitemap.json
├── data/
│   ├── factories.js                  10 家脱敏油坊名录（运行时唯一数据源）
│   └── science.js                    品质科普内容（纯数据，含版本元信息）
├── utils/
│   ├── store.js                      本地 CRUD + 错误码中文映射 + 类型兜底
│   ├── export.js                     CSV 生成与本地文件写入
│   └── privacy.js                    隐私授权兼容封装
├── images/                           吉祥物、功能图标、tabBar 图标（PNG）
├── pages/
│   ├── index/            首页（概览 / 快捷入口）
│   ├── factories/        油坊名录（筛选 / 排序 / 只看收藏）
│   ├── factory-detail/   油坊详情（走访备注 / 复制 / 地图）
│   ├── map/              分布地图（原生 map + 示意图降级）
│   ├── ledger/           台账助手（CRUD / 导出备份）
│   ├── science/          品质科普（文章 / 案例联动 / 分享）
│   ├── mine/             我的（数据概览 / 清空）
│   └── my-records/       收藏与走访记录列表
└── LICENSE / .gitignore / README.md
```

页面采用小程序标准四文件结构（`.js` / `.wxml` / `.wxss` / `.json`）。

---

## 4. 页面与路由

`app.json` 注册 8 个页面，其中 5 个为 tabBar：首页、油坊、台账、科普、我的。其余 3 个（油坊详情、地图、我的记录）通过 `wx.navigateTo` 进入。

| 页面 | 路径 | 主要能力 |
|---|---|---|
| 首页 | `pages/index/index` | 实时统计、快捷入口、分享 |
| 油坊名录 | `pages/factories/factories` | 镇街 / 关键词 / 排序叠加筛选、收藏 |
| 油坊详情 | `pages/factory-detail/factory-detail` | 详情、走访备注、复制文本、打开地图 |
| 分布地图 | `pages/map/map` | 镇街聚合点位 + 分布示意图，点开看该镇街候选主体列表（非企业精确位置） |
| 台账助手 | `pages/ledger/ledger` | 记录 CRUD、状态切换、CSV 导出 |
| 品质科普 | `pages/science/science` | 文章手风琴、案例联动、CTA、分享 |
| 我的 | `pages/mine/mine` | 数据概览、清空本机数据 |
| 我的记录 | `pages/my-records/my-records` | 收藏 / 走访双标签列表、删除 |

---

## 5. 数据源（交接必读）

- **唯一运行时数据源**：`data/factories.js`（公开脱敏版）、`data/science.js`。改内容只改这两个文件，不要改页面逻辑。`data/factories.js` 同时导出 `TOWN_CENTERS`（镇街中心代表点），供地图与详情页的区域展示使用。
- `data/science.js` 用 `.js + module.exports` 而非 `.json`，原因是微信小程序 `require()` 不支持 `.json` 文件。
- 原始素材（方案 PDF / DOCX、两份台账 XLSX，以及整理后的 `factories.json`）存放于项目资料目录，**不在本仓库内、不参与运行时**。其中 `factories.json` 与 `factories.js` 已有差异（后者对 `quality` 字段做了中性化处理）。**更新数据以 `data/factories.js` 为准**，如保留素材副本请同步并注明。
- `data/science.js` 的 `meta.version` / `meta.updatedAt` 用于核对内容时效，修改内容时请一并更新。
- 首页统计由 `computeStats()` 从 `factories.js` 实时计算（总数 / 镇街数 / 平均距离）；`SURVEY_TOTAL = 42` 是公开渠道可检索名录数（非全部在册主体），为带来源注释的常量，**不是硬编码展示值**。

---

## 6. 本地存储

| Key | 内容 | 写入方 |
|---|---|---|
| `peanut_batches_v1` | 台账记录数组 | `utils/store.js` |
| `peanut_favorites_v1` | 收藏油坊 id 数组 | `utils/store.js` |
| `peanut_visits_v1` | 走访记录数组（含备注） | `utils/store.js` |
| `peanut_launched_v1` | 首次启动标记 | `app.js` |
| `peanut_error_logs_v1` | 全局异常日志（最多 20 条） | `app.js` |
| `peanut_science_active_v1` | 科普上次展开的文章 id（分享进入时以 query 为准） | `pages/science/science.js` |
| `peanut_search_history_v1` | 名录页搜索历史关键词（去重，最多 10 条） | `utils/history.js` |

微信限制：**单 key 1MB、总 10MB**。`utils/store.js` 的 `write()` 会区分「配额已满」（`STORAGE_QUOTA_EXCEEDED`）与普通读写失败；`read()` 对非数组数据做类型兜底，避免 storage 被污染时抛 `filter is not a function`。页面统一通过 `store.errorMessage(code)` 取中文文案，**不要把英文错误码直接展示给用户**。

**台账记录字段**：除 `title / source / batchNo / date / quantity / note / reportStatus / id / createdAt / updatedAt` 外，新增结构化数量字段 `quantityValue`（数值）与 `quantityUnit`（斤 / kg / 吨 / L）。`quantity` 仍保留「数值 + 单位」的展示字符串，旧记录的自由文本（如「若干」）编辑时原样保留、不强制转换。日期由原生 picker 选择，保存前校验格式与合法性；批次号不强制格式，仅做长度限制。

**导出 CSV 列（12 列）**：记录ID、批次名称、来源/供应商、批次号、日期、数量、数量数值、单位、检验资料状态、备注、创建时间、最后修改时间。其中 `数量数值` / `单位` / `最后修改时间` 在历史记录中可能为空（旧数据无结构化字段、或尚未被编辑过）；`最后修改时间` 由 `store.updateBatch()` 写入。CSV 带 UTF-8 BOM，逗号 / 引号 / 换行均做转义。导出的临时 CSV 在转发完成或降级到剪贴板后自动清理（`utils/export.js` 的 `removeTempFile`），不会在 `USER_DATA_PATH` 累积。

**清空数据**：「我的 → 清空本机数据」会删除前三个 key，不可恢复；清空前请先在台账页导出 CSV 备份。

---

## 7. 隐私与合规

- `app.json` 已声明 `requiredPrivateInfos: ["getLocation", "openLocation"]`
- `utils/privacy.js` 的 `ensurePrivacy()` 在调用 `openLocation` / `setClipboardData` 前做授权兼容处理
- **仍需人工完成**：微信公众平台后台配置《小程序用户隐私保护指引》，否则相关接口会被平台拦截
- **公开仓库数据边界（清单 B6，已落地）**：本仓库内的 `data/factories.js` **已经是公开版**，仅含候选编号 + 镇街 + 字号名 + 相对距离 + 中性化抽检结论。已移除工商全称 `fullName`、地图 POI 名 `mapName`、到场级指引 `guide`、米级企业坐标、联系方式相关标签与商业查询平台措辞。坐标统一用 `TOWN_CENTERS` 的**镇街几何中心代表点**，不是企业实际位置，不可用于导航到场；地图按镇街聚合展示，点开是候选主体列表。
- **完整调研名录不在本仓库**：含真实坐标、到场指引与联系方式原始记录的完整版，由项目组本地 / 私有仓库保管。不要在公开仓库里加「构建开关 + 完整数据文件」——源码全文可见，等于没脱敏。
- **发布前复核**：确认 `data/factories.js` 中没有 `fullName` / `guide` / `mapName` 字段，没有门牌号、村道、院内位置等到场级描述，也没有手机号、联系人、邮箱。

**地图说明**：`pages/map` 使用原生 `<map>`（腾讯地图 / GCJ-02 / 无需 key）。普通 WebView 或网页预览器**不渲染微信原生底图**，因此页面默认提供「分布示意图」CSS 降级视图，可在开发者工具 / 真机中切换原生地图。这是预览环境限制，不是代码缺陷。

---

## 8. 已知限制与未实现

| 项 | 状态 |
|---|---|
| 真实 AppID（`project.config.json` 仍为 `touristappid` / 模板项目名） | 待提供，提审前必须替换 |
| 平台《用户隐私保护指引》 | 待在公众平台后台配置 |
| 微信开发者工具真机编译 / 运行时验证 | 未做（CLI 授权需先登录 IDE） |
| 方案五大 AI 功能（报告识别、异常规则、溯源、问答提醒） | **未实现**，属后续定位决策 |
| 多角色登录 / 账号体系 / 上云与多主体数据隔离 | 未实现（清单 C5，战略级） |
| 搜索防抖、schema 版本迁移、新用户引导 | 未实现（数据量小，低优先） |
| 自动化测试 | 仅有静态校验与冒烟脚本，未入库 |

定位上若不补齐 AI 功能，请持续使用「项目展示与调研名录」口径，不要对外称「AI 辅助系统」。

---

## 9. 后续接入点（给下一位开发者）

- **登录 / 多角色**：建议新增 `utils/auth.js` + `data/roles.js`；如需在初版体现角色，先做存于本机的「角色偏好」（只影响界面可见性，不鉴权），上云后再接 `wx.login` + 服务端换 openid。注意 `wx.login` 必须要服务端，隐私指引也需补「用户信息」条目。
- **上云与多主体隔离**：清单 C5，成本最高，务必在明确 A/B 定位之后启动。
- **公众版脱敏开关**：清单 B6，建议用构建开关区分公开版 / 内部版。
- **异常规则**：规则须由教师与合作方确认后写入 `data/rules.js`，不要硬编码在页面里。
- **底线**：所有改动请保持「无后端也能跑通」，避免初版演示环境退化。

---

## 10. 校验方式

- `node --check` 全量 JS 语法检查
- JSON 合法性（`app.json` / `project.config.json` / `sitemap.json`）
- WXML 标签配对、事件绑定完整性（`bindtap` / `bindinput` 等方法须在同页 `.js` 中定义）
- CSS 变量引用完整性、require 路径存在性
- Node 模拟 `wx` 的冒烟测试（store / export 纯函数）
- **未做**：真机运行时验证、性能压测

---

## 11. 授权与免责

- **源代码**：MIT，见 `LICENSE`。
- **数据**：`data/` 下调研素材与文档内容源自校企合作资料，版权归项目组 / 原资料方，**不在 MIT 授权范围内**；公开前请完成脱敏复核。
- 本工具不替代法定检测与产品放行；展示数据来自公开渠道与校企合作调研，已脱敏，不含联系方式。
