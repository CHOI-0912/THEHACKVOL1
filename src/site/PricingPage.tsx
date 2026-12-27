import { useNavigate } from 'react-router-dom';
import type { Plan } from '@shared/types';
import type { PlansResponse } from '../../server/api-types';
import { useAuth } from '@/lib/api';
import { useFetch } from '@/admin/ui';
import { MODE_DESC, MODE_LABEL } from '@/admin/pages/Billing';
import { FALLBACK_PLANS, PlanCards, SiteLayout } from './SiteLayout';

export function PricingSection() {
  const nav = useNavigate();
  const token = useAuth((s) => s.token);
  const { data, error } = useFetch<PlansResponse>('/plans');
  const plans = data?.plans ?? FALLBACK_PLANS;
  const onSelect = (p: Plan) => {
    if (p.monthlyPrice === null) return nav('/#contact');
    nav(token ? '/admin/billing' : `/signup?plan=${p.id}`);
  };
  return (
    <div>
      <PlanCards plans={plans} onSelect={onSelect} />
      <div className="mt-6 space-y-1 text-center text-xs text-gray-500">
        <div>표시된 가격은 변경될 수 있는 임시 예시 가격입니다. AI 사용량에는 요금제별 한도가 있으며, 무제한 사용을 보장하지 않습니다.</div>
        {data && (
          <div>
            현재 결제 mode: <b>{MODE_LABEL[data.paymentMode]}</b> — {MODE_DESC[data.paymentMode]}
          </div>
        )}
        {error && <div className="text-red-600">서버에 연결할 수 없어서 기본 요금표를 표시하고 있습니다. ({error})</div>}
      </div>
    </div>
  );
}

export default function PricingPage() {
  return (
    <SiteLayout>
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h1 className="text-center text-4xl font-extrabold text-navy">요금제</h1>
        <p className="mx-auto mt-3 max-w-2xl text-center text-gray-600">매장의 규모에 맞는 요금제를 선택하세요. 요금제는 관리자 페이지에서 언제든지 변경하거나 해지할 수 있습니다.</p>
        <div className="mt-10">
          <PricingSection />
        </div>
      </section>
    </SiteLayout>
  );
}
