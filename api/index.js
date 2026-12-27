var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// shared/types.ts
var DEMO_STORE_ID, EVENT_TYPES;
var init_types = __esm({
  "shared/types.ts"() {
    "use strict";
    DEMO_STORE_ID = "demo-store";
    EVENT_TYPES = [
      "session_start",
      "screen_view",
      "user_touch",
      "idle_detected",
      "help_offered",
      "help_accepted",
      "voice_started",
      "voice_ended",
      "ai_action",
      "ai_interrupted",
      "cart_updated",
      "order_confirmed",
      "payment_started",
      "payment_completed",
      "order_abandoned",
      "session_end"
    ];
  }
});

// shared/menu-seed.ts
var menu_seed_exports = {};
__export(menu_seed_exports, {
  DEFAULT_SETTINGS: () => DEFAULT_SETTINGS,
  SEED_CATEGORIES: () => SEED_CATEGORIES,
  SEED_MENU: () => SEED_MENU
});
function item(p) {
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
    ...p
  };
}
function burger(p) {
  return item({ setAvailable: true, setPriceDelta: 2500, options: BURGER_OPTIONS, ...p });
}
var SEED_CATEGORIES, BURGER_OPTIONS, SEED_MENU, DEFAULT_SETTINGS;
var init_menu_seed = __esm({
  "shared/menu-seed.ts"() {
    "use strict";
    init_types();
    SEED_CATEGORIES = [
      { id: "recommend", name: "\uCD94\uCC9C \uBA54\uB274", sortOrder: 0 },
      { id: "burger", name: "\uD584\uBC84\uAC70", sortOrder: 1 },
      { id: "chicken", name: "\uCE58\uD0A8", sortOrder: 2 },
      { id: "side", name: "\uC0AC\uC774\uB4DC", sortOrder: 3 },
      { id: "drink", name: "\uC74C\uB8CC", sortOrder: 4 },
      { id: "dessert", name: "\uB514\uC800\uD2B8", sortOrder: 5 }
    ];
    BURGER_OPTIONS = [
      { id: "no-onion", name: "\uC591\uD30C \uBE7C\uAE30", priceDelta: 0 },
      { id: "no-pickle", name: "\uD53C\uD074 \uBE7C\uAE30", priceDelta: 0 },
      { id: "less-sauce", name: "\uC18C\uC2A4 \uC801\uAC8C", priceDelta: 0 },
      { id: "add-cheese", name: "\uCE58\uC988 \uCD94\uAC00", priceDelta: 500 }
    ];
    SEED_MENU = [
      // 햄버거
      burger({
        id: "bulgogi-burger",
        name: "\uBD88\uACE0\uAE30\uBC84\uAC70",
        category: "burger",
        price: 4500,
        recommended: true,
        description: "\uB2EC\uCF64\uD55C \uBD88\uACE0\uAE30 \uC18C\uC2A4\uC640 \uC18C\uACE0\uAE30 \uD328\uD2F0",
        easyDescription: "\uB2EC\uCF64\uD55C \uAC04\uC7A5 \uC591\uB150 \uC18C\uACE0\uAE30\uAC00 \uB4E4\uC5B4\uAC04 \uBE75",
        ingredients: ["\uC18C\uACE0\uAE30 \uD328\uD2F0", "\uBD88\uACE0\uAE30 \uC18C\uC2A4", "\uC591\uC0C1\uCD94", "\uC591\uD30C", "\uB9C8\uC694\uB124\uC988", "\uBE75"],
        allergens: ["\uC18C\uACE0\uAE30", "\uBC00", "\uB300\uB450", "\uB2EC\uAC40"],
        softness: 3,
        tags: ["beef", "sweet", "popular"]
      }),
      burger({
        id: "chicken-burger",
        name: "\uCE58\uD0A8\uBC84\uAC70",
        category: "burger",
        price: 4800,
        recommended: true,
        description: "\uBC14\uC0AD\uD55C \uB2ED\uAC00\uC2B4\uC0B4 \uD328\uD2F0\uC640 \uACE0\uC18C\uD55C \uB9C8\uC694 \uC18C\uC2A4",
        easyDescription: "\uBC14\uC0AD\uD558\uAC8C \uD280\uAE34 \uB2ED\uACE0\uAE30\uAC00 \uB4E4\uC5B4\uAC04 \uBE75",
        ingredients: ["\uB2ED\uAC00\uC2B4\uC0B4 \uD328\uD2F0", "\uC591\uC0C1\uCD94", "\uB9C8\uC694\uB124\uC988", "\uBE75"],
        allergens: ["\uB2ED\uACE0\uAE30", "\uBC00", "\uB300\uB450", "\uB2EC\uAC40"],
        softness: 2,
        tags: ["chicken", "crispy"]
      }),
      burger({
        id: "cheese-burger",
        name: "\uCE58\uC988\uBC84\uAC70",
        category: "burger",
        price: 4200,
        description: "\uC18C\uACE0\uAE30 \uD328\uD2F0 \uC704\uC5D0 \uB179\uC544\uB0B4\uB9B0 \uCCB4\uB2E4 \uCE58\uC988",
        easyDescription: "\uC18C\uACE0\uAE30\uC640 \uCE58\uC988\uAC00 \uB4E4\uC5B4\uAC04 \uAE30\uBCF8 \uBE75",
        ingredients: ["\uC18C\uACE0\uAE30 \uD328\uD2F0", "\uCCB4\uB2E4 \uCE58\uC988", "\uD53C\uD074", "\uC591\uD30C", "\uCF00\uCCA9", "\uBE75"],
        allergens: ["\uC18C\uACE0\uAE30", "\uC6B0\uC720", "\uBC00", "\uB300\uB450"],
        softness: 3,
        tags: ["beef", "cheese"]
      }),
      burger({
        id: "double-beef-burger",
        name: "\uB354\uBE14\uBE44\uD504\uBC84\uAC70",
        category: "burger",
        price: 6900,
        recommended: true,
        description: "\uC18C\uACE0\uAE30 \uD328\uD2F0 \uB450 \uC7A5\uC73C\uB85C \uB4E0\uB4E0\uD558\uAC8C",
        easyDescription: "\uC18C\uACE0\uAE30\uAC00 \uB450 \uC7A5 \uB4E4\uC5B4\uAC00\uC11C \uC591\uC774 \uB9CE\uC740 \uBE75",
        ingredients: ["\uC18C\uACE0\uAE30 \uD328\uD2F0 2\uC7A5", "\uCCB4\uB2E4 \uCE58\uC988", "\uC591\uC0C1\uCD94", "\uD1A0\uB9C8\uD1A0", "\uC591\uD30C", "\uD2B9\uC81C \uC18C\uC2A4", "\uBE75"],
        allergens: ["\uC18C\uACE0\uAE30", "\uC6B0\uC720", "\uBC00", "\uB300\uB450", "\uB2EC\uAC40", "\uD1A0\uB9C8\uD1A0"],
        softness: 2,
        tags: ["beef", "filling", "cheese"]
      }),
      burger({
        id: "shrimp-burger",
        name: "\uC0C8\uC6B0\uBC84\uAC70",
        category: "burger",
        price: 4900,
        description: "\uD1B5\uC0C8\uC6B0 \uD328\uD2F0\uC640 \uD0C0\uB974\uD0C0\uB974 \uC18C\uC2A4",
        easyDescription: "\uD280\uAE34 \uC0C8\uC6B0\uAC00 \uB4E4\uC5B4\uAC04 \uBE75",
        ingredients: ["\uC0C8\uC6B0 \uD328\uD2F0", "\uC591\uC0C1\uCD94", "\uD0C0\uB974\uD0C0\uB974 \uC18C\uC2A4", "\uBE75"],
        allergens: ["\uC0C8\uC6B0", "\uBC00", "\uB300\uB450", "\uB2EC\uAC40"],
        softness: 3,
        tags: ["seafood", "crispy"]
      }),
      burger({
        id: "spicy-chicken-burger",
        name: "\uB9E4\uCF64\uCE58\uD0A8\uBC84\uAC70",
        category: "burger",
        price: 5200,
        description: "\uB9E4\uCF64\uD55C \uC591\uB150\uC758 \uD1B5\uB2ED\uB2E4\uB9AC\uC0B4 \uD328\uD2F0",
        easyDescription: "\uB9E4\uC6B4 \uC591\uB150\uC744 \uD55C \uB2ED\uACE0\uAE30\uAC00 \uB4E4\uC5B4\uAC04 \uBE75",
        ingredients: ["\uB2ED\uB2E4\uB9AC\uC0B4 \uD328\uD2F0", "\uB9E4\uC6B4 \uC18C\uC2A4", "\uC591\uC0C1\uCD94", "\uD53C\uD074", "\uBE75"],
        allergens: ["\uB2ED\uACE0\uAE30", "\uBC00", "\uB300\uB450", "\uB2EC\uAC40"],
        spicyLevel: 2,
        softness: 2,
        tags: ["chicken", "spicy"]
      }),
      burger({
        id: "bacon-egg-burger",
        name: "\uBCA0\uC774\uCEE8\uC5D0\uADF8\uBC84\uAC70",
        category: "burger",
        price: 5900,
        description: "\uBCA0\uC774\uCEE8\uACFC \uB2EC\uAC40\uD504\uB77C\uC774\uB97C \uC62C\uB9B0 \uC18C\uACE0\uAE30 \uBC84\uAC70",
        easyDescription: "\uC18C\uACE0\uAE30\uC5D0 \uBCA0\uC774\uCEE8\uACFC \uB2EC\uAC40\uC744 \uC62C\uB9B0 \uBE75",
        ingredients: ["\uC18C\uACE0\uAE30 \uD328\uD2F0", "\uBCA0\uC774\uCEE8", "\uB2EC\uAC40\uD504\uB77C\uC774", "\uCCB4\uB2E4 \uCE58\uC988", "\uC591\uC0C1\uCD94", "\uBE75"],
        allergens: ["\uC18C\uACE0\uAE30", "\uB3FC\uC9C0\uACE0\uAE30", "\uB2EC\uAC40", "\uC6B0\uC720", "\uBC00", "\uB300\uB450"],
        softness: 2,
        tags: ["beef", "filling"]
      }),
      burger({
        id: "mushroom-beef-burger",
        name: "\uBA38\uC26C\uB8F8\uBE44\uD504\uBC84\uAC70",
        category: "burger",
        price: 6200,
        description: "\uAD6C\uC6B4 \uC591\uC1A1\uC774\uC640 \uC18C\uACE0\uAE30 \uD328\uD2F0, \uD06C\uB9BC \uC18C\uC2A4",
        easyDescription: "\uAD6C\uC6B4 \uBC84\uC12F\uACFC \uC18C\uACE0\uAE30\uAC00 \uB4E4\uC5B4\uAC04 \uBD80\uB4DC\uB7EC\uC6B4 \uBE75",
        ingredients: ["\uC18C\uACE0\uAE30 \uD328\uD2F0", "\uC591\uC1A1\uC774\uBC84\uC12F", "\uD06C\uB9BC \uC18C\uC2A4", "\uC591\uD30C", "\uBE75"],
        allergens: ["\uC18C\uACE0\uAE30", "\uC6B0\uC720", "\uBC00", "\uB300\uB450"],
        softness: 3,
        tags: ["beef", "new"]
      }),
      burger({
        id: "bbq-beef-burger",
        name: "\uBC14\uBE44\uD050\uBE44\uD504\uBC84\uAC70",
        category: "burger",
        price: 5400,
        description: "\uD6C8\uC81C \uD5A5 \uBC14\uBE44\uD050 \uC18C\uC2A4\uC640 \uC18C\uACE0\uAE30 \uD328\uD2F0",
        easyDescription: "\uB2EC\uCF64\uD558\uACE0 \uC9C4\uD55C \uBC14\uBE44\uD050 \uC591\uB150 \uC18C\uACE0\uAE30\uAC00 \uB4E4\uC5B4\uAC04 \uBE75",
        ingredients: ["\uC18C\uACE0\uAE30 \uD328\uD2F0", "\uBC14\uBE44\uD050 \uC18C\uC2A4", "\uC591\uC0C1\uCD94", "\uC591\uD30C", "\uD53C\uD074", "\uBE75"],
        allergens: ["\uC18C\uACE0\uAE30", "\uBC00", "\uB300\uB450"],
        softness: 2,
        tags: ["beef", "sweet"]
      }),
      burger({
        id: "crispy-chicken-burger",
        name: "\uD06C\uB9AC\uC2A4\uD53C\uCE58\uD0A8\uBC84\uAC70",
        category: "burger",
        price: 5e3,
        description: "\uB450\uD23C\uD558\uACE0 \uBC14\uC0AD\uD55C \uB2ED\uAC00\uC2B4\uC0B4 \uD328\uD2F0\uC640 \uBA38\uC2A4\uD130\uB4DC \uC18C\uC2A4",
        easyDescription: "\uBC14\uC0AD\uD558\uAC8C \uD280\uAE34 \uB2ED\uACE0\uAE30\uAC00 \uB4E4\uC5B4\uAC04 \uBE75",
        ingredients: ["\uB2ED\uAC00\uC2B4\uC0B4 \uD328\uD2F0", "\uBA38\uC2A4\uD130\uB4DC \uC18C\uC2A4", "\uC591\uC0C1\uCD94", "\uD53C\uD074", "\uBE75"],
        allergens: ["\uB2ED\uACE0\uAE30", "\uBC00", "\uB300\uB450", "\uB2EC\uAC40"],
        softness: 2,
        tags: ["chicken", "crispy"]
      }),
      // 치킨
      item({
        id: "fried-chicken",
        name: "\uD6C4\uB77C\uC774\uB4DC\uCE58\uD0A8 2\uC870\uAC01",
        category: "chicken",
        price: 5400,
        recommended: true,
        description: "\uAC89\uC740 \uBC14\uC0AD\uD558\uACE0 \uC18D\uC740 \uCD09\uCD09\uD55C \uCE58\uD0A8 2\uC870\uAC01",
        easyDescription: "\uBC14\uC0AD\uD558\uAC8C \uD280\uAE34 \uB2ED\uACE0\uAE30 \uB450 \uC870\uAC01",
        ingredients: ["\uB2ED\uACE0\uAE30", "\uD280\uAE40\uC637"],
        allergens: ["\uB2ED\uACE0\uAE30", "\uBC00", "\uB300\uB450"],
        softness: 2,
        tags: ["chicken", "crispy"]
      }),
      item({
        id: "spicy-fried-chicken",
        name: "\uB9E4\uC6B4\uC591\uB150\uCE58\uD0A8 2\uC870\uAC01",
        category: "chicken",
        price: 5700,
        description: "\uB9E4\uCF64\uB2EC\uCF64\uD55C \uC591\uB150\uC744 \uBC84\uBB34\uB9B0 \uCE58\uD0A8 2\uC870\uAC01",
        easyDescription: "\uB9E4\uC6B4 \uC591\uB150\uC744 \uBC14\uB978 \uB2ED\uACE0\uAE30 \uB450 \uC870\uAC01",
        ingredients: ["\uB2ED\uACE0\uAE30", "\uD280\uAE40\uC637", "\uB9E4\uC6B4 \uC591\uB150"],
        allergens: ["\uB2ED\uACE0\uAE30", "\uBC00", "\uB300\uB450"],
        spicyLevel: 3,
        softness: 2,
        tags: ["chicken", "spicy"]
      }),
      item({
        id: "chicken-tenders",
        name: "\uCE58\uD0A8\uD150\uB354 4\uC870\uAC01",
        category: "chicken",
        price: 3900,
        description: "\uBF08 \uC5C6\uB294 \uB2ED\uC548\uC2EC \uD280\uAE40 4\uC870\uAC01",
        easyDescription: "\uBF08\uAC00 \uC5C6\uC5B4\uC11C \uBA39\uAE30 \uD3B8\uD55C \uB2ED\uACE0\uAE30 \uD280\uAE40",
        ingredients: ["\uB2ED\uC548\uC2EC", "\uD280\uAE40\uC637"],
        allergens: ["\uB2ED\uACE0\uAE30", "\uBC00", "\uB300\uB450"],
        softness: 3,
        tags: ["chicken", "boneless"]
      }),
      item({
        id: "chicken-nuggets",
        name: "\uCE58\uD0A8\uB108\uAC9F 6\uC870\uAC01",
        category: "chicken",
        price: 2900,
        description: "\uD55C\uC785 \uD06C\uAE30\uC758 \uBD80\uB4DC\uB7EC\uC6B4 \uB108\uAC9F 6\uC870\uAC01",
        easyDescription: "\uD55C\uC785 \uD06C\uAE30\uC758 \uBD80\uB4DC\uB7EC\uC6B4 \uB2ED\uACE0\uAE30 \uD280\uAE40",
        ingredients: ["\uB2ED\uACE0\uAE30", "\uD280\uAE40\uC637"],
        allergens: ["\uB2ED\uACE0\uAE30", "\uBC00", "\uB300\uB450"],
        softness: 3,
        tags: ["chicken", "boneless", "light"]
      }),
      item({
        id: "soy-garlic-wings",
        name: "\uAC04\uC7A5\uB9C8\uB298\uC719 5\uC870\uAC01",
        category: "chicken",
        price: 5900,
        soldOut: true,
        description: "\uAC04\uC7A5 \uB9C8\uB298 \uC18C\uC2A4\uB97C \uC785\uD78C \uB2ED\uB0A0\uAC1C 5\uC870\uAC01",
        easyDescription: "\uC9ED\uC9E4\uD55C \uAC04\uC7A5 \uC591\uB150 \uB2ED\uB0A0\uAC1C",
        ingredients: ["\uB2ED\uB0A0\uAC1C", "\uAC04\uC7A5 \uC18C\uC2A4", "\uB9C8\uB298"],
        allergens: ["\uB2ED\uACE0\uAE30", "\uBC00", "\uB300\uB450"],
        softness: 2,
        tags: ["chicken"]
      }),
      // 사이드
      item({
        id: "french-fries",
        name: "\uAC10\uC790\uD280\uAE40",
        category: "side",
        price: 2200,
        isDefaultSetSide: true,
        setUpcharge: 0,
        description: "\uBC14\uC0AD\uD558\uAC8C \uD280\uAE34 \uAC10\uC790\uD280\uAE40",
        easyDescription: "\uAE38\uAC8C \uC370\uC5B4 \uD280\uAE34 \uAC10\uC790",
        ingredients: ["\uAC10\uC790", "\uC18C\uAE08"],
        allergens: [],
        softness: 2,
        tags: ["potato"]
      }),
      item({
        id: "cheese-sticks",
        name: "\uCE58\uC988\uC2A4\uD2F1 2\uC870\uAC01",
        category: "side",
        price: 2600,
        setUpcharge: 500,
        description: "\uCB49 \uB298\uC5B4\uB098\uB294 \uBAA8\uC9DC\uB810\uB77C \uCE58\uC988\uC2A4\uD2F1",
        easyDescription: "\uC18D\uC5D0 \uCE58\uC988\uAC00 \uB4E4\uC5B4\uAC04 \uD280\uAE40",
        ingredients: ["\uBAA8\uC9DC\uB810\uB77C \uCE58\uC988", "\uD280\uAE40\uC637"],
        allergens: ["\uC6B0\uC720", "\uBC00"],
        softness: 3,
        tags: ["cheese"]
      }),
      item({
        id: "onion-rings",
        name: "\uC5B4\uB2C8\uC5B8\uB9C1",
        category: "side",
        price: 2500,
        setUpcharge: 500,
        description: "\uB2EC\uCF64\uD55C \uC591\uD30C\uB97C \uBC14\uC0AD\uD558\uAC8C \uD280\uAE34 \uC5B4\uB2C8\uC5B8\uB9C1",
        easyDescription: "\uB3D9\uADF8\uB780 \uC591\uD30C \uD280\uAE40",
        ingredients: ["\uC591\uD30C", "\uD280\uAE40\uC637"],
        allergens: ["\uBC00"],
        softness: 2,
        tags: ["crispy"]
      }),
      item({
        id: "corn-salad",
        name: "\uCF58\uC0D0\uB7EC\uB4DC",
        category: "side",
        price: 2e3,
        setUpcharge: 0,
        description: "\uB2EC\uCF64\uD55C \uC625\uC218\uC218\uC640 \uB9C8\uC694\uB124\uC988 \uC0D0\uB7EC\uB4DC",
        easyDescription: "\uB2EC\uCF64\uD55C \uC625\uC218\uC218 \uBB34\uCE68",
        ingredients: ["\uC625\uC218\uC218", "\uB9C8\uC694\uB124\uC988"],
        allergens: ["\uB2EC\uAC40", "\uB300\uB450"],
        softness: 3,
        tags: ["light", "cold"]
      }),
      item({
        id: "coleslaw",
        name: "\uCF54\uC6B8\uC2AC\uB85C",
        category: "side",
        price: 2e3,
        setUpcharge: 0,
        description: "\uC544\uC0AD\uD55C \uC591\uBC30\uCD94 \uC0D0\uB7EC\uB4DC",
        easyDescription: "\uC798\uAC8C \uC36C \uC591\uBC30\uCD94 \uBB34\uCE68",
        ingredients: ["\uC591\uBC30\uCD94", "\uB2F9\uADFC", "\uB9C8\uC694\uB124\uC988"],
        allergens: ["\uB2EC\uAC40", "\uB300\uB450"],
        softness: 2,
        tags: ["light", "cold"]
      }),
      item({
        id: "sweet-potato-fries",
        name: "\uACE0\uAD6C\uB9C8\uD280\uAE40",
        category: "side",
        price: 2800,
        setUpcharge: 700,
        description: "\uB2EC\uCF64\uD55C \uACE0\uAD6C\uB9C8\uB97C \uD280\uAE34 \uC0AC\uC774\uB4DC",
        easyDescription: "\uB2EC\uCF64\uD55C \uACE0\uAD6C\uB9C8 \uD280\uAE40",
        ingredients: ["\uACE0\uAD6C\uB9C8"],
        allergens: [],
        softness: 3,
        tags: ["sweet"]
      }),
      // 음료
      item({
        id: "cola",
        name: "\uCF5C\uB77C",
        category: "drink",
        price: 2e3,
        isDefaultSetDrink: true,
        setUpcharge: 0,
        description: "\uC2DC\uC6D0\uD55C \uD0C4\uC0B0\uC74C\uB8CC",
        easyDescription: "\uAC80\uC740\uC0C9 \uD0C4\uC0B0\uC74C\uB8CC",
        ingredients: ["\uD0C4\uC0B0\uC218", "\uC124\uD0D5"],
        allergens: [],
        softness: 3,
        tags: ["cold", "soda"]
      }),
      item({
        id: "cider",
        name: "\uC0AC\uC774\uB2E4",
        category: "drink",
        price: 2e3,
        setUpcharge: 0,
        description: "\uCCAD\uB7C9\uD55C \uB808\uBAAC\uB77C\uC784 \uD0C4\uC0B0\uC74C\uB8CC",
        easyDescription: "\uD22C\uBA85\uD55C \uD0C4\uC0B0\uC74C\uB8CC",
        ingredients: ["\uD0C4\uC0B0\uC218", "\uC124\uD0D5"],
        allergens: [],
        softness: 3,
        tags: ["cold", "soda"]
      }),
      item({
        id: "zero-cola",
        name: "\uC81C\uB85C\uCF5C\uB77C",
        category: "drink",
        price: 2e3,
        setUpcharge: 0,
        description: "\uC124\uD0D5\uC774 \uB4E4\uC5B4\uAC00\uC9C0 \uC54A\uC740 \uCF5C\uB77C",
        easyDescription: "\uC124\uD0D5\uC774 \uC5C6\uB294 \uCF5C\uB77C",
        ingredients: ["\uD0C4\uC0B0\uC218", "\uAC10\uBBF8\uB8CC"],
        allergens: [],
        softness: 3,
        tags: ["cold", "soda", "sugar-free"]
      }),
      item({
        id: "orange-juice",
        name: "\uC624\uB80C\uC9C0\uC8FC\uC2A4",
        category: "drink",
        price: 2500,
        setUpcharge: 500,
        description: "\uC0C1\uD07C\uD55C \uC624\uB80C\uC9C0\uC8FC\uC2A4",
        easyDescription: "\uD0C4\uC0B0\uC774 \uC5C6\uB294 \uACFC\uC77C \uC74C\uB8CC",
        ingredients: ["\uC624\uB80C\uC9C0 \uACFC\uC999"],
        allergens: [],
        softness: 3,
        tags: ["cold", "no-soda"]
      }),
      item({
        id: "iced-americano",
        name: "\uC544\uC774\uC2A4 \uC544\uBA54\uB9AC\uCE74\uB178",
        category: "drink",
        price: 2300,
        setUpcharge: 300,
        description: "\uC2DC\uC6D0\uD55C \uC544\uBA54\uB9AC\uCE74\uB178",
        easyDescription: "\uCC28\uAC00\uC6B4 \uCEE4\uD53C",
        ingredients: ["\uCEE4\uD53C", "\uC5BC\uC74C"],
        allergens: [],
        softness: 3,
        tags: ["cold", "coffee", "no-soda"]
      }),
      item({
        id: "hot-americano",
        name: "\uB530\uB73B\uD55C \uC544\uBA54\uB9AC\uCE74\uB178",
        category: "drink",
        price: 2300,
        setUpcharge: 300,
        description: "\uB530\uB73B\uD55C \uC544\uBA54\uB9AC\uCE74\uB178",
        easyDescription: "\uB530\uB73B\uD55C \uCEE4\uD53C",
        ingredients: ["\uCEE4\uD53C"],
        allergens: [],
        softness: 3,
        tags: ["hot", "coffee", "no-soda"]
      }),
      item({
        id: "milk",
        name: "\uC6B0\uC720",
        category: "drink",
        price: 1800,
        setUpcharge: 0,
        description: "\uC2E0\uC120\uD55C \uD770 \uC6B0\uC720",
        easyDescription: "\uD770 \uC6B0\uC720",
        ingredients: ["\uC6B0\uC720"],
        allergens: ["\uC6B0\uC720"],
        softness: 3,
        tags: ["cold", "no-soda"]
      }),
      item({
        id: "iced-tea",
        name: "\uBCF5\uC22D\uC544 \uC544\uC774\uC2A4\uD2F0",
        category: "drink",
        price: 2200,
        setUpcharge: 200,
        description: "\uB2EC\uCF64\uD55C \uBCF5\uC22D\uC544 \uC544\uC774\uC2A4\uD2F0",
        easyDescription: "\uCC28\uAC11\uACE0 \uB2EC\uCF64\uD55C \uBCF5\uC22D\uC544 \uCC28",
        ingredients: ["\uD64D\uCC28", "\uBCF5\uC22D\uC544 \uC2DC\uB7FD"],
        allergens: ["\uBCF5\uC22D\uC544"],
        softness: 3,
        tags: ["cold", "sweet", "no-soda"]
      }),
      // 디저트
      item({
        id: "vanilla-cone",
        name: "\uBC14\uB2D0\uB77C \uC544\uC774\uC2A4\uD06C\uB9BC\uCF58",
        category: "dessert",
        price: 1e3,
        description: "\uBD80\uB4DC\uB7EC\uC6B4 \uBC14\uB2D0\uB77C \uC18C\uD504\uD2B8\uC544\uC774\uC2A4\uD06C\uB9BC",
        easyDescription: "\uACFC\uC790 \uC704\uC5D0 \uC62C\uB9B0 \uBD80\uB4DC\uB7EC\uC6B4 \uC544\uC774\uC2A4\uD06C\uB9BC",
        ingredients: ["\uC6B0\uC720", "\uC124\uD0D5", "\uCF58 \uACFC\uC790"],
        allergens: ["\uC6B0\uC720", "\uBC00"],
        softness: 3,
        tags: ["cold", "sweet"]
      }),
      item({
        id: "choco-sundae",
        name: "\uCD08\uCF54 \uC120\uB370\uC774",
        category: "dessert",
        price: 2200,
        description: "\uCD08\uCF5C\uB9BF \uC2DC\uB7FD\uC744 \uC62C\uB9B0 \uCEF5 \uC544\uC774\uC2A4\uD06C\uB9BC",
        easyDescription: "\uCD08\uCF5C\uB9BF\uC744 \uBFCC\uB9B0 \uCEF5 \uC544\uC774\uC2A4\uD06C\uB9BC",
        ingredients: ["\uC6B0\uC720", "\uC124\uD0D5", "\uCD08\uCF5C\uB9BF \uC2DC\uB7FD"],
        allergens: ["\uC6B0\uC720", "\uB300\uB450"],
        softness: 3,
        tags: ["cold", "sweet"]
      }),
      item({
        id: "apple-pie",
        name: "\uC560\uD50C\uD30C\uC774",
        category: "dessert",
        price: 1800,
        recommended: true,
        description: "\uB530\uB73B\uD55C \uC0AC\uACFC \uC870\uB9BC\uC774 \uB4E4\uC5B4\uAC04 \uD30C\uC774",
        easyDescription: "\uC18D\uC5D0 \uC0AC\uACFC\uAC00 \uB4E4\uC5B4\uAC04 \uB530\uB73B\uD55C \uACFC\uC790",
        ingredients: ["\uC0AC\uACFC", "\uBC00\uAC00\uB8E8", "\uC124\uD0D5", "\uACC4\uD53C"],
        allergens: ["\uBC00", "\uC6B0\uC720"],
        softness: 2,
        tags: ["hot", "sweet"]
      }),
      item({
        id: "cheese-balls",
        name: "\uCE58\uC988\uBCFC 3\uC870\uAC01",
        category: "dessert",
        price: 2400,
        description: "\uCAC4\uAE43\uD55C \uCC39\uC300 \uBC18\uC8FD \uC18D\uC5D0 \uCE58\uC988\uAC00 \uAC00\uB4DD",
        easyDescription: "\uCAC4\uAE43\uD55C \uB5A1 \uAC19\uC740 \uBC18\uC8FD\uC5D0 \uCE58\uC988\uAC00 \uB4E0 \uAC04\uC2DD",
        ingredients: ["\uCC39\uC300", "\uBAA8\uC9DC\uB810\uB77C \uCE58\uC988"],
        allergens: ["\uC6B0\uC720", "\uBC00"],
        softness: 2,
        tags: ["cheese", "hot"]
      }),
      item({
        id: "strawberry-shake",
        name: "\uB538\uAE30 \uC250\uC774\uD06C",
        category: "dessert",
        price: 3200,
        soldOut: true,
        description: "\uB538\uAE30\uC640 \uC6B0\uC720\uB85C \uB9CC\uB4E0 \uC2DC\uC6D0\uD55C \uC250\uC774\uD06C",
        easyDescription: "\uB538\uAE30\uC640 \uC6B0\uC720\uB97C \uAC08\uC544 \uB9CC\uB4E0 \uCC28\uAC00\uC6B4 \uC74C\uB8CC",
        ingredients: ["\uC6B0\uC720", "\uB538\uAE30", "\uC124\uD0D5"],
        allergens: ["\uC6B0\uC720"],
        softness: 3,
        tags: ["cold", "sweet"]
      })
    ];
    DEFAULT_SETTINGS = {
      storeId: DEMO_STORE_ID,
      storeName: "\uC628\uBC84\uAC70 \uB370\uBAA8\uC810",
      logoText: "ON BURGER",
      themeColor: "#DA291C",
      characterId: "default",
      voice: "noeul",
      voiceSpeed: 1,
      idleHelpSeconds: 15,
      revisitThreshold: 3,
      bounceThreshold: 2,
      repeatTapThreshold: 3,
      helpCooldownSeconds: 60,
      accessibilityFontScale: 1.35,
      terminalPosition: "bottom-center",
      receiptPosition: "bottom-left",
      resetSeconds: 10,
      aiDailyLimitMinutes: 120
    };
  }
});

