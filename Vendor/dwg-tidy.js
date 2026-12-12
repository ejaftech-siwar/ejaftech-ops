// Girêk — tidy the DXF that the DWG reader writes (v304)
// Our own code, not part of LibreDWG. Before the DXF is handed to Girêk's DXF
// import it is made smaller and some text is mended:
// - only the parts Girêk reads are kept (HEADER, TABLES, BLOCKS, ENTITIES);
//   CLASSES, OBJECTS, ACDSDATA, the thumbnail and comments are left out;
// - group codes lose their padding and every line ends in a plain line feed;
// - in a drawing saved with a Chinese, Japanese or Korean code page, names that
//   the reader passed through as Latin-1 look-alikes (such as "ÏÖ³¡ÁÙ½¨") are
//   decoded again with that code page ("现场临建"). Only runs of two or more
//   such characters that decode cleanly are changed.
// Nothing is moved, added or rounded: every kept value is byte for byte as the
// reader wrote it, apart from that text mending.

const KEEP = new Set(["HEADER", "TABLES", "BLOCKS", "ENTITIES"]);
const CJK = {"936":"gbk", "950":"big5", "949":"euc-kr", "932":"shift_jis"};

// One UTF-8 character U+0080..U+00FF at b[i] (two bytes, C2/C3 lead): its code, or -1.
function hi(b, i, end){
  const c = b[i];
  if((c === 0xC2 || c === 0xC3) && i + 1 < end && (b[i + 1] & 0xC0) === 0x80) return ((c & 0x1F) << 6) | (b[i + 1] & 0x3F);
  return -1;
}
// Mend Latin-1 look-alikes in one value line b[s..e); writes to out at o, returns new o.
function mend(b, s, e, out, o, dec, enc){
  let i = s;
  while(i < e){
    // a run of (lead, trail) pairs: lead U+0081..U+00FE, trail U+0040..U+00FE
    let j = i, pairs = 0; const raw = [];
    while(j < e){
      const a = hi(b, j, e); if(a < 0x81 || a > 0xFE) break;
      const k = j + 2; let t = hi(b, k, e), tl = 2;
      if(t < 0){ t = k < e ? b[k] : -1; tl = 1; if(t < 0x40 || t > 0x7E) break; }
      else if(t > 0xFE) break;
      raw.push(a, t); j = k + tl; pairs++;
    }
    if(pairs >= 2){
      let txt = null;
      try{ txt = dec.decode(new Uint8Array(raw)); }catch(err){ txt = null; }
      if(txt){ const u = enc.encode(txt); out.set(u, o); o += u.length; i = j; continue; }
    }
    // not a run: copy one character
    const n = hi(b, i, e) >= 0 ? 2 : 1;
    for(let q = 0; q < n; q++) out[o++] = b[i + q];
    i += n;
  }
  return o;
}

export function tidyDxf(bytes){
  const b = bytes, N = b.length, out = new Uint8Array(N + 1024);
  let o = 0, p = 0, sec = "", skip = false, ver = "", cp = "", dec = null, pend = -1, hdrVar = "";
  const enc = new TextEncoder();
  const line = () => {                 // [start, end) of the next line, without \r\n
    if(p >= N) return null;
    let e = b.indexOf(10, p); if(e < 0) e = N;
    const s = p; p = e + 1; let t = e; if(t > s && b[t - 1] === 13) t--;
    return [s, t];
  };
  const str = (s, e) => { let r = ""; for(let i = s; i < e && i < s + 64; i++) r += String.fromCharCode(b[i]); return r.trim(); };
  const put = (s, e) => { out.set(b.subarray(s, e), o); o += e - s; out[o++] = 10; };
  const putCode = n => { const t = String(n); for(let i = 0; i < t.length; i++) out[o++] = t.charCodeAt(i); out[o++] = 10; };
  for(;;){
    const cl = line(); if(!cl) break;
    const vl = line(); if(!vl) break;
    const code = parseInt(str(cl[0], cl[1]), 10);
    if(code !== code) return null;           // not a DXF: hand back nothing, the caller keeps the original
    if(code === 0){
      const v = str(vl[0], vl[1]);
      if(v === "SECTION"){ pend = 1; continue; }
      if(v === "ENDSEC"){ if(!skip){ putCode(0); put(vl[0], vl[1]); } skip = false; sec = ""; continue; }
      if(v === "EOF"){ putCode(0); put(vl[0], vl[1]); break; }
    }
    if(pend === 1){
      pend = -1;
      sec = code === 2 ? str(vl[0], vl[1]) : "";
      skip = !KEEP.has(sec);
      if(!skip){ putCode(0); for(const ch of "SECTION") out[o++] = ch.charCodeAt(0); out[o++] = 10; putCode(code); put(vl[0], vl[1]); }
      continue;
    }
    if(skip || code === 999) continue;
    if(sec === "HEADER"){
      if(code === 9) hdrVar = str(vl[0], vl[1]);
      else if(hdrVar === "$ACADVER" && code === 1) ver = str(vl[0], vl[1]);
      else if(hdrVar === "$DWGCODEPAGE" && code === 3){
        cp = str(vl[0], vl[1]);
        const m = /^ANSI_(\d+)$/i.exec(cp), name = m && CJK[m[1]];
        // the reader converts names itself from AutoCAD 2007 on; only those can be look-alikes
        if(name && ver >= "AC1021"){ try{ dec = new TextDecoder(name, {fatal:true}); }catch(err){ dec = null; } }
      }
    }
    putCode(code);
    if(dec && (code === 1 || code === 2 || code === 3 || code === 8 || code === 7 || code === 6) && o + (vl[1] - vl[0]) * 3 + 8 < out.length){
      o = mend(b, vl[0], vl[1], out, o, dec, enc); out[o++] = 10;
    } else put(vl[0], vl[1]);
  }
  return out.slice(0, o);
}
