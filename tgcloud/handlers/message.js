import { api, kv } from 'sdk';

// Initial conversational flow. Audio rewriting is not implemented yet.
export default async function (message) {
  if (message.chat?.type !== 'private' || !message.from || message.from.is_bot) return;
  const chat_id = message.chat.id;
  const key = `editor:${chat_id}`;
  const text = message.text?.trim();
  if (text === '/start' || text === '/cancel') {
    await kv.delete(key);
    await api.sendMessage({ chat_id, text: 'Send an MP3 audio file to begin. Use /cancel to reset.' });
    return;
  }
  if (message.audio) {
    if (message.audio.file_size > 20 * 1024 * 1024) {
      await api.sendMessage({ chat_id, text: 'This file exceeds the 20 MB download limit.' });
      return;
    }
    await kv.set(key, { step: 'filename', audio: message.audio }, { ttl: 3600 });
    await api.sendMessage({ chat_id, text: 'Send the new filename (without .mp3).' });
    return;
  }
  const state = await kv.get(key);
  if (!state || !text) return;
  if (state.step === 'filename') {
    state.filename = text;
    state.step = 'title';
    await kv.set(key, state, { ttl: 3600 });
    await api.sendMessage({ chat_id, text: 'Send the new title.' });
  } else if (state.step === 'title') {
    state.title = text;
    state.step = 'artist';
    await kv.set(key, state, { ttl: 3600 });
    await api.sendMessage({ chat_id, text: 'Send the artist name.' });
  } else if (state.step === 'artist') {
    state.artist = text;
    state.step = 'artwork';
    await kv.set(key, state, { ttl: 3600 });
    await api.sendMessage({ chat_id, text: 'Artwork editing is not implemented yet. Use /cancel to reset.' });
  }
}