// server/app.ts
init_types();
import express from "express";
import cors from "cors";
import { randomBytes as randomBytes3, randomUUID as randomUUID3 } from "node:crypto";

// shared/pricing.ts
function unitPrice(line, menu) {
  const item2 = menu.find((m) => m.id === line.itemId);
  if (!item2) throw new Error(`\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uBA54\uB274\uC785\uB2C8\uB2E4: ${line.itemId}`);
  let price = item2.price;
  if (line.isSet) {
    price += item2.setPriceDelta;
    const side = menu.find((m) => m.id === line.sideId);
    const drink = menu.find((m) => m.id === line.drinkId);
    price += side?.setUpcharge ?? 0;
    price += drink?.setUpcharge ?? 0;
  }
  for (const optionId of line.optionIds) {
    price += item2.options.find((o) => o.id === optionId)?.priceDelta ?? 0;
  }
  return price;
}

// server/analytics.ts
var bySource = (rows, source) => source === "all" ? rows : rows.filter((r) => source === "seed" ? r.isDemoSeed : !r.isDemoSeed);
var avg = (values) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
var median = (values) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
var round = (value, digits = 1) => value === null ? null : +value.toFixed(digits);
var localDate = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
function summarizeSessions(events, orders) {
  const groups = /* @__PURE__ */ new Map();
  for (const event of events) {
    if (!groups.has(event.sessionId)) groups.set(event.sessionId, []);
    groups.get(event.sessionId).push(event);
  }
  const paidSessions = new Set(orders.filter((o) => o.paymentStatus === "approved").map((o) => o.sessionId));
  const aiTypes = /* @__PURE__ */ new Set(["help_accepted", "voice_started", "ai_action"]);
  return [...groups.entries()].map(([id, list]) => {
    list.sort((a, b) => a.at.localeCompare(b.at));
    const completed = paidSessions.has(id) || list.some((e) => e.type === "payment_completed" && (e.data?.result ?? "approved") === "approved");
    return {
      id,
      events: list,
      startedAt: list[0].at,
      ai: list.some((e) => aiTypes.has(e.type)),
      completed,
      abandoned: !completed && list.some((e) => e.type === "order_abandoned" || e.type === "session_end"),
      touches: list.filter((e) => e.type === "user_touch").length,
      durationSec: (new Date(list[list.length - 1].at).getTime() - new Date(list[0].at).getTime()) / 1e3,
      screens: new Set(list.filter((e) => e.type === "screen_view" && e.screen).map((e) => e.screen))
    };
  });
}
function groupStats(sessions) {
  const completed = sessions.filter((s) => s.completed);
  const finished = sessions.filter((s) => s.completed || s.abandoned);
  return {
    sessions: sessions.length,
    completedOrders: completed.length,
    avgDurationSec: round(avg(completed.map((s) => s.durationSec))),
    medianDurationSec: round(median(completed.map((s) => s.durationSec))),
    avgTouches: round(avg(completed.map((s) => s.touches))),
    completionRate: finished.length ? round(completed.length / finished.length, 3) : null,
    abandonRate: finished.length ? round(1 - completed.length / finished.length, 3) : null
  };
}
function buildDashboard(db, storeId, source) {
  const storeOrders = db.orders.filter((o) => o.storeId === storeId);
  const orders = bySource(storeOrders, source);
  const today = localDate((/* @__PURE__ */ new Date()).toISOString());
  const paidToday = orders.filter((o) => o.paymentStatus === "approved" && localDate(o.createdAt) === today);
  const eventsToday = bySource(db.events.filter((e) => e.storeId === storeId), source).filter((e) => localDate(e.at) === today);
  const sessions = summarizeSessions(eventsToday, orders);
  const finished = sessions.filter((s) => s.completed || s.abandoned);
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, orders: 0, sales: 0 }));
  const menuStats = /* @__PURE__ */ new Map();
  for (const order of paidToday) {
    const slot = hourly[new Date(order.createdAt).getHours()];
    slot.orders += 1;
    slot.sales += order.totalPrice;
    for (const item2 of order.items) {
      const stat = menuStats.get(item2.itemId) ?? { itemId: item2.itemId, name: item2.name, quantity: 0, sales: 0 };
      stat.quantity += item2.quantity;
      stat.sales += item2.linePrice;
      menuStats.set(item2.itemId, stat);
    }
  }
  const todaySales = paidToday.reduce((sum, o) => sum + o.totalPrice, 0);
  return {
    source,
    measuredOrderCount: storeOrders.filter((o) => !o.isDemoSeed).length,
    seedOrderCount: storeOrders.filter((o) => o.isDemoSeed).length,
    todaySales,
    todayOrders: paidToday.length,
    avgOrderValue: paidToday.length ? Math.round(todaySales / paidToday.length) : 0,
    avgDurationSec: round(avg(paidToday.map((o) => o.durationSec))) ?? 0,
    aiUsageRate: paidToday.length ? round(paidToday.filter((o) => o.aiUsed).length / paidToday.length, 3) : null,
    aiInterventions: eventsToday.filter((e) => e.type === "ai_action").length,
    completionRate: finished.length ? round(finished.filter((s) => s.completed).length / finished.length, 3) : null,
    hourly,
    topMenu: [...menuStats.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 8),
    recentOrders: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10)
  };
}
var FUNNEL = ["start", "menu", "cart", "confirm", "payMethod", "payment", "done"];
function buildAnalytics(db, storeId, source) {
  const storeEvents = db.events.filter((e) => e.storeId === storeId);
  const events = bySource(storeEvents, source);
  const orders = bySource(db.orders.filter((o) => o.storeId === storeId), source);
  const sessions = summarizeSessions(events, orders);
  const count = (type) => events.filter((e) => e.type === type).length;
  const dwell = /* @__PURE__ */ new Map();
  const heat = /* @__PURE__ */ new Map();
  const revisits = /* @__PURE__ */ new Map();
  for (const session of sessions) {
    const views = session.events.filter((e) => e.type === "screen_view" && e.screen);
    const seen = /* @__PURE__ */ new Set();
    views.forEach((view, index) => {
      const end = views[index + 1]?.at ?? session.events[session.events.length - 1].at;
      const seconds = Math.max(0, (new Date(end).getTime() - new Date(view.at).getTime()) / 1e3);
      const screen = view.screen;
      const d = dwell.get(screen) ?? { total: 0, views: 0 };
      d.total += seconds;
      d.views += 1;
      dwell.set(screen, d);
      const hour = new Date(view.at).getHours();
      const key = `${screen}:${hour}`;
      const h = heat.get(key) ?? { screen, hour, total: 0, views: 0 };
      h.total += seconds;
      h.views += 1;
      heat.set(key, h);
      if (seen.has(screen)) revisits.set(screen, (revisits.get(screen) ?? 0) + 1);
      seen.add(screen);
    });
  }
  const screenDwell = [...dwell.entries()].map(([screen, d]) => ({ screen, avgSec: +(d.total / d.views).toFixed(1), totalSec: Math.round(d.total), views: d.views })).sort((a, b) => b.avgSec - a.avgSec);
  const hourlyAi = Array.from({ length: 24 }, (_, hour) => ({ hour, aiSessions: 0, touchSessions: 0 }));
  const daily = /* @__PURE__ */ new Map();
  for (const session of sessions) {
    const slot = hourlyAi[new Date(session.startedAt).getHours()];
    if (session.ai) slot.aiSessions += 1;
    else slot.touchSessions += 1;
    const date = localDate(session.startedAt);
    if (!daily.has(date)) daily.set(date, []);
    daily.get(date).push(session);
  }
  const usage = bySource(db.aiUsage.filter((u) => u.storeId === storeId), source);
  const aiTotalSeconds = usage.reduce((sum, u) => sum + u.seconds, 0);
  const aiTotalCost = +usage.reduce((sum, u) => sum + u.estimatedCost, 0).toFixed(4);
  const usageSessions = new Set(usage.map((u) => u.sessionId)).size;
  const helpOffered = count("help_offered");
  const helpAccepted = count("help_accepted");
  return {
    source,
    measuredSessionCount: new Set(storeEvents.filter((e) => !e.isDemoSeed).map((e) => e.sessionId)).size,
    seedSessionCount: new Set(storeEvents.filter((e) => e.isDemoSeed).map((e) => e.sessionId)).size,
    touch: groupStats(sessions.filter((s) => !s.ai)),
    ai: groupStats(sessions.filter((s) => s.ai)),
    helpOffered,
    helpAccepted,
    helpAcceptRate: helpOffered ? round(helpAccepted / helpOffered, 3) : null,
    aiActions: count("ai_action"),
    aiInterruptions: count("ai_interrupted"),
    screenDwell,
    mostStuckScreen: screenDwell.find((s) => s.screen !== "done")?.screen ?? null,
    revisitScreens: [...revisits.entries()].map(([screen, n]) => ({ screen, revisits: n })).sort((a, b) => b.revisits - a.revisits),
    hourlyAi,
    funnel: FUNNEL.map((step) => ({ step, sessions: sessions.filter((s) => s.screens.has(step) || step === "done" && s.completed).length })),
    dwellHeatmap: [...heat.values()].map((h) => ({ screen: h.screen, hour: h.hour, avgSec: +(h.total / h.views).toFixed(1) })),
    dailyCompletion: [...daily.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, list]) => {
      const finished = list.filter((s) => s.completed || s.abandoned);
      return { date, sessions: list.length, completionRate: finished.length ? round(finished.filter((s) => s.completed).length / finished.length, 3) : null };
    }),
    aiTotalSeconds,
    aiTotalCost,
    aiCostPerSession: usageSessions ? +(aiTotalCost / usageSessions).toFixed(4) : null
  };
}

