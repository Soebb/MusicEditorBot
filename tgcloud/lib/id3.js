// ID3v2.3/2.4 frame editor. Reject unsupported headers rather than corrupt audio.
const ascii = s => Uint8Array.from(s, c => c.charCodeAt(0));
function join(parts) {
  const out = new Uint8Array(parts.reduce((n,p) => n+p.length,0));
  let i=0; for (const p of parts) { out.set(p,i); i+=p.length; } return out;
}
function sync(n) {
  if (n > 0x0fffffff) throw new Error('Tag too large');
  return Uint8Array.of((n>>>21)&127,(n>>>14)&127,(n>>>7)&127,n&127);
}
function unsync(b,i) {
  if ([0,1,2,3].some(j=>b[i+j]&128)) throw new Error('Invalid tag size');
  return (b[i]<<21)|(b[i+1]<<14)|(b[i+2]<<7)|b[i+3];
}
function size(b,i,v) {
  return v===4 ? unsync(b,i) : b[i]*16777216+(b[i+1]<<16)+(b[i+2]<<8)+b[i+3];
}
function frame(id,data,v) {
  const n=data.length;
  const len=v===4 ? sync(n) : Uint8Array.of(n>>>24,n>>>16,n>>>8,n);
  return join([ascii(id),len,Uint8Array.of(0,0),data]);
}
function text(s,v) {
  if (v===4) return join([Uint8Array.of(3),new TextEncoder().encode(s)]);
  const b=new Uint8Array(3+s.length*2); b.set([1,255,254]);
  for(let i=0;i<s.length;i++){b[3+i*2]=s.charCodeAt(i)&255;b[4+i*2]=s.charCodeAt(i)>>>8;}
  return b;
}
export function editMp3(bytes,{title,artist,artwork,mime}) {
  const b=bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if(b.length<4) throw new Error('Invalid MP3');
  const has=b[0]===73 && b[1]===68 && b[2]===51;
  let v=3, end=0, frames=[];
  if(has) {
    if(b.length<10) throw new Error('Truncated ID3');
    v=b[3];
    if((v!==3 && v!==4)||b[4]!==0||b[5]!==0) throw new Error('Unsupported ID3 version or flags');
    end=10+unsync(b,6); if(end>b.length) throw new Error('Truncated tag');
    let i=10;
    while(i<end && b[i]!==0) {
      if(i+10>end) throw new Error('Truncated frame');
      const id=String.fromCharCode(...b.slice(i,i+4));
      if(!/^[A-Z0-9]{4}$/.test(id)) throw new Error('Invalid frame');
      const n=size(b,i+4,v);
      if(n<1||i+10+n>end) throw new Error('Invalid frame size');
      if(id!=='TIT2' && id!=='TPE1' && !(id==='APIC' && artwork)) frames.push(b.slice(i,i+10+n));
      i+=10+n;
    }
  } else if(b[0]!==255 || (b[1]&224)!==224) throw new Error('Not an MP3 stream');
  frames.push(frame('TIT2',text(title,v),v),frame('TPE1',text(artist,v),v));
  if(artwork) {
    if(mime!=='image/jpeg' && mime!=='image/png') throw new Error('Unsupported artwork');
    frames.push(frame('APIC',join([Uint8Array.of(0),ascii(mime),Uint8Array.of(0,3,0),artwork]),v));
  }
  const tag=join(frames);
  return join([ascii('ID3'),Uint8Array.of(v,0,0),sync(tag.length),tag,b.subarray(end)]);
}
