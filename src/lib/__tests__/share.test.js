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
  it('returns null for a data payload that is not a recipe', () => {
    const payload = btoa(JSON.stringify({ foo: 1 }))
    expect(decodeFromSearch('?data=' + payload, lookup)).toBeNull()
  })
})
