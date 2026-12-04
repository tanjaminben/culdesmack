import { defineConfig } from 'vite'

// Relative asset paths, so the build plays from any folder: the site root
// locally, or /culdesmack/ on GitHub Pages.
export default defineConfig({ base: './' })
