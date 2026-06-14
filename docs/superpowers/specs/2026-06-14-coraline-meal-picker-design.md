# Coraline's Meal Picker — 设计文档

- **日期**：2026-06-14
- **状态**：已确认，待进入实现计划
- **一句话**：一个帮 Coraline 根据心情/口味/时令/营养挑选今晚吃什么、再把菜谱发给男朋友 David 下厨的可爱手机网页。

---

## 1. 目标与范围

### 1.1 要解决的问题
Coraline 经常"不知道今天吃什么"。她希望有个轻松、可爱的小程序：说一下今天的状态 → 拿到几道贴心推荐 → 选一道 → 把菜谱漂亮地交给 David 去做。

### 1.2 角色
- **Coraline**：使用者，挑菜的人。
- **David**：男朋友，下厨的人。只需要"收到/打开菜谱"，不需要登录或操作 app。

### 1.3 语言
**界面全英文**（含所有按钮、标签、文案），app 内不出现任何中文。本设计文档为中文，供需求方阅读。

### 1.4 形态
**手机网页（H5）**，纯前端，零后台。手机和电脑浏览器都能打开。

### 1.5 明确不做（YAGNI）
- 不做用户账号 / 登录系统。
- 不做云数据库 / 服务器（v1）。
- 不做详细营养数值计算（只到"大致档次 + 标签"）。
- 不做 AI/LLM 推荐（用标签评分规则）。
- 不做联网拉取外部菜谱（用内置库 + 本地添加）。

---

## 2. 核心使用流程

1. 打开网页 → 温柔问候：*"Hey Coraline 💕 what's your vibe today?"*
2. **选状态**（全部可跳过）：
   - **Mood**（多选 pill）：Tired / Cozy / Happy / Stressed / Romantic / Craving
   - **Taste**（多选 pill）：Light / Spicy / Sweet / Rich / Sour / Savory
   - **Nutrition**（多选 pill）：Warming / Protein / Low cal / Iron+
   - **Cuisine**（下拉）：Surprise me / Chinese / Japanese / Italian / Thai / Korean / Western
   - **Main ingredient**（下拉）：Anything / Chicken / Beef / Fish / Seafood / Tofu·Egg / Veggie / Noodles·Rice
   - **Season**：按当前日期自动判定当季，无需手动选。
3. 点 **"Find my dish"** → 标签评分 → 展示 **Top 3 推荐**，每道带一句"为什么推荐"。
4. Coraline 可：直接选一道 / **"Surprise me"** 换一批 / 切到 **"Browse full menu"** 自由浏览+筛选。
5. 选定 → **菜谱详情页**（大实拍图、时间、标签、食材、步骤）。
6. 点 **"Send to David"** → 两种交付方式：
   - **Save image**：生成漂亮的菜谱卡片 PNG，手动发给 David。
   - **Copy link for David**：复制一条链接，David 打开即看只读菜谱页。

---

## 3. 推荐逻辑（标签评分规则）

每道菜预先打好标签。Coraline 选的条件与菜的标签做匹配打分：

- 每命中一个 **Taste / Mood** 标签：+3（权重最高，最影响"想不想吃"）
- 每命中一个 **Nutrition** 标签：+2
- 命中 **Cuisine** 下拉选择：+2
- 命中 **Main ingredient** 下拉选择：+2
- 当季（season 标签含当前季节）：+1
- 近期做过（见 4.3 历史）：−2（轻微降权，避免老重样）

按总分降序取 **Top 3**。若未选任何条件 → 退化为"当季 + 随机"推荐。"Surprise me" = 在符合条件的菜里随机重抽。

> 权重为初始值，实现时可微调；全部在浏览器本地计算，瞬时出结果。

---

## 4. 数据模型与存储

### 4.1 菜谱结构
```jsonc
{
  "id": "miso-salmon-soup",
  "name": "Miso Salmon Soup",
  "photoUrl": "https://…",        // 实拍照
  "emoji": "🍲",                   // 图片加载失败时的回退
  "cuisine": "Japanese",
  "mainIngredient": "Fish",
  "timeMin": 25,
  "calorieLevel": "med",          // low | med | high
  "moodTags": ["Tired", "Cozy"],
  "tasteTags": ["Light", "Savory"],
  "nutritionTags": ["Warming", "Protein"],
  "seasonTags": ["Autumn", "Winter"],
  "ingredients": ["Salmon", "Miso", "Tofu", "Scallion", "Dashi"],
  "steps": ["Heat dashi…", "Add miso…", "…"]
}
```

