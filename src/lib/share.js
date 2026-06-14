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
  if (data) {
    try {
      const obj = fromB64(decodeURIComponent(data))
      if (obj && typeof obj.name === 'string' && obj.name.length > 0) return obj
      return null
    } catch { return null }
  }
  return null
}
