// Girêk — ELV Drawings (v382) · a 3D view that does not shake
// ═══════════════════════════════════════════════════════════════════════════
//  What shook the picture, and what was done about it:
//   · A finger sends its places when it likes, not when the screen draws: the view was moved at
//     every one of them, once, three times or not at all between two pictures, and the figure with
//     it. Now a finger only says where the look goes; the picture goes there by itself, a part of
//     the way with every frame, in less than a tenth of a second.
//   · The time from frame to frame is never quite even on a phone, and every step was as long as
//     its own frame. Now it is as long as the last few were on the average.
//   · The camera behind the figure jumped along walls in steps of 6 cm (116).
//   · Surfaces in the same place flickered through each other, and fine patterns crawled far away
//     (below, and 71).
//  The general view turns and comes nearer in the same calm way.
// ═══════════════════════════════════════════════════════════════════════════
const CM_T = {look:0.05, pos:0.045, orb:0.055};      // seconds in which two thirds of the way are done
const _cmOn = S => !!(S && S.R && S.cam && !S.headless && !_dvCalm());
const _cmE = (dt, t) => 1 - Math.exp(-dt / t);

// ── Walking: one place where the picture moves, the loop of the walk ────────
const _cmGo0 = _dwWkGo;
_dwWkGo = function(S){
  const W = S.walk; if(!W || W.raf) return; if(!_cmOn(S)) return _cmGo0(S); W.t = 0; W.dtl = [];
  const f = now => { W.raf = 0; if(_dw3 !== S || S.walk !== W) return; if(W.t && now - W.t < 10){ W.raf = requestAnimationFrame(f); return; }      // v361: on a 120 Hz screen every second picture
    const raw = W.t ? Math.min(0.1, (now - W.t) / 1000) : 0.016, L = W.dtl; L.push(raw); if(L.length > 6) L.shift(); const m = L.reduce((a, v) => a + v, 0) / L.length, dt = raw > m * 2.2 ? raw : m; W.t = now; W.lp = true; let on = false; try{ on = _dwWkStep(S, dt); } finally { W.lp = false; } if(on && _dw3 === S && S.walk === W) W.raf = requestAnimationFrame(f); }; W.raf = requestAnimationFrame(f);
};
// Where the picture looks from and to: C follows what W says
function _cmFollow(S, W){
  const Q = S.mw, ob = Q ? Q.ob : 0, now = performance.now(), C = W.cm || (W.cm = {a:W.a, p:W.p, x:W.x, y:W.y, o:ob, t:now}), dt = Math.max(0, Math.min(0.05, (now - C.t) / 1000)), k = _cmE(dt, CM_T.look), q = _cmE(dt, CM_T.pos); C.t = now;
  if(!W.lp || W.mr || Math.hypot(W.x - C.x, W.y - C.y) > 0.6 || Math.abs(_dvTurn(C.a, W.a)) > 2.2){ C.a = W.a; C.p = W.p; C.x = W.x; C.y = W.y; C.o = ob; return C; }
  C.a += _dvTurn(C.a, W.a) * k; C.p += (W.p - C.p) * k; C.o += _dvTurn(C.o, ob) * k; C.x += (W.x - C.x) * q; C.y += (W.y - C.y) * q; return C;
}
const _cmFar = (S, W) => { const C = W.cm, Q = S.mw; return !!C && (Math.abs(_dvTurn(C.a, W.a)) > 0.0007 || Math.abs(W.p - C.p) > 0.0007 || Math.hypot(W.x - C.x, W.y - C.y) > 0.0015 || !!Q && Math.abs(_dvTurn(C.o, Q.ob)) > 0.0007); };
const _cmCam0 = _dwWkCam; _dwWkCam = function(S){
  const W = S.walk; if(!W || !_cmOn(S) || typeof drOf === "function" && drOf(S)) { if(W) W.cm = null; return _cmCam0(S); } const Q = S.mw, K = [W.a, W.p, W.x, W.y, Q && Q.ob], C = _cmFollow(S, W); W.a = C.a; W.p = C.p; W.x = C.x; W.y = C.y; if(Q) Q.ob = C.o;
  try{ _cmCam0(S); } finally { if(S.walk === W){ W.a = K[0]; W.p = K[1]; W.x = K[2]; W.y = K[3]; if(Q && S.mw === Q) Q.ob = K[4]; } }
};
const _cmStep0 = _dwWkStep; _dwWkStep = function(S, dt){ const W = S.walk; if(!W || !W.lp) return _cmStep0(S, dt); W.soft = _cmFar(S, W); const on = _cmStep0(S, dt); if(_dw3 !== S || S.walk !== W) return on; W.soft = _cmFar(S, W); return on || W.soft; };
const _cmMoving0 = dvMoving; dvMoving = window.dvMoving = S => _cmMoving0(S) || !!(S.walk && S.walk.soft);
// A finger or the wheel has moved the look: the loop takes it up with its next frame
const _cmApply0 = _dw3Apply; _dw3Apply = function(){ const S = _dw3, W = S && S.walk; if(W && _cmOn(S) && !W.mr && !(typeof drOf === "function" && drOf(S))){ if(W.raf) return; if(W.cm && (S.ptr && S.ptr.size || W.zq)){ _dwWkGo(S); return; } W.cm = null; } _cmApply0(); };

