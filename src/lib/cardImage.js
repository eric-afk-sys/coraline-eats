import { toPng } from 'html-to-image'

export async function downloadCardImage(node, filename) {
  const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true })
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = `${filename}.png`
  a.click()
  return dataUrl
}
