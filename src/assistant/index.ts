// 외부 module(예: src/assistant/live의 GPT-Live 음성 연결)이 사용하는 공개 API
export { getAssistant, OFFER_TEXT } from './controller';
export { TOOL_DEFINITIONS, TOOL_NAMES, type ToolDefinition, type ToolResult } from './tools';
export { SYSTEM_PROMPT } from './systemPrompt';
export { ui, useAssistant } from './state';
export { speak, stopSpeaking } from './speech';
export { currentSnapshot, isForbiddenAction } from './domPort';