// ── The general view: turned, moved and brought nearer by fingers ───────────
function _cmView(S){
  const V = dvS(S), mx = V.ortho ? 1.5707 : 1.5; S.ph = Math.max(0.012, Math.min(mx, S.ph)); S.rad = Math.max(0.3, Math.min(S.size * 12 + 20, S.rad)); const C = S.cmv; if(!C || C.raf) return; C.t = 0;
  const f = now => { C.raf = 0; if(_dw3 !== S || S.cmv !== C || S.walk || V.an || V.spin) { S.cmv = null; return; } const dt = C.t ? Math.min(0.05, (now - C.t) / 1000) : 0.016, k = _cmE(dt, CM_T.orb), g = S.tgt; C.t = now; C.th += (S.th - C.th) * k; C.ph += (S.ph - C.ph) * k; C.rad *= Math.pow(S.rad / C.rad, k); C.x += (g.x - C.x) * k; C.y += (g.y - C.y) * k; C.z += (g.z - C.z) * k;
    const far = Math.abs(S.th - C.th) > 0.0006 || Math.abs(S.ph - C.ph) > 0.0006 || Math.abs(Math.log(S.rad / C.rad)) > 0.0008 || Math.hypot(g.x - C.x, g.y - C.y, g.z - C.z) > S.rad * 0.0006, K = [S.th, S.ph, S.rad, g.x, g.y, g.z]; if(far){ S.th = C.th; S.ph = C.ph; S.rad = C.rad; g.set(C.x, C.y, C.z); } S.cmi = true; try{ _dw3Apply(); } finally { S.cmi = false; if(far){ S.th = K[0]; S.ph = K[1]; S.rad = K[2]; g.set(K[3], K[4], K[5]); } } if(far || S.ptr && S.ptr.size) C.raf = requestAnimationFrame(f); else S.cmv = null; }; C.raf = requestAnimationFrame(f);
}
const _cmApply1 = _dw3Apply; _dw3Apply = function(){
  const S = _dw3; if(!S || S.walk || S.cmi || !_cmOn(S)) return _cmApply1(); const V = dvS(S), g = S.tgt; if(!(S.ptr && S.ptr.size) && !(S.cmv && S.cmv.raf) || V.an || V.spin || S.mv || !g){ S.cmv = null; return _cmApply1(); }
  if(!S.cmv) S.cmv = S.cm1 && S.cm1.S === S ? {th:S.cm1.th, ph:S.cm1.ph, rad:S.cm1.rad, x:S.cm1.x, y:S.cm1.y, z:S.cm1.z} : {th:S.th, ph:S.ph, rad:S.rad, x:g.x, y:g.y, z:g.z}; _cmView(S);
};
// Where the picture stood when the finger came down: from there it goes
const _cmDown0 = _dw3Down; _dw3Down = function(ev){ const S = _dw3; _cmDown0(ev); if(S && !S.walk && S.tgt && !S.cmv) S.cm1 = {S, th:S.th, ph:S.ph, rad:S.rad, x:S.tgt.x, y:S.tgt.y, z:S.tgt.z}; };

