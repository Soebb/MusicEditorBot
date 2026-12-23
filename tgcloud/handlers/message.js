import { api, kv, InputFile } from 'sdk';
import { editMp3 } from '../lib/id3.js';
export default async function (m) {
  if (m.chat?.type !== 'private' || !m.from || m.from.is_bot) return;
  const chat_id=m.chat.id, key='editor:'+chat_id;
  const say=async text=>api.sendMessage({chat_id,text});
  const save=async state=>kv.set(key,state,{ttl:3600});
  const text=m.text?.trim();
  if(text==='/start' || text==='/cancel') {
    await kv.delete(key);
    await say(text==='/start'?'Send an MP3 audio file to edit its title, artist and artwork.':'Editing cancelled.');
    return;
  }
  if(m.audio) {
    if(m.audio.file_size>20*1024*1024) { await say('File exceeds the 20 MB download limit.'); return; }
    if(m.audio.mime_type && m.audio.mime_type!=='audio/mpeg') { await say('Please send an MP3 audio file.'); return; }
    await save({step:'filename',audio:m.audio});
    await say('Send the new filename (without .mp3).'); return;
  }
  const s=await kv.get(key,{consistent:true});
  if(!s) return;
  if(s.step==='filename' && text) {
    s.filename=text.replace(/\.mp3$/i,'').replace(/[\\/\x00-\x1f]/g,'_').slice(0,120)||'music';
    s.step='title'; await save(s); await say('Send the new title.'); return;
  }
  if(s.step==='title' && text) {
    s.title=text.slice(0,256); s.step='artist'; await save(s); await say('Send the artist name.'); return;
  }
  if(s.step==='artist' && text) {
    s.artist=text.slice(0,256); s.step='artwork'; await save(s);
    await say('Send a cover photo, or /skip to keep the existing artwork.'); return;
  }
  if(s.step!=='artwork' || (!m.photo && text!=='/skip')) return;
  const lock='editing:'+chat_id;
  if(!await kv.add(lock,1,{ttl:120})) { await say('Already processing.'); return; }
  try {
    let artwork,mime;
    if(m.photo) {
      const photo=m.photo[m.photo.length-1];
      if(photo.file_size>5*1024*1024) throw new Error('Cover exceeds 5 MB');
      artwork=await api.getFileContent(photo.file_id);
      if(artwork[0]===255 && artwork[1]===216) mime='image/jpeg';
      else if(artwork[0]===137 && artwork[1]===80 && artwork[2]===78 && artwork[3]===71) mime='image/png';
      else throw new Error('Unsupported cover format');
    }
    const bytes=await api.getFileContent(s.audio.file_id);
    const edited=editMp3(bytes,{title:s.title,artist:s.artist,artwork,mime});
    if(edited.length>50*1024*1024) throw new Error('Output exceeds upload limit');
    await api.sendAudio({chat_id,audio:new InputFile(edited,s.filename+'.mp3',{type:'audio/mpeg'}),title:s.title,performer:s.artist,duration:s.audio.duration});
    await kv.delete(key);
  } catch(e) {
    console.error('Music editing failed',String(e));
    await say('Could not edit this file. Check that it is a supported MP3 (ID3v2.3/2.4 without special tag flags), then retry or /cancel.');
  } finally { await kv.delete(lock); }
}
