// 시연 도구에 표시하는 마이크 알림: 마이크 권한이 허용되어 있지 않거나 음성 인식을 시작하지 못했을 때 알려 준다.
import { useEffect, useState } from 'react';
import { useAssistant } from './state';

export default function MicNotice() {
  const micStatus = useAssistant((s) => s.micStatus);
  const [permission, setPermission] = useState<'granted' | 'denied' | 'prompt' | 'unknown'>('unknown');

  useEffect(() => {
    let status: PermissionStatus | null = null;
    const update = () => status && setPermission(status.state);
    navigator.permissions
      ?.query({ name: 'microphone' as PermissionName })
      .then((s) => {
        status = s;
        update();
        s.addEventListener('change', update);
      })
      .catch(() => setPermission('unknown'));
    return () => status?.removeEventListener('change', update);
  }, []);

  const failed = /거부|시작하지 못함|지원하지 않음|오류/.test(micStatus ?? '');
  if (permission === 'granted' && !failed) return null;
  if (permission === 'unknown' && !failed) return null;

  const message =
    permission === 'denied'
      ? '마이크가 차단되어 있어요. 주소창 왼쪽의 자물쇠 아이콘에서 마이크를 허용한 뒤 새로 고쳐 주세요.'
      : permission === 'prompt'
        ? '마이크가 켜져 있지 않아요. 음성으로 주문하려면 마이크를 허용해 주세요.'
        : `마이크를 사용할 수 없어요. (${micStatus})`;
  const enable = () =>
    navigator.mediaDevices
      ?.getUserMedia({ audio: true })
      .then((stream) => stream.getTracks().forEach((t) => t.stop()))
      .catch(() => setPermission('denied'));

  return (
    <div role="alert" style={{ margin: '0 0 12px', padding: '10px 12px', borderRadius: 10, background: '#FFF1F0', border: '1px solid #D92323', color: '#8f1414', fontSize: 14, fontWeight: 600, wordBreak: 'keep-all' }}>
      🎤 {message}
      {permission === 'prompt' && (
        <button type="button" onClick={enable} style={{ display: 'block', marginTop: 8, padding: '8px 12px', borderRadius: 8, border: 0, background: '#D92323', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
          마이크 켜기
        </button>
      )}
    </div>
  );
}
