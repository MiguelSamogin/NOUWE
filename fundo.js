/* ==========================================================================
   NOUWE | Fundo do site
   Uma tela WebGL fixa atrás de toda a página, com duas camadas:
   1. fios de luz, soltos no topo e cada vez mais alinhados conforme a página desce;
   2. partículas que flutuam pelo site, se juntam no N do logo quando pedido e, na primeira
      seção, entram bagunçadas pela esquerda e saem de trás do celular alinhadas num batimento.
   Sem WebGL2 nada quebra: fica o degradê definido em style.css.

   O script.js conversa com este arquivo por window.Fundo.estado:
   forma  0 = partículas soltas, 1 = N formado      x, y   centro do N, em px da janela
   larg   largura do N em px                        giro   rotação do N em radianos
   po     visibilidade das partículas que formam o N
   fluxo  1 = correnteza da primeira seção ligada; frente (0 a 1) = até onde ela já chegou
   palco  canto da área do celular; porta = ponto atrás dele onde a bagunça se alinha
   caos   [altura da bagunça, x até onde há texto na frente, distância entre as linhas]
   trilho o caminho organizado, em 96 pontos a distâncias iguais, relativo ao palco
   denso  1 = todas as partículas à mostra, mesmo soltas (só na abertura)
   ordem  0 = fios soltos, 1 = fios alinhados       forca  intensidade dos fios
   brilho da luz que corre pelo N; baixo quando há texto na frente
   onda   raio do anel de luz (0 a 1), centro em ox, oy
   ========================================================================== */
