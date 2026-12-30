// Girêk — ELV Drawings (v371) · what one frame of the 3D view costs a phone
// ═══════════════════════════════════════════════════════════════════════════
//  The realistic view stuttered on a phone, with one floor as with a whole
//  building. Measured part by part, half of every frame went into asking the
//  sky's picture what each point of a wall reflects, four times per point, and
//  an eighth into sixteen looks at the shadow of the sun per point. Neither
//  shows on a painted wall or a carpet. So:
//   · the sky's light on a surface comes from nine numbers worked out once
//     (spherical harmonics); only what shines still looks at the picture;
//   · a point turned away from the sun asks for no shadow, and one whose
//     surroundings are all lit or all dark takes ten looks, not sixteen: the
//     soft edges are where they were;
//   · the phone's speed is remembered, so the next opening starts at the
//     sharpness it can turn smoothly, not at the full one;
//   · the picture's size is not made anew at every touch.
// ═══════════════════════════════════════════════════════════════════════════
// ── The sky in nine numbers ─────────────────────────────────────────────────
// The same dome and lamps dwRlEnv draws (72), seen from the middle.
const DW_FX_LAMP = [[-16, -27, 30, 16, 16, 9], [30, -8, 14, 5, 18, 4], [8, 30, 16, 14, 7, 3], [-30, 10, 12, 4, 16, 3]];
function dwFxSkyAt(x, y, z, L){
  const T = THREE, C = dwFxSkyAt.c || (dwFxSkyAt.c = ["#A9BEDA", "#F3F2EC", "#8D8A84"].map(h => { const c = new T.Color(h); c.convertSRGBToLinear(); return [c.r, c.g, c.b]; }));
  for(const l of L){ const t = (l.n[0] * l.p[0] + l.n[1] * l.p[1] + l.n[2] * l.p[2]) / (l.n[0] * x + l.n[1] * y + l.n[2] * z); if(!(t > 0)) continue; const q = [x * t - l.p[0], y * t - l.p[1], z * t - l.p[2]], a = q[0] * l.u[0] + q[1] * l.u[1] + q[2] * l.u[2], b = q[0] * l.v[0] + q[1] * l.v[1] + q[2] * l.v[2]; if(Math.abs(a) <= l.w / 2 && Math.abs(b) <= l.h / 2) return [l.k, l.k * 0.97, l.k * 0.9]; }
  const mix = (a, b, t, s) => [0, 1, 2].map(i => (a[i] + (b[i] - a[i]) * t) * s);
  return z >= 0 ? mix(C[1], C[0], Math.pow(z, 0.55), 1.05 + 0.35 * z) : mix(C[1], C[2], Math.min(1, -z * 5), 0.8);
}
let _dwFxSh = null;
function dwFxSh(){
  if(_dwFxSh) return _dwFxSh;
  const T = THREE, up = new T.Vector3(0, 1, 0), L = DW_FX_LAMP.map(([x, y, z, w, h, k]) => { const p = new T.Vector3(x, y, z), n = p.clone().negate().normalize(), u = new T.Vector3().crossVectors(up, n).normalize(), v = new T.Vector3().crossVectors(n, u); return {p:p.toArray(), n:n.toArray(), u:u.toArray(), v:v.toArray(), w, h, k}; });
  const S = Array.from({length:9}, () => [0, 0, 0]), N = 12000;
  for(let i = 0; i < N; i++){
    const z = 1 - (2 * i + 1) / N, r = Math.sqrt(1 - z * z), a = i * 2.399963229728653, x = r * Math.cos(a), y = r * Math.sin(a), c = dwFxSkyAt(x, y, z, L);
    const Y = [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)];
    for(let k = 0; k < 9; k++) for(let j = 0; j < 3; j++) S[k][j] += c[j] * Y[k] * 4 * Math.PI / N;
  }
  const B = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274];
  return (_dwFxSh = {value:S.map((s, k) => new T.Vector3(s[0] * B[k], s[1] * B[k], s[2] * B[k]))});
}
// ── The shaders ─────────────────────────────────────────────────────────────
const _dwFxEnvGL = `
#if defined( USE_ENVMAP )
	uniform vec3 dwSh[ 9 ];
	// g: how far the light is spread (three's own blur, 0.58 rad at full roughness)
	vec3 dwSky( const in vec3 n, const in float a, const in float b ) {
		vec3 q = dwSh[ 0 ] + a * ( dwSh[ 1 ] * n.y + dwSh[ 2 ] * n.z + dwSh[ 3 ] * n.x );
		q += b * ( dwSh[ 4 ] * ( n.x * n.y ) + dwSh[ 5 ] * ( n.y * n.z ) + dwSh[ 6 ] * ( 3.0 * n.z * n.z - 1.0 ) + dwSh[ 7 ] * ( n.x * n.z ) + dwSh[ 8 ] * ( n.x * n.x - n.y * n.y ) );
		return max( q, vec3( 0.0 ) );
	}
	vec3 getIBLIrradiance( const in vec3 normal ) {
		return PI * envMapIntensity * dwSky( inverseTransformDirection( normal, viewMatrix ), 0.713, 0.362 );
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		vec3 r = reflect( - viewDir, normal );
		r = inverseTransformDirection( normalize( mix( r, normal, roughness * roughness ) ), viewMatrix );
		if ( roughness > 0.69 ) return envMapIntensity * dwSky( r, 0.75, 0.42 );      // nothing of the picture can be told apart from here on
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		return envMapIntensity * bilinearCubeUV( envMap, r, floor( mip + 0.5 ) );
	}
#endif
`;
const _dwFxShadowGL = `
#ifdef USE_SHADOWMAP
	// three's soft shadow (PCFSoftShadowMap), sixteen looks only where an edge runs
	float dwShadow( const in float ndl, sampler2D sm, const in vec2 size, const in float bias, const in float radius, const in vec4 co ) {
		if ( ndl <= 0.0 ) return 1.0;
		vec3 p = co.xyz / co.w; p.z += bias;
		if ( p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0 ) return 1.0;
		vec2 d = 1.0 / size, uv = p.xy, f = fract( uv * size + 0.5 ); uv -= f * d;
		#define dwT( x, y ) texture2DCompare( sm, uv + vec2( float( x ), float( y ) ) * d, p.z )
		float a = dwT( -1, -1 ), b = dwT( 2, 2 ), c = dwT( 2, -1 ), h = dwT( -1, 2 ), m = dwT( 0, 0 ), n = dwT( 1, 1 ), t0 = dwT( 0, -1 ), t1 = dwT( 1, 2 ), t2 = dwT( -1, 1 ), t3 = dwT( 2, 0 );
		float s = a + b + c + h + m + n + t0 + t1 + t2 + t3;
		if ( s < 0.5 ) return 0.0;
		if ( s > 9.5 ) return 1.0;
		return ( m + n + dwT( 1, 0 ) + dwT( 0, 1 ) + mix( dwT( -1, 0 ), t3, f.x ) + mix( t2, dwT( 2, 1 ), f.x ) + mix( t0, dwT( 0, 2 ), f.y ) + mix( dwT( 1, -1 ), t1, f.y ) + mix( mix( a, c, f.x ), mix( h, b, f.x ), f.y ) ) * ( 1.0 / 9.0 );
	}
#endif
`;
// Parts other modules add to the shader: name -> {on(m), key, go(sh, m)}
const DW_FX_ADD = {};
function _dwFxGo(sh){
  const m = this, inc = n => "#include <" + n + ">", F = THREE.ShaderChunk; if(_dwFxLm.has(m)) _dvLmPatch(sh);      // the lamps of the walk (93) stand in the same place of the shader
  sh.fragmentShader = sh.fragmentShader.replace(inc("shadowmap_pars_fragment"), inc("shadowmap_pars_fragment") + _dwFxShadowGL)
    .replace(inc("lights_fragment_begin"), F.lights_fragment_begin.replace("getShadow( directionalShadowMap[ i ],", "dwShadow( dot( geometry.normal, directLight.direction ), directionalShadowMap[ i ],"));
  if(m.isMeshStandardMaterial){ sh.uniforms.dwSh = dwFxSh(); sh.fragmentShader = sh.fragmentShader.replace(inc("envmap_physical_pars_fragment"), _dwFxEnvGL); }
  for(const k in DW_FX_ADD){ const a = DW_FX_ADD[k]; if(a.on(m)) a.go(sh, m); }
}
const _dwFxLm = new WeakSet();
dvLampMat = window.dvLampMat = function(m){ if(!m || !m.isMeshStandardMaterial || _dwFxLm.has(m) || !(m.userData.ceil || _dw3 && _dw3.walk)) return; if(m.userData.ceil || /^Ceiling/.test(m.name || "")) m.defines = Object.assign({}, m.defines, {DV_CEIL:1}); _dwFxLm.add(m); dwFxPatch(m); m.needsUpdate = true; };
function _dwFxKey(){ return "dwfx" + (this.isMeshStandardMaterial ? "s" : "l") + (_dwFxLm.has(this) ? "w" : "") + Object.keys(DW_FX_ADD).map(k => DW_FX_ADD[k].on(this) ? k + (DW_FX_ADD[k].key ? DW_FX_ADD[k].key(this) : "") : "").join(); }
function dwFxPatch(m){
  if(!m || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial) || m.onBeforeCompile === _dwFxGo) return m;
  m.onBeforeCompile = _dwFxGo; m.customProgramCacheKey = _dwFxKey; return m;
}
const _dwFxConv0 = _dwRlConv;
_dwRlConv = function(mt, C){
  const m = dwFxPatch(_dwFxConv0(mt, C));
  if(m && m.transparent && m.side === THREE.DoubleSide && !m.isMeshStandardMaterial) m.forceSinglePass = true;      // a flat sheet of one colour looks the same drawn once
  return m;
};

