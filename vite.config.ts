import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // This safely injects the Gemini API key from an environment variable
    // into the application during the build process. It allows the client-side
    // code to access the key without it being hardcoded in the source.
    'process.env.API_KEY': JSON.stringify(process.env.VITE_GEMINI_API_KEY),
    // FIX: Define GOOGLE_CLIENT_ID on process.env to make it available in the client code.
    // This mirrors the setup for API_KEY and resolves TypeScript errors in config.ts.
    'process.env.GOOGLE_CLIENT_ID': JSON.stringify(process.env.VITE_GOOGLE_CLIENT_ID)
  },
  server: {
    port: 3000,
    open: true
  }
})
