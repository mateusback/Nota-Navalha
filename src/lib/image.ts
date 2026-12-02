/**
 * RAWG serves originals that can be several MB. Its CDN resizes on the fly
 * when the path is prefixed with /resize/<width>/-/.
 */
export function resizeImage(url: string | undefined, width: 420 | 640 | 1280 | 1920): string | undefined {
  if (!url) return undefined
  if (!url.includes('media.rawg.io/media/')) return url
  if (url.includes('/media/resize/') || url.includes('/media/crop/')) return url
  return url.replace('/media/', `/media/resize/${width}/-/`)
}
