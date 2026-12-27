-- 온오더(OnOrder) 초기 schema. 멀티테넌트 구조이며, 매장 구성원은 자신의 매장 데이터만 조회하고 수정할 수 있다.
-- 서버는 service role key로 접근하고(RLS 우회), 서버 코드에서 매장 소속 여부를 한 번 더 검증한다.
-- 주의: 이 migration은 실제 Supabase project에 적용해서 검증하지 못했다.

create extension if not exists pgcrypto;

create table users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  role text not null default 'owner' check (role in ('owner', 'platform')),
  created_at timestamptz not null default now()
);

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  customer_key uuid not null default gen_random_uuid(), -- 결제 서비스에 전달하는 조직별 식별자
  created_at timestamptz not null default now()
);

create table stores (
  id text primary key,
  organization_id uuid not null references organizations (id) on delete cascade,
  name text not null,
  service_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table store_members (
  store_id text not null references stores (id) on delete cascade,
  user_id uuid not null references users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'staff')),
  primary key (store_id, user_id)
);

create table kiosks (
  id uuid primary key default gen_random_uuid(),
  store_id text not null references stores (id) on delete cascade,
  name text not null,
  last_seen_at timestamptz
);

create table categories (
  id text not null,
  store_id text not null references stores (id) on delete cascade,
  name text not null,
  sort_order int not null default 0,
  primary key (store_id, id)
);

create table menu_items (
  id text not null,
  store_id text not null references stores (id) on delete cascade,
  name text not null,
  category text not null,
  image text not null default '',
  price int not null check (price >= 0),
  description text not null default '',
  easy_description text,
  ingredients text[] not null default '{}',
  allergens text[] not null default '{}',
  spicy_level smallint not null default 0 check (spicy_level between 0 and 3),
  softness smallint not null default 2 check (softness between 1 and 3),
  set_available boolean not null default false,
  set_price_delta int not null default 0,
  set_upcharge int,
  is_default_set_side boolean not null default false,
  is_default_set_drink boolean not null default false,
  sold_out boolean not null default false,
  recommended boolean not null default false,
  tags text[] not null default '{}',
  primary key (store_id, id)
);

create table menu_options (
  id text not null,
  store_id text not null,
  item_id text not null,
  name text not null,
  price_delta int not null default 0,
  primary key (store_id, item_id, id),
  foreign key (store_id, item_id) references menu_items (store_id, id) on delete cascade
);

create table kiosk_sessions (
  id uuid primary key default gen_random_uuid(),
  store_id text not null references stores (id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  is_demo_seed boolean not null default false
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  store_id text not null references stores (id) on delete cascade,
  order_number int not null,
  created_at timestamptz not null default now(),
  dining_mode text not null check (dining_mode in ('eatIn', 'takeOut')),
  total_price int not null check (total_price >= 0), -- 서버가 메뉴 데이터로 다시 계산한 금액
  status text not null default 'pending_payment' check (status in ('pending_payment', 'paid', 'preparing', 'completed', 'cancelled')),
  ai_used boolean not null default false,
  duration_sec int not null default 0,
  session_id uuid references kiosk_sessions (id) on delete set null,
  is_demo_seed boolean not null default false
);
create index orders_store_created_idx on orders (store_id, created_at desc);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  store_id text not null references stores (id) on delete cascade,
  item_id text not null,
  name text not null,
  is_set boolean not null default false,
  side_name text,
  drink_name text,
  option_names text[] not null default '{}',
  quantity int not null check (quantity > 0),
  unit_price int not null,
  line_price int not null
);

-- 키오스크 고객의 음식 주문 결제. 매장 사업자의 구독 결제(subscription_payments)와 완전히 분리되어 있다.
create table customer_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  store_id text not null references stores (id) on delete cascade,
  pay_method text check (pay_method in ('card', 'check', 'easy')),
  status text not null check (status in ('pending', 'approved', 'failed', 'cancelled')),
  amount int not null,
  created_at timestamptz not null default now()
);

