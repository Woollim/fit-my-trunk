import { createMcpHandler } from '@modelcontextprotocol/server';
import { createServer } from './server.js';

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/mcp') return new Response('내차에실릴까 연결 서버예요. AI 앱에는 /mcp 주소를 넣어 주세요.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    return createMcpHandler(() => createServer(env), { maxRequestBodySize: 65536 }).fetch(request);
  },
};