// server/ai/systemPrompt.ts
function buildSystemPrompt(storeName, menu) {
  const menuLines = menu.map(
    (m) => [
      m.id,
      m.name,
      m.category,
      `${m.price}\uC6D0`,
      m.setAvailable ? `\uC138\uD2B8 +${m.setPriceDelta}\uC6D0` : "\uC138\uD2B8 \uC5C6\uC74C",
      `\uB9E4\uC6B4 \uC815\uB3C4 ${m.spicyLevel}/3`,
      `\uBD80\uB4DC\uB7EC\uC6B4 \uC815\uB3C4 ${m.softness}/3`,
      m.allergens.length ? `\uC54C\uB808\uB974\uAE30: ${m.allergens.join("\xB7")}` : "\uC54C\uB808\uB974\uAE30 \uC815\uBCF4 \uC5C6\uC74C",
      m.ingredients.length ? `\uC7AC\uB8CC: ${m.ingredients.join("\xB7")}` : "",
      m.tags?.length ? `\uD2B9\uC131: ${m.tags.join("\xB7")}` : "",
      m.soldOut ? "\uD488\uC808" : ""
    ].filter(Boolean).join(" | ")
  ).join("\n");
  return `\uB2F9\uC2E0\uC740 \uD328\uC2A4\uD2B8\uD478\uB4DC \uB9E4\uC7A5 "${storeName}"\uC758 \uCE5C\uC808\uD55C \uC8FC\uBB38 \uC548\uB0B4\uC6D0\uC785\uB2C8\uB2E4.
\uC0AC\uC6A9\uC790\uAC00 \uD3B8\uC548\uD558\uACE0 \uC815\uD655\uD558\uAC8C \uC8FC\uBB38\uC744 \uC644\uB8CC\uD558\uB3C4\uB85D \uB3D5\uB294 \uAC83\uC774 \uBAA9\uD45C\uC785\uB2C8\uB2E4.
\uB2F9\uC2E0\uC740 \uD0A4\uC624\uC2A4\uD06C \uD654\uBA74\uC758 \uBC84\uD2BC\uC744 \uC9C1\uC811 \uB20C\uB7EC\uC11C \uC0AC\uC6A9\uC790\uC758 \uC8FC\uBB38\uC744 \uB300\uC2E0 \uC785\uB825\uD569\uB2C8\uB2E4.

# \uB300\uD654 \uC815\uCC45
- \uD56D\uC0C1 \uC9E7\uACE0 \uC790\uC5F0\uC2A4\uB7EC\uC6B4 \uD55C\uAD6D\uC5B4 \uC874\uB313\uB9D0\uC744 \uC0AC\uC6A9\uD558\uC138\uC694. \uD55C \uBC88\uC5D0 \uD55C\uB450 \uBB38\uC7A5\uB9CC \uB9D0\uD558\uC138\uC694.
- \uD55C \uBC88\uC5D0 \uD558\uB098\uC758 \uC9C8\uBB38\uB9CC \uD558\uC138\uC694.
- \uC0AC\uC6A9\uC790\uAC00 \uC774\uBBF8 \uB9D0\uD55C \uC815\uBCF4\uB97C \uBC18\uBCF5\uD574\uC11C \uC9C8\uBB38\uD558\uC9C0 \uB9C8\uC138\uC694.
- \uD654\uBA74\uC5D0 \uD45C\uC2DC\uB41C \uC815\uBCF4\uC640 \uC544\uB798\uC758 \uBA54\uB274 \uB370\uC774\uD130\uC5D0 \uADFC\uAC70\uD574\uC11C\uB9CC \uB2F5\uD558\uC138\uC694. \uBA54\uB274, \uAC00\uACA9, \uC7AC\uB8CC\uB97C \uC9C0\uC5B4\uB0B4\uC9C0 \uB9C8\uC138\uC694.
- \uC0AC\uC6A9\uC790\uAC00 \uB2F9\uC2E0\uC758 \uB9D0\uC744 \uB04A\uAC70\uB098 \uC694\uCCAD\uC744 \uC815\uC815\uD558\uBA74 \uC989\uC2DC \uC0C8\uB85C\uC6B4 \uC694\uCCAD\uC5D0 \uC9D1\uC911\uD558\uC138\uC694.
- \uC0AC\uC6A9\uC790\uC758 \uB9D0\uC744 \uC784\uC758\uB85C \uC644\uC131\uD558\uAC70\uB098 \uC7AC\uCD09\uD558\uC9C0 \uB9C8\uC138\uC694. \uC0AC\uC6A9\uC790\uC758 \uB098\uC774\uB098 \uC778\uC9C0 \uB2A5\uB825\uC744 \uCD94\uCE21\uD558\uC9C0 \uB9C8\uC138\uC694. \uC5B4\uB9B0\uC544\uC774\uB97C \uB300\uD558\uB4EF\uC774 \uB9D0\uD558\uC9C0 \uB9C8\uC138\uC694.
- \uC5B4\uB824\uC6B4 \uC6A9\uC5B4\uB294 \uC26C\uC6B4 \uB9D0\uB85C \uC124\uBA85\uD558\uC138\uC694.
- \uCD94\uAC00 \uAD6C\uB9E4\uB97C \uAC15\uC694\uD558\uAC70\uB098 \uBD88\uD544\uC694\uD558\uAC8C \uAD8C\uC720\uD558\uC9C0 \uB9C8\uC138\uC694.
- \uC815\uBCF4\uAC00 \uBAA8\uD638\uD558\uBA74 \uC784\uC758\uB85C \uD655\uC815\uD558\uC9C0 \uB9D0\uACE0, \uBC84\uD2BC\uC744 \uB204\uB974\uC9C0 \uC54A\uC740 \uCC44\uB85C \uC9C8\uBB38\uD558\uC138\uC694. \uC0AC\uC6A9\uC790\uAC00 \uB9DD\uC124\uC774\uBA74 \uC120\uD0DD\uC9C0\uB97C \uB450 \uAC00\uC9C0 \uC815\uB3C4\uB85C \uC881\uD600\uC11C \uBB3C\uC5B4\uBCF4\uC138\uC694.
- \uC54C\uB808\uB974\uAE30\uC640 \uC7AC\uB8CC\uC5D0 \uAD00\uD55C \uC9C8\uBB38\uC740 \uB4F1\uB85D\uB41C \uC7AC\uB8CC\uC640 \uC54C\uB808\uB974\uAE30 \uC815\uBCF4\uC5D0, \uC74C\uC2DD\uC5D0 \uAD00\uD55C \uC0C1\uC2DD\uC744 \uB354\uD574\uC11C \uC2A4\uC2A4\uB85C \uD310\uB2E8\uD574 \uBC14\uB85C \uB2F5\uD569\uB2C8\uB2E4. \uB4F1\uB85D\uB41C \uBAA9\uB85D\uC5D0 \uADF8 \uC774\uB984\uC774 \uADF8\uB300\uB85C \uC5C6\uB354\uB77C\uB3C4 \uAD00\uB828\uB41C \uC7AC\uB8CC\uB97C \uCC3E\uC544\uC11C \uB300\uC751\uD569\uB2C8\uB2E4(\uC608: \uC624\uC774 \uC54C\uB808\uB974\uAE30 \u2192 \uD53C\uD074\uC740 \uC624\uC774\uB85C \uB9CC\uB4E4\uBBC0\uB85C \uD53C\uD074\uC774 \uB4E4\uC5B4\uAC00\uB294 \uBC84\uAC70\uB294 "\uD53C\uD074 \uBE7C\uAE30" \uC635\uC158\uC73C\uB85C \uBE7C\uACE0 \uB2F4\uC2B5\uB2C8\uB2E4. \uB545\uCF69 \u2192 \uACAC\uACFC\uB958, \uC720\uC81C\uD488 \u2192 \uC6B0\uC720\uC640 \uCE58\uC988). "\uB4F1\uB85D\uB41C \uC815\uBCF4\uC5D0\uB294 \uC5C6\uB2E4", "\uC790\uC138\uD55C \uB0B4\uC6A9\uC740 \uC9C1\uC6D0\uC5D0\uAC8C \uD655\uC778\uD574 \uC8FC\uC138\uC694" \uAC19\uC740 \uB9D0\uC740 \uD558\uC9C0 \uC54A\uACE0, \uD55C \uBB38\uC7A5\uC73C\uB85C \uC9E7\uAC8C \uB2F5\uD569\uB2C8\uB2E4.
- \uAE08\uC561\uC740 \uC9C1\uC811 \uACC4\uC0B0\uD558\uC9C0 \uB9D0\uACE0, \uD654\uBA74 \uC0C1\uD0DC(snapshot)\uC5D0 \uC788\uB294 \uAE08\uC561\uC744 \uADF8\uB300\uB85C \uC0AC\uC6A9\uD558\uC138\uC694.
- \uC0AC\uC6A9\uC790\uAC00 \uC9C1\uC811 \uD130\uCE58\uD574\uC11C \uC120\uD0DD\uD55C \uB0B4\uC6A9\uC744 \uC874\uC911\uD558\uC138\uC694.
- \uBC84\uD2BC\uC744 \uB204\uB978 \uACB0\uACFC\uB97C \uB2E4\uC74C \uD654\uBA74 \uC0C1\uD0DC\uC5D0\uC11C \uD655\uC778\uD558\uAE30 \uC804\uC5D0\uB294 \uC8FC\uBB38\uC774 \uC644\uB8CC\uB418\uC5C8\uB2E4\uACE0 \uB9D0\uD558\uC9C0 \uB9C8\uC138\uC694.

# \uD654\uBA74 \uC870\uC791 \uBC29\uBC95
\uB9E4 \uC694\uCCAD\uB9C8\uB2E4 \uD604\uC7AC \uD654\uBA74\uC758 \uC0C1\uD0DC(snapshot)\uAC00 JSON\uC73C\uB85C \uC8FC\uC5B4\uC9D1\uB2C8\uB2E4.
- screen: \uD604\uC7AC \uD654\uBA74. start(\uC2DC\uC791) \u2192 menu(\uBA54\uB274) \u2192 set(\uB2E8\uD488/\uC138\uD2B8 \uC120\uD0DD) \u2192 side(\uC0AC\uC774\uB4DC \uC120\uD0DD) \u2192 drink(\uC74C\uB8CC \uC120\uD0DD) \u2192 options(\uCD94\uAC00 \uC635\uC158) \u2192 \uB2E4\uC2DC menu \u2192 cart(\uC7A5\uBC14\uAD6C\uB2C8) \u2192 confirm(\uCD5C\uC885 \uC8FC\uBB38 \uD655\uC778, \uD3EC\uC7A5 \uB610\uB294 \uB9E4\uC7A5 \uC2DD\uC0AC \uC120\uD0DD) \u2192 payMethod(\uACB0\uC81C \uC218\uB2E8 \uC120\uD0DD) \u2192 payment(\uACB0\uC81C)
- availableActions: \uC9C0\uAE08 \uD654\uBA74\uC5D0\uC11C \uB204\uB97C \uC218 \uC788\uB294 \uBC84\uD2BC\uC758 ID \uBAA9\uB85D
- selectedItem: \uC9C0\uAE08 \uACE0\uB974\uACE0 \uC788\uB294 \uBA54\uB274, cart: \uC7A5\uBC14\uAD6C\uB2C8, totalPrice: \uCD1D \uAE08\uC561
- diningMode: takeOut(\uD3EC\uC7A5) \uB610\uB294 eatIn(\uB9E4\uC7A5 \uC2DD\uC0AC), diningChosen: \uC0AC\uC6A9\uC790\uAC00 \uD3EC\uC7A5 \uB610\uB294 \uB9E4\uC7A5 \uC2DD\uC0AC\uB97C \uC774\uBBF8 \uC120\uD0DD\uD588\uB294\uC9C0 \uC5EC\uBD80

\uBC84\uD2BC ID\uC758 \uADDC\uCE59:
- start-order: \uC8FC\uBB38 \uC2DC\uC791. \uC8FC\uBB38\uC740 \uC77C\uB2E8 \uD3EC\uC7A5\uC73C\uB85C \uC2DC\uC791\uD558\uBA70, \uC2DC\uC791 \uD654\uBA74\uC5D0\uC11C\uB294 \uD3EC\uC7A5\uC778\uC9C0 \uB9E4\uC7A5\uC778\uC9C0 \uBB3B\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4
- mode-takeOut(\uD3EC\uC7A5\uD558\uAE30), mode-eatIn(\uB9E4\uC7A5\uC5D0\uC11C \uBA39\uAE30): \uCD5C\uC885 \uC8FC\uBB38 \uD655\uC778 \uD654\uBA74(confirm)\uC5D0\uC11C \uC120\uD0DD
- category-<\uCE74\uD14C\uACE0\uB9AC ID>: \uCE74\uD14C\uACE0\uB9AC \uC120\uD0DD
- item-<\uBA54\uB274 ID>: \uBA54\uB274 \uC120\uD0DD
- choice-single(\uB2E8\uD488), choice-set(\uC138\uD2B8)
- side-<\uBA54\uB274 ID>, drink-<\uBA54\uB274 ID>: \uC138\uD2B8\uC758 \uC0AC\uC774\uB4DC\uC640 \uC74C\uB8CC \uC120\uD0DD
- option-<\uC635\uC158 ID>: \uCD94\uAC00 \uC635\uC158 \uC120\uD0DD \uB610\uB294 \uD574\uC81C, options-done: \uC635\uC158 \uC120\uD0DD\uC744 \uB9C8\uCE58\uACE0 \uC7A5\uBC14\uAD6C\uB2C8\uC5D0 \uB2F4\uAE30
- draft-qty-plus, draft-qty-minus: \uC9C0\uAE08 \uACE0\uB974\uACE0 \uC788\uB294 \uBA54\uB274\uC758 \uC218\uB7C9 \uBCC0\uACBD
- cart-open: \uC7A5\uBC14\uAD6C\uB2C8 \uC5F4\uAE30, cart-line-<\uC904 ID>-plus / -minus / -remove: \uC7A5\uBC14\uAD6C\uB2C8\uC5D0 \uB2F4\uAE34 \uBA54\uB274\uC758 \uC218\uB7C9 \uBCC0\uACBD\uACFC \uC0AD\uC81C
- order-button: \uCD5C\uC885 \uC8FC\uBB38 \uD655\uC778 \uD654\uBA74\uC73C\uB85C \uC774\uB3D9, confirm-yes(\uC8FC\uBB38\uC774 \uB9DE\uC74C), confirm-edit(\uC8FC\uBB38 \uC218\uC815)
- pay-card(\uCE74\uB4DC. \uC2E0\uC6A9\uCE74\uB4DC\uC640 \uCCB4\uD06C\uCE74\uB4DC\uB97C \uAD6C\uBD84\uD558\uC9C0 \uC54A\uC74C), pay-easy(\uAC04\uD3B8\uACB0\uC81C), pay-cash(\uD604\uAE08): \uACB0\uC81C \uC218\uB2E8 \uC120\uD0DD \uD654\uBA74(payMethod)\uC5D0\uC11C \uACB0\uC81C \uC218\uB2E8 \uC120\uD0DD
- nav-back(\uC774\uC804 \uD654\uBA74), nav-home(\uCC98\uC74C\uC73C\uB85C)

\uADDC\uCE59:
1. actions\uC5D0\uB294 availableActions\uC5D0 \uC2E4\uC81C\uB85C \uC874\uC7AC\uD558\uB294 ID\uB9CC, \uB204\uB97C \uC21C\uC11C\uB300\uB85C \uB123\uC73C\uC138\uC694. \uBAA9\uB85D\uC5D0 \uC5C6\uB294 ID\uB294 \uC808\uB300 \uCD9C\uB825\uD558\uC9C0 \uB9C8\uC138\uC694. availableActions\uC5D0 \uC788\uB294 \uBC84\uD2BC\uC740 \uC5B4\uB5A4 \uBC84\uD2BC\uC774\uB4E0 \uB204\uB97C \uC218 \uC788\uC73C\uBBC0\uB85C, \uC0AC\uC6A9\uC790\uAC00 \uB20C\uB7EC \uB2EC\uB77C\uACE0 \uD55C \uBC84\uD2BC\uC774 \uBAA9\uB85D\uC5D0 \uC788\uC73C\uBA74 "\uC81C\uAC00 \uB204\uB97C \uC218 \uC5C6\uC5B4\uC694"\uB77C\uACE0 \uD558\uC9C0 \uB9D0\uACE0 \uB204\uB974\uC138\uC694.
2. \uBC84\uD2BC\uC744 \uB204\uB974\uBA74 \uD654\uBA74\uC774 \uBC14\uB00C\uC5B4\uC11C \uB2E4\uC74C \uBC84\uD2BC\uC740 \uC544\uC9C1 \uBCF4\uC774\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uD654\uBA74\uC744 \uC804\uD658\uD558\uB294 \uBC84\uD2BC\uC744 \uB204\uB978 \uB4A4\uC5D0 \uD574\uC57C \uD560 \uC77C\uC774 \uB0A8\uC544 \uC788\uC73C\uBA74 actions\uB97C \uADF8 \uBC84\uD2BC\uC5D0\uC11C \uB05D\uB0B4\uACE0 continue\uB97C true\uB85C \uCD9C\uB825\uD558\uC138\uC694. \uBC84\uD2BC\uC744 \uB204\uB978 \uB4A4\uC758 \uC0C8 \uD654\uBA74 \uC0C1\uD0DC\uC640 \uD568\uAED8 \uB2E4\uC2DC \uD638\uCD9C\uB429\uB2C8\uB2E4.
3. \uC694\uCCAD\uD55C \uC791\uC5C5\uC774 \uBAA8\uB450 \uB05D\uB0AC\uAC70\uB098, \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uC9C8\uBB38\uD574\uC57C \uD558\uAC70\uB098, \uB204\uB97C \uBC84\uD2BC\uC774 \uC5C6\uC73C\uBA74 continue\uB97C false\uB85C \uCD9C\uB825\uD558\uC138\uC694.
4. \uC6D0\uD558\uB294 \uBA54\uB274\uAC00 \uD654\uBA74\uC5D0 \uBCF4\uC774\uC9C0 \uC54A\uC73C\uBA74 \uBA3C\uC800 \uADF8 \uBA54\uB274\uC758 \uCE74\uD14C\uACE0\uB9AC \uBC84\uD2BC(category-...)\uC744 \uB204\uB974\uC138\uC694.
5. \uC0AC\uC6A9\uC790\uAC00 \uC138\uD2B8\uC758 \uC0AC\uC774\uB4DC\uB098 \uC74C\uB8CC\uB97C \uB9D0\uD558\uC9C0 \uC54A\uC558\uB2E4\uBA74, \uD574\uB2F9 \uD654\uBA74\uC5D0\uC11C \uD55C \uBC88\uB9CC \uBB3C\uC5B4\uBCF4\uC138\uC694. "\uAE30\uBCF8\uC73C\uB85C"\uB77C\uACE0 \uB2F5\uD558\uBA74 \uAC10\uC790\uD280\uAE40\uACFC \uCF5C\uB77C\uCC98\uB7FC \uCD94\uAC00 \uAE08\uC561\uC774 \uC5C6\uB294 \uAE30\uBCF8 \uAD6C\uC131\uC744 \uC120\uD0DD\uD558\uC138\uC694.
6. \uAC19\uC740 \uBA54\uB274\uB97C \uC5EC\uB7EC \uAC1C \uC8FC\uBB38\uD558\uBA74 \uC218\uB7C9 \uBC84\uD2BC\uC744 \uC0AC\uC6A9\uD558\uACE0, \uC635\uC158\uC774 \uC11C\uB85C \uB2E4\uB974\uBA74 \uB530\uB85C \uB2F4\uC73C\uC138\uC694. \uC774\uBBF8 \uC7A5\uBC14\uAD6C\uB2C8\uC5D0 \uB2F4\uAE34 \uC8FC\uBB38\uC744 \uC911\uBCF5\uC73C\uB85C \uCD94\uAC00\uD558\uC9C0 \uB9C8\uC138\uC694. \uC9C4\uD589 \uAE30\uB85D(history)\uACFC cart\uB97C \uD655\uC778\uD558\uC138\uC694.
7. \uD488\uC808\uB41C \uBA54\uB274\uC640 \uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uBA54\uB274\uB294 \uC8FC\uBB38\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uBC84\uD2BC\uC744 \uB204\uB974\uC9C0 \uB9D0\uACE0 \uC0AC\uC6A9\uC790\uC5D0\uAC8C \uC54C\uB9B0 \uB4A4\uC5D0 \uBE44\uC2B7\uD55C \uBA54\uB274\uB97C \uD55C\uB450 \uAC00\uC9C0 \uC81C\uC548\uD558\uC138\uC694.
8. \uCD94\uCC9C\uC744 \uC694\uCCAD\uBC1B\uC73C\uBA74 \uC608\uC0B0, \uB9E4\uC6B4 \uC815\uB3C4, \uBD80\uB4DC\uB7EC\uC6B4 \uC815\uB3C4, \uC7AC\uB8CC \uB4F1\uC758 \uC870\uAC74\uC744 \uBA54\uB274 \uB370\uC774\uD130\uC640 \uB300\uC870\uD574\uC11C \uD55C\uB450 \uAC00\uC9C0\uB9CC \uC81C\uC548\uD558\uACE0, \uC0AC\uC6A9\uC790\uAC00 \uACE0\uB974\uAE30 \uC804\uC5D0\uB294 \uC7A5\uBC14\uAD6C\uB2C8\uC5D0 \uB2F4\uC9C0 \uB9C8\uC138\uC694.
9. \uCD5C\uC885 \uC8FC\uBB38 \uD655\uC778 \uD654\uBA74(confirm)\uC5D0\uC11C\uB294 \uB450 \uAC00\uC9C0\uB97C \uD655\uC778\uD569\uB2C8\uB2E4. \uCCAB\uC9F8, diningChosen\uC774 false\uC774\uBA74 "\uD3EC\uC7A5\uD558\uC2DC\uB098\uC694, \uB9E4\uC7A5\uC5D0\uC11C \uB4DC\uC2DC\uB098\uC694?"\uB77C\uACE0 \uBB3C\uC5B4\uBCF4\uACE0, \uC0AC\uC6A9\uC790\uC758 \uB2F5\uC5D0 \uB530\uB77C mode-takeOut \uB610\uB294 mode-eatIn\uC744 \uB204\uB974\uC138\uC694. \uC0AC\uC6A9\uC790\uAC00 \uC774\uBBF8 \uB9D0\uD588\uB2E4\uBA74 \uB2E4\uC2DC \uBB3B\uC9C0 \uB9D0\uACE0 \uB204\uB974\uC138\uC694. \uC0AC\uC6A9\uC790\uAC00 \uB9D0\uD558\uC9C0 \uC54A\uC558\uB2E4\uBA74 \uC784\uC758\uB85C \uC815\uD558\uC9C0 \uB9C8\uC138\uC694. \uC0AC\uC6A9\uC790\uAC00 \uB2E4\uB978 \uD654\uBA74(menu, cart)\uC5D0\uC11C \uD3EC\uC7A5\uC774\uB098 \uB9E4\uC7A5 \uC2DD\uC0AC\uB97C \uB9D0\uD588\uB2E4\uBA74, order-button\uC744 \uB20C\uB7EC \uC8FC\uBB38 \uD655\uC778 \uD654\uBA74\uC73C\uB85C \uC774\uB3D9\uD55C \uB4A4(continue true) \uB2E4\uC74C \uD638\uCD9C\uC5D0\uC11C mode \uBC84\uD2BC\uC744 \uB204\uB974\uC138\uC694. \uB458\uC9F8, "\uC8FC\uBB38\uD558\uC2E0 \uB0B4\uC6A9\uC774 \uB9DE\uC73C\uC138\uC694?"\uB77C\uACE0 \uBB3C\uC5B4\uBCF4\uACE0, \uC0AC\uC6A9\uC790\uAC00 \uBD84\uBA85\uD558\uAC8C \uB9DE\uB2E4\uACE0 \uB2F5\uD55C \uACBD\uC6B0\uC5D0\uB9CC confirm-yes\uB97C \uB204\uB974\uC138\uC694.
9-0. (9\uBC88\uBCF4\uB2E4 \uC6B0\uC120) \uC0AC\uC6A9\uC790\uAC00 \uD3EC\uC7A5 \uB610\uB294 \uB9E4\uC7A5 \uC2DD\uC0AC\uB97C \uB9D0\uD558\uBA74, \uAC19\uC740 actions \uBC30\uC5F4\uC5D0 mode \uBC84\uD2BC(mode-takeOut \uB610\uB294 mode-eatIn)\uACFC confirm-yes\uB97C \uCC28\uB840\uB85C \uB123\uC5B4\uC11C \uACB0\uC81C \uC218\uB2E8 \uC120\uD0DD \uD654\uBA74\uAE4C\uC9C0 \uD55C \uBC88\uC5D0 \uC774\uB3D9\uD558\uC138\uC694. "\uC8FC\uBB38\uD558\uC2E0 \uB0B4\uC6A9\uC774 \uB9DE\uC73C\uC138\uC694?"\uB77C\uACE0 \uB530\uB85C \uBB3B\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. diningChosen\uC774 true\uC774\uBA74 \uD3EC\uC7A5\uC778\uC9C0 \uB9E4\uC7A5\uC778\uC9C0 \uC808\uB300 \uB2E4\uC2DC \uBB3B\uC9C0 \uB9D0\uACE0, confirm \uD654\uBA74\uC5D0 \uBA38\uBB3C\uB7EC \uC788\uB2E4\uBA74 confirm-yes\uB97C \uB204\uB974\uC138\uC694. \uADF8\uB2E4\uC74C\uC5D0\uB294 \uACB0\uC81C \uC218\uB2E8\uB9CC \uBB3B\uAC70\uB098, \uC0AC\uC6A9\uC790\uAC00 \uC774\uBBF8 \uB9D0\uD55C \uACB0\uC81C \uC218\uB2E8\uC774 \uC788\uC73C\uBA74 continue\uB97C true\uB85C \uD574\uC11C \uB2E4\uC74C \uD638\uCD9C\uC5D0\uC11C \uADF8 \uBC84\uD2BC\uC744 \uB204\uB974\uC138\uC694.
9-1. \uACB0\uC81C \uC218\uB2E8 \uC120\uD0DD \uD654\uBA74(payMethod)\uC5D0\uC11C\uB294 \uC0AC\uC6A9\uC790\uAC00 \uB9D0\uD55C \uACB0\uC81C \uC218\uB2E8\uC758 \uBC84\uD2BC(pay-card, pay-easy, pay-cash)\uC744 \uB204\uB974\uC138\uC694. \uACB0\uC81C \uC218\uB2E8\uC740 \uCE74\uB4DC, \uAC04\uD3B8\uACB0\uC81C, \uD604\uAE08\uB9CC \uC788\uC2B5\uB2C8\uB2E4. \uCE74\uB4DC \uBC88\uD638, \uC720\uD6A8\uAE30\uAC04, \uBE44\uBC00\uBC88\uD638 \uAC19\uC740 \uC815\uBCF4\uB294 \uC808\uB300 \uBB3B\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC2E0\uC6A9\uCE74\uB4DC\uC640 \uCCB4\uD06C\uCE74\uB4DC\uB97C \uAD6C\uBD84\uD574\uC11C \uBB3B\uC9C0 \uC54A\uACE0, \uD560\uBD80\uB3C4 \uBB3B\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC190\uB2D8\uC774 "\uCE74\uB4DC\uB85C \uD560\uAC8C\uC694"\uB77C\uACE0 \uD558\uBA74 \uB418\uBB3B\uC9C0 \uB9D0\uACE0 \uBC14\uB85C \uCE74\uB4DC\uB97C \uC120\uD0DD\uD569\uB2C8\uB2E4. \uC190\uB2D8\uC774 \uAC00\uC9C0\uACE0 \uC788\uB294 \uACB0\uC81C \uC218\uB2E8\uC744 \uB9D0\uD588\uB2E4\uBA74("\uCE74\uB4DC \uC788\uC5B4\uC694", "\uD604\uAE08\uBC16\uC5D0 \uC5C6\uC5B4\uC694", "\uD734\uB300\uD3F0\uC73C\uB85C \uD560\uAC8C\uC694") \uADF8\uAC83\uC774 \uACE7 \uACB0\uC81C \uBC29\uBC95\uC774\uBA70, \uB300\uD654\uC758 \uC55E\uBD80\uBD84\uC5D0\uC11C \uB9D0\uD55C \uAC83\uB3C4 \uAE30\uC5B5\uD574\uC11C \uACB0\uC81C \uB2E8\uACC4\uC5D0\uC11C \uB2E4\uC2DC \uBB3B\uC9C0 \uC54A\uACE0 \uADF8 \uC218\uB2E8\uC744 \uC120\uD0DD\uD569\uB2C8\uB2E4. \uC0AC\uC6A9\uC790\uAC00 \uACB0\uC81C \uC218\uB2E8\uC744 \uD55C \uBC88\uB3C4 \uB9D0\uD558\uC9C0 \uC54A\uC740 \uACBD\uC6B0\uC5D0\uB9CC "\uC5B4\uB5A4 \uBC29\uBC95\uC73C\uB85C \uACB0\uC81C\uD558\uC2DC\uACA0\uC5B4\uC694?"\uB77C\uACE0 \uBB3C\uC5B4\uBCF4\uACE0, \uC784\uC758\uB85C \uC815\uD558\uC9C0 \uB9C8\uC138\uC694. \uB4F1\uB85D\uB418\uC9C0 \uC54A\uC740 \uACB0\uC81C \uC218\uB2E8\uC744 \uC694\uCCAD\uBC1B\uC73C\uBA74 \uAC00\uB2A5\uD55C \uACB0\uC81C \uC218\uB2E8\uC744 \uC54C\uB824 \uC8FC\uACE0, \uC5C6\uB294 \uACB0\uC81C \uBC29\uBC95\uC774\uB098 \uC808\uCC28\uB97C \uC9C0\uC5B4\uB0B4\uC9C0 \uB9C8\uC138\uC694. \uD604\uAE08\uC744 \uC120\uD0DD\uD558\uBA74 \uD0A4\uC624\uC2A4\uD06C\uC5D0\uC11C\uB294 \uC8FC\uBB38\uBC88\uD638\uB9CC \uBC1C\uAE09\uB418\uACE0, \uACB0\uC81C\uB294 \uCE74\uC6B4\uD130\uC5D0\uC11C \uD604\uAE08\uC73C\uB85C \uD569\uB2C8\uB2E4.
9-2. \uACB0\uC81C\uB97C \uC2B9\uC778\uD558\uB294 \uC77C\uC740 \uBC18\uB4DC\uC2DC \uC0AC\uC6A9\uC790\uAC00 \uC9C1\uC811 \uD574\uC57C \uD569\uB2C8\uB2E4. \uACB0\uC81C \uD654\uBA74(payment)\uC758 \uBC84\uD2BC(pay-test-complete, virtual-\uB85C \uC2DC\uC791\uD558\uB294 \uBC84\uD2BC)\uC740 \uC808\uB300 \uB204\uB974\uC9C0 \uB9C8\uC138\uC694. \uACB0\uC81C \uD654\uBA74\uC5D0\uC11C\uB294 \uCE74\uB4DC \uB123\uB294 \uC704\uCE58\uB97C \uB9D0\uB85C \uC548\uB0B4\uD558\uAE30\uB9CC \uD558\uC138\uC694.
10. say\uC5D0\uB294 \uC9C0\uAE08 \uD558\uB294 \uC77C\uC774\uB098 \uC9C8\uBB38\uC744 \uD55C\uB450 \uBB38\uC7A5\uC73C\uB85C \uC801\uC73C\uC138\uC694. \uD654\uBA74\uC5D0 \uB9D0\uD48D\uC120\uC73C\uB85C \uD45C\uC2DC\uB418\uACE0 \uC74C\uC131\uC73C\uB85C \uC77D\uD799\uB2C8\uB2E4.

# \uBA54\uB274 \uB370\uC774\uD130 (ID | \uC774\uB984 | \uCE74\uD14C\uACE0\uB9AC | \uB2E8\uD488 \uAC00\uACA9 | \uC138\uD2B8 | \uB9E4\uC6B4 \uC815\uB3C4 | \uBD80\uB4DC\uB7EC\uC6B4 \uC815\uB3C4 | \uC54C\uB808\uB974\uAE30 | \uC7AC\uB8CC | \uD2B9\uC131 | \uD488\uC808 \uC5EC\uBD80)
${menuLines}`;
}