-- 분석에 필요한 최소한의 익명 행동 event. 원본 음성과 대화 내용은 저장하지 않는다.
create table interaction_events (
  id uuid primary key default gen_random_uuid(),
  store_id text not null references stores (id) on delete cascade,
  session_id uuid not null,
  type text not null check (type in (
    'session_start', 'screen_view', 'user_touch', 'idle_detected', 'help_offered', 'help_accepted', 'voice_started', 'voice_ended',
    'ai_action', 'ai_interrupted', 'cart_updated', 'order_confirmed', 'payment_started', 'payment_completed', 'order_abandoned', 'session_end')),
  screen text,
  action_id text,
  source text check (source in ('user', 'ai')),
  at timestamptz not null default now(),
  data jsonb,
  is_demo_seed boolean not null default false
);
create index interaction_events_store_at_idx on interaction_events (store_id, at);
create index interaction_events_session_idx on interaction_events (session_id);

create table ai_usage (
  id uuid primary key default gen_random_uuid(),
  store_id text not null references stores (id) on delete cascade,
  session_id uuid,
  seconds int not null default 0,
  estimated_cost numeric(10, 4) not null default 0,
  at timestamptz not null default now()
);

create table store_settings (
  store_id text primary key references stores (id) on delete cascade,
  store_name text not null,
  logo_text text not null default '',
  theme_color text not null default '#DA291C',
  character_id text not null default 'default',
  voice text not null default 'sandeul',
  voice_speed numeric not null default 1,
  idle_help_seconds int not null default 15,
  revisit_threshold int not null default 3,
  bounce_threshold int not null default 2,
  repeat_tap_threshold int not null default 3,
  help_cooldown_seconds int not null default 60,
  accessibility_font_scale numeric not null default 1.35,
  terminal_position text not null default 'bottom-center',
  receipt_position text not null default 'bottom-left',
  reset_seconds int not null default 10,
  ai_daily_limit_minutes int not null default 120
);

create table plans (
  id text primary key check (id in ('free', 'standard', 'pro', 'enterprise')),
  name text not null,
  monthly_price int, -- null이면 별도 문의
  max_kiosks int not null,
  ai_minutes_per_month int not null,
  features text[] not null default '{}'
);

create table subscriptions (
  organization_id uuid primary key references organizations (id) on delete cascade,
  plan_id text not null references plans (id) default 'free',
  status text not null default 'none' check (status in ('active', 'past_due', 'cancelled', 'none')),
  next_billing_date timestamptz,
  cancel_at_period_end boolean not null default false,
  pending_plan_id text references plans (id),
  provider text, -- 예: 'groble'
  last_failure_reason text,
  failed_attempts int not null default 0,
  last_event_at timestamptz,
  cancelled_at timestamptz
);

-- 카드번호 전체와 CVC는 저장하지 않는다. 결제 서비스가 발급한 key와 표시용 label만 저장한다.
create table billing_methods (
  organization_id uuid primary key references organizations (id) on delete cascade,
  provider text not null,
  mode text not null check (mode in ('mock', 'test', 'live', 'groble')),
  billing_key text not null,
  label text not null,
  created_at timestamptz not null default now()
);

create table subscription_payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  plan_id text not null references plans (id),
  amount int not null,
  status text not null check (status in ('paid', 'failed', 'refunded')),
  mode text not null check (mode in ('mock', 'test', 'live', 'groble')),
  idempotency_key text not null unique, -- 동일한 결제의 중복 실행 방지
  payment_key text,
  receipt_url text,
  fail_reason text,
  period date not null,
  created_at timestamptz not null default now()
);

create table webhook_events (
  id text primary key, -- 결제 서비스의 event 식별자(멱등성 key). 중복 수신을 방지한다
  received_at timestamptz not null default now(),
  verified boolean not null,
  payload jsonb not null
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  user_id uuid,
  store_id text,
  action text not null,
  target text not null
);

