// Pinceau de la terre ferme (WebGL2). Les images sont peintes par le code (betes.js, decor.js) ;
// ici on les pose, du fond vers l'avant, avec ombres portées, brume, vent et lumière de nuit.
const { min, max, round, sqrt } = Math;
const MAXS = 90000, MAXI = 180000, MOTS = 9; // 9 mots de 4 octets par sommet
export const PAGES = 12; // textures d'images disponibles en même temps

export const rgb = h => { const n = parseInt(h.slice(1), 16); return (n & 255) << 16 | (n & 0xff00) | n >> 16; }; // #rrvvbb -> mot prêt pour la carte graphique
export const BLANC = 0xffffff;
const vec = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

const VERT = `#version 300 es
layout(location=0) in vec2 a_pos; layout(location=1) in vec2 a_uv; layout(location=2) in vec4 a_t; layout(location=3) in vec4 a_c;
layout(location=4) in vec4 a_a; layout(location=5) in vec4 a_b; layout(location=6) in vec4 a_code;
uniform vec2 u_ecran; out vec2 v_uv; out vec4 v_t, v_c, v_a, v_b; flat out ivec2 v_code; out vec2 v_fx;
void main(){ v_uv=a_uv; v_t=a_t; v_c=a_c; v_a=a_a; v_b=a_b; v_code=ivec2(a_code.xy+.5); v_fx=a_code.zw/255.;
 vec2 p=a_pos/u_ecran*2.-1.; gl_Position=vec4(p.x,-p.y,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float; precision highp int;
in vec2 v_uv; in vec4 v_t, v_c, v_a, v_b; flat in ivec2 v_code; in vec2 v_fx;
uniform sampler2D u_tex[${PAGES}]; uniform vec3 u_brume, u_jour; uniform float u_ombre; out vec4 o;
vec4 lire(int i, vec2 uv){ vec2 x=dFdx(uv)*.72, y=dFdy(uv)*.72;
${Array.from({ length: PAGES }, (_, i) => ` if(i==${i}) return textureGrad(u_tex[${i}],uv,x,y);`).join('\n')}
 return vec4(0.); }
float bord(float d, float w){ return clamp(.5-d/w,0.,1.); }

// Œil vivant : regard, paupières, pupille. v_a = regard x, regard y, paupière haute, paupière basse ; v_b = inclinaison, pupille, étourdi
vec4 oeil(vec2 p){
 float w=max(fwidth(p.x),fwidth(p.y))*1.2, r=length(p); vec3 peau=v_t.rgb, encre=peau*.24*vec3(.95,.8,1.15)+vec3(.015,.0,.03);
 vec3 col=mix(vec3(.74,.79,.93),vec3(1.),smoothstep(-.95,-.1,p.y+p.x*.12));
 vec2 q=p-v_a.xy*vec2(.40,.36); float ri=.62, d=length(q)/ri, pu=.34+.34*(v_b.y*.5+.5);
 vec3 ir=mix(v_c.rgb*.38,min(v_c.rgb*1.28+.1,vec3(1.)),smoothstep(-.75,.95,q.y/ri)); ir=mix(ir,v_c.rgb*.22,smoothstep(.78,1.,d));
 ir+=.22*smoothstep(.34,.0,length(q/ri-vec2(.1,.62)));
 ir=mix(vec3(.05,.035,.1),ir,smoothstep(pu-.07,pu+.05,d)); col=mix(col,ir,bord((d-1.)*ri,w*1.3));
 col=mix(col,vec3(1.),bord(length((q-vec2(-.2,-.25))*vec2(1.,1.08))-.17,w)); col=mix(col,vec3(1.),.85*bord(length(q-vec2(.22,.2))-.075,w));
 float x2=p.x*p.x, h=v_a.z*.5+.5, b=v_a.w*.5+.5, yh=mix(-1.25,.5,h)+v_b.x*p.x*.75*(1.-h*h)+mix(.42,-.42,h)*x2, yb=mix(1.3,-.42,b)+.62*b*x2-.2*(1.-b)*x2; yb=mix(yb,min(yb,yh),smoothstep(.86,.97,h));
 if(v_b.z>.5){ vec2 k=abs(p); col=mix(vec3(1.),encre,max(bord(abs(p.x-p.y)*.707-.1,w),bord(abs(p.x+p.y)*.707-.1,w))*step(max(k.x,k.y),.56)); yh=-2.; yb=2.; }
 float ch=bord(p.y-yh,w), cb=bord(yb-p.y,w); float c=max(ch,cb);
 vec3 pp=peau*mix(1.06,.86,smoothstep(-.6,.9,p.y)); col=mix(col,pp,c);
 float trait=max(bord(abs(p.y-yh)-.085*step(.06,h),w),bord(abs(p.y-yb)-.075,w)*step(.12,b)); col=mix(col,encre,trait);
 float cerne=smoothstep(.86-w,.86+w,r); col=mix(col,mix(encre,peau*.62,c*.72),cerne);
 return vec4(col,1.)*bord(r-1.+w*.5,w); }

// Bouche : v_a = ouverture, sourire, dents (1 crocs, 0,5 un peu de tout, -1 molaires), langue
vec4 bouche(vec2 p){
 float w=max(fwidth(p.x),fwidth(p.y))*1.2, ou=max(v_a.x,0.), s=v_a.y, x2=min(p.x*p.x,1.); vec3 encre=v_t.rgb;
 float y0=s*(.24-.5*x2), a=sqrt(max(0.,1.-x2)), hu=y0-ou*.18*a, hb=y0+ou*(.6+.1*s)*a, dans=min(p.y-hu,hb-p.y), larg=.95-abs(p.x);
 float t=.085; vec4 res=vec4(0.);
 float trait=bord(abs(p.y-y0)-t*(.75+.25*a),w)*bord(-larg,w)*(1.-smoothstep(.0,.12,ou));
 float plein=bord(-min(dans,larg*2.)-t,w)*smoothstep(.0,.1,ou);
 vec3 col=encre; vec3 fond=mix(vec3(.36,.05,.13),vec3(.6,.11,.19),clamp((p.y-hu)/max(.05,hb-hu),0.,1.));
 float in_=bord(-min(dans,larg*2.),w); col=mix(col,fond,in_);
 vec2 l=(p-vec2(.08,hb-.16*ou))/vec2(.56,.42*ou+.05); col=mix(col,mix(vec3(1.,.5,.52),vec3(1.,.68,.66),smoothstep(.2,-.6,l.y)),in_*bord((length(l)-1.)*.4,w)*step(.0,v_a.w));
 float dn=max(v_a.z,0.), mo=max(-v_a.z,0.); if(dn>.02&&ou<.14){ vec2 cr=(p-vec2(.34,y0+.03))/(.55+.45*dn); float tri=max(abs(cr.x)*1.9+cr.y-.3,-cr.y); res=max(res,vec4(encre,1.)*bord(tri-.09,w)); float tq=bord(tri,w); res=mix(res,vec4(1.,.985,.93,1.),tq); }
 if(dn>.02){ float k=abs(fract(p.x*2.6+.5)-.5)*2., hd=hu+dn*(.16+.34*(1.-k))*min(1.,ou*2.4)*a, hc=hb-dn*(.10+.22*k)*min(1.,ou*2.4)*a; col=mix(col,vec3(1.,.985,.93),in_*max(bord(p.y-hd,w),bord(hc-p.y,w))); }
 if(mo>.02&&ou<.14){ vec2 q=abs(p-vec2(.3,y0+.17))-vec2(.2,.12); float d=max(q.x,q.y); res=max(res,vec4(encre,1.)*bord(d-.09,w)); res=mix(res,vec4(1.,.985,.93,1.),bord(d,w)*(1.-bord(abs(p.x-.3)-.03,w))); }
 if(mo>.02||dn>.02&&dn<.8){ float g=min(1.,ou*2.4)*a, d=max(p.y-hu-.3*g*(1.-dn),0.), e=max(hb-.2*g-p.y,0.), s=abs(fract(p.x*2.4)-.5); col=mix(col,vec3(1.,.985,.93)*(1.-.3*step(.45,s)),in_*max(bord(d-.001,w)*step(dn,.02),bord(e-.001,w))); }
 vec4 fin=vec4(col,1.)*max(trait,plein); return fin+res*(1.-fin.a); }

void main(){ int m=v_code.x; vec4 c; float add=v_fx.y;
 if(m==0){ c=lire(v_code.y,v_uv); if(c.a<.004) discard; c.rgb*=v_t.rgb; }
 else if(m==1) c=oeil(v_uv);
 else if(m==5) c=bouche(v_uv);
 else if(m==2){ float d=length(v_uv), f=max(0.,1.-d); f=mix(f*f*(3.-2.*f),f*f*f,v_a.x); c=vec4(v_t.rgb,1.)*f; }
 else if(m==3){ float d=length(v_uv), w=fwidth(d); c=vec4(v_t.rgb,1.)*bord(d-1.+w*.5,w); }
 else if(m==4){ float d=length(v_uv), w=fwidth(d)*1.1, e=v_a.y; float g=atan(v_uv.x,-v_uv.y)/6.28318+.5; g=fract(g+.5); // anneau de rayon v_a.x, épaisseur v_a.y, rempli jusqu'à v_a.z
  c=vec4(v_t.rgb,1.)*bord(abs(d-v_a.x)-e,w)*step(g,v_a.z*1.002); }
 else c=vec4(v_t.rgb,1.);
 if(u_ombre>.5){ o=vec4(c.a*v_t.a); return; }
 c.rgb=mix(c.rgb,v_c.rgb*c.a,m==1?0.:v_c.a); c*=v_t.a; if(add<.5) c.rgb*=u_jour; c.rgb=mix(c.rgb,u_brume*c.a,v_fx.x); o=vec4(c.rgb,c.a*(1.-add)); }`;

