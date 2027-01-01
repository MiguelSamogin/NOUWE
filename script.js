/* ==========================================================================
   NOUWE | Inteligência que executa
   Todo movimento usa GSAP + ScrollTrigger. Sem JavaScript, ou com "reduzir
   movimento" ligado no sistema, a página continua completa e legível.
   ========================================================================== */

/* CONFIGURAÇÃO -------------------------------------------------------------
   Preencha com os dados reais. O que ficar vazio não aparece no site.        */
const CONTATO = {
  whatsapp: '',       // OBRIGATÓRIO antes de publicar: só números, com 55 e DDD. Todos os botões de conversa usam este número
  linkConhecer: '',   // opcional: página de compra. Preenchida, os botões dos dois planos abrem ela em vez do WhatsApp
  email: '',
  instagram: '',      // endereço completo, começando com https://
  linkedin: ''
};
// contabil: honorário mensal em reais. Com 0, o segundo plano mostra "R$ 99 + serviço contábil"; com 200, mostra "R$ 299".
const PRECO = { sistema: 99, contabil: 150 };
// Aparecem no rodapé. privacidade: endereço da página da política de privacidade.
const EMPRESA = { razaoSocial: '', cnpj: '', contador: '', crc: '', endereco: '', privacidade: '' };
// Dúvidas que mais travaram a compra no teste. Escreva a resposta real entre as aspas; vazia, a pergunta não aparece.
const PERGUNTAS = [
  ['O preço vale para todos os profissionais?', ''],
  ['Quem traz os meus pacientes do sistema que uso hoje?', ''],
  ['Como é a troca de contador?', ''],
  ['Quais bancos e prefeituras funcionam?', ''],
  ['A inteligência artificial movimenta o meu dinheiro?', ''],
  ['Os lembretes saem pelo WhatsApp?', ''],
  ['Como vocês protegem os dados dos pacientes?', '']
];