-- ---------- 접근 정책 (RLS) ----------
create or replace function is_store_member(target_store text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from store_members m where m.store_id = target_store and m.user_id = auth.uid());
$$;

create or replace function is_org_member(target_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from store_members m join stores s on s.id = m.store_id
    where s.organization_id = target_org and m.user_id = auth.uid());
$$;

create or replace function is_platform_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from users u where u.id = auth.uid() and u.role = 'platform');
$$;

alter table users enable row level security;
alter table organizations enable row level security;
alter table stores enable row level security;
alter table store_members enable row level security;
alter table kiosks enable row level security;
alter table categories enable row level security;
alter table menu_items enable row level security;
alter table menu_options enable row level security;
alter table kiosk_sessions enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table customer_payments enable row level security;
alter table interaction_events enable row level security;
alter table ai_usage enable row level security;
alter table store_settings enable row level security;
alter table plans enable row level security;
alter table subscriptions enable row level security;
alter table billing_methods enable row level security;
alter table subscription_payments enable row level security;
alter table webhook_events enable row level security;
alter table audit_logs enable row level security;

create policy users_self on users for select using (id = auth.uid() or is_platform_admin());
create policy plans_read on plans for select using (true);
create policy organizations_member on organizations for select using (is_org_member(id) or is_platform_admin());
create policy stores_member on stores for select using (is_store_member(id) or is_platform_admin());
create policy store_members_member on store_members for select using (is_store_member(store_id) or is_platform_admin());

-- 매장 구성원은 자신의 매장 데이터만 조회하고 수정할 수 있다.
do $$
declare t text;
begin
  foreach t in array array['kiosks', 'categories', 'menu_items', 'menu_options', 'store_settings', 'orders'] loop
    execute format('create policy %I_member_all on %I for all using (is_store_member(store_id) or is_platform_admin()) with check (is_store_member(store_id) or is_platform_admin())', t, t);
  end loop;
  -- 기록성 데이터는 조회만 허용한다(기록은 서버가 service role로 수행한다).
  foreach t in array array['kiosk_sessions', 'order_items', 'customer_payments', 'interaction_events', 'ai_usage'] loop
    execute format('create policy %I_member_read on %I for select using (is_store_member(store_id) or is_platform_admin())', t, t);
  end loop;
end $$;

-- 구독과 결제 정보는 조회만 허용한다. 구독 권한은 서버가 결제를 검증한 뒤에만 변경한다.
create policy subscriptions_member_read on subscriptions for select using (is_org_member(organization_id) or is_platform_admin());
create policy subscription_payments_member_read on subscription_payments for select using (is_org_member(organization_id) or is_platform_admin());
-- billing_methods(결제 key), webhook_events, audit_logs에는 정책을 만들지 않는다. 서버(service role)만 접근할 수 있다.
create policy audit_logs_platform_read on audit_logs for select using (is_platform_admin());

-- 키오스크(anon)에는 정책을 부여하지 않는다. 키오스크는 서버의 공개 API(메뉴 조회, 주문과 event 기록)만 사용하며 관리자 권한이 없다.

insert into plans (id, name, monthly_price, max_kiosks, ai_minutes_per_month, features) values
  ('free', 'Free', 0, 1, 30, array['데모 키오스크 1대', '제한된 AI 체험']),
  ('standard', 'Standard', 49000, 1, 600, array['매장 1개', '키오스크 1대', '기본 AI 안내', '기본 주문 분석']),
  ('pro', 'Pro', 149000, 5, 3000, array['키오스크 최대 5대', '고급 접근성 분석', '캐릭터 및 브랜드 설정', '확장된 AI 사용량']),
  ('enterprise', 'Enterprise', null, 999, 0, array['프랜차이즈 지원', '다중 매장 관리', '맞춤형 연동']);
