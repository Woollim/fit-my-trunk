// Vercel 입구. vercel.json이 /mcp로 온 요청을 여기로 보낸다
import { handle } from '../src/index.js';

export default { fetch: request => handle(request, process.env) };
