// FIX: The /// <reference types="vite/client" /> directive was removed because it caused a
// "Cannot find type definition file" error in this project's setup and is no longer necessary
// after switching to process.env.

// IMPORTANT: This ID will now be managed through an environment variable.
// For local development, create a .env.local file in the root of your project
// and add the line: VITE_GOOGLE_CLIENT_ID='your-client-id-here'
// For Vercel, you will set this in the project settings.

// FIX: Switched from `import.meta.env` to `process.env` to align with the project's existing
// pattern for environment variables (see vite.config.ts) and to resolve the "Property 'env' does not exist on type 'ImportMeta'" error.
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID as string;
