// 시연 도구의 예시 주문: 실제 주문 과정의 음성을 녹음해 두었다가, "예시 실행"을 누르면 녹음된 음성을 재생하면서 같은 주문을 다시 진행한다.
// 녹음: 마이크 전체를 녹음하고, 인식된 발화마다 그 구간의 음성을 잘라서 문장과 함께 저장한다. (개발 서버가 public/example/example.json에 기록)
// 실행: 발화마다 녹음된 음성을 재생한 뒤, 같은 문장을 안내원에게 전달한다. 안내원의 대답과 버튼 조작은 그때마다 AI가 실제로 수행한다.
import { useRef, useState } from 'react';
import { useKiosk } from '@/kiosk/store';
import { useAssistant } from './state';

interface Step { text: string; audio: string }
const RATE = 16000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// 구간 [from, to) 안에서 마지막으로 말한 부분을 찾는다. 0.9초 이상 조용하면 그 앞은 다른 소리(안내원의 음성 등)로 본다.
function lastVoiced(data: Float32Array, from: number, to: number): [number, number] {
  const frame = RATE / 20; // 50ms
  const rms: number[] = [];
  for (let i = from; i + frame <= to; i += frame) {
    let sum = 0;
    for (let j = i; j < i + frame; j++) sum += data[j] * data[j];
    rms.push(Math.sqrt(sum / frame));
  }
  if (!rms.length) return [from, to];
  const threshold = Math.max(0.012, Math.max(...rms) * 0.2);
  let end = rms.length - 1;
  while (end > 0 && rms[end] < threshold) end--;
  let start = end;
  let quiet = 0;
  for (let i = end; i >= 0; i--) {
    if (rms[i] >= threshold) {
      start = i;
      quiet = 0;
    } else if (++quiet >= 18) break;
  }
  return [Math.max(from, from + (start - 4) * frame), Math.min(to, from + (end + 5) * frame)];
}

