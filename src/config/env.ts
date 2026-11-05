export const ENV = {
  // OLAGON_API_KEY tidak lagi disimpan di klien. Kunci ini configured di
  // Google Secret Manager dan dipakai hanya oleh Cloud Function `askOlagonAgent`.
  // Lihat docs/FIREBASE_KEY_SECURITY.md untuk langkah setup.

  // Pilih provider default (anthropic untuk model keluarga Claude, openai untuk gpt/gemini/qwen dll)
  DEFAULT_PROVIDER: 'anthropic' as 'anthropic' | 'openai',

  // Pilih model (pastikan sesuai dengan provider)
  // Contoh Claude: 'claude-3-5-sonnet' (provider: anthropic)
  // Contoh GPT: 'gpt-5.5' (provider: openai)
  // Contoh Gemini: 'gemini-2.5-flash' (provider: openai)
  DEFAULT_MODEL: 'claude-3-5-sonnet',
};
