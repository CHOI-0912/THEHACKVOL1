import { DEMO_STORE_ID } from './types';
import type { Category, MenuItem, MenuOption, StoreSettings } from './types';

// 데모 매장(가상의 브랜드 '온버거')의 예시 메뉴. 실제 매장 데이터가 아닌 예시 데이터이다.

export const SEED_CATEGORIES: Category[] = [
  { id: 'recommend', name: '추천 메뉴', sortOrder: 0 },
  { id: 'burger', name: '햄버거', sortOrder: 1 },
  { id: 'chicken', name: '치킨', sortOrder: 2 },
  { id: 'side', name: '사이드', sortOrder: 3 },
  { id: 'drink', name: '음료', sortOrder: 4 },
  { id: 'dessert', name: '디저트', sortOrder: 5 },
];

const BURGER_OPTIONS: MenuOption[] = [
  { id: 'no-onion', name: '양파 빼기', priceDelta: 0 },
  { id: 'no-pickle', name: '피클 빼기', priceDelta: 0 },
  { id: 'less-sauce', name: '소스 적게', priceDelta: 0 },
  { id: 'add-cheese', name: '치즈 추가', priceDelta: 500 },
];

type Required_ = Pick<MenuItem, 'id' | 'name' | 'category' | 'price' | 'description' | 'ingredients' | 'allergens'>;

function item(p: Required_ & Partial<MenuItem>): MenuItem {
  return {
    storeId: DEMO_STORE_ID,
    image: `/food/${p.id}.webp`,
    spicyLevel: 0,
    softness: 2,
    setAvailable: false,
    setPriceDelta: 0,
    options: [],
    soldOut: false,
    recommended: false,
    ...p,
  };
}

function burger(p: Required_ & Partial<MenuItem>): MenuItem {
  return item({ setAvailable: true, setPriceDelta: 2500, options: BURGER_OPTIONS, ...p });
}

