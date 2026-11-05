import { getFunctions, httpsCallable } from '@react-native-firebase/functions';
import { ENV } from '../../config/env';

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export const sendToOlagon = async (
  messages: Message[],
  model = ENV.DEFAULT_MODEL,
  provider = ENV.DEFAULT_PROVIDER
): Promise<string> => {
  const askOlagon = httpsCallable(
    getFunctions(undefined, 'asia-southeast1'),
    'askOlagonAgent'
  );
  const result = await askOlagon({ messages, model, provider });
  const data = result.data as { text?: unknown };
  if (typeof data.text !== 'string' || data.text.length === 0) {
    throw new Error('Respons asisten AI tidak valid.');
  }
  return data.text;
};
