/**
 * App version, injected at build time from package.json — the single source of
 * version truth. See `electron.vite.config.ts`.
 */
declare const __APP_VERSION__: string

export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0'
