import React, { useEffect, useRef, useState } from 'react';

/** Il liquido del timer: un plasma fluorescente disegnato dalla scheda video.
 *  `p` = quanto è pieno (0-1), `va` = il timer corre (si agita di più), `pausa` = colori freddi. */
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 R,M;uniform float T,P,E,B,S,K,Q,W;   /* M mouse, S scossa, K inclinazione, Q orologio vero */
vec3 hs(float a){vec3 c=clamp(abs(mod(a*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);return mix(vec3(1.),c*c*(3.-2.*c),.92);}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
float sm(float a,float b,float k){float q=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,q)-k*q*(1.-q);}
void main(){
  vec2 u=(gl_FragCoord.xy*2.-R)/R.y;float r=length(u);
  if(r>1.){gl_FragColor=vec4(0.);return;}
  vec2 w=u*(1.+.22*r*r);                                   /* lente: sembra una sfera */
  vec2 dm=w-M;float lm=length(dm),vic=exp(-lm*lm*5.);       /* il mouse spinge il liquido e fa cerchi */
  w+=dm/(lm+.05)*S*vic*.16*sin(lm*16.-Q*11.);
  float liv=-1.12+P*2.3;
  float sup=liv+(.05+.05*E)*sin(w.x*3.+T*1.3)+(.03+.05*E)*sin(w.x*6.5-T*1.9)+.16*(n(vec2(w.x*2.2,T*.45))-.5)
    +K*w.x+S*.09*sin(w.x*8.-Q*9.)+S*.30*exp(-pow((w.x-M.x)*3.2,2.))*smoothstep(1.3,.1,abs(M.y-liv));
  float d=w.y-sup;                                          /* sotto zero = dentro il liquido */
  for(int i=0;i<6;i++){float k=float(i),c=fract(T*(.05+.017*k)+k*.37);   /* gocce che si staccano e si rifondono */
    vec2 g=vec2(.62*sin(k*2.4+T*.22),liv-.1+c*(.75+.35*E));
    d=sm(d,length(w-g)-(.10+.035*sin(k*5.))*(1.-c)*smoothstep(0.,.12,P+.06),.20);}
  vec2 q=vec2(fb(w*1.7+T*.13),fb(w*1.7+vec2(5.2,1.3)-T*.11));
  vec2 z=vec2(fb(w*1.3+1.7*q+T*.17),fb(w*1.3+1.7*q+vec2(8.3,2.8)-T*.15));
  float f=n(w*1.5+2.6*z)*.65+fb(w*1.2+1.8*z)*.35;
  float fil=pow(1.-abs(sin(f*15.-T*1.1)),6.)+.35*pow(1.-abs(sin(f*15.-T*1.1)),2.);               /* filamenti luminosi */
  float tn=mix(190.-215.*P,50.-42.*P,W)/360.,wo=mix(1.,.38,W);   /* W = colori caldi della meditazione: oro, arancio, corallo */
                               /* il colore segue il livello: azzurro, verde, giallo, arancio, rosa */
  vec3 c1=mix(hs(tn-.03*wo),vec3(.62,.30,1.),B),c2=mix(hs(tn+.07*wo*wo),vec3(.10,.65,1.),B),c3=mix(hs(tn-.13*wo),vec3(1.,.25,.85),B);
  vec3 col=mix(c2,c1,smoothstep(.22,.72,f));col=mix(col,c3,smoothstep(.48,.86,q.x+.28*z.y));
  float den=smoothstep(.015,-.015,d);
  vec3 o=vec3(.045,.043,.05)+.03*(1.-r);
  vec2 ce=w*15.,id=floor(ce),ff=fract(ce)-.5;               /* griglia di puntini che si accendono */
  float acc=pow(.5+.5*sin(T*1.7+h(id)*40.),10.),pt=smoothstep(.15,.05,length(ff));
  o+=vec3(.09)*pt*(1.-den);
  vec3 liq=col*(.10+.26*f)+col*fil*(.62+.3*E+S*(.35+1.1*vic))+col*pt*acc*1.1;
  o=mix(o,liq,den);
  o+=mix(c1,c2,.5+.5*sin(w.x*4.+T))*(exp(-abs(d)*42.)*1.0+exp(-max(d,0.)*7.)*.20*(1.-den));   /* pelle fluorescente e alone */
  o*=mix(1.,.46,smoothstep(.62,.12,length(u*vec2(.82,1.75))));  /* più scuro dietro le cifre, così si leggono */
  o+=mix(c2,c3,.5+.5*u.x)*pow(r,9.)*.34;                    /* bordo del vetro */
  o+=vec3(1.)*.16*smoothstep(.30,.0,length((u-vec2(-.42,.62))*vec2(1.,1.9)));
  gl_FragColor=vec4(o,1.)*smoothstep(1.,.985,r);
}`;
export function Plasma({ size, p, va, pausa, caldo = false }: { size: number; p: number; va: boolean; pausa: boolean; caldo?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null), dati = useRef({ p, va, pausa }), [no, setNo] = useState(false), ridisegna = useRef(() => { });
  dati.current = { p, va, pausa };
  useEffect(() => {
    const c = cv.current; if (!c) return; const w = c.ownerDocument.defaultView || window; /* nella finestrella il timer ha una finestra sua */
    const gl = c.getContext('webgl', { premultipliedAlpha: true, antialias: false }); if (!gl) { setNo(true); return; }
    const mk = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); return x; }, pr = gl.createProgram()!;
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn('plasma', gl.getProgramInfoLog(pr)); setNo(true); return; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const u = (k: string) => gl.getUniformLocation(pr, k), uR = u('R'), uT = u('T'), uP = u('P'), uE = u('E'), uB = u('B'), uM = u('M'), uS = u('S'), uK = u('K'), uQ = u('Q'); gl.uniform1f(u('W'), caldo ? 1 : 0);
    const calmo = w.matchMedia('(prefers-reduced-motion:reduce)');
    let id = 0, prima = 0, T = 20, P = dati.current.p, E = dati.current.va ? 1 : 0, B = dati.current.pausa ? 1 : 0;
    /* il mouse (o il dito) sopra il cerchio: più corri, più si scuote; poi si calma da solo come una molla */
    let mx = 0, my = -.4, S = 0, K = 0, vK = 0, ux = 0, uy = 0, ut = 0; const zona = (c.closest('.vasca') as HTMLElement) || c;
    const mosso = (e: PointerEvent) => {
      if (calmo.matches) return; const r = c.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 2 - 1, y = 1 - ((e.clientY - r.top) / r.height) * 2;
      if (e.timeStamp - ut < 160) { const dx = x - ux, dy = y - uy; S = Math.min(1, S + Math.hypot(dx, dy) * .55); vK -= Math.max(-1, Math.min(1, dx)) * 3.4; } else S = Math.min(1, S + .25);
      ux = x; uy = y; ut = e.timeStamp; mx = x; my = y;
    };
    zona.addEventListener('pointermove', mosso); zona.addEventListener('pointerdown', mosso);
    const passo = (t: number) => {
      const fermo = calmo.matches, dt = fermo ? 0 : Math.min(.1, (t - prima) / 1000), o = dati.current, k = fermo ? 1 : dt * 2; prima = t;
      P += (o.p - P) * k; E += ((o.va ? 1 : 0) - E) * k; B += ((o.pausa ? 1 : 0) - B) * k; if (fermo) S = K = vK = 0; else T += dt * (.35 + .65 * E);
      vK += (-K * 42 - vK * 2.6) * dt; K = Math.max(-.6, Math.min(.6, K + vK * dt)); S *= Math.exp(-dt * 1.5);
      gl.uniform2f(uM, mx, my); gl.uniform1f(uS, S); gl.uniform1f(uK, K); gl.uniform1f(uQ, t / 1000 % 1000);
      gl.viewport(0, 0, c.width, c.height); gl.uniform2f(uR, c.width, c.height); gl.uniform1f(uT, T); gl.uniform1f(uP, P); gl.uniform1f(uE, E); gl.uniform1f(uB, B); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    /* un solo giro alla volta, e solo quando serve: fermo se la sfera è fuori dallo schermo, se la pagina è nascosta
       o se il dispositivo chiede meno movimento (allora basta un'immagine, rifatta quando il livello cambia) */
    const doc = c.ownerDocument; let vista = true, rotto = false;
    const giro = (t: number) => { id = 0; if (calmo.matches) return regola(); id = w.requestAnimationFrame(giro); if (t - prima >= 31) passo(t); }; /* 30 immagini al secondo bastano e risparmiano batteria */
    const regola = () => {
      const gira = !rotto && vista && !doc.hidden && !calmo.matches;
      if (gira && !id) { prima = w.performance.now() - 31; id = w.requestAnimationFrame(giro); }
      if (!gira && id) { w.cancelAnimationFrame(id); id = 0; }
      if (!gira && !rotto && vista && !doc.hidden) passo(w.performance.now());
    };
    let ult = [-1, 0, 0, 0];
    ridisegna.current = () => { if (id || rotto || !vista || doc.hidden) return; const o = dati.current, n = [o.p, +o.va, +o.pausa, c.width]; if (Math.abs(n[0] - ult[0]) < .004 && n[1] === ult[1] && n[2] === ult[2] && n[3] === ult[3]) return; ult = n; passo(w.performance.now()); };
    const IO = (w as typeof window).IntersectionObserver, oss = IO && new IO(l => { vista = l[l.length - 1].isIntersecting; regola(); }); oss?.observe(c);
    doc.addEventListener('visibilitychange', regola); calmo.addEventListener?.('change', regola); regola();
    const perso = (e: Event) => { e.preventDefault(); rotto = true; regola(); setNo(true); }; c.addEventListener('webglcontextlost', perso);
    return () => { rotto = true; regola(); oss?.disconnect(); doc.removeEventListener('visibilitychange', regola); calmo.removeEventListener?.('change', regola); ridisegna.current = () => { }; zona.removeEventListener('pointermove', mosso); zona.removeEventListener('pointerdown', mosso); c.removeEventListener('webglcontextlost', perso); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
  }, []);
  const px = Math.round(Math.min(560, size * .94 * Math.min(1.5, window.devicePixelRatio || 1)));
  useEffect(() => ridisegna.current(), [p, va, pausa, px]); // con meno movimento non c'è un giro: l'immagine si rifà solo qui
  return <div className="acqua" aria-hidden="true">{no ? <><i /><i /></> : <canvas ref={cv} width={px} height={px} />}</div>;
}