function wavDataUrl(samples: Float32Array): string {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
  let bin = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:audio/wav;base64,${btoa(bin)}`;
}

export default function ExampleDemo() {
  const [status, setStatus] = useState('');
  const [recording, setRecording] = useState(false);
  const [running, setRunning] = useState(false);
  const session = useRef<{ recorder: MediaRecorder; stream: MediaStream; chunks: Blob[]; startedAt: number; marks: { text: string; at: number }[]; stop: () => void } | null>(null);
  const cancelled = useRef(false);

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const marks: { text: string; at: number }[] = [];
      const startedAt = performance.now();
      // 인식된 손님의 발화가 기록될 때마다, 그 문장과 시각을 남긴다.
      const stop = useAssistant.subscribe((s, p) => {
        if (s.userLog.length > p.userLog.length) marks.push({ text: s.userLog[s.userLog.length - 1], at: performance.now() - startedAt });
      });
      recorder.start(500);
      session.current = { recorder, stream, chunks, startedAt, marks, stop };
      setRecording(true);
      setStatus('녹음 중: 평소처럼 음성으로 주문해 주세요. 끝나면 "녹음 종료"를 누르세요.');
    } catch {
      setStatus('마이크를 사용할 수 없어서 녹음하지 못했어요.');
    }
  }

  async function stopRecording() {
    const s = session.current;
    if (!s) return;
    session.current = null;
    setRecording(false);
    s.stop();
    await new Promise<void>((resolve) => {
      s.recorder.onstop = () => resolve();
      s.recorder.stop();
    });
    s.stream.getTracks().forEach((t) => t.stop());
    if (!s.marks.length) return setStatus('인식된 발화가 없어서 저장하지 않았어요.');
    setStatus('저장 중…');
    try {
      const ctx = new AudioContext({ sampleRate: RATE });
      const audio = await ctx.decodeAudioData(await new Blob(s.chunks, { type: s.recorder.mimeType }).arrayBuffer());
      void ctx.close();
      const data = audio.getChannelData(0);
      let prev = 0;
      const steps: Step[] = s.marks.map((m) => {
        const to = Math.min(data.length, Math.round((m.at / 1000) * RATE));
        const [a, b] = lastVoiced(data, Math.min(prev, to), to);
        prev = to;
        return { text: m.text, audio: wavDataUrl(data.slice(a, b)) };
      });
      const res = await fetch('/api/dev/example', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ steps }) });
      if (!res.ok) throw new Error(String(res.status));
      setStatus(`예시를 저장했어요. 발화 ${steps.length}개: ${steps.map((x) => `"${x.text}"`).join(', ')}`);
    } catch (e) {
      setStatus(`저장하지 못했어요. (${e instanceof Error ? e.message : e})`);
    }
  }

  // 안내원이 말하거나 조작하는 일이 끝나서 조용해질 때까지 기다린다.
  async function waitIdle() {
    let calm = 0;
    for (let i = 0; i < 400 && !cancelled.current; i++) {
      const a = useAssistant.getState();
      calm = a.busy || a.speaking ? 0 : calm + 1;
      if (calm >= 8) return;
      await sleep(100);
    }
  }

  async function run() {
    setStatus('예시를 불러오는 중…');
    let steps: Step[] = [];
    try {
      const res = await fetch(`/example/example.json?t=${Date.now()}`);
      steps = res.ok ? ((await res.json()).steps ?? []) : [];
    } catch {
      steps = [];
    }
    if (!steps.length) return setStatus('저장된 예시가 없어요. 먼저 "예시 녹음"으로 주문을 녹음해 주세요.');
    cancelled.current = false;
    setRunning(true);
    // 처음 화면에서 시작한다. 예시 실행 중에는 마이크를 켜지 않고, 녹음된 문장을 글로 전달한다.
    if (useKiosk.getState().helpMode) useKiosk.getState().setHelpMode(false);
    useKiosk.getState().resetSession();
    await sleep(600);
    for (let i = 0; i < steps.length && !cancelled.current; i++) {
      setStatus(`예시 실행 중 (${i + 1}/${steps.length}): "${steps[i].text}"`);
      await new Promise<void>((resolve) => {
        const el = new Audio(steps[i].audio);
        el.onended = el.onerror = () => resolve();
        el.play().catch(() => resolve());
      });
      if (cancelled.current) break;
      window.dispatchEvent(new CustomEvent('onorder:text', { detail: steps[i].text, cancelable: true }));
      await sleep(1200);
      await waitIdle();
    }
    setRunning(false);
    setStatus(cancelled.current ? '예시 실행을 멈췄어요.' : '예시 실행이 끝났어요.');
  }

  const button: React.CSSProperties = { flex: 1, padding: '10px 8px', borderRadius: 8, border: '1px solid #ccc', background: '#f4f4f4', fontWeight: 700, fontSize: 14, cursor: 'pointer' };
  return (
    <div style={{ marginTop: 14, borderTop: '1px solid #e5e5e5', paddingTop: 12 }}>
      <b style={{ fontSize: 16 }}>예시 주문</b>
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        {running
          ? <button type="button" style={button} onClick={() => { cancelled.current = true; }}>예시 멈추기</button>
          : <button type="button" style={{ ...button, background: '#FFC928', borderColor: '#FFC928' }} disabled={recording} onClick={() => void run()}>예시 실행</button>}
        {import.meta.env.DEV && (recording
          ? <button type="button" style={{ ...button, background: '#D92323', borderColor: '#D92323', color: '#fff' }} onClick={() => void stopRecording()}>녹음 종료</button>
          : <button type="button" style={button} disabled={running} onClick={() => void startRecording()}>예시 녹음</button>)}
      </div>
      {status && <p role="status" style={{ margin: '8px 0 0', fontSize: 12, color: '#555', wordBreak: 'keep-all' }}>{status}</p>}
    </div>
  );
}