// ═══════════════════════════════════════════════════════════════════════════
//  COLOURS: sky, ground, and how light becomes colour
// ═══════════════════════════════════════════════════════════════════════════
//  · The sky was a strip of colour fixed to the screen: it went along when one looked up, and the haze of the ground
//    ended against it in a hard line. Now it is a sky: it stays where it is, pale over the ground in the very colour the
//    ground fades into, deeper above, with a soft glow round the sun and thin clouds by day.
//  · The ground was nearly as white as a wall in the sun. It has the colour of dry ground now, a little uneven.
//  · The film curve took the colour out of everything bright (it is made for cinema). The one used now keeps the hue.
//  · Inside, the eye opens a little: a white wall is white again and not beige grey.
const CM_SKY = {      // zenith, half way, over the ground (as they are seen), the sun's glow, clouds 0…1, how strongly the whole shines
  morning:["#5B8FCB", "#A9C7E4", "#F1E2CF", "#FFD9A0", 0.5, 1], noon:["#3F7EC6", "#8FBBE4", "#DDE7EE", "#FFF1D2", 0.42, 1], sunset:["#3E5488", "#A98CA0", "#F3B283", "#FF9A55", 0.6, 1], night:["#050912", "#0D1626", "#1B2639", "#2A3A58", 0, 1]};
