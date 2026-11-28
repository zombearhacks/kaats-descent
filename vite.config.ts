import { defineConfig } from 'vite';

// Relative base so the built game can be dropped on any static host or subpath.
export default defineConfig({ base: './', server: { host: true } });
