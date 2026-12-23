import { defineConfig } from 'vite';

// The same two headers as in vercel.json: only with them may the voice (src/audio/speech) use more than one core.
const headers = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'credentialless' };
export default defineConfig({ server: { headers }, preview: { headers }, worker: { format: 'es' } });
