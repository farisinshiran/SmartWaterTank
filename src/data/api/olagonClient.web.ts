import { httpsCallable } from 'firebase/functions';
import { functions } from '../../config/firebase.web';
import { ENV } from '../../config/env';
import type { Message } from './olagonClient';

interface AskOlagonResponse {
  text?: unknown;
}

export const sendToOlagon = async (
  messages: Message[],
  model = ENV.DEFAULT_MODEL,
  provider = ENV.DEFAULT_PROVIDER
): Promise<string> => {
  const askOlagon = httpsCallable<
    { messages: Message[]; model: string; provider: string },
    AskOlagonResponse
  >(functions, 'askOlagonAgent');
  const { data } = await askOlagon({ messages, model, provider });
  if (typeof data.text !== 'string' || data.text.length === 0) {
    throw new Error('Respons asisten AI tidak valid.');
  }
  return data.text;
};