### 4.2 初始内置菜库
- **100 道菜**，打包进程序的 `recipes.json`，由开发方编好（含标签、食材、步骤、配图链接）。
- 覆盖各 Mood / Taste / Nutrition / Cuisine / Main ingredient 组合，保证任意筛选都有得推荐。
- **配图**：每道菜一个 `photoUrl`（实拍照）；加载失败自动回退到该菜的 `emoji`，绝不开天窗。

### 4.3 本地数据
- **她添加的菜**：通过 "Add new recipe" 表单录入，存 `localStorage`，运行时与内置库合并。
- **历史记录**：记录最近选过/做过的菜（仅本地），用于推荐时轻微降权避免重样，也可在"Browse"里看到。
- **数据导出/导入**（小功能）：一键导出 JSON 备份，换设备时导入，避免本地数据丢失。

---

## 5. Send to David（交付）

### 5.1 菜谱卡片图（Save image）
- 用 `html-to-image`（或 canvas）把卡片 DOM 渲染成 PNG 下载。
- 卡片含：标题条 "CORALINE WOULD LIKE… 💕"、大实拍图、菜名、时间/标签、食材、步骤、暖心结尾文案。

### 5.2 链接（Copy link for David）
- 把这道菜编码进 URL hash：内置菜用 `#id=<recipe-id>`；本地新增菜用 `#data=<base64(recipe-json)>`（保证 David 没有该菜数据也能看）。
- David 打开链接 → **只读菜谱页**（同详情页样式，去掉编辑/选择控件），无需账号。

---

## 6. 界面与风格

- **风格**：超萌、圆润。圆体字（Baloo 2 类）、粉色渐变、贴纸点缀（🌸✨💖）、圆角大卡片、菜品图为视觉主角。
- **关键页面**：
  1. **Home**：问候 + 状态选择（3 组 pill + 2 个下拉）+ "Find my dish" / "Browse full menu"。
  2. **Top 3 Picks**：1 张大卡 + 2 张小卡，"Surprise me"。
  3. **Recipe**：大图 + 时间/标签 + 食材 + 步骤 + "Send to David"。
  4. **Card for David**：可保存的菜谱卡片 + "Save image" / "Copy link for David"。
  5. **Browse full menu**：网格浏览全部菜，可按标签/下拉筛选。
  6. **Add new recipe**：录入新菜表单。
  7. **David 只读页**：通过链接进入。
- 设计稿见 `.superpowers/brainstorm/`（v4 为最终方向）。

---

## 7. 技术栈与部署

- **前端**：Vite + React（纯前端 SPA，无后台）。
- **图片生成**：`html-to-image`。
- **存储**：内置 `recipes.json` + 浏览器 `localStorage`。
- **部署**：免费静态托管（Netlify / Vercel / GitHub Pages 任选）。
- **成本**：全程免费、零服务器维护。

---

## 8. 错误处理与边界

- **图片加载失败** → 回退到 emoji。
- **筛选结果为空** → 提示 "Nothing matches today — try fewer filters or Surprise me ✨" 并给随机推荐。
- **localStorage 不可用/超限** → 提示并建议导出备份；内置库始终可用。
- **David 链接里的菜 id 不存在**（如内置库版本变化） → 优先用 `#data=` 内联数据兜底；都失败则显示友好错误页。

---

## 9. 测试要点

- 推荐打分：给定状态组合，验证 Top 3 排序符合权重规则；空状态走"当季+随机"。
- 当季判定：不同日期 → 正确季节加分。
- 添加菜：录入后出现在推荐/浏览中，刷新后仍在（localStorage）。
- 卡片图：导出 PNG 内容完整、可保存。
- David 链接：内置菜 `#id` 与本地菜 `#data` 都能在"无本地数据"的浏览器打开并正确显示。
- 图片回退：断网/坏链时显示 emoji。

---

## 10. 后续可选（v2，先不做）
- 升级到云后台（Supabase）→ David 常驻 "My Kitchen" 页 + 两人共享菜库 + 历史。
- AI 点缀（用 Claude 生成更自然的推荐理由）。
- 周计划 / 购物清单。