const CM_IN = 1.24, CM_GROUND = "#97938A";
// The curve: colour by colour as film does it, mixed with one that only changes how bright a colour is
function _cmCurve(){
  const C = THREE.ShaderChunk, t = C.tonemapping_pars_fragment; if(C._gkFilm || !t) return; const a = t.indexOf("vec3 ACESFilmicToneMapping( vec3 color ) {"), b = t.indexOf("\n}", a); if(a < 0 || b < 0) return; C._gkFilm = 1;
  C.tonemapping_pars_fragment = t.slice(0, a) + `vec3 gkFilm( const in vec3 x ) { return clamp( ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ), 0.0, 1.0 ); }
vec3 ACESFilmicToneMapping( vec3 color ) {
	color = max( color, vec3( 0.0 ) ) * toneMappingExposure * 0.78; float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ); vec3 a = gkFilm( color ), h = color * ( gkFilm( vec3( l ) ).g / max( l, 0.0001 ) );
	float p = max( h.r, max( h.g, h.b ) ); if ( p > 1.0 ) h = mix( h / p, vec3( 1.0 ), 1.0 - 1.0 / ( 1.0 + 0.55 * ( p - 1.0 ) ) );
	return saturate( mix( a, h, 0.5 ) );` + t.slice(b);
}
const _cmTone0 = _dwLtTone; _dwLtTone = function(S){ _cmCurve(); _cmTone0(S); if(S.walk) S.R.toneMappingExposure *= CM_IN; };
function _cmDome(S){
  if(S.cmS) return S.cmS; const T = THREE, v = () => ({value:new T.Color()}), u = {a:v(), b:v(), c:v(), g:v(), sun:{value:new T.Vector3(0, 0, 1)}, cl:{value:0}};
  const m = new T.ShaderMaterial({uniforms:u, side:T.BackSide, depthWrite:false, depthTest:true, fog:false, vertexShader:"varying vec3 w;void main(){w=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}",
    fragmentShader:`uniform vec3 a,b,c,g,sun;uniform float cl;varying vec3 w;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
    void main(){vec3 d=normalize(w);float z=max(0.,d.z);vec3 k=mix(c,b,smoothstep(0.,.32,z));k=mix(k,a,smoothstep(.2,.95,z));
    if(cl>0.&&z>.02){vec2 p=d.xy/(z+.16)*1.15+vec2(3.1,7.7);float q=n(p)*.5+n(p*2.1+5.)*.27+n(p*4.3+9.)*.15+n(p*8.7+2.)*.08;float s=smoothstep(.5,.86,q)*smoothstep(.02,.3,z)*cl;k=mix(k,mix(c,vec3(1.05),.75),s);}
    float s=max(0.,dot(d,sun));k+=g*(pow(s,7.)*.16+pow(s,90.)*.35);gl_FragColor=vec4(k,1.);
    #include <encodings_fragment>
    }`, toneMapped:false}); const o = new T.Mesh(new T.SphereGeometry(1, 32, 20), m); o.frustumCulled = false; o.renderOrder = 1000; o.userData.ao = 1; o.userData.nb = 1; o.userData.sky = 1; o.raycast = () => {}; o.name = "Sky"; o.onBeforeRender = (R, sc, cam) => { o.position.setFromMatrixPosition(cam.matrixWorld); o.scale.setScalar(Math.max(1, cam.far * 0.5)); o.updateMatrixWorld(true); o.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, o.matrixWorld); }; S.scene.add(o); return (S.cmS = o);
}
// The sky for the hour and the haze of the ground in its colour
function cmSky(S){
  if(!S || S.headless || !S.R || !S.scene || !S.sun) return; const V = dvS(S), on = !S.lite && dwRlOk() && !/^(line|xray)$/.test(V.look), o = on ? _cmDome(S) : S.cmS; if(o) o.visible = on; if(!on) return; const K = CM_SKY[V.tm] || CM_SKY.noon, u = o.material.uniforms, lin = (q, c) => q.value.set(c).convertSRGBToLinear();
  lin(u.a, K[0]); lin(u.b, K[1]); lin(u.c, K[2]); lin(u.g, K[3]); u.cl.value = K[4]; u.sun.value.copy(S.sun.position).sub(S.sun.target.position).normalize(); S.scene.background = new THREE.Color(K[2]).convertSRGBToLinear();
  // haze is laid over the finished picture (three r149 mixes it in after the curve), so it takes the sky's colour as it is seen
  const f = S.scene.fog || V.fog; if(f) f.color.set(K[2]);
}
const _cmLight0 = dvLight; dvLight = window.dvLight = function(S){ _cmLight0(S); try{ cmSky(S); }catch(e){ console.warn("sky", e); } };
// The plain ground round a building: dry earth, uneven on a large and a small scale; the unevenness ends where a point of the screen covers more of it
DW_FX_ADD.earth = {on:m => !!(m.isMeshStandardMaterial && m.userData && m.userData.earth), go(sh){
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 gkEw;").replace("#include <begin_vertex>", "#include <begin_vertex>\ngkEw = ( modelMatrix * vec4( position, 1.0 ) ).xyz;");
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 gkEw; float gkH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float gkN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( gkH( i ), gkH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( gkH( i + vec2( 0.0, 1.0 ) ), gkH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`)
    .replace("#include <map_fragment>", `#include <map_fragment>
{ vec2 p = gkEw.xy; float w = max( length( dFdx( p ) ), length( dFdy( p ) ) ); float a = ( gkN( p * 0.11 ) - 0.5 ) * 0.16 + ( gkN( p * 0.37 + 9.0 ) - 0.5 ) * 0.1 * ( 1.0 - smoothstep( 0.5, 1.4, w ) ) + ( gkN( p * 2.3 ) - 0.5 ) * 0.08 * ( 1.0 - smoothstep( 0.08, 0.22, w ) ) + ( gkN( p * 11.0 ) - 0.5 ) * 0.09 * ( 1.0 - smoothstep( 0.016, 0.045, w ) ); diffuseColor.rgb *= 1.0 + a * vec3( 1.0, 1.04, 1.14 ); }`); }};
const _cmFin0 = dwRlFinish; dwRlFinish = function(S, R, o){ const r = _cmFin0(S, R, o); try{ if(S && S.root && S.R && !S.headless && !S.lite && dwRlOk()) S.root.children.forEach(x => { const m = x.isMesh && x.geometry && x.geometry.type === "PlaneGeometry" && !x.userData.ao && !x.userData.own && x.material; if(m && m.isMeshStandardMaterial && !m.map && m.userData.hex === "b9b8b3" && !m.userData.earth){ const k = x.material = dwFxPatch(m.clone()); k.color.set(CM_GROUND).convertSRGBToLinear(); k.userData = Object.assign({}, m.userData, {earth:1}); k.roughness = 1; } }); }catch(e){ console.warn("ground", e); } return r; };
