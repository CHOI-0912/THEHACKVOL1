import fs from 'node:fs';
import { createApp } from './app';
import { DemoStore } from './db';
import { SupabaseStore } from './supabaseStore';

// 프로젝트 루트의 .env를 읽는다. key 값은 log에 출력하지 않는다.
if (fs.existsSync('.env')) process.loadEnvFile('.env');

const port = Number(process.env.PORT ?? 8787);

async function main() {
  let store: DemoStore | SupabaseStore = new DemoStore();
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    // Supabase 구현은 아직 완성되지 않았으므로, 설정되어 있어도 데모 저장소로 동작한다는 사실을 명확하게 알린다.
    console.warn(`[server] ${SupabaseStore.NOT_READY_MESSAGE}`);
  }
  const { app, billing } = await createApp({ store });
  // 정기결제 scheduler: 1분마다 결제일이 지난 구독을 처리한다
  setInterval(() => billing.runDueBilling().catch((error) => console.error('[billing] 정기결제 실행 오류:', error)), 60_000).unref();
  app.listen(port, () => {
    console.log(`[server] http://localhost:${port} (AI: ${process.env.OPENAI_API_KEY ? 'live' : 'demo'}, DB: ${store.kind}, 결제: ${billing.mode})`);
  });
}

main().catch((error) => {
  console.error('[server] 시작하지 못했습니다:', error);
  process.exit(1);
});
