const KEY = 'falha:reloaded-at'

/**
 * After a deploy, open tabs still point at old chunk files that no longer
 * exist. Reload to get the new version, at most once a minute (no loops).
 */
export function reloadOnceForNewVersion() {
  const last = Number(sessionStorage.getItem(KEY) ?? 0)
  if (Date.now() - last < 60_000) return
  sessionStorage.setItem(KEY, String(Date.now()))
  window.location.reload()
}
