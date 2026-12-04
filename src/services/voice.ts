/**
 * Nova's voice. Audio goes to the Genesis server, which passes it to Sarvam AI; keys never reach the browser.
 */
import { apiFetch } from './http';

export interface HeardSpeech {
  /** What the founder said, in English (Sarvam translates as it transcribes). */
  text: string;
  /** The language they spoke, e.g. "hi-IN"; Nova answers in it. */
  language: string;
}

export interface SpokenReply {
  /** The reply as spoken: translated when the founder spoke another language. */
  text: string;
  /** Base64 audio of the reply. */
  audio: string;
  mimeType: string;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function transcribeSpeech(recording: Blob): Promise<HeardSpeech> {
  return apiFetch<HeardSpeech>('/api/voice/transcribe', {
    body: { audio: await blobToBase64(recording), mimeType: recording.type },
    timeoutMs: 45_000
  });
}

export async function speakReply(text: string, language: string): Promise<SpokenReply> {
  return apiFetch<SpokenReply>('/api/voice/reply', { body: { text, language }, timeoutMs: 45_000 });
}

/** Nova's markdown as plain text, for translating and reading aloud. */
export function toSpeech(markdown: string): string {
  return markdown
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|[*`]/g, '')
    .replace(/^\s{0,3}(?:#{1,6}|>)\s*/gm, '')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
