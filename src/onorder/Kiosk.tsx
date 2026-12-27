import { Component, lazy, Suspense, useState, type ComponentType, type ReactNode } from 'react';
import IdleMeter from '@/assistant/IdleMeter';
import ExampleDemo from '@/assistant/ExampleDemo';
import { Send } from 'lucide-react';
import Experience from './Experience';
import { useKiosk } from '../kiosk/store';
import Guide from './Guide';
import { useAssistant } from '../assistant/state';

const layers = import.meta.glob<{ default: ComponentType }>('../assistant/AssistantLayer.tsx');
const loadLayer = Object.values(layers)[0];
const Assistant = loadLayer ? lazy(loadLayer) : null;

function ManualGuide() {
  const help = useKiosk(s => s.helpMode);
  const screen = useKiosk(s => s.screen);
  if (!help) return null;
  return <Guide state={screen === 'payment' ? 'point' : 'greeting'}
    target={screen === 'payment' ? '[data-terminal-slot]' : null}
    text="음성 연결이 어려워요. 화면을 눌러 주문해 주세요." />;
}

class AssistantBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <ManualGuide /> : this.props.children; }
}

function DemoOrder() {
  const engine = useAssistant(s => s.engine);
  const mode = useAssistant(s => s.mode);
  const mic = useAssistant(s => s.micStatus);
  const [text, setText] = useState('');
  const [error, setError] = useState(false);
  return <form className="on-demo-order" onSubmit={event => {
    event.preventDefault();
    if (!text.trim()) return;
    const request = new CustomEvent('onorder:text', { detail: text.trim(), cancelable: true });
    window.dispatchEvent(request);
    setError(!request.defaultPrevented);
    if (request.defaultPrevented) setText('');
  }}>
    <p role="status">{mode !== 'active' ? '도움 버튼으로 안내원을 불러 보세요.' :
      engine === 'demo' ? '데모 모드 · 예시 주문 지원' :
      engine === 'ai' ? `실시간 안내 · 마이크 ${mic}` : '안내원 연결 중…'}</p>
    <label htmlFor="demo-utterance">텍스트로 주문하기(Test용)</label>
    <textarea id="demo-utterance" rows={3} maxLength={500} value={text}
      placeholder="불고기버거 세트 하나 주세요" onChange={e => setText(e.target.value)}
      onKeyDown={e => {
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
          e.preventDefault();
          e.currentTarget.form?.requestSubmit();
        }
      }} />
    <button type="submit" disabled={!text.trim()}><Send size={16} />주문 요청</button>
    {error && <p role="alert">안내원 연결을 확인하고 다시 시도해 주세요.</p>}
  </form>;
}

export default function Kiosk({ storeId, demo }: { storeId: string; demo?: boolean }) {
  return <Experience storeId={storeId} demo={demo} controls={demo && <><DemoOrder /><ExampleDemo /><IdleMeter /></>}
    assistant={<AssistantBoundary><Suspense fallback={null}>
      {Assistant ? <Assistant /> : <ManualGuide />}
    </Suspense></AssistantBoundary>} />;
}