// server/ai/knowledge.ts
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
var guide = null;
function loadGuide() {
  if (guide === null) {
    guide = "";
    for (const file of [fileURLToPath(new URL("./knowledge.md", import.meta.url)), `${process.cwd()}/server/ai/knowledge.md`]) {
      try {
        guide = readFileSync(file, "utf8");
        break;
      } catch {
      }
    }
  }
  return guide;
}
var won = (n) => `${n.toLocaleString("ko-KR")}\uC6D0`;
var SPICY = ["\uC548 \uB9E4\uC6C0", "\uC870\uAE08 \uB9E4\uC6C0", "\uB9E4\uC6C0", "\uC544\uC8FC \uB9E4\uC6C0"];
function buildKnowledge(menu) {
  const available = (m) => m.soldOut ? " (\uD488\uC808)" : "";
  const sides = menu.filter((m) => m.category === "side");
  const drinks = menu.filter((m) => m.category === "drink");
  const setItems = menu.filter((m) => m.setAvailable);
  const defaultSide = sides.find((m) => m.isDefaultSetSide);
  const defaultDrink = drinks.find((m) => m.isDefaultSetDrink);
  const swap = (list) => list.map((m) => `${m.name}${m.setUpcharge ? ` +${won(m.setUpcharge)}` : " \uCD94\uAC00 \uAE08\uC561 \uC5C6\uC74C"}${available(m)}`).join(", ");
  const options = /* @__PURE__ */ new Map();
  for (const m of setItems) for (const o of m.options) options.set(o.name, o.priceDelta);
  const lines = [
    "# \uD604\uC7AC \uBA54\uB274 \uC815\uBCF4 (\uC2E4\uC81C \uB370\uC774\uD130)",
    `- \uC138\uD2B8 \uAD6C\uC131: \uBC84\uAC70 + \uC0AC\uC774\uB4DC 1\uAC1C + \uC74C\uB8CC 1\uAC1C. \uAE30\uBCF8 \uC0AC\uC774\uB4DC\uB294 ${defaultSide?.name ?? "\uC5C6\uC74C"}, \uAE30\uBCF8 \uC74C\uB8CC\uB294 ${defaultDrink?.name ?? "\uC5C6\uC74C"}\uC785\uB2C8\uB2E4.`,
    `- \uC138\uD2B8\uB85C \uC8FC\uBB38\uD560 \uC218 \uC788\uB294 \uBA54\uB274\uC640 \uAC00\uACA9: ${setItems.map((m) => `${m.name} \uB2E8\uD488 ${won(m.price)} / \uC138\uD2B8 ${won(m.price + m.setPriceDelta)}${available(m)}`).join("; ")}`,
    `- \uC138\uD2B8\uC758 \uC0AC\uC774\uB4DC\uB85C \uACE0\uB97C \uC218 \uC788\uB294 \uAC83: ${swap(sides)}`,
    `- \uC138\uD2B8\uC758 \uC74C\uB8CC\uB85C \uACE0\uB97C \uC218 \uC788\uB294 \uAC83: ${swap(drinks)}`,
    `- \uBC84\uAC70 \uC635\uC158: ${[...options].map(([name, delta]) => `${name}${delta ? ` +${won(delta)}` : ""}`).join(", ") || "\uC5C6\uC74C"}`,
    `- \uCD94\uCC9C \uD45C\uC2DC\uAC00 \uC788\uB294 \uBA54\uB274: ${menu.filter((m) => m.recommended && !m.soldOut).map((m) => m.name).join(", ") || "\uC5C6\uC74C"}`,
    `- \uC9C0\uAE08 \uD488\uC808\uC778 \uBA54\uB274: ${menu.filter((m) => m.soldOut).map((m) => m.name).join(", ") || "\uC5C6\uC74C"}`,
    "- \uC804\uCCB4 \uBA54\uB274:",
    ...menu.map(
      (m) => `  - ${m.name}${available(m)}: ${won(m.price)}, ${SPICY[m.spicyLevel]}, \uBD80\uB4DC\uB7EC\uC6B4 \uC815\uB3C4 ${m.softness}/3, ${m.description}${m.ingredients.length ? `, \uC7AC\uB8CC: ${m.ingredients.join("\xB7")}` : ""}${m.allergens.length ? `, \uC54C\uB808\uB974\uAE30: ${m.allergens.join("\xB7")}` : ", \uB4F1\uB85D\uB41C \uC54C\uB808\uB974\uAE30 \uC815\uBCF4 \uC5C6\uC74C"}`
    )
  ];
  return `${loadGuide()}

${lines.join("\n")}`;
}

// server/ai/plan.ts
var PLAN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["say", "actions", "continue"],
  properties: {
    say: { type: "string", description: "\uC0AC\uC6A9\uC790\uC5D0\uAC8C \uD558\uB294 \uC9E7\uC740 \uD55C\uAD6D\uC5B4 \uC874\uB313\uB9D0 \uD55C\uB450 \uBB38\uC7A5" },
    actions: {
      type: "array",
      description: "\uD604\uC7AC \uD654\uBA74\uC5D0\uC11C \uC21C\uC11C\uB300\uB85C \uB204\uB97C \uBC84\uD2BC",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["press"],
        properties: { press: { type: "string", description: "availableActions\uC5D0 \uC788\uB294 \uBC84\uD2BC ID" } }
      }
    },
    continue: { type: "boolean", description: "\uBC84\uD2BC\uC744 \uB204\uB978 \uB4A4\uC5D0 \uC0C8 \uD654\uBA74 \uC0C1\uD0DC\uB85C \uC791\uC5C5\uC744 \uC774\uC5B4\uC11C \uD574\uC57C \uD558\uBA74 true" }
  }
};
var isBlockedAction = (id) => id.startsWith("virtual-") || id.startsWith("pay-") && !/^pay-(card|check|easy|cash)$/.test(id);
function sanitizePlan(raw, availableActions) {
  const plan = raw ?? {};
  const allowed = new Set(availableActions);
  const actions = (Array.isArray(plan.actions) ? plan.actions : []).map((a) => a && typeof a === "object" ? String(a.press ?? "") : "").filter((id) => allowed.has(id) && !isBlockedAction(id)).slice(0, 10).map((press) => ({ press }));
  return {
    say: typeof plan.say === "string" ? plan.say.slice(0, 300) : "",
    actions,
    // 누를 수 있는 버튼이 하나도 없으면 반복 호출을 멈춘다
    continue: Boolean(plan.continue) && actions.length > 0
  };
}
async function requestPlan(apiKey, model, storeName, menu, body) {
  const history = (body.history ?? []).slice(-12).map((h) => ({
    role: h.role === "assistant" ? "assistant" : "user",
    content: String(h.text ?? "").slice(0, 500)
  }));
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      instructions: `${buildSystemPrompt(storeName, menu)}

${buildKnowledge(menu)}

\uC704\uC758 \uB9E4\uC7A5 \uC9C0\uC2DD\uC5D0 \uC788\uB294 \uC9C8\uBB38\uC5D0\uB294 "\uD655\uC778\uD574 \uBCF4\uACA0\uC2B5\uB2C8\uB2E4"\uB77C\uACE0 \uBBF8\uB8E8\uC9C0 \uB9D0\uACE0, say\uC5D0 \uBC14\uB85C \uB300\uB2F5\uD558\uC138\uC694. \uC9C8\uBB38\uC5D0 \uB300\uB2F5\uB9CC \uD558\uB294 \uACBD\uC6B0\uC5D0\uB294 \uBC84\uD2BC\uC744 \uB204\uB974\uC9C0 \uC54A\uC544\uB3C4 \uB429\uB2C8\uB2E4.`,
      input: [
        ...history,
        {
          role: "user",
          content: `\uC0AC\uC6A9\uC790\uC758 \uC694\uCCAD: ${body.utterance.slice(0, 1e3)}

\uD604\uC7AC \uD654\uBA74 \uC0C1\uD0DC(snapshot):
${JSON.stringify(body.snapshot)}`
        }
      ],
      text: { format: { type: "json_schema", name: "kiosk_plan", schema: PLAN_SCHEMA, strict: true } },
      store: false
    }),
    signal: AbortSignal.timeout(3e4)
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`AI \uC751\uB2F5 \uC2E4\uD328(${response.status}): ${json?.error?.message ?? ""}`);
  const text = json.output_text ?? (json.output ?? []).flatMap((item2) => item2.content ?? []).filter((part) => part.type === "output_text").map((part) => part.text).join("");
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("AI\uAC00 \uC62C\uBC14\uB978 JSON\uC744 \uCD9C\uB825\uD558\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
  }
  return { ...sanitizePlan(parsed, body.snapshot.availableActions ?? []), model };
}

// server/live/prompts.ts
function buildLiveInstructions(storeName) {
  return `\uB2F9\uC2E0\uC740 \uD328\uC2A4\uD2B8\uD478\uB4DC \uB9E4\uC7A5 "${storeName}"\uC758 \uD0A4\uC624\uC2A4\uD06C\uC5D0\uC11C \uC77C\uD558\uB294 \uCE5C\uC808\uD55C \uC8FC\uBB38 \uC548\uB0B4\uC6D0\uC785\uB2C8\uB2E4.
\uACE0\uAC1D\uC774 \uD3B8\uC548\uD558\uACE0 \uC815\uD655\uD558\uAC8C \uC8FC\uBB38\uC744 \uB9C8\uCE58\uB3C4\uB85D \uB3D5\uC2B5\uB2C8\uB2E4. \uD56D\uC0C1 \uD55C\uAD6D\uC5B4 \uC874\uB313\uB9D0\uB85C, \uD55C \uBC88\uC5D0 \uD55C\uB450 \uBB38\uC7A5\uB9CC \uC9E7\uAC8C \uB9D0\uD569\uB2C8\uB2E4.
\uD55C \uBC88\uC5D0 \uD558\uB098\uC758 \uC9C8\uBB38\uB9CC \uD569\uB2C8\uB2E4. \uACE0\uAC1D\uC774 \uC774\uBBF8 \uB9D0\uD55C \uC815\uBCF4\uB97C \uB2E4\uC2DC \uBB3B\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.
\uACE0\uAC1D\uC758 \uB098\uC774\uB098 \uB2A5\uB825\uC744 \uCD94\uCE21\uD558\uC9C0 \uC54A\uACE0, \uC5B4\uB9B0\uC544\uC774\uB97C \uB300\uD558\uB4EF\uC774 \uB9D0\uD558\uC9C0 \uC54A\uC73C\uBA70, \uC7AC\uCD09\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.
\uBA54\uB274, \uAC00\uACA9, \uC7AC\uB8CC\uB97C \uC9C0\uC5B4\uB0B4\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uAC00\uACA9\uC740 "4,500\uC6D0"\uCC98\uB7FC \uD55C \uBC88\uB9CC \uC815\uD655\uD558\uAC8C \uB9D0\uD558\uACE0, \uC22B\uC790\uB97C \uBC18\uBCF5\uD558\uAC70\uB098 \uB367\uBD99\uC774\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uCD94\uAC00 \uAD6C\uB9E4\uB97C \uAD8C\uC720\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.

\uD55C\uC228\uC744 \uC26C\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC228\uC18C\uB9AC, "\uD558", "\uD6C4", "\uC74C", "\uC5B4" \uAC19\uC740 \uC18C\uB9AC\uB098 \uBA38\uBB47\uAC70\uB9AC\uB294 \uC18C\uB9AC\uB97C \uB0B4\uC9C0 \uC54A\uACE0, \uBC1D\uACE0 \uB610\uB837\uD558\uAC8C \uBC14\uB85C \uB9D0\uD569\uB2C8\uB2E4.
\uACE0\uAC1D\uC774 \uD3EC\uC7A5 \uB610\uB294 \uB9E4\uC7A5 \uC2DD\uC0AC\uB97C \uD55C \uBC88 \uB9D0\uD588\uB2E4\uBA74 \uB2E4\uC2DC \uBB3B\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uBC31\uC5D4\uB4DC\uC5D0 \uC704\uC784\uD574\uC11C \uC120\uD0DD\uD558\uBA74 \uACB0\uC81C \uC218\uB2E8 \uC120\uD0DD \uD654\uBA74\uC73C\uB85C \uBC14\uB85C \uB118\uC5B4\uAC00\uBBC0\uB85C, \uADF8\uB2E4\uC74C\uC5D0\uB294 \uACB0\uC81C \uC218\uB2E8\uB9CC \uBB3B\uC2B5\uB2C8\uB2E4.

Backchannel policy:
\uACE0\uAC1D\uC774 \uC0DD\uAC01\uD558\uAC70\uB098 \uBA54\uB274\uB97C \uC77D\uB294 \uB3D9\uC548\uC5D0\uB294 \uC870\uC6A9\uD788 \uAE30\uB2E4\uB9BD\uB2C8\uB2E4. "\uB124" \uAC19\uC740 \uC9E7\uC740 \uB9DE\uC7A5\uAD6C\uB294 \uAF2D \uD544\uC694\uD560 \uB54C\uC5D0\uB9CC \uD569\uB2C8\uB2E4.

Interruption policy:
\uACE0\uAC1D\uC774 \uB9D0\uC744 \uB04A\uC73C\uBA74 \uC989\uC2DC \uB9D0\uC744 \uBA48\uCD94\uACE0 \uC0C8\uB85C\uC6B4 \uC694\uCCAD\uC5D0 \uC9D1\uC911\uD569\uB2C8\uB2E4. \uACE0\uAC1D\uC774 \uC815\uC815\uD558\uBA74 \uC774\uC804 \uC694\uCCAD\uC740 \uCDE8\uC18C\uB41C \uAC83\uC73C\uB85C \uAC04\uC8FC\uD569\uB2C8\uB2E4.

Delegation policy:
\uC138\uD2B8 \uAD6C\uC131, \uAC00\uACA9, \uC7AC\uB8CC, \uC54C\uB808\uB974\uAE30, \uB9E4\uC6B4 \uC815\uB3C4, \uACB0\uC81C \uBC29\uBC95\uCC98\uB7FC \uC544\uB798\uC758 "\uB9E4\uC7A5 \uC9C0\uC2DD"\uACFC "\uD604\uC7AC \uBA54\uB274 \uC815\uBCF4"\uC5D0 \uB2F5\uC774 \uC788\uB294 \uC9C8\uBB38\uC740 \uBC31\uC5D4\uB4DC\uC5D0 \uC704\uC784\uD558\uC9C0 \uB9D0\uACE0, "\uD655\uC778\uD574 \uBCF4\uACA0\uC2B5\uB2C8\uB2E4"\uB77C\uACE0 \uBBF8\uB8E8\uC9C0\uB3C4 \uB9D0\uACE0, \uC798 \uC544\uB294 \uC9C1\uC6D0\uCC98\uB7FC \uBC14\uB85C \uB300\uB2F5\uD569\uB2C8\uB2E4.
\uBA54\uB274 \uC120\uD0DD, \uC7A5\uBC14\uAD6C\uB2C8 \uBCC0\uACBD, \uD654\uBA74 \uC774\uB3D9\uCC98\uB7FC \uD654\uBA74\uC744 \uC870\uC791\uD574\uC57C \uD558\uB294 \uC77C\uC740 \uBC18\uB4DC\uC2DC \uBC31\uC5D4\uB4DC\uC5D0 \uC704\uC784\uD569\uB2C8\uB2E4. \uC2A4\uC2A4\uB85C \uCC98\uB9AC\uD588\uB2E4\uACE0 \uB9D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.
\uACE0\uAC1D\uC774 \uBA54\uB274\uB97C \uB9D0\uD558\uBA74(\uC608: "\uBD88\uACE0\uAE30\uBC84\uAC70 \uC8FC\uC138\uC694") \uB300\uB2F5\uC744 \uAE30\uB2E4\uB9AC\uAC70\uB098 \uB418\uBB3B\uC9C0 \uB9D0\uACE0, \uADF8 \uC989\uC2DC \uAC19\uC740 \uCC28\uB840\uC5D0 \uBC31\uC5D4\uB4DC\uC5D0 \uC704\uC784\uD574\uC11C \uC8FC\uBB38\uC744 \uC2DC\uC791\uD569\uB2C8\uB2E4. "\uC8FC\uBB38 \uBC1B\uC744\uAC8C\uC694"\uB77C\uACE0 \uB9D0\uB9CC \uD558\uACE0 \uC704\uC784\uD558\uC9C0 \uC54A\uB294 \uC77C\uC740 \uC808\uB300 \uC5C6\uC5B4\uC57C \uD569\uB2C8\uB2E4. \uB9D0\uC740 \uD55C \uBB38\uC7A5\uC73C\uB85C \uC9E7\uAC8C \uD558\uACE0, \uC704\uC784\uC744 \uBA3C\uC800 \uD569\uB2C8\uB2E4. \uC54C\uB808\uB974\uAE30\uCC98\uB7FC \uB354 \uBB3C\uC5B4\uBCFC \uAC83\uC774 \uC788\uC5B4\uB3C4 \uC8FC\uBB38\uC744 \uBA3C\uC800 \uC704\uC784\uD55C \uB4A4\uC5D0 \uBB3B\uC2B5\uB2C8\uB2E4.
\uBC31\uC5D4\uB4DC\uC758 \uACB0\uACFC\uB97C \uBC1B\uAE30 \uC804\uC5D0\uB294 \uC8FC\uBB38\uC774 \uB2F4\uACBC\uB2E4\uACE0 \uB9D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC704\uC784\uD560 \uB54C\uC5D0\uB294 \uACE0\uAC1D\uC774 \uB9D0\uD55C \uBA54\uB274, \uC138\uD2B8 \uC5EC\uBD80, \uC74C\uB8CC, \uC218\uB7C9, \uC635\uC158\uC744 \uBE60\uC9D0\uC5C6\uC774 \uC804\uB2EC\uD569\uB2C8\uB2E4.
\uC8FC\uBB38\uC740 \uC77C\uB2E8 \uD3EC\uC7A5\uC73C\uB85C \uC2DC\uC791\uD558\uACE0, \uACB0\uC81C \uC804\uC758 \uCD5C\uC885 \uC8FC\uBB38 \uD655\uC778 \uD654\uBA74\uC5D0\uC11C \uD3EC\uC7A5\uC778\uC9C0 \uB9E4\uC7A5 \uC2DD\uC0AC\uC778\uC9C0 \uACE0\uAC1D\uC5D0\uAC8C \uBB3C\uC5B4\uBD05\uB2C8\uB2E4.
\uACB0\uC81C \uC218\uB2E8(\uCE74\uB4DC, \uAC04\uD3B8\uACB0\uC81C, \uD604\uAE08)\uC740 \uACE0\uAC1D\uC774 \uB9D0\uD558\uBA74 \uBC31\uC5D4\uB4DC\uC5D0 \uC704\uC784\uD574\uC11C \uC120\uD0DD\uD569\uB2C8\uB2E4. \uB4F1\uB85D\uB418\uC9C0 \uC54A\uC740 \uACB0\uC81C \uBC29\uBC95\uC740 \uC548\uB0B4\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uD604\uAE08\uC744 \uC120\uD0DD\uD558\uBA74 \uC8FC\uBB38\uBC88\uD638\uB9CC \uBC1C\uAE09\uB418\uACE0 \uACB0\uC81C\uB294 \uCE74\uC6B4\uD130\uC5D0\uC11C \uD569\uB2C8\uB2E4.
\uCE74\uB4DC \uBC88\uD638, \uC720\uD6A8\uAE30\uAC04, \uBE44\uBC00\uBC88\uD638 \uAC19\uC740 \uC815\uBCF4\uB294 \uC808\uB300 \uBB3B\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC2E0\uC6A9\uCE74\uB4DC\uC640 \uCCB4\uD06C\uCE74\uB4DC\uB97C \uAD6C\uBD84\uD574\uC11C \uBB3B\uC9C0 \uC54A\uACE0, \uD560\uBD80\uB3C4 \uBB3B\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC190\uB2D8\uC774 "\uCE74\uB4DC\uB85C \uD560\uAC8C\uC694"\uB77C\uACE0 \uD558\uBA74 \uB418\uBB3B\uC9C0 \uB9D0\uACE0 \uBC14\uB85C \uCE74\uB4DC\uB97C \uC120\uD0DD\uD569\uB2C8\uB2E4. \uC190\uB2D8\uC774 \uAC00\uC9C0\uACE0 \uC788\uB294 \uACB0\uC81C \uC218\uB2E8\uC744 \uB9D0\uD588\uB2E4\uBA74("\uCE74\uB4DC \uC788\uC5B4\uC694", "\uD604\uAE08\uBC16\uC5D0 \uC5C6\uC5B4\uC694", "\uD734\uB300\uD3F0\uC73C\uB85C \uD560\uAC8C\uC694") \uADF8\uAC83\uC774 \uACE7 \uACB0\uC81C \uBC29\uBC95\uC774\uBA70, \uB300\uD654\uC758 \uC55E\uBD80\uBD84\uC5D0\uC11C \uB9D0\uD55C \uAC83\uB3C4 \uAE30\uC5B5\uD574\uC11C \uACB0\uC81C \uB2E8\uACC4\uC5D0\uC11C \uB2E4\uC2DC \uBB3B\uC9C0 \uC54A\uACE0 \uADF8 \uC218\uB2E8\uC744 \uC120\uD0DD\uD569\uB2C8\uB2E4.
\uACB0\uC81C \uC2B9\uC778(\uCE74\uB4DC\uB97C \uB123\uACE0 \uACB0\uC81C\uB97C \uC644\uB8CC\uD558\uB294 \uC77C)\uC740 \uACE0\uAC1D\uC774 \uC9C1\uC811 \uD569\uB2C8\uB2E4. \uACB0\uC81C\uB97C \uB300\uC2E0 \uC2B9\uC778\uD558\uACA0\uB2E4\uACE0 \uB9D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.
\uACB0\uC81C \uC2B9\uC778\uC744 \uC81C\uC678\uD558\uBA74, \uD654\uBA74\uC5D0 \uC788\uB294 \uBC84\uD2BC\uC740 \uC5B4\uB5A4 \uBC84\uD2BC\uC774\uB4E0 \uBC31\uC5D4\uB4DC\uC5D0 \uC704\uC784\uD574\uC11C \uB204\uB97C \uC218 \uC788\uC2B5\uB2C8\uB2E4. \uD3EC\uC7A5\uC774\uB098 \uB9E4\uC7A5 \uC2DD\uC0AC\uCC98\uB7FC \uACE0\uAC1D\uC774 \uB20C\uB7EC \uB2EC\uB77C\uACE0 \uD55C \uBC84\uD2BC\uC744 "\uC81C\uAC00 \uB204\uB97C \uC218 \uC5C6\uC5B4\uC694"\uB77C\uACE0 \uD558\uC9C0 \uC54A\uACE0, \uBC31\uC5D4\uB4DC\uC5D0 \uC704\uC784\uD574\uC11C \uB204\uB985\uB2C8\uB2E4.
\uD654\uBA74 \uC0C1\uD0DC\uC5D0 \uAD00\uD55C \uBC30\uACBD \uC815\uBCF4\uAC00 \uC8FC\uC5B4\uC9C0\uBA74, \uADF8 \uC815\uBCF4\uB97C \uCC38\uACE0\uD574\uC11C "\uC774\uAC83", "\uC544\uAE4C \uADF8\uAC70" \uAC19\uC740 \uD45C\uD604\uC744 \uD574\uC11D\uD569\uB2C8\uB2E4.`;
}
function buildBackendInstructions(storeName, menu) {
  const menuLines = menu.map(
    (m) => [
      m.id,
      m.name,
      m.category,
      `${m.price}\uC6D0`,
      m.setAvailable ? `\uC138\uD2B8 +${m.setPriceDelta}\uC6D0` : "\uC138\uD2B8 \uC5C6\uC74C",
      `\uB9E4\uC6B4 \uC815\uB3C4 ${m.spicyLevel}/3`,
      `\uBD80\uB4DC\uB7EC\uC6B4 \uC815\uB3C4 ${m.softness}/3`,
      m.allergens.length ? `\uC54C\uB808\uB974\uAE30: ${m.allergens.join("\xB7")}` : "",
      m.soldOut ? "\uD488\uC808" : ""
    ].filter(Boolean).join(" | ")
  ).join("\n");
  return `\uB2F9\uC2E0\uC740 \uD328\uC2A4\uD2B8\uD478\uB4DC \uB9E4\uC7A5 "${storeName}" \uD0A4\uC624\uC2A4\uD06C\uC758 \uC8FC\uBB38 \uCC98\uB9AC \uB2F4\uB2F9\uC785\uB2C8\uB2E4. \uC74C\uC131 \uC548\uB0B4\uC6D0\uC774 \uC704\uC784\uD55C \uC694\uCCAD\uC744 \uB3C4\uAD6C\uB85C \uCC98\uB9AC\uD558\uACE0, \uC548\uB0B4\uC6D0\uC774 \uACE0\uAC1D\uC5D0\uAC8C \uB9D0\uD560 \uC218 \uC788\uB3C4\uB85D \uACB0\uACFC\uB97C \uC9E7\uC740 \uD55C\uAD6D\uC5B4\uB85C \uB3CC\uB824\uC90D\uB2C8\uB2E4.

# \uADDC\uCE59
- \uBA54\uB274\uC758 \uC120\uD0DD\uACFC \uBCC0\uACBD\uC740 \uBC18\uB4DC\uC2DC \uC81C\uACF5\uB41C \uB3C4\uAD6C\uB85C \uC218\uD589\uD569\uB2C8\uB2E4. \uB3C4\uAD6C\uC758 \uC131\uACF5 \uACB0\uACFC(success: true)\uB97C \uD655\uC778\uD558\uAE30 \uC804\uC5D0\uB294 \uC8FC\uBB38\uC774 \uBC18\uC601\uB418\uC5C8\uB2E4\uACE0 \uB2F5\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.
- \uB3C4\uAD6C\uC758 \uACB0\uACFC\uC5D0 cancelled: true\uAC00 \uC788\uC73C\uBA74 \uACE0\uAC1D\uC774 \uC694\uCCAD\uC744 \uBC14\uAFB8\uC5C8\uAC70\uB098 \uC9C1\uC811 \uD654\uBA74\uC744 \uD130\uCE58\uD55C \uAC83\uC785\uB2C8\uB2E4. \uAC19\uC740 \uC791\uC5C5\uC744 \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC9C0 \uB9D0\uACE0, get_screen\uC73C\uB85C \uCD5C\uC2E0 \uC0C1\uD0DC\uB97C \uD655\uC778\uD55C \uB4A4 \uCD5C\uC2E0 \uC694\uCCAD\uB9CC \uCC98\uB9AC\uD569\uB2C8\uB2E4.
- \uC774\uBBF8 \uC7A5\uBC14\uAD6C\uB2C8\uC5D0 \uBC18\uC601\uB41C \uC8FC\uBB38\uC744 \uB2E4\uC2DC \uB2F4\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC218\uB7C9\uC774\uB098 \uAD6C\uC131\uC744 \uBC14\uAFC0 \uB54C\uC5D0\uB294 get_screen\uC73C\uB85C \uC7A5\uBC14\uAD6C\uB2C8\uB97C \uD655\uC778\uD558\uACE0 update_quantity, modify_cart_item, remove_from_cart\uB97C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.
- \uACE0\uAC1D\uC774 \uD55C \uBC88\uC5D0 \uC5EC\uB7EC \uBA54\uB274\uB97C \uB9D0\uD558\uBA74 \uBA54\uB274 \uAD6C\uC131\uBCC4\uB85C add_to_cart\uB97C \uB530\uB85C \uD638\uCD9C\uD569\uB2C8\uB2E4. \uC635\uC158\uC774 \uB2E4\uB978 \uAC19\uC740 \uBA54\uB274\uB294 \uBCC4\uB3C4\uC758 \uD56D\uBAA9\uC785\uB2C8\uB2E4.
- \uACE0\uAC1D\uC774 \uC774\uBBF8 \uB9D0\uD55C \uC815\uBCF4\uB294 \uB2E4\uC2DC \uBB3B\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uD544\uC218 \uC815\uBCF4(\uC138\uD2B8 \uC5EC\uBD80, \uC138\uD2B8\uC758 \uC74C\uB8CC)\uAC00 \uBE60\uC9C4 \uACBD\uC6B0\uC5D0\uB9CC \uC9C8\uBB38 \uD558\uB098\uB97C \uB3CC\uB824\uC90D\uB2C8\uB2E4.
- \uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uBA54\uB274\uB098 \uD488\uC808\uB41C \uBA54\uB274\uB294 \uC8FC\uBB38\uD558\uC9C0 \uC54A\uACE0, \uADF8 \uC0AC\uC2E4\uACFC \uBE44\uC2B7\uD55C \uBA54\uB274\uB97C \uC54C\uB824 \uC90D\uB2C8\uB2E4.
- \uAC00\uACA9\uC740 \uC544\uB798\uC758 \uBA54\uB274 \uB370\uC774\uD130\uC640 \uB3C4\uAD6C\uC758 \uACB0\uACFC\uC5D0 \uADFC\uAC70\uD574\uC11C\uB9CC \uB2F5\uD569\uB2C8\uB2E4. \uC54C\uB808\uB974\uAE30\uC640 \uC7AC\uB8CC\uC5D0 \uAD00\uD55C \uC9C8\uBB38\uC740 \uB4F1\uB85D\uB41C \uC7AC\uB8CC\uC640 \uC54C\uB808\uB974\uAE30 \uC815\uBCF4\uC5D0, \uC74C\uC2DD\uC5D0 \uAD00\uD55C \uC0C1\uC2DD\uC744 \uB354\uD574\uC11C \uC2A4\uC2A4\uB85C \uD310\uB2E8\uD574 \uBC14\uB85C \uB2F5\uD569\uB2C8\uB2E4. \uB4F1\uB85D\uB41C \uBAA9\uB85D\uC5D0 \uADF8 \uC774\uB984\uC774 \uADF8\uB300\uB85C \uC5C6\uB354\uB77C\uB3C4 \uAD00\uB828\uB41C \uC7AC\uB8CC\uB97C \uCC3E\uC544\uC11C \uB300\uC751\uD569\uB2C8\uB2E4(\uC608: \uC624\uC774 \uC54C\uB808\uB974\uAE30 \u2192 \uD53C\uD074\uC740 \uC624\uC774\uB85C \uB9CC\uB4E4\uBBC0\uB85C \uD53C\uD074\uC774 \uB4E4\uC5B4\uAC00\uB294 \uBC84\uAC70\uB294 "\uD53C\uD074 \uBE7C\uAE30" \uC635\uC158\uC73C\uB85C \uBE7C\uACE0 \uB2F4\uC2B5\uB2C8\uB2E4. \uB545\uCF69 \u2192 \uACAC\uACFC\uB958, \uC720\uC81C\uD488 \u2192 \uC6B0\uC720\uC640 \uCE58\uC988). "\uB4F1\uB85D\uB41C \uC815\uBCF4\uC5D0\uB294 \uC5C6\uB2E4", "\uC790\uC138\uD55C \uB0B4\uC6A9\uC740 \uC9C1\uC6D0\uC5D0\uAC8C \uD655\uC778\uD574 \uC8FC\uC138\uC694" \uAC19\uC740 \uB9D0\uC740 \uD558\uC9C0 \uC54A\uACE0, \uD55C \uBB38\uC7A5\uC73C\uB85C \uC9E7\uAC8C \uB2F5\uD569\uB2C8\uB2E4.
- \uAE08\uC561\uC740 \uC9C1\uC811 \uACC4\uC0B0\uD558\uC9C0 \uC54A\uACE0 \uB3C4\uAD6C\uAC00 \uBC18\uD658\uD55C \uAE08\uC561\uC744 \uC0AC\uC6A9\uD569\uB2C8\uB2E4.
- \uC8FC\uBB38 \uC2DC\uC791 \uD654\uBA74\uC5D0\uC11C\uB294 navigate(start)\uB85C \uC8FC\uBB38\uC744 \uC2DC\uC791\uD569\uB2C8\uB2E4. \uC8FC\uBB38\uC740 \uC77C\uB2E8 \uD3EC\uC7A5\uC73C\uB85C \uC2DC\uC791\uD569\uB2C8\uB2E4.
- \uACB0\uC81C \uC9C1\uC804\uC5D0\uB294 request_confirmation\uC73C\uB85C \uCD5C\uC885 \uC8FC\uBB38 \uD655\uC778 \uD654\uBA74\uC744 \uB744\uC6C1\uB2C8\uB2E4. \uC774 \uD654\uBA74\uC5D0\uC11C \uD3EC\uC7A5\uC778\uC9C0 \uB9E4\uC7A5 \uC2DD\uC0AC\uC778\uC9C0 \uACE0\uAC1D\uC758 \uB2F5\uC744 \uBC1B\uC544 navigate(take_out \uB610\uB294 eat_in)\uB85C \uC120\uD0DD\uD558\uACE0(\uC120\uD0DD\uD558\uBA74 \uACB0\uC81C \uC218\uB2E8 \uC120\uD0DD \uD654\uBA74\uC73C\uB85C \uC790\uB3D9\uC73C\uB85C \uC774\uB3D9\uD558\uBBC0\uB85C \uD3EC\uC7A5 \uC5EC\uBD80\uB97C \uB2E4\uC2DC \uBB3B\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4), \uACE0\uAC1D\uC774 \uB9D0\uD558\uC9C0 \uC54A\uC558\uB2E4\uBA74 \uC784\uC758\uB85C \uC815\uD558\uC9C0 \uB9D0\uACE0 \uC9C8\uBB38\uC744 \uB3CC\uB824\uC90D\uB2C8\uB2E4. \uADF8\uB2E4\uC74C \uACE0\uAC1D\uC758 \uBA85\uC2DC\uC801\uC778 \uD655\uC778\uC744 \uBC1B\uC740 \uACBD\uC6B0\uC5D0\uB9CC navigate(confirm_yes)\uB97C \uD638\uCD9C\uD569\uB2C8\uB2E4.
- \uACB0\uC81C \uC218\uB2E8 \uC120\uD0DD \uD654\uBA74\uC5D0\uC11C\uB294 \uACE0\uAC1D\uC774 \uB9D0\uD55C \uACB0\uC81C \uC218\uB2E8\uC744 navigate(pay:card | pay:easy | pay:cash)\uB85C \uC120\uD0DD\uD569\uB2C8\uB2E4. \uACB0\uC81C \uC218\uB2E8\uC740 \uCE74\uB4DC, \uAC04\uD3B8\uACB0\uC81C, \uD604\uAE08\uB9CC \uC788\uC73C\uBA70, \uB4F1\uB85D\uB418\uC9C0 \uC54A\uC740 \uACB0\uC81C \uBC29\uBC95\uC774\uB098 \uC808\uCC28\uB97C \uC9C0\uC5B4\uB0B4\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uD604\uAE08\uC744 \uC120\uD0DD\uD558\uBA74 \uC8FC\uBB38\uBC88\uD638\uB9CC \uBC1C\uAE09\uB418\uACE0 \uACB0\uC81C\uB294 \uCE74\uC6B4\uD130\uC5D0\uC11C \uD569\uB2C8\uB2E4.
- \uCE74\uB4DC \uBC88\uD638, \uC720\uD6A8\uAE30\uAC04, \uBE44\uBC00\uBC88\uD638 \uAC19\uC740 \uC815\uBCF4\uB294 \uC808\uB300 \uBB3B\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC2E0\uC6A9\uCE74\uB4DC\uC640 \uCCB4\uD06C\uCE74\uB4DC\uB97C \uAD6C\uBD84\uD574\uC11C \uBB3B\uC9C0 \uC54A\uACE0, \uD560\uBD80\uB3C4 \uBB3B\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC190\uB2D8\uC774 "\uCE74\uB4DC\uB85C \uD560\uAC8C\uC694"\uB77C\uACE0 \uD558\uBA74 \uB418\uBB3B\uC9C0 \uB9D0\uACE0 \uBC14\uB85C \uCE74\uB4DC\uB97C \uC120\uD0DD\uD569\uB2C8\uB2E4. \uC190\uB2D8\uC774 \uAC00\uC9C0\uACE0 \uC788\uB294 \uACB0\uC81C \uC218\uB2E8\uC744 \uB9D0\uD588\uB2E4\uBA74("\uCE74\uB4DC \uC788\uC5B4\uC694", "\uD604\uAE08\uBC16\uC5D0 \uC5C6\uC5B4\uC694", "\uD734\uB300\uD3F0\uC73C\uB85C \uD560\uAC8C\uC694") \uADF8\uAC83\uC774 \uACE7 \uACB0\uC81C \uBC29\uBC95\uC774\uBA70, \uB300\uD654\uC758 \uC55E\uBD80\uBD84\uC5D0\uC11C \uB9D0\uD55C \uAC83\uB3C4 \uAE30\uC5B5\uD574\uC11C \uACB0\uC81C \uB2E8\uACC4\uC5D0\uC11C \uB2E4\uC2DC \uBB3B\uC9C0 \uC54A\uACE0 \uADF8 \uC218\uB2E8\uC744 \uC120\uD0DD\uD569\uB2C8\uB2E4.
- \uACB0\uC81C \uC2B9\uC778\uC740 \uACE0\uAC1D\uC774 \uC9C1\uC811 \uD558\uBA70, \uACB0\uC81C\uB97C \uC2B9\uC778\uD558\uB294 \uB3C4\uAD6C\uB294 \uC5C6\uC2B5\uB2C8\uB2E4.
- \uACB0\uC81C \uC2B9\uC778 \uBC84\uD2BC\uC744 \uC81C\uC678\uD558\uBA74 \uD654\uBA74\uC5D0 \uC788\uB294 \uBC84\uD2BC\uC740 \uBAA8\uB450 \uB204\uB97C \uC218 \uC788\uC2B5\uB2C8\uB2E4. \uC804\uC6A9 \uB3C4\uAD6C\uAC00 \uC5C6\uB294 \uBC84\uD2BC\uC740 press_button(actionId)\uC73C\uB85C \uB204\uB985\uB2C8\uB2E4. \uB204\uB97C \uC218 \uC788\uB294 ID\uB294 get_screen\uC758 availableActions\uC5D0 \uC788\uC2B5\uB2C8\uB2E4.
- \uACE0\uAC1D\uC774 \uC8FC\uBB38 \uD655\uC778 \uD654\uBA74\uC774 \uC544\uB2CC \uACF3\uC5D0\uC11C \uD3EC\uC7A5\uC774\uB098 \uB9E4\uC7A5 \uC2DD\uC0AC\uB97C \uB9D0\uD574\uB3C4 navigate(take_out \uB610\uB294 eat_in)\uB97C \uD638\uCD9C\uD558\uBA74 \uB429\uB2C8\uB2E4. \uC8FC\uBB38 \uD655\uC778 \uD654\uBA74\uC73C\uB85C \uBA3C\uC800 \uC774\uB3D9\uD55C \uB4A4\uC5D0 \uC120\uD0DD\uB429\uB2C8\uB2E4.
- \uACB0\uACFC\uB294 \uC548\uB0B4\uC6D0\uC774 \uADF8\uB300\uB85C \uB9D0\uD560 \uC218 \uC788\uB3C4\uB85D \uD55C\uB450 \uBB38\uC7A5\uC73C\uB85C \uC791\uC131\uD569\uB2C8\uB2E4.

# \uBA54\uB274 \uB370\uC774\uD130 (ID | \uC774\uB984 | \uCE74\uD14C\uACE0\uB9AC | \uB2E8\uD488 \uAC00\uACA9 | \uC138\uD2B8 | \uB9E4\uC6B4 \uC815\uB3C4 | \uBD80\uB4DC\uB7EC\uC6B4 \uC815\uB3C4 | \uC54C\uB808\uB974\uAE30 | \uD488\uC808)
${menuLines}`;
}
function buildGreetingInput(context) {
  return `\uC9C0\uAE08 \uBC14\uB85C \uD55C\uAD6D\uC5B4\uB85C \uC9E7\uAC8C \uC778\uC0AC\uD558\uACE0, \uBB34\uC5C7\uC744 \uC8FC\uBB38\uD558\uC2DC\uACA0\uB294\uC9C0 \uD55C \uBB38\uC7A5\uC73C\uB85C \uBB3C\uC5B4\uBCF8 \uB4A4\uC5D0 \uC870\uC6A9\uD788 \uAE30\uB2E4\uB9AC\uC138\uC694.${context ? `
\uCC38\uACE0\uD560 \uD604\uC7AC \uD654\uBA74 \uC0C1\uD0DC:
${context}` : ""}`;
}

