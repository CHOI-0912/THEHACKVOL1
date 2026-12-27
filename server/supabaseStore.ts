// Supabase(PostgreSQL) 저장소. 아직 구현되지 않았다.
// schema와 RLS 정책은 supabase/migrations/에 작성되어 있지만, 이 class가 table을 읽고 쓰는 코드는 완성되지 않았으므로
// SUPABASE_URL이 설정되어 있어도 서버는 데모 저장소(memory + JSON 파일)로 동작한다.
import type { DataStore, Db } from './db';

export class SupabaseStore implements DataStore {
  static NOT_READY_MESSAGE = 'Supabase 저장소 구현은 아직 완성되지 않았습니다. 데모 저장소로 동작합니다.';
  kind = 'supabase' as const;
  async load(): Promise<Db> {
    throw new Error(SupabaseStore.NOT_READY_MESSAGE);
  }
  save(): void {
    throw new Error(SupabaseStore.NOT_READY_MESSAGE);
  }
}
