// T-MOB-05c (D-130): the same Qwen turn boundaries and assistant prefix as the gate.
import { readFileSync } from 'node:fs';

const models = JSON.parse(readFileSync(new URL('../../ios/models/models.json', import.meta.url), 'utf8'));
const prefix = models.models.find((model) => model.id === 'qwen3.5-0.8b')?.assistantPrefix;
if (typeof prefix !== 'string') throw new Error('TRAIN_CHAT_PREFIX: qwen3.5-0.8b has no assistantPrefix');

export function chatPrompt(system, user) {
  return `<|im_start|>system\n${system}<|im_end|>\n<|im_start|>user\n${user}<|im_end|>\n<|im_start|>assistant\n${prefix}`;
}
