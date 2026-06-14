# Coraline's Meal Picker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个全英文、超萌的纯前端手机网页，让 Coraline 按心情/口味/营养/菜系/主食材筛选 → 标签评分推荐 Top 3 → 选菜 → 生成菜谱卡片图或只读链接发给 David 下厨。

**Architecture:** 纯前端单页应用，无后台。核心推荐/季节/存储/分享逻辑为纯函数（重 TDD）；100 道菜内置 `recipes.json`，用户新增菜存 localStorage 并与内置库合并。分享给 David 用 URL query 参数（`?id=` 内置菜 / `?data=base64` 自定义菜）编码菜谱，David 打开即看只读页，无需账号。屏幕导航用 App 内 `useState` 状态机（无路由库），避免静态托管的 SPA 回退问题。

**Tech Stack:** Vite + React (JS) · Vitest + @testing-library/react (jsdom) · html-to-image（卡片 PNG）· 部署到 Netlify/Vercel/GitHub Pages。

---

## 文件结构

```
coraline-eats/
├── index.html                         # Vite 入口
├── package.json
├── vite.config.js                     # 含 vitest 配置(jsdom)
├── src/
│   ├── main.jsx                       # React 挂载
│   ├── App.jsx                        # 顶层：David只读分支 vs 正常app + 屏幕状态机
│   ├── test/setup.js                  # vitest jsdom 全局(jest-dom)
│   ├── constants/options.js           # 所有标签/下拉选项常量
│   ├── data/recipes.json              # 100 道内置菜
│   ├── lib/
│   │   ├── season.js                  # getSeason(date)
│   │   ├── scoring.js                 # scoreRecipe / recommend
│   │   ├── storage.js                 # 自定义菜 + 历史 + 导出/导入
│   │   ├── recipes.js                 # getAllRecipes / getRecipeById
│   │   ├── share.js                   # encodeRecipeLink / decodeFromSearch
│   │   └── cardImage.js              # html-to-image 封装
│   ├── components/
│   │   ├── DishImage.jsx              # <img> + emoji 回退
│   │   ├── TagPills.jsx               # 可复用多选 pill
│   │   ├── Home.jsx                   # 状态选择页
│   │   ├── Results.jsx                # Top 3 推荐
│   │   ├── RecipeDetail.jsx           # 菜谱详情
│   │   ├── CardForDavid.jsx           # 卡片 + Save image / Copy link
│   │   ├── Browse.jsx                 # 全部菜浏览+筛选
│   │   ├── AddRecipe.jsx              # 新增菜表单
│   │   └── DavidView.jsx              # 链接进入的只读页
│   └── styles/theme.css               # 超萌全局样式
└── docs/superpowers/...               # spec + 本计划
```

每个 `lib/*.js` 单一职责、纯函数优先，便于独立测试。

---

## 数据契约（所有任务共用）

**枚举值（`src/constants/options.js` 定义，测试与数据都引用）：**
- `MOODS = ["Tired","Cozy","Happy","Stressed","Romantic","Craving"]`
- `TASTES = ["Light","Spicy","Sweet","Rich","Sour","Savory"]`
- `NUTRITION = ["Warming","Protein","Low cal","Iron+"]`
- `CUISINES = ["Chinese","Japanese","Italian","Thai","Korean","Western"]`
- `MAIN_INGREDIENTS = ["Chicken","Beef","Fish","Seafood","Tofu/Egg","Veggie","Noodles/Rice"]`
- `CALORIE_LEVELS = ["low","med","high"]`
- `SEASONS = ["Spring","Summer","Autumn","Winter"]`

**菜谱对象形状：**
```jsonc
{
  "id": "miso-salmon-soup",        // kebab-case，全库唯一
  "name": "Miso Salmon Soup",
  "photoUrl": "https://…",
  "emoji": "🍲",
  "cuisine": "Japanese",            // ∈ CUISINES
  "mainIngredient": "Fish",         // ∈ MAIN_INGREDIENTS
  "timeMin": 25,
  "calorieLevel": "med",            // ∈ CALORIE_LEVELS
  "moodTags": ["Tired","Cozy"],     // ⊆ MOODS
  "tasteTags": ["Light","Savory"],  // ⊆ TASTES
  "nutritionTags": ["Warming","Protein"], // ⊆ NUTRITION
  "seasonTags": ["Autumn","Winter"],      // ⊆ SEASONS
  "ingredients": ["Salmon","Miso","Tofu","Scallion","Dashi"],
  "steps": ["Heat dashi…","Add miso…"]
}
```

**filters 对象形状（Home 产出，scoring 消费）：**
```js
{ moods: [], tastes: [], nutrition: [], cuisine: null, mainIngredient: null }
// cuisine=null 表示 "Surprise me"；mainIngredient=null 表示 "Anything"
```

**评分权重：** taste/mood 命中各 +3；nutrition 命中各 +2；cuisine 命中 +2；mainIngredient 命中 +2；当季 +1；近期历史命中 −2。

---

## Phase 0 — 脚手架

### Task 1: 初始化 Vite + React 项目

**Files:**
- Create: `coraline-eats/package.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx`, `src/test/setup.js`

- [ ] **Step 1: 用 Vite 模板初始化**

Run（在 `coraline-eats/` 下；目录已存在且非空，用当前目录初始化）:
```bash
npm create vite@latest . -- --template react
```
若提示目录非空，选择忽略并继续（保留 `.git/.gitignore/docs/.superpowers`）。

- [ ] **Step 2: 安装依赖（含测试与图片库）**

Run:
```bash
npm install
npm install html-to-image
npm install -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
```

- [ ] **Step 3: 配置 vitest（jsdom + setup）**

写入 `vite.config.js`：
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.js',
  },
})
```

写入 `src/test/setup.js`：
```js
import '@testing-library/jest-dom'
```

`package.json` 的 `scripts` 增加：
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 4: 冒烟测试确认工具链可用**

写入 `src/test/smoke.test.js`：
```js
import { describe, it, expect } from 'vitest'
describe('toolchain', () => {
  it('runs', () => { expect(1 + 1).toBe(2) })
})
```
Run: `npm test`
Expected: PASS（1 个测试通过）

- [ ] **Step 5: 提交**

```bash
git add -A
git commit -m "chore: scaffold Vite + React + Vitest"
```

---

### Task 2: 定义选项常量

**Files:**
- Create: `src/constants/options.js`
- Test: `src/constants/__tests__/options.test.js`

- [ ] **Step 1: 写失败测试**

`src/constants/__tests__/options.test.js`:
```js
import { describe, it, expect } from 'vitest'
import { MOODS, TASTES, NUTRITION, CUISINES, MAIN_INGREDIENTS, CALORIE_LEVELS, SEASONS } from '../options'

