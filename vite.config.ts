import { defineConfig } from 'vite'

// Link previews need an absolute image URL; the deploy workflow provides SITE_URL.
const siteUrl = process.env.SITE_URL

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'og-image',
      transformIndexHtml: () =>
        siteUrl ? [{ tag: 'meta', attrs: { property: 'og:image', content: `${siteUrl}/og.png` }, injectTo: 'head' }] : [],
    },
  ],
})
