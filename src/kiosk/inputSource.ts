import type { InputSource } from '@shared/types';

let source: InputSource = 'user';

// AI 안내원이 버튼을 누르는 동안에만 입력 주체를 'ai'로 표시한다.
export function withAiSource<T>(fn: () => T): T {
  const previous = source;
  source = 'ai';
  try {
    return fn();
  } finally {
    source = previous;
  }
}

export function currentSource(): InputSource {
  return source;
}