describe('options', () => {
  it('exposes expected enum sizes', () => {
    expect(MOODS).toHaveLength(6)
    expect(TASTES).toHaveLength(6)
    expect(NUTRITION).toHaveLength(4)
    expect(CUISINES).toHaveLength(6)
    expect(MAIN_INGREDIENTS).toHaveLength(7)
    expect(CALORIE_LEVELS).toEqual(['low', 'med', 'high'])
    expect(SEASONS).toEqual(['Spring', 'Summer', 'Autumn', 'Winter'])
  })
  it('has display emoji map for moods', async () => {
    const { MOOD_EMOJI } = await import('../options')
    expect(MOOD_EMOJI.Tired).toBe('😴')
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- options`
Expected: FAIL（找不到模块 `../options`）

- [ ] **Step 3: 实现常量**

`src/constants/options.js`:
```js
export const MOODS = ['Tired', 'Cozy', 'Happy', 'Stressed', 'Romantic', 'Craving']
export const TASTES = ['Light', 'Spicy', 'Sweet', 'Rich', 'Sour', 'Savory']
export const NUTRITION = ['Warming', 'Protein', 'Low cal', 'Iron+']
export const CUISINES = ['Chinese', 'Japanese', 'Italian', 'Thai', 'Korean', 'Western']
export const MAIN_INGREDIENTS = ['Chicken', 'Beef', 'Fish', 'Seafood', 'Tofu/Egg', 'Veggie', 'Noodles/Rice']
export const CALORIE_LEVELS = ['low', 'med', 'high']
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter']

export const MOOD_EMOJI = { Tired: '😴', Cozy: '🧸', Happy: '😄', Stressed: '😣', Romantic: '🥰', Craving: '🤤' }
export const TASTE_EMOJI = { Light: '🥬', Spicy: '🌶', Sweet: '🍰', Rich: '🧀', Sour: '🍋', Savory: '🧂' }
export const NUTRITION_EMOJI = { Warming: '♨️', Protein: '💪', 'Low cal': '🥗', 'Iron+': '🩸' }
export const CUISINE_EMOJI = { Chinese: '🥢', Japanese: '🍣', Italian: '🍝', Thai: '🌯', Korean: '🍲', Western: '🥖' }
export const MAIN_EMOJI = { Chicken: '🐔', Beef: '🥩', Fish: '🐟', Seafood: '🍤', 'Tofu/Egg': '🥚', Veggie: '🥦', 'Noodles/Rice': '🍜' }
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- options`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/constants
git commit -m "feat: add option constants and emoji maps"
```

---

## Phase 1 — 核心逻辑（纯函数，TDD）

### Task 3: 季节判定 `season.js`

**Files:**
- Create: `src/lib/season.js`
- Test: `src/lib/__tests__/season.test.js`

- [ ] **Step 1: 写失败测试**

`src/lib/__tests__/season.test.js`:
```js
import { describe, it, expect } from 'vitest'
import { getSeason } from '../season'

describe('getSeason (northern hemisphere by month)', () => {
  it('maps months to seasons', () => {
    expect(getSeason(new Date('2026-03-15'))).toBe('Spring')
    expect(getSeason(new Date('2026-06-14'))).toBe('Summer')
    expect(getSeason(new Date('2026-10-01'))).toBe('Autumn')
    expect(getSeason(new Date('2026-01-05'))).toBe('Winter')
    expect(getSeason(new Date('2026-12-31'))).toBe('Winter')
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- season`
Expected: FAIL（找不到 `../season`）

- [ ] **Step 3: 实现**

`src/lib/season.js`:
```js
// 北半球按月份：3-5 春，6-8 夏，9-11 秋，12/1/2 冬
export function getSeason(date = new Date()) {
  const m = date.getMonth() + 1
  if (m >= 3 && m <= 5) return 'Spring'
  if (m >= 6 && m <= 8) return 'Summer'
  if (m >= 9 && m <= 11) return 'Autumn'
  return 'Winter'
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- season`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/lib/season.js src/lib/__tests__/season.test.js
git commit -m "feat: add season detection"
```

---

### Task 4: 推荐评分 `scoring.js`

**Files:**
- Create: `src/lib/scoring.js`
- Test: `src/lib/__tests__/scoring.test.js`

- [ ] **Step 1: 写失败测试**

`src/lib/__tests__/scoring.test.js`:
```js
import { describe, it, expect } from 'vitest'
import { scoreRecipe, recommend } from '../scoring'

const r = (over) => ({
  id: 'x', name: 'X', cuisine: 'Japanese', mainIngredient: 'Fish', timeMin: 20,
  calorieLevel: 'med', moodTags: [], tasteTags: [], nutritionTags: [], seasonTags: [],
  ingredients: [], steps: [], ...over,
})
const emptyFilters = { moods: [], tastes: [], nutrition: [], cuisine: null, mainIngredient: null }

describe('scoreRecipe', () => {
  it('adds +3 per taste and +3 per mood hit', () => {
    const recipe = r({ tasteTags: ['Light'], moodTags: ['Tired'] })
    const f = { ...emptyFilters, tastes: ['Light'], moods: ['Tired'] }
    expect(scoreRecipe(recipe, f, 'Summer', [])).toBe(6)
  })
  it('adds +2 per nutrition, +2 cuisine, +2 main', () => {
    const recipe = r({ nutritionTags: ['Protein'], cuisine: 'Japanese', mainIngredient: 'Fish' })
    const f = { ...emptyFilters, nutrition: ['Protein'], cuisine: 'Japanese', mainIngredient: 'Fish' }
    expect(scoreRecipe(recipe, f, 'Summer', [])).toBe(6)
  })
  it('adds +1 when in season', () => {
    const recipe = r({ seasonTags: ['Autumn'] })
    expect(scoreRecipe(recipe, emptyFilters, 'Autumn', [])).toBe(1)
  })
  it('subtracts 2 when recently in history', () => {
    const recipe = r({ id: 'recent' })
    expect(scoreRecipe(recipe, emptyFilters, 'Summer', ['recent'])).toBe(-2)
  })
})

describe('recommend', () => {
  const recipes = [
    r({ id: 'a', tasteTags: ['Light'] }),
    r({ id: 'b', tasteTags: ['Spicy'] }),
    r({ id: 'c', tasteTags: ['Light'], moodTags: ['Tired'] }),
    r({ id: 'd' }),
  ]
  it('returns top 3 sorted by score desc', () => {
    const f = { ...emptyFilters, tastes: ['Light'], moods: ['Tired'] }
    const out = recommend(recipes, f, [], 'Summer')
    expect(out).toHaveLength(3)
    expect(out[0].id).toBe('c') // 3+3
    expect(out[1].id).toBe('a') // 3
  })
  it('with no filters returns in-season-biased set of size up to 3', () => {
    const out = recommend(recipes, emptyFilters, [], 'Summer')
    expect(out.length).toBeLessThanOrEqual(3)
  })
  it('never returns more than the available recipes', () => {
    const out = recommend([r({ id: 'only' })], emptyFilters, [], 'Summer')
    expect(out).toHaveLength(1)
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- scoring`
Expected: FAIL（找不到 `../scoring`）

- [ ] **Step 3: 实现**

`src/lib/scoring.js`:
```js
const countHits = (selected, tags) => selected.reduce((n, s) => n + (tags.includes(s) ? 1 : 0), 0)

export function scoreRecipe(recipe, filters, season, history) {
  let score = 0
  score += countHits(filters.tastes, recipe.tasteTags) * 3
  score += countHits(filters.moods, recipe.moodTags) * 3
  score += countHits(filters.nutrition, recipe.nutritionTags) * 2
  if (filters.cuisine && recipe.cuisine === filters.cuisine) score += 2
  if (filters.mainIngredient && recipe.mainIngredient === filters.mainIngredient) score += 2
  if (recipe.seasonTags.includes(season)) score += 1
  if (history.includes(recipe.id)) score -= 2
  return score
}

export function recommend(recipes, filters, history, season, limit = 3) {
  return recipes
    .map((recipe) => ({ recipe, score: scoreRecipe(recipe, filters, season, history) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.recipe)
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- scoring`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/lib/scoring.js src/lib/__tests__/scoring.test.js
git commit -m "feat: add tag-based recommendation scoring"
```

---

### Task 5: 本地存储 `storage.js`

**Files:**
- Create: `src/lib/storage.js`
- Test: `src/lib/__tests__/storage.test.js`

- [ ] **Step 1: 写失败测试**

`src/lib/__tests__/storage.test.js`:
```js
import { describe, it, expect, beforeEach } from 'vitest'
import {
  loadCustomRecipes, saveCustomRecipe, loadHistory, addToHistory,
  exportData, importData, HISTORY_LIMIT,
} from '../storage'

beforeEach(() => localStorage.clear())

const recipe = { id: 'my-dish', name: 'My Dish' }

describe('custom recipes', () => {
  it('starts empty', () => { expect(loadCustomRecipes()).toEqual([]) })
  it('saves and reloads a recipe', () => {
    saveCustomRecipe(recipe)
    expect(loadCustomRecipes()).toEqual([recipe])
  })
  it('replaces by id instead of duplicating', () => {
    saveCustomRecipe(recipe)
    saveCustomRecipe({ ...recipe, name: 'Renamed' })
    const all = loadCustomRecipes()
    expect(all).toHaveLength(1)
    expect(all[0].name).toBe('Renamed')
  })
})

describe('history', () => {
  it('prepends most recent and caps at HISTORY_LIMIT, dedupes', () => {
    for (let i = 0; i < HISTORY_LIMIT + 3; i++) addToHistory('id' + i)
    const h = loadHistory()
    expect(h).toHaveLength(HISTORY_LIMIT)
    expect(h[0]).toBe('id' + (HISTORY_LIMIT + 2))
    addToHistory(h[1])
    expect(loadHistory()[0]).toBe(h[1])
    expect(loadHistory().filter((x) => x === h[1])).toHaveLength(1)
  })
})

describe('export / import', () => {
  it('round-trips custom recipes and history', () => {
    saveCustomRecipe(recipe)
    addToHistory('my-dish')
    const dump = exportData()
    localStorage.clear()
    importData(dump)
    expect(loadCustomRecipes()).toEqual([recipe])
    expect(loadHistory()).toEqual(['my-dish'])
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- storage`
Expected: FAIL（找不到 `../storage`）

- [ ] **Step 3: 实现**

`src/lib/storage.js`:
```js
const RECIPES_KEY = 'cmp.customRecipes'
const HISTORY_KEY = 'cmp.history'
export const HISTORY_LIMIT = 7

const read = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback }
  catch { return fallback }
}
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true }
  catch { return false }
}

export function loadCustomRecipes() { return read(RECIPES_KEY, []) }

export function saveCustomRecipe(recipe) {
  const all = loadCustomRecipes().filter((r) => r.id !== recipe.id)
  all.push(recipe)
  write(RECIPES_KEY, all)
  return all
}

export function loadHistory() { return read(HISTORY_KEY, []) }

export function addToHistory(id) {
  const next = [id, ...loadHistory().filter((x) => x !== id)].slice(0, HISTORY_LIMIT)
  write(HISTORY_KEY, next)
  return next
}

export function exportData() {
  return JSON.stringify({ customRecipes: loadCustomRecipes(), history: loadHistory() })
}

export function importData(json) {
  const data = typeof json === 'string' ? JSON.parse(json) : json
  if (Array.isArray(data.customRecipes)) write(RECIPES_KEY, data.customRecipes)
  if (Array.isArray(data.history)) write(HISTORY_KEY, data.history)
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- storage`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/lib/storage.js src/lib/__tests__/storage.test.js
git commit -m "feat: add localStorage for custom recipes and history"
```

---

### Task 6: 合并库 `recipes.js`

**Files:**
- Create: `src/lib/recipes.js`
- Test: `src/lib/__tests__/recipes.test.js`

> 本任务先用一个最小占位 `data/recipes.json`（内容 `[]`）让代码可导入；Task 8 填满 100 道。

- [ ] **Step 1: 建占位数据文件**

`src/data/recipes.json`:
```json
[]
```

- [ ] **Step 2: 写失败测试**

`src/lib/__tests__/recipes.test.js`:
```js
import { describe, it, expect, beforeEach, vi } from 'vitest'

vi.mock('../../data/recipes.json', () => ({
  default: [{ id: 'builtin-1', name: 'Builtin One' }],
}))

import { getAllRecipes, getRecipeById } from '../recipes'

beforeEach(() => localStorage.clear())

describe('getAllRecipes', () => {
  it('returns builtin recipes when no custom', () => {
    const all = getAllRecipes()
    expect(all.map((r) => r.id)).toContain('builtin-1')
  })
  it('merges custom recipes from storage', () => {
    localStorage.setItem('cmp.customRecipes', JSON.stringify([{ id: 'c1', name: 'Custom' }]))
    expect(getAllRecipes().map((r) => r.id)).toEqual(expect.arrayContaining(['builtin-1', 'c1']))
  })
})

describe('getRecipeById', () => {
  it('finds by id', () => {
    expect(getRecipeById('builtin-1').name).toBe('Builtin One')
  })
  it('returns undefined for unknown id', () => {
    expect(getRecipeById('nope')).toBeUndefined()
  })
})
```

- [ ] **Step 3: 运行确认失败**

Run: `npm test -- recipes.test`
Expected: FAIL（找不到 `../recipes`）

- [ ] **Step 4: 实现**

`src/lib/recipes.js`:
```js
import builtin from '../data/recipes.json'
import { loadCustomRecipes } from './storage'

export function getAllRecipes() {
  return [...builtin, ...loadCustomRecipes()]
}

export function getRecipeById(id, all = getAllRecipes()) {
  return all.find((r) => r.id === id)
}
```

- [ ] **Step 5: 运行确认通过**

Run: `npm test -- recipes.test`
Expected: PASS

- [ ] **Step 6: 提交**

```bash
git add src/lib/recipes.js src/lib/__tests__/recipes.test.js src/data/recipes.json
git commit -m "feat: add builtin+custom recipe merge"
```

---

### Task 7: 分享编解码 `share.js`

**Files:**
- Create: `src/lib/share.js`
- Test: `src/lib/__tests__/share.test.js`

- [ ] **Step 1: 写失败测试**

`src/lib/__tests__/share.test.js`:
```js
import { describe, it, expect } from 'vitest'
import { encodeRecipeLink, decodeFromSearch } from '../share'

const builtin = { id: 'miso-soup', name: 'Miso Soup', steps: ['a'] }
const custom = { id: 'my-dish', name: 'My Dish', steps: ['x'] }
const builtinIds = new Set(['miso-soup'])
const lookup = (id) => (id === 'miso-soup' ? builtin : undefined)

describe('encodeRecipeLink', () => {
  it('uses ?id= for builtin recipes', () => {
    const url = encodeRecipeLink(builtin, builtinIds, 'https://app.test/')
    expect(url).toBe('https://app.test/?id=miso-soup')
  })
  it('uses ?data=base64 for custom recipes', () => {
    const url = encodeRecipeLink(custom, builtinIds, 'https://app.test/')
    expect(url).toMatch(/^https:\/\/app\.test\/\?data=/)
  })
})

describe('decodeFromSearch', () => {
  it('decodes builtin by id via lookup', () => {
    expect(decodeFromSearch('?id=miso-soup', lookup).name).toBe('Miso Soup')
  })
  it('decodes custom from data payload', () => {
    const url = encodeRecipeLink(custom, builtinIds, 'https://app.test/')
    const search = url.slice(url.indexOf('?'))
    expect(decodeFromSearch(search, lookup).name).toBe('My Dish')
  })
  it('returns null when nothing present or id unknown', () => {
    expect(decodeFromSearch('', lookup)).toBeNull()
    expect(decodeFromSearch('?id=ghost', lookup)).toBeNull()
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- share`
Expected: FAIL（找不到 `../share`）

- [ ] **Step 3: 实现**

`src/lib/share.js`（用 UTF-8 安全的 base64）:
```js
const toB64 = (obj) => {
  const json = JSON.stringify(obj)
  const bytes = new TextEncoder().encode(json)
  let bin = ''
  bytes.forEach((b) => { bin += String.fromCharCode(b) })
  return btoa(bin)
}
const fromB64 = (b64) => {
  const bin = atob(b64)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes))
}

export function encodeRecipeLink(recipe, builtinIds, base) {
  const origin = base ?? (window.location.origin + window.location.pathname)
  if (builtinIds.has(recipe.id)) return `${origin}?id=${encodeURIComponent(recipe.id)}`
  return `${origin}?data=${encodeURIComponent(toB64(recipe))}`
}

export function decodeFromSearch(search, lookup) {
  const params = new URLSearchParams(search)
  const id = params.get('id')
  if (id) return lookup(id) ?? null
  const data = params.get('data')
  if (data) { try { return fromB64(decodeURIComponent(data)) } catch { return null } }
  return null
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- share`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/lib/share.js src/lib/__tests__/share.test.js
git commit -m "feat: add recipe share link encode/decode"
```

---

## Phase 2 — 菜库数据

### Task 8: 内置 100 道菜 + 数据校验测试

**Files:**
- Modify: `src/data/recipes.json`（从 `[]` 扩充到 100 道）
- Test: `src/data/__tests__/recipes-data.test.js`

> **完成定义由校验测试给出**：测试通过即数据合格。先写测试，再按 schema 与覆盖要求把 `recipes.json` 填到 100 道。下方给出 6 条完整范例确立写法；其余按相同形状编写（菜名、食材、步骤为真实可做的家常菜，标签如实标注，`photoUrl` 用稳定的 Unsplash 直链 `https://images.unsplash.com/photo-XXXX?w=500&q=70`，`emoji` 选贴合的食物 emoji）。

- [ ] **Step 1: 写校验测试**

`src/data/__tests__/recipes-data.test.js`:
```js
import { describe, it, expect } from 'vitest'
import recipes from '../recipes.json'
import {
  MOODS, TASTES, NUTRITION, CUISINES, MAIN_INGREDIENTS, CALORIE_LEVELS, SEASONS,
} from '../../constants/options'

const subsetOf = (arr, allowed) => arr.every((x) => allowed.includes(x))

describe('builtin recipe data', () => {
  it('has at least 100 recipes', () => {
    expect(recipes.length).toBeGreaterThanOrEqual(100)
  })
  it('every recipe has unique kebab-case id', () => {
    const ids = recipes.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    ids.forEach((id) => expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/))
  })
  it('every recipe matches the schema with valid enum values', () => {
    recipes.forEach((r) => {
      expect(typeof r.name).toBe('string')
      expect(r.name.length).toBeGreaterThan(0)
      expect(typeof r.photoUrl).toBe('string')
      expect(typeof r.emoji).toBe('string')
      expect(CUISINES).toContain(r.cuisine)
      expect(MAIN_INGREDIENTS).toContain(r.mainIngredient)
      expect(typeof r.timeMin).toBe('number')
      expect(CALORIE_LEVELS).toContain(r.calorieLevel)
      expect(subsetOf(r.moodTags, MOODS)).toBe(true)
      expect(subsetOf(r.tasteTags, TASTES)).toBe(true)
      expect(subsetOf(r.nutritionTags, NUTRITION)).toBe(true)
      expect(subsetOf(r.seasonTags, SEASONS)).toBe(true)
      expect(r.ingredients.length).toBeGreaterThan(0)
      expect(r.steps.length).toBeGreaterThan(0)
    })
  })
  it('covers every cuisine and main ingredient at least 3 times', () => {
    const count = (key, val) => recipes.filter((r) => r[key] === val).length
    CUISINES.forEach((c) => expect(count('cuisine', c)).toBeGreaterThanOrEqual(3))
    MAIN_INGREDIENTS.forEach((m) => expect(count('mainIngredient', m)).toBeGreaterThanOrEqual(3))
  })
  it('every taste and mood tag appears on at least 3 recipes', () => {
    const tagCount = (key, val) => recipes.filter((r) => r[key].includes(val)).length
    TASTES.forEach((t) => expect(tagCount('tasteTags', t)).toBeGreaterThanOrEqual(3))
    MOODS.forEach((m) => expect(tagCount('moodTags', m)).toBeGreaterThanOrEqual(3))
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- recipes-data`
Expected: FAIL（当前 `recipes.json` 为 `[]`，数量与覆盖断言失败）

- [ ] **Step 3: 写入 6 条范例确立写法**

`src/data/recipes.json`（先放入这 6 条，再继续扩充）:
```json
[
  {
    "id": "miso-salmon-soup", "name": "Miso Salmon Soup",
    "photoUrl": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&q=70",
    "emoji": "🍲", "cuisine": "Japanese", "mainIngredient": "Fish", "timeMin": 25, "calorieLevel": "med",
    "moodTags": ["Tired", "Cozy"], "tasteTags": ["Light", "Savory"],
    "nutritionTags": ["Warming", "Protein"], "seasonTags": ["Autumn", "Winter"],
    "ingredients": ["Salmon", "Miso paste", "Tofu", "Scallion", "Dashi stock"],
    "steps": ["Heat dashi stock until simmering.", "Whisk in miso paste.", "Add cubed tofu and salmon; simmer 6 min.", "Top with scallion and serve."]
  },
  {
    "id": "ginger-chicken-congee", "name": "Ginger Chicken Congee",
    "photoUrl": "https://images.unsplash.com/photo-1516684669134-de6f7c473a2a?w=500&q=70",
    "emoji": "🥣", "cuisine": "Chinese", "mainIngredient": "Chicken", "timeMin": 40, "calorieLevel": "low",
    "moodTags": ["Tired", "Cozy", "Stressed"], "tasteTags": ["Light", "Savory"],
    "nutritionTags": ["Warming", "Low cal"], "seasonTags": ["Autumn", "Winter"],
    "ingredients": ["Rice", "Chicken thigh", "Ginger", "Scallion", "White pepper"],
    "steps": ["Simmer rice with lots of water 30 min, stirring.", "Add shredded chicken and ginger.", "Cook 10 min until creamy.", "Season and garnish with scallion."]
  },
  {
    "id": "sesame-tofu-bowl", "name": "Sesame Tofu Bowl",
    "photoUrl": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500&q=70",
    "emoji": "🥗", "cuisine": "Japanese", "mainIngredient": "Tofu/Egg", "timeMin": 20, "calorieLevel": "low",
    "moodTags": ["Happy", "Craving"], "tasteTags": ["Light", "Savory"],
    "nutritionTags": ["Protein", "Low cal"], "seasonTags": ["Spring", "Summer"],
    "ingredients": ["Firm tofu", "Brown rice", "Edamame", "Sesame dressing", "Cucumber"],
    "steps": ["Cook rice and cool slightly.", "Pan-fry tofu cubes until golden.", "Assemble bowl with edamame and cucumber.", "Drizzle sesame dressing."]
  },
  {
    "id": "spicy-beef-noodles", "name": "Spicy Beef Noodles",
    "photoUrl": "https://images.unsplash.com/photo-1552611052-33e04de081de?w=500&q=70",
    "emoji": "🍜", "cuisine": "Chinese", "mainIngredient": "Noodles/Rice", "timeMin": 35, "calorieLevel": "high",
    "moodTags": ["Craving", "Happy"], "tasteTags": ["Spicy", "Rich", "Savory"],
    "nutritionTags": ["Protein", "Iron+"], "seasonTags": ["Autumn", "Winter"],
    "ingredients": ["Wheat noodles", "Beef shank", "Chili bean paste", "Bok choy", "Star anise"],
    "steps": ["Braise beef with spices 1 hr (or use pre-cooked).", "Cook noodles al dente.", "Blanch bok choy.", "Assemble and ladle hot broth over."]
  },
  {
    "id": "lemon-garlic-shrimp-pasta", "name": "Lemon Garlic Shrimp Pasta",
    "photoUrl": "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=500&q=70",
    "emoji": "🍝", "cuisine": "Italian", "mainIngredient": "Seafood", "timeMin": 25, "calorieLevel": "med",
    "moodTags": ["Romantic", "Happy"], "tasteTags": ["Sour", "Rich", "Savory"],
    "nutritionTags": ["Protein"], "seasonTags": ["Spring", "Summer"],
    "ingredients": ["Spaghetti", "Shrimp", "Garlic", "Lemon", "Parsley"],
    "steps": ["Boil pasta until al dente.", "Saute garlic and shrimp in olive oil.", "Add lemon juice and zest.", "Toss with pasta and parsley."]
  },
  {
    "id": "thai-basil-chicken", "name": "Thai Basil Chicken",
    "photoUrl": "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=500&q=70",
    "emoji": "🌶", "cuisine": "Thai", "mainIngredient": "Chicken", "timeMin": 20, "calorieLevel": "med",
    "moodTags": ["Craving", "Happy"], "tasteTags": ["Spicy", "Savory"],
    "nutritionTags": ["Protein"], "seasonTags": ["Summer"],
    "ingredients": ["Chicken mince", "Thai basil", "Bird's eye chili", "Garlic", "Jasmine rice"],
    "steps": ["Fry garlic and chili.", "Add chicken mince; stir-fry.", "Season with soy and fish sauce.", "Fold in basil; serve over rice."]
  }
]
```

- [ ] **Step 4: 扩充到 100 道并满足覆盖**

继续向数组追加菜品，直到 `recipes.json` ≥ 100 条，且满足校验测试的覆盖要求：
- 每个 `cuisine`（6 种）各 ≥ 3 道；每个 `mainIngredient`（7 种）各 ≥ 3 道。
- 每个 `taste`（6 种）、`mood`（6 种）标签各出现在 ≥ 3 道菜上。
- `nutritionTags`、`seasonTags` 至少各覆盖到全部取值（建议均衡分布）。
- 全部使用真实可做的家常菜，`id` 用 kebab-case 且唯一。

每写约 20 道运行一次校验，逐步收敛。

- [ ] **Step 5: 运行确认通过**

Run: `npm test -- recipes-data`
Expected: PASS（数量 ≥100、schema、覆盖全部通过）

- [ ] **Step 6: 提交**

```bash
git add src/data/recipes.json src/data/__tests__/recipes-data.test.js
git commit -m "feat: add 100 builtin recipes with data validation"
```

---

## Phase 3 — UI 组件

### Task 9: 图片回退组件 `DishImage`

**Files:**
- Create: `src/components/DishImage.jsx`
- Test: `src/components/__tests__/DishImage.test.jsx`

- [ ] **Step 1: 写失败测试**

`src/components/__tests__/DishImage.test.jsx`:
```jsx
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import DishImage from '../DishImage'

describe('DishImage', () => {
  it('renders an img with the photo url', () => {
    render(<DishImage photoUrl="https://x/y.jpg" emoji="🍲" name="Soup" />)
    expect(screen.getByRole('img', { name: 'Soup' })).toHaveAttribute('src', 'https://x/y.jpg')
  })
  it('falls back to emoji when the image errors', () => {
    render(<DishImage photoUrl="https://broken" emoji="🍲" name="Soup" />)
    fireEvent.error(screen.getByRole('img', { name: 'Soup' }))
    expect(screen.getByText('🍲')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- DishImage`
Expected: FAIL（找不到 `../DishImage`）

- [ ] **Step 3: 实现**

`src/components/DishImage.jsx`:
```jsx
import { useState } from 'react'

export default function DishImage({ photoUrl, emoji, name, className = '' }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`dish-image ${className}`}>
      {failed || !photoUrl ? (
        <span className="dish-image__emoji" role="img" aria-label={name}>{emoji}</span>
      ) : (
        <img src={photoUrl} alt={name} onError={() => setFailed(true)} />
      )}
    </div>
  )
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- DishImage`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/components/DishImage.jsx src/components/__tests__/DishImage.test.jsx
git commit -m "feat: add DishImage with emoji fallback"
```

---

### Task 10: 多选 pill 组件 `TagPills`

**Files:**
- Create: `src/components/TagPills.jsx`
- Test: `src/components/__tests__/TagPills.test.jsx`

- [ ] **Step 1: 写失败测试**

`src/components/__tests__/TagPills.test.jsx`:
```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import TagPills from '../TagPills'

describe('TagPills', () => {
  it('renders an option per value', () => {
    render(<TagPills options={['A', 'B']} selected={[]} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: /A/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /B/ })).toBeInTheDocument()
  })
  it('marks selected pills as pressed', () => {
    render(<TagPills options={['A', 'B']} selected={['A']} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: /A/ })).toHaveAttribute('aria-pressed', 'true')
  })
  it('toggles selection on click', () => {
    const onChange = vi.fn()
    render(<TagPills options={['A', 'B']} selected={['A']} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: /B/ }))
    expect(onChange).toHaveBeenCalledWith(['A', 'B'])
    fireEvent.click(screen.getByRole('button', { name: /A/ }))
    expect(onChange).toHaveBeenCalledWith([])
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- TagPills`
Expected: FAIL（找不到 `../TagPills`）

- [ ] **Step 3: 实现**

`src/components/TagPills.jsx`:
```jsx
export default function TagPills({ options, selected, onChange, emojiMap = {} }) {
  const toggle = (opt) =>
    onChange(selected.includes(opt) ? selected.filter((x) => x !== opt) : [...selected, opt])
  return (
    <div className="tag-pills">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          className={`pill ${selected.includes(opt) ? 'pill--on' : ''}`}
          aria-pressed={selected.includes(opt)}
          onClick={() => toggle(opt)}
        >
          {emojiMap[opt] ? `${emojiMap[opt]} ` : ''}{opt}
        </button>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- TagPills`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/components/TagPills.jsx src/components/__tests__/TagPills.test.jsx
git commit -m "feat: add TagPills multi-select component"
```

---

### Task 11: Home 选状态页

**Files:**
- Create: `src/components/Home.jsx`
- Test: `src/components/__tests__/Home.test.jsx`

- [ ] **Step 1: 写失败测试**

`src/components/__tests__/Home.test.jsx`:
```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Home from '../Home'

describe('Home', () => {
  it('renders greeting and the two dropdowns', () => {
    render(<Home onFind={() => {}} onBrowse={() => {}} />)
    expect(screen.getByText(/what's your vibe today/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/cuisine/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/main ingredient/i)).toBeInTheDocument()
  })
  it('calls onFind with chosen filters', () => {
    const onFind = vi.fn()
    render(<Home onFind={onFind} onBrowse={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Tired/ }))
    fireEvent.change(screen.getByLabelText(/cuisine/i), { target: { value: 'Japanese' } })
    fireEvent.click(screen.getByRole('button', { name: /Find my dish/i }))
    expect(onFind).toHaveBeenCalledWith(expect.objectContaining({
      moods: ['Tired'], cuisine: 'Japanese', mainIngredient: null,
    }))
  })
  it('calls onBrowse when browsing', () => {
    const onBrowse = vi.fn()
    render(<Home onFind={() => {}} onBrowse={onBrowse} />)
    fireEvent.click(screen.getByRole('button', { name: /Browse full menu/i }))
    expect(onBrowse).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- Home`
Expected: FAIL（找不到 `../Home`）

- [ ] **Step 3: 实现**

`src/components/Home.jsx`:
```jsx
import { useState } from 'react'
import TagPills from './TagPills'
import {
  MOODS, TASTES, NUTRITION, CUISINES, MAIN_INGREDIENTS,
  MOOD_EMOJI, TASTE_EMOJI, NUTRITION_EMOJI, CUISINE_EMOJI, MAIN_EMOJI,
} from '../constants/options'

export default function Home({ onFind, onBrowse }) {
  const [moods, setMoods] = useState([])
  const [tastes, setTastes] = useState([])
  const [nutrition, setNutrition] = useState([])
  const [cuisine, setCuisine] = useState('')
  const [mainIngredient, setMainIngredient] = useState('')

  const find = () =>
    onFind({ moods, tastes, nutrition, cuisine: cuisine || null, mainIngredient: mainIngredient || null })

  return (
    <div className="screen home">
      <p className="greeting">Hey Coraline 💕 what's your vibe today?</p>

      <label className="group-label">🎀 Mood</label>
      <TagPills options={MOODS} selected={moods} onChange={setMoods} emojiMap={MOOD_EMOJI} />

      <label className="group-label">👅 Taste</label>
      <TagPills options={TASTES} selected={tastes} onChange={setTastes} emojiMap={TASTE_EMOJI} />

      <label className="group-label">🥕 Nutrition</label>
      <TagPills options={NUTRITION} selected={nutrition} onChange={setNutrition} emojiMap={NUTRITION_EMOJI} />

      <label className="group-label" htmlFor="cuisine">🍱 Cuisine</label>
      <select id="cuisine" className="dropdown" value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
        <option value="">Surprise me ✨</option>
        {CUISINES.map((c) => <option key={c} value={c}>{CUISINE_EMOJI[c]} {c}</option>)}
      </select>

      <label className="group-label" htmlFor="main">🍗 Main ingredient</label>
      <select id="main" className="dropdown" value={mainIngredient} onChange={(e) => setMainIngredient(e.target.value)}>
        <option value="">Anything ✨</option>
        {MAIN_INGREDIENTS.map((m) => <option key={m} value={m}>{MAIN_EMOJI[m]} {m}</option>)}
      </select>

      <button type="button" className="cta" onClick={find}>✨ Find my dish</button>
      <button type="button" className="cta cta--ghost" onClick={onBrowse}>📖 Browse full menu</button>
    </div>
  )
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- Home`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/components/Home.jsx src/components/__tests__/Home.test.jsx
git commit -m "feat: add Home selection screen"
```

---

### Task 12: Results（Top 3）页

**Files:**
- Create: `src/components/Results.jsx`
- Test: `src/components/__tests__/Results.test.jsx`

- [ ] **Step 1: 写失败测试**

`src/components/__tests__/Results.test.jsx`:
```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Results from '../Results'

const recipes = [
  { id: 'a', name: 'Alpha', emoji: '🍲', photoUrl: '', tasteTags: ['Light'], nutritionTags: [], timeMin: 20 },
  { id: 'b', name: 'Beta', emoji: '🥣', photoUrl: '', tasteTags: [], nutritionTags: [], timeMin: 15 },
]

describe('Results', () => {
  it('renders each recommended dish name', () => {
    render(<Results recipes={recipes} onSelect={() => {}} onSurprise={() => {}} onBack={() => {}} />)
    expect(screen.getByText('Alpha')).toBeInTheDocument()
    expect(screen.getByText('Beta')).toBeInTheDocument()
  })
  it('shows an empty hint when no matches', () => {
    render(<Results recipes={[]} onSelect={() => {}} onSurprise={() => {}} onBack={() => {}} />)
    expect(screen.getByText(/Nothing matches today/i)).toBeInTheDocument()
  })
  it('selects a dish on click', () => {
    const onSelect = vi.fn()
    render(<Results recipes={recipes} onSelect={onSelect} onSurprise={() => {}} onBack={() => {}} />)
    fireEvent.click(screen.getByText('Alpha'))
    expect(onSelect).toHaveBeenCalledWith(recipes[0])
  })
  it('fires surprise me', () => {
    const onSurprise = vi.fn()
    render(<Results recipes={recipes} onSelect={() => {}} onSurprise={onSurprise} onBack={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Surprise me/i }))
    expect(onSurprise).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- Results`
Expected: FAIL（找不到 `../Results`）

- [ ] **Step 3: 实现**

`src/components/Results.jsx`:
```jsx
import DishImage from './DishImage'

export default function Results({ recipes, onSelect, onSurprise, onBack }) {
  if (recipes.length === 0) {
    return (
      <div className="screen results">
        <p className="empty-hint">Nothing matches today — try fewer filters or Surprise me ✨</p>
        <button type="button" className="cta cta--ghost" onClick={onBack}>← Back</button>
      </div>
    )
  }
  return (
    <div className="screen results">
      <h2 className="screen-title">Top picks for you 💕</h2>
      {recipes.map((r, i) => (
        <button key={r.id} type="button" className={`dish-card ${i === 0 ? 'dish-card--big' : ''}`} onClick={() => onSelect(r)}>
          <DishImage photoUrl={r.photoUrl} emoji={r.emoji} name={r.name} />
          <div className="dish-card__body">
            <span className="dish-card__name">{r.name}</span>
            <span className="dish-card__meta">⏱ {r.timeMin} min · {[...r.tasteTags, ...r.nutritionTags].join(' · ')}</span>
          </div>
        </button>
      ))}
      <button type="button" className="cta cta--ghost" onClick={onSurprise}>🎲 Surprise me</button>
      <button type="button" className="cta cta--ghost" onClick={onBack}>← Back</button>
    </div>
  )
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- Results`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/components/Results.jsx src/components/__tests__/Results.test.jsx
git commit -m "feat: add Results (top 3) screen"
```

---

### Task 13: RecipeDetail 页

**Files:**
- Create: `src/components/RecipeDetail.jsx`
- Test: `src/components/__tests__/RecipeDetail.test.jsx`

- [ ] **Step 1: 写失败测试**

`src/components/__tests__/RecipeDetail.test.jsx`:
```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import RecipeDetail from '../RecipeDetail'

const recipe = {
  id: 'a', name: 'Alpha', emoji: '🍲', photoUrl: '', timeMin: 25, calorieLevel: 'med',
  tasteTags: ['Light'], nutritionTags: ['Protein'],
  ingredients: ['Rice', 'Egg'], steps: ['Cook rice', 'Add egg'],
}

describe('RecipeDetail', () => {
  it('shows name, ingredients and steps', () => {
    render(<RecipeDetail recipe={recipe} onSend={() => {}} onBack={() => {}} />)
    expect(screen.getByText('Alpha')).toBeInTheDocument()
    expect(screen.getByText('Rice')).toBeInTheDocument()
    expect(screen.getByText(/Cook rice/)).toBeInTheDocument()
  })
  it('fires onSend', () => {
    const onSend = vi.fn()
    render(<RecipeDetail recipe={recipe} onSend={onSend} onBack={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Send to David/i }))
    expect(onSend).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- RecipeDetail`
Expected: FAIL（找不到 `../RecipeDetail`）

- [ ] **Step 3: 实现**

`src/components/RecipeDetail.jsx`:
```jsx
import DishImage from './DishImage'

export default function RecipeDetail({ recipe, onSend, onBack }) {
  return (
    <div className="screen detail">
      <DishImage photoUrl={recipe.photoUrl} emoji={recipe.emoji} name={recipe.name} className="detail__hero" />
      <h2 className="dish-card__name">{recipe.name}</h2>
      <p className="dish-card__meta">
        ⏱ {recipe.timeMin} min · {[...recipe.tasteTags, ...recipe.nutritionTags].join(' · ')} · {recipe.calorieLevel} cal
      </p>
      <h3 className="group-label">🛒 Ingredients</h3>
      <ul className="ingredients">{recipe.ingredients.map((i) => <li key={i}>{i}</li>)}</ul>
      <h3 className="group-label">👩‍🍳 Steps</h3>
      <ol className="steps">{recipe.steps.map((s, idx) => <li key={idx}>{s}</li>)}</ol>
      <button type="button" className="cta" onClick={() => onSend(recipe)}>💌 Send to David</button>
      <button type="button" className="cta cta--ghost" onClick={onBack}>← Back</button>
    </div>
  )
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- RecipeDetail`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/components/RecipeDetail.jsx src/components/__tests__/RecipeDetail.test.jsx
git commit -m "feat: add RecipeDetail screen"
```

---

### Task 14: 卡片图工具 `cardImage.js`

**Files:**
- Create: `src/lib/cardImage.js`
- Test: `src/lib/__tests__/cardImage.test.js`

- [ ] **Step 1: 写失败测试**

`src/lib/__tests__/cardImage.test.js`:
```js
import { describe, it, expect, vi } from 'vitest'

vi.mock('html-to-image', () => ({
  toPng: vi.fn().mockResolvedValue('data:image/png;base64,AAAA'),
}))

import { downloadCardImage } from '../cardImage'
import { toPng } from 'html-to-image'

describe('downloadCardImage', () => {
  it('renders the node to png and triggers a download', async () => {
    const click = vi.fn()
    const a = { click, set href(v) { this._href = v }, get href() { return this._href }, set download(v) { this._dl = v } }
    vi.spyOn(document, 'createElement').mockReturnValue(a)
    const node = document.createElement('div')
    await downloadCardImage(node, 'miso-soup')
    expect(toPng).toHaveBeenCalledWith(node, expect.any(Object))
    expect(a._href).toBe('data:image/png;base64,AAAA')
    expect(a._dl).toBe('miso-soup.png')
    expect(click).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- cardImage`
Expected: FAIL（找不到 `../cardImage`）

- [ ] **Step 3: 实现**

`src/lib/cardImage.js`:
```js
import { toPng } from 'html-to-image'

export async function downloadCardImage(node, filename) {
  const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true })
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = `${filename}.png`
  a.click()
  return dataUrl
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- cardImage`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/lib/cardImage.js src/lib/__tests__/cardImage.test.js
git commit -m "feat: add card image download helper"
```

---

### Task 15: CardForDavid 页（卡片 + 保存图 + 复制链接）

**Files:**
- Create: `src/components/CardForDavid.jsx`
- Test: `src/components/__tests__/CardForDavid.test.jsx`

- [ ] **Step 1: 写失败测试**

`src/components/__tests__/CardForDavid.test.jsx`:
```jsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

vi.mock('../../lib/cardImage', () => ({ downloadCardImage: vi.fn().mockResolvedValue('data:...') }))
import { downloadCardImage } from '../../lib/cardImage'
import CardForDavid from '../CardForDavid'

const recipe = {
  id: 'miso-soup', name: 'Miso Soup', emoji: '🍲', photoUrl: '', timeMin: 25,
  tasteTags: ['Light'], nutritionTags: ['Protein'], ingredients: ['Miso'], steps: ['Boil'],
}

beforeEach(() => {
  Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue() } })
})

describe('CardForDavid', () => {
  it('renders the love card with the dish name', () => {
    render(<CardForDavid recipe={recipe} builtinIds={new Set(['miso-soup'])} onBack={() => {}} />)
    expect(screen.getByText(/CORALINE WOULD LIKE/i)).toBeInTheDocument()
    expect(screen.getByText('Miso Soup')).toBeInTheDocument()
  })
  it('saves an image on click', async () => {
    render(<CardForDavid recipe={recipe} builtinIds={new Set(['miso-soup'])} onBack={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Save image/i }))
    await waitFor(() => expect(downloadCardImage).toHaveBeenCalled())
  })
  it('copies a link for David', async () => {
    render(<CardForDavid recipe={recipe} builtinIds={new Set(['miso-soup'])} onBack={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Copy link/i }))
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining('?id=miso-soup')))
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- CardForDavid`
Expected: FAIL（找不到 `../CardForDavid`）

- [ ] **Step 3: 实现**

`src/components/CardForDavid.jsx`:
```jsx
import { useRef, useState } from 'react'
import DishImage from './DishImage'
import { downloadCardImage } from '../lib/cardImage'
import { encodeRecipeLink } from '../lib/share'

export default function CardForDavid({ recipe, builtinIds, onBack }) {
  const cardRef = useRef(null)
  const [copied, setCopied] = useState(false)

  const save = () => downloadCardImage(cardRef.current, recipe.id)
  const copyLink = async () => {
    const url = encodeRecipeLink(recipe, builtinIds)
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="screen card-screen">
      <div className="love-card" ref={cardRef}>
        <div className="love-card__header">💕 CORALINE WOULD LIKE… 💕</div>
        <DishImage photoUrl={recipe.photoUrl} emoji={recipe.emoji} name={recipe.name} className="love-card__hero" />
        <div className="love-card__body">
          <div className="love-card__name">{recipe.name}</div>
          <div className="dish-card__meta">⏱ {recipe.timeMin} min · {[...recipe.tasteTags, ...recipe.nutritionTags].join(' · ')}</div>
          <div className="love-card__section"><b>🛒</b> {recipe.ingredients.join(', ')}</div>
          <ol className="love-card__steps">{recipe.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          <div className="love-card__love">"Made with love, cook with love 💕"</div>
        </div>
      </div>
      <button type="button" className="cta" onClick={save}>⬇ Save image</button>
      <button type="button" className="cta cta--ghost" onClick={copyLink}>{copied ? '✓ Copied!' : '🔗 Copy link for David'}</button>
      <button type="button" className="cta cta--ghost" onClick={onBack}>← Back</button>
    </div>
  )
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- CardForDavid`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/components/CardForDavid.jsx src/components/__tests__/CardForDavid.test.jsx
git commit -m "feat: add CardForDavid with save image and copy link"
```

---

### Task 16: DavidView 只读页

**Files:**
- Create: `src/components/DavidView.jsx`
- Test: `src/components/__tests__/DavidView.test.jsx`

- [ ] **Step 1: 写失败测试**

`src/components/__tests__/DavidView.test.jsx`:
```jsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import DavidView from '../DavidView'

const recipe = {
  id: 'a', name: 'Alpha', emoji: '🍲', photoUrl: '', timeMin: 25,
  tasteTags: ['Light'], nutritionTags: [], ingredients: ['Rice'], steps: ['Cook'],
}

describe('DavidView', () => {
  it('shows the recipe read-only with a sweet header', () => {
    render(<DavidView recipe={recipe} />)
    expect(screen.getByText(/Coraline would like you to make/i)).toBeInTheDocument()
    expect(screen.getByText('Alpha')).toBeInTheDocument()
    expect(screen.getByText('Rice')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Send to David/i })).not.toBeInTheDocument()
  })
  it('shows a friendly error when recipe is missing', () => {
    render(<DavidView recipe={null} />)
    expect(screen.getByText(/couldn't load this recipe/i)).toBeInTheDocument()
  })
}) 
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- DavidView`
Expected: FAIL（找不到 `../DavidView`）

- [ ] **Step 3: 实现**

`src/components/DavidView.jsx`:
```jsx
import DishImage from './DishImage'

export default function DavidView({ recipe }) {
  if (!recipe) {
    return <div className="screen david"><p className="empty-hint">Oops — we couldn't load this recipe 💔</p></div>
  }
  return (
    <div className="screen david">
      <p className="greeting">👨‍🍳 Coraline would like you to make…</p>
      <DishImage photoUrl={recipe.photoUrl} emoji={recipe.emoji} name={recipe.name} className="detail__hero" />
      <h2 className="dish-card__name">{recipe.name}</h2>
      <p className="dish-card__meta">⏱ {recipe.timeMin} min · {[...recipe.tasteTags, ...recipe.nutritionTags].join(' · ')}</p>
      <h3 className="group-label">🛒 Ingredients</h3>
      <ul className="ingredients">{recipe.ingredients.map((i) => <li key={i}>{i}</li>)}</ul>
      <h3 className="group-label">👩‍🍳 Steps</h3>
      <ol className="steps">{recipe.steps.map((s, idx) => <li key={idx}>{s}</li>)}</ol>
      <p className="love-card__love">Made with love by Coraline 💕</p>
    </div>
  )
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- DavidView`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/components/DavidView.jsx src/components/__tests__/DavidView.test.jsx
git commit -m "feat: add David read-only recipe view"
```

---

### Task 17: Browse 浏览 + 筛选页

**Files:**
- Create: `src/components/Browse.jsx`
- Test: `src/components/__tests__/Browse.test.jsx`

- [ ] **Step 1: 写失败测试**

`src/components/__tests__/Browse.test.jsx`:
```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Browse from '../Browse'

const recipes = [
  { id: 'a', name: 'Sushi', emoji: '🍣', photoUrl: '', cuisine: 'Japanese', mainIngredient: 'Fish', tasteTags: [], nutritionTags: [], timeMin: 20 },
  { id: 'b', name: 'Pasta', emoji: '🍝', photoUrl: '', cuisine: 'Italian', mainIngredient: 'Noodles/Rice', tasteTags: [], nutritionTags: [], timeMin: 25 },
]

describe('Browse', () => {
  it('lists all recipes by default', () => {
    render(<Browse recipes={recipes} onSelect={() => {}} onAdd={() => {}} onBack={() => {}} />)
    expect(screen.getByText('Sushi')).toBeInTheDocument()
    expect(screen.getByText('Pasta')).toBeInTheDocument()
  })
  it('filters by cuisine dropdown', () => {
    render(<Browse recipes={recipes} onSelect={() => {}} onAdd={() => {}} onBack={() => {}} />)
    fireEvent.change(screen.getByLabelText(/filter cuisine/i), { target: { value: 'Italian' } })
    expect(screen.queryByText('Sushi')).not.toBeInTheDocument()
    expect(screen.getByText('Pasta')).toBeInTheDocument()
  })
  it('selects a recipe and opens add', () => {
    const onSelect = vi.fn(); const onAdd = vi.fn()
    render(<Browse recipes={recipes} onSelect={onSelect} onAdd={onAdd} onBack={() => {}} />)
    fireEvent.click(screen.getByText('Sushi'))
    expect(onSelect).toHaveBeenCalledWith(recipes[0])
    fireEvent.click(screen.getByRole('button', { name: /Add new recipe/i }))
    expect(onAdd).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- Browse`
Expected: FAIL（找不到 `../Browse`）

- [ ] **Step 3: 实现**

`src/components/Browse.jsx`:
```jsx
import { useState } from 'react'
import DishImage from './DishImage'
import { CUISINES, CUISINE_EMOJI } from '../constants/options'

export default function Browse({ recipes, onSelect, onAdd, onBack }) {
  const [cuisine, setCuisine] = useState('')
  const shown = cuisine ? recipes.filter((r) => r.cuisine === cuisine) : recipes
  return (
    <div className="screen browse">
      <div className="browse__bar">
        <button type="button" className="cta cta--ghost" onClick={onBack}>←</button>
        <label htmlFor="filter-cuisine" className="sr-only">Filter cuisine</label>
        <select id="filter-cuisine" className="dropdown" value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
          <option value="">All cuisines</option>
          {CUISINES.map((c) => <option key={c} value={c}>{CUISINE_EMOJI[c]} {c}</option>)}
        </select>
        <button type="button" className="cta" onClick={onAdd}>➕ Add new recipe</button>
      </div>
      <div className="browse__grid">
        {shown.map((r) => (
          <button key={r.id} type="button" className="dish-card" onClick={() => onSelect(r)}>
            <DishImage photoUrl={r.photoUrl} emoji={r.emoji} name={r.name} />
            <span className="dish-card__name">{r.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- Browse`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/components/Browse.jsx src/components/__tests__/Browse.test.jsx
git commit -m "feat: add Browse screen with cuisine filter"
```

---

### Task 18: AddRecipe 新增菜表单

**Files:**
- Create: `src/components/AddRecipe.jsx`
- Test: `src/components/__tests__/AddRecipe.test.jsx`

- [ ] **Step 1: 写失败测试**

`src/components/__tests__/AddRecipe.test.jsx`:
```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import AddRecipe from '../AddRecipe'

describe('AddRecipe', () => {
  it('submits a normalized recipe with a kebab-case id', () => {
    const onSave = vi.fn()
    render(<AddRecipe onSave={onSave} onBack={() => {}} />)
    fireEvent.change(screen.getByLabelText(/name/i), { target: { value: 'My Special Dish' } })
    fireEvent.change(screen.getByLabelText(/ingredients/i), { target: { value: 'Egg, Rice' } })
    fireEvent.change(screen.getByLabelText(/steps/i), { target: { value: 'Cook rice\nFry egg' } })
    fireEvent.click(screen.getByRole('button', { name: /Save recipe/i }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      id: 'my-special-dish', name: 'My Special Dish',
      ingredients: ['Egg', 'Rice'], steps: ['Cook rice', 'Fry egg'],
    }))
  })
  it('does not submit without a name', () => {
    const onSave = vi.fn()
    render(<AddRecipe onSave={onSave} onBack={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Save recipe/i }))
    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByText(/name is required/i)).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- AddRecipe`
Expected: FAIL（找不到 `../AddRecipe`）

- [ ] **Step 3: 实现**

`src/components/AddRecipe.jsx`:
```jsx
import { useState } from 'react'
import {
  CUISINES, MAIN_INGREDIENTS, CALORIE_LEVELS, MOODS, TASTES, NUTRITION, SEASONS,
} from '../constants/options'

const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

export default function AddRecipe({ onSave, onBack }) {
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🍽')
  const [photoUrl, setPhotoUrl] = useState('')
  const [cuisine, setCuisine] = useState(CUISINES[0])
  const [mainIngredient, setMainIngredient] = useState(MAIN_INGREDIENTS[0])
  const [timeMin, setTimeMin] = useState(20)
  const [calorieLevel, setCalorieLevel] = useState('med')
  const [moodTags, setMoodTags] = useState([])
  const [tasteTags, setTasteTags] = useState([])
  const [nutritionTags, setNutritionTags] = useState([])
  const [seasonTags, setSeasonTags] = useState([])
  const [ingredients, setIngredients] = useState('')
  const [steps, setSteps] = useState('')
  const [error, setError] = useState('')

  const toggle = (val, list, set) =>
    set(list.includes(val) ? list.filter((x) => x !== val) : [...list, val])

  const submit = (e) => {
    e.preventDefault()
    if (!name.trim()) { setError('Name is required'); return }
    onSave({
      id: slugify(name), name: name.trim(), emoji, photoUrl,
      cuisine, mainIngredient, timeMin: Number(timeMin), calorieLevel,
      moodTags, tasteTags, nutritionTags, seasonTags,
      ingredients: ingredients.split(',').map((s) => s.trim()).filter(Boolean),
      steps: steps.split('\n').map((s) => s.trim()).filter(Boolean),
    })
  }

  const checkboxes = (label, options, list, set) => (
    <fieldset><legend>{label}</legend>
      {options.map((o) => (
        <label key={o} className="check">
          <input type="checkbox" checked={list.includes(o)} onChange={() => toggle(o, list, set)} /> {o}
        </label>
      ))}
    </fieldset>
  )

  return (
    <form className="screen add" onSubmit={submit}>
      <h2 className="screen-title">➕ Add a new recipe</h2>
      <label>Name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label>Emoji<input value={emoji} onChange={(e) => setEmoji(e.target.value)} /></label>
      <label>Photo URL<input value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} /></label>
      <label>Cuisine<select value={cuisine} onChange={(e) => setCuisine(e.target.value)}>{CUISINES.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label>Main ingredient<select value={mainIngredient} onChange={(e) => setMainIngredient(e.target.value)}>{MAIN_INGREDIENTS.map((m) => <option key={m}>{m}</option>)}</select></label>
      <label>Time (min)<input type="number" value={timeMin} onChange={(e) => setTimeMin(e.target.value)} /></label>
      <label>Calorie level<select value={calorieLevel} onChange={(e) => setCalorieLevel(e.target.value)}>{CALORIE_LEVELS.map((c) => <option key={c}>{c}</option>)}</select></label>
      {checkboxes('Mood', MOODS, moodTags, setMoodTags)}
      {checkboxes('Taste', TASTES, tasteTags, setTasteTags)}
      {checkboxes('Nutrition', NUTRITION, nutritionTags, setNutritionTags)}
      {checkboxes('Season', SEASONS, seasonTags, setSeasonTags)}
      <label>Ingredients (comma separated)<input value={ingredients} onChange={(e) => setIngredients(e.target.value)} /></label>
      <label>Steps (one per line)<textarea value={steps} onChange={(e) => setSteps(e.target.value)} /></label>
      {error && <p className="error">{error}</p>}
      <button type="submit" className="cta">💾 Save recipe</button>
      <button type="button" className="cta cta--ghost" onClick={onBack}>← Back</button>
    </form>
  )
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- AddRecipe`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/components/AddRecipe.jsx src/components/__tests__/AddRecipe.test.jsx
git commit -m "feat: add AddRecipe form"
```

---

## Phase 4 — 组装、样式、部署

### Task 19: App 状态机 + David 链接分支

**Files:**
- Create/Modify: `src/App.jsx`
- Test: `src/__tests__/App.test.jsx`

- [ ] **Step 1: 写失败测试**

`src/__tests__/App.test.jsx`:
```jsx
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

vi.mock('../data/recipes.json', () => ({
  default: [{
    id: 'miso-soup', name: 'Miso Soup', emoji: '🍲', photoUrl: '',
    cuisine: 'Japanese', mainIngredient: 'Fish', timeMin: 25, calorieLevel: 'med',
    moodTags: ['Tired'], tasteTags: ['Light'], nutritionTags: ['Protein'],
    seasonTags: ['Summer'], ingredients: ['Miso'], steps: ['Boil'],
  }],
}))

import App from '../App'

beforeEach(() => { localStorage.clear(); window.history.replaceState({}, '', '/') })

describe('App navigation', () => {
  it('starts on Home', () => {
    render(<App />)
    expect(screen.getByText(/what's your vibe today/i)).toBeInTheDocument()
  })
  it('flows Home → Results → Detail → Card', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Find my dish/i }))
    fireEvent.click(screen.getByText('Miso Soup'))           // results → detail
    fireEvent.click(screen.getByRole('button', { name: /Send to David/i }))
    expect(screen.getByText(/CORALINE WOULD LIKE/i)).toBeInTheDocument()
  })
  it('renders DavidView when ?id= is present', () => {
    window.history.replaceState({}, '', '/?id=miso-soup')
    render(<App />)
    expect(screen.getByText(/Coraline would like you to make/i)).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- App`
Expected: FAIL（App 尚未实现导航/分支）

- [ ] **Step 3: 实现**

`src/App.jsx`:
```jsx
import { useMemo, useState } from 'react'
import builtin from './data/recipes.json'
import { getAllRecipes, getRecipeById } from './lib/recipes'
import { recommend } from './lib/scoring'
import { getSeason } from './lib/season'
import { addToHistory, saveCustomRecipe } from './lib/storage'
import { decodeFromSearch } from './lib/share'
import Home from './components/Home'
import Results from './components/Results'
import RecipeDetail from './components/RecipeDetail'
import CardForDavid from './components/CardForDavid'
import Browse from './components/Browse'
import AddRecipe from './components/AddRecipe'
import DavidView from './components/DavidView'
import './styles/theme.css'

export default function App() {
  const builtinIds = useMemo(() => new Set(builtin.map((r) => r.id)), [])

  // David 只读分支：URL 带 ?id= / ?data= 时直接进入
  const davidRecipe = useMemo(
    () => decodeFromSearch(window.location.search, (id) => getRecipeById(id)),
    [],
  )
  const hasShareParam = /[?&](id|data)=/.test(window.location.search)
  if (hasShareParam) return <DavidView recipe={davidRecipe} />

  const [screen, setScreen] = useState('home')
  const [filters, setFilters] = useState(null)
  const [picks, setPicks] = useState([])
  const [selected, setSelected] = useState(null)
  const [allRecipes, setAllRecipes] = useState(() => getAllRecipes())

  const runRecommend = (f) => {
    setFilters(f)
    setPicks(recommend(allRecipes, f, [], getSeason()))
    setScreen('results')
  }
  const select = (r) => { setSelected(r); addToHistory(r.id); setScreen('detail') }
  const handleSave = (r) => {
    saveCustomRecipe(r)
    setAllRecipes(getAllRecipes())
    setScreen('browse')
  }

  switch (screen) {
    case 'results':
      return <Results recipes={picks} onSelect={select}
        onSurprise={() => setPicks(recommend([...allRecipes].sort(() => Math.random() - 0.5), filters, [], getSeason()))}
        onBack={() => setScreen('home')} />
    case 'detail':
      return <RecipeDetail recipe={selected} onSend={() => setScreen('card')} onBack={() => setScreen('results')} />
    case 'card':
      return <CardForDavid recipe={selected} builtinIds={builtinIds} onBack={() => setScreen('detail')} />
    case 'browse':
      return <Browse recipes={allRecipes} onSelect={select} onAdd={() => setScreen('add')} onBack={() => setScreen('home')} />
    case 'add':
      return <AddRecipe onSave={handleSave} onBack={() => setScreen('browse')} />
    default:
      return <Home onFind={runRecommend} onBrowse={() => setScreen('browse')} />
  }
}
```

> 注：`recommend` 用 `Math.random` 仅在 "Surprise me" 打乱顺序，非关键路径，测试不依赖随机性。

- [ ] **Step 4: 更新 `src/main.jsx`**

确保 `src/main.jsx` 渲染 `<App />`（Vite 模板已生成，确认内容如下，必要时修正）:
```jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode><App /></StrictMode>,
)
```

- [ ] **Step 5: 运行确认通过**

Run: `npm test -- App`
Expected: PASS

- [ ] **Step 6: 全量测试**

Run: `npm test`
Expected: 所有测试 PASS

- [ ] **Step 7: 提交**

```bash
git add src/App.jsx src/main.jsx src/__tests__/App.test.jsx
git commit -m "feat: wire app navigation and David share branch"
```

---

### Task 20: 超萌主题样式 `theme.css`

**Files:**
- Create: `src/styles/theme.css`
- Modify: 删除 Vite 模板自带的 `src/App.css` / `src/index.css` 中冲突样式（如有引用则移除 import）

> 本任务为纯样式，无单测；以"构建通过 + 本地目视"为验收。

- [ ] **Step 1: 写入主题样式**

`src/styles/theme.css`（实现 spec 第 6 节的超萌风：粉色渐变、圆体字、圆角大卡、pill、dropdown、love-card 等。以下为基础骨架，可微调数值）:
```css
@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;700;800&display=swap');

:root {
  --pink: #e0457b; --pink-light: #ff7fb0; --bg1: #fff2f9; --bg2: #fffaf3;
  --ink: #3a2730; --muted: #9a8893; --border: #ffc3dd;
}
* { box-sizing: border-box; }
body {
  margin: 0; font-family: 'Baloo 2', system-ui, sans-serif; color: var(--ink);
  background: linear-gradient(170deg, var(--bg1), var(--bg2)); min-height: 100vh;
}
#root { max-width: 480px; margin: 0 auto; padding: 16px; }
.screen { display: flex; flex-direction: column; gap: 10px; }
.screen-title { text-align: center; color: var(--pink); margin: 4px 0; }
.greeting { text-align: center; color: #b06; font-size: 16px; }
.group-label { font-size: 12px; color: #cf7fa2; text-transform: uppercase; letter-spacing: .6px; font-weight: 700; margin-top: 6px; }

.tag-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.pill { border: 2px solid var(--border); border-radius: 24px; padding: 7px 13px; font: inherit;
  font-weight: 600; font-size: 13px; background: #fff; color: #a23a68; cursor: pointer; }
.pill--on { background: linear-gradient(135deg, var(--pink-light), var(--pink)); color: #fff;
  border-color: var(--pink); box-shadow: 0 4px 10px rgba(224,69,123,.35); transform: rotate(-2deg); }

.dropdown { width: 100%; border: 2px solid var(--border); border-radius: 18px; padding: 11px 13px;
  font: inherit; font-weight: 700; color: #a23a68; background: #fff; appearance: none; }

.cta { background: linear-gradient(135deg, var(--pink-light), var(--pink)); color: #fff; border: none;
  border-radius: 20px; padding: 13px; font: inherit; font-weight: 800; font-size: 14px; cursor: pointer;
  box-shadow: 0 6px 16px rgba(224,69,123,.35); margin-top: 6px; }
.cta--ghost { background: #fff; color: var(--pink); border: 2.5px solid #ffc8de; box-shadow: none; }

.dish-card { display: flex; flex-direction: column; gap: 6px; background: #fff; border: 2px solid #ffe6f0;
  border-radius: 22px; padding: 0; overflow: hidden; cursor: pointer; text-align: left; box-shadow: 0 6px 18px rgba(0,0,0,.06); }
.dish-card--big { grid-column: 1 / -1; }
.dish-card__body { padding: 10px 13px 13px; }
.dish-card__name { font-size: 16px; font-weight: 800; color: var(--ink); }
.dish-card__meta { font-size: 11.5px; color: var(--muted); font-weight: 600; }

.dish-image { position: relative; display: flex; align-items: center; justify-content: center;
  background: radial-gradient(circle at 30% 30%, #ffe6c7, #ffd2e6); min-height: 120px; overflow: hidden; }
.dish-image img { width: 100%; height: 100%; object-fit: cover; }
.dish-image__emoji { font-size: 64px; }
.detail__hero { min-height: 180px; border-radius: 22px; }

.browse__bar { display: flex; gap: 8px; align-items: center; }
.browse__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }

.love-card { background: #fff; border: 3px solid #ffd9ea; border-radius: 28px; overflow: hidden;
  box-shadow: 0 10px 26px rgba(224,69,123,.22); }
.love-card__header { background: linear-gradient(135deg, var(--pink-light), var(--pink)); color: #fff;
  text-align: center; padding: 10px; font-weight: 800; letter-spacing: 1px; }
.love-card__hero { min-height: 150px; }
.love-card__body { padding: 13px 15px; }
.love-card__name { font-size: 18px; font-weight: 800; text-align: center; }
.love-card__love { color: var(--pink); font-style: italic; text-align: center; margin-top: 9px; font-weight: 600; }

.ingredients, .steps, .love-card__steps { padding-left: 18px; color: #6b5a63; font-size: 13px; }
.empty-hint { text-align: center; color: var(--muted); padding: 30px 10px; }
.error { color: #c0392b; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.add label { display: flex; flex-direction: column; font-size: 13px; gap: 3px; }
.add input, .add textarea, .add select { border: 2px solid var(--border); border-radius: 12px; padding: 8px; font: inherit; }
.add fieldset { border: 2px solid #ffe6f0; border-radius: 14px; }
.check { display: inline-flex; align-items: center; gap: 4px; margin: 2px 6px; font-size: 13px; }
```

- [ ] **Step 2: 清理模板默认样式**

将 `src/main.jsx` 中对 `./index.css` 的 import 删除（主题统一走 `theme.css`，已在 `App.jsx` 引入）。删除 `src/App.css`（如存在且未被引用）。

- [ ] **Step 3: 构建确认无错**

Run: `npm run build`
Expected: 构建成功，生成 `dist/`

- [ ] **Step 4: 本地目视检查**

Run: `npm run dev`
打开提示的本地地址，逐屏走查：Home → Find my dish → Results → Detail → Send to David →（Save image / Copy link）；Browse → Add new recipe；把复制的链接在新标签打开验证 David 只读页。确认实拍照显示、坏链回退 emoji、整体超萌风正常。

- [ ] **Step 5: 提交**

```bash
git add src/styles/theme.css src/main.jsx
git rm --cached src/App.css 2>/dev/null || true
git commit -m "feat: add cute pink theme styling"
```

---

### Task 21: 数据导出/导入入口 + README + 部署说明

**Files:**
- Modify: `src/components/Browse.jsx`（加 Export/Import 按钮）
- Test: `src/components/__tests__/Browse.test.jsx`（补 1 个用例）
- Create: `README.md`

- [ ] **Step 1: 补失败测试（导出按钮存在并调用）**

在 `src/components/__tests__/Browse.test.jsx` 追加：
```jsx
import * as storage from '../../lib/storage'

it('exports data via the export button', () => {
  const spy = vi.spyOn(storage, 'exportData').mockReturnValue('{}')
  render(<Browse recipes={recipes} onSelect={() => {}} onAdd={() => {}} onBack={() => {}} />)
  fireEvent.click(screen.getByRole('button', { name: /Export/i }))
  expect(spy).toHaveBeenCalled()
})
```

- [ ] **Step 2: 运行确认失败**

Run: `npm test -- Browse`
Expected: FAIL（没有 Export 按钮）

- [ ] **Step 3: 在 Browse 加导出/导入**

在 `src/components/Browse.jsx` 顶部 import：
```jsx
import { exportData, importData } from '../lib/storage'
```
在 `browse__bar` 内追加按钮（导出触发下载，导入读取文件后刷新页面）：
```jsx
<button type="button" className="cta cta--ghost" onClick={() => {
  const blob = new Blob([exportData()], { type: 'application/json' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
  a.download = 'coraline-eats-backup.json'; a.click()
}}>⬆ Export</button>
<label className="cta cta--ghost">⬇ Import
  <input type="file" accept="application/json" hidden onChange={async (e) => {
    const file = e.target.files[0]; if (!file) return
    importData(await file.text()); window.location.reload()
  }} />
</label>
```

- [ ] **Step 4: 运行确认通过**

Run: `npm test -- Browse`
Expected: PASS

- [ ] **Step 5: 写 README 与部署说明**

`README.md`:
```markdown
# Coraline's Meal Picker 🍳💕

A cute English-only mobile web app: Coraline picks a dish by mood / taste / nutrition / cuisine,
then sends the recipe to David as a card image or a read-only link.

## Develop
- `npm install`
- `npm run dev` — local dev server
- `npm test` — run unit tests
- `npm run build` — production build into `dist/`

## Deploy (free static hosting)
Any static host works since there is no backend.
- **Netlify / Vercel:** connect the repo, build command `npm run build`, publish dir `dist`.
- **GitHub Pages:** `npm run build`, then publish `dist/` (a workflow or `gh-pages` branch).
  `vite.config.js` uses `base: './'` so relative asset paths work under subpaths.

## Notes
- Built-in recipes live in `src/data/recipes.json`.
- Coraline's added recipes + history live in the browser (localStorage). Use Export/Import in
  "Browse" to back them up or move to a new device.
- "Copy link for David" uses `?id=` for built-in dishes and `?data=` (base64) for custom ones,
  so David can open any recipe without an account.
```

- [ ] **Step 6: 全量测试 + 构建**

Run: `npm test && npm run build`
Expected: 全部 PASS，构建成功

- [ ] **Step 7: 提交**

```bash
git add src/components/Browse.jsx src/components/__tests__/Browse.test.jsx README.md
git commit -m "feat: add data export/import and README with deploy guide"
```

---

## 自查结果（spec 覆盖核对）

- 全英文界面 / 超萌风 → Task 2、9–20（界面文案全英文，theme.css 超萌）。
- 手机网页纯前端零后台 → Task 1（Vite/React，无后台）。
- Coraline 选 / David 做 → Home/Results/Detail（选）+ DavidView（做）。
- 标签评分（mood/taste/nutrition + cuisine/main 下拉 + 当季 + 历史降权）→ Task 4 + 3 + 5。
- Top 3 + 为什么推荐 + Surprise me + 自由浏览 → Task 12、17。
- 100 道内置 + 可添加 + 合并 → Task 8、6、18。
- Send to David：卡片图 + 只读链接 → Task 14、15、7、16。
- 营养=标签+大致档次（low/med/high）→ 数据 schema（Task 8）+ Detail 展示。
- 当季自动 → Task 3 + App 接线（Task 19）。
- 错误处理：图片回退、空结果、localStorage 失败、坏链兜底 → Task 9、12、5、7/16。
- 导出/导入备份 → Task 21。
- 部署免费静态托管 → Task 20/21（base './' + README）。

无 TBD/占位；类型与命名跨任务一致（filters 形状、recipe schema、函数签名统一）。
```