// The plain view (Realistic off) has the same sun: the same cheaper shadow
const _dwFxMerge0 = dwRlMerge;
dwRlMerge = function(root, conv, keep){ const r = _dwFxMerge0(root, conv, keep); r.forEach(m => { if(m.material && !Array.isArray(m.material)) dwFxPatch(m.material); }); return r; };

// ── When a frame is drawn, and how sharp ────────────────────────────────────
// In motion the picture is as sharp as this phone turns smoothly: 1 is the full
// sharpness. What was found is kept on the phone, by the weight of the model,
// so the next opening starts there.
const DW_FR = {slow:25, aim:18, hold:520, min:0.42, low:0.8};
function _dwFrRead(){ try{ const o = JSON.parse(localStorage.getItem("dw3_fr") || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }catch(e){ return {}; } }
function _dwFrKey(S){ return (S.lite ? "l" : "r") + Math.round(Math.log2(Math.max(1000, S.frN || 1000))); }
function dwFrStart(S){
  S.frN = dwRlCount(S.root); const o = _dwFrRead(), k = _dwFrKey(S), n = Number(k.slice(1)), L = Object.keys(o).filter(x => x[0] === k[0] && Number(o[x]) > 0).sort((a, b) => Math.abs(a.slice(1) - n) - Math.abs(b.slice(1) - n));
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer:coarse)").matches;
  const V = dvS(S); if(!V.pace && Number(o.ao) > 0 && S.frN >= o.ao * 0.9) V.pace = {off:true};
  S.rlQ = L.length ? Math.max(DW_FR.min, Math.min(1, Number(o[L[0]]))) : coarse ? 0.72 : 1; S.frK = k; S.frT = []; S.frOk = 0;
}
function dwFrKeep(S){ if(!S || !S.frK || !S.frSet) return; const o = _dwFrRead(); o[S.frK] = Math.round(S.rlQ * 100) / 100; try{ localStorage.setItem("dw3_fr", JSON.stringify(o)); }catch(e){} S.frSet = false; }
// The time from one moving frame to the next tells what this phone can do.
function dwFrTime(S, f){
  const T = S.frT || (S.frT = []); T.push(f); if(T.length < 6) return false;
  const m = T.slice().sort((a, b) => a - b)[3]; T.length = 0; S.frM = m;
  if(m > DW_FR.slow && S.rlQ > DW_FR.min){ S.rlQ = Math.max(DW_FR.min, S.rlQ * Math.max(0.6, Math.min(0.92, Math.sqrt(DW_FR.aim / m)))); S.frTop = S.rlQ * 1.02; S.frOk = 0; S.frSet = true; return true; }
  if(m <= DW_FR.aim) S.frOk++; else S.frOk = 0;
  return false;
}
const _dwFrDraw = S => { S.R.render(S.scene, S.cam); };
_dw3Need = function(){
  const S = _dw3; if(!S || S.need || !S.R || S.walk && S.walk.raf) return;      // a walk in progress draws every frame itself (92)
  const now = () => typeof performance !== "undefined" ? performance.now() : Date.now();
  if(S.rlQ == null || S.frR !== S.root){ if(S.root && S.R){ const q = S.rlQ, k = S.frK; S.frR = S.root; dwFrStart(S); if(q != null && k === S.frK) S.rlQ = q; } }
  S.need = true; S.rlC = !!S.rlE && now() - S.rlE < 10;            // asked for again at once: the frames follow each other
  requestAnimationFrame(() => {
    if(_dw3 !== S) return; S.need = false; if(S.walk && S.walk.raf) return;
    const t = now(), on = !S.walk && (dvMoving(S) || !!S.frW && t - S.frW < 200); if(on && !S.frSt) S.frU = t;
    const mv = !S.walk && !S.frSt && S.frU && t - S.frU < DW_FR.hold; S.frSt = false;
    if(on && S.rlC && S.rlT && t - S.rlT < 250) dwFrTime(S, t - S.rlT);
    S.rlT = on ? t : 0;
    const full = DW_RL_PR(), want = S.walk ? full * (S.wkQ || 1) : mv ? Math.min(full, Math.max(DW_FR.low, full * (S.rlQ || 1))) : full;
    if(Math.abs(S.R.getPixelRatio() - want) > 0.03) S.R.setPixelRatio(want);
    S.still = !mv; _dwFrDraw(S); S.rlE = now();
    clearTimeout(S.rlS); S.rlS = setTimeout(() => _dwFrRest(S, want < full && !S.walk ? 0 : 1), mv ? DW_FR.hold + 30 : 180);
  });
};
// What is done only at rest: each step (S, ms) answers 0 nothing, 1 changed, 2 not finished
const DW_FR_REST = [];
function dwFrSteps(S, ms){ let r = 0; for(const f of DW_FR_REST){ try{ r = Math.max(r, f(S, ms) || 0); }catch(e){ console.warn("3d at rest", e); } } return r; }
if(typeof dwInLod === "function") DW_FR_REST.push(dwInLod);
// The whole still picture at once, for a file or a film
function dwFxStill(S){ if(!S || !S.R) return; for(let i = 0; i < 40 && dwFrSteps(S, 200) > 1; i++); S.still = true; _dwFrDraw(S); }
// The hand is off the picture: the sharp frame, then the near things in full.
function _dwFrRest(S, step){
  if(_dw3 !== S || !S.R) return;
  if(S.walk && S.walk.raf) return;
  if(dvMoving(S)){ S.rlS = setTimeout(() => _dwFrRest(S, step), 300); return; }
  if(S.frOk >= 4 && S.rlQ < 1 && !(S.frTop && S.rlQ * 1.12 > S.frTop)){ S.rlQ = Math.min(1, S.rlQ * 1.12); S.frSet = true; } S.frOk = 0; dwFrKeep(S);
  if(step < 1){ S.frSt = true; _dw3Need(); return; }
  const r = dwFrSteps(S, 12); if(r) S.frLod = true;
  if(r || S.frLod){ S.frSt = true; if(r < 2){ S.frLod = false; _dw3Need(); } else S.rlS = setTimeout(() => _dwFrRest(S, 1), 30); }
}
const _dwFrWheel0 = _dw3Wheel;
_dw3Wheel = function(ev){ if(_dw3) _dw3.frW = typeof performance !== "undefined" ? performance.now() : Date.now(); return _dwFrWheel0(ev); };

