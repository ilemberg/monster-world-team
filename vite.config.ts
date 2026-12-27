import { defineConfig } from 'vite';

// The same two headers as in vercel.json: only with them may the voice (src/audio/speech) use more than one core.
const headers = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'credentialless' };
/** when this game was built: a browser that plays an older one loads again at a calm moment */ const BUILT = Date.now();
export default defineConfig({ define: { __BUILT__: BUILT }, server: { headers }, preview: { headers }, worker: { format: 'es' } });
