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
