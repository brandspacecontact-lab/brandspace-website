// Every /api/ address arrives here. The code itself is in /server.
import { handle } from '../../server/app.js';
export const onRequest = c => handle(c.request, c.env, p => c.waitUntil(p));