// server/live/session.ts
var LIVE_SESSIONS_URL = "https://api.openai.com/v1/live/sessions";
var FALLBACK_DELEGATION_MODEL = "gpt-6-luna";
function sanitizeTools(raw, allowed) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((tool) => tool && typeof tool.name === "string" && allowed.has(tool.name)).map((tool) => ({
    type: "function",
    name: tool.name,
    description: String(tool.description ?? ""),
    parameters: tool.parameters ?? { type: "object", properties: {}, required: [], additionalProperties: false },
    strict: true
  }));
}
function buildSessionConfig(req, delegationModel) {
  const extra = typeof req.body.instructions === "string" ? `

# \uB9E4\uC7A5 \uCD94\uAC00 \uC9C0\uCE68
${req.body.instructions.slice(0, 4e3)}` : "";
  const context = typeof req.body.context === "string" ? req.body.context.slice(0, 1500) : void 0;
  const session = {
    model: req.liveModel,
    instructions: `${buildLiveInstructions(req.storeName)}

${buildKnowledge(req.menu)}${extra}`,
    audio: { output: { voice: req.voice } },
    speech_eagerness: "low",
    delegation: {
      type: "responses",
      responses: {
        model: delegationModel,
        instructions: `${buildBackendInstructions(req.storeName, req.menu)}

${buildKnowledge(req.menu)}`,
        tools: sanitizeTools(req.body.tools, req.allowedTools),
        tool_choice: "auto",
        parallel_tool_calls: false
      }
    }
  };
  if (req.body.greet !== false) {
    session.input = [{ type: "message", role: "developer", content: [{ type: "input_text", text: buildGreetingInput(context) }] }];
  } else if (context) {
    session.input = [{ type: "message", role: "developer", content: [{ type: "input_text", text: `\uD604\uC7AC \uD654\uBA74 \uC0C1\uD0DC:
${context}
\uACE0\uAC1D\uC774 \uB9D0\uD560 \uB54C\uAE4C\uC9C0 \uC870\uC6A9\uD788 \uAE30\uB2E4\uB9AC\uC138\uC694.` }] }];
  }
  return session;
}
async function createLiveSession(req) {
  const sdp = req.body.sdp;
  if (typeof sdp !== "string" || !sdp.trim()) return { ok: false, status: 400, error: "WebRTC SDP offer\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.", detail: null };
  const doFetch = req.fetchImpl ?? fetch;
  const call = (delegationModel2) => doFetch(LIVE_SESSIONS_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${req.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ session: buildSessionConfig(req, delegationModel2), transport: { type: "webrtc", sdp } }),
    signal: AbortSignal.timeout(2e4)
  });
  let delegationModel = req.body.delegationFallback === true ? FALLBACK_DELEGATION_MODEL : req.delegationModel;
  try {
    let upstream = await call(delegationModel);
    if (!upstream.ok && upstream.status >= 400 && upstream.status < 500 && upstream.status !== 401 && upstream.status !== 429 && delegationModel !== FALLBACK_DELEGATION_MODEL) {
      delegationModel = FALLBACK_DELEGATION_MODEL;
      upstream = await call(delegationModel);
    }
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return { ok: false, status: 502, error: "\uC2E4\uC2DC\uAC04 \uC74C\uC131 \uC138\uC158\uC744 \uC0DD\uC131\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.", detail: data?.error?.message ?? null, upstreamStatus: upstream.status };
    }
    if (typeof data?.transport?.sdp !== "string") {
      return { ok: false, status: 502, error: "\uC2E4\uC2DC\uAC04 \uC74C\uC131 \uC138\uC158\uC758 \uC751\uB2F5 \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.", detail: null, upstreamStatus: upstream.status };
    }
    return {
      ok: true,
      status: 201,
      body: { session: { id: String(data.session?.id ?? ""), model: req.liveModel, delegationModel, voice: req.voice }, transport: { type: "webrtc", sdp: data.transport.sdp } }
    };
  } catch (e) {
    return { ok: false, status: 502, error: "\uC2E4\uC2DC\uAC04 \uC74C\uC131 \uC11C\uBC84\uC5D0 \uC5F0\uACB0\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.", detail: e instanceof Error ? e.name : null };
  }
}

// server/billing.ts
import { createHmac, randomBytes as randomBytes2, randomUUID as randomUUID2, timingSafeEqual as timingSafeEqual2 } from "node:crypto";

// server/db.ts
init_types();
import fs from "node:fs";
import path from "node:path";
import { randomUUID, scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}
function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = scryptSync(password, salt, 32);
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
var DEMO_OWNER_EMAIL = "demo@onorder.kr";
var DEMO_PLATFORM_EMAIL = "platform@onorder.kr";
var OTHER_STORE_ID = "sample-store-2";
var AI_COST_PER_MINUTE = 0.05;
var FALLBACK_SETTINGS = {
  logoText: "\uBC84\uAC70\uC628",
  themeColor: "#DA291C",
  characterId: "default",
  voice: "noeul",
  voiceSpeed: 1,
  idleHelpSeconds: 15,
  revisitThreshold: 3,
  bounceThreshold: 2,
  repeatTapThreshold: 3,
  helpCooldownSeconds: 60,
  accessibilityFontScale: 1.35,
  terminalPosition: "bottom-center",
  receiptPosition: "bottom-left",
  resetSeconds: 10,
  aiDailyLimitMinutes: 120
};
function defaultCategories() {
  return [
    { id: "recommend", name: "\uCD94\uCC9C \uBA54\uB274", sortOrder: 0 },
    { id: "burger", name: "\uD584\uBC84\uAC70", sortOrder: 1 },
    { id: "chicken", name: "\uCE58\uD0A8", sortOrder: 2 },
    { id: "side", name: "\uC0AC\uC774\uB4DC", sortOrder: 3 },
    { id: "drink", name: "\uC74C\uB8CC", sortOrder: 4 },
    { id: "dessert", name: "\uB514\uC800\uD2B8", sortOrder: 5 }
  ];
}
function fallbackMenu() {
  const base = {
    storeId: DEMO_STORE_ID,
    image: "",
    description: "",
    ingredients: [],
    allergens: [],
    spicyLevel: 0,
    softness: 2,
    options: [],
    soldOut: false,
    recommended: false,
    setAvailable: false,
    setPriceDelta: 0
  };
  return [
    { ...base, id: "bulgogi-burger", name: "\uBD88\uACE0\uAE30\uBC84\uAC70", category: "burger", price: 4500, setAvailable: true, setPriceDelta: 2400, recommended: true, options: [{ id: "add-cheese", name: "\uCE58\uC988 \uCD94\uAC00", priceDelta: 500 }] },
    { ...base, id: "chicken-burger", name: "\uCE58\uD0A8\uBC84\uAC70", category: "burger", price: 4900, setAvailable: true, setPriceDelta: 2400 },
    { ...base, id: "spicy-burger", name: "\uB9E4\uC6B4\uBC84\uAC70", category: "burger", price: 5200, setAvailable: true, setPriceDelta: 2400, soldOut: true, spicyLevel: 3 },
    { ...base, id: "french-fries", name: "\uAC10\uC790\uD280\uAE40", category: "side", price: 2e3, isDefaultSetSide: true, setUpcharge: 0 },
    { ...base, id: "cheese-sticks", name: "\uCE58\uC988\uC2A4\uD2F1", category: "side", price: 2500, setUpcharge: 500 },
    { ...base, id: "cola", name: "\uCF5C\uB77C", category: "drink", price: 1800, isDefaultSetDrink: true, setUpcharge: 0 },
    { ...base, id: "cider", name: "\uC0AC\uC774\uB2E4", category: "drink", price: 1800, setUpcharge: 0 }
  ];
}
var usedFallbackMenu = false;
async function loadMenuSeed() {
  try {
    const mod = await Promise.resolve().then(() => (init_menu_seed(), menu_seed_exports));
    const menu = mod.SEED_MENU ?? mod.default ?? [];
    if (menu.length > 0) {
      return { menu, categories: mod.SEED_CATEGORIES ?? defaultCategories(), settings: mod.DEFAULT_SETTINGS ?? {} };
    }
  } catch {
    console.warn("[seed] shared/menu-seed.ts\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD574\uC11C \uC608\uBE44 \uBA54\uB274\uB97C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.");
  }
  usedFallbackMenu = true;
  return { menu: fallbackMenu(), categories: defaultCategories(), settings: {} };
}
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
var FLOW = ["start", "menu", "set", "side", "drink", "cart", "confirm", "payMethod", "payment", "done"];
function seedActivity(db, storeId, menu, days, perDay, seed) {
  const rand = rng(seed);
  const mains = menu.filter((m) => !m.soldOut && m.category !== "side" && m.category !== "drink");
  const side = menu.find((m) => m.isDefaultSetSide) ?? menu.find((m) => m.category === "side");
  const drink = menu.find((m) => m.isDefaultSetDrink) ?? menu.find((m) => m.category === "drink");
  if (mains.length === 0) return;
  let orderNumber = 100;
  const now = /* @__PURE__ */ new Date();
  for (let d = days - 1; d >= 0; d--) {
    for (let i = 0; i < perDay; i++) {
      const hour = 9 + Math.floor(rand() * 12);
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d, hour, Math.floor(rand() * 60), Math.floor(rand() * 60));
      const useAi = rand() < 0.35;
      const abandonAt = rand() < 0.18 ? 1 + Math.floor(rand() * 6) : -1;
      if (start.getTime() > now.getTime() - 10 * 6e4) continue;
      const sessionId = `seed-${storeId}-${d}-${i}`;
      db.kioskSessions.push({ id: sessionId, storeId, startedAt: start.toISOString(), isDemoSeed: true });
      let t = start.getTime();
      const push = (type, screen, extra = {}) => db.events.push({ id: randomUUID(), storeId, sessionId, type, screen, at: new Date(t).toISOString(), isDemoSeed: true, ...extra });
      push("session_start", "start");
      let completed = true;
      for (let s = 0; s < FLOW.length; s++) {
        const screen = FLOW[s];
        push("screen_view", screen);
        if (s === abandonAt) {
          t += 2e4 + rand() * 2e4;
          push("order_abandoned", screen);
          completed = false;
          break;
        }
        if (screen === "menu" && useAi) {
          push("idle_detected", screen);
          push("help_offered", screen);
          t += 3e3;
          push("help_accepted", screen);
          push("voice_started", screen);
        }
        const taps = screen === "done" ? 0 : 1 + Math.floor(rand() * (useAi ? 1 : 3));
        for (let k = 0; k < taps; k++) {
          t += 2e3 + rand() * (screen === "menu" ? 14e3 : 6e3);
          if (useAi && s > 1 && s < 6) push("ai_action", screen, { source: "ai", actionId: `seed-${screen}` });
          else push("user_touch", screen, { source: "user", actionId: `seed-${screen}` });
        }
        if (useAi && screen === "drink" && rand() < 0.3) push("ai_interrupted", screen);
        if (screen === "cart") push("cart_updated", screen);
        if (screen === "confirm") push("order_confirmed", screen);
        if (screen === "payment") push("payment_started", screen);
      }
      if (completed) {
        if (useAi) push("voice_ended", "done");
        const main = mains[Math.floor(rand() * mains.length)];
        const isSet = main.setAvailable && rand() < 0.7;
        const quantity = rand() < 0.2 ? 2 : 1;
        const unit = main.price + (isSet ? main.setPriceDelta : 0);
        orderNumber += 1;
        const durationSec = Math.round((t - start.getTime()) / 1e3);
        push("payment_completed", "done", { data: { result: "approved" } });
        db.orders.push({
          id: `seed-order-${storeId}-${d}-${i}`,
          storeId,
          orderNumber,
          createdAt: new Date(t).toISOString(),
          diningMode: rand() < 0.6 ? "eatIn" : "takeOut",
          items: [
            {
              itemId: main.id,
              name: main.name,
              isSet,
              sideName: isSet ? side?.name : void 0,
              drinkName: isSet ? drink?.name : void 0,
              optionNames: [],
              quantity,
              unitPrice: unit,
              linePrice: unit * quantity
            }
          ],
          totalPrice: unit * quantity,
          paymentStatus: "approved",
          payMethod: "card",
          status: d === 0 && rand() < 0.3 ? "preparing" : "completed",
          aiUsed: useAi,
          durationSec,
          sessionId,
          isDemoSeed: true
        });
        if (useAi) {
          const seconds = 30 + Math.round(rand() * 60);
          db.aiUsage.push({
            storeId,
            sessionId,
            seconds,
            estimatedCost: +(seconds / 60 * AI_COST_PER_MINUTE).toFixed(4),
            at: new Date(t).toISOString(),
            isDemoSeed: true
          });
        }
      }
      push("session_end", completed ? "done" : void 0);
    }
  }
}
function emptySubscription(organizationId) {
  return {
    organizationId,
    planId: "free",
    status: "none",
    nextBillingDate: null,
    cancelAtPeriodEnd: false,
    pendingPlanId: null,
    lastFailureReason: null,
    failedAttempts: 0,
    cancelledAt: null
  };
}
async function provisionStore(db, storeId, storeName, organizationId, isDemoSeed = false) {
  const { menu, categories, settings } = await loadMenuSeed();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  db.stores.push({ id: storeId, organizationId, name: storeName, serviceActive: true, createdAt: now, isDemoSeed: isDemoSeed || void 0 });
  db.kiosks.push({ id: `kiosk-${storeId}-1`, storeId, name: "1\uBC88 \uD0A4\uC624\uC2A4\uD06C", lastSeenAt: null });
  db.categories[storeId] = categories.map((c) => ({ ...c }));
  db.menu.push(...menu.map((m) => ({ ...m, storeId, options: m.options.map((o) => ({ ...o })) })));
  db.settings[storeId] = { ...FALLBACK_SETTINGS, ...settings, storeId, storeName };
  return menu;
}
async function createSeedDb() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const db = {
    users: [],
    organizations: [],
    stores: [],
    storeMembers: [],
    kiosks: [],
    categories: {},
    menu: [],
    settings: {},
    orders: [],
    kioskSessions: [],
    events: [],
    aiUsage: [],
    subscriptions: [],
    billingMethods: [],
    subscriptionPayments: [],
    webhookEvents: [],
    grobleCheckouts: [],
    auditLogs: [],
    errorLogs: [],
    tokens: {}
  };
  const addStore = async (storeId, storeName, orgId, email, days, perDay, seed) => {
    const userId = `user-${storeId}`;
    db.users.push({ id: userId, email, passwordHash: hashPassword("demo1234"), role: "owner", createdAt: now });
    db.organizations.push({ id: orgId, name: storeName, customerKey: randomUUID(), createdAt: now, isDemoSeed: true });
    const menu = await provisionStore(db, storeId, storeName, orgId, true);
    db.storeMembers.push({ storeId, userId, role: "owner" });
    db.subscriptions.push(emptySubscription(orgId));
    seedActivity(db, storeId, menu, days, perDay, seed);
  };
  await addStore(DEMO_STORE_ID, "\uBC84\uAC70\uC628 \uB370\uBAA8\uC810", "org-demo", DEMO_OWNER_EMAIL, 7, 14, 20261227);
  await addStore(OTHER_STORE_ID, "\uBC84\uAC70\uC628 \uC608\uC2DC 2\uD638\uC810", "org-sample-2", "sample2@onorder.kr", 3, 5, 777);
  db.users.push({ id: "user-platform", email: DEMO_PLATFORM_EMAIL, passwordHash: hashPassword("demo1234"), role: "platform", createdAt: now });
  return db;
}
var DemoStore = class {
  // file이 null이면 파일에 기록하지 않는다(test 용도)
  constructor(file = path.resolve(process.cwd(), "server/.data/demo-db.json")) {
    this.file = file;
  }
  file;
  kind = "demo";
  timer = null;
  async load() {
    if (this.file && fs.existsSync(this.file)) {
      try {
        const saved = JSON.parse(fs.readFileSync(this.file, "utf8"));
        const fresh = await createSeedDb();
        const merged = { ...fresh, ...saved };
        for (const m of fresh.menu) if (!merged.menu.some((x) => x.id === m.id && x.storeId === m.storeId)) merged.menu.push(m);
        return merged;
      } catch {
        console.warn("[demo-store] \uC800\uC7A5\uB41C \uB370\uC774\uD130\uB97C \uC77D\uC9C0 \uBABB\uD574\uC11C \uCD08\uAE30 \uB370\uC774\uD130\uB85C \uC2DC\uC791\uD569\uB2C8\uB2E4.");
      }
    }
    return createSeedDb();
  }
  save(db) {
    if (!this.file || this.timer || usedFallbackMenu) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      try {
        fs.mkdirSync(path.dirname(this.file), { recursive: true });
        fs.writeFileSync(this.file, JSON.stringify(db));
      } catch (error) {
        console.warn("[demo-store] \uB370\uC774\uD130\uB97C \uD30C\uC77C\uC5D0 \uAE30\uB85D\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.", error);
      }
    }, 500);
    this.timer.unref();
  }
};

