import './Start.css';

type StartProps = {
  onEatIn: () => void;
  onTakeOut: () => void;
  large?: boolean;
};

/** The wordmark scales with the surrounding font size. */
export function Brand({ className }: { className?: string }) {
  return (
    <svg role="img" aria-label="온버거" className={className} width="3.889em" height="1em"
      viewBox="0 0 280 72" fill="#D92323">
      <g transform="translate(3 0)">
        <path d="M1 29C1 13 14 3 34 3s33 10 33 26q0 3-4 3H5q-4 0-4-3Zm2 20h62v3q0 16-17 16H20Q3 68 3 52Z"/>
        <path d="M4 40q8-4 15 0t15 0 15 0 15 0" stroke="#D92323" strokeWidth="7" strokeLinecap="round" fill="none"/>
        <path d="M23 15v4m22-4v4m-17 2q6 6 12 0" stroke="white" strokeWidth="3.5" strokeLinecap="round" fill="none"/>
      </g>
      <g transform="translate(6 0) skewX(-5)">
        <path fillRule="evenodd" d="M83 18Q83 3 111 3t28 15q0 11-21 14v4h25v10H78V36h25v-4Q83 30 83 18Zm15 0q0 5 13 5t13-5q0-5-13-5t-13 5Z"/>
        <path d="M84 49h15v9h41v11H91q-7 0-7-7Z"/>
        <path fillRule="evenodd" d="M148 8h13v16h13V8h13v53h-32q-7 0-7-7Zm13 28v13h13V36Z"/>
        <path d="M192 4h15v65h-15V39h-8V26h8Zm22 4h35v18q0 26-32 38l-7-12q25-9 25-29v-2h-21Zm47-4h15v65h-15V39h-10V26h10Z"/>
      </g>
    </svg>
  );
}

function DiningIllustration({ takeaway }: { takeaway: boolean }) {
  return (
    <svg aria-hidden="true" className="on-start-art" viewBox="0 0 144 100"
      stroke="#3C2017" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" fill="#FFF7E0">
      {takeaway ? (
        <>
          <path fill="none" d="M60 35V22a17 17 0 0 1 34 0v13"/>
          <path fill="#FFC928" d="M41 28h67l9 63H28z"/>
          <path fill="#ED9222" d="M94 28h14l9 63H89z"/>
          <path fill="none" d="m89 91 13-12 15 12m-15-12-1-15"/>
          <path d="M48 37V22a17 17 0 0 1 34 0v15" fill="none"/>
          <path d="M46 60c0-17 34-17 34 0Zm1 10h32q0 9-10 9H57q-10 0-10-9Z" fill="#D92323" stroke="none"/>
          <path d="M46 65h34" stroke="#D92323" strokeWidth="5"/>
        </>
      ) : (
        <>
          <path d="m97 27 4-17 15-4" fill="none"/>
          <path fill="#D92323" d="m74 26 7 54h34l6-54z"/>
          <path d="M71 22h53v8H71z"/>
          <path d="m79 43 39-6-2 14-35 6z" stroke="none"/>
          <path fill="#FFC928" d="M21 55q0-25 32-25t32 25ZM22 68h62v2q0 12-13 12H35q-13 0-13-12Z"/>
          <path d="m42 42 2-1m12 5 2-1m7-6 2 1" stroke="white" strokeWidth="3"/>
          <rect x="18" y="55" width="70" height="14" rx="7" fill="#8A3C1F"/>
          <path d="M31 55h42L57 65Z" fill="#FFC928" strokeWidth="3"/>
          <path d="M8 81h128l-7 11H15Z"/>
        </>
      )}
    </svg>
  );
}

export default function Start({ onEatIn, onTakeOut, large = false }: StartProps) {
  return (
    <section className="on-start" data-large={large} aria-labelledby="on-start-title">
      <div className="on-start-poster">
        <div className="on-start-copy">
          <Brand />
          <p>두 겹으로 더 든든하게!</p>
        </div>
        <img src="/images/hero.webp" fetchPriority="high" alt="더블 치즈버거와 감자튀김, 콜라 한 세트" draggable={false} />
      </div>
      <div className="on-start-order">
        <h1 id="on-start-title">어디에서 드실 건가요?</h1>
        <div className="on-start-choices">
          <button type="button" data-action-id="mode-eatIn" onClick={onEatIn}>
            <DiningIllustration takeaway={false} />
            매장에서 먹기
          </button>
          <button type="button" data-action-id="mode-takeOut" onClick={onTakeOut}>
            <DiningIllustration takeaway />
            포장하기
          </button>
        </div>
      </div>
    </section>
  );
}
