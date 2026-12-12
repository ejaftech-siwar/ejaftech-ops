// Girêk — DWG reader worker (v303)
// Runs GNU LibreDWG (WebAssembly build, see SOURCE.md and COPYING beside this
// file) away from the screen, turns one DWG into DXF text, and hands the bytes
// back. Girêk then reads that DXF with its own reader, exactly as an imported
// DXF. The worker is closed after each file, which frees all of its memory.
// Reading only: nothing here writes a DWG. v304: the DXF is tidied by
// dwg-tidy.js (also our own code) before it is handed back.

let modP = null;
function mod(){
  if(!modP) modP = import("./libredwg-web.js").then(m => m.default());
  return modP;
}

self.onmessage = async (ev) => {
  const msg = ev.data || {};
  let M;
  try{ M = await mod(); }
  catch(e){ self.postMessage({ok:false, err:"load", msg:String((e && e.message) || e)}); return; }
  const inF = "/in.dwg", outF = "/out.dxf";
  try{
    M.FS.writeFile(inF, new Uint8Array(msg.buf));
    msg.buf = null;
    let code = 0;
    try{ code = M.dwg_write_dxf(inF, outF); }
    catch(e){ self.postMessage({ok:false, err:"crash", msg:String((e && e.message) || e)}); return; }
    // LibreDWG reports small problems below 128 and failures from 128 up.
    const has = M.FS.analyzePath(outF, false).exists;
    let out = has ? M.FS.readFile(outF) : null;
    if(!out || out.length < 32 || code >= 128){ self.postMessage({ok:false, err:"read", code}); return; }
    // v304: free the reader's copies first, then make the DXF smaller and mend
    // CJK names (dwg-tidy.js); the original is kept if tidying is not possible
    try{ M.FS.unlink(inF); }catch(e){}
    try{ M.FS.unlink(outF); }catch(e){}
    let tidy = null;
    try{ tidy = (await import("./dwg-tidy.js")).tidyDxf(out); }catch(e){ tidy = null; }
    const copy = tidy && tidy.length >= 32 ? tidy : out.slice();
    out = null;
    self.postMessage({ok:true, code, dxf:copy.buffer, raw:has ? 1 : 0}, [copy.buffer]);
  }catch(e){
    self.postMessage({ok:false, err:"crash", msg:String((e && e.message) || e)});
  }finally{
    try{ if(M.FS.analyzePath(inF, false).exists) M.FS.unlink(inF); }catch(e){}
    try{ if(M.FS.analyzePath(outF, false).exists) M.FS.unlink(outF); }catch(e){}
  }
};