const PLEIN = `#version 300 es
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;

// Ciel : dégradé, soleil ou lune, étoiles
const CIEL = `#version 300 es
precision highp float; uniform vec2 u_ecran; uniform float u_dpr, u_t, u_hz, u_etoiles; uniform vec3 u_c1, u_c2, u_c3, u_astre; uniform vec4 u_pos; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){ vec2 s=vec2(gl_FragCoord.x/u_dpr,u_ecran.y-gl_FragCoord.y/u_dpr); float k=clamp(s.y/max(u_hz,1.),0.,1.);
 vec3 c=k<.6?mix(u_c1,u_c2,k/.6):mix(u_c2,u_c3,(k-.6)/.4); vec2 d=(s-u_pos.xy); float r=length(d)/u_pos.z;
 c=mix(c,u_astre,u_pos.w*exp(-r*.55)*.75); c=mix(c,mix(u_astre,vec3(1.),.55),smoothstep(1.03,.97,r));
 if(u_etoiles>0.){ vec2 g=floor(s/13.), f=fract(s/13.)-.5; float v=h(g); if(v>.86){ vec2 q=f-(vec2(h(g+3.),h(g+7.))-.5)*.6; c+=u_etoiles*(1.-k)*(v-.86)*7.*smoothstep(.11,.0,length(q))*(.6+.4*sin(u_t*2.+v*90.)); } }
 o=vec4(c+(h(gl_FragCoord.xy)-.5)/200.,1.); }`;

// Sol : herbe, terre, eau et rive peints d'après la carte de la région, ombres et nuages compris
const SOL = `#version 300 es
precision highp float; uniform vec2 u_ecran, u_monde; uniform float u_dpr, u_t, u_hz, u_h, u_f, u_d, u_vent, u_eclat; uniform vec2 u_cam;
uniform vec3 u_herbe1, u_herbe2, u_herbe3, u_terre1, u_terre2, u_eau1, u_eau2, u_rive, u_brume, u_ombreC, u_jour, u_reflet; uniform vec2 u_loin;
uniform sampler2D u_carte, u_grain, u_ombres; out vec4 o;
void main(){ vec2 s=vec2(gl_FragCoord.x/u_dpr,u_ecran.y-gl_FragCoord.y/u_dpr); float e=(s.y-u_hz)/u_h; if(e<=.02) discard;
 float d=u_f/e; vec2 w=vec2(u_cam.x+(s.x-u_ecran.x*.5)/e, u_cam.y+u_d-d);
 vec4 C=texture(u_carte,w/u_monde), a=texture(u_grain,w*.083), b=texture(u_grain,w*.0191+vec2(.31,.17)), f=texture(u_grain,w*vec2(.21,.27)+b.bb*.4);
 float net=clamp(1.-(d-9.)/38.,0.,1.);
 float v=b.b*.62+a.b*.38; vec3 h=mix(u_herbe2,u_herbe1,smoothstep(.34,.66,v)); h=mix(h,u_herbe3,clamp(C.g*1.05+(a.b-.5)*.5,0.,1.)*.85);
 h*=1.+(f.r-.5)*.42*net+(a.r-.5)*.24; h+=vec3(.05,.045,.0)*smoothstep(.62,.86,texture(u_grain,w*.0123-vec2(u_t*.011*u_vent,0.)).b)*u_eclat;
 float bruit=(a.g-.5)*.5+(f.g-.5)*.26, ch=smoothstep(.40,.60,C.r+bruit*.62); vec3 te=mix(u_terre1,u_terre2,smoothstep(.3,.7,a.b*.6+f.g*.4)); te*=1.+(f.g-.5)*.34*net+(a.g-.5)*.2;
 vec3 c=mix(h,te,ch); c*=1.-.26*(smoothstep(.2,.5,C.r+bruit*.62)-ch)*(1.-ch);
 float ea=C.b+(a.b-.5)*.09; float sable=smoothstep(.15,.27,ea+(f.g-.5)*.05); vec3 sa=u_rive*(1.+(f.g-.5)*.2*net+(a.b-.5)*.16); sa*=mix(1.,.74,smoothstep(.36,.47,ea)); c=mix(c,sa,sable);
 float vague=sin(u_t*.9+w.x*.16+w.y*.12)*.014, bo=ea+vague; float eau=smoothstep(.485,.505,bo);
 if(eau>0.){ vec2 n=(texture(u_grain,w*.11+vec2(u_t*.017,u_t*.009)).rb+texture(u_grain,w*.17-vec2(u_t*.013,-u_t*.015)).br-1.); float pr=smoothstep(.5,.92,ea); vec3 m=mix(u_eau1,u_eau2,pr); float fr=clamp((d-8.)/36.,0.,1.);
  m=mix(m,u_reflet,.24+.5*fr); m+=n.x*.13; float br=texture(u_grain,vec2(w.x*.05+n.y*.02,w.y*.34)+vec2(u_t*.02,0.)).b; m+=u_reflet*.35*smoothstep(.6,.78,br+n.x*.18)*(1.-pr*.35);
  float ec=smoothstep(.0,.022,abs(bo-.515-.006*n.x)); m=mix(vec3(1.),m,clamp(ec,.12,1.)); float ec2=smoothstep(.0,.014,abs(bo-.572-.012*sin(u_t*.7+w.y)+.02*n.y)); m=mix(mix(m,vec3(1.),.5),m,ec2); c=mix(c,m,eau); }
 float om=texture(u_ombres,gl_FragCoord.xy/(u_ecran*u_dpr)).r; c=mix(c,c*u_ombreC,om*(1.-eau*.55));
 float nu=smoothstep(.52,.68,texture(u_grain,w*.0062+vec2(u_t*.0042,.13)).b); c*=mix(vec3(1.),u_ombreC*.35+.65,nu*.55);
 c*=u_jour; c=mix(c,u_brume,1.-exp(-max(0.,d-u_loin.x)*u_loin.y)); c=mix(c,u_brume,smoothstep(30.,95.,d)); c*=1.-.12*smoothstep(u_ecran.y*.8,u_ecran.y,s.y); o=vec4(c,1.); }`;

// Dernière couche : lumière de nuit, teinte du haut et du bas, vignette
const VOILE = `#version 300 es
precision highp float; uniform sampler2D u_lum; uniform vec2 u_ecran; uniform float u_dpr, u_nuit, u_vignette; uniform vec3 u_haut, u_bas; out vec4 o;
void main(){ vec2 q=gl_FragCoord.xy/(u_ecran*u_dpr); vec3 c=mix(u_bas,u_haut,q.y); if(u_nuit>.5) c*=min(texture(u_lum,q).rgb,vec3(1.35)); vec2 p=(q-.5)*vec2(1.,q.y>.5?.5:.92); c*=1.-u_vignette*smoothstep(.28,.78,length(p)); o=vec4(c*.5,1.); }`;

let seul; // la mer et la terre ferme se partagent le même écran
export const pinceau = toile => (seul ??= creerPinceau(toile));
function creerPinceau(toile) {
  const gl = toile.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const tampon = new ArrayBuffer(MAXS * MOTS * 4), F = new Float32Array(tampon), M = new Uint32Array(tampon), IDX = new Uint32Array(MAXI);
  const code = new Uint8Array(4), codeM = new Uint32Array(code.buffer), octets = new Int8Array(8), octetsM = new Uint32Array(octets.buffer);
  let ns = 0, ni = 0, prog = {}, tex = [], vbo, ibo, vao, vide, cibles = {}, LE = 1, HE = 1, dpr = 1, passes = {}, enCours = null, w4 = 0, w5 = 0, w6 = 0, w7 = 0, w8 = 0;
  const pages = new Array(PAGES).fill(null); // toiles peintes, gardées pour les renvoyer si iOS vide la mémoire graphique

  function programme(v, f) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nom = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[nom] = gl.getUniformLocation(p, nom); }
    return { p, u };
  }
  function cible(l, h) {
    const t = gl.createTexture(), f = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, l, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t, f, l, h };
  }
  function installer() {
    prog = { lot: programme(VERT, FRAG), ciel: programme(PLEIN, CIEL), sol: programme(PLEIN, SOL), voile: programme(PLEIN, VOILE) };
    vao = gl.createVertexArray(); vide = gl.createVertexArray(); vbo = gl.createBuffer(); ibo = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    [[2, gl.FLOAT, false, 0], [2, gl.FLOAT, false, 8], [4, gl.UNSIGNED_BYTE, true, 16], [4, gl.UNSIGNED_BYTE, true, 20], [4, gl.BYTE, true, 24], [4, gl.BYTE, true, 28], [4, gl.UNSIGNED_BYTE, false, 32]]
      .forEach(([n, type, norme, dec], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norme, MOTS * 4, dec); });
    gl.bindVertexArray(null);
    tex = Array.from({ length: 16 }, (_, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return t; });
    gl.useProgram(prog.lot.p); gl.uniform1iv(prog.lot.u.u_tex, Array.from({ length: PAGES }, (_, i) => i));
    gl.useProgram(prog.sol.p); gl.uniform1i(prog.sol.u.u_carte, 13); gl.uniform1i(prog.sol.u.u_grain, 14); gl.uniform1i(prog.sol.u.u_ombres, 12);
    gl.useProgram(prog.voile.p); gl.uniform1i(prog.voile.u.u_lum, 15);
    cibles = {}; if (LE > 1) P.taille(LE, HE, dpr);
  }

  const P = {
    gl, programme, reprises: [], get tex() { return tex; }, teinte: BLANC, alpha: 1, eclair: 0, forceEclair: 0, brume: 0, add: 0, mode: 0, page: 0, sommets: 0,
    taille(l, h, r) {
      LE = l; HE = h; dpr = r; toile.width = round(l * r); toile.height = round(h * r);
      for (const k in cibles) { gl.deleteTexture(cibles[k].t); gl.deleteFramebuffer(cibles[k].f); }
      cibles = { ombres: cible(round(l * r / 2.5), round(h * r / 2.5)), lumieres: cible(round(l * r / 5), round(h * r / 5)) };
      gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, cibles.ombres.t); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, cibles.lumieres.t);
    },
    /** Envoie une toile peinte vers une page (0 à 11), 13 = carte de la région, 14 = grain du sol. */
    envoyer(i, source, { repete = false, brut = false } = {}) {
      if (i < PAGES) pages[i] = source;
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !brut); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D);
      const bord = repete ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, bord], [gl.TEXTURE_WRAP_T, bord]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    },
    debut() { ns = ni = 0; passes = {}; enCours = null; P.raz(); },
    passe(nom) { if (enCours) enCours.b = ni; enCours = passes[nom] = { a: ni, b: ni }; },
    raz() { P.teinte = BLANC; P.alpha = 1; P.eclair = 0; P.forceEclair = 0; P.brume = 0; P.add = 0; P.mode = 0; P.page = 0; w6 = w7 = 0; },
    /** Fige les réglages courants pour les sommets suivants. */
    fixer() {
      w4 = (P.teinte | max(0, min(255, round(P.alpha * 255))) << 24) >>> 0; w5 = (P.eclair | max(0, min(255, round(P.forceEclair * 255))) << 24) >>> 0;
      code[0] = P.mode; code[1] = P.page; code[2] = max(0, min(255, P.brume * 255)); code[3] = P.add ? 255 : 0; w8 = codeM[0];
    },
    params(a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0) { let i = 0; for (const v of [a, b, c, d, e, f, g, h]) octets[i++] = max(-127, min(127, v * 127)); w6 = octetsM[0]; w7 = octetsM[1]; },
    eau: 1e9, fond: 1, // sous cette ligne de l'écran, ce qu'on dessine s'efface : c'est dans l'eau
    s(x, y, u, v) { const k = ns * MOTS; F[k] = x; F[k + 1] = y; F[k + 2] = u; F[k + 3] = v; M[k + 4] = y > P.eau ? ((w4 & 0xffffff) | (w4 >>> 24) * max(0, 1 - (y - P.eau) / P.fond) << 24) >>> 0 : w4; M[k + 5] = w5; M[k + 6] = w6; M[k + 7] = w7; M[k + 8] = w8; return ns++; },
    tri(a, b, c) { IDX[ni++] = a; IDX[ni++] = b; IDX[ni++] = c; },
    place: n => ns + n < MAXS && ni + n * 6 < MAXI,
    /** Quadrilatère quelconque : haut-gauche, haut-droite, bas-droite, bas-gauche. */
    quad(x0, y0, x1, y1, x2, y2, x3, y3, u0, v0, u1, v1) {
      if (ns + 4 > MAXS || ni + 6 > MAXI) return;
      const a = P.s(x0, y0, u0, v0), b = P.s(x1, y1, u1, v0), c = P.s(x2, y2, u1, v1), d = P.s(x3, y3, u0, v1);
      IDX[ni++] = a; IDX[ni++] = b; IDX[ni++] = c; IDX[ni++] = a; IDX[ni++] = c; IDX[ni++] = d;
    },
    rect(x, y, l, h, u0 = -1, v0 = -1, u1 = 1, v1 = 1) { P.quad(x, y, x + l, y, x + l, y + h, x, y + h, u0, v0, u1, v1); },
    /** Bande souple le long d'une ligne de points [x, y, demi-largeur, ...]. */
    ruban(pts, n, g, inverse = false) {
      if (!P.place(n * 2)) return;
      let pa = 0, pb = 0;
      for (let i = 0; i < n; i++) {
        const k = i * 3, a = max(0, i - 1) * 3, b = min(n - 1, i + 1) * 3; let dx = pts[b] - pts[a], dy = pts[b + 1] - pts[a + 1]; const l = sqrt(dx * dx + dy * dy) || 1; dx /= l; dy /= l;
        const w = pts[k + 2], v = g.v0 + (g.v1 - g.v0) * i / (n - 1), qa = P.s(pts[k] + dy * w, pts[k + 1] - dx * w, inverse ? g.u1 : g.u0, v), qb = P.s(pts[k] - dy * w, pts[k + 1] + dx * w, inverse ? g.u0 : g.u1, v);
        if (i) { P.tri(pa, pb, qb); P.tri(pa, qb, qa); }
        pa = qa; pb = qb;
      }
    },
    /** Dessine tout ce qui a été posé depuis debut(). cam = {x, y, s, hz, h, d}, amb = ambiance de la région. */
    fin(cam, amb, t) {
      if (enCours) enCours.b = ni;
      P.sommets = ns;
      if (gl.isContextLost()) return;
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, M.subarray(0, ns * MOTS), gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IDX.subarray(0, ni), gl.DYNAMIC_DRAW);
      const lot = (nom, ombre = 0) => {
        const q = passes[nom]; if (!q || q.b === q.a) return;
        gl.useProgram(prog.lot.p); gl.bindVertexArray(vao); gl.uniform2f(prog.lot.u.u_ecran, LE, HE); gl.uniform3fv(prog.lot.u.u_brume, amb._brume); gl.uniform3fv(prog.lot.u.u_jour, amb._jour); gl.uniform1f(prog.lot.u.u_ombre, ombre);
        gl.drawElements(gl.TRIANGLES, q.b - q.a, gl.UNSIGNED_INT, q.a * 4);
      };
      const plein = (p, regler) => { gl.useProgram(p.p); gl.bindVertexArray(vide); gl.uniform2f(p.u.u_ecran, LE, HE); gl.uniform1f(p.u.u_dpr, toile.width / LE); regler(p.u); gl.drawArrays(gl.TRIANGLES, 0, 3); };
      gl.enable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, cibles.ombres.f); gl.viewport(0, 0, cibles.ombres.l, cibles.ombres.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, tex[12]); lot('ombres', 1); gl.blendEquation(gl.FUNC_ADD);
      if (amb.nuit) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, cibles.lumieres.f); gl.viewport(0, 0, cibles.lumieres.l, cibles.lumieres.h); gl.clearColor(...amb._nuit, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, tex[15]); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); lot('lumieres'); gl.bindTexture(gl.TEXTURE_2D, cibles.lumieres.t);
      }
      gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, cibles.ombres.t);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, toile.width, toile.height); gl.disable(gl.BLEND);
      plein(prog.ciel, u => { gl.uniform1f(u.u_t, t % 1000); gl.uniform1f(u.u_hz, cam.hz); gl.uniform1f(u.u_etoiles, amb.etoiles ?? 0); gl.uniform3fv(u.u_c1, amb._ciel[0]); gl.uniform3fv(u.u_c2, amb._ciel[1]); gl.uniform3fv(u.u_c3, amb._ciel[2]); gl.uniform3fv(u.u_astre, amb._astre); gl.uniform4f(u.u_pos, amb.soleil[0] * LE - cam.x * 0.4, cam.hz * amb.soleil[1], amb.soleil[2] * cam.s / 40, amb.soleil[3]); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); lot('fond'); gl.disable(gl.BLEND);
      plein(prog.sol, u => {
        gl.uniform1f(u.u_t, t % 1000); gl.uniform1f(u.u_hz, cam.hz); gl.uniform1f(u.u_h, cam.h); gl.uniform1f(u.u_f, cam.s * cam.d); gl.uniform1f(u.u_d, cam.d); gl.uniform2f(u.u_cam, cam.x, cam.y); gl.uniform2f(u.u_monde, amb.monde[0], amb.monde[1]);
        gl.uniform1f(u.u_vent, amb.vent ?? 1); gl.uniform1f(u.u_eclat, amb.eclat ?? 1); gl.uniform2f(u.u_loin, amb.loin[0], amb.loin[1]);
        for (const k of ['herbe1', 'herbe2', 'herbe3', 'terre1', 'terre2', 'eau1', 'eau2', 'rive', 'brume', 'ombreC', 'jour', 'reflet']) gl.uniform3fv(u[`u_${k}`], amb[`_${k}`]);
      });
      gl.enable(gl.BLEND); lot('monde');
      gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR); // multiplie par 2 × la couleur du voile : il peut assombrir ou éclaircir
      plein(prog.voile, u => { gl.uniform1f(u.u_nuit, amb.nuit ? 1 : 0); gl.uniform1f(u.u_vignette, amb.vignette ?? 0.35); gl.uniform3fv(u.u_haut, amb._haut); gl.uniform3fv(u.u_bas, amb._bas); });
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); lot('dessus');
    },
  };
  installer();
  toile.addEventListener('webglcontextlost', e => e.preventDefault());
  toile.addEventListener('webglcontextrestored', () => { installer(); pages.forEach((p, i) => p && P.envoyer(i, p)); for (const f of P.reprises) f(); });
  return P;
}

/** Prépare une ambiance : les couleurs « #rrvvbb » deviennent des valeurs pour la carte graphique. */
export function ambiance(a) {
  const r = { ...a };
  for (const [k, v] of Object.entries(a)) if (typeof v === 'string' && v[0] === '#') r[`_${k}`] = vec(v);
  r._ciel = a.ciel.map(vec); r._nuit = a.nuit ? vec(a.nuit) : [1, 1, 1];
  return r;
}

/** Projette un point du sol (x, y) de hauteur z : position à l'écran et échelle. */
export const projeter = (cam, L, x, y, z = 0) => { const d = cam.d + cam.y - y, s = cam.s * cam.d / d; return [L / 2 + (x - cam.x) * s, cam.hz + (cam.h - z) * s, s, d]; };