window.Fundo = (() => {
  'use strict';
  const estado = { forma: 0, denso: 0, po: 1, fluxo: 0, frente: 0, palco: [0, 0], porta: [0, 0], caos: [0, 0, 0], trilho: new Float32Array(192), x: innerWidth / 2, y: innerHeight / 2, larg: 500, giro: 0, brilho: 1, ordem: 0, forca: 1, onda: 0, ox: 0, oy: 0, tema: document.documentElement.dataset.tema === 'claro' ? 1 : 0 };
  const inerte = { estado, ativo: false, desenha() {}, aCadaQuadro() {} };
  const tela = document.getElementById('fundo');
  const gl = tela?.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { tela?.remove(); return inerte; }

  const RUIDO = `
    float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float r(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
      return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }`;

  const FIOS_V = `#version 300 es
    in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const FIOS_F = `#version 300 es
    precision highp float; out vec4 cor;
    uniform vec2 uRes, uMira, uOndaC; uniform float uT, uTema, uRola, uOrdem, uForca, uOnda;
    ${RUIDO}
    void main(){
      vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
      float lado = min(uRes.x, uRes.y);
      vec2 p = px / lado, m = uMira / lado;
      vec2 q = p + vec2(0., uRola * .22);
      float solto = mix(1., .22, uOrdem);
      // o ponteiro empurra os fios de leve
      float perto = exp(-dot(p - m, p - m) * 9.);
      float a = r(q * vec2(1.1, 1.5) + vec2(uT * .035, uT * .02));
      float b = r(q * vec2(2.3, 2.9) - vec2(uT * .05, a * 1.4));
      float v = (q.y + (a - .5) * 1.15 * solto + (b - .5) * .34 * solto + perto * .035) * 24.;
      float f = fract(v), d = min(f, 1. - f), w = fwidth(v);
      float fio = (1. - smoothstep(w * .45, w * 1.5, d)) * smoothstep(1.1, .35, w);
      float halo = exp(-d * 9.);
      float id = floor(v + .5);
      // áreas de respiro, para o texto nunca disputar com os fios
      float zona = smoothstep(.34, .78, r(q * vec2(.9, .8) + vec2(3.7, uT * .03)));
      // luz que corre ao longo de cada fio
      float corre = fract(p.x * .32 - uT * (.045 + .05 * h(vec2(id, 3.))) + h(vec2(id, 9.)));
      float pulso = pow(smoothstep(.72, 1., corre), 3.) * step(.55, h(vec2(id, 5.)));
      float raio = length(px - uOndaC) / length(uRes), anel = exp(-pow((raio - uOnda) * 13., 2.)) * step(.001, uOnda) * (1. - uOnda);
      float luz = (.16 * zona + .05 + pulso * .8 * (.15 + zona) + anel * 1.5 + perto * .22) * uForca;

      float g1 = r(q * .75 + vec2(uT * .02, 1.)), g2 = r(q * .6 + vec2(9., -uT * .018));
      vec3 escuro = mix(vec3(.027, .020, .055), vec3(.098, .058, .225), g1 * g1 * .95);
      escuro += vec3(.05, .06, .20) * g2 * g2 * .55;
      escuro += vec3(.61, .50, .94) * fio * luz + vec3(.42, .32, .82) * halo * (pulso * .10 + anel * .5) * uForca;
      vec3 claro = mix(vec3(.976, .969, .998), vec3(.878, .846, .985), g1 * g1 * .9);
      claro = mix(claro, vec3(.84, .88, 1.), g2 * g2 * .45);
      claro = mix(claro, vec3(.42, .29, .80), clamp(fio * luz * .75 + halo * (pulso * .05 + anel * .3) * uForca, 0., .8));
      cor = vec4(mix(escuro, claro, uTema) + (h(gl_FragCoord.xy) - .5) / 255., 1.);
    }`;

  const PONTOS_V = `#version 300 es
    in vec3 casa; in vec3 alvo; in vec4 s; // alvo.z = posição ao longo do traço
    uniform vec2 uRes, uMira; uniform vec3 uN; uniform float uT, uRola, uForma, uGiro, uDpr, uTema, uBrilho, uDenso, uBase, uPo, uFluxo, uFrente; uniform vec2 uTrilho[96], uPalco, uPorta; uniform vec3 uCaos;
    out float vA; out vec3 vC;
    void main(){
      float prof = casa.z;
      vec2 solta = fract(casa.xy + vec2(uT * .006 * (s.x - .3), -uRola * .12 * prof - uT * .004 * s.y)) * 1.1 - .05;
      solta *= uRes; solta += vec2(sin(uT * .5 + s.x * 40.), cos(uT * .4 + s.y * 40.)) * 14. * uDpr;

      // correnteza: a primeira parte do percurso é bagunça, a segunda corre em cinco linhas pelo trilho
      const float VIRA = .42;
      float extra = step(uBase, float(gl_VertexID)), corre = fract(casa.x + uT * .05), u = min(corre / VIRA, 1.), v = max(corre - VIRA, 0.) / (1. - VIRA), alinhada = smoothstep(.72, 1., u);
      if (uFluxo > 0. && extra > .5) {
        float baguca = 1. - smoothstep(.45, 1., u), g = uT * (s.x - .5) * 2.6 + s.w * 6.283;
        vec2 linha = (floor(s.y * 5.) - 2.) * uCaos.z * vec2(-.35, 1.) + (s.zw - .5) * 1.6;
        vec2 c = vec2(mix(-40., uPalco.x + uPorta.x, u), uPalco.y + uPorta.y + (casa.y - .5) * uCaos.x * mix(.3, 1., baguca));
        c += vec2(cos(g), sin(g * 1.3)) * (14. + 58. * s.z) * baguca + vec2(sin(uT * 1.7 * s.y + s.x * 50.), cos(uT * 2.1 * s.x + s.z * 50.)) * 16. * baguca;
        float k = v * 95.; int i = int(min(k, 94.));
        vec2 e = uPalco + mix(uTrilho[i], uTrilho[i + 1], k - float(i)) + linha;
        solta = (corre < VIRA ? mix(c, uPalco + uTrilho[0] + linha, alinhada) : e) * uDpr;
      }
      vec2 foge = solta - uMira; float df = length(foge) / uDpr; solta += normalize(foge + .001) * smoothstep(150., 0., df) * 34. * uDpr;

      // cada partícula parte num instante diferente, para o N se escrever do primeiro ao segundo traço
      float atraso = alvo.z * .35 + s.w * .25, m = clamp((uForma * 1.6 - atraso), 0., 1.); m = m * m * (3. - 2. * m);
      float c = cos(uGiro), sn = sin(uGiro), z = (s.z - .5) * .10;
      vec3 n = vec3(alvo.x * c + z * sn, alvo.y, -alvo.x * sn + z * c);
      vec2 junta = uN.xy + n.xy * uN.z / (1. + n.z * .55) + vec2(sin(uT * 1.3 + s.x * 30.), cos(uT * 1.1 + s.y * 30.)) * uN.z * .0026;
      vec2 fj = junta - uMira; junta += normalize(fj + .001) * smoothstep(120., 0., length(fj) / uDpr) * 22. * uDpr * step(.9, m);
      vec2 pos = mix(solta, junta, m);
      float arco = sin(m * 3.14159); vec2 dir = junta - solta; pos += vec2(-dir.y, dir.x) * arco * .16 * (s.x - .25);

      float luz = exp(-pow((fract(alvo.z - uT * .16) - .5) * 9., 2.)) * uBrilho;
      float bate = exp(-pow((fract(v * 1.5 - uT * .28) - .5) * 7., 2.)) * alinhada, naCorrente = extra * step(.001, uFluxo);
      float tam = mix(mix(1. + 2.1 * prof * s.w, mix(1.2 + 1.7 * s.w, 1.15 + .5 * s.x + .7 * bate, alinhada), naCorrente), clamp(uN.z / uDpr * .0042, 1.15, 3.4) * (.7 + .7 * s.x) * (1. + luz * .7) * (1. + .35 * uTema), m);
      gl_PointSize = max(tam * uDpr * 2., 1.);
      // as partículas que só existem para o N acendem e apagam aos poucos, nunca de uma vez
      float aSolta = (.12 + .5 * prof * s.y) * (.6 + .4 * sin(uT * (.6 + s.x) + s.y * 20.)) * mix(1., max(uDenso, smoothstep(0., .5, uForma)), extra);
      float aCorre = mix((.5 + .5 * s.w) * mix(.2, 1., smoothstep(uCaos.y - 90., uCaos.y + 30., solta.x / uDpr)), .5 + .5 * bate, alinhada) * smoothstep(0., .03, corre) * smoothstep(1., .97, corre) * smoothstep(uFrente * 1.08, uFrente * 1.08 - .07, corre) * uFluxo;
      vA = mix(mix(aSolta, aCorre, naCorrente), (.42 + .5 * luz + .3 * uTema * (1. - luz)) * (.55 + .45 * uBrilho) * uPo, m);
      vec3 e = mix(vec3(.55, .44, .92), vec3(.86, .80, 1.), max(luz * m, s.y * s.y * .7));
      vec3 k = mix(vec3(.55, .42, .92), vec3(.36, .22, .76), max(luz * m, s.y * .4));
      vC = mix(e, k, uTema);
      // na bagunça, uma parte vem na cor de alerta; ao se alinhar, todas ficam na cor da marca
      vC = mix(vC, mix(vec3(.95, .55, .62), vec3(.70, .16, .28), uTema), naCorrente * step(.7, s.z) * (1. - alinhada) * (1. - m));
      vC = mix(vC, mix(vec3(.80, .72, 1.), vec3(.30, .16, .72), uTema), naCorrente * bate * (1. - m));
      gl_Position = vec4(pos / uRes * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    }`;
  const PONTOS_F = `#version 300 es
    precision mediump float; in float vA; in vec3 vC; out vec4 cor;
    void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .25, d) * vA; if (a < .01) discard; cor = vec4(vC, a); }`;

  const programa = (v, f) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, fonte]) => { const s = gl.createShader(t); gl.shaderSource(s, fonte); gl.compileShader(s); gl.attachShader(p, s); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + (gl.getAttachedShaders(p) || []).map(s => gl.getShaderInfoLog(s)).join(' '));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };

  // pontos do N, tirados da própria geometria do logo; x e y saem centrados, com largura 1
  const pontosDoN = total => {
    const CX = 576, CY = 403, L = 1000;
    const tracos = ['M177 628V342A182 182 0 0 1 481 207L803 499', 'M377 351 684 636A177 177 0 0 0 979 505V171'].map(d => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); return { e, c: e.getTotalLength() }; });
    const nos = [[180, 628, 104, 0], [979, 171, 97, 1]], saida = new Float32Array(total * 3), soma = tracos[0].c + tracos[1].c;
    for (let i = 0; i < total; i++) {
      let x, y, u; const sorte = Math.random(), borda = Math.random() < .42;
      if (sorte < .2) { const [nx, ny, r, k] = nos[i % 2], a = Math.random() * 6.2832, rr = r * (borda ? .97 : Math.sqrt(Math.random())); x = nx + Math.cos(a) * rr; y = ny + Math.sin(a) * rr; u = k; }
      else {
        const q = Math.random() * soma, k = q < tracos[0].c ? 0 : 1, t = tracos[k], s = k ? q - tracos[0].c : q;
        const a = t.e.getPointAtLength(s), b = t.e.getPointAtLength(Math.min(s + 1, t.c)), c = t.e.getPointAtLength(Math.max(s - 1, 0)), dx = b.x - c.x, dy = b.y - c.y, n = Math.hypot(dx, dy) || 1, o = borda ? (Math.random() < .5 ? -46 : 46) : (Math.random() - .5) * 92;
        x = a.x - dy / n * o; y = a.y + dx / n * o; u = (k + s / t.c) / 2;
      }
      saida.set([(x - CX) / L, (y - CY) / L, u], i * 3);
    }
    return saida;
  };

  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOTAL = innerWidth < 768 ? 4200 : 9000;
  const alvoN = pontosDoN(TOTAL), casa = new Float32Array(TOTAL * 3).map(Math.random), sorte = new Float32Array(TOTAL * 4).map(Math.random);
  let fios, pontos, vaoF, vaoP, dpr = 1, L = 0, A = 0, corte = 1, usados = TOTAL, morto = false;
  const mira = { x: -9999, y: -9999, ax: -9999, ay: -9999 };

  const monta = () => {
    fios = programa(FIOS_V, FIOS_F); pontos = programa(PONTOS_V, PONTOS_F);
    const liga = (prog, nome, dados, n) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW); const l = gl.getAttribLocation(prog, nome); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); };
    vaoF = gl.createVertexArray(); gl.bindVertexArray(vaoF); liga(fios.p, 'p', new Float32Array([-1, -1, 3, -1, -1, 3]), 2);
    vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP); liga(pontos.p, 'casa', casa, 3); liga(pontos.p, 'alvo', alvoN, 3); liga(pontos.p, 's', sorte, 4);
    gl.enable(gl.BLEND);
  };
  const mede = () => {
    // no celular a barra do navegador muda a altura a cada rolagem: só remede quando a mudança é real
    const l = tela.clientWidth, a = tela.clientHeight; L = l; A = a;
    dpr = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(3.2e6 / (l * a))) * corte;
    tela.width = Math.round(l * dpr); tela.height = Math.round(a * dpr); gl.viewport(0, 0, tela.width, tela.height);
  };

  const desenha = (t = 12) => {
    if (morto || gl.isContextLost()) return;
    const e = estado, w = tela.width, h = tela.height, rola = scrollY / Math.max(A, 1);
    mira.x += (mira.ax - mira.x) * .12; mira.y += (mira.ay - mira.y) * .12;
    gl.blendFunc(gl.ONE, gl.ZERO); gl.useProgram(fios.p); gl.bindVertexArray(vaoF); let u = fios.u;
    gl.uniform2f(u.uRes, w, h); gl.uniform2f(u.uMira, mira.x * dpr, mira.y * dpr); gl.uniform2f(u.uOndaC, e.ox * dpr, e.oy * dpr);
    gl.uniform1f(u.uT, t); gl.uniform1f(u.uTema, e.tema); gl.uniform1f(u.uRola, rola); gl.uniform1f(u.uOrdem, e.ordem); gl.uniform1f(u.uForca, e.forca * (L < 768 ? .38 : 1)); // na tela estreita os fios passam sempre atrás de texto
    gl.uniform1f(u.uOnda, e.onda);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.blendFunc(gl.SRC_ALPHA, e.tema > .5 ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE); gl.useProgram(pontos.p); gl.bindVertexArray(vaoP); u = pontos.u;
    gl.uniform2f(u.uRes, w, h); gl.uniform2f(u.uMira, mira.x * dpr, mira.y * dpr); gl.uniform3f(u.uN, e.x * dpr, e.y * dpr, e.larg * dpr);
    gl.uniform1f(u.uT, t); gl.uniform1f(u.uRola, rola); gl.uniform1f(u.uForma, e.forma); gl.uniform1f(u.uGiro, e.giro); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uBrilho, e.brilho); gl.uniform1f(u.uTema, e.tema);
    // soltas, bastam poucas; as outras só entram na conta quando o N existe
    const base = Math.round(usados * .09); gl.uniform1f(u.uBase, base); gl.uniform1f(u.uDenso, e.denso); gl.uniform1f(u.uPo, e.po);
    gl.uniform1f(u.uFluxo, e.fluxo); gl.uniform1f(u.uFrente, e.frente); gl.uniform2fv(u.uPalco, e.palco); gl.uniform2fv(u.uPorta, e.porta); gl.uniform3fv(u.uCaos, e.caos); gl.uniform2fv(u['uTrilho[0]'], e.trilho);
    gl.drawArrays(gl.POINTS, 0, e.forma > 0 || e.denso > 0 || e.fluxo > 0 ? usados : base);
  };

  try { monta(); } catch (erro) { console.warn('Fundo animado desligado:', erro.message); tela.remove(); return inerte; }
  mede();
  addEventListener('resize', () => { if (tela.clientWidth !== L || Math.abs(tela.clientHeight - A) > 1) { mede(); parado && desenha(); } });
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); morto = true; tela.style.visibility = 'hidden'; });
  tela.addEventListener('webglcontextrestored', () => { monta(); mede(); morto = false; tela.style.visibility = ''; });
  if (!parado && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', e => { if (mira.ax < -999) { mira.x = e.clientX; mira.y = e.clientY; } mira.ax = e.clientX; mira.ay = e.clientY; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { mira.ax = mira.ay = mira.x = mira.y = -9999; });
  }

  if (parado) { addEventListener('scroll', () => requestAnimationFrame(() => desenha()), { passive: true }); requestAnimationFrame(() => desenha()); return { estado, ativo: true, desenha, aCadaQuadro() {} }; }

  // aparelho lento: baixa a resolução e depois a quantidade de partículas, em vez de travar
  let antes = 0, soma = 0, n = 0; const fora = [];
  const quadro = agora => {
    requestAnimationFrame(quadro);
    const dt = agora - antes; antes = agora;
    if (dt < 200) { soma += dt; if (++n === 50) { if (soma / n > 36) { /* 30 quadros por segundo é economia de bateria, não lentidão */ if (corte > .5) { corte *= .75; mede(); } else if (usados > 1500) usados = Math.round(usados * .7); } soma = n = 0; } }
    fora.forEach(f => f());
    desenha(agora / 1000);
  };
  requestAnimationFrame(quadro);
  return { estado, ativo: true, desenha: () => desenha(performance.now() / 1000), aCadaQuadro: f => fora.push(f) };
})();
