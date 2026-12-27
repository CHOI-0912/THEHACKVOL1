// Vite-only QA fixture. No kiosk or assistant store writes, no real audio output.
import { createRoot } from 'react-dom/client';
import Guide, { preloadGuide } from '../../src/onorder/Guide';

export async function mount(actionId: string) {
  const kiosk = document.querySelector('#kiosk-root')!;
  const slot = document.createElement('div');
  slot.setAttribute('data-qa-guide', '');
  slot.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:200';
  kiosk.append(slot);
  const root = createRoot(slot);
  const atlas = await preloadGuide();
  const audio = new AudioContext();
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  const muted = audio.createGain();
  muted.gain.value = 0;
  oscillator.connect(volume).connect(muted).connect(audio.destination);
  oscillator.start();
  await audio.resume();
  root.render(<Guide state="greeting" text="주문을 도와드릴까요?" />);
  return {
    atlas,
    async move() {
      const times: number[] = [];
      const states = new Set<string>();
      root.render(<Guide state="point" actionId={actionId} text="여기에서 선택해 주세요." />);
      await new Promise<void>(resolve => {
        function sample(now: number) {
          times.push(now);
          states.add(slot.querySelector<HTMLElement>('.on-guide')?.dataset.state ?? '');
          if (now - times[0] < 700) requestAnimationFrame(sample);
          else resolve();
        }
        requestAnimationFrame(sample);
      });
      const intervals = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b);
      return {
        states: [...states],
        frames: intervals.length,
        fps: +((times.length - 1) * 1000 / (times.at(-1)! - times[0])).toFixed(1),
        p95ms: +intervals[Math.floor(intervals.length * .95)].toFixed(1),
      };
    },
    async speak() {
      root.render(<Guide state="speaking" audio={volume} text="어떤 버거를 드릴까요?" />);
      const frames = [];
      for (const gain of [0, .015, .045, .16]) {
        volume.gain.value = gain;
        await new Promise(resolve => setTimeout(resolve, gain ? 220 : 610));
        frames.push(slot.querySelector('img')?.getAttribute('src'));
      }
      return frames;
    },
    async unmount() {
      root.unmount();
      slot.remove();
      oscillator.stop();
      await audio.close();
    },
  };
}