// ── The soft shade in the corners (93), at a sixth of its price ─────────────
// It read the whole picture's depth fifty times for every point of the screen. Now the depth is drawn in half
// the size, the shade carries its own depth with it, is smoothed in that size, and is laid over the picture
// with one look per point. The lines and the white look go on as they were: they need the full size.
function _dwFrShade(S){
  const V = dvS(S), T = THREE; if(V.frFx) return V.frFx; const F = _dvFx(S), u = Object.assign({}, F.u, {hp:{value:new T.Vector2()}}), mk = (fs, o) => new T.ShaderMaterial(Object.assign({uniforms:u, vertexShader:_DV_VS, fragmentShader:fs, depthTest:false, depthWrite:false, toneMapped:false}, o));
  const pk = "vec3 pk(float z){float q=clamp(z/far,0.,.9999);vec3 e=fract(q*vec3(1.,255.,65025.));e.xy-=e.yz/255.;return e;}float up(vec3 e){return dot(e,vec3(1.,1./255.,1./65025.))*far;}";
  const ao = mk(_DV_POS + "uniform vec2 pr;uniform float rad,far;" + pk + `float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){float d0=texture2D(tD,v).x;if(d0>.99999){gl_FragColor=vec4(1.,pk(far));return;}vec3 p=P(v);float fd=smoothstep(far,far*.55,-p.z);if(fd<=0.){gl_FragColor=vec4(1.,pk(-p.z));return;}vec3 n=normalize(N(v));float a=h(gl_FragCoord.xy)*6.2831,s=0.;vec2 r=rad*pr*.5/max(.05,-p.z);r=min(r,vec2(.18));
    for(int i=0;i<14;i++){float t=(float(i)+.5)/14.;float g=a+float(i)*2.39996;vec2 q=v+vec2(cos(g),sin(g))*r*t;vec3 e=P(q)-p;float l=length(e);s+=max(0.,dot(n,e/max(l,.0001))-.06)*smoothstep(1.,0.,l/(rad*1.6));}
    gl_FragColor=vec4(1.-min(1.,s/14.*2.1)*fd,pk(-p.z));}`);
  const bl = mk("uniform highp sampler2D tA;uniform vec2 hp;uniform float far;varying vec2 v;" + pk + `void main(){vec4 c=texture2D(tA,v);float z=up(c.yzw),s=c.x,w=1.,k=1./(.02*z+.03);for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){if(x==0&&y==0)continue;vec4 q=texture2D(tA,v+vec2(float(x),float(y))*hp);float g=max(0.,1.-abs(up(q.yzw)-z)*k);s+=q.x*g;w+=g;}gl_FragColor=vec4(vec3(s/w),1.);}`);
  const mul = mk("uniform sampler2D tA;uniform float k;varying vec2 v;void main(){gl_FragColor=vec4(vec3(mix(1.,texture2D(tA,v).x,k)),1.);}", {blending:T.MultiplyBlending, transparent:true});
  return (V.frFx = {u, ao, bl, mul, F, t:[]});
}
// The targets for one size of the picture; two are kept: in motion and at rest
function _dwFrTarget(X, w, h){
  const T = THREE; let t = X.t.find(q => q.w === w && q.h === h); if(t){ t.n = ++X.n; return t; } X.n = (X.n || 0) + 1; if(X.t.length > 1){ X.t.sort((a, b) => b.n - a.n); _dwFrDrop(X.t.pop()); }
  const g = new T.WebGLRenderTarget(w, h, {minFilter:T.NearestFilter, magFilter:T.NearestFilter}); g.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); t = {w, h, n:X.n, g, a:new T.WebGLRenderTarget(w, h, {minFilter:T.NearestFilter, magFilter:T.NearestFilter, depthBuffer:false}), b:new T.WebGLRenderTarget(w, h, {depthBuffer:false})}; X.t.push(t); return t;
}
function _dwFrDrop(t){ t.g.depthTexture.dispose(); t.g.dispose(); t.a.dispose(); t.b.dispose(); }
const _dwFrFree0 = _dvFxFree; _dvFxFree = function(S){ const V = dvS(S), X = V.frFx; if(X){ X.t.forEach(_dwFrDrop); X.ao.dispose(); X.bl.dispose(); X.mul.dispose(); V.frFx = null; } _dwFrFree0(S); };
const _dwFrPost0 = dvPost;
dvPost = function(S, draw){
  const V = dvS(S), R = S.R; if(V.look === "line" || V.look === "white" || V.look === "xray" || S.lite || V.noAo) return _dwFrPost0(S, draw); const fine = dvFine(S); if(!(fine > 0)) return; const T = THREE;
  try{
    const X = _dwFrShade(S), F = X.F, u = X.u, sz = R.getDrawingBufferSize(new T.Vector2()), w = Math.ceil(sz.x / 2), h = Math.ceil(sz.y / 2), t = _dwFrTarget(X, w, h), t0 = performance.now(), hid = [], bg = S.scene.background, fog = S.scene.fog, sh = R.shadowMap.needsUpdate, au = R.autoClear, cc = new T.Color(), ca = R.getClearAlpha(); R.getClearColor(cc);
    S.scene.traverseVisible(o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; if(o.isSprite || o.isLine || (o.isMesh && (!m || o.userData.ao || o.userData.cap || o.userData.top || m.userData.cw || (m.transparent && !o.userData.keep)))) hid.push(o); }); hid.forEach(o => { o.visible = false; });
    F.nm.side = V.pl ? T.DoubleSide : T.FrontSide; F.nm.clippingPlanes = V.pl ? [V.pl] : null; S.scene.overrideMaterial = F.nm; S.scene.background = null; S.scene.fog = null; R.shadowMap.needsUpdate = false; R.setRenderTarget(t.g); R.setClearColor(0x8080FF, 1); R.clear(); draw(S.scene, S.cam);
    S.scene.overrideMaterial = null; S.scene.background = bg; S.scene.fog = fog; hid.forEach(o => { o.visible = true; });
    const out = (m, to) => { R.setRenderTarget(to || null); if(to) R.clear(); F.q.material = m; draw(F.sc, F.cam); }; u.tN.value = t.g.texture; u.tD.value = t.g.depthTexture; u.iP.value.copy(S.cam.projectionMatrixInverse); u.px.value.set(1 / w, 1 / h); u.hp.value.set(1 / w, 1 / h); u.pr.value.set(S.cam.projectionMatrix.elements[0], S.cam.projectionMatrix.elements[5]);
    u.rad.value = S.walk ? 0.55 : Math.max(0.5, Math.min(1.6, S.rad / 26)); u.far.value = S.walk ? 24 : S.cam.position.distanceTo(S.tgt) + S.size * 1.6; u.k.value = 0.8 * fine; u.tA.value = null; R.setClearColor(0xffffff, 1); out(X.ao, t.a); u.tA.value = t.a.texture; out(X.bl, t.b); u.tA.value = t.b.texture; R.autoClear = false; out(X.mul);
    R.autoClear = au; R.setClearColor(cc, ca); R.shadowMap.needsUpdate = sh; if(V.aoN == null){ const b = new Uint8Array(4), g = R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); V.aoN = performance.now() - t0; if(V.aoN > 900) V.noAo = true; }
  }catch(e){ console.warn("3d fine frame", e); V.noAo = true; S.scene.overrideMaterial = null; try{ R.setRenderTarget(null); R.autoClear = true; }catch(x){} }
};
// A phone that could not keep the shade while it moves is asked again only by a lighter model
const _dwFrPace0 = dvPace;
dvPace = window.dvPace = function(P, gap){ const was = !!P.off, r = _dwFrPace0(P, gap), S = _dw3; if(!was && P.off && S && S.frN && !S.walk && dvS(S).pace === P) try{ const o = _dwFrRead(); o.ao = Math.min(Number(o.ao) || Infinity, S.frN); localStorage.setItem("dw3_fr", JSON.stringify(o)); }catch(e){} return r; };
