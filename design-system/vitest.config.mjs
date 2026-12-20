import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // Lets unit tests server-render components (src/components/*.vue) instead
  // of only matching their source text.
  plugins: [vue()],
})
