import { AsyncLocalStorage } from 'node:async_hooks'

const currentRender = new AsyncLocalStorage<{ degraded: boolean }>()

/** À appeler dès qu'un contenu LudoHub manque : la page en cours affichera un repli et ne doit pas être gardée. */
export function markPageDegraded(): void {
  const render = currentRender.getStore()
  if (render) render.degraded = true
}

export async function trackPageRender<T>(render: () => Promise<T>): Promise<{ result: T; degraded: boolean }> {
  const state = { degraded: false }
  const result = await currentRender.run(state, render)
  return { result, degraded: state.degraded }
}