(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const raiz = document.documentElement;
  const SVG = 'http://www.w3.org/2000/svg';
  const cria = (tag, attrs = {}, pai) => { const e = document.createElementNS(SVG, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); pai?.append(e); return e; };

  const temGsap = window.gsap && window.ScrollTrigger;
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Partes que funcionam mesmo sem o GSAP ---------- */

  // Contatos e destino do botão final
  const zap = texto => `https://wa.me/${CONTATO.whatsapp}?text=${encodeURIComponent(texto)}`;
  const canais = [
    ['WhatsApp', CONTATO.whatsapp && zap('Olá! Vi o site da NOUWE e quero saber mais.')], ['E-mail', CONTATO.email && `mailto:${CONTATO.email}`],
    ['Instagram', CONTATO.instagram], ['LinkedIn', CONTATO.linkedin]
  ].filter(c => c[1]);
  canais.forEach(([nome, url]) => { const li = document.createElement('li'), a = document.createElement('a'); a.textContent = nome; a.href = url; li.append(a); $('#rodape-contato').append(li); });
  $('#rodape-contato').hidden = !canais.length;
  $$('[data-zap]').forEach(a => {
    const compra = 'plano' in a.dataset && CONTATO.linkConhecer;
    if (compra || CONTATO.whatsapp) { a.href = compra || zap(a.dataset.zap); a.target = '_blank'; a.rel = 'noopener'; }
    else a.addEventListener('click', e => { e.preventDefault(); alert('Falta o número do WhatsApp. Preencha CONTATO.whatsapp no começo do arquivo script.js.'); });
  });
  // O botão flutuante some onde a própria seção já tem botão de conversa
  const comBotao = new Set(), olho = new IntersectionObserver(itens => {
    itens.forEach(i => comBotao[i.isIntersecting ? 'add' : 'delete'](i.target));
    $('#zap').classList.toggle('visivel', !comBotao.size);
  }, { rootMargin: '-60% 0px 0px 0px' });
  $$('#inicio, #preco, #perguntas, #comecar, .rodape').forEach(e => olho.observe(e));

  // Planos: com o honorário informado, o segundo plano mostra o valor fechado
  const emReais = v => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: v % 1 ? 2 : 0 });
  $$('[data-preco]').forEach(e => { e.textContent = emReais(PRECO.sistema); });
  if (PRECO.contabil > 0) $('#preco-completo').innerHTML = `${emReais(PRECO.sistema + PRECO.contabil)} <small>por mês</small>`;

  // Perguntas respondidas e dados da empresa
  PERGUNTAS.filter(p => p[1]).forEach(([pergunta, resposta]) => { const d = document.createElement('details'), t = document.createElement('summary'), r = document.createElement('p'); t.textContent = pergunta; r.textContent = resposta; d.append(t, r); $('#lista-perguntas').append(d); });
  const dados = [EMPRESA.razaoSocial, EMPRESA.cnpj && `CNPJ ${EMPRESA.cnpj}`, EMPRESA.contador && `Contador responsável: ${EMPRESA.contador}`, EMPRESA.crc && `CRC ${EMPRESA.crc}`, EMPRESA.endereco].filter(Boolean);
  $('#rodape-empresa').textContent = dados.join(' · ');
  if (EMPRESA.privacidade) { const a = document.createElement('a'); a.href = EMPRESA.privacidade; a.textContent = 'Política de privacidade'; $('#rodape-empresa').append(dados.length ? ' · ' : '', a); }
  $('#rodape-empresa').hidden = !dados.length && !EMPRESA.privacidade;
  $('#ano').textContent = new Date().getFullYear();

  // Tema claro e escuro. O novo modo se abre em círculo a partir do botão, onde o navegador permite
  const seletor = $('#tema'), fundo = window.Fundo;
  const aplicaTema = tema => {
    raiz.dataset.tema = tema;
    $$('[data-aplica]', seletor).forEach(b => b.setAttribute('aria-pressed', b.dataset.aplica === tema));
    $('meta[name="theme-color"]').content = tema === 'claro' ? '#f7f5fe' : '#07050e';
    fundo.estado.tema = tema === 'claro' ? 1 : 0; fundo.desenha();
  };
  aplicaTema(raiz.dataset.tema);
  $$('[data-aplica]', seletor).forEach(b => b.addEventListener('click', () => {
    const tema = b.dataset.aplica;
    if (tema === raiz.dataset.tema) return;
    try { localStorage.setItem('nouwe-tema', tema); } catch { /* navegação privada: vale só nesta visita */ }
    if (!document.startViewTransition || parado) { aplicaTema(tema); return; }
    const r = b.getBoundingClientRect(); raiz.style.setProperty('--tx', r.left + r.width / 2 + 'px'); raiz.style.setProperty('--ty', r.top + r.height / 2 + 'px');
    document.startViewTransition(() => aplicaTema(tema));
  }));

  // Para quem: um painel aberto por vez
  const leque = $$('.leque-item');
  const abreLeque = item => leque.forEach(i => { const sim = i === item; i.classList.toggle('aberto', sim); i.setAttribute('aria-expanded', sim); });
  leque.forEach(i => { i.addEventListener('click', () => abreLeque(i)); i.addEventListener('focus', () => i.matches(':focus-visible') && abreLeque(i)); i.addEventListener('pointerenter', e => e.pointerType === 'mouse' && telaGrande.matches && abreLeque(i)); });

  // Financeiro: todos os totais saem destes números fictícios, nada é digitado duas vezes
  const MESES = [
    { nome: 'outubro',  inicio: 15700, ent: [1900, 2300, 1700, 2100], sai: [3600, 1900, 2100, 1800], ar: [420, 760, 540], ap: [0, 2400, 890], atend: 40 },
    { nome: 'novembro', inicio: 14300, ent: [2400, 2900, 2300, 3000], sai: [3100, 1700, 2300, 900],  ar: [250, 900, 600], ap: [150, 2400, 640], atend: 53 },
    { nome: 'dezembro', inicio: 16900, ent: [3100, 3600, 2800, 3300], sai: [3400, 1900, 2500, 1400], ar: [180, 1050, 0], ap: [310, 2400, 1230], atend: 64 }
  ];
  const soma = l => l.reduce((a, b) => a + b, 0);
  const calcula = m => {
    const rec = soma(m.ent), desp = soma(m.sai), ar = soma(m.ar), ap = soma(m.ap), saldo = m.inicio + rec - desp;
    return { rec, desp, res: rec - desp, saldo, ar, ap, prev: saldo + ar - ap, ar0: m.ar[0], ar1: m.ar[1], ar2: m.ar[2], ap0: m.ap[0], ap1: m.ap[1], ap2: m.ap[2], margem: (rec - desp) / rec * 100, ticket: rec / m.atend, atend: m.atend };
  };
  // autoteste: o saldo final de um mês é o inicial do seguinte
  MESES.forEach((m, i) => MESES[i + 1] && console.assert(calcula(m).saldo === MESES[i + 1].inicio, `Saldo de ${m.nome} não fecha com o mês seguinte`));

  const nf = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const reais = (v, sinal) => (sinal ? (v < 0 ? '- ' : '+ ') : '') + 'R$ ' + nf.format(Math.abs(v));
  const formata = (chave, v, el) => chave === 'atend' ? String(Math.round(v)) : chave === 'margem' ? (v < 0 && !el.closest('.rosca') ? '- ' : '') + 'R$ ' + Math.abs(Math.round(v)) : reais(v, 'sinal' in el.dataset);

  const fluxo = $('#fluxo');
  for (let i = 1; i <= 4; i++) fluxo.insertAdjacentHTML('beforeend', `<div class="semana" tabindex="0" role="img"><div><u class="e"></u><em></em></div><div><u class="s"></u><em></em></div><small aria-hidden="true">Semana ${i}</small><span class="dica" aria-hidden="true"></span></div>`);
  const semanas = $$('.semana', fluxo);
  const TETO = 4600, FOLGA = 1000; // escala igual para todos os meses, com folga para os números caberem
  const alturas = m => [...m.ent, ...m.sai].map(v => v / (TETO + FOLGA));
  // saldo ao fim de cada semana, na escala da menor à maior posição dos três meses
  const saldos = m => m.ent.reduce((l, e, i) => [...l, (l[i - 1] ?? m.inicio) + e - m.sai[i]], []);
  const faixaSaldo = (t => [Math.min(...t), Math.max(...t)])(MESES.flatMap(saldos));
  const pontosSaldo = m => saldos(m).map(s => 88 - (s - faixaSaldo[0]) / (faixaSaldo[1] - faixaSaldo[0]) * 72);
  const quadroDoMes = m => [...alturas(m), ...pontosSaldo(m)];
  const estado = { valores: calcula(MESES[2]), alt: quadroDoMes(MESES[2]) };

  const pintaNumeros = v => $$('[data-n]').forEach(el => { el.textContent = formata(el.dataset.n, v[el.dataset.n], el); });
  const pintaBarras = (alt, v) => {
    semanas.forEach((s, i) => { s.children[0].style.setProperty('--h', alt[i].toFixed(4)); s.children[1].style.setProperty('--h', alt[i + 4].toFixed(4)); });
    const y = alt.slice(8), x = i => 50 + i * 100;
    $('#linha-saldo').setAttribute('d', `M${x(0)} ${y[0]}` + y.slice(1).map((p, i) => `C${x(i) + 50} ${y[i]} ${x(i) + 50} ${p} ${x(i + 1)} ${p}`).join(''));
    const max = Math.max(v.rec, v.desp, 1);
    $('#b-rec').style.width = v.rec / max * 100 + '%'; $('#b-desp').style.width = v.desp / max * 100 + '%';
    const m = Math.max(0, Math.min(100, v.margem || 0)); $('#rosca-v').style.strokeDasharray = `${m} 100`; $('#rosca-v').style.opacity = m < .5 ? 0 : 1;
    $$('[data-fatias]').forEach(f => [...f.children].forEach((u, i) => { const q = v[f.dataset.fatias + i]; u.style.flexGrow = Math.max(q, 0); u.style.display = q < 1 ? 'none' : ''; }));
  };
  const textosDoMes = i => {
    const m = MESES[i], v = calcula(m), Nome = m.nome[0].toUpperCase() + m.nome.slice(1);
    $('#b-frase').textContent = v.res < 0 ? `Em ${m.nome}, saiu mais do que entrou.` : `Em ${m.nome}, entrou mais do que saiu.`;
    $('#b-rotulo').textContent = v.res < 0 ? 'Resultado negativo' : 'Resultado positivo';
    $('#p-posicao').textContent = `Posição no fim de ${m.nome}`;
    $$('[data-n="res"]').forEach(e => { e.classList.toggle('neg', v.res < 0); e.classList.toggle('pos', v.res >= 0); });
    ['ar0', 'ap0'].forEach(k => $(`[data-n="${k}"]`).classList.toggle('neg', v[k] > 0));
    $$('[data-mes]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.mes === i)); $('#meses').style.setProperty('--m', i);
    $('.rosca p span').textContent = v.res < 0 ? 'faltaram' : 'ficam com você';
    semanas.forEach((s, k) => {
      const e = m.ent[k], d = m.sai[k], rot = `Semana ${k + 1}`;
      s.setAttribute('aria-label', `${Nome}, semana ${k + 1}: entradas ${reais(e)}, saídas ${reais(d)}, resultado ${reais(e - d, true)}`);
      s.children[0].lastElementChild.textContent = '+ ' + e.toLocaleString('pt-BR'); s.children[1].lastElementChild.textContent = '- ' + d.toLocaleString('pt-BR');
      const dica = s.lastElementChild, forte = document.createElement('b'); forte.textContent = reais(e - d, true); dica.replaceChildren(forte, `Resultado da ${rot.toLowerCase()}`);
    });
  };
  textosDoMes(2); pintaNumeros(estado.valores); pintaBarras(estado.alt, estado.valores);

  const vaiParaMes = (i, dur = .9) => {
    textosDoMes(i);
    const v = calcula(MESES[i]), alt = quadroDoMes(MESES[i]);
    if (!temGsap || parado) { Object.assign(estado, { valores: v, alt }); pintaNumeros(v); pintaBarras(alt, v); return; }
    gsap.to(estado.valores, { ...v, duration: dur, ease: 'power3.out', overwrite: true, onUpdate: () => { pintaNumeros(estado.valores); pintaBarras(estado.alt, estado.valores); } });
    gsap.to(estado.alt, { endArray: alt, duration: dur, ease: 'power3.out', overwrite: true });
  };
  $$('[data-mes]').forEach(b => b.addEventListener('click', () => vaiParaMes(+b.dataset.mes)));

  // Celular e computador: os dois leem o mesmo dia, então marcar em um muda o outro
  const DIA = [['08:30', 200], ['10:00', 200], ['14:00', 250], ['16:30', 200], ['18:00', 200]], pagos = [true, true, false, false, false], SALDO = 20100;
  const linhasCel = $$('[data-rec]'), linhasPc = $$('[data-pc]'); let mexeu = false;
  const quadroDoDia = () => { let t = 0; const ac = DIA.map(([, v], i) => (t += pagos[i] ? v : 0)); return { saldo: SALDO + t, hoje: t, falta: soma(DIA.map(d => d[1])) - t, ...ac.map(a => 96 - a / 1050 * 84) }; };
  const dia = quadroDoDia();
  const pintaDia = () => {
    $$('[data-d]').forEach(e => { e.textContent = reais(dia[e.dataset.d]); });
    const y = DIA.map((_, i) => dia[i]), x = i => 30 + i * 60, d = `M${x(0)} ${y[0]}` + y.slice(1).map((p, i) => `C${x(i) + 30} ${y[i]} ${x(i) + 30} ${p} ${x(i + 1)} ${p}`).join('');
    $('#dia-linha').setAttribute('d', d); $('#dia-area').setAttribute('d', `${d}V100H30Z`); $('#dia-ponto').style.top = y[4] + '%';
  };
  const marcaDia = i => { const sim = pagos[i + 2]; linhasCel[i].setAttribute('aria-pressed', sim); const s = $('.selo', linhasPc[i]); s.textContent = sim ? 'Recebido' : 'A receber'; s.className = 'selo ' + (sim ? 'v' : 'r'); };
  const recebe = i => {
    pagos[i + 2] = !pagos[i + 2]; const alvo = quadroDoDia();
    if (!temGsap || parado) { Object.assign(dia, alvo); marcaDia(i); pintaDia(); return; }
    linhasCel[i].setAttribute('aria-pressed', pagos[i + 2]);
    // o valor sai da linha tocada no celular e pousa no saldo do computador
    const voo = $('#duas-voo'), p = $('#duas').getBoundingClientRect(), a = linhasCel[i].getBoundingClientRect(), b = $('#duas-saldo').getBoundingClientRect();
    voo.textContent = reais(DIA[i + 2][1] * (pagos[i + 2] ? 1 : -1), true); voo.classList.toggle('menos', !pagos[i + 2]);
    const de = { x: a.left + a.width / 2 - p.left, y: a.top - p.top }, para = { x: b.left + b.width / 2 - p.left, y: b.top + b.height / 2 - p.top };
    gsap.timeline({ defaults: { overwrite: 'auto' } }).fromTo(voo, { ...de, xPercent: -50, yPercent: -50, scale: .6, autoAlpha: 0 }, { y: de.y - 22, scale: 1, autoAlpha: 1, duration: .3, ease: 'back.out(2)' })
      .to(voo, { x: para.x, duration: .6, ease: 'power2.inOut' }, .35).to(voo, { y: para.y, duration: .6, ease: 'power1.in' }, .35).to(voo, { scale: .5, autoAlpha: 0, duration: .18 }, .88)
      .add(() => { marcaDia(i); $$('.toque').forEach(e => e.classList.remove('toque')); [$('#duas-saldo'), linhasPc[i]].forEach(e => { void e.offsetWidth; e.classList.add('toque'); }); }, .92)
      .to(dia, { ...alvo, duration: .8, ease: 'power3.out', onUpdate: pintaDia, overwrite: true }, .92);
  };
  linhasCel.forEach((b, i) => b.addEventListener('click', () => { mexeu = true; recebe(i); }));
  linhasCel.forEach((_, i) => marcaDia(i)); pintaDia();

  /* ---------- Cabeçalho: a bolinha abre a barra no computador e a tela de menu no celular ---------- */
  const topo = $('#topo'), menu = $('#menu'), hamb = $('#hamburguer'), telaGrande = matchMedia('(min-width: 1181px)');
  let tlMenu, lenis;
  const aberto = () => hamb.getAttribute('aria-expanded') === 'true';
  const abreMenu = abrir => {
    if (abrir === aberto()) return;
    hamb.setAttribute('aria-expanded', abrir); hamb.setAttribute('aria-label', abrir ? 'Fechar o menu' : 'Abrir o menu');
    topo.classList.toggle('aberto', abrir);
    if (telaGrande.matches && menu.hidden) return;
    document.body.style.overflow = abrir ? 'hidden' : ''; abrir ? lenis?.stop() : lenis?.start(); $('main').inert = $('.rodape').inert = abrir;
    if (!temGsap || parado) { menu.hidden = !abrir; return; }
    tlMenu ??= gsap.timeline({ paused: true, defaults: { ease: 'power3.inOut' }, onReverseComplete: () => { menu.hidden = true; } })
      .fromTo(menu, { clipPath: 'circle(0% at calc(100% - 38px) 38px)' }, { clipPath: 'circle(150% at calc(100% - 38px) 38px)', duration: .65 })
      .from($$('nav a', menu), { x: 60, autoAlpha: 0, stagger: .05, duration: .45, ease: 'power3.out' }, .2)
      .from('.menu-simbolo', { xPercent: 30, rotation: 12, duration: .9, ease: 'power3.out' }, .1);
    menu.hidden = false; abrir ? tlMenu.timeScale(1).play() : tlMenu.timeScale(1.6).reverse();
  };
  hamb.setAttribute('aria-controls', telaGrande.matches ? 'barra' : 'menu');
  hamb.addEventListener('click', () => abreMenu(!aberto()));
  $$('a', menu).concat($$('a', topo)).forEach(a => a.addEventListener('click', () => abreMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && aberto()) { abreMenu(false); hamb.focus(); } });
  document.addEventListener('pointerdown', e => { if (aberto() && telaGrande.matches && !topo.contains(e.target)) abreMenu(false); });
  telaGrande.addEventListener('change', e => { abreMenu(false); hamb.setAttribute('aria-controls', e.matches ? 'barra' : 'menu'); });
  const olhaRolagem = () => { const desceu = scrollY > 80; if (desceu !== topo.classList.contains('descido')) { topo.classList.toggle('descido', desceu); if (telaGrande.matches) abreMenu(false); } };
  addEventListener('scroll', olhaRolagem, { passive: true }); olhaRolagem();

  /* ---------- Fios do comparativo: enrolados à esquerda, retos à direita ---------- */
  const fios = $('#fios');
  const ENTRADA = [42, 126, 210, 294, 378];
  // cada fio passa pelos mesmos pontos de controle nos dois estados, então o GSAP interpola número a número
  const NO_CRUZADO = [[300, -60, 400, 40], [20, 440, 90, 350], [470, 60, -30, 250], [-40, 300, 460, 120], [380, 180, 10, 420]];
  const fioD = (i, t) => { const y = ENTRADA[i], n = NO_CRUZADO[i], mix = (a, b) => (a + (b - a) * t).toFixed(1), c = 210 + (y - 210) * .1; return `M0 ${y}C70 ${mix(n[0], y)} 60 ${mix(n[1], y)} 130 ${mix(n[2], (y + c) / 2)}S200 ${mix(n[3], c)} 300 ${c}C400 ${c} 440 ${y} 600 ${y}`; };
  fios.insertAdjacentHTML('afterbegin', '<defs><linearGradient id="grad-fios" gradientUnits="userSpaceOnUse" x1="0" x2="600"><stop stop-color="#7d6f9f" stop-opacity=".55"/><stop offset=".5" stop-color="#9b80ef"/><stop offset="1" stop-color="#9b80ef"/></linearGradient></defs>');
  const fiosEl = ENTRADA.map(() => [cria('path', {}, fios), cria('path', { pathLength: 1, class: 'luz' }, fios)]);
  const pintaFios = t => fiosEl.forEach((par, i) => { const d = fioD(i, t); par.forEach(p => p.setAttribute('d', d)); });
  pintaFios(0);

  // posição de layout dentro de um ancestral; ignora transformações, então vale no meio de uma animação
  const caixaEm = (el, pai) => { let x = 0, y = 0, e = el; while (e && e !== pai) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { left: x, top: y, width: el.offsetWidth, height: el.offsetHeight, right: x + el.offsetWidth, bottom: y + el.offsetHeight }; };
  // o que o fundo faz em cada ponto da página: correnteza atrás do celular no início, N atrás do texto no fim
  const est = fundo.estado, suave = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  let abrindo = false, correnteza = false;
  // um batimento: onda P, complexo QRS e onda T. d vai de -0,5 a 0,5
  const batimento = d => { const g = (c, l) => Math.exp(-(((d - c) / l) ** 2)); return .13 * g(-.24, .045) - .17 * g(-.062, .022) + g(0, .03) - .36 * g(.064, .024) + .24 * g(.25, .062); };
  const montaTrilho = () => {
    const palco = $('#palco'), f = caixaEm($('#fone-hero'), palco), esq = palco.getBoundingClientRect().left, dir = innerWidth - esq, pts = [];
    if (innerWidth < 768) { // sem espaço dos lados: sai por baixo do celular e corre a largura toda
      const y = f.bottom + 66, x0 = f.left + 40, c = -esq + innerWidth * .6;
      for (let t = 0; t < 1; t += .04) pts.push([x0 + 60 * t * t, f.bottom - 90 + (y - f.bottom + 90) * (1 - (1 - t) ** 2)]);
      for (let x = x0 + 60; x < dir + 30; x += 1.5) { const d = (x - c) / 185; pts.push([x, y - 50 * batimento(d - Math.round(d))]); }
      est.caos = [f.height * .9, 0, 5]; est.porta = [f.left + f.width / 2, f.height * .42];
    } else {
      const y = f.top + f.height * .53, livre = dir - f.right, per = Math.max(230, Math.min(livre * .92, 420)), c = f.right + Math.min(per * .47, livre * .5), alt = Math.min(f.height * .2, per * .5);
      for (let x = f.left + f.width / 2; x < dir + 40; x += 1.5) { const d = (x - c) / per; pts.push([x, y - alt * batimento(d - Math.round(d))]); }
      est.caos = [f.height * .95, innerWidth < 1000 ? 0 : esq, 9]; est.porta = [f.left + f.width / 2, y];
    }
    // reparte em distâncias iguais: assim o pico tem tantas partículas quanto a parte reta
    const ac = [0]; for (let i = 1; i < pts.length; i++) ac.push(ac[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let k = 0, i = 1; k < 96; k++) { const alvo = ac.at(-1) * k / 95; while (i < pts.length - 1 && ac[i] < alvo) i++; const t = (alvo - ac[i - 1]) / (ac[i] - ac[i - 1] || 1); est.trilho.set([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t], k * 2); }
  };
  montaTrilho(); addEventListener('resize', montaTrilho); document.fonts?.ready.then(montaTrilho);
  const guiaN = () => {
    const alt = innerHeight, larg = innerWidth, fim = $('.final').getBoundingClientRect(), total = raiz.scrollHeight - alt, r = $('#palco').getBoundingClientRect();
    est.ordem = scrollY / Math.max(total, 1);
    est.palco = [r.left, r.top]; est.fluxo = correnteza && r.bottom > -160 ? 1 : 0;
    if (abrindo) return;
    est.denso = 0; est.po = 1;
    if (fim.top < alt) {
      const p = 1 - Math.max(fim.top, 0) / alt;
      est.forma = suave((p - .25) / .7); est.x = larg / 2; est.y = fim.top + fim.height / 2; est.larg = Math.min(larg * .94, alt * 1.18); est.giro = (1 - p) * 1.1; est.forca = 1 - .5 * suave(p); est.brilho = .22;
    } else { est.forma = 0; est.forca = 1; }
  };
  guiaN();

  if (!temGsap || parado) {
    // sem movimento: o conteúdo fica todo aberto, sem palcos fixos
    raiz.classList.remove('js', 'abrindo');
    correnteza = true; est.frente = 1; guiaN();
    addEventListener('scroll', guiaN, { passive: true }); fundo.desenha();
    pintaFios(.4);
    const mostraTela = i => { $$('[data-tela]').forEach((t, k) => { t.style.visibility = k === i ? 'visible' : 'hidden'; }); marcaPasso(i); };
    $$('.bolso-indice button').forEach((b, i) => b.addEventListener('click', () => mostraTela(i)));
    mostraTela(0);
    $('#repetir').hidden = true;
    return;
  }

  /* ==========================================================================
     MOVIMENTO
     ========================================================================== */
  gsap.registerPlugin(ScrollTrigger);
  // os traços do site vão de 0 a 1 (pathLength); sem isto o GSAP arredonda para inteiro e a linha pula em vez de se desenhar
  gsap.registerPlugin({ name: 'autoRound', init: () => false });
  gsap.defaults({ ease: 'power3.out', duration: .8, autoRound: false });
  ScrollTrigger.config({ ignoreMobileResize: true });
  // rolagem amortecida só com mouse e trackpad; no toque, a do próprio aparelho já é a mais fluida
  if (window.Lenis && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    lenis = new Lenis({ lerp: .12, anchors: true });
    lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  }
  const rolaAte = y => lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' });
  fundo.aCadaQuadro(guiaN);
  const mm = gsap.matchMedia();
  const naTela = (alvo, extra = {}) => ({ trigger: alvo, start: 'top 72%', once: true, ...extra });
  const vivoEnquantoVisivel = (tl, alvo) => ScrollTrigger.create({ trigger: alvo, start: 'top bottom', end: 'bottom top', onToggle: s => s.isActive ? tl.play() : tl.pause() });

  // separa um título em palavras sem mudar o que o leitor de tela lê
  const palavras = el => { const ps = el.textContent.trim().split(/\s+/); el.setAttribute('aria-label', ps.join(' ')); if (el.tagName === 'P') el.setAttribute('role', 'text'); el.replaceChildren(...ps.flatMap((p, i) => { const s = document.createElement('span'); s.className = 'palavra'; s.textContent = p; s.ariaHidden = 'true'; return i ? [' ', s] : [s]; })); return $$('.palavra', el); };

  /* ---------- Abertura: as partículas viram o N, o nome se escreve embaixo, e cada peça segue para o seu lugar na página ---------- */
  const heroi = entradaHero();
  abertura(() => { correnteza = true; heroi.play(); gsap.fromTo(est, { frente: 0 }, { frente: 1, duration: 3.4, delay: .35, ease: 'sine.inOut' }); });

  function abertura(aoFim) {
    const caixa = $('#abertura');
    // a abertura roda sempre, do topo; quem chegou por um link de seção (#...) é levado a ela no fim
    const ancora = location.hash; ScrollTrigger.clearScrollMemory('manual');
    if (ancora) history.replaceState(null, '', location.pathname + location.search);
    scrollTo(0, 0);
    raiz.classList.add('abrindo'); abrindo = true; lenis?.stop();
    caixa.style.animation = 'none';

    const marca = $('#abertura-marca'), alvo = $$('.marca img').find(i => i.offsetWidth), m = marca.getBoundingClientRect(), gl = fundo.ativo;
    const cx = innerWidth / 2, cy = innerHeight / 2, larg = Math.min(innerWidth * .66, innerHeight * .6), altN = larg * .66, vao = larg * .1;
    // com o N de partículas em cima, só o nome aparece embaixo, centrado; os dois sobem juntos e o N vira o símbolo do logo
    const nome = gl ? { x: -m.width * 59 / 326, y: (altN + vao) / 2 } : { x: 0, y: 0 }, t = gl ? 1.55 : .7;
    gsap.set(marca, { ...nome, visibility: 'visible' }); gsap.set(gl ? '.abertura-simbolo > g' : '.ab-ponto', gl ? { opacity: 0 } : { scale: 0, transformOrigin: '50% 50%' }); if (gl) gsap.set('.ab-traco', { strokeDashoffset: 0 });
    const RITMO = 1.25; // velocidade da abertura: 1.25 dá cerca de 3 s; menor é mais lenta, maior é mais rápida
    const tl = gsap.timeline().timeScale(RITMO);
    const simbolo = em => tl.to('.ab-traco', { strokeDashoffset: 0, duration: .5, ease: 'power2.inOut' }, em).to('.ab-ponto', { scale: 1, duration: .25, stagger: .3 }, em).to('.ab-divisa', { strokeDashoffset: 0, duration: .3 }, em + .2);
    if (gl) {
      Object.assign(est, { forma: 0, denso: 0, po: 1, x: cx, y: cy, larg: larg * 1.15, giro: -2.2, forca: .25, brilho: 1, ox: cx, oy: cy, onda: 0 });
      tl.to(est, { denso: 1, duration: .4, ease: 'none' }, 0).to(est, { forma: 1, duration: 1.4, ease: 'power1.inOut' }, .1).to(est, { giro: 0, duration: 1.7, ease: 'power3.out' }, .1)
        .to(est, { forca: 1.4, duration: .4 }, 1.15).fromTo(est, { onda: 0 }, { onda: 1, duration: 1.4, ease: 'power2.out', immediateRender: false }, 1.35).to(est, { forca: 1, duration: .8 }, 1.7)
        .to(est, { y: cy - (m.height + vao) / 2, larg, duration: .75, ease: 'power3.inOut' }, 1.3);
    } else simbolo(.1);
    tl.fromTo('.abertura-nome', { clipPath: 'inset(-5% 64% -5% 36%)' }, { clipPath: 'inset(-5% 0% -5% 36%)', duration: .65, ease: 'power3.inOut' }, t)
      .fromTo('.abertura-slogan path', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .3, stagger: .01, ease: 'power2.out' }, t + .3)
      .add(saida, t + 1.25);
    // depois de virar o logo, as partículas se soltam dele e viram a poeira do fundo
    function soltaPo(dur) { gsap.killTweensOf(est, 'x,y,larg,giro,forma,denso,po,forca,onda'); est.onda = 0; est.denso = 0; gsap.to(est, { po: 0, duration: dur * .3 }); gsap.to(est, { forma: 0, forca: 1, duration: dur, ease: 'power2.out', onComplete: () => { abrindo = false; } }); }
    let comecou = false, v = null;
    function comecaPagina() { comecou = true; raiz.classList.add('entrando'); aoFim(); }
    function saida() {
      if (comecou) return;
      const a = marca.getBoundingClientRect(), b = alvo.getBoundingClientRect(); v = gsap.timeline().timeScale(RITMO);
      const voa = { duration: 1, ease: 'power3.inOut' };
      v.to(marca, { x: nome.x + b.left + b.width / 2 - a.left - a.width / 2, y: nome.y + b.top + b.height / 2 - a.top - a.height / 2, scale: b.width / a.width, ...voa }, 0);
      // o N viaja preso à palavra: enquanto o conjunto sobe, ele encolhe, abre para a esquerda e desce até o lugar do símbolo
      const q = { x: 0, y: 0 }, de = { x: est.x - a.left - 42 * a.width / 326, y: est.y - a.top - a.height * .497, l: est.larg / a.width };
      const segue = () => { const r = marca.getBoundingClientRect(), e = r.width / 326, z = r.width / a.width; est.x = r.left + 42 * e + de.x * z * (1 - q.x); est.y = r.top + r.height * .497 + de.y * z * (1 - q.y); est.larg = r.width * (de.l + (84 / 326 - de.l) * q.x); };
      if (gl) v.to(q, { x: 1, duration: .75, ease: 'power2.inOut' }, 0).to(q, { y: 1, duration: .6, ease: 'power2.inOut' }, .16).to({}, { duration: 1, onUpdate: segue }, 0).to(est, { po: .3, duration: .5, ease: 'none' }, .3)
        .to('.abertura-simbolo > g', { opacity: 1, duration: .22, ease: 'none' }, .72).to('.ab-divisa', { strokeDashoffset: 0, duration: .3 }, .7).add(() => soltaPo(1), .92);
      v.add(comecaPagina, .85).add(fim, 1.1);
    }
    function fim() { lenis?.start(); raiz.classList.remove('abrindo', 'entrando'); caixa.remove(); ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(e => removeEventListener(e, pula)); ScrollTrigger.refresh(); if (ancora) { history.replaceState(null, '', ancora); document.getElementById(ancora.slice(1))?.scrollIntoView(); } }
    // qualquer gesto pula a abertura
    function pula() { if (comecou || !abrindo) return; tl.kill(); v?.kill(); soltaPo(.6); comecaPagina(); gsap.to(caixa, { opacity: 0, duration: .25, onComplete: fim }); }
    ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(e => addEventListener(e, pula, { passive: true }));
  }

  /* ---------- Primeira seção ---------- */
  function entradaHero() {
    const contador = $('#hero-conta');
    const resolve = (nome) => () => {
      const linha = $(`[data-resolve="${nome}"]`), ic = $('.app-ic', linha);
      ic.classList.add('feito'); $('use', ic).setAttribute('href', '#i-certo');
      gsap.timeline().fromTo(ic, { scale: .5 }, { scale: 1, duration: .45, ease: 'back.out(3)' }).to(linha, { height: 0, paddingBlock: 0, opacity: 0, borderTopWidth: 0, duration: .5, ease: 'power2.inOut', delay: .7, onStart: () => { contador.textContent = +contador.textContent - 1; } });
    };
    const tl = gsap.timeline({ paused: true })
      .from('.linha > span', { yPercent: 108, duration: 1, stagger: .12, ease: 'power4.out' }, 0)
      .from('.hero .intro, .hero .acoes > *', { autoAlpha: 0, x: -24, stagger: .08 }, .45)
      .from('#fone-hero', { y: 260, rotationX: 38, rotationY: -40, autoAlpha: 0, duration: 1.5, ease: 'expo.out' }, .1)
      .from('#fone-hero .app-corpo > *', { y: 26, autoAlpha: 0, stagger: .07, duration: .6 }, .75)
      .from('.topo-nav a, .botao-topo, .tema', { y: -18, opacity: 0, stagger: .05, duration: .5, clearProps: 'all' }, .2);
    $$('.aviso').forEach((a, i) => {
      const lado = a.matches('.a1,.a3,.a5') ? -1 : 1;
      tl.from(a, { autoAlpha: 0, scale: .7, x: -90 * lado, duration: .75, ease: 'back.out(1.5)' }, 1.45 + i * .42);
      if (a.dataset.evento) tl.add(resolve(a.dataset.evento), 1.9 + i * .42);
    });
    tl.from('.mini-graf path', { strokeDashoffset: 1, duration: 1.1, ease: 'power2.inOut' }, '-=.4');

    const vivo = gsap.timeline({ paused: true })
      .add(gsap.fromTo('.ondas u', { scaleY: .3 }, { scaleY: 1.2, duration: .45, repeat: -1, yoyo: true, stagger: { each: .1, repeat: -1, yoyo: true }, ease: 'sine.inOut' }), 0)
      .add(gsap.to('.avisos', { y: 12, duration: 2.8, repeat: -1, yoyo: true, ease: 'sine.inOut' }), 0);
    vivoEnquantoVisivel(vivo, '.hero');

    gsap.to('.palco', { yPercent: -7, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    // o aparelho inclina na direção do ponteiro, e cada aviso anda conforme a sua profundidade
    mm.add('(hover: hover) and (min-width: 1000px)', () => {
      const p3 = $('.palco-3d'); gsap.set(p3, { rotationY: -13, rotationX: 5, rotationZ: 2 });
      const ry = gsap.quickTo(p3, 'rotationY', { duration: .9 }), rx = gsap.quickTo(p3, 'rotationX', { duration: .9 });
      const cam = $$('.aviso').map(a => ({ p: +a.dataset.prof, x: gsap.quickTo(a, 'xPercent', { duration: 1 }), y: gsap.quickTo(a, 'yPercent', { duration: 1 }) }));
      const move = e => { const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; ry(-13 + x * 20); rx(5 - y * 14); cam.forEach(c => { c.x(x * 14 * c.p); c.y(y * 34 * c.p); }); };
      $('.hero').addEventListener('pointermove', move); return () => $('.hero').removeEventListener('pointermove', move);
    });
    mm.add('(max-width: 999px)', () => { gsap.fromTo('.palco-3d', { rotationY: -9, rotationX: 4 }, { rotationY: 7, rotationX: -3, ease: 'none', scrollTrigger: { trigger: '.palco', start: 'top 80%', end: 'bottom top', scrub: true } }); });
    return tl;
  }

  /* ---------- O problema: tudo pesa em volta, depois entra no símbolo ---------- */
  mm.add({ cena: '(min-height: 600px)', simples: '(max-height: 599px)' }, ctx => {
    const secao = $('.problema'), cena = $('#problema-cena'), itens = $$('.peso li'), textoSol = $('.solucao-texto');
    if (ctx.conditions.cena) {
      secao.classList.add('trilho'); cena.classList.add('cena');
      const N = itens.length, celular = innerWidth < 768, tortos = celular ? [-2, 1.5, 1.5, -1.5, -1, 2] : [-5, 2.5, 4.5, 4, -2.5, -4], voo = itens.map(() => ({ p: 0 })); let rumo = [];
      // caminho em espiral: cada cartão gira em volta do centro enquanto o raio encolhe até zero
      const mede = () => { rumo = itens.map(el => { const c = caixaEm(el, cena), dx = c.left + c.width / 2 - cena.offsetWidth / 2, dy = c.top + c.height / 2 - cena.offsetHeight * .42; return { dx, dy, r: Math.hypot(dx, dy), a: Math.atan2(dy, dx) }; }); };
      const poe = i => { const { p } = voo[i], { dx, dy, r, a } = rumo[i], raio = r * (1 - p), ang = a + p * p * 1.9; gsap.set(itens[i], { x: Math.cos(ang) * raio - dx, y: Math.sin(ang) * raio - dy, scale: 1 - .93 * p ** 1.6, rotation: tortos[i] + p * p * (i % 2 ? 100 : 70), autoAlpha: p > .985 ? 0 : 1 }); };
      mede(); itens.forEach((_, i) => poe(i));
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: secao, start: 'top top', end: 'bottom bottom', scrub: lenis ? true : .5, onRefresh: () => { mede(); itens.forEach((_, i) => poe(i)); } } });
      itens.forEach((_, i) => tl.to(voo[i], { p: 1, duration: 1.1, ease: 'power2.in', onUpdate: poe, onUpdateParams: [i] }, .5 + i * .13));
      const chega = .5 + (N - 1) * .13 + 1.1;
      tl.to('.problema-titulo', { autoAlpha: 0, scale: .82, y: celular ? 40 : 0, duration: .45 }, 1)
        .fromTo('.solucao-aneis i', { scale: 2.3, opacity: 0 }, { scale: .25, opacity: .7, duration: .9, stagger: .14, ease: 'power1.in' }, .75).to('.solucao-aneis i', { opacity: 0, duration: .1, stagger: .14 }, 1.55)
        .fromTo('.sol-ponto', { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .4, stagger: .16, ease: 'back.out(2.2)' }, 1.5)
        .fromTo('.sol-traco', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .7, ease: 'power2.inOut' }, 1.6)
        .to('.solucao-aneis i', { keyframes: [{ scale: .3, opacity: .8, duration: .01 }, { scale: 3.2, opacity: 0, duration: .9, ease: 'power2.out' }], stagger: .12 }, chega)
        .fromTo(textoSol, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: .45, ease: 'power2.out' }, chega - .1)
        .to({}, { duration: .55 });
      // a chegada dos cartões empurra uma onda de luz pelos fios do fundo
      ScrollTrigger.create({ trigger: secao, start: () => 'top top-=' + (secao.offsetHeight - innerHeight) * chega / tl.duration(), onEnter: () => { est.ox = innerWidth / 2; est.oy = innerHeight * .42; gsap.fromTo(est, { onda: 0 }, { onda: 1, duration: 1.6, ease: 'power2.out', onComplete: () => { est.onda = 0; } }); } });
      // antes de a cena prender, os cartões chegam de profundidades diferentes
      gsap.from('.peso .v, .peso li > p', { opacity: 0, y: 30, stagger: .03, duration: .6, scrollTrigger: naTela(secao, { start: 'top 55%' }) });
      return () => { secao.classList.remove('trilho'); cena.classList.remove('cena'); gsap.set(itens, { clearProps: 'all' }); };
    }
    itens.forEach((li, i) => gsap.from(li, { rotation: i % 2 ? 5 : -5, xPercent: i % 2 ? 14 : -14, duration: .8, scrollTrigger: naTela(li, { start: 'top 94%' }) }));
    gsap.timeline({ scrollTrigger: naTela('.solucao') }).from('.sol-ponto', { scale: 0, transformOrigin: '50% 50%', stagger: .12, duration: .5, ease: 'back.out(2)' }).from('.sol-traco', { strokeDashoffset: 1, duration: 1, ease: 'power2.inOut' }, .1).from(textoSol, { autoAlpha: 0, y: 30 }, .6);
  });
  const vivoProblema = gsap.timeline({ paused: true })
    .add(gsap.to('.ponteiro', { rotation: 360, svgOrigin: '30 30', duration: 5, repeat: -1, ease: 'none' }), 0)
    .add(gsap.fromTo('.v-conversa b', { scale: 1 }, { scale: 1.22, duration: .3, repeat: -1, yoyo: true, repeatDelay: .9 }), 0)
    .add(gsap.to('.v-saldo s', { scaleX: .72, duration: 1.1, repeat: -1, yoyo: true, ease: 'sine.inOut' }), 0)
    .add(gsap.to('.v-agenda .d', { x: -14, y: 8, rotation: 10, duration: 1.2, repeat: -1, yoyo: true, repeatDelay: .5, ease: 'back.inOut(2)' }), 0)
    .add(gsap.to('.v-janelas i:nth-child(2)', { y: -8, x: 8, duration: 1, repeat: -1, yoyo: true, repeatDelay: .6, ease: 'power2.inOut' }), 0)
    .add(gsap.fromTo('.v-confere b', { opacity: .25 }, { opacity: 1, duration: .5, repeat: -1, yoyo: true, stagger: .3, ease: 'none' }), 0);
  vivoEnquantoVisivel(vivoProblema, '.problema');

  /* ---------- Títulos: cada seção entra do seu jeito ---------- */
  const titulo = (sel, de) => { const el = $(sel); gsap.from(palavras(el), { ...de, scrollTrigger: naTela(el, { start: 'top 84%' }) }); };
  titulo('#t-plataforma', { opacity: .12, stagger: .05, duration: .6, ease: 'none' });
  titulo('#t-fin', { yPercent: 60, opacity: 0, stagger: .035, duration: .7 });
  titulo('#t-ia', { opacity: 0, x: 40, skewX: -12, stagger: .05, duration: .6 });
  titulo('#t-mesa', { yPercent: 60, opacity: 0, stagger: .05, duration: .7 });
  titulo('#t-quem', { opacity: 0, scale: .8, stagger: .04, duration: .6 });

  /* ---------- Plataforma: a foto no centro, um módulo trabalhando de cada vez ---------- */
  const hub = $('#hub'), hubSvg = $('#hub-linhas'), nucleo = $('#nucleo'), modulos = $$('.modulo');
  // no celular os cartões correm num trilho; as cópias dos dois primeiros, no fim, deixam a volta sempre para a frente
  const trilho = $('#hub-cartoes'), noCelular = matchMedia('(max-width: 767px)'), copias = [0, 1].map(i => { const c = modulos[i].cloneNode(true); c.classList.add('copia'); c.setAttribute('aria-hidden', 'true'); return trilho.appendChild(c); }), [copia] = copias;
  const lugar = i => (modulos[i] || copia).offsetLeft - modulos[0].offsetLeft;
  let deslize, dedo = false, tocou = false, parou;
  const desliza = i => {
    deslize?.kill(); trilho.style.scrollSnapType = 'none';
    const solta = () => { trilho.style.scrollSnapType = ''; deslize = null; };
    deslize = gsap.to(trilho, { scrollLeft: lugar(i), duration: .9, ease: 'power3.inOut', onInterrupt: solta, onComplete: () => { if (i === 6) trilho.scrollLeft = 0; solta(); } });
  };
  // quando a pessoa arrasta, o cartão em que ela parou passa a ser o ativo e o rodízio espera mais
  const confere = () => { clearTimeout(parou); parou = setTimeout(() => {
    if (dedo || deslize || !noCelular.matches) return;
    const k = Math.min(6, Math.round(trilho.scrollLeft / lugar(1))); if (k === 6) trilho.scrollLeft = 0;
    if (emCena && (tocou || k % 6 !== moduloAtual)) ativa(k % 6, 6000);
    tocou = false;
  }, 140); };
  trilho.addEventListener('scroll', confere, { passive: true });
  trilho.addEventListener('touchstart', () => { dedo = tocou = true; clearTimeout(relogio); deslize?.kill(); }, { passive: true });
  ['touchend', 'touchcancel'].forEach(e => trilho.addEventListener(e, () => { dedo = false; confere(); }, { passive: true }));
  const ligacoes = modulos.map(() => ({ base: cria('path', {}, hubSvg), viva: cria('path', { pathLength: 1, class: 'viva' }, hubSvg), sinal: cria('path', { pathLength: 1, class: 'sinal' }, hubSvg), no: cria('circle', { r: 6 }, hubSvg) }));
  const desenhaHub = () => {
    if (!telaGrande.matches) return;
    const n = caixaEm(nucleo, hub);
    modulos.forEach((m, i) => {
      const r = caixaEm(m, hub), esq = i < 3, x1 = esq ? n.left : n.right, x2 = esq ? r.right : r.left, y2 = r.top + r.height / 2, y1 = n.top + n.height * [.3, .5, .7][i % 3], meio = (x1 + x2) / 2, s = Math.sign(x2 - x1), q = Math.min(18, Math.abs(y2 - y1) / 2), v = Math.sign(y2 - y1);
      const d = Math.abs(y2 - y1) < 3 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}H${meio - s * q}Q${meio} ${y1} ${meio} ${y1 + v * q}V${y2 - v * q}Q${meio} ${y2} ${meio + s * q} ${y2}H${x2}`;
      const l = ligacoes[i]; [l.base, l.viva, l.sinal].forEach(p => p.setAttribute('d', d)); l.no.setAttribute('cx', x2); l.no.setAttribute('cy', y2);
    });
  };

  // a animação própria de cada módulo
  const cenas = {
    agenda: m => gsap.timeline().from($$('u', m), { scaleX: 0, transformOrigin: 'left', stagger: .14, duration: .6 }).from($('.novo u', m), { backgroundColor: 'rgba(155,128,239,.1)', duration: .4 }, .6).fromTo($('.novo', m), { x: 0 }, { x: 14, duration: .18, repeat: 3, yoyo: true, ease: 'sine.inOut' }, .7),
    conversa: m => gsap.timeline().from($('.pontos', m), { scale: 0, transformOrigin: 'left bottom', duration: .35, ease: 'back.out(2)' }).fromTo($$('.pontos u', m), { y: 0 }, { y: -6, stagger: { each: .12, repeat: 3, yoyo: true }, duration: .2, ease: 'sine.inOut' }).from($('.balao', m), { scale: 0, transformOrigin: 'right bottom', duration: .5, ease: 'back.out(1.6)' }, 1),
    nota: m => gsap.timeline().from($('.folha', m), { yPercent: 105, duration: .8 }).from($$('.folha u', m), { scaleX: 0, transformOrigin: 'left', stagger: .15, duration: .4 }, .35).from($('.carimbo', m), { scale: 2.1, autoAlpha: 0, rotation: -16, duration: .45, ease: 'power4.in' }, 1),
    banco: m => gsap.timeline().from($$('span u', m), { opacity: 0, x: i => i < 2 ? -24 : 24, stagger: .1, duration: .4 }).from($$('path', m), { strokeDashoffset: 1, stagger: .25, duration: .7, ease: 'power2.inOut' }, .4),
    financeiro: m => gsap.from($$('.m-fin i', m), { scaleY: 0, stagger: .06, duration: .7, ease: 'back.out(1.4)' }),
    ia: m => gsap.timeline().from($$('circle', m), { scale: 0, transformOrigin: '50% 50%', stagger: .15, duration: .5, ease: 'back.out(2)' }).fromTo($$('.vivo', m), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' }, .1).to($$('.vivo', m), { strokeDashoffset: -1, duration: 1.1, ease: 'power2.inOut' }).fromTo($$('.vivo', m), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' })
  };
  // o que aparece sobre a foto quando cada módulo age: ícone, título e detalhe
  const AVISOS = [['agenda', 'Retorno marcado', 'Lara Nogueira, 04/01 às 10:00'], ['conversa', 'Lembrete enviado', 'Beatriz, amanhã às 15:00'], ['nota', 'Nota fiscal emitida', 'NFS-e autorizada'], ['banco', 'Pix identificado', '+ R$ 250,00, ligado ao atendimento'], ['dinheiro', 'Financeiro atualizado', 'Resultado do mês: + R$ 3.600,00'], ['alerta', 'Pendência separada para você', '1 conta a receber em atraso']];
  const aviso = $('#nucleo-aviso'); let moduloAtual = -1, relogio, avisoTl, emCena = false;
  const ativa = (i, espera = 3000) => {
    clearTimeout(relogio); relogio = setTimeout(() => { const n = moduloAtual + 1; if (noCelular.matches) desliza(n); ativa(n % 6); }, espera);
    if (i === moduloAtual) return;
    moduloAtual = i; const [ic, t, d] = AVISOS[i];
    modulos.forEach((m, k) => { m.classList.toggle('ativo', k === i); m.setAttribute('aria-pressed', k === i); });
    ligacoes.forEach((l, k) => gsap.to(l.viva, { strokeDashoffset: k === i ? 0 : 1, duration: .6, ease: 'power2.inOut', overwrite: true }));
    gsap.fromTo(ligacoes[i].sinal, { strokeDashoffset: .16 }, { strokeDashoffset: -1.02, duration: 1.1, ease: 'power1.inOut', overwrite: true });
    copias.forEach((c, k) => c.classList.toggle('ativo', k === i));
    (i < 2 ? [modulos[i], copias[i]] : [modulos[i]]).forEach(m => { m.tl?.progress(1); m.tl = cenas[m.dataset.modulo](m); });
    avisoTl?.kill();
    avisoTl = gsap.timeline().to(aviso, { y: 14, autoAlpha: 0, duration: .2, ease: 'power2.in' }).add(() => { $('use', aviso).setAttribute('href', '#i-' + ic); $('b', aviso).textContent = t; $('em', aviso).textContent = d; }).fromTo(aviso, { y: 26, scale: .94 }, { y: 0, scale: 1, autoAlpha: 1, duration: .55, ease: 'back.out(1.6)' });
  };
  // ao clicar/tocar em um cartão, ele entra em foco (no celular também desliza para ele), atualiza o aviso na foto e segura o rodízio por mais tempo
  const escolhe = (i, destino = i) => { clearTimeout(parou); tocou = false; ativa(i, 6000); if (noCelular.matches) desliza(destino); };
  // com o ponteiro sobre um cartão, o rodízio espera
  modulos.forEach((m, i) => {
    m.setAttribute('role', 'button'); m.setAttribute('tabindex', '0'); m.setAttribute('aria-pressed', 'false');
    m.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { ativa(i); clearTimeout(relogio); } });
    m.addEventListener('pointerleave', e => e.pointerType === 'mouse' && ativa(i));
    m.addEventListener('click', e => { escolhe(i); if (e.detail > 0 && matchMedia('(hover: hover) and (pointer: fine)').matches && m.matches(':hover')) clearTimeout(relogio); });
    m.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolhe(i); } });
  });
  copias.forEach((c, i) => c.addEventListener('click', () => escolhe(i, i === 0 ? 6 : 1)));
  ScrollTrigger.create({ trigger: hub, start: () => noCelular.matches ? `top+=${trilho.offsetTop} 85%` : 'top 70%', end: 'bottom 20%', onToggle: s => { emCena = s.isActive; emCena ? ativa(Math.max(moduloAtual, 0)) : clearTimeout(relogio); } });
  gsap.set(ligacoes.map(l => l.no), { scale: 0, transformOrigin: '50% 50%' });
  mm.add('(min-width: 1181px)', () => {
    gsap.timeline({ scrollTrigger: naTela(hub, { start: 'top 75%' }) }).from(nucleo, { clipPath: 'inset(18% 24% 18% 24% round 60px)', scale: .9, duration: 1.2, ease: 'expo.out', clearProps: 'clipPath,transform' })
      .from(modulos, { x: i => (i < 3 ? 90 : -90), opacity: 0, duration: .9, stagger: { each: .09, from: 'center' }, ease: 'expo.out', clearProps: 'transform,opacity' }, .2).to(ligacoes.map(l => l.no), { scale: 1, duration: .4, stagger: .06, ease: 'back.out(3)' }, .8).from(ligacoes.map(l => l.base), { opacity: 0, duration: .5 }, .7);
  });
  gsap.fromTo('.nucleo img', { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: nucleo, start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------- No seu bolso: o celular fica, as telas passam ---------- */
  function marcaPasso(i) {
    $$('.bolso-indice button').forEach((b, k) => { b.classList.toggle('atual', k === i); b.classList.toggle('feito', k < i); k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    $$('#fone-bolso [data-aba]').forEach(s => s.classList.toggle('ativo', s.dataset.aba.split(',').includes(String(i))));
    const ant = $('.bolso-seta.ant'), prox = $('.bolso-seta.prox');
    if (ant) ant.disabled = i <= 0;
    if (prox) prox.disabled = i >= 6;
  }
  (() => {
    const trilhoBolso = $('#bolso-trilho'), telas = $$('[data-tela]'), textos = $$('[data-passo]'), pecas = $$('.peca'), n = telas.length, etapas = $$('.nota-etapas div'), rotNota = $('.nota-botao span'), fone = $('#fone-bolso');
    const inicio = Array.from({ length: n }, (_, i) => i / n);
    const passoCentro = i => (i + .5) / n;
    const comMouse = matchMedia('(hover: hover) and (pointer: fine)');
    const emCelular = matchMedia('(max-width: 767px)');
    gsap.set(telas, { xPercent: i => i ? 100 : 0, autoAlpha: i => i ? 0 : 1 });
    gsap.set(textos, { autoAlpha: i => i ? 0 : 1 });
    gsap.set(pecas, { autoAlpha: 0 });
    gsap.set(fone, { transformPerspective: 1400 });
    // o que cada tela faz ao chegar
    const cenaNota = gsap.timeline({ paused: true }).call(() => { rotNota.textContent = 'Emitir nota'; }).set(etapas, { opacity: .3 }).fromTo('.nota-botao', { scale: 1 }, { scale: .93, duration: .12, repeat: 1, yoyo: true }, .7)
      .to(etapas, { opacity: 1, duration: .3, stagger: .45 }, .95).fromTo(etapas.map(e => e.firstElementChild), { scale: .4 }, { scale: 1, duration: .4, stagger: .45, ease: 'back.out(3)' }, .95).call(() => { rotNota.textContent = 'Nota emitida'; }, null, 2.1);
    const aoChegar = {
      4: () => cenaNota.restart(),
      5: () => gsap.fromTo('.app-prev .tr', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut', overwrite: true }),
      6: () => gsap.fromTo('.app-meses i', { scaleY: 0 }, { scaleY: 1, duration: .6, stagger: .06, ease: 'back.out(1.4)', overwrite: true })
    };
    let atual = -1;
    // a troca corre no próprio tempo, sem deixar duas telas ou dois textos sobrepostos
    const vai = i => {
      i = Math.max(0, Math.min(n - 1, i));
      if (i === atual) return;
      const dir = i > atual ? 1 : -1, antes = atual; atual = i; marcaPasso(i);
      telas.forEach((t, k) => {
        if (antes < 0) gsap.set(t, { xPercent: k < i ? -30 : k > i ? 100 : 0, autoAlpha: k === i ? 1 : 0 });
        else if (k === i) gsap.fromTo(t, { xPercent: 100 * dir, autoAlpha: 1 }, { xPercent: 0, autoAlpha: 1, duration: .45, ease: 'power3.out', overwrite: true });
        else if (k === antes) gsap.to(t, { xPercent: -30 * dir, autoAlpha: 0, duration: .38, ease: 'power2.inOut', overwrite: true });
        else gsap.set(t, { xPercent: k < i ? -30 : 100, autoAlpha: 0, overwrite: true });
      });
      textos.forEach((t, k) => {
        if (antes < 0) gsap.set(t, { y: 0, autoAlpha: k === i ? 1 : 0 });
        else if (k === i) gsap.fromTo(t, { y: 24 * dir, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .38, delay: .12, ease: 'power2.out', overwrite: true });
        else gsap.to(t, { autoAlpha: 0, y: -18 * dir, duration: .12, ease: 'power2.in', overwrite: true });
      });
      pecas.forEach((p, k) => {
        if (emCelular.matches) { gsap.set(p, { autoAlpha: 0, overwrite: true }); return; }
        if (k === i) gsap.fromTo(p, { x: p.matches('.d') ? -50 : 50, scale: .75, autoAlpha: 0 }, { x: 0, scale: 1, autoAlpha: 1, duration: .55, delay: antes < 0 ? 0 : .22, ease: 'back.out(1.5)', overwrite: true });
        else gsap.to(p, { autoAlpha: 0, scale: .85, duration: .15, overwrite: true });
      });
      if (i !== 4) cenaNota.pause(0);
      aoChegar[i]?.();
    };
    vai(0);

    let st = null, ignorarAte = 0, ticks = 0, tickDir = 0, ultimoTick = 0;
    const alvoScroll = i => st ? st.start + passoCentro(i) * (st.end - st.start) : 0;
    const rolaParaTela = i => {
      if (!st) return;
      ticks = 0;
      ignorarAte = Date.now() + 650;
      vai(i);
      const y = alvoScroll(i);
      if (lenis) lenis.scrollTo(y, { duration: .45 });
      else scrollTo({ top: y, behavior: 'smooth' });
    };

    // Desktop e tablet: palco preso na rolagem; no mouse, 2 cliques da rodinha trocam 1 tela
    mm.add('(min-width: 768px)', () => {
      if (pecas[atual]) gsap.set(pecas[atual], { autoAlpha: 1, x: 0, scale: 1 });
      st = ScrollTrigger.create({
        trigger: trilhoBolso, start: 'top top', end: 'bottom bottom', scrub: lenis ? true : .35,
        onUpdate: s => {
          if (Date.now() < ignorarAte) return;
          let i = 0; inicio.forEach((v, k) => { if (s.progress >= v) i = k; });
          vai(i);
        },
        animation: gsap.timeline({ defaults: { ease: 'none', duration: 1 } }).fromTo(fone, { rotationY: -14, rotationX: 5 }, { rotationY: 14, rotationX: -4 }, 0)
      });
      const ent = gsap.from('.bolso-fone', { yPercent: 12, scale: .9, ease: 'none', scrollTrigger: { trigger: trilhoBolso, start: 'top 80%', end: 'top top', scrub: true } });

      const aoRolarRoda = e => {
        if (!comMouse.matches || e.ctrlKey || e.metaKey || Math.abs(e.deltaY) < 4 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        const r = trilhoBolso.getBoundingClientRect();
        if (r.top > 2 || r.bottom < innerHeight - 2) { ticks = 0; return; }
        // trackpad contínuo continua no scroll normal
        if (e.deltaMode !== 1 && Math.abs(e.deltaY) < 50) return;
        const dir = Math.sign(e.deltaY);
        if ((dir < 0 && atual <= 0) || (dir > 0 && atual >= n - 1)) { ticks = 0; return; }
        e.preventDefault();
        e.stopPropagation();
        const agora = Date.now();
        if (agora - ultimoTick > 900 || dir !== tickDir) { ticks = 0; tickDir = dir; }
        ultimoTick = agora;
        ticks++;
        if (ticks >= 2) rolaParaTela(atual + dir);
      };
      addEventListener('wheel', aoRolarRoda, { passive: false, capture: true });

      return () => {
        removeEventListener('wheel', aoRolarRoda, { capture: true });
        ent.scrollTrigger?.kill(); ent.kill();
        st?.kill(); st = null;
        gsap.set(fone, { clearProps: 'transform' });
      };
    });

    // Celular: sem sticky/scroll preso — troca por setas, bolinhas ou swipe horizontal
    mm.add('(max-width: 767px)', () => {
      gsap.set(fone, { rotationY: 0, rotationX: 0, scale: 1 });
      gsap.set(pecas, { autoAlpha: 0 });
      let tx = 0, ty = 0, tocando = false;
      const onStart = e => { if (e.touches.length !== 1) return; tocando = true; tx = e.touches[0].clientX; ty = e.touches[0].clientY; };
      const onEnd = e => {
        if (!tocando || !e.changedTouches.length) return;
        tocando = false;
        const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) vai(atual + (dx < 0 ? 1 : -1));
      };
      const onCancel = () => { tocando = false; };
      fone.addEventListener('touchstart', onStart, { passive: true });
      fone.addEventListener('touchend', onEnd, { passive: true });
      fone.addEventListener('touchcancel', onCancel, { passive: true });
      return () => {
        fone.removeEventListener('touchstart', onStart);
        fone.removeEventListener('touchend', onEnd);
        fone.removeEventListener('touchcancel', onCancel);
      };
    });

    // a aura nasce junto com o celular: o contorno sobe pelos dois lados, fecha no topo e solta uma onda pelo fundo
    gsap.timeline({ scrollTrigger: naTela('.bolso-fone', { start: 'top 72%' }) }).fromTo('#contorno', { '--a': '-14deg' }, { '--a': '180deg', duration: 1.3, ease: 'power2.inOut' }, 0).fromTo('.halo', { scale: .3, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.5, ease: 'power2.out' }, .2)
      .add(() => { const c = fone.getBoundingClientRect(); est.ox = c.left + c.width / 2; est.oy = c.top + c.height * .3; gsap.fromTo(est, { onda: 0 }, { onda: 1, duration: 1.5, ease: 'power2.out', onComplete: () => { est.onda = 0; } }); }, 1.15)
      .to('#contorno', { scale: 1.035, duration: .16, repeat: 1, yoyo: true, ease: 'sine.inOut' }, 1.2);

    $$('.bolso-indice button').forEach((b, i) => b.addEventListener('click', () => emCelular.matches || !st ? vai(i) : rolaParaTela(i)));
    $('.bolso-seta.ant')?.addEventListener('click', () => vai(atual - 1));
    $('.bolso-seta.prox')?.addEventListener('click', () => vai(atual + 1));
    gsap.from('#t-bolso', { scale: .72, ease: 'none', scrollTrigger: { trigger: '#t-bolso', start: 'top 100%', end: 'top 35%', scrub: .5 } });
  })();

  /* ---------- Celular e computador: entram uma vez, e o primeiro recebimento se marca sozinho ---------- */
  gsap.timeline({ scrollTrigger: naTela('#duas', { start: 'top 70%' }) }).from('.monitor-todo', { y: 70, autoAlpha: 0, duration: 1, ease: 'expo.out' }).from('#duas .fone', { y: 110, autoAlpha: 0, duration: 1, ease: 'expo.out' }, .2);
  ScrollTrigger.create({ trigger: '#duas .fone', start: 'center 85%', once: true, onEnter: () => gsap.delayedCall(1.1, () => mexeu || recebe(0)) });

  /* ---------- Inteligência artificial: o fio corre, a tarefa se escreve, o visto aparece ---------- */
  (() => {
    const itens = $$('.tarefas li'), estTexto = $('#console-estado'), eixo = innerWidth < 768 ? 'scaleY' : 'scaleX';
    itens.forEach(li => { const b = $('b', li); b.dataset.txt = b.textContent; b.setAttribute('role', 'text'); b.setAttribute('aria-label', b.textContent); });
    const zera = tl => tl.set(itens.map(l => $('.t-marca', l)), { backgroundColor: 'rgba(155,128,239,.2)' }).set(itens.map(l => $('.t-marca .ico', l)), { scale: 0 }).set($$('.tarefas p'), { opacity: 0, y: 8 }).set(itens.map(l => $('.t-fio u', l)), { [eixo]: 0 })
      .call(() => { itens.map(l => $('b', l)).map(b => { b.textContent = b.dataset.txt; b.style.minHeight = ''; return [b, b.offsetHeight]; }).forEach(([b, h]) => { b.style.minHeight = h + 'px'; b.textContent = ''; }); /* a altura fica reservada: a página não pula enquanto o texto se escreve */ itens.forEach(l => { l.classList.remove('ligada', 'agora'); }); estTexto.textContent = 'Trabalhando'; estTexto.classList.add('ativo'); });
    const escreve = (tl, li, t) => {
      const b = $('b', li), txt = b.dataset.txt, o = { n: 0 };
      tl.call(() => { itens.forEach(l => l.classList.toggle('agora', l === li)); li.classList.add('ligada'); }, null, t)
        .fromTo($('.t-fio i', li), { xPercent: -100, opacity: 1 }, { xPercent: 0, duration: .55, ease: 'power2.inOut', immediateRender: false }, t).to($('.t-fio i', li), { opacity: 0, duration: .2 }, t + .5).to($('.t-fio u', li), { [eixo]: 1, duration: .55, ease: 'power2.inOut' }, t)
        .to($('.t-marca', li), { backgroundColor: '#9b80ef', duration: .2 }, t + .5).fromTo($('.t-marca', li), { scale: 1 }, { scale: 1.16, duration: .16, repeat: 1, yoyo: true }, t + .5).to($('.t-marca .ico', li), { scale: 1, duration: .4, ease: 'back.out(3)' }, t + .55)
        .to(o, { n: txt.length, duration: txt.length * .015, ease: 'none', onStart: () => b.classList.add('digitando'), onUpdate: () => { b.textContent = txt.slice(0, Math.round(o.n)); }, onComplete: () => b.classList.remove('digitando') }, t + .5)
        .to($('p', li), { opacity: 1, y: 0, duration: .4 }, t + .95);
    };
    const termina = tl => tl.call(() => { itens.forEach(l => { l.classList.remove('agora'); $('b', l).style.minHeight = ''; }); estTexto.textContent = 'Tudo em dia'; estTexto.classList.remove('ativo'); }).fromTo('.console-simb', { rotation: 0 }, { rotation: 360, duration: .9, ease: 'back.out(1.3)' });
    const tl = gsap.timeline({ paused: true }); zera(tl); itens.forEach((li, i) => escreve(tl, li, .2 + i * 1.25)); termina(tl);
    if (innerWidth >= 768) ScrollTrigger.create({ trigger: '#tarefas', start: 'top 72%', once: true, onEnter: () => tl.play(0) });
    else { // no celular a lista é mais alta que a tela: cada tarefa se escreve quando chega, senão a pessoa rola por linhas vazias
      zera(gsap.timeline());
      itens.forEach((li, i) => ScrollTrigger.create({ trigger: li, start: 'top 82%', once: true, onEnter: () => { const s = gsap.timeline(); escreve(s, li, 0); if (i === itens.length - 1) termina(s); } }));
    }
    $('#repetir').addEventListener('click', () => tl.play(0));
    gsap.from('#console', { y: 90, scale: .95, ease: 'none', scrollTrigger: { trigger: '#console', start: 'top bottom', end: 'top 55%', scrub: true } });
  })();

  /* ---------- Contabilidade e preço: a linha corre pelos passos até o contador; os planos sobem ---------- */
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#passos', start: 'top 78%', end: 'top 42%', scrub: .5 } })
    .fromTo('#passos', { '--linha-ate': 0 }, { '--linha-ate': 1, duration: 1 }, 0).from('#passos li:not(.passo-contador)', { opacity: .2, duration: .2, stagger: .22 }, .04).from('.passo-contador', { scale: .92, duration: .28 }, .7);
  gsap.from('.plano', { y: 60, autoAlpha: 0, stagger: .15, clearProps: 'all', scrollTrigger: naTela('#planos') });
  // abrir uma resposta muda a altura da página
  $$('#lista-perguntas details').forEach(d => d.addEventListener('toggle', () => ScrollTrigger.refresh()));

  /* ---------- Para quem: as ilustrações se desenham ---------- */
  gsap.timeline({ scrollTrigger: naTela('#leque') }).from('.leque-item', { xPercent: i => 40 + i % 5 * 25, autoAlpha: 0, stagger: .07, duration: .9, ease: 'expo.out', clearProps: 'transform' }).from('.leque-item path', { strokeDashoffset: 1, duration: 1.1, stagger: .05, ease: 'power2.inOut' }, .25).from('.leque-item circle', { scale: 0, transformOrigin: '50% 50%', stagger: .08, duration: .4, ease: 'back.out(3)' }, .9);
  leque.forEach(i => i.addEventListener('pointerenter', () => gsap.fromTo($$('path', i), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .9, stagger: .1, ease: 'power2.inOut', overwrite: true })));

  /* ---------- Nova rotina: do emaranhado ao fluxo ---------- */
  const passo = { t: 0 };
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#rotina', start: 'top 72%', end: 'center 45%', scrub: .7 } })
    .to(passo, { t: 1, duration: 1, ease: 'power1.inOut', onUpdate: () => pintaFios(passo.t) }, 0)
    .fromTo('.rotina-no', { rotation: -90, scale: .7 }, { rotation: 0, scale: 1, duration: 1 }, 0)
    ;
  mm.add('(min-width: 768px)', () => { gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#rotina', start: 'top 60%', end: 'center 45%', scrub: .7 } }).fromTo('.com li', { opacity: .1, x: 34 }, { opacity: 1, x: 0, duration: .3, stagger: .13 }); });
  // no celular é um trilho: o emaranhado entra no símbolo e sai como uma linha só, que acende item por item
  mm.add('(max-width: 767px)', () => {
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.com ul', start: 'top 78%', end: 'bottom 62%', scrub: .4 } }).fromTo('.com ul', { '--ate': 0 }, { '--ate': 1, duration: 1 }, 0).fromTo('.com li', { '--aceso': 0, opacity: .35 }, { '--aceso': 1, opacity: 1, duration: .12, stagger: .2 }, .02);
  });
  vivoEnquantoVisivel(gsap.timeline({ paused: true }).fromTo('.fios-cel .luz', { strokeDashoffset: .1 }, { strokeDashoffset: -1.02, duration: 2.4, ease: 'none', stagger: { each: .45, repeat: -1 } }), '.sem');
  vivoEnquantoVisivel(gsap.timeline({ paused: true }).fromTo('#fios .luz', { strokeDashoffset: .06 }, { strokeDashoffset: -1.02, duration: 2.6, ease: 'none', stagger: { each: .5, repeat: -1 } }), '#rotina');
  gsap.from('#t-rotina', { x: -70, autoAlpha: 0, scrollTrigger: naTela('#t-rotina', { start: 'top 84%' }) });

  /* ---------- Chamada final: o N do fundo é conduzido por guiaN ---------- */
  gsap.timeline({ scrollTrigger: naTela('.final', { start: 'top 45%' }) }).from(palavras($('#t-final')), { opacity: 0, y: 40, duration: .8, stagger: .04 }).from('.final .intro', { autoAlpha: 0, y: 20 }, .5).from('.final .botao', { scale: .7, autoAlpha: 0, ease: 'back.out(1.8)', clearProps: 'all' }, .7);

  /* ---------- Item atual do menu, luz do ponteiro e medidas ---------- */
  $$('.topo-nav a').forEach(a => { const s = $(a.hash); ScrollTrigger.create({ trigger: s, start: 'top 50%', end: 'bottom 50%', onToggle: t => { a.classList.toggle('atual', t.isActive); t.isActive ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); } }); });
  $$('.ilumina, .botao.grande').forEach(el => el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', e.clientX - r.left + 'px'); el.style.setProperty('--my', e.clientY - r.top + 'px'); }));
  ScrollTrigger.addEventListener('refresh', desenhaHub); desenhaHub();
  ScrollTrigger.sort(); // as cenas presas são criadas fora da ordem da página
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  $$('img[loading="lazy"]').forEach(i => i.addEventListener('load', () => ScrollTrigger.refresh(), { once: true }));
})();