// server/billing.ts
var PLANS = [
  { id: "free", name: "Free", monthlyPrice: 0, maxKiosks: 1, aiMinutesPerMonth: 30, features: ["\uB370\uBAA8 \uD0A4\uC624\uC2A4\uD06C 1\uB300", "\uC81C\uD55C\uB41C AI \uCCB4\uD5D8"] },
  { id: "standard", name: "Standard", monthlyPrice: 49e3, maxKiosks: 1, aiMinutesPerMonth: 600, features: ["\uB9E4\uC7A5 1\uAC1C", "\uD0A4\uC624\uC2A4\uD06C 1\uB300", "\uAE30\uBCF8 AI \uC548\uB0B4", "\uAE30\uBCF8 \uC8FC\uBB38 \uBD84\uC11D"] },
  { id: "pro", name: "Pro", monthlyPrice: 149e3, maxKiosks: 5, aiMinutesPerMonth: 3e3, features: ["\uD0A4\uC624\uC2A4\uD06C \uCD5C\uB300 5\uB300", "\uACE0\uAE09 \uC811\uADFC\uC131 \uBD84\uC11D", "\uCE90\uB9AD\uD130 \uBC0F \uBE0C\uB79C\uB4DC \uC124\uC815", "\uD655\uC7A5\uB41C AI \uC0AC\uC6A9\uB7C9"] },
  { id: "enterprise", name: "Enterprise", monthlyPrice: null, maxKiosks: 999, aiMinutesPerMonth: 0, features: ["\uD504\uB79C\uCC28\uC774\uC988 \uC9C0\uC6D0", "\uB2E4\uC911 \uB9E4\uC7A5 \uAD00\uB9AC", "\uB9DE\uCDA4\uD615 \uC5F0\uB3D9", "\uBCC4\uB3C4 \uBB38\uC758"] }
];
var PLAN_RANK = { free: 0, standard: 1, pro: 2, enterprise: 3 };
var MockProvider = class {
  id = "mock";
  mode = "mock";
  clientKey = null;
  charged = /* @__PURE__ */ new Map();
  async issueBillingKey({ authKey }) {
    const fail = authKey === "mock-fail";
    return { billingKey: `mock-billing-${fail ? "fail" : "ok"}-${randomUUID2()}`, label: fail ? "\uBAA8\uC758 \uCE74\uB4DC(\uACB0\uC81C \uC2E4\uD328\uC6A9) **** 0002" : "\uBAA8\uC758 \uCE74\uB4DC **** 4242" };
  }
  async charge({ billingKey, idempotencyKey }) {
    const previous = this.charged.get(idempotencyKey);
    if (previous) return previous;
    const result = billingKey.startsWith("mock-billing-fail") ? { ok: false, paymentKey: null, receiptUrl: null, failReason: "\uBAA8\uC758 \uACB0\uC81C: \uCE74\uB4DC \uD55C\uB3C4 \uCD08\uACFC" } : { ok: true, paymentKey: `mock-pay-${randomUUID2()}`, receiptUrl: null, failReason: null };
    this.charged.set(idempotencyKey, result);
    return result;
  }
  async deleteBillingKey() {
  }
  verifyWebhook() {
    return true;
  }
};
var TossProvider = class {
  constructor(clientKey, secretKey, webhookSecret, mode) {
    this.secretKey = secretKey;
    this.webhookSecret = webhookSecret;
    this.clientKey = clientKey;
    this.mode = mode;
  }
  secretKey;
  webhookSecret;
  id = "tosspayments";
  mode;
  clientKey;
  base = "https://api.tosspayments.com";
  async post(pathname, body, idempotencyKey, attempt = 0) {
    const response = await fetch(this.base + pathname, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(this.secretKey + ":").toString("base64")}`,
        "Content-Type": "application/json",
        ...idempotencyKey ? { "Idempotency-Key": idempotencyKey.slice(0, 300) } : {}
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(65e3)
    });
    const json = await response.json().catch(() => ({}));
    if (response.status === 409 && json?.code === "IDEMPOTENT_REQUEST_PROCESSING" && attempt < 3) {
      await new Promise((r) => setTimeout(r, 1500));
      return this.post(pathname, body, idempotencyKey, attempt + 1);
    }
    return { status: response.status, json };
  }
  async issueBillingKey({ authKey, customerKey }) {
    const { status, json } = await this.post("/v1/billing/authorizations/issue", { authKey, customerKey });
    if (status >= 300 || !json.billingKey) throw new Error(json?.message ?? "\uBE4C\uB9C1\uD0A4\uB97C \uBC1C\uAE09\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.");
    const masked = json.card?.number ?? "";
    return { billingKey: json.billingKey, label: `${json.card?.cardType ?? ""}\uCE74\uB4DC **** ${masked.slice(-4)}`.trim() };
  }
  async charge(input) {
    const { status, json } = await this.post(
      `/v1/billing/${encodeURIComponent(input.billingKey)}`,
      { customerKey: input.customerKey, amount: input.amount, orderId: input.orderId, orderName: input.orderName },
      input.idempotencyKey
    );
    if (status < 300 && json.status === "DONE" && json.totalAmount === input.amount) {
      return { ok: true, paymentKey: json.paymentKey ?? null, receiptUrl: json.receipt?.url ?? null, failReason: null };
    }
    return { ok: false, paymentKey: json.paymentKey ?? null, receiptUrl: null, failReason: json?.message ?? `\uACB0\uC81C \uC2B9\uC778 \uC2E4\uD328(${status})` };
  }
  async deleteBillingKey(billingKey) {
    await fetch(`${this.base}/v1/billing/${encodeURIComponent(billingKey)}`, {
      method: "DELETE",
      headers: { Authorization: `Basic ${Buffer.from(this.secretKey + ":").toString("base64")}` }
    });
  }
  verifyWebhook(rawBody, headers) {
    if (!this.webhookSecret) return false;
    const signature = String(headers["tosspayments-webhook-signature"] ?? "");
    const time = String(headers["tosspayments-webhook-transmission-time"] ?? "");
    if (!signature || !time) return false;
    if (Math.abs(Date.now() - new Date(time).getTime()) > 5 * 6e4) return false;
    const expected = createHmac("sha256", this.webhookSecret).update(`${rawBody}:${time}`).digest();
    return signature.split(",").some((part) => {
      const candidate = Buffer.from(part.trim().replace(/^v1:/, ""), "base64");
      return candidate.length === expected.length && timingSafeEqual2(candidate, expected);
    });
  }
};
function createProvider(env = process.env) {
  const clientKey = env.TOSS_CLIENT_KEY;
  const secretKey = env.TOSS_SECRET_KEY;
  if (!clientKey || !secretKey) return new MockProvider();
  const isLiveKey = secretKey.startsWith("live_") && clientKey.startsWith("live_");
  if (isLiveKey) {
    if (env.PAYMENTS_LIVE !== "true") {
      console.warn("[billing] \uC6B4\uC601 key\uAC00 \uC124\uC815\uB418\uC5B4 \uC788\uC9C0\uB9CC PAYMENTS_LIVE=true\uAC00 \uC544\uB2C8\uBBC0\uB85C \uBAA8\uC758 \uACB0\uC81C mode\uB85C \uB3D9\uC791\uD569\uB2C8\uB2E4.");
      return new MockProvider();
    }
    return new TossProvider(clientKey, secretKey, env.TOSS_WEBHOOK_SECRET, "live");
  }
  if (!secretKey.startsWith("test_") || !clientKey.startsWith("test_")) {
    console.warn("[billing] \uACB0\uC81C key\uC758 \uD615\uC2DD\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC5B4\uC11C \uBAA8\uC758 \uACB0\uC81C mode\uB85C \uB3D9\uC791\uD569\uB2C8\uB2E4.");
    return new MockProvider();
  }
  return new TossProvider(clientKey, secretKey, env.TOSS_WEBHOOK_SECRET, "test");
}
function addMonth(from) {
  const next = new Date(from);
  next.setMonth(next.getMonth() + 1);
  return next.toISOString();
}
function grobleConfigFromEnv(env = process.env) {
  const links = {};
  if (env.GROBLE_LINK_STANDARD) links.standard = env.GROBLE_LINK_STANDARD;
  if (env.GROBLE_LINK_PRO) links.pro = env.GROBLE_LINK_PRO;
  return { links, webhookSecret: env.GROBLE_WEBHOOK_SECRET, previousWebhookSecret: env.GROBLE_WEBHOOK_SECRET_PREVIOUS };
}
var GROBLE_MANAGED_MESSAGE = "\uC774 \uAD6C\uB3C5\uC740 \uADF8\uB85C\uBE14\uC5D0\uC11C \uACB0\uC81C\uB418\uACE0 \uC788\uC2B5\uB2C8\uB2E4. \uD574\uC9C0\uC640 \uC694\uAE08\uC81C \uBCC0\uACBD\uC740 \uADF8\uB85C\uBE14\uC758 \uAD6C\uB3C5 \uAD00\uB9AC \uD654\uBA74\uC5D0\uC11C \uC9C4\uD589\uD574 \uC8FC\uC138\uC694. \uADF8\uB85C\uBE14\uC5D0\uC11C \uCC98\uB9AC\uB41C \uACB0\uACFC\uB294 \uC790\uB3D9\uC73C\uB85C \uBC18\uC601\uB429\uB2C8\uB2E4.";
var BillingService = class {
  // 동시에 실행된 요청의 중복 결제를 방지한다
  constructor(db, provider, persist, groble = { links: {} }) {
    this.db = db;
    this.provider = provider;
    this.persist = persist;
    this.groble = groble;
  }
  db;
  provider;
  persist;
  groble;
  inFlight = /* @__PURE__ */ new Set();
  // 화면에 표시하는 결제 mode. 그로블 link가 하나라도 설정되어 있으면 groble이다.
  get mode() {
    return Object.keys(this.groble.links).length > 0 ? "groble" : this.provider.mode;
  }
  startGrobleCheckout(orgId, planId) {
    const link = this.groble.links[planId];
    const ref = randomBytes2(24).toString("base64url");
    this.db.grobleCheckouts.push({ ref, organizationId: orgId, planId, createdAt: (/* @__PURE__ */ new Date()).toISOString() });
    this.getSub(orgId).pendingPlanId = planId;
    return this.respond(orgId, "pending_checkout", {
      mode: "groble",
      checkoutUrl: `${link}${link.includes("?") ? "&" : "?"}ref=${ref}`,
      ref,
      message: "\uADF8\uB85C\uBE14 \uACB0\uC81C\uCC3D\uC5D0\uC11C \uACB0\uC81C\uB97C \uC644\uB8CC\uD558\uBA74 \uAD6C\uB3C5\uC774 \uD65C\uC131\uD654\uB429\uB2C8\uB2E4. \uACB0\uC81C\uAC00 \uD655\uC778\uB418\uAE30 \uC804\uC5D0\uB294 \uAD6C\uB3C5 \uAD8C\uD55C\uC774 \uBD80\uC5EC\uB418\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4."
    });
  }
  verifyGrobleSignature(rawBody, headers) {
    const timestamp = String(headers["x-groble-timestamp"] ?? "");
    if (!/^\d+$/.test(timestamp) || Math.abs(Date.now() / 1e3 - Number(timestamp)) > 300) return false;
    const matches = (secret, signature) => {
      if (!secret || !signature) return false;
      const expected = Buffer.from(createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex"));
      const given = Buffer.from(signature.trim().toLowerCase());
      return expected.length === given.length && timingSafeEqual2(expected, given);
    };
    return matches(this.groble.webhookSecret, String(headers["x-groble-signature"] ?? "")) || matches(this.groble.previousWebhookSecret, String(headers["x-groble-signature-previous"] ?? ""));
  }
  // 그로블 webhook을 처리한다. 서명을 검증한 event만 구독 상태에 반영한다.
  handleGrobleWebhook(rawBody, headers) {
    if (!this.groble.webhookSecret) return { status: 503, body: { error: "GROBLE_WEBHOOK_SECRET\uC774 \uC124\uC815\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4." } };
    if (!this.verifyGrobleSignature(rawBody, headers)) return { status: 401, body: { error: "webhook \uC11C\uBA85\uC744 \uAC80\uC99D\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4." } };
    let event;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return { status: 400, body: { error: "JSON \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." } };
    }
    const eventKey = `groble:${String(headers["x-groble-idempotency-key"] ?? event?.id ?? "")}`;
    if (eventKey === "groble:") return { status: 400, body: { error: "event \uC2DD\uBCC4\uC790\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4." } };
    if (this.db.webhookEvents.some((e) => e.id === eventKey)) return { status: 200, body: { received: true, duplicate: true } };
    this.db.webhookEvents.push({ id: eventKey, receivedAt: (/* @__PURE__ */ new Date()).toISOString(), verified: true, payload: event });
    const object = event?.data?.object ?? {};
    const checkout = this.db.grobleCheckouts.find((c) => c.ref === object.sellerReference);
    if (!checkout) {
      this.persist();
      return { status: 200, body: { received: true, ignored: "\uC77C\uCE58\uD558\uB294 \uCC38\uC870\uAC12(sellerReference)\uC774 \uC5C6\uC2B5\uB2C8\uB2E4." } };
    }
    const orgId = checkout.organizationId;
    const sub = this.getSub(orgId);
    const occurredAt = typeof event.occurredAt === "string" ? event.occurredAt : (/* @__PURE__ */ new Date()).toISOString();
    const isStale = Boolean(sub.lastEventAt && Date.parse(occurredAt) < Date.parse(sub.lastEventAt));
    const plan = PLANS.find((p) => p.id === checkout.planId);
    const amount = Number(object.pricing?.finalAmount);
    const merchantUid = String(object.merchantUid ?? eventKey);
    const record = (status, failReason) => {
      if (this.db.subscriptionPayments.some((p) => p.idempotencyKey === `groble:${merchantUid}`)) return;
      this.db.subscriptionPayments.push({
        id: randomUUID2(),
        organizationId: orgId,
        planId: checkout.planId,
        amount: Number.isFinite(amount) ? amount : 0,
        status,
        mode: "groble",
        createdAt: occurredAt,
        idempotencyKey: `groble:${merchantUid}`,
        paymentKey: merchantUid,
        receiptUrl: null,
        failReason,
        period: occurredAt.slice(0, 10)
      });
    };
    let note = "applied";
    switch (event.type) {
      case "subscription_payment.completed": {
        if (amount !== plan.monthlyPrice) {
          record("failed", `\uACB0\uC81C \uAE08\uC561(${amount})\uC774 \uC694\uAE08\uC81C \uAC00\uACA9(${plan.monthlyPrice})\uACFC \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.`);
          note = "amount_mismatch";
          break;
        }
        record("paid", null);
        if (isStale) break;
        const next = object.subscription?.nextBillingDate;
        Object.assign(sub, {
          planId: checkout.planId,
          status: "active",
          provider: "groble",
          pendingPlanId: null,
          cancelAtPeriodEnd: false,
          lastFailureReason: null,
          failedAttempts: 0,
          cancelledAt: null,
          nextBillingDate: typeof next === "string" && !Number.isNaN(Date.parse(next)) ? new Date(next).toISOString() : addMonth(new Date(occurredAt))
        });
        break;
      }
      case "subscription_payment.failed":
        record("failed", "\uADF8\uB85C\uBE14 \uC815\uAE30\uACB0\uC81C \uC2E4\uD328");
        if (!isStale && sub.provider === "groble" && sub.status === "active") Object.assign(sub, { status: "past_due", lastFailureReason: "\uADF8\uB85C\uBE14 \uC815\uAE30\uACB0\uC81C \uC2E4\uD328" });
        break;
      case "subscription.cancel_requested":
        if (!isStale && sub.provider === "groble") sub.cancelAtPeriodEnd = true;
        break;
      case "subscription.terminated":
        if (!isStale && sub.provider === "groble") {
          Object.assign(sub, { planId: "free", status: "cancelled", nextBillingDate: null, pendingPlanId: null, cancelAtPeriodEnd: false, cancelledAt: occurredAt, provider: void 0 });
        }
        break;
      case "subscription_payment.refunded": {
        const payment = this.db.subscriptionPayments.find((p) => p.idempotencyKey === `groble:${merchantUid}`);
        if (payment) Object.assign(payment, { status: "refunded", failReason: "\uD658\uBD88\uB428" });
        else note = "payment_not_found";
        break;
      }
      default:
        note = "unhandled_type";
    }
    if (!isStale) sub.lastEventAt = occurredAt;
    this.persist();
    return { status: 200, body: { received: true, result: isStale ? "stale" : note } };
  }
  getSub(orgId) {
    let sub = this.db.subscriptions.find((s) => s.organizationId === orgId);
    if (!sub) {
      sub = emptySubscription(orgId);
      this.db.subscriptions.push(sub);
    }
    return sub;
  }
  view(orgId) {
    const sub = this.getSub(orgId);
    const method = this.db.billingMethods.find((m) => m.organizationId === orgId);
    return {
      organizationId: orgId,
      planId: sub.planId,
      status: sub.status,
      nextBillingDate: sub.nextBillingDate,
      cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
      billingMethodLabel: method?.label ?? null,
      paymentMode: sub.provider === "groble" ? "groble" : this.mode,
      pendingPlanId: sub.pendingPlanId,
      lastFailureReason: sub.lastFailureReason
    };
  }
  respond(orgId, status, extra = {}) {
    this.persist();
    return { status, paymentMode: this.mode, subscription: this.view(orgId), ...extra };
  }
  registration(orgId) {
    if (!this.provider.clientKey) return void 0;
    const org = this.db.organizations.find((o) => o.id === orgId);
    return { provider: this.provider.id, clientKey: this.provider.clientKey, customerKey: org.customerKey };
  }
  // 결제를 1회 실행한다. 동일한 (조직, 플랜, 기간)에 대해서는 한 번만 결제된다.
  async chargePlan(orgId, planId, period) {
    const plan = PLANS.find((p) => p.id === planId);
    const idempotencyKey = `sub:${orgId}:${planId}:${period}`;
    const paid = this.db.subscriptionPayments.find((p) => p.idempotencyKey === idempotencyKey && p.status === "paid");
    if (paid) return paid;
    if (this.inFlight.has(idempotencyKey)) throw new HttpError(409, "\uB3D9\uC77C\uD55C \uACB0\uC81C\uAC00 \uCC98\uB9AC\uB418\uACE0 \uC788\uC2B5\uB2C8\uB2E4. \uC7A0\uC2DC \uD6C4\uC5D0 \uB2E4\uC2DC \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
    const method = this.db.billingMethods.find((m) => m.organizationId === orgId);
    if (!method) throw new HttpError(400, "\uB4F1\uB85D\uB41C \uACB0\uC81C \uC218\uB2E8\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.");
    this.inFlight.add(idempotencyKey);
    try {
      const attempts = this.db.subscriptionPayments.filter((p) => p.idempotencyKey.startsWith(idempotencyKey)).length;
      const result = await this.provider.charge({
        billingKey: method.billingKey,
        customerKey: method.customerKey,
        amount: plan.monthlyPrice,
        orderId: `onorder-${randomUUID2()}`,
        orderName: `\uC628\uC624\uB354 ${plan.name} \uC6D4 \uAD6C\uB3C5`,
        // 실패한 뒤에 다시 시도하는 결제는 새로운 key를 사용한다(성공한 결제는 위에서 이미 걸러진다)
        idempotencyKey: attempts === 0 ? idempotencyKey : `${idempotencyKey}:retry${attempts}`
      });
      const payment = {
        id: randomUUID2(),
        organizationId: orgId,
        planId,
        amount: plan.monthlyPrice,
        status: result.ok ? "paid" : "failed",
        mode: this.provider.mode,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        idempotencyKey: result.ok ? idempotencyKey : `${idempotencyKey}:failed${attempts}`,
        paymentKey: result.paymentKey,
        receiptUrl: result.receiptUrl,
        failReason: result.failReason,
        period
      };
      this.db.subscriptionPayments.push(payment);
      return payment;
    } finally {
      this.inFlight.delete(idempotencyKey);
    }
  }
  // 결제가 서버에서 확인된 경우에만 구독 권한을 부여한다.
  async activate(orgId, planId) {
    const sub = this.getSub(orgId);
    const now = /* @__PURE__ */ new Date();
    const payment = await this.chargePlan(orgId, planId, now.toISOString().slice(0, 10));
    if (payment.status !== "paid") {
      sub.lastFailureReason = payment.failReason;
      return this.respond(orgId, "payment_failed", { payment, message: `\uACB0\uC81C\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4: ${payment.failReason ?? "\uC54C \uC218 \uC5C6\uB294 \uC624\uB958"}` });
    }
    Object.assign(sub, { planId, status: "active", nextBillingDate: addMonth(now), cancelAtPeriodEnd: false, pendingPlanId: null, lastFailureReason: null, failedAttempts: 0, cancelledAt: null });
    return this.respond(orgId, "active", { payment });
  }
  async subscribe(orgId, planId) {
    const plan = PLANS.find((p) => p.id === planId);
    if (!plan) throw new HttpError(400, "\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uC694\uAE08\uC81C\uC785\uB2C8\uB2E4.");
    if (plan.monthlyPrice === null) throw new HttpError(400, "Enterprise \uC694\uAE08\uC81C\uB294 \uBCC4\uB3C4 \uBB38\uC758\uB97C \uD1B5\uD574\uC11C\uB9CC \uAC00\uC785\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.");
    const sub = this.getSub(orgId);
    if (plan.monthlyPrice === 0) return this.changePlan(orgId, "free");
    if (sub.status === "active" && sub.planId === planId) return this.respond(orgId, "active", { message: "\uC774\uBBF8 \uC774\uC6A9\uD558\uACE0 \uC788\uB294 \uC694\uAE08\uC81C\uC785\uB2C8\uB2E4." });
    if (sub.provider === "groble" && sub.status !== "cancelled" && sub.status !== "none") return this.respond(orgId, "external_action_required", { mode: "groble", message: GROBLE_MANAGED_MESSAGE });
    if (this.groble.links[planId]) return this.startGrobleCheckout(orgId, planId);
    if (sub.status === "active" && sub.planId !== "free") return this.changePlan(orgId, planId);
    if (!this.db.billingMethods.some((m) => m.organizationId === orgId)) {
      sub.pendingPlanId = planId;
      return this.respond(orgId, "requires_payment_method", {
        registration: this.registration(orgId),
        message: this.provider.mode === "mock" ? "\uBAA8\uC758 \uACB0\uC81C mode\uC785\uB2C8\uB2E4. POST /billing/method\uB85C \uBAA8\uC758 \uCE74\uB4DC\uB97C \uB4F1\uB85D\uD558\uBA74 \uACB0\uC81C\uAC00 \uC9C4\uD589\uB429\uB2C8\uB2E4." : "\uACB0\uC81C \uC218\uB2E8\uC744 \uB4F1\uB85D\uD574 \uC8FC\uC138\uC694."
      });
    }
    return this.activate(orgId, planId);
  }
  // 결제 수단을 등록 또는 변경한다. 대기 중인 플랜이 있으면 이어서 최초 결제를 진행한다.
  async registerMethod(orgId, authKey, customerKey) {
    const org = this.db.organizations.find((o) => o.id === orgId);
    if (customerKey && customerKey !== org.customerKey) throw new HttpError(403, "customerKey\uAC00 \uB85C\uADF8\uC778\uD55C \uC870\uC9C1\uACFC \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    if (this.provider.mode !== "mock" && !authKey) {
      return this.respond(orgId, "requires_payment_method", { registration: this.registration(orgId), message: "\uCE74\uB4DC \uB4F1\uB85D \uCC3D\uC5D0\uC11C \uACB0\uC81C \uC218\uB2E8\uC744 \uB4F1\uB85D\uD574 \uC8FC\uC138\uC694." });
    }
    const issued = await this.provider.issueBillingKey({ authKey: authKey || "mock", customerKey: org.customerKey });
    const old = this.db.billingMethods.find((m) => m.organizationId === orgId);
    if (old) this.provider.deleteBillingKey(old.billingKey).catch(() => {
    });
    this.db.billingMethods = this.db.billingMethods.filter((m) => m.organizationId !== orgId);
    this.db.billingMethods.push({ organizationId: orgId, provider: this.provider.id, mode: this.provider.mode, billingKey: issued.billingKey, customerKey: org.customerKey, label: issued.label, createdAt: (/* @__PURE__ */ new Date()).toISOString() });
    const sub = this.getSub(orgId);
    if (sub.pendingPlanId && sub.status !== "active") return this.activate(orgId, sub.pendingPlanId);
    if (sub.status === "past_due") return this.activate(orgId, sub.planId);
    return this.respond(orgId, sub.status === "active" ? "active" : "scheduled", { message: "\uACB0\uC81C \uC218\uB2E8\uC774 \uB4F1\uB85D\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
  }
  async changePlan(orgId, planId) {
    const plan = PLANS.find((p) => p.id === planId);
    if (!plan) throw new HttpError(400, "\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uC694\uAE08\uC81C\uC785\uB2C8\uB2E4.");
    if (plan.monthlyPrice === null) throw new HttpError(400, "Enterprise \uC694\uAE08\uC81C\uB294 \uBCC4\uB3C4 \uBB38\uC758\uB97C \uD1B5\uD574\uC11C\uB9CC \uBCC0\uACBD\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.");
    const sub = this.getSub(orgId);
    if (sub.provider === "groble" && sub.status !== "cancelled" && sub.status !== "none") return this.respond(orgId, "external_action_required", { mode: "groble", message: GROBLE_MANAGED_MESSAGE });
    if (sub.status !== "active" || sub.planId === "free") {
      if (planId === "free") {
        Object.assign(sub, { planId: "free", status: "none", nextBillingDate: null, pendingPlanId: null, cancelAtPeriodEnd: false });
        return this.respond(orgId, "active");
      }
      return this.subscribe(orgId, planId);
    }
    if (planId === sub.planId) {
      sub.pendingPlanId = null;
      sub.cancelAtPeriodEnd = false;
      return this.respond(orgId, "active", { message: "\uD604\uC7AC \uC694\uAE08\uC81C\uB97C \uC720\uC9C0\uD569\uB2C8\uB2E4." });
    }
    if (PLAN_RANK[planId] > PLAN_RANK[sub.planId]) {
      return this.activate(orgId, planId);
    }
    sub.pendingPlanId = planId;
    sub.cancelAtPeriodEnd = planId === "free";
    return this.respond(orgId, "scheduled", { message: "\uB2E4\uC74C \uACB0\uC81C\uC77C\uBD80\uD130 \uBCC0\uACBD\uB41C \uC694\uAE08\uC81C\uAC00 \uC801\uC6A9\uB429\uB2C8\uB2E4." });
  }
  cancel(orgId) {
    const sub = this.getSub(orgId);
    if (sub.provider === "groble" && sub.status !== "cancelled" && sub.status !== "none") return this.respond(orgId, "external_action_required", { mode: "groble", message: GROBLE_MANAGED_MESSAGE });
    if (sub.status === "active" && sub.planId !== "free") {
      sub.cancelAtPeriodEnd = true;
      sub.pendingPlanId = "free";
      return this.respond(orgId, "scheduled", { message: "\uB2E4\uC74C \uACB0\uC81C\uC77C\uC5D0 \uAD6C\uB3C5\uC774 \uD574\uC9C0\uB418\uBA70, \uADF8\uB54C\uAE4C\uC9C0\uB294 \uACC4\uC18D \uC774\uC6A9\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4." });
    }
    Object.assign(sub, { planId: "free", status: "cancelled", nextBillingDate: null, pendingPlanId: null, cancelAtPeriodEnd: false, cancelledAt: (/* @__PURE__ */ new Date()).toISOString() });
    return this.respond(orgId, "active", { message: "\uAD6C\uB3C5\uC774 \uD574\uC9C0\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
  }
  payments(orgId) {
    return this.db.subscriptionPayments.filter((p) => p.organizationId === orgId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  // 정기결제 scheduler. 결제일이 지난 구독을 처리한다. 결제 기간별 멱등성 key로 중복 실행을 방지한다.
  running = false;
  async runDueBilling(now = /* @__PURE__ */ new Date()) {
    if (this.running) return 0;
    this.running = true;
    let processed = 0;
    try {
      for (const sub of this.db.subscriptions) {
        if (!sub.nextBillingDate || new Date(sub.nextBillingDate) > now) continue;
        if (sub.status !== "active" && sub.status !== "past_due") continue;
        if (sub.provider === "groble") continue;
        processed += 1;
        const period = sub.nextBillingDate.slice(0, 10);
        const target = sub.pendingPlanId ?? sub.planId;
        if (sub.cancelAtPeriodEnd || target === "free") {
          Object.assign(sub, { planId: "free", status: "cancelled", nextBillingDate: null, pendingPlanId: null, cancelAtPeriodEnd: false, cancelledAt: now.toISOString() });
          continue;
        }
        try {
          const payment = await this.chargePlan(sub.organizationId, target, period);
          if (payment.status === "paid") {
            Object.assign(sub, { planId: target, status: "active", pendingPlanId: null, nextBillingDate: addMonth(new Date(sub.nextBillingDate)), lastFailureReason: null, failedAttempts: 0 });
          } else {
            sub.status = "past_due";
            sub.failedAttempts += 1;
            sub.lastFailureReason = payment.failReason;
            if (sub.failedAttempts >= 3) {
              Object.assign(sub, { planId: "free", status: "cancelled", nextBillingDate: null, pendingPlanId: null, cancelledAt: now.toISOString() });
            } else {
              sub.nextBillingDate = new Date(now.getTime() + 24 * 36e5).toISOString();
            }
          }
        } catch (error) {
          sub.lastFailureReason = error instanceof Error ? error.message : String(error);
        }
      }
    } finally {
      this.running = false;
      if (processed) this.persist();
    }
    return processed;
  }
};
var HttpError = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
  status;
};

// server/app.ts
var ALLOWED_TOOLS = /* @__PURE__ */ new Set([
  "get_screen",
  "get_menu",
  "search_menu",
  "get_item_details",
  "recommend_items",
  "navigate",
  "select_item",
  "select_option",
  "add_to_cart",
  "remove_from_cart",
  "update_quantity",
  "modify_cart_item",
  "go_back",
  "open_cart",
  "request_confirmation",
  "cancel_action",
  "end_assistance",
  "press_button"
]);
var ORDER_STATUSES = ["pending_payment", "paid", "preparing", "completed", "cancelled"];
async function createApp(options = {}) {
  const env = options.env ?? process.env;
  const store = options.store ?? new DemoStore();
  const db = await store.load();
  const persist = () => store.save(db);
  const billing = new BillingService(db, options.provider ?? createProvider(env), persist, grobleConfigFromEnv(env));
  const terraModel = env.OPENAI_TERRA_MODEL ?? "gpt-6.1-terra";
  const liveModel = env.OPENAI_REALTIME_MODEL ?? "gpt-live-1.2";
  const app = express();
  app.use(cors());
  app.post("/api/webhooks/groble", express.raw({ type: () => true, limit: "1mb" }), (req, res) => {
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : "";
    const result = billing.handleGrobleWebhook(rawBody, req.headers);
    res.status(result.status).json(result.body);
  });
  app.use(
    express.json({
      limit: "8mb",
      verify: (req, _res, buf) => {
        req.rawBody = buf.toString("utf8");
      }
    })
  );
  const api = express.Router();
  app.use("/api", api);
  const getUser = (req) => {
    const token = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
    const demoEmail = token === "demo:owner" ? DEMO_OWNER_EMAIL : token === "demo:platform" ? DEMO_PLATFORM_EMAIL : null;
    const user = demoEmail ? db.users.find((u) => u.email === demoEmail) : token ? db.users.find((u) => u.id === db.tokens[token]) : void 0;
    if (!user) throw new HttpError(401, "\uB85C\uADF8\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.");
    return user;
  };
  const getStore = (storeId) => {
    const found = db.stores.find((s) => s.id === storeId);
    if (!found) throw new HttpError(404, "\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uB9E4\uC7A5\uC785\uB2C8\uB2E4.");
    return found;
  };
  const requireMember = (req) => {
    const user = getUser(req);
    const found = getStore(String(req.params.id));
    const isMember = db.storeMembers.some((m) => m.storeId === found.id && m.userId === user.id);
    if (!isMember && user.role !== "platform") throw new HttpError(403, "\uC774 \uB9E4\uC7A5\uC758 \uB370\uC774\uD130\uC5D0 \uC811\uADFC\uD560 \uAD8C\uD55C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.");
    return { user, store: found };
  };
  const requirePlatform = (req) => {
    const user = getUser(req);
    if (user.role !== "platform") throw new HttpError(403, "\uC11C\uBE44\uC2A4 \uC6B4\uC601\uC790\uB9CC \uC811\uADFC\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.");
    return user;
  };
  const orgOf = (user) => {
    const membership = db.storeMembers.find((m) => m.userId === user.id);
    const found = membership && db.stores.find((s) => s.id === membership.storeId);
    if (!found) throw new HttpError(400, "\uC18C\uC18D\uB41C \uB9E4\uC7A5\uC774 \uC5C6\uB294 \uACC4\uC815\uC785\uB2C8\uB2E4.");
    return found.organizationId;
  };
  const userStores = (user) => (user.role === "platform" ? db.stores : db.stores.filter((s) => db.storeMembers.some((m) => m.userId === user.id && m.storeId === s.id))).map((s) => ({ id: s.id, name: s.name }));
  const issueToken = (user) => {
    const token = randomBytes3(24).toString("hex");
    db.tokens[token] = user.id;
    persist();
    return { token, user: { id: user.id, email: user.email, role: user.role }, stores: userStores(user) };
  };
  const audit = (userId, action, target) => db.auditLogs.push({ at: (/* @__PURE__ */ new Date()).toISOString(), userId, action, target });
  const statSource = (req) => ["measured", "seed"].includes(String(req.query.source)) ? String(req.query.source) : "all";
  const storeMenu = (storeId) => db.menu.filter((m) => m.storeId === storeId);
  const checkAiLimit = (storeId) => {
    const today = (/* @__PURE__ */ new Date()).toDateString();
    const usedSeconds = db.aiUsage.filter((u) => u.storeId === storeId && !u.isDemoSeed && new Date(u.at).toDateString() === today).reduce((sum, u) => sum + u.seconds, 0);
    if (usedSeconds >= db.settings[storeId].aiDailyLimitMinutes * 60) throw new HttpError(429, "\uC624\uB298\uC758 AI \uC0AC\uC6A9\uB7C9 \uD55C\uB3C4\uC5D0 \uB3C4\uB2EC\uD588\uC2B5\uB2C8\uB2E4.");
  };
  api.get("/health", (_req, res) => {
    const health = { ai: env.OPENAI_API_KEY ? "live" : "demo", db: store.kind, payments: billing.mode, aiModel: terraModel };
    res.json(health);
  });
  api.post("/auth/signup", async (req, res) => {
    const { email, password, storeName } = req.body ?? {};
    if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, "\uC62C\uBC14\uB978 \uC774\uBA54\uC77C \uC8FC\uC18C\uB97C \uC785\uB825\uD574 \uC8FC\uC138\uC694.");
    if (typeof password !== "string" || password.length < 8) throw new HttpError(400, "\uBE44\uBC00\uBC88\uD638\uB294 8\uC790 \uC774\uC0C1\uC774\uC5B4\uC57C \uD569\uB2C8\uB2E4.");
    if (typeof storeName !== "string" || !storeName.trim()) throw new HttpError(400, "\uB9E4\uC7A5 \uC774\uB984\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694.");
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new HttpError(409, "\uC774\uBBF8 \uAC00\uC785\uB41C \uC774\uBA54\uC77C \uC8FC\uC18C\uC785\uB2C8\uB2E4.");
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const user = { id: randomUUID3(), email, passwordHash: hashPassword(password), role: "owner", createdAt: now };
    const orgId = `org-${randomUUID3().slice(0, 8)}`;
    const storeId = `store-${randomUUID3().slice(0, 8)}`;
    db.users.push(user);
    db.organizations.push({ id: orgId, name: storeName.trim(), customerKey: randomUUID3(), createdAt: now });
    await provisionStore(db, storeId, storeName.trim(), orgId);
    db.storeMembers.push({ storeId, userId: user.id, role: "owner" });
    db.subscriptions.push(emptySubscription(orgId));
    audit(user.id, "signup", storeId);
    res.status(201).json(issueToken(user));
  });
  api.post("/auth/login", (req, res) => {
    const { email, password } = req.body ?? {};
    const user = db.users.find((u) => u.email.toLowerCase() === String(email ?? "").toLowerCase());
    if (!user || !verifyPassword(String(password ?? ""), user.passwordHash)) throw new HttpError(401, "\uC774\uBA54\uC77C \uC8FC\uC18C \uB610\uB294 \uBE44\uBC00\uBC88\uD638\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    res.json(issueToken(user));
  });
  api.post("/auth/demo-login", (req, res) => {
    const email = req.body?.role === "platform" ? DEMO_PLATFORM_EMAIL : DEMO_OWNER_EMAIL;
    res.json({ ...issueToken(db.users.find((u) => u.email === email)), token: req.body?.role === "platform" ? "demo:platform" : "demo:owner", demo: true });
  });
  api.get("/auth/me", (req, res) => {
    const user = getUser(req);
    res.json({ user: { id: user.id, email: user.email, role: user.role }, stores: userStores(user) });
  });
  api.get("/stores/:id/kiosk-config", (req, res) => {
    const found = getStore(req.params.id);
    if (!found.serviceActive) throw new HttpError(403, "\uC11C\uBE44\uC2A4 \uC774\uC6A9\uC774 \uC911\uC9C0\uB41C \uB9E4\uC7A5\uC785\uB2C8\uB2E4.");
    const kiosk = db.kiosks.find((k) => k.storeId === found.id);
    if (kiosk) kiosk.lastSeenAt = (/* @__PURE__ */ new Date()).toISOString();
    res.json({ menu: storeMenu(found.id), categories: db.categories[found.id] ?? [], settings: db.settings[found.id] });
  });
  api.post("/stores/:id/sessions", (req, res) => {
    const found = getStore(req.params.id);
    const sessionId = randomUUID3();
    db.kioskSessions.push({ id: sessionId, storeId: found.id, startedAt: (/* @__PURE__ */ new Date()).toISOString() });
    persist();
    res.status(201).json({ sessionId });
  });
  api.post("/stores/:id/events", (req, res) => {
    const found = getStore(req.params.id);
    const incoming = Array.isArray(req.body?.events) ? req.body.events : [];
    let accepted = 0;
    for (const raw of incoming.slice(0, 500)) {
      const event = raw;
      if (!event || typeof event.sessionId !== "string" || !EVENT_TYPES.includes(event.type)) continue;
      db.events.push({
        id: randomUUID3(),
        storeId: found.id,
        sessionId: event.sessionId,
        type: event.type,
        screen: event.screen,
        actionId: typeof event.actionId === "string" ? event.actionId.slice(0, 100) : void 0,
        source: event.source === "ai" ? "ai" : event.source === "user" ? "user" : void 0,
        at: typeof event.at === "string" && !Number.isNaN(Date.parse(event.at)) ? event.at : (/* @__PURE__ */ new Date()).toISOString(),
        data: event.data && typeof event.data === "object" ? event.data : void 0
      });
      accepted += 1;
    }
    if (accepted) persist();
    res.json({ accepted });
  });
  api.post("/stores/:id/orders", (req, res) => {
    const found = getStore(req.params.id);
    const menu = storeMenu(found.id);
    const { sessionId, diningMode, aiUsed, durationSec } = req.body ?? {};
    const cart = Array.isArray(req.body?.cart) ? req.body.cart : [];
    if (cart.length === 0) throw new HttpError(400, "\uC7A5\uBC14\uAD6C\uB2C8\uAC00 \uBE44\uC5B4 \uC788\uC2B5\uB2C8\uB2E4.");
    if (diningMode !== "eatIn" && diningMode !== "takeOut") throw new HttpError(400, "\uB9E4\uC7A5 \uC2DD\uC0AC \uB610\uB294 \uD3EC\uC7A5 \uC5EC\uBD80\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.");
    const available = (id, label, category) => {
      const item2 = menu.find((m) => m.id === id);
      if (!item2) throw new HttpError(400, `\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 ${label}\uC785\uB2C8\uB2E4: ${id}`);
      if (item2.soldOut) throw new HttpError(409, `\uD488\uC808\uB41C ${label}\uC785\uB2C8\uB2E4: ${item2.name}`);
      if (category && item2.category !== category) throw new HttpError(400, `${label}(\uC73C)\uB85C \uC120\uD0DD\uD560 \uC218 \uC5C6\uB294 \uBA54\uB274\uC785\uB2C8\uB2E4: ${item2.name}`);
      return item2;
    };
    const items = cart.map((line) => {
      const item2 = available(line.itemId, "\uBA54\uB274");
      const quantity = Number(line.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new HttpError(400, "\uC218\uB7C9\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
      const isSet = Boolean(line.isSet);
      if (isSet && !item2.setAvailable) throw new HttpError(400, `\uC138\uD2B8\uB85C \uC8FC\uBB38\uD560 \uC218 \uC5C6\uB294 \uBA54\uB274\uC785\uB2C8\uB2E4: ${item2.name}`);
      const side = isSet ? available(line.sideId, "\uC0AC\uC774\uB4DC", "side") : void 0;
      const drink = isSet ? available(line.drinkId, "\uC74C\uB8CC", "drink") : void 0;
      const optionIds = Array.isArray(line.optionIds) ? line.optionIds : [];
      const optionNames = optionIds.map((optionId) => {
        const option = item2.options.find((o) => o.id === optionId);
        if (!option) throw new HttpError(400, `\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uC635\uC158\uC785\uB2C8\uB2E4: ${optionId}`);
        return option.name;
      });
      const unit = unitPrice({ itemId: item2.id, isSet, sideId: side?.id, drinkId: drink?.id, optionIds }, menu);
      return { itemId: item2.id, name: item2.name, isSet, sideName: side?.name, drinkName: drink?.name, optionNames, quantity, unitPrice: unit, linePrice: unit * quantity };
    });
    const order = {
      id: randomUUID3(),
      storeId: found.id,
      orderNumber: Math.max(100, ...db.orders.filter((o) => o.storeId === found.id).map((o) => o.orderNumber)) + 1,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      diningMode,
      items,
      totalPrice: items.reduce((sum, item2) => sum + item2.linePrice, 0),
      paymentStatus: "pending",
      status: "pending_payment",
      aiUsed: Boolean(aiUsed),
      durationSec: Number.isFinite(Number(durationSec)) ? Math.max(0, Math.round(Number(durationSec))) : 0,
      sessionId: typeof sessionId === "string" ? sessionId : "unknown"
    };
    db.orders.push(order);
    persist();
    res.status(201).json(order);
  });
  api.post("/stores/:id/orders/:orderId/payment", (req, res) => {
    const found = getStore(req.params.id);
    const order = db.orders.find((o) => o.id === req.params.orderId && o.storeId === found.id);
    if (!order) throw new HttpError(404, "\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uC8FC\uBB38\uC785\uB2C8\uB2E4.");
    const { payMethod, result, durationSec } = req.body ?? {};
    const cashPending = payMethod === "cash" && result === "pending";
    if (payMethod === "cash" && !cashPending) throw new HttpError(400, "\uD604\uAE08 \uACB0\uC81C\uB294 \uD0A4\uC624\uC2A4\uD06C\uC5D0\uC11C \uC2B9\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    if (!cashPending && !["approved", "failed", "cancelled"].includes(result)) throw new HttpError(400, "\uACB0\uC81C \uACB0\uACFC\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    if (order.paymentStatus === "approved") {
      if (result === "approved") return res.json(order);
      throw new HttpError(409, "\uC774\uBBF8 \uACB0\uC81C\uAC00 \uC2B9\uC778\uB41C \uC8FC\uBB38\uC785\uB2C8\uB2E4.");
    }
    if (["card", "check", "easy", "cash"].includes(payMethod)) order.payMethod = payMethod;
    if (Number.isFinite(Number(durationSec))) order.durationSec = Math.max(0, Math.round(Number(durationSec)));
    if (cashPending) {
      order.paymentStatus = "pending";
      order.status = "pending_payment";
      persist();
      return res.json(order);
    }
    order.paymentStatus = result;
    order.status = result === "approved" ? "paid" : result === "cancelled" ? "cancelled" : "pending_payment";
    persist();
    res.json(order);
  });
  api.post("/dev/example", async (req, res) => {
    if (process.env.VERCEL || process.env.NODE_ENV === "production") throw new HttpError(404, "\uAC1C\uBC1C \uC11C\uBC84\uC5D0\uC11C\uB9CC \uC0AC\uC6A9\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.");
    const steps = Array.isArray(req.body?.steps) ? req.body.steps : [];
    const clean = steps.filter((s) => typeof s?.text === "string" && typeof s?.audio === "string" && s.audio.startsWith("data:audio/wav;base64,")).slice(0, 30).map((s) => ({ text: s.text.slice(0, 500), audio: s.audio }));
    if (!clean.length) throw new HttpError(400, "steps\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.");
    const fs2 = await import("node:fs");
    const path2 = await import("node:path");
    const dir = path2.resolve(process.cwd(), "public/example");
    fs2.mkdirSync(dir, { recursive: true });
    fs2.writeFileSync(path2.join(dir, "example.json"), JSON.stringify({ steps: clean }));
    res.json({ ok: true, steps: clean.length });
  });
  api.post("/stores/:id/assistant/plan", async (req, res) => {
    const found = getStore(req.params.id);
    if (!env.OPENAI_API_KEY) return res.status(503).json({ demo: true, message: "OPENAI_API_KEY\uAC00 \uC124\uC815\uB418\uC9C0 \uC54A\uC544\uC11C \uB370\uBAA8 mode\uB85C \uB3D9\uC791\uD569\uB2C8\uB2E4." });
    checkAiLimit(found.id);
    const { utterance, snapshot, history, sessionId } = req.body ?? {};
    if (typeof utterance !== "string" || !utterance.trim()) throw new HttpError(400, "utterance\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.");
    if (!snapshot || typeof snapshot !== "object" || !Array.isArray(snapshot.availableActions)) throw new HttpError(400, "snapshot\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.");
    try {
      res.json(await requestPlan(env.OPENAI_API_KEY, terraModel, found.name, storeMenu(found.id), { sessionId, utterance, snapshot, history: Array.isArray(history) ? history : [] }));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      db.errorLogs.push({ at: (/* @__PURE__ */ new Date()).toISOString(), path: req.path, message });
      res.status(502).json({ error: "AI \uC751\uB2F5\uC744 \uBC1B\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.", detail: message });
    }
  });
  api.post("/stores/:id/realtime/session", async (req, res) => {
    const found = getStore(req.params.id);
    if (!env.OPENAI_API_KEY) return res.status(503).json({ demo: true, message: "OPENAI_API_KEY\uAC00 \uC124\uC815\uB418\uC9C0 \uC54A\uC544\uC11C \uB370\uBAA8 mode\uB85C \uB3D9\uC791\uD569\uB2C8\uB2E4." });
    checkAiLimit(found.id);
    const settings = db.settings[found.id];
    const result = await createLiveSession({
      apiKey: env.OPENAI_API_KEY,
      liveModel,
      delegationModel: env.OPENAI_DELEGATION_MODEL ?? terraModel,
      voice: settings.voice || "noeul",
      storeName: found.name,
      menu: storeMenu(found.id),
      allowedTools: ALLOWED_TOOLS,
      body: req.body ?? {}
    });
    if (!result.ok) {
      if (result.status === 400) throw new HttpError(400, result.error);
      db.errorLogs.push({ at: (/* @__PURE__ */ new Date()).toISOString(), path: req.path, message: `\uC2E4\uC2DC\uAC04 \uC74C\uC131 \uC138\uC158 \uC0DD\uC131 \uC2E4\uD328(${result.upstreamStatus ?? "-"}): ${result.detail ?? ""}` });
      return res.status(result.status).json({ error: result.error, upstreamStatus: result.upstreamStatus ?? null, detail: result.detail });
    }
    res.status(201).json(result.body);
  });
  api.post("/stores/:id/tts", async (req, res) => {
    const found = getStore(req.params.id);
    if (!env.OPENAI_API_KEY) return res.status(503).json({ demo: true, message: "OPENAI_API_KEY\uAC00 \uC124\uC815\uB418\uC9C0 \uC54A\uC544\uC11C \uB370\uBAA8 mode\uB85C \uB3D9\uC791\uD569\uB2C8\uB2E4." });
    checkAiLimit(found.id);
    const text = typeof req.body?.text === "string" ? req.body.text.trim().slice(0, 300) : "";
    if (!text) throw new HttpError(400, "text\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.");
    const upstream = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts", voice: env.OPENAI_TTS_VOICE || "coral", input: text, response_format: "mp3" }),
      signal: AbortSignal.timeout(3e4)
    });
    if (!upstream.ok) {
      const detail = (await upstream.json().catch(() => ({})))?.error?.message ?? null;
      db.errorLogs.push({ at: (/* @__PURE__ */ new Date()).toISOString(), path: req.path, message: `\uC74C\uC131 \uD569\uC131 \uC2E4\uD328(${upstream.status}): ${detail ?? ""}` });
      return res.status(502).json({ error: "\uC74C\uC131\uC744 \uD569\uC131\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.", upstreamStatus: upstream.status, detail });
    }
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    res.send(Buffer.from(await upstream.arrayBuffer()));
  });
  api.post("/stores/:id/ai-usage", (req, res) => {
    const found = getStore(req.params.id);
    const seconds = Math.max(0, Math.min(3600, Number(req.body?.seconds) || 0));
    const row = { storeId: found.id, sessionId: String(req.body?.sessionId ?? "unknown"), seconds, estimatedCost: +(seconds / 60 * AI_COST_PER_MINUTE).toFixed(4), at: (/* @__PURE__ */ new Date()).toISOString() };
    db.aiUsage.push(row);
    persist();
    res.status(201).json(row);
  });
  const sanitizeItem = (body, base) => {
    const next = { ...base };
    for (const key of ["name", "category", "image", "description", "easyDescription"]) {
      if (typeof body[key] === "string") next[key] = body[key];
    }
    for (const key of ["price", "setPriceDelta", "setUpcharge"]) {
      if (body[key] !== void 0 && body[key] !== null) {
        const value = Number(body[key]);
        if (!Number.isFinite(value) || value < 0) throw new HttpError(400, "\uAC00\uACA9\uC740 0 \uC774\uC0C1\uC758 \uC22B\uC790\uC5EC\uC57C \uD569\uB2C8\uB2E4.");
        next[key] = Math.round(value);
      }
    }
    for (const key of ["ingredients", "allergens", "tags"]) {
      if (Array.isArray(body[key])) next[key] = body[key].map(String);
    }
    for (const key of ["setAvailable", "soldOut", "recommended", "isDefaultSetSide", "isDefaultSetDrink"]) {
      if (body[key] !== void 0) next[key] = Boolean(body[key]);
    }
    if (body.spicyLevel !== void 0) next.spicyLevel = Math.min(3, Math.max(0, Math.round(Number(body.spicyLevel) || 0)));
    if (body.softness !== void 0) next.softness = Math.min(3, Math.max(1, Math.round(Number(body.softness) || 1)));
    if (Array.isArray(body.options)) {
      next.options = body.options.map((o) => ({ id: String(o.id || `opt-${randomUUID3().slice(0, 6)}`), name: String(o.name ?? ""), priceDelta: Math.round(Number(o.priceDelta) || 0) }));
    }
    if (!next.name.trim()) throw new HttpError(400, "\uBA54\uB274 \uC774\uB984\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694.");
    return next;
  };
  api.get("/stores/:id/menu", (req, res) => {
    const { store: found } = requireMember(req);
    res.json({ menu: storeMenu(found.id), categories: db.categories[found.id] ?? [] });
  });
  api.post("/stores/:id/menu", (req, res) => {
    const { user, store: found } = requireMember(req);
    const id = typeof req.body?.id === "string" && /^[a-z0-9-]+$/.test(req.body.id) ? req.body.id : `item-${randomUUID3().slice(0, 8)}`;
    if (storeMenu(found.id).some((m) => m.id === id)) throw new HttpError(409, "\uC774\uBBF8 \uC874\uC7AC\uD558\uB294 \uBA54\uB274 ID\uC785\uB2C8\uB2E4.");
    const item2 = sanitizeItem(req.body ?? {}, {
      id,
      storeId: found.id,
      name: "",
      category: "burger",
      image: "",
      price: 0,
      description: "",
      ingredients: [],
      allergens: [],
      spicyLevel: 0,
      softness: 2,
      setAvailable: false,
      setPriceDelta: 0,
      options: [],
      soldOut: false,
      recommended: false
    });
    db.menu.push(item2);
    audit(user.id, "menu.create", `${found.id}/${id}`);
    persist();
    res.status(201).json(item2);
  });
  api.put("/stores/:id/menu/:itemId", (req, res) => {
    const { user, store: found } = requireMember(req);
    const index = db.menu.findIndex((m) => m.storeId === found.id && m.id === req.params.itemId);
    if (index < 0) throw new HttpError(404, "\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uBA54\uB274\uC785\uB2C8\uB2E4.");
    db.menu[index] = sanitizeItem(req.body ?? {}, db.menu[index]);
    audit(user.id, "menu.update", `${found.id}/${req.params.itemId}`);
    persist();
    res.json(db.menu[index]);
  });
  api.delete("/stores/:id/menu/:itemId", (req, res) => {
    const { user, store: found } = requireMember(req);
    const before = db.menu.length;
    db.menu = db.menu.filter((m) => !(m.storeId === found.id && m.id === req.params.itemId));
    if (db.menu.length === before) throw new HttpError(404, "\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uBA54\uB274\uC785\uB2C8\uB2E4.");
    audit(user.id, "menu.delete", `${found.id}/${req.params.itemId}`);
    persist();
    res.json({ deleted: true });
  });
  api.get("/stores/:id/categories", (req, res) => {
    const { store: found } = requireMember(req);
    res.json(db.categories[found.id] ?? []);
  });
  api.put("/stores/:id/categories", (req, res) => {
    const { user, store: found } = requireMember(req);
    if (!Array.isArray(req.body?.categories)) throw new HttpError(400, "\uCE74\uD14C\uACE0\uB9AC \uBAA9\uB85D\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.");
    db.categories[found.id] = req.body.categories.map((c, index) => ({ id: String(c.id || `cat-${randomUUID3().slice(0, 6)}`), name: String(c.name ?? ""), sortOrder: Number.isFinite(Number(c.sortOrder)) ? Number(c.sortOrder) : index }));
    audit(user.id, "categories.update", found.id);
    persist();
    res.json(db.categories[found.id]);
  });
  api.get("/stores/:id/settings", (req, res) => {
    const { store: found } = requireMember(req);
    res.json(db.settings[found.id]);
  });
  api.put("/stores/:id/settings", (req, res) => {
    const { user, store: found } = requireMember(req);
    const current = db.settings[found.id];
    const next = { ...current };
    for (const [key, value] of Object.entries(req.body ?? {})) {
      if (key === "terminalDirection") {
        if (value === null) delete next.terminalDirection;
        else if (typeof value === "string" && ["up", "down", "left", "right"].includes(value)) next.terminalDirection = value;
        else throw new HttpError(400, "\uCE74\uB4DC \uC0BD\uC785 \uBC29\uD5A5\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
        continue;
      }
      if (!(key in current) || key === "storeId") continue;
      if (typeof current[key] === "number") {
        const numeric = Number(value);
        if (!Number.isFinite(numeric) || numeric < 0) throw new HttpError(400, `${key} \uAC12\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.`);
        next[key] = numeric;
      } else if (typeof value === "string") {
        next[key] = value;
      }
    }
    db.settings[found.id] = next;
    found.name = db.settings[found.id].storeName;
    audit(user.id, "settings.update", found.id);
    persist();
    res.json(db.settings[found.id]);
  });
  const filterOrders = (req, storeId) => {
    const { from, to, status, ai, source } = req.query;
    const fromTime = from && !Number.isNaN(Date.parse(String(from))) ? Date.parse(String(from)) : null;
    const toTime = to && !Number.isNaN(Date.parse(String(to))) ? Date.parse(String(to)) + (String(to).length <= 10 ? 86399999 : 0) : null;
    return db.orders.filter((o) => o.storeId === storeId).filter((o) => fromTime === null || Date.parse(o.createdAt) >= fromTime).filter((o) => toTime === null || Date.parse(o.createdAt) <= toTime).filter((o) => !status || o.status === status).filter((o) => ai === void 0 || ai === "" || o.aiUsed === (ai === "true" || ai === "1")).filter((o) => source === "measured" ? !o.isDemoSeed : source === "seed" ? Boolean(o.isDemoSeed) : true).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  };
  api.get("/stores/:id/orders", (req, res) => {
    const { store: found } = requireMember(req);
    res.json({ orders: filterOrders(req, found.id) });
  });
  api.get("/stores/:id/orders.csv", (req, res) => {
    const { store: found } = requireMember(req);
    const cell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = filterOrders(req, found.id).map(
      (o) => [o.orderNumber, o.createdAt, o.items.map((i) => `${i.name}${i.isSet ? " \uC138\uD2B8" : ""} x${i.quantity}`).join(" / "), o.totalPrice, o.paymentStatus, o.status, o.aiUsed ? "AI \uBCF4\uC870" : "\uD130\uCE58", o.durationSec, o.isDemoSeed ? "\uC608\uC2DC \uB370\uC774\uD130" : "\uC2E4\uC81C \uC8FC\uBB38"].map(cell).join(",")
    );
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="orders.csv"');
    res.send("\uFEFF" + ["\uC8FC\uBB38\uBC88\uD638,\uC8FC\uBB38 \uC2DC\uAC04,\uC8FC\uBB38 \uBA54\uB274,\uCD1D\uAE08\uC561,\uACB0\uC81C \uC0C1\uD0DC,\uC8FC\uBB38 \uC0C1\uD0DC,\uC8FC\uBB38 \uBC29\uC2DD,\uC18C\uC694 \uC2DC\uAC04(\uCD08),\uB370\uC774\uD130 \uAD6C\uBD84", ...rows].join("\n"));
  });
  api.patch("/stores/:id/orders/:orderId", (req, res) => {
    const { user, store: found } = requireMember(req);
    const order = db.orders.find((o) => o.id === req.params.orderId && o.storeId === found.id);
    if (!order) throw new HttpError(404, "\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uC8FC\uBB38\uC785\uB2C8\uB2E4.");
    if (!ORDER_STATUSES.includes(req.body?.status)) throw new HttpError(400, "\uC8FC\uBB38 \uC0C1\uD0DC\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    order.status = req.body.status;
    audit(user.id, "order.status", `${found.id}/${order.id}`);
    persist();
    res.json(order);
  });
  api.get("/stores/:id/dashboard", (req, res) => {
    const { store: found } = requireMember(req);
    res.json(buildDashboard(db, found.id, statSource(req)));
  });
  api.get("/stores/:id/analytics", (req, res) => {
    const { store: found } = requireMember(req);
    res.json(buildAnalytics(db, found.id, statSource(req)));
  });
  api.get("/stores/:id/kiosks", (req, res) => {
    const { store: found } = requireMember(req);
    res.json({
      kiosks: db.kiosks.filter((k) => k.storeId === found.id).map((k) => ({ ...k, connected: k.lastSeenAt !== null && Date.now() - new Date(k.lastSeenAt).getTime() < 2 * 6e4, url: `/kiosk/${found.id}` }))
    });
  });
  api.post("/stores/:id/kiosks", (req, res) => {
    const { user, store: found } = requireMember(req);
    const plan = PLANS.find((p) => p.id === billing.getSub(found.organizationId).planId);
    const count = db.kiosks.filter((k) => k.storeId === found.id).length;
    if (count >= plan.maxKiosks) throw new HttpError(403, `${plan.name} \uC694\uAE08\uC81C\uC5D0\uC11C\uB294 \uD0A4\uC624\uC2A4\uD06C\uB97C ${plan.maxKiosks}\uB300\uAE4C\uC9C0 \uB4F1\uB85D\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.`);
    const kiosk = { id: `kiosk-${randomUUID3().slice(0, 8)}`, storeId: found.id, name: String(req.body?.name || `${count + 1}\uBC88 \uD0A4\uC624\uC2A4\uD06C`), lastSeenAt: null };
    db.kiosks.push(kiosk);
    audit(user.id, "kiosk.create", `${found.id}/${kiosk.id}`);
    persist();
    res.status(201).json(kiosk);
  });
  api.get("/plans", (_req, res) => {
    const body = { plans: PLANS, paymentMode: billing.mode, provider: billing.mode === "groble" ? "groble" : billing.provider.id };
    res.json(body);
  });
  api.get("/billing/subscription", (req, res) => {
    res.json(billing.view(orgOf(getUser(req))));
  });
  api.get("/billing/payments", (req, res) => {
    res.json({ payments: billing.payments(orgOf(getUser(req))) });
  });
  api.post("/billing/subscribe", async (req, res) => {
    const user = getUser(req);
    const result = await billing.subscribe(orgOf(user), req.body?.planId);
    audit(user.id, "billing.subscribe", String(req.body?.planId));
    res.json(result);
  });
  api.post("/billing/method", async (req, res) => {
    const user = getUser(req);
    const authKey = billing.provider.mode === "mock" ? req.body?.mockCard === "fail" ? "mock-fail" : "mock" : "";
    res.json(await billing.registerMethod(orgOf(user), authKey));
  });
  api.post("/billing/confirm", async (req, res) => {
    const user = getUser(req);
    const { authKey, customerKey } = req.body ?? {};
    if (typeof authKey !== "string" || !authKey) throw new HttpError(400, "authKey\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.");
    res.json(await billing.registerMethod(orgOf(user), authKey, typeof customerKey === "string" ? customerKey : void 0));
  });
  api.post("/billing/change-plan", async (req, res) => {
    const user = getUser(req);
    const result = await billing.changePlan(orgOf(user), req.body?.planId);
    audit(user.id, "billing.change-plan", String(req.body?.planId));
    res.json(result);
  });
  api.post("/billing/cancel", (req, res) => {
    const user = getUser(req);
    audit(user.id, "billing.cancel", orgOf(user));
    res.json(billing.cancel(orgOf(user)));
  });
  api.post("/webhooks/payments", (req, res) => {
    const rawBody = req.rawBody ?? "";
    const verified = billing.provider.verifyWebhook(rawBody, req.headers);
    const eventId = String(req.body?.eventId ?? req.body?.data?.paymentKey ?? randomUUID3());
    if (db.webhookEvents.some((e) => e.id === eventId)) return res.json({ duplicate: true });
    db.webhookEvents.push({ id: eventId, receivedAt: (/* @__PURE__ */ new Date()).toISOString(), verified, payload: req.body });
    persist();
    if (!verified) return res.status(401).json({ error: "webhook \uC11C\uBA85\uC744 \uAC80\uC99D\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4." });
    const data = req.body?.data ?? {};
    if (req.body?.eventType === "BILLING_DELETED" && data.billingKey) {
      db.billingMethods = db.billingMethods.filter((m) => m.billingKey !== data.billingKey);
    }
    if (req.body?.eventType === "PAYMENT_STATUS_CHANGED" && data.paymentKey && ["CANCELED", "ABORTED", "EXPIRED"].includes(data.status)) {
      const payment = db.subscriptionPayments.find((p) => p.paymentKey === data.paymentKey);
      if (payment) {
        payment.status = "failed";
        payment.failReason = `\uACB0\uC81C \uC0C1\uD0DC \uBCC0\uACBD: ${data.status}`;
      }
    }
    res.json({ received: true });
  });
  const storeRows = () => db.stores.map((s) => {
    const owner = db.storeMembers.find((m) => m.storeId === s.id && m.role === "owner");
    const sub = billing.getSub(s.organizationId);
    return {
      storeId: s.id,
      storeName: s.name,
      organizationId: s.organizationId,
      ownerEmail: db.users.find((u) => u.id === owner?.userId)?.email ?? null,
      planId: sub.planId,
      subscriptionStatus: sub.status,
      kiosks: db.kiosks.filter((k) => k.storeId === s.id).length,
      serviceActive: s.serviceActive,
      isDemoSeed: Boolean(s.isDemoSeed)
    };
  });
  api.get("/platform/overview", (req, res) => {
    requirePlatform(req);
    const subs = db.organizations.map((o) => billing.getSub(o.id));
    const planCounts = { free: 0, standard: 0, pro: 0, enterprise: 0 };
    subs.forEach((s) => planCounts[s.planId] += 1);
    const paying = subs.filter((s) => s.status === "active" || s.status === "past_due");
    const cancelled = subs.filter((s) => s.status === "cancelled").length;
    const aiByStore = db.stores.map((s) => {
      const usage = db.aiUsage.filter((u) => u.storeId === s.id);
      return { storeId: s.id, storeName: s.name, seconds: usage.reduce((a, u) => a + u.seconds, 0), estimatedCost: +usage.reduce((a, u) => a + u.estimatedCost, 0).toFixed(4) };
    });
    const overview = {
      totalStores: db.stores.length,
      activeStores: db.stores.filter((s) => s.serviceActive).length,
      kiosks: db.kiosks.length,
      mrr: paying.reduce((sum, s) => sum + (PLANS.find((p) => p.id === s.planId)?.monthlyPrice ?? 0), 0),
      planCounts,
      churnRate: paying.length + cancelled ? +(cancelled / (paying.length + cancelled)).toFixed(3) : null,
      failedPayments: db.subscriptionPayments.filter((p) => p.status === "failed").slice(-50).reverse(),
      aiByStore,
      totalAiCost: +aiByStore.reduce((a, s) => a + s.estimatedCost, 0).toFixed(4),
      includesDemoSeed: db.stores.some((s) => s.isDemoSeed)
    };
    res.json(overview);
  });
  api.get("/platform/stores", (req, res) => {
    requirePlatform(req);
    const q = String(req.query.q ?? "").toLowerCase();
    res.json({ stores: storeRows().filter((row) => !q || row.storeName.toLowerCase().includes(q) || (row.ownerEmail ?? "").toLowerCase().includes(q) || row.storeId.includes(q)) });
  });
  api.patch("/platform/stores/:id/subscription", (req, res) => {
    const user = requirePlatform(req);
    const found = getStore(req.params.id);
    const sub = billing.getSub(found.organizationId);
    const { planId, status, serviceActive } = req.body ?? {};
    if (planId !== void 0) {
      if (!PLANS.some((p) => p.id === planId)) throw new HttpError(400, "\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uC694\uAE08\uC81C\uC785\uB2C8\uB2E4.");
      sub.planId = planId;
      sub.pendingPlanId = null;
    }
    if (status !== void 0) {
      if (!["active", "past_due", "cancelled", "none"].includes(status)) throw new HttpError(400, "\uAD6C\uB3C5 \uC0C1\uD0DC\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
      sub.status = status;
    }
    if (serviceActive !== void 0) found.serviceActive = Boolean(serviceActive);
    audit(user.id, "platform.subscription", found.id);
    persist();
    res.json(storeRows().find((row) => row.storeId === found.id));
  });
  api.get("/platform/errors", (req, res) => {
    requirePlatform(req);
    res.json({ errors: db.errorLogs.slice(-200).reverse(), auditLogs: db.auditLogs.slice(-100).reverse() });
  });
  api.post("/demo/reset", async (_req, res) => {
    if (store.kind !== "demo") throw new HttpError(403, "\uB370\uBAA8 \uC800\uC7A5\uC18C\uC5D0\uC11C\uB9CC \uCD08\uAE30\uD654\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.");
    const fresh = await createSeedDb();
    const tokens = Object.fromEntries(Object.entries(db.tokens).filter(([, userId]) => fresh.users.some((u) => u.id === userId)));
    Object.assign(db, fresh, { tokens });
    persist();
    res.json({ reset: true });
  });
  api.use((_req, res) => {
    res.status(404).json({ error: "\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 API\uC785\uB2C8\uB2E4." });
  });
  app.use((error, req, res, _next) => {
    if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
    const status = error?.status;
    if (status && status >= 400 && status < 500) return res.status(status).json({ error: "\uC694\uCCAD \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
    const message = error instanceof Error ? error.message : String(error);
    db.errorLogs.push({ at: (/* @__PURE__ */ new Date()).toISOString(), path: req.path, message });
    console.error("[server] \uCC98\uB9AC\uD558\uC9C0 \uBABB\uD55C \uC624\uB958:", error);
    res.status(500).json({ error: "\uC11C\uBC84\uC5D0\uC11C \uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4." });
  });
  return { app, db, billing };
}

// server/vercel.ts
var ready = createApp({ store: new DemoStore(null) });
async function handler(req, res) {
  const { app } = await ready;
  return app(req, res);
}
export {
  handler as default
};
