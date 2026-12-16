import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

/**
 * Opens the route a clicked desktop notification asks for.
 *
 * Linux notifications cannot carry action buttons through Electron, so a
 * reminder click brings the user to the accounts list filtered to what is due —
 * one click away from "mark paid" instead of none.
 */
export function useNotificationNavigation(): void {
  const navigate = useNavigate()

  useEffect(() => {
    // Only same-app hash routes are honoured; anything else is ignored.
    return window.api.onNavigate((route) => {
      if (typeof route !== 'string' || !route.startsWith('/')) return
      navigate(route)
    })
  }, [navigate])
}
