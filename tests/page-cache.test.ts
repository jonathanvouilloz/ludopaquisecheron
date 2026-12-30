import { describe, expect, it, vi } from 'vitest'
import { onRequest } from '../src/middleware'
import { createLudoHubClient } from '../src/lib/ludohub'
import { loadPracticalPlaces } from '../src/data/practical'
import { loadPublishedRegulation } from '../src/data/regulation'
import { readLudoHubConfig } from '../src/lib/ludohub/config'

const ludo = { slug: 'paquis-secheron', name: 'Pâquis-Sécheron' }
const apiBase = 'https://ludohub.test'
const live: typeof fetch = async () => Response.json({ version: 1, data: { ludo, sites: [] } })
const down: typeof fetch = async () => { throw new TypeError('fetch failed') }

const loadWith = (fetcher: typeof fetch) => () => loadPracticalPlaces(createLudoHubClient({ baseUrl: apiBase, fetch: fetcher }))

async function render(load: () => Promise<unknown>, response = new Response('page')) {
  const set = vi.fn()
  const result = await onRequest(
    { cache: { set } } as unknown as Parameters<typeof onRequest>[0],
    async () => { await load(); return response },
  )
  expect(result).toBe(response)
  return set
}

describe('cache des pages publiques', () => {
  it('garde dix minutes une page dont tous les contenus viennent de LudoHub', async () => {
    const set = await render(loadWith(live))
    expect(set).toHaveBeenCalledExactlyOnceWith({ maxAge: 600 })
  })

  it.each([
    ['réseau coupé', down],
    ['402 du compte Vercel bloqué', async () => new Response('', { status: 402 })],
    ['404', async () => new Response('', { status: 404 })],
    ['réponse illisible', async () => new Response('<html>')],
  ] as Array<[string, typeof fetch]>)('ne garde pas une page de repli : %s', async (_, fetcher) => {
    expect(await render(loadWith(fetcher))).not.toHaveBeenCalled()
  })

  it('ne garde pas une page dont le règlement est indisponible', async () => {
    const config = readLudoHubConfig({ LUDOHUB_PUBLIC_API_BASE: apiBase })
    expect(await render(() => loadPublishedRegulation(config, down))).not.toHaveBeenCalled()
  })

  it('ne garde ni redirection ni erreur', async () => {
    for (const status of [302, 404, 500]) {
      expect(await render(loadWith(live), new Response(null, { status }))).not.toHaveBeenCalled()
    }
  })

  it('ne mélange pas deux rendus simultanés', async () => {
    const [good, bad] = await Promise.all([render(loadWith(live)), render(loadWith(down))])
    expect(good).toHaveBeenCalledOnce()
    expect(bad).not.toHaveBeenCalled()
  })
})
