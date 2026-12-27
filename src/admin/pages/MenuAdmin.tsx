import { useState } from 'react';
import type { Category, MenuItem, MenuOption } from '@shared/types';
import { api, ApiError, won } from '@/lib/api';
import { Badge, Card, ErrorBox, Loading, btnGhost, btnNavy, btnPrimary, input, useFetch } from '../ui';
import { asArray } from './Orders';

type Form = Omit<MenuItem, 'ingredients' | 'allergens' | 'tags'> & { ingredients: string; allergens: string; tags: string };

const blank = (storeId: string, category: string): Form => ({
  id: '',
  storeId,
  name: '',
  category,
  image: '',
  price: 0,
  description: '',
  easyDescription: '',
  ingredients: '',
  allergens: '',
  spicyLevel: 0,
  softness: 2,
  setAvailable: false,
  setPriceDelta: 0,
  options: [],
  soldOut: false,
  recommended: false,
  setUpcharge: 0,
  isDefaultSetSide: false,
  isDefaultSetDrink: false,
  tags: '',
});

const toForm = (m: MenuItem): Form => ({
  ...m,
  ingredients: (m.ingredients ?? []).join(', '),
  allergens: (m.allergens ?? []).join(', '),
  tags: (m.tags ?? []).join(', '),
});
const split = (s: string) =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
const fromForm = (f: Form): MenuItem => ({ ...f, ingredients: split(f.ingredients), allergens: split(f.allergens), tags: split(f.tags) });

