// Taps through the drawing part of the app. It runs inside the page; start it with
//   node tests/tools/tap-through.cjs        (see there)
// ARG = place:part:of
//   obj   the panel of each kind of object: every button, every choice of every list, right and wrong figures in every field
//   win   the windows of raised floors, their ways and order list, and of trenches: the same
//   ed    the editor and what its buttons open; 3d the 3D view; walk the walk in 3D
//   kind  every kind of device: its panel in the editor and in the walk
// What it reports: errors and promises that failed, handlers that are no valid script ("bad"),
// "undefined", "NaN" or "[object Object]" on the screen, a window that is empty, and one wider than the phone.
// A new panel or window is not found by itself: add its object to the list O (obj) or its window to the list L (win).
const out={taps:0,errs:[],bad:[],seen:new Set()};let last='boot';const E=[];
const add=(k,m)=>{const t=k+' | '+last+' | '+m;if(!out.errs.includes(t)&&out.errs.length<80)out.errs.push(t)};
window.addEventListener('error',e=>add('ERR',String(e.error&&e.error.stack||e.message).replace(/http:\/\/localhost:\d+\//g,'').slice(0,330)));
window.addEventListener('unhandledrejection',e=>add('REJ',String(e.reason&&e.reason.stack||e.reason).replace(/http:\/\/localhost:\d+\//g,'').slice(0,330)));
const ce=console.error;console.error=(...a)=>{const t=a.map(x=>x&&x.stack||String(x)).join(' ').replace(/http:\/\/localhost:\d+\//g,'');if(!/firestore|firebase|WebChannel|offline|Failed to get|network/i.test(t))add('CON',t.slice(0,330))};
// every handler in the page must be valid script
const okH=new Set();const lint=r=>{const L=[r,...(r.querySelectorAll?r.querySelectorAll('*'):[])];for(const e of L){if(!e.attributes)continue;for(const a of e.attributes)if(/^on[a-z]+$/.test(a.name)&&!okH.has(a.value)){okH.add(a.value);try{new Function('event',a.value)}catch(x){const m=last+' | '+a.name+'='+a.value.slice(0,140)+' | '+x.message;if(out.bad.length<60)out.bad.push(m)}}}};
new MutationObserver(M=>M.forEach(m=>m.type==='attributes'?lint(m.target):m.addedNodes.forEach(n=>n.nodeType===1&&lint(n)))).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['onclick','onchange','oninput','onkeydown','onblur','onfocus']});
window.open=()=>null;window.confirm=()=>true;window.alert=()=>{};window.prompt=()=>'1';window.print=()=>{};HTMLAnchorElement.prototype.click=function(){if(this.onclick)this.onclick(new Event('click'))};
for(let i=0;i<60;i++)history.pushState({pad:i},'');const today=new Date().toISOString().slice(0,10);
const FB=window.__fb||{};for(const k of ['setDoc','updateDoc','deleteDoc','addDoc'])try{FB[k]=async()=>{}}catch(e){}
window.fbSave=fbSave=async(c,i)=>{const L=state[c];if(Array.isArray(L)&&i){const id=i.id||('n'+Math.random().toString(36).slice(2,8)),n=L.findIndex(x=>x.id===id);if(n>=0)L[n]={...L[n],...i};else L.push({...i,id})}return 'server'};window.fbDelete=fbDelete=async()=>true;
const vis=e=>e.isConnected&&e.offsetParent!==null&&!e.disabled&&getComputedStyle(e).visibility!=='hidden';
const SKIP=/forceUpdate|sign ?out|log ?out|handleLogout|doLogout|fbLogout|location\.|reload|install|resetApp|clearCache|wipe|google|whats|mailto|tel:|href/i;
const sig=b=>(b.getAttribute('onclick')||b.id||b.className)+'|'+(b.getAttribute('onclick')?'':b.textContent.trim().slice(0,24));
// one tap for each kind of button: the numbers and ids in the handler do not make a new kind
const kind=b=>sig(b).replace(/['"&;a-z]*\b[a-z]*\d+[a-z0-9]*\b['"&;quot]*/gi,'#');
const btns=r=>[...r.querySelectorAll('button,[onclick]')].filter(b=>vis(b)&&!SKIP.test((b.getAttribute('onclick')||'')+b.textContent.slice(0,40)));
const zzz=ms=>new Promise(r=>setTimeout(r,ms));
// ARG = place[:slice:of]
const [place,part,of]=ARG.split(':');state.profile={id:'u1',uid:'u1',employeeName:'Test Person',role:'admin',email:'t@example.com'};state.initialized=true;window._bootSettled=true;for(const k of ['users','daily','projects','clients','devices','tasks','locations','incidents'])if(!Array.isArray(state[k]))state[k]=[];
state.projects=[{id:'p1',name:'P',client:'C'}];
const mkB=()=>{const R=dwTplFloors({ty:'off',L:30,W:18,nf:2,nb:1,rf:true}),F=_dwTpDocs(R,{nm:'Test building',no:'DWG-1',paper:'A1',project:'P'});F.forEach(d=>{_dwDefaults(d);delete d._ok});const d=F.find(x=>x.bld.lb==='GF')||F[0];const X=d.walls.flatMap(w=>[w.a[0],w.b[0]]),Y=d.walls.flatMap(w=>[w.a[1],w.b[1]]),x0=Math.min(...X),y0=Math.min(...Y);
 let n=0;const ks=Object.keys(DW_KINDS).filter(k=>!/^(rd_|veh_)/.test(k));const step=Math.ceil(ks.length/46);ks.filter((k,i)=>i%step===0).concat(['cam_dome','acs_reader','fa_smoke','fa_call','sw_poe','dc_rack','lt_panel','el_db','ids_pir'].filter(k=>DW_KINDS[k])).forEach((k,i)=>{d.items.push(it('q'+i,k,x0+1.5+(i%12)*2.3,y0+1.5+Math.floor(i/12)*2.9,0,dwDefaultProps(k)))});d.items.push(it('rd','rd_road',x0+15,y0-8,0,{len:60}),it('c1','veh_car',x0+8,y0-9.7,0,{sz:'suv1'}),it('c2','veh_truck',x0+22,y0-6.3,180,{sz:'box'}));const xm=Math.min(...X),ym=Math.min(...Y),xM=Math.max(...X),yM=Math.max(...Y);
 (d.rooms||[]).forEach((r,i)=>{r.h=2.8;r.cl='tile'});d.walls.forEach(w=>{w.h=3.4});
 if(!(d.zones||[]).some(z=>z.t==='rf'))d.zones.push({id:'rfz',t:'rf',pts:[xm+1,ym+1,xm+8,ym+1,xm+8,ym+6,xm+1,ym+6],ts:600,fh:450,lb:''});
 d.trays.push({id:'kc',t:'conduit',w:25,mat:'pvc',sys:'fa',svc:'fire',tag:'CD-90',pts:[xm+2,ym+3,xm+12,ym+3]},{id:'kt',t:'tray',w:200,h:60,tag:'CT-90',svc:'data',pts:[xm+2,ym+8,xm+14,ym+8]},{id:'du1',t:'conduit',w:110,mat:'hdpe',z:-0.6,svc:'elv',tag:'DU-90',pts:[xM+.5,ym+4,xM+22,ym+4]},{id:'du2',t:'conduit',w:110,mat:'hdpe',z:-0.6,svc:'power',tag:'DU-91',pts:[xM+.5,ym+4.35,xM+22,ym+4.35]});
 d.items.push(it('pl9','pole',xM+22,ym+4,0,{pt:'tub',ph:4.5}),it('cm9','cam_bullet',xM+22,ym+4,180,{h:4,pole:'pl9'}),it('fs1','fa_smoke',xm+3,ym+2.8,0,dwDefaultProps('fa_smoke')),it('fs2','fa_smoke',xm+11,ym+2.8,0,dwDefaultProps('fa_smoke')));
 d.cables.push({id:'cx1',t:'fph30',from:'fs1',to:'fs2',tag:'F-90',pts:[xm+3,ym+2.8,xm+11,ym+2.8]},{id:'cx2',t:'cat6o',from:'q1',to:'cm9',tag:'N-90',pts:[xm+4,ym+4,xM+22,ym+4],tr:['du1']},{id:'cx3',t:'pw10',from:'q1',to:'pl9',tag:'P-90',pts:[xm+4,ym+4.6,xM+21.8,ym+5.2],z:-0.6},{id:'cx4',t:'cat6',from:'q1',to:'q2',tag:'N-91',pts:[xm+3,ym+8.1,xm+13,ym+8.1]},{id:'cx5',t:'gas',from:'',to:'',tag:'G-90',pts:[xm+3,ym+5,xm+9,ym+5]});
 {const z=d.zones.find(q=>q.t==='rf'),P=z.pts,X=P.filter((v,i)=>!(i%2)),Y=P.filter((v,i)=>i%2),cx=(Math.min(...X)+Math.max(...X))/2,cy=(Math.min(...Y)+Math.max(...Y))/2;
 d.items.push(it('gc1','sup_cyl',cx,cy,0,dwDefaultProps('sup_cyl')),it('gc2','sup_cyl',cx+.8,cy,0,Object.assign(dwDefaultProps('sup_cyl')||{},{sit:'st'})),it('gc3','sup_cyl',cx-.8,cy,0,Object.assign(dwDefaultProps('sup_cyl')||{},{sit:'sl'})),it('gr1','dc_rack',cx,cy+1.2,0,Object.assign(dwDefaultProps('dc_rack')||{},{u:42,w:600,d:1000,rt:'floor'})),it('ar9','site_area',xM+12,ym-4,0,{ty:'asph',len:24,wd:5}));
 z.af=Object.assign({t:'n38',en:'r12'},z.af);z.af.ac=Object.assign({sp:5,be:4,es:1,br:3,li:2},z.af.ac);
 d.trays.push({id:'md1',t:'conduit',w:14,mat:'hdpe',z:-0.06,svc:'elv',tag:'MD-90',pts:[xM+2,ym-4,xM+20,ym-4]},{id:'slt',t:'trench',mk:'slot',z:-0.06,tag:'SL-90',pts:[xM+2,ym-4,xM+20,ym-4]},{id:'tnr',t:'trench',z:-0.6,tag:'TN-90',w:600,dp:900,sx:150,pts:[xM+4,ym-6,xM+4,ym-2]});}
 return [F,d]};
const mkW=()=>{const W=(id,a,b,t)=>({id,a,b,t:t||.2,h:3,j:'c',ty:'int'}),dr=(id,w,t,wd)=>({id,w,k:'door',at:t,t:t,wd:wd||1,ht:2.1,st:wd>1.2?'double':'single',sw:1,tag:id.toUpperCase()}),I=(id,k,x,y,p)=>it(id,k,x,y,0,Object.assign(dwDefaultProps(k)||{},p||{}));
 const d=__mk({id:'dw_w',title:'Ground floor',scale:100,walls:[W('w1',[0,0],[20,0]),W('w2',[20,0],[20,12]),W('w3',[20,12],[0,12]),W('w4',[0,12],[0,0]),W('p1',[6,0],[6,12],.15),W('p2',[14,0],[14,12],.15)],opens:[dr('d1','p1',6),dr('d2','p2',4,1.8)],rooms:[{id:'r0',x:2,y:3,nm:'Corridor',no:'01'},{id:'r1',x:10,y:3,nm:'Server room',no:'02'},{id:'r2',x:17,y:3,nm:'UPS room',no:'03'}],zones:[{id:'z1',t:'rf',pts:[6.075,.1,13.925,.1,13.925,11.9,6.075,11.9],ts:600,fh:600,lb:'',af:{t:'n38',en:'r12',dr:{d2:'steps'},ac:{sp:5,pp:3,be:4,es:1,sk:1,br:3,li:2,gl:40,an:2}}}],
  items:[I('gc1','sup_cyl',8,1.5),I('gc2','sup_cyl',9,1.5,{sit:'st'}),I('gc3','sup_cyl',10,1.5,{sit:'sl'}),I('gr1','dc_rack',10,6,{u:42,w:600,d:1000,rt:'floor'}),I('pf','dc_tile',11,3),I('ar9','site_area',30,4,{ty:'asph',len:18,wd:6})],
  trays:[{id:'md1',t:'conduit',w:14,mat:'hdpe',z:-.06,svc:'elv',tag:'MD-90',pts:[22,4,38,4]},{id:'slt',t:'trench',mk:'slot',z:-.06,tag:'SL-90',pts:[22,4,38,4]},{id:'tnr',t:'trench',z:-.6,tag:'TN-90',w:600,dp:900,sx:150,pts:[24,2,24,6]}]});return [[d],d]};
const [F,D]=place==='win'?mkW():mkB();state.drawings=F;
last='open';state.tab='Drawings';renderApp();await zzz(300);await dwOpen(D.id);await zzz(600);
const at3=async()=>{if(!_dw3){await dw3dOpen();await wait(()=>_dw3&&_dw3.root&&_dw3.dv&&_dw3.dv.up,25000)}};
const atW=async()=>{await at3();if(!_dw3.walk&&!_dw3.mv){dwWalkOn();await zzz(500);const S=_dw3,W=S.walk;if(W){W.go=null;W.x=x0c-S.cx;W.y=y0c-S.cy;_dw3Apply&&_dw3Apply()}}};
const w0=D.walls[0],x0c=Math.min(...D.walls.map(w=>w.a[0]))+15,y0c=Math.min(...D.walls.map(w=>w.a[1]))+9;
const ensure=async()=>{if(!_dwE||!document.getElementById('dwEd')){last='reopen';state.drawings=F;await dwOpen(D.id);await zzz(400)}if(place!=='ed'&&place!=='obj')await(place==='walk'?atW():at3())};

await ensure();const done=new Set(),T0=Date.now(),LIM=70000,TL=()=>Date.now()-T0<LIM;out.where=place;
const NO=/dw3dClose|dwClose\(|dwWalkOff|dwDelete|dwEdClose|dwExit|docClose|dwBldGo\(|dwOpen\(|dwBldGoFloor/;const h=k=>{let n=0;for(const c of k)n=(n*31+c.charCodeAt(0))>>>0;return n};
const CLOSED=/^(×|✕|Close|Cancel|← ?Back|←)$/;
const chk=()=>{const t=document.body.innerText,m=t.match(/\[object Object\]|\bundefined\b|\bNaN\b/);if(m){const q=t.slice(Math.max(0,m.index-60),m.index+30).replace(/\s+/g,' ');if(!done.has('T'+q)){done.add('T'+q);add('TEXT',q)}}};
const T1=place==='ed'?30:50;
const click=async b=>{last=P.join(' > ')+' > '+b.textContent.trim().replace(/\s+/g,' ').slice(0,26)+' ['+(b.getAttribute('onclick')||'').slice(0,70)+']';if(window.lastTap)lastTap(last);try{b.click()}catch(e){add('CLK',e.message)}await zzz(T1);chk()};
const list=()=>btns(document.body).filter(b=>!NO.test(b.getAttribute('onclick')||'')&&!b.closest('.app-header,.bottom-nav,#bottomNav'));
let P=[];const reset=async()=>{try{if(typeof _dv!=='undefined'&&_dv)docClose()}catch(e){}try{dwSheetClose()}catch(e){}document.querySelectorAll('.modal-overlay,.dw-pop').forEach(e=>e.remove());if(document.getElementById('dsPnl')&&window.dsPnClose)dsPnClose();if(_dwE&&place==='ed'){try{dwSetMode('select')}catch(e){}_dwE.sel=null}await ensure();await zzz(20)};
const go=async path=>{await reset();for(const k of path){const b=list().find(b=>kind(b)===k);if(!b)return false;P.push(b.textContent.trim().slice(0,18));await click(b)}return true};
let Q=[];
const walkIn=async(roots)=>{Q=roots.slice();while(Q.length&&TL()){const path=Q.shift();P=[];if(!await go(path.slice(0,-1))&&path.length>1)continue;const b=list().find(b=>kind(b)===path[path.length-1]);if(!b)continue;const was=new Set(list().map(kind));out.taps++;await click(b);
  if(path.length<5)for(const c of list()){const k=kind(c);if(path.length===(place==='ed'?1:2)&&of&&h(k+'x')%of!=part)continue;if(!done.has(k)&&!was.has(k)&&!CLOSED.test(c.textContent.trim())){done.add(k);Q.push([...path,k])}}}};
if(place==='obj'){   // every new panel: each of its buttons and each choice of its lists, then the same in the sheets
  const d=_dwE.d;dwTnDigRun();await zzz(200);const T=d.trays.filter(t=>t.t==='trench');if(T[0]){dwTnPut(T[0].id);await zzz(100)}const nt=(d.notes||[]).find(n=>n.tn);
  const O=[['zone',(d.zones.find(z=>z.t==='rf')||{}).id],['tray','kc'],['tray','kt'],['tray','du1'],['tray',(T[0]||{}).id],['tray',(T[1]||{}).id],['cable','cx1'],['cable','cx2'],['cable','cx3'],['cable','cx4'],['cable','cx5'],['note',(nt||{}).id],['item','gc1'],['item','gc2'],['item','gc3'],['item','gr1'],['tray','slt'],['tray','tnr'],['tray','md1']].filter(o=>o[1]);out.objs=O.length;out.tn=T.length;out.sel=0;
  const snap=JSON.stringify(d),back=()=>{const o=JSON.parse(snap);Object.keys(d).forEach(k=>{if(!(k in o))delete d[k]});Object.assign(d,o);dwEdRenderContent()},pick=o=>{try{dwSheetClose()}catch(e){}if(_dwE.mode!=='select')dwSetMode('select');_dwE.sel={t:o[0],id:o[1]};dwEdRenderSel();dwEdPanel()},pan=()=>document.getElementById('dwPanel'),fit=w=>{const p=pan();if(p.scrollWidth>innerWidth+1&&!done.has('W'+w)){done.add('W'+w);add('WIDE',w+' '+p.scrollWidth)}};
  for(let i=0;i<O.length;i++){if(of&&i%of!=part)continue;const o=O[i];back();pick(o);await zzz(60);chk();fit(o.join(' '));if(!pan().innerText.trim()){add('PANEL','empty '+o.join(' '));continue}
    const S0=[...pan().querySelectorAll('select')].map(s=>[s.getAttribute('onchange')||'',[...s.options].map(x=>x.value)]);
    for(const [h,vs] of S0)for(const v of vs){if(!TL())break;back();pick(o);const q=[...pan().querySelectorAll('select')].find(s=>(s.getAttribute('onchange')||'')===h&&[...s.options].some(x=>x.value===v));if(!q)continue;last=o.join(' ')+' select '+h.slice(0,50)+' = '+v;q.value=v;try{q.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){add('CLK',e.message)}out.sel++;await zzz(T1);chk();fit(last);if(!pan().innerText.trim())add('PANEL','empty after');try{dwEdRenderContent()}catch(e){add('PLAN',e.stack.slice(0,200))}}
    const N0=[...pan().querySelectorAll('input')].filter(s=>vis(s)).map(s=>s.getAttribute('onchange')||s.getAttribute('oninput')||'');
    for(const h of [...new Set(N0)])for(const v of ['','0','1','500','-5','abc']){if(!TL())break;back();pick(o);const q=[...pan().querySelectorAll('input')].find(s=>(s.getAttribute('onchange')||s.getAttribute('oninput')||'')===h);if(!q)continue;last=o.join(' ')+' input '+h.slice(0,50)+' = '+v;if(q.type==='checkbox'){if(v!=='')continue;q.checked=!q.checked}else q.value=v;try{q.dispatchEvent(new Event(q.getAttribute('onchange')?'change':'input',{bubbles:true}))}catch(e){add('CLK',e.message)}out.sel++;await zzz(20);chk()}
    back();pick(o);const B=list().filter(b=>b.closest('#dwPanel')).map(kind);
    for(const k of [...new Set(B)]){if(!TL())break;back();pick(o);const b=list().find(b=>b.closest('#dwPanel')&&kind(b)===k);if(!b)continue;out.taps++;P=[o.join(' ')];await click(b);await zzz(60);
      const sh=document.getElementById('dwSheet');if(sh&&vis(sh))for(const c of [...new Set(btns(sh).map(kind))].slice(0,20)){back();pick(o);const b1=list().find(b=>b.closest('#dwPanel')&&kind(b)===k);if(!b1)break;await click(b1);const b2=btns(document.getElementById('dwSheet')||document.body).find(x=>kind(x)===c);if(!b2||NO.test(b2.getAttribute('onclick')||''))continue;out.taps++;P=[o.join(' '),k.slice(0,20)];await click(b2);await zzz(40)}}
    (out.done=out.done||[]).push(o.join(' '))}
  back();for(const how of ['dwHdWays']){last=how;window[how]();await zzz(60);const sh=()=>document.getElementById('dwSheet');const S0=[...sh().querySelectorAll('select')].map(s=>[s.getAttribute('onchange')||'',[...s.options].map(x=>x.value)]);if(!of||part==0)for(const [h,vs] of S0)for(const v of vs){if(!TL())break;back();window[how]();const q=[...sh().querySelectorAll('select')].find(s=>(s.getAttribute('onchange')||'')===h&&[...s.options].some(x=>x.value===v));if(!q||q.disabled)continue;last=how+' '+h.slice(0,50)+' = '+v;q.value=v;q.dispatchEvent(new Event('change',{bubbles:true}));out.sel++;await zzz(25);chk();for(const b of btns(sh()).filter(b=>/dwHdApply/.test(b.getAttribute('onclick')||'')).slice(0,1)){out.taps++;await click(b)}}
  }
}else if(place==='win'){
  const d=_dwE.d,z=d.zones.find(q=>q.t==='rf'),W=dwAfWays(z,d),snap=JSON.stringify(d),back=()=>{const o=JSON.parse(snap);Object.keys(d).forEach(k=>{if(!(k in o))delete d[k]});Object.assign(d,o);dwEdRenderContent()},zz9=()=>d.zones.find(q=>q.t==='rf');out.ways=W.map(q=>q.key+' '+q.k);out.sel=0;
  const sh=()=>document.getElementById('dwSheet'),dl=[];window.dwDownload=(b,n)=>dl.push(n);window.dwExcel=dwExcel=async(d,n,f)=>{f((a,b,c,r)=>{r.forEach(q=>q.forEach(v=>{if(v===undefined||typeof v==='number'&&!isFinite(v))add('XLS',a+' '+JSON.stringify(q))}))});dl.push(n);return true};
  const L=[];for(const q of W)for(const en of ['steps','r8','r12','r10','none'].filter(k=>DW_AF_EN[k]))L.push(['way '+q.key+' '+en,()=>{const z=zz9();z.af=Object.assign({},z.af);if(q.id)z.af.dr=Object.assign({},z.af.dr,{[q.id]:en});else z.af.en=en;dwAfWay(z.id,q.key)}]);
  for(const en of ['steps','r8','r12','none'])L.push(['way edge '+en,()=>{d.opens=[];const z=zz9(),c=[0,1].map(k=>z.pts.reduce((s,v,i)=>i%2===k?s+v*2/z.pts.length:s,0));z.pts=z.pts.map((v,i)=>c[i%2]+(v-c[i%2])*.5);z.af=Object.assign({},z.af,{en});delete z.af.dr;dwAfWay(z.id,'edge')}]);
  L.push(['order one',()=>dwAfOrderOpen(zz9().id)],['order all',()=>{const z=JSON.parse(JSON.stringify(zz9()));z.id='rf2';z.lb='UPS room';z.pts=z.pts.map((v,i)=>i%2?v:v+30);d.zones.push(z);dwAfOrderOpen('')}],['section slot',()=>dwTnOpen('slt')],['section trench',()=>dwTnOpen('tnr')],['types',()=>dwAfCat(zz9().id)]);out.wins=L.length;
  const fit=w=>{const p=sh();if(p&&p.scrollWidth>innerWidth+1&&!done.has('W'+w)){done.add('W'+w);add('WIDE',w+' '+p.scrollWidth)}};
  for(let i=0;i<L.length;i++){if(of&&i%of!=part)continue;const [nm,op]=L[i];const open=()=>{back();op()};last=nm;try{open()}catch(e){add('OPEN',e.stack.slice(0,240));continue}await zzz(60);chk();fit(nm);if(!sh()||!sh().innerText.trim()){add('PANEL','empty');continue}
    const S0=[...sh().querySelectorAll('select')].map(s=>[s.getAttribute('onchange')||'',[...s.options].map(x=>x.value)]),N0=[...sh().querySelectorAll('input')].map(s=>s.getAttribute('onchange')||''),B0=[...new Set(btns(sh()).map(kind))];
    for(const [h,vs] of S0)for(const v of vs){if(!TL())break;open();const q=[...sh().querySelectorAll('select')].find(s=>(s.getAttribute('onchange')||'')===h);if(!q)continue;last=nm+' select '+h.slice(0,60)+' = '+v;q.value=v;try{q.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){add('CLK',e.message)}out.sel++;await zzz(20);chk();fit(last);if(sh()&&!sh().innerText.trim())add('PANEL','empty after');dwEdRenderContent()}
    for(const h of [...new Set(N0)])for(const v of ['','0','0.05','1','2,5','500','99999','-5','abc']){if(!TL())break;open();const q=[...sh().querySelectorAll('input')].find(s=>(s.getAttribute('onchange')||'')===h);if(!q)continue;last=nm+' input '+h.slice(0,60)+' = '+v;if(q.type==='checkbox'){if(v!=='')continue;q.checked=!q.checked}else q.value=v;try{q.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){add('CLK',e.message)}out.sel++;await zzz(20);chk();fit(last);dwEdRenderContent();try{dwBoqRows(d);dwAfOrderRows(d);dwAfOrderPages(d,'A4')}catch(e){add('ROWS',e.stack.slice(0,240))}}
    for(const k of B0){if(!TL())break;open();const b=btns(sh()).find(b=>kind(b)===k);if(!b||NO.test(b.getAttribute('onclick')||''))continue;out.taps++;P=[nm];await click(b);await zzz(120)}
    (out.done=out.done||[]).push(nm)}
  out.dl=dl.length;
}else if(place==='kind'){   // every kind of device: its panel in the editor and in the simulation
  const ks=Object.keys(DW_KINDS).filter((k,i)=>i%of==part);await atW();out.kinds=0;
  const RC=async(q,ms,w)=>{let ok;const r=await Promise.race([Promise.resolve(q).then(()=>1),zzz(ms).then(()=>0)]);if(!r&&!done.has('H'+w)){done.add('H'+w);add('WAIT',w+' did not finish; on screen: '+[...document.querySelectorAll('[class*=modal],[class*=confirm],#dwSheet,[role=dialog]')].filter(vis).map(e=>e.innerText.slice(0,160)).join(' / '))}return r};
  for(const k of ks){if(!TL())break;try{if(_dwE)_dwE.dirty=false}catch(e){}last='kind '+k;P=[k];try{if(_dw3)dw3dClose(true)}catch(e){}
    const d=__mk({id:'k_'+k,walls:[wl('w1',[0,0],[8,0]),wl('w2',[8,0],[8,6]),wl('w3',[8,6],[0,6]),wl('w4',[0,6],[0,0])],rooms:[{id:'r1',x:4,y:3,nm:'Room',no:'1'}],items:[it('x1',k,4,3,0,dwDefaultProps(k))]});state.drawings=[d];try{if(_dwE){_dwE.dirty=false;dwEdDestroy(true)}}catch(e){}if(!await RC(dwOpen(d.id),6000,'dwOpen'))continue;await zzz(120);_dwE.sel={t:'item',id:'x1'};dwEdRenderSel();dwEdPanel();chk();
    for(const b of list().filter(b=>b.closest('#dwEdPanel,.dw-panel,[id*=anel]')).slice(0,14))if(!done.has('p'+kind(b))){done.add('p'+kind(b));try{dwSheetClose()}catch(e){}_dwE.sel={t:'item',id:'x1'};dwSetMode('select');_dwE.sel={t:'item',id:'x1'};dwEdPanel();const b2=list().find(x=>kind(x)===kind(b));if(!b2||!_dwE)continue;out.taps++;await click(b2);try{dwSheetClose()}catch(e){}if(!_dwE)break}
    try{_dwE.tmp=null;dwSetMode('select')}catch(e){}await RC(dw3dOpen(),8000,'dw3dOpen');if(!await wait(()=>_dw3&&_dw3.root,8000)){add('3D','did not open');continue}if(!_dw3.walk)dwWalkOn();await zzz(120);
    try{const r=dsPnOpen('I:x1');await zzz(120)}catch(e){add('PANEL',e.stack.slice(0,200))}const pn=document.getElementById('dsPnl');if(pn){out.pan=(out.pan||0)+1;for(let r=0;r<14;r++){const b=[...pn.querySelectorAll('button')].find(b=>vis(b)&&!CLOSED.test(b.textContent.trim())&&!done.has(k+kind(b)));if(!b)break;done.add(k+kind(b));out.taps++;await click(b)}}
    out.kinds++}
  out.of=ks.length;
}else{const L=list().map(kind);const R=[...new Set(L)];L.forEach(k=>done.add(k));await walkIn(R.map(k=>[k]))}
out.per={queue:Q.length,s:Math.round((Date.now()-T0)/1000)};out.handlers=okH.size;delete out.seen;return out;
