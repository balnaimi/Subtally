import { useEffect, useState } from 'react'
import { APP_VERSION } from '../version'

/**
 * The running app's version, as reported by `app.getVersion()` in the main
 * process, so the UI never depends on a constant baked into the bundle.
 *
 * The build-time `APP_VERSION` is only a first paint / fallback: it is replaced
 * as soon as the main process answers, so a stale bundle can never display the
 * wrong version for long.
 */
export function useAppVersion(): string {
  const [version, setVersion] = useState(APP_VERSION)

  useEffect(() => {
    let cancelled = false
    void window.api
      .getState()
      .then((state) => {
        if (!cancelled && typeof state?.version === 'string' && state.version.trim()) {
          setVersion(state.version.trim())
        }
      })
      .catch(() => {
        /* keep the build-time value */
      })
    return () => {
      cancelled = true
    }
  }, [])

  return version
}