export default function MenuAdmin({ storeId }: { storeId: string }) {
  const { data, error, loading, reload } = useFetch<any>(`/stores/${storeId}/menu`);
  const config = useFetch<any>(`/stores/${storeId}/kiosk-config`);
  const menu = asArray<MenuItem>(data, 'menu');
  const allCategories: Category[] = data?.categories ?? config.data?.categories ?? [];
  const categories = allCategories.filter((c) => c.id !== 'recommend');
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState<Form | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fail = (e: unknown, fallback: string) => setMsg(e instanceof ApiError ? e.message : fallback);

  const patch = async (m: MenuItem, change: Partial<MenuItem>) => {
    try {
      await api(`/stores/${storeId}/menu/${m.id}`, { method: 'PUT', body: { ...m, ...change } });
      setMsg(null);
      reload();
    } catch (e) {
      fail(e, '메뉴를 수정하지 못했습니다.');
    }
  };
  const remove = async (m: MenuItem) => {
    if (!window.confirm(`'${m.name}' 메뉴를 삭제하시겠습니까?`)) return;
    try {
      await api(`/stores/${storeId}/menu/${m.id}`, { method: 'DELETE' });
      reload();
    } catch (e) {
      fail(e, '메뉴를 삭제하지 못했습니다.');
    }
  };
  const save = async () => {
    if (!form) return;
    if (!form.name.trim()) return setMsg('메뉴 이름을 입력해 주세요.');
    setBusy(true);
    try {
      const body = fromForm(form);
      if (isNew) await api(`/stores/${storeId}/menu`, { method: 'POST', body });
      else await api(`/stores/${storeId}/menu/${form.id}`, { method: 'PUT', body });
      setForm(null);
      setMsg(null);
      reload();
    } catch (e) {
      fail(e, '메뉴를 저장하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  };
  const onImage = (file: File | undefined) => {
    if (!file || !form) return;
    if (file.size > 1_500_000) return setMsg('이미지는 1.5MB 이하의 파일만 올릴 수 있습니다.');
    const reader = new FileReader();
    reader.onload = () => setForm((f) => (f ? { ...f, image: String(reader.result) } : f));
    reader.readAsDataURL(file);
  };
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const setOption = (i: number, change: Partial<MenuOption>) =>
    setForm((f) => (f ? { ...f, options: f.options.map((o, idx) => (idx === i ? { ...o, ...change } : o)) } : f));

  const shown = menu.filter((m) => !filter || m.category === filter);
  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? id;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-navy">메뉴 관리</h1>
        <button
          onClick={() => {
            setForm(blank(storeId, String(categories[0]?.id ?? 'burger')));
            setIsNew(true);
          }}
          className={btnPrimary}
        >
          + 메뉴 추가
        </button>
      </div>
      <p className="text-sm text-gray-500">
        이곳에서 수정한 가격, 품절 상태, 메뉴 정보는 키오스크와 AI 안내원에게 반영됩니다.
      </p>
      <CategoryManager storeId={storeId} categories={allCategories} menu={menu} onSaved={() => (reload(), config.reload())} onError={(t) => setMsg(t)} />
      {msg && <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{msg}</div>}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && loading && <Loading />}

      {form && (
        <Card title={isNew ? '메뉴 추가' : `메뉴 수정: ${form.name}`}>
          <div className="grid gap-3 text-sm md:grid-cols-3">
            <label>
              메뉴 이름
              <input className={input} value={form.name} onChange={(e) => set('name', e.target.value)} />
            </label>
            <label>
              카테고리
              <select className={input} value={form.category} onChange={(e) => set('category', e.target.value)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              단품 가격(원)
              <input type="number" min={0} step={100} className={input} value={form.price} onChange={(e) => set('price', Number(e.target.value))} />
            </label>
            <label className="md:col-span-3">
              설명
              <input className={input} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </label>
            <label className="md:col-span-3">
              쉬운 설명 (접근성 모드에서 표시)
              <input className={input} value={form.easyDescription ?? ''} onChange={(e) => set('easyDescription', e.target.value)} />
            </label>
            <label>
              재료 (쉼표로 구분)
              <input className={input} value={form.ingredients} onChange={(e) => set('ingredients', e.target.value)} />
            </label>
            <label>
              알레르기 정보 (쉼표로 구분)
              <input className={input} value={form.allergens} onChange={(e) => set('allergens', e.target.value)} />
            </label>
            <label>
              추천용 음식 특성 (쉼표로 구분)
              <input className={input} placeholder="예: beef, filling, cold" value={form.tags} onChange={(e) => set('tags', e.target.value)} />
            </label>
            <label>
              매운 정도 (0~3)
              <select className={input} value={form.spicyLevel} onChange={(e) => set('spicyLevel', Number(e.target.value) as Form['spicyLevel'])}>
                {['0 - 안 매움', '1 - 약간 매움', '2 - 매움', '3 - 아주 매움'].map((l, i) => (
                  <option key={i} value={i}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label>
              부드러운 정도 (1~3)
              <select className={input} value={form.softness} onChange={(e) => set('softness', Number(e.target.value) as Form['softness'])}>
                <option value={1}>1 - 단단함</option>
                <option value={2}>2 - 보통</option>
                <option value={3}>3 - 부드러움</option>
              </select>
            </label>
            <div>
              이미지
              <div className="flex items-center gap-3">
                {form.image && <img src={form.image} alt="" className="h-12 w-12 rounded object-cover" />}
                <input type="file" accept="image/*" onChange={(e) => onImage(e.target.files?.[0])} className="text-xs" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 md:col-span-3">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.soldOut} onChange={(e) => set('soldOut', e.target.checked)} /> 품절
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.recommended} onChange={(e) => set('recommended', e.target.checked)} /> 추천 메뉴
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.setAvailable} onChange={(e) => set('setAvailable', e.target.checked)} /> 세트 구성 가능
              </label>
              {form.setAvailable && (
                <label className="flex items-center gap-2">
                  세트 추가 금액(원)
                  <input type="number" step={100} className={`${input} w-28`} value={form.setPriceDelta} onChange={(e) => set('setPriceDelta', Number(e.target.value))} />
                </label>
              )}
            </div>
            {(form.category === 'side' || form.category === 'drink') && (
              <div className="flex flex-wrap items-center gap-4 md:col-span-3">
                <label className="flex items-center gap-2">
                  세트에서 선택할 때 추가 금액(원)
                  <input type="number" step={100} className={`${input} w-28`} value={form.setUpcharge ?? 0} onChange={(e) => set('setUpcharge', Number(e.target.value))} />
                </label>
                {form.category === 'side' && (
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={!!form.isDefaultSetSide} onChange={(e) => set('isDefaultSetSide', e.target.checked)} /> 세트의 기본 사이드
                  </label>
                )}
                {form.category === 'drink' && (
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={!!form.isDefaultSetDrink} onChange={(e) => set('isDefaultSetDrink', e.target.checked)} /> 세트의 기본 음료
                  </label>
                )}
              </div>
            )}
            <div className="md:col-span-3">
              <div className="mb-1 font-semibold">변경 가능한 옵션</div>
              {form.options.map((o, i) => (
                <div key={i} className="mb-2 flex items-center gap-2">
                  <input className={input} placeholder="옵션 이름 (예: 양파 빼기)" value={o.name} onChange={(e) => setOption(i, { name: e.target.value })} />
                  <input type="number" step={100} className={`${input} w-32`} value={o.priceDelta} onChange={(e) => setOption(i, { priceDelta: Number(e.target.value) })} />
                  <button className={btnGhost} onClick={() => set('options', form.options.filter((_, idx) => idx !== i))}>
                    삭제
                  </button>
                </div>
              ))}
              <button className={btnGhost} onClick={() => set('options', [...form.options, { id: `opt-${Date.now().toString(36)}`, name: '', priceDelta: 0 }])}>
                + 옵션 추가
              </button>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={save} disabled={busy} className={btnNavy}>
              저장
            </button>
            <button onClick={() => setForm(null)} className={btnGhost}>
              취소
            </button>
          </div>
        </Card>
      )}

      {data && (
        <Card
          title={`등록된 메뉴 ${shown.length}개`}
          right={
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-md border border-gray-300 px-2 py-1 text-sm">
              <option value="">전체 카테고리</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b text-xs text-gray-500">
                <tr>
                  <th className="py-2">메뉴</th>
                  <th>카테고리</th>
                  <th>가격</th>
                  <th>세트</th>
                  <th>알레르기</th>
                  <th>상태</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((m) => (
                  <MenuRow key={m.id} m={m} catName={catName(String(m.category))} onPatch={patch} onEdit={() => (setForm(toForm(m)), setIsNew(false), window.scrollTo({ top: 0 }))} onRemove={() => remove(m)} />
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}

function MenuRow({ m, catName, onPatch, onEdit, onRemove }: { m: MenuItem; catName: string; onPatch: (m: MenuItem, c: Partial<MenuItem>) => void; onEdit: () => void; onRemove: () => void }) {
  const [price, setPrice] = useState(String(m.price));
  const changed = Number(price) !== m.price;
  return (
    <tr className="border-b last:border-0">
      <td className="py-2">
        <div className="flex items-center gap-3">
          {m.image ? <img src={m.image} alt="" className="h-10 w-10 rounded object-cover" /> : <div className="h-10 w-10 rounded bg-gray-100" />}
          <span className="font-semibold">{m.name}</span>
          {m.recommended && <Badge tone="red">추천</Badge>}
        </div>
      </td>
      <td>{catName}</td>
      <td>
        <div className="flex items-center gap-1">
          <input type="number" step={100} min={0} value={price} onChange={(e) => setPrice(e.target.value)} className="w-24 rounded-md border border-gray-300 px-2 py-1" />
          {changed && (
            <button onClick={() => onPatch(m, { price: Number(price) })} className="rounded bg-navy px-2 py-1 text-xs text-white">
              적용
            </button>
          )}
        </div>
      </td>
      <td>{m.setAvailable ? `+${won(m.setPriceDelta)}` : '-'}</td>
      <td className="max-w-[10rem] truncate text-xs text-gray-500">{m.allergens?.join(', ') || '-'}</td>
      <td>
        <button onClick={() => onPatch(m, { soldOut: !m.soldOut })} title="눌러서 품절 상태를 변경합니다">
          {m.soldOut ? <Badge tone="red">품절</Badge> : <Badge tone="green">판매 중</Badge>}
        </button>
      </td>
      <td className="whitespace-nowrap text-right">
        <button onClick={onEdit} className="mr-2 text-navy underline">
          수정
        </button>
        <button onClick={onRemove} className="text-red-600 underline">
          삭제
        </button>
      </td>
    </tr>
  );
}

function CategoryManager({ storeId, categories, menu, onSaved, onError }: { storeId: string; categories: Category[]; menu: MenuItem[]; onSaved: () => void; onError: (text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const put = async (next: Category[]) => {
    try {
      await api(`/stores/${storeId}/categories`, { method: 'PUT', body: { categories: next.map((c, i) => ({ ...c, sortOrder: i })) } });
      onSaved();
    } catch (e) {
      onError(e instanceof ApiError ? e.message : '카테고리를 저장하지 못했습니다.');
    }
  };
  return (
    <Card title="카테고리 관리" right={<button onClick={() => setOpen(!open)} className={btnGhost}>{open ? '접기' : '펼치기'}</button>}>
      {!open ? (
        <div className="flex flex-wrap gap-2 text-sm">
          {categories.map((c) => (
            <Badge key={c.id}>{c.name}</Badge>
          ))}
        </div>
      ) : (
        <div className="space-y-2 text-sm">
          {categories.map((c, i) => {
            const count = menu.filter((m) => m.category === c.id).length;
            const fixed = c.id === 'recommend';
            return (
              <div key={c.id} className="flex items-center gap-2">
                <input className={`${input} w-48`} defaultValue={c.name} onBlur={(e) => e.target.value.trim() && e.target.value !== c.name && put(categories.map((x) => (x.id === c.id ? { ...x, name: e.target.value.trim() } : x)))} />
                <span className="w-24 text-xs text-gray-500">{fixed ? '추천 표시 메뉴' : `메뉴 ${count}개`}</span>
                <button disabled={i === 0} className={btnGhost} onClick={() => put(categories.map((x, k) => (k === i - 1 ? c : k === i ? categories[i - 1] : x)))}>
                  위로
                </button>
                {!fixed && (
                  <button
                    disabled={count > 0}
                    title={count > 0 ? '메뉴가 남아 있는 카테고리는 삭제할 수 없습니다' : ''}
                    className={btnGhost}
                    onClick={() => put(categories.filter((x) => x.id !== c.id))}
                  >
                    삭제
                  </button>
                )}
              </div>
            );
          })}
          <form
            className="flex items-center gap-2 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              put([...categories, { id: '', name: name.trim(), sortOrder: categories.length }]);
              setName('');
            }}
          >
            <input className={`${input} w-48`} placeholder="새 카테고리 이름" value={name} onChange={(e) => setName(e.target.value)} />
            <button className={btnNavy}>카테고리 추가</button>
          </form>
        </div>
      )}
    </Card>
  );
}
