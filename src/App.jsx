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

  // David read-only branch: ?id= / ?data= present
  const davidRecipe = useMemo(
    () => decodeFromSearch(window.location.search, (id) => getRecipeById(id)),
    [],
  )
  const hasShareParam = /[?&](id|data)=/.test(window.location.search)

  const [screen, setScreen] = useState('home')
  const [filters, setFilters] = useState(null)
  const [picks, setPicks] = useState([])
  const [selected, setSelected] = useState(null)
  const [allRecipes, setAllRecipes] = useState(() => getAllRecipes())

  if (hasShareParam) return <DavidView recipe={davidRecipe} />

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
