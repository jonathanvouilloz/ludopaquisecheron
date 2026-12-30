import type { MiddlewareHandler } from 'astro'
import { trackPageRender } from './lib/page-cache'

/** Délai maximal avant qu'une modification faite dans LudoHub apparaisse, hors cache court de son API (60 s). */
const PAGE_MAX_AGE_SECONDS = 600

/**
 * Pas de `swr` : une page peu visitée servirait sinon une version bien plus vieille que dix minutes.
 * shortcut: ne voit que les chargements faits dans le frontmatter des pages ; un composant imbriqué qui
 * chargerait LudoHub le ferait après l'envoi des en-têtes, il faudrait alors lire le corps avant de décider.
 */
export const onRequest: MiddlewareHandler = async (context, next) => {
  const { result: response, degraded } = await trackPageRender(() => next())
  if (response.status === 200 && !degraded) context.cache.set({ maxAge: PAGE_MAX_AGE_SECONDS })
  return response
}
