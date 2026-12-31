import { createMcpHandler } from '@modelcontextprotocol/server';
import { createServer } from './server.js';

// 요청마다 서버를 새로 만든다. 저장해 두는 상태가 없어서 어디에 올려도 같다
export const handle = (request, env) => createMcpHandler(() => createServer(env), { maxRequestBodySize: 65536 }).fetch(request);
