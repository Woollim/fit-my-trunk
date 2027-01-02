import { createMcpHandler } from '@modelcontextprotocol/server';
import { createServer } from './server.js';

const MAX = 65536, BATCH = 5; // 한 요청에 묶어 보낼 수 있는 호출 수. 방화벽은 요청 수만 세므로 여기서 막는다
const refuse = (status, message) => new Response(JSON.stringify({ jsonrpc: '2.0', error: { code: -32600, message }, id: null }), { status, headers: { 'content-type': 'application/json' } });
async function tooMany(request) {
  if (request.method !== 'POST' || Number(request.headers.get('content-length')) > MAX) return false; // 큰 요청은 아래 처리기가 거절한다
  try { const o = await request.clone().json(); return Array.isArray(o) && o.length > BATCH; } catch (e) { return false; }
}
// 요청마다 서버를 새로 만든다. 저장해 두는 상태가 없어서 어디에 올려도 같다
export const handle = async (request, env) => await tooMany(request) ? refuse(400, `한 번에 ${BATCH}개까지만 보낼 수 있어요.`) : createMcpHandler(() => createServer(env), { maxRequestBodySize: MAX }).fetch(request);