export const SEED_MENU: MenuItem[] = [
  // 햄버거
  burger({
    id: 'bulgogi-burger', name: '불고기버거', category: 'burger', price: 4500, recommended: true,
    description: '달콤한 불고기 소스와 소고기 패티',
    easyDescription: '달콤한 간장 양념 소고기가 들어간 빵',
    ingredients: ['소고기 패티', '불고기 소스', '양상추', '양파', '마요네즈', '빵'],
    allergens: ['소고기', '밀', '대두', '달걀'], softness: 3, tags: ['beef', 'sweet', 'popular'],
  }),
  burger({
    id: 'chicken-burger', name: '치킨버거', category: 'burger', price: 4800, recommended: true,
    description: '바삭한 닭가슴살 패티와 고소한 마요 소스',
    easyDescription: '바삭하게 튀긴 닭고기가 들어간 빵',
    ingredients: ['닭가슴살 패티', '양상추', '마요네즈', '빵'],
    allergens: ['닭고기', '밀', '대두', '달걀'], softness: 2, tags: ['chicken', 'crispy'],
  }),
  burger({
    id: 'cheese-burger', name: '치즈버거', category: 'burger', price: 4200,
    description: '소고기 패티 위에 녹아내린 체다 치즈',
    easyDescription: '소고기와 치즈가 들어간 기본 빵',
    ingredients: ['소고기 패티', '체다 치즈', '피클', '양파', '케첩', '빵'],
    allergens: ['소고기', '우유', '밀', '대두'], softness: 3, tags: ['beef', 'cheese'],
  }),
  burger({
    id: 'double-beef-burger', name: '더블비프버거', category: 'burger', price: 6900, recommended: true,
    description: '소고기 패티 두 장으로 든든하게',
    easyDescription: '소고기가 두 장 들어가서 양이 많은 빵',
    ingredients: ['소고기 패티 2장', '체다 치즈', '양상추', '토마토', '양파', '특제 소스', '빵'],
    allergens: ['소고기', '우유', '밀', '대두', '달걀', '토마토'], softness: 2, tags: ['beef', 'filling', 'cheese'],
  }),
  burger({
    id: 'shrimp-burger', name: '새우버거', category: 'burger', price: 4900,
    description: '통새우 패티와 타르타르 소스',
    easyDescription: '튀긴 새우가 들어간 빵',
    ingredients: ['새우 패티', '양상추', '타르타르 소스', '빵'],
    allergens: ['새우', '밀', '대두', '달걀'], softness: 3, tags: ['seafood', 'crispy'],
  }),
  burger({
    id: 'spicy-chicken-burger', name: '매콤치킨버거', category: 'burger', price: 5200,
    description: '매콤한 양념의 통닭다리살 패티',
    easyDescription: '매운 양념을 한 닭고기가 들어간 빵',
    ingredients: ['닭다리살 패티', '매운 소스', '양상추', '피클', '빵'],
    allergens: ['닭고기', '밀', '대두', '달걀'], spicyLevel: 2, softness: 2, tags: ['chicken', 'spicy'],
  }),
  burger({
    id: 'bacon-egg-burger', name: '베이컨에그버거', category: 'burger', price: 5900,
    description: '베이컨과 달걀프라이를 올린 소고기 버거',
    easyDescription: '소고기에 베이컨과 달걀을 올린 빵',
    ingredients: ['소고기 패티', '베이컨', '달걀프라이', '체다 치즈', '양상추', '빵'],
    allergens: ['소고기', '돼지고기', '달걀', '우유', '밀', '대두'], softness: 2, tags: ['beef', 'filling'],
  }),
  burger({
    id: 'mushroom-beef-burger', name: '머쉬룸비프버거', category: 'burger', price: 6200,
    description: '구운 양송이와 소고기 패티, 크림 소스',
    easyDescription: '구운 버섯과 소고기가 들어간 부드러운 빵',
    ingredients: ['소고기 패티', '양송이버섯', '크림 소스', '양파', '빵'],
    allergens: ['소고기', '우유', '밀', '대두'], softness: 3, tags: ['beef', 'new'],
  }),
  burger({
    id: 'bbq-beef-burger', name: '바비큐비프버거', category: 'burger', price: 5400,
    description: '훈제 향 바비큐 소스와 소고기 패티',
    easyDescription: '달콤하고 진한 바비큐 양념 소고기가 들어간 빵',
    ingredients: ['소고기 패티', '바비큐 소스', '양상추', '양파', '피클', '빵'],
    allergens: ['소고기', '밀', '대두'], softness: 2, tags: ['beef', 'sweet'],
  }),
  burger({
    id: 'crispy-chicken-burger', name: '크리스피치킨버거', category: 'burger', price: 5000,
    description: '두툼하고 바삭한 닭가슴살 패티와 머스터드 소스',
    easyDescription: '바삭하게 튀긴 닭고기가 들어간 빵',
    ingredients: ['닭가슴살 패티', '머스터드 소스', '양상추', '피클', '빵'],
    allergens: ['닭고기', '밀', '대두', '달걀'], softness: 2, tags: ['chicken', 'crispy'],
  }),

  // 치킨
  item({
    id: 'fried-chicken', name: '후라이드치킨 2조각', category: 'chicken', price: 5400, recommended: true,
    description: '겉은 바삭하고 속은 촉촉한 치킨 2조각',
    easyDescription: '바삭하게 튀긴 닭고기 두 조각',
    ingredients: ['닭고기', '튀김옷'], allergens: ['닭고기', '밀', '대두'], softness: 2, tags: ['chicken', 'crispy'],
  }),
  item({
    id: 'spicy-fried-chicken', name: '매운양념치킨 2조각', category: 'chicken', price: 5700,
    description: '매콤달콤한 양념을 버무린 치킨 2조각',
    easyDescription: '매운 양념을 바른 닭고기 두 조각',
    ingredients: ['닭고기', '튀김옷', '매운 양념'], allergens: ['닭고기', '밀', '대두'], spicyLevel: 3, softness: 2, tags: ['chicken', 'spicy'],
  }),
  item({
    id: 'chicken-tenders', name: '치킨텐더 4조각', category: 'chicken', price: 3900,
    description: '뼈 없는 닭안심 튀김 4조각',
    easyDescription: '뼈가 없어서 먹기 편한 닭고기 튀김',
    ingredients: ['닭안심', '튀김옷'], allergens: ['닭고기', '밀', '대두'], softness: 3, tags: ['chicken', 'boneless'],
  }),
  item({
    id: 'chicken-nuggets', name: '치킨너겟 6조각', category: 'chicken', price: 2900,
    description: '한입 크기의 부드러운 너겟 6조각',
    easyDescription: '한입 크기의 부드러운 닭고기 튀김',
    ingredients: ['닭고기', '튀김옷'], allergens: ['닭고기', '밀', '대두'], softness: 3, tags: ['chicken', 'boneless', 'light'],
  }),
  item({
    id: 'soy-garlic-wings', name: '간장마늘윙 5조각', category: 'chicken', price: 5900, soldOut: true,
    description: '간장 마늘 소스를 입힌 닭날개 5조각',
    easyDescription: '짭짤한 간장 양념 닭날개',
    ingredients: ['닭날개', '간장 소스', '마늘'], allergens: ['닭고기', '밀', '대두'], softness: 2, tags: ['chicken'],
  }),

  // 사이드
  item({
    id: 'french-fries', name: '감자튀김', category: 'side', price: 2200, isDefaultSetSide: true, setUpcharge: 0,
    description: '바삭하게 튀긴 감자튀김',
    easyDescription: '길게 썰어 튀긴 감자',
    ingredients: ['감자', '소금'], allergens: [], softness: 2, tags: ['potato'],
  }),
  item({
    id: 'cheese-sticks', name: '치즈스틱 2조각', category: 'side', price: 2600, setUpcharge: 500,
    description: '쭉 늘어나는 모짜렐라 치즈스틱',
    easyDescription: '속에 치즈가 들어간 튀김',
    ingredients: ['모짜렐라 치즈', '튀김옷'], allergens: ['우유', '밀'], softness: 3, tags: ['cheese'],
  }),
  item({
    id: 'onion-rings', name: '어니언링', category: 'side', price: 2500, setUpcharge: 500,
    description: '달콤한 양파를 바삭하게 튀긴 어니언링',
    easyDescription: '동그란 양파 튀김',
    ingredients: ['양파', '튀김옷'], allergens: ['밀'], softness: 2, tags: ['crispy'],
  }),
  item({
    id: 'corn-salad', name: '콘샐러드', category: 'side', price: 2000, setUpcharge: 0,
    description: '달콤한 옥수수와 마요네즈 샐러드',
    easyDescription: '달콤한 옥수수 무침',
    ingredients: ['옥수수', '마요네즈'], allergens: ['달걀', '대두'], softness: 3, tags: ['light', 'cold'],
  }),
  item({
    id: 'coleslaw', name: '코울슬로', category: 'side', price: 2000, setUpcharge: 0,
    description: '아삭한 양배추 샐러드',
    easyDescription: '잘게 썬 양배추 무침',
    ingredients: ['양배추', '당근', '마요네즈'], allergens: ['달걀', '대두'], softness: 2, tags: ['light', 'cold'],
  }),
  item({
    id: 'sweet-potato-fries', name: '고구마튀김', category: 'side', price: 2800, setUpcharge: 700,
    description: '달콤한 고구마를 튀긴 사이드',
    easyDescription: '달콤한 고구마 튀김',
    ingredients: ['고구마'], allergens: [], softness: 3, tags: ['sweet'],
  }),

  // 음료
  item({
    id: 'cola', name: '콜라', category: 'drink', price: 2000, isDefaultSetDrink: true, setUpcharge: 0,
    description: '시원한 탄산음료', easyDescription: '검은색 탄산음료',
    ingredients: ['탄산수', '설탕'], allergens: [], softness: 3, tags: ['cold', 'soda'],
  }),
  item({
    id: 'cider', name: '사이다', category: 'drink', price: 2000, setUpcharge: 0,
    description: '청량한 레몬라임 탄산음료', easyDescription: '투명한 탄산음료',
    ingredients: ['탄산수', '설탕'], allergens: [], softness: 3, tags: ['cold', 'soda'],
  }),
  item({
    id: 'zero-cola', name: '제로콜라', category: 'drink', price: 2000, setUpcharge: 0,
    description: '설탕이 들어가지 않은 콜라', easyDescription: '설탕이 없는 콜라',
    ingredients: ['탄산수', '감미료'], allergens: [], softness: 3, tags: ['cold', 'soda', 'sugar-free'],
  }),
  item({
    id: 'orange-juice', name: '오렌지주스', category: 'drink', price: 2500, setUpcharge: 500,
    description: '상큼한 오렌지주스', easyDescription: '탄산이 없는 과일 음료',
    ingredients: ['오렌지 과즙'], allergens: [], softness: 3, tags: ['cold', 'no-soda'],
  }),
  item({
    id: 'iced-americano', name: '아이스 아메리카노', category: 'drink', price: 2300, setUpcharge: 300,
    description: '시원한 아메리카노', easyDescription: '차가운 커피',
    ingredients: ['커피', '얼음'], allergens: [], softness: 3, tags: ['cold', 'coffee', 'no-soda'],
  }),
  item({
    id: 'hot-americano', name: '따뜻한 아메리카노', category: 'drink', price: 2300, setUpcharge: 300,
    description: '따뜻한 아메리카노', easyDescription: '따뜻한 커피',
    ingredients: ['커피'], allergens: [], softness: 3, tags: ['hot', 'coffee', 'no-soda'],
  }),
  item({
    id: 'milk', name: '우유', category: 'drink', price: 1800, setUpcharge: 0,
    description: '신선한 흰 우유', easyDescription: '흰 우유',
    ingredients: ['우유'], allergens: ['우유'], softness: 3, tags: ['cold', 'no-soda'],
  }),
  item({
    id: 'iced-tea', name: '복숭아 아이스티', category: 'drink', price: 2200, setUpcharge: 200,
    description: '달콤한 복숭아 아이스티', easyDescription: '차갑고 달콤한 복숭아 차',
    ingredients: ['홍차', '복숭아 시럽'], allergens: ['복숭아'], softness: 3, tags: ['cold', 'sweet', 'no-soda'],
  }),

  // 디저트
  item({
    id: 'vanilla-cone', name: '바닐라 아이스크림콘', category: 'dessert', price: 1000,
    description: '부드러운 바닐라 소프트아이스크림', easyDescription: '과자 위에 올린 부드러운 아이스크림',
    ingredients: ['우유', '설탕', '콘 과자'], allergens: ['우유', '밀'], softness: 3, tags: ['cold', 'sweet'],
  }),
  item({
    id: 'choco-sundae', name: '초코 선데이', category: 'dessert', price: 2200,
    description: '초콜릿 시럽을 올린 컵 아이스크림', easyDescription: '초콜릿을 뿌린 컵 아이스크림',
    ingredients: ['우유', '설탕', '초콜릿 시럽'], allergens: ['우유', '대두'], softness: 3, tags: ['cold', 'sweet'],
  }),
  item({
    id: 'apple-pie', name: '애플파이', category: 'dessert', price: 1800, recommended: true,
    description: '따뜻한 사과 조림이 들어간 파이', easyDescription: '속에 사과가 들어간 따뜻한 과자',
    ingredients: ['사과', '밀가루', '설탕', '계피'], allergens: ['밀', '우유'], softness: 2, tags: ['hot', 'sweet'],
  }),
  item({
    id: 'cheese-balls', name: '치즈볼 3조각', category: 'dessert', price: 2400,
    description: '쫄깃한 찹쌀 반죽 속에 치즈가 가득', easyDescription: '쫄깃한 떡 같은 반죽에 치즈가 든 간식',
    ingredients: ['찹쌀', '모짜렐라 치즈'], allergens: ['우유', '밀'], softness: 2, tags: ['cheese', 'hot'],
  }),
  item({
    id: 'strawberry-shake', name: '딸기 쉐이크', category: 'dessert', price: 3200, soldOut: true,
    description: '딸기와 우유로 만든 시원한 쉐이크', easyDescription: '딸기와 우유를 갈아 만든 차가운 음료',
    ingredients: ['우유', '딸기', '설탕'], allergens: ['우유'], softness: 3, tags: ['cold', 'sweet'],
  }),
];

export const DEFAULT_SETTINGS: StoreSettings = {
  storeId: DEMO_STORE_ID,
  storeName: '온버거 데모점',
  logoText: 'ON BURGER',
  themeColor: '#DA291C',
  characterId: 'default',
  voice: 'noeul',
  voiceSpeed: 1,
  idleHelpSeconds: 15,
  revisitThreshold: 3,
  bounceThreshold: 2,
  repeatTapThreshold: 3,
  helpCooldownSeconds: 60,
  accessibilityFontScale: 1.35,
  terminalPosition: 'bottom-center',
  receiptPosition: 'bottom-left',
  resetSeconds: 10,
  aiDailyLimitMinutes: 120,
};
