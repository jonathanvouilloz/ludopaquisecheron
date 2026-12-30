import { defineConfig } from 'astro/config'
import vercel from '@astrojs/vercel'
import { cacheVercel } from '@astrojs/vercel/cache'

const rawOrigin = process.env.PUBLIC_SITE_ORIGIN?.trim()
let site
if (rawOrigin) {
  const candidate = new URL(rawOrigin)
  if (candidate.protocol !== 'https:' || candidate.username || candidate.password || candidate.search || candidate.hash || !['', '/'].includes(candidate.pathname)) {
    throw new Error('PUBLIC_SITE_ORIGIN doit être une origine HTTPS sans chemin, identifiants, requête ni fragment.')
  }
  site = candidate.origin
}

export default defineConfig({
  site,
  output: 'server',
  adapter: vercel(),
  // Durée et conditions : src/middleware.ts. Changer d'hébergeur = changer d'adaptateur et de fournisseur ici.
  cache: { provider: cacheVercel() },
})
