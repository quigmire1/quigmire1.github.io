import { handle } from '../lib/vercel-handler.mjs';
export default { fetch(request) { return handle(request, 'connection'); } };
