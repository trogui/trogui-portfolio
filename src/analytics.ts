import { inject, pageview } from '@vercel/analytics'

export function startAnalytics(direct: boolean) {
  if (!import.meta.env.PROD || location.hostname !== 'trogui.dev') return

  // The outside and cave share a URL path. Give each view its own analytics path.
  inject({
    disableAutoTrack: true,
    beforeSend(event) {
      const { origin, pathname } = new URL(event.url)
      return { ...event, url: origin + pathname }
    },
  })
  pageview({ path: direct ? '/cave/direct' : '/' })

  // Only the first entry from an outside landing counts toward the entry rate.
  let counted = direct
  return () => {
    if (counted) return
    counted = true
    pageview({ path: '/cave' })
  }
}
