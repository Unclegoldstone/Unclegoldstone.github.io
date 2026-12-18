import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { contentPlugin } from './build/contentPlugin.js'
import { knowledgePlugin } from './build/knowledgePlugin.js'
import { knowledgeIntroPlugin } from './build/knowledgeIntroPlugin.js'

export default defineConfig({
  plugins: [contentPlugin(), knowledgePlugin(), knowledgeIntroPlugin(), vue()],
  base: './',
  build: {
    manifest: true,
    rollupOptions: {
      input: {
        knowledge: fileURLToPath(new URL('./knowledge.html', import.meta.url)),
        works: fileURLToPath(new URL('./works.html', import.meta.url)),
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        blog: fileURLToPath(new URL('./blog.html', import.meta.url)),
        playground: fileURLToPath(new URL('./playground.html', import.meta.url)),
      },
    },
  },
})
