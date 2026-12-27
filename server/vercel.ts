// Vercel serverless function의 진입점. `npm run build:api`가 이 파일을 api/index.js로 bundle한다.
// Vercel의 파일 시스템은 읽기 전용이므로 데모 저장소를 memory에서만 유지한다(instance가 바뀌면 초기 데이터로 돌아간다).
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from './app';
import { DemoStore } from './db';

const ready = createApp({ store: new DemoStore(null) });

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const { app } = await ready;
  return app(req, res);
}
