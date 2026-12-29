'use strict';
/* Draft Orçamentos — app instalável (PWA). Dados: localStorage + Supabase (opcional, compartilhado). */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:2}).format(v||0);
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)?n:0};
const pad=n=>String(n).padStart(2,'0');
const fmtD=d=>pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
const dm=iso=>{if(!iso)return'';const[a,b,c]=iso.split('-');return c+'/'+b+'/'+a};
const uid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2,9));
const L1=v=>String(v==null?'':v).replace(/\u00a0/g,' ').replace(/\u2212/g,'-').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/[^\x00-\xFF]/g,'?');
const STATUS=['Rascunho','Enviada','Aceita','Recusada'];

/* ---------- catálogo padrão (tudo editável nas abas Equipamentos e Tabela) ---------- */
const DEF_CAT=()=>({
  config:{empresa:'Draft Films',fone:'',validade:7,pagamento:'Pix à vista',operador:500,assistente:250,margem:40,imposto:6,sinal:50,saldoTxt:'no dia da entrega do material',prazo:'a combinar'},
  equip:[
    {id:'e1',grupo:'Sony',nome:'Sony a7S II',preco:180},{id:'e2',grupo:'Sony',nome:'Lente Sony 28mm f/2',preco:60},
    {id:'e3',grupo:'Sony',nome:'Viltrox 16mm f/1.8',preco:80},{id:'e4',grupo:'Sony',nome:'Gimbal Scorp 2',preco:70},
    {id:'e5',grupo:'Sony',nome:'Kit Bateria V-Mount',preco:50},{id:'e6',grupo:'Sony',nome:'Monitor Feelworld F6',preco:35},
    {id:'e7',grupo:'PTZ',nome:'3x Câmera Neoid USB Pro G2',preco:220},
    {id:'e8',grupo:'Áudio',nome:'Hollyland Pyro S',preco:70},{id:'e9',grupo:'Áudio',nome:'Zoom PodTrak P4',preco:50},{id:'e10',grupo:'Áudio',nome:'Behringer UM2',preco:30},
    {id:'e11',grupo:'Drone',nome:'Drone DJI Mini 5 Pro',preco:250}
  ],
  servicos:[
    {id:'aereo',grupo:'Pacotes de captação',nome:'Captação aérea',desc:'Até 2h de captação: piloto, drone e até 3 baterias',unidade:'diária 2h',tipo:'Drone',min:0,medio:0,max:0,preco:0,main:1,
      scope:['Planejamento de voo: definição dos melhores ângulos, movimentos e pontos de interesse antes da operação.','Operação profissional: piloto, drone e até três baterias para uma janela total de captação de até duas horas.','Imagens do imóvel e do entorno: fachada, acessos, implantação, vizinhança, vistas e diferenciais de localização.','Movimentos cinematográficos: aproximação, afastamento, órbita, panorâmica, travelling aéreo e tomadas verticais.','Entrega dos arquivos: material bruto selecionado, organizado e disponibilizado em alta resolução e color correction.'],
      cond:'Operação condicionada ao clima, à segurança e às regras aplicáveis ao local. Reagendamento por chuva ou vento inviável. Deslocamento fora da cidade sob consulta.'},
    {id:'filmagem',grupo:'Pacotes de captação',nome:'Filmagem profissional',desc:'Até 4h de captação: câmera, lentes, iluminação e microfones',unidade:'diária 4h',tipo:'Filmmaker',min:0,medio:0,max:0,preco:0,main:1,
      scope:['Operador e setup de câmera: câmera profissional, lentes e acessórios de estabilização adequados à locação, iluminação, microfones.','Captação interna e externa: ambientes, fachada, detalhes construtivos, acabamentos e diferenciais do imóvel.','Direção visual: orientação de enquadramento, posicionamento e ritmo para obter imagens consistentes.','Entrega dos arquivos: material bruto selecionado, organizado e disponibilizado em alta resolução. Color correction.'],
      cond:'Hora adicional e deslocamento fora da cidade sob consulta. Não inclui edição, roteiro, atores. Formatos vertical e horizontal.'},
    {id:'freela',grupo:'Filmmaker',nome:'Freela para produtoras',desc:'Câmera, operação e drone',unidade:'diária',tipo:'Freela produtora',min:600,medio:700,max:800,preco:700,main:1},
    {id:'diaria',grupo:'Filmmaker',nome:'Diária de captação',desc:'Evento, institucional ou conteúdo',unidade:'diária',tipo:'Filmmaker',min:600,medio:800,max:1000,preco:800,main:1},
    {id:'drone',grupo:'Filmmaker',nome:'Drone (adicional)',desc:'Adicional na diária',unidade:'adicional',tipo:'Drone',min:300,medio:400,max:500,preco:400,main:0},
    {id:'mensalf',grupo:'Filmmaker',nome:'Mensal recorrente',desc:'Gravações fixas para redes',unidade:'mês',tipo:'Filmmaker',min:1500,medio:2000,max:2500,preco:2000,main:1},
    {id:'live',grupo:'Transmissão',nome:'Live',desc:'3 câmeras, gravação e apoio',unidade:'evento',tipo:'Transmissão',min:1200,medio:1500,max:1800,preco:1500,main:1},
    {id:'livecob',grupo:'Transmissão',nome:'Live + Cobertura',desc:'Drone, filmmaker e vídeo resumo',unidade:'evento',tipo:'Transmissão',min:2000,medio:2500,max:3000,preco:2500,main:1},
    {id:'parceria',grupo:'Transmissão',nome:'Parceria mensal',desc:'Lives e gravações recorrentes',unidade:'mês',tipo:'Transmissão',min:3500,medio:4250,max:5000,preco:4250,main:1},
    {id:'operador',grupo:'Transmissão',nome:'Operador (uso interno)',desc:'Só para parceiros com estrutura',unidade:'diária',tipo:'Transmissão',min:400,medio:450,max:500,preco:450,main:1,interno:1},
    {id:'edicao',grupo:'Adicionais',nome:'Edição',desc:'Item à parte, preço livre',unidade:'item',tipo:'Edição',min:0,medio:0,max:0,preco:0,main:0},
    {id:'hextra',grupo:'Adicionais',nome:'Hora extra',desc:'Preço livre',unidade:'hora',tipo:'',min:0,medio:0,max:0,preco:0,main:0}
  ]
});
const NEW_Q=(cfg)=>({id:uid(),criado:new Date().toISOString(),status:'Rascunho',modo:'pacote',cliente:'',contato:'',tipoServ:'',evento:'',data:'',ini:'',fim:'',local:'',
  diarias:1,assist:0,custoManual:'',equipSel:[],extras:[],pacotes:{},margem:cfg.margem,imposto:cfg.imposto,desconto:0,sinal:cfg.sinal,saldoTxt:cfg.saldoTxt,prazo:cfg.prazo,
  pagamento:cfg.pagamento,validade:cfg.validade,obs:'',tipoProp:'Detalhada'});

/* ---------- estado e armazenamento ---------- */
const S={tab:'Calcular',cat:null,quotes:[],cur:null,user:null,sb:null,online:false,pend:new Set(),pendCat:false,msg:''};
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const cfgOK=()=>{const c=window.DRAFT_CONFIG||{};return !!(c.SUPABASE_URL&&c.SUPABASE_ANON_KEY&&window.supabase)};
function setSync(t,c){const e=$('sync');e.textContent=t;e.className='pill '+(c||'')}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2400)}

function mergeCat(c){const d=DEF_CAT();c=c||{};return{config:Object.assign(d.config,c.config||{}),equip:c.equip||d.equip,servicos:c.servicos||d.servicos}}
async function remoteLoad(){
  const a=await S.sb.from('catalogo').select('dados').eq('id','main').maybeSingle();
  if(!a.error&&a.data&&!S.pendCat)S.cat=mergeCat(a.data.dados);
  const b=await S.sb.from('orcamentos').select('id,dados').order('atualizado_em',{ascending:false});
  if(b.error)throw b.error;
  const map=new Map(b.data.map(r=>[r.id,r.dados]));
  S.pend.forEach(id=>{const l=S.quotes.find(q=>q.id===id);if(l)map.set(id,l)});
  S.quotes=[...map.values()].sort((x,y)=>(y.criado||'').localeCompare(x.criado||''));
  LS.set('dq',S.quotes);LS.set('dc',S.cat);
}
async function pushPending(){
  if(!S.online)return;
  try{
    if(S.pendCat){const r=await S.sb.from('catalogo').upsert({id:'main',dados:S.cat,atualizado_em:new Date().toISOString()});if(r.error)throw r.error;S.pendCat=false}
    for(const id of [...S.pend]){const q=S.quotes.find(x=>x.id===id);
      if(!q){const r=await S.sb.from('orcamentos').delete().eq('id',id);if(r.error)throw r.error}
      else{const r=await S.sb.from('orcamentos').upsert({id,dados:q,atualizado_em:new Date().toISOString()});if(r.error)throw r.error}
      S.pend.delete(id)}
    setSync('sincronizado','on')
  }catch(e){setSync('sem sincronizar','err')}
  LS.set('dp',[...S.pend]);LS.set('dpc',S.pendCat)
}
function saveCat(){LS.set('dc',S.cat);S.pendCat=true;LS.set('dpc',true);pushPending()}
function saveQuote(q){const i=S.quotes.findIndex(x=>x.id===q.id);const c=JSON.parse(JSON.stringify(q));if(i<0)S.quotes.unshift(c);else S.quotes[i]=c;
  LS.set('dq',S.quotes);S.pend.add(q.id);LS.set('dp',[...S.pend]);pushPending()}
function delQuote(id){S.quotes=S.quotes.filter(x=>x.id!==id);LS.set('dq',S.quotes);S.pend.add(id);LS.set('dp',[...S.pend]);pushPending()}

/* ---------- cálculo ---------- */
function calc(q){
  const cfg=S.cat.config,eq=S.cat.equip,sv=S.cat.servicos;
  const dias=Math.max(1,num(q.diarias)||1);
  const r={lines:[],custo:null,lucro:null,margemReal:null,imposto:0,sub:0,desc:0,total:0,serv:q.tipoServ||'',mo:0,equipCusto:0,extras:0};
  if(q.modo==='custo'){
    const sel=eq.filter(e=>q.equipSel.includes(e.id));
    r.equipCusto=sel.reduce((a,e)=>a+num(e.preco),0)*dias;
    r.mo=(num(cfg.operador)+num(q.assist)*num(cfg.assistente))*dias;
    r.extras=q.extras.reduce((a,x)=>a+num(x.v),0);
    r.custo=r.equipCusto+r.mo+r.extras;
    const base=r.custo*(1+num(q.margem)/100);
    r.imposto=base*num(q.imposto)/100;
    r.sub=base+r.imposto;
    r.desc=Math.min(r.sub,Math.max(0,num(q.desconto)));
    r.total=r.sub-r.desc;
    r.lucro=r.total-(r.total>0?r.imposto*(r.total/r.sub):0)-r.custo;
    r.margemReal=r.total>0?r.lucro/r.total:0;
    const scope=[];
    if(sel.length)scope.push('Equipamentos: '+sel.map(e=>e.nome).join(', ')+'.');
    scope.push('Equipe: operador'+(num(q.assist)>0?' + '+num(q.assist)+' assistente(s)':'')+'.');
    scope.push('Período: '+dias+' diária(s) de captação.');
    q.extras.filter(x=>x.d).forEach(x=>scope.push('Incluso: '+x.d+'.'));
    r.lines=[{n:q.tipoServ||'Serviço audiovisual',q:1,p:r.sub,sub:r.sub,main:1,scope}];
  }else{
    sv.forEach(s=>{const it=q.pacotes[s.id];if(!it||!it.on)return;
      const qt=Math.max(1,num(it.q)||1),p=num(it.p);r.custoTab=(r.custoTab||0)+qt*num(s.custo);r.lines.push({n:s.nome,q:qt,p,sub:qt*p,main:s.main,scope:s.scope,cond:s.cond,d:s.desc,t:s.tipo})});
    (q.extras||[]).forEach(x=>{if(x.d&&num(x.v))r.lines.push({n:x.d,q:1,p:num(x.v),sub:num(x.v),main:0})});
    r.sub=r.lines.reduce((a,l)=>a+l.sub,0);
    r.desc=Math.min(r.sub,Math.max(0,num(q.desconto)));
    r.total=r.sub-r.desc;
    r.imposto=r.total*num(q.imposto)/100;
    const man=q.custoManual===''||q.custoManual==null?null:num(q.custoManual);
    r.custo=man!=null?man:(r.custoTab>0?r.custoTab:null);
    if(r.custo!=null){r.lucro=r.total-r.imposto-r.custo;r.margemReal=r.total>0?r.lucro/r.total:0}
    const byT={};r.lines.forEach(l=>{if(l.t)byT[l.t]=(byT[l.t]||0)+l.sub});
    r.serv=q.tipoServ||Object.keys(byT).sort((a,b)=>byT[b]-byT[a])[0]||'';
  }
  r.pct=Math.min(100,Math.max(0,num(q.sinal)));
  r.sinal=Math.round(r.total*r.pct)/100;r.saldo=r.total-r.sinal;
  return r;
}
function snapshotTotals(q){const r=calc(q);q.total=r.total;q.custo=r.custo;q.lucro=r.lucro;q.servResumo=r.serv||q.tipoServ||'';return r}

/* ---------- interface ---------- */
const TABS=['Calcular','Equipamentos','Resumo','Proposta','Histórico','Dashboard','Tabela'];
function drawTabs(){$('tabs').innerHTML=TABS.map(t=>`<button data-t="${t}" class="${t===S.tab?'on':''}">${t}${t==='Histórico'?' ('+S.quotes.length+')':''}</button>`).join('')}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){S.tab=b.dataset.t;render();window.scrollTo(0,0)}};
function updBar(){const show=['Calcular','Resumo','Proposta'].includes(S.tab);$('bar').hidden=!show;if(!show)return;const r=calc(S.cur);$('barv').textContent=brl(r.total)}
$('barb').onclick=()=>{S.cur.tipoServ=S.cur.tipoServ||'';snapshotTotals(S.cur);saveQuote(S.cur);toast('Orçamento salvo');drawTabs()};

function render(){
  drawTabs();
  const v=$('view');
  if(S.needLogin){v.innerHTML=loginView();bindLogin();$('bar').hidden=true;return}
  ({Calcular:vCalc,Equipamentos:vEquip,Resumo:vResumo,Proposta:vProp,'Histórico':vHist,Dashboard:vDash,Tabela:vTab})[S.tab](v);
  updBar();
}
const opt=(arr,val)=>arr.map(a=>`<option ${a===val?'selected':''}>${esc(a)}</option>`).join('');
const TIPOS=['Live / transmissão','Filmmaker (captação)','Captação aérea','Evento','Vídeo institucional','Conteúdo para redes','Casamento','Show / festival','Igreja / culto','Outro'];

function vCalc(v){
  const q=S.cur,cfg=S.cat.config;
  v.innerHTML=`<div class="seg two" id="modo"><button data-m="pacote" class="${q.modo==='pacote'?'on':''}">Por pacote</button><button data-m="custo" class="${q.modo==='custo'?'on':''}">Por custo + margem</button></div>
  <div class="card"><h3>Cliente &amp; evento</h3>
    <label>NOME DO CLIENTE</label><input data-f="cliente" value="${esc(q.cliente)}" autocomplete="off">
    <label>WHATSAPP / CONTATO</label><input data-f="contato" value="${esc(q.contato)}" inputmode="tel">
    <label>TIPO DE SERVIÇO</label><select data-f="tipoServ"><option value="">Selecione</option>${opt(TIPOS,q.tipoServ)}</select>
    <label>EVENTO / PROJETO</label><input data-f="evento" value="${esc(q.evento)}">
    <div class="row"><div><label>DATA</label><input type="date" data-f="data" value="${esc(q.data)}"></div><div><label>LOCAL</label><input data-f="local" value="${esc(q.local)}"></div></div>
    <div class="row"><div><label>INÍCIO</label><input type="time" data-f="ini" value="${esc(q.ini)}"></div><div><label>FIM</label><input type="time" data-f="fim" value="${esc(q.fim)}"></div></div>
  </div>
  <div id="modoBox"></div>
  <div class="card"><h3>Ajustes</h3>
    <div class="sl"><span>Desconto (R$)</span></div><input data-f="desconto" type="number" inputmode="decimal" min="0" value="${esc(q.desconto)}">
    <div class="sl"><span>Imposto / NF</span><b id="vi">${q.imposto}%</b></div><input type="range" data-f="imposto" min="0" max="20" step="0.5" value="${q.imposto}">
    <div id="mg" ${q.modo==='custo'?'':'hidden'}><div class="sl"><span>Margem de lucro</span><b id="vm">${q.margem}%</b></div><input type="range" data-f="margem" min="0" max="150" step="1" value="${q.margem}"></div>
    <p class="hint" style="margin-top:10px">Os valores padrão (margem, imposto, diária do operador) mudam na aba Equipamentos.</p>
  </div>`;
  drawModo();
  v.oninput=e=>{const f=e.target.dataset.f;if(!f)return;const el=e.target;q[f]=(el.type==='number'||el.type==='range')?num(el.value):el.value;
    if(f==='imposto')$('vi').textContent=q.imposto+'%';if(f==='margem')$('vm').textContent=q.margem+'%';updBar()};
  v.onchange=v.oninput;
  $('modo').onclick=e=>{const b=e.target.closest('button');if(!b)return;q.modo=b.dataset.m;
    [...$('modo').children].forEach(x=>x.classList.toggle('on',x===b));$('mg').hidden=q.modo!=='custo';drawModo();updBar()};
}
function drawModo(){
  const q=S.cur,box=$('modoBox');
  if(q.modo==='custo'){
    const g={};S.cat.equip.forEach(e=>(g[e.grupo]=g[e.grupo]||[]).push(e));
    box.innerHTML=`<div class="card"><h3>Período &amp; equipe</h3><div class="row"><div><label>DIÁRIAS</label><select data-f="diarias">${[1,2,3,4,5,6,7].map(n=>`<option value="${n}" ${n==q.diarias?'selected':''}>${n} diária${n>1?'s':''}</option>`).join('')}</select></div>
      <div><label>ASSISTENTES</label><select data-f="assist">${[0,1,2,3].map(n=>`<option value="${n}" ${n==q.assist?'selected':''}>${n?n+' assistente'+(n>1?'s':''):'Sozinho'}</option>`).join('')}</select></div></div></div>
      <div class="card"><h3>Equipamentos <small>por diária</small></h3>${Object.keys(g).map(k=>`<div class="grp">${esc(k)}</div>`+g[k].map(e=>`<label class="opt ${q.equipSel.includes(e.id)?'on':''}" style="margin:0 0 6px;color:var(--tx);font-size:14px"><input type="checkbox" data-e="${e.id}" ${q.equipSel.includes(e.id)?'checked':''}><span>${esc(e.nome)}</span><b>${brl(e.preco)}/dia</b></label>`).join('')).join('')}</div>
      <div class="card"><h3>Extras &amp; deslocamento</h3><div id="exs"></div><div class="row"><input id="xd" placeholder="Descrição"><input id="xv" type="number" inputmode="decimal" placeholder="R$"></div><button class="btn full" id="xadd">+ Adicionar custo</button></div>`;
    box.onchange=e=>{const id=e.target.dataset.e;if(id){const i=q.equipSel.indexOf(id);if(e.target.checked&&i<0)q.equipSel.push(id);if(!e.target.checked&&i>=0)q.equipSel.splice(i,1);e.target.closest('.opt').classList.toggle('on',e.target.checked);updBar()}
      else if(e.target.dataset.f){q[e.target.dataset.f]=num(e.target.value);updBar()}};
    drawExtras('Custo');
  }else{
    const g={};S.cat.servicos.forEach(s=>(g[s.grupo]=g[s.grupo]||[]).push(s));
    box.innerHTML=`<div class="card"><h3>Serviços <small>valores editáveis na aba Tabela</small></h3>${Object.keys(g).map(k=>`<div class="grp">${esc(k)}</div>`+g[k].map(s=>{
      const it=q.pacotes[s.id]||{on:false,q:1,p:s.preco};
      return `<div class="opt ${it.on?'on':''}" data-s="${s.id}" style="display:block"><label style="display:flex;gap:10px;align-items:center;margin:0;color:var(--tx);font-size:14px"><input type="checkbox" data-sc ${it.on?'checked':''} ><span style="flex:1">${esc(s.nome)}<br><small style="color:var(--mu)">${esc(s.desc)}</small></span></label>
      <div class="row" ${it.on?'':'hidden'} style="margin-top:8px"><div><label>QTD</label><input type="number" inputmode="numeric" min="1" data-sq value="${it.q}"></div><div><label>VALOR POR ${esc((s.unidade||'').toUpperCase())} (R$)</label><input type="number" inputmode="decimal" data-sp value="${it.p||''}"></div></div>
      <div class="warn" data-w></div></div>`}).join('')).join('')}</div>
      <div class="card"><h3>Outros itens</h3><div id="exs"></div><div class="row"><input id="xd" placeholder="Descrição"><input id="xv" type="number" inputmode="decimal" placeholder="R$"></div><button class="btn full" id="xadd">+ Adicionar item</button></div>`;
    const warn=el=>{const s=S.cat.servicos.find(x=>x.id===el.dataset.s),it=q.pacotes[s.id];const w=el.querySelector('[data-w]');
      w.textContent=it&&it.on&&s.min&&it.p&&(num(it.p)<s.min||num(it.p)>s.max)?'Fora da faixa '+brl(s.min)+' a '+brl(s.max)+'.':''};
    box.querySelectorAll('[data-s]').forEach(warn);
    box.onchange=box.oninput=e=>{const el=e.target.closest('[data-s]');if(!el)return;const s=S.cat.servicos.find(x=>x.id===el.dataset.s);
      const it=q.pacotes[s.id]=q.pacotes[s.id]||{on:false,q:1,p:s.preco};
      if(e.target.hasAttribute('data-sc')){it.on=e.target.checked;el.classList.toggle('on',it.on);el.querySelector('.row').hidden=!it.on}
      if(e.target.hasAttribute('data-sq'))it.q=num(e.target.value)||1;
      if(e.target.hasAttribute('data-sp'))it.p=num(e.target.value);
      warn(el);updBar()};
    drawExtras('Item');
  }
}
function drawExtras(){
  const q=S.cur;const w=$('exs');
  const d=()=>{w.innerHTML=q.extras.map((x,i)=>`<div class="eg" style="grid-template-columns:1fr 90px 34px"><input data-xd="${i}" value="${esc(x.d)}"><input data-xv="${i}" type="number" inputmode="decimal" value="${esc(x.v)}"><button class="x" data-xx="${i}">×</button></div>`).join('')};
  d();
  w.oninput=e=>{const a=e.target.dataset;if(a.xd!=null)q.extras[a.xd].d=e.target.value;if(a.xv!=null){q.extras[a.xv].v=num(e.target.value);updBar()}};
  w.onclick=e=>{const b=e.target.closest('[data-xx]');if(b){q.extras.splice(+b.dataset.xx,1);d();updBar()}};
  $('xadd').onclick=()=>{const dd=$('xd').value.trim(),vv=num($('xv').value);if(!dd||!vv){toast('Informe descrição e valor');return}q.extras.push({d:dd,v:vv});$('xd').value='';$('xv').value='';d();updBar()};
}

function vEquip(v){
  const c=S.cat,cfg=c.config;
  v.innerHTML=`<div class="card"><h3>Valores padrão</h3><p class="hint">Mudou o valor da diária ou a margem? Ajuste aqui. Vale para os próximos orçamentos nos dois celulares.</p>
    <div class="row"><div><label>DIÁRIA DO OPERADOR (R$)</label><input data-c="operador" type="number" inputmode="decimal" value="${cfg.operador}"></div><div><label>DIÁRIA ASSISTENTE (R$)</label><input data-c="assistente" type="number" inputmode="decimal" value="${cfg.assistente}"></div></div>
    <div class="row"><div><label>MARGEM PADRÃO (%)</label><input data-c="margem" type="number" inputmode="decimal" value="${cfg.margem}"></div><div><label>IMPOSTO / NF PADRÃO (%)</label><input data-c="imposto" type="number" inputmode="decimal" value="${cfg.imposto}"></div></div>
    <div class="row"><div><label>SINAL PADRÃO (%)</label><input data-c="sinal" type="number" inputmode="decimal" value="${cfg.sinal}"></div><div><label>VALIDADE (DIAS)</label><input data-c="validade" type="number" inputmode="numeric" value="${cfg.validade}"></div></div>
    <label>EMPRESA NA PROPOSTA</label><input data-c="empresa" value="${esc(cfg.empresa)}">
    <label>TELEFONE / WHATSAPP NA PROPOSTA</label><input data-c="fone" value="${esc(cfg.fone)}" inputmode="tel">
    <label>FORMA DE PAGAMENTO PADRÃO</label><input data-c="pagamento" value="${esc(cfg.pagamento)}">
    <label>SALDO (TEXTO PADRÃO)</label><input data-c="saldoTxt" value="${esc(cfg.saldoTxt)}">
    <label>PRAZO DE ENTREGA (TEXTO PADRÃO)</label><input data-c="prazo" value="${esc(cfg.prazo)}"></div>
  <div class="card"><h3>Equipamentos <small>preço por diária</small></h3><div id="eqs"></div>
    <div class="grp">ADICIONAR NOVO</div><div class="row"><input id="ng" placeholder="Grupo (ex.: Sony)"><input id="nn" placeholder="Nome"></div>
    <div style="margin-top:8px"><input id="np" type="number" inputmode="decimal" placeholder="Preço por dia (R$)"></div><button class="btn red full" id="nadd">Adicionar equipamento</button></div>`;
  const draw=()=>{const g={};c.equip.forEach(e=>(g[e.grupo]=g[e.grupo]||[]).push(e));
    $('eqs').innerHTML=Object.keys(g).map(k=>`<div class="grp">${esc(k)}</div>`+g[k].map(e=>`<div class="eg"><input data-en="${e.id}" value="${esc(e.nome)}"><input data-ep="${e.id}" type="number" inputmode="decimal" value="${e.preco}"><button class="x" data-ex="${e.id}">×</button></div>`).join('')).join('')};
  draw();
  let t;const later=()=>{clearTimeout(t);t=setTimeout(saveCat,600)};
  v.oninput=e=>{const a=e.target.dataset;
    if(a.c){const el=e.target;cfg[a.c]=el.type==='number'?num(el.value):el.value;later()}
    if(a.en){c.equip.find(x=>x.id===a.en).nome=e.target.value;later()}
    if(a.ep){c.equip.find(x=>x.id===a.ep).preco=num(e.target.value);later();updBar()}};
  v.onclick=e=>{const b=e.target.closest('[data-ex]');if(b&&confirm('Excluir este equipamento?')){c.equip=c.equip.filter(x=>x.id!==b.dataset.ex);S.cur.equipSel=S.cur.equipSel.filter(x=>x!==b.dataset.ex);draw();saveCat();updBar()}};
  $('nadd').onclick=()=>{const n=$('nn').value.trim(),p=num($('np').value);if(!n||!p){toast('Informe nome e preço');return}
    c.equip.push({id:uid(),grupo:$('ng').value.trim()||'Outros',nome:n,preco:p});$('nn').value='';$('np').value='';draw();saveCat();toast('Equipamento adicionado')};
}

function vResumo(v){
  const q=S.cur,r=calc(q);
  const total=r.total;
  v.innerHTML=`<div class="kpi"><div class="k"><small>CUSTO TOTAL</small><b>${r.custo==null?'—':brl(r.custo)}</b></div><div class="k g"><small>LUCRO ESTIMADO</small><b>${r.lucro==null?'—':brl(r.lucro)}</b></div>
    <div class="k"><small>MARGEM REAL</small><b>${r.margemReal==null?'—':Math.round(r.margemReal*100)+'%'}</b></div><div class="k"><small>${q.modo==='custo'?'DIÁRIAS':'ITENS'}</small><b>${q.modo==='custo'?Math.max(1,num(q.diarias)):r.lines.length}</b></div></div>
  <div class="card" style="margin-top:12px"><h3>Composição</h3>
    ${q.modo==='custo'?`<div class="ln"><span>Equipamentos</span><span>${brl(r.equipCusto)}</span></div><div class="ln"><span>Mão de obra</span><span>${brl(r.mo)}</span></div><div class="ln"><span>Extras</span><span>${brl(r.extras)}</span></div><div class="ln"><span>Custo bruto</span><span>${brl(r.custo)}</span></div><div class="ln"><span>Margem ${q.margem}%</span><span>${brl(r.custo*q.margem/100)}</span></div>`
    :r.lines.map(l=>`<div class="ln"><span>${l.q}× ${esc(l.n)}</span><span>${brl(l.sub)}</span></div>`).join('')||'<p class="hint">Nenhum item selecionado. Volte em Calcular.</p>'}
    <div class="ln"><span>Imposto / NF ${q.imposto}%${q.modo==='custo'?'':' (já incluso no valor)'}</span><span>${brl(r.imposto)}</span></div>
    ${r.desc?`<div class="ln"><span>Desconto</span><span>- ${brl(r.desc)}</span></div>`:''}
    <div class="ln t"><span>Valor final</span><b>${brl(total)}</b></div>
    <div class="ln"><span>Sinal ${r.pct}%</span><span>${brl(r.sinal)}</span></div><div class="ln"><span>Saldo</span><span>${brl(r.saldo)}</span></div></div>
  ${q.modo==='custo'?'':`<div class="card"><h3>Custo do serviço</h3><p class="hint">Informe quanto você gasta para fazer este serviço (operador, equipe, deslocamento). Com isso o app calcula lucro e margem. Deixe em branco para usar o custo cadastrado na aba Tabela${r.custoTab>0?' ('+brl(r.custoTab)+')':''}.</p><label>CUSTO ESTIMADO (R$)</label><input data-q="custoManual" type="number" inputmode="decimal" value="${q.custoManual==null?'':esc(q.custoManual)}" placeholder="${r.custoTab>0?r.custoTab:'0'}"></div>`}
  <div class="card"><h3>Pagamento</h3><div class="row"><div><label>SINAL (%)</label><input data-q="sinal" type="number" inputmode="decimal" value="${q.sinal}"></div><div><label>VALIDADE (DIAS)</label><input data-q="validade" type="number" inputmode="numeric" value="${q.validade}"></div></div>
    <label>SALDO</label><input data-q="saldoTxt" value="${esc(q.saldoTxt)}"><label>PRAZO DE ENTREGA</label><input data-q="prazo" value="${esc(q.prazo)}">
    <label>STATUS</label><select data-q="status">${opt(STATUS,q.status)}</select></div>
  <button class="btn red full" id="rs">Salvar orçamento</button><button class="btn full" id="rp">Ir para a proposta</button>`;
  v.oninput=v.onchange=e=>{const f=e.target.dataset.q;if(!f)return;q[f]=['sinal','validade'].includes(f)?num(e.target.value):e.target.value;updBar();
    if(e.type==='change'&&(f==='custoManual'||f==='sinal')){const y=window.scrollY;vResumo(v);window.scrollTo(0,y)}};
  $('rs').onclick=()=>$('barb').click();$('rp').onclick=()=>{S.tab='Proposta';render()};
}

function sObj(q){const r=calc(q),cfg=S.cat.config;const hoje=new Date(),val=new Date();val.setDate(val.getDate()+Math.max(1,num(q.validade)||7));
  return Object.assign(r,{hoje,val,nome:q.cliente,contato:q.contato,proj:q.evento,data:dm(q.data),ini:q.ini,fim:q.fim,local:q.local,saldoTxt:q.saldoTxt,prazo:q.prazo,resp:cfg.empresa+(cfg.fone?' / '+cfg.fone:''),pagamento:q.pagamento,obs:q.obs})}
function textoProp(q){
  const s=sObj(q),cfg=S.cat.config,t=q.tipoProp;const H=x=>x||'[preencher]';
  const main=s.lines;let o=`*PROPOSTA DE SERVIÇO - ${cfg.empresa.toUpperCase()}*\n\nData: ${fmtD(s.hoje)}\nVálida até: ${fmtD(s.val)}\nPara: ${H(q.cliente)}\n`;
  if(q.evento)o+=`Projeto: ${q.evento}\n`;
  if(q.data||q.local)o+=`Quando/onde: ${[s.data,(q.ini&&q.fim?q.ini+' às '+q.fim:''),q.local].filter(Boolean).join(' · ')}\n`;
  if(t==='Simples'){o+=`\nServiço: ${main.map(l=>l.n).join(' + ')||H('')}\n`}
  else{o+='\n*Escopo do serviço*\n';main.forEach(l=>{o+=`• ${l.q>1?l.q+'× ':''}${l.n}${t==='Premium'&&l.d?' - '+l.d:''}\n`;if(t!=='Simples'&&l.scope)l.scope.forEach(x=>o+=`   - ${x}\n`)})}
  o+=`\n*Investimento: ${brl(s.total)}*\n`;
  if(t!=='Simples')o+=`Sinal de ${brl(s.sinal)} para reservar a data; saldo de ${brl(s.saldo)} ${s.saldoTxt||'a combinar'}.\nPagamento: ${q.pagamento}\nEntrega: ${s.prazo||'a combinar'}\n`;
  else o+=`Pagamento: ${q.pagamento}\n`;
  if(t==='Premium'){const cs=[...new Set(main.map(l=>l.cond).filter(Boolean))];if(cs.length)o+='\n*Condições*\n'+cs.join('\n')+'\n'}
  if(q.obs)o+=`\nObs.: ${q.obs}\n`;
  o+=`\n${cfg.empresa}${cfg.fone?' · '+cfg.fone:''}`;return o;
}
function vProp(v){
  const q=S.cur;
  v.innerHTML=`<div class="card"><h3>Proposta</h3><div class="seg" id="tp">${['Simples','Detalhada','Premium'].map(x=>`<button data-t="${x}" class="${q.tipoProp===x?'on':''}">${x}</button>`).join('')}</div>
    <label>FORMA DE PAGAMENTO</label><select data-q="pagamento">${opt(['Pix à vista','Pix 50% + 50%','Cartão de crédito','Transferência','A combinar'].concat(['Pix à vista','Pix 50% + 50%','Cartão de crédito','Transferência','A combinar'].includes(q.pagamento)?[]:[q.pagamento]),q.pagamento)}</select>
    <label>OBSERVAÇÕES</label><textarea data-q="obs">${esc(q.obs)}</textarea></div>
  <div class="card"><h3>Texto para o WhatsApp</h3><pre id="pt"></pre><button class="btn full" id="cp">Copiar texto</button></div>
  <button class="btn red full" id="pdf">Baixar PDF da proposta</button><button class="btn full" id="sv">Salvar orçamento</button><p class="hint" id="pm"></p>`;
  const up=()=>$('pt').textContent=textoProp(q);up();
  v.oninput=v.onchange=e=>{const f=e.target.dataset.q;if(f){q[f]=e.target.value;up()}};
  $('tp').onclick=e=>{const b=e.target.closest('button');if(!b)return;q.tipoProp=b.dataset.t;[...$('tp').children].forEach(x=>x.classList.toggle('on',x===b));up()};
  $('cp').onclick=()=>copy(textoProp(q));$('sv').onclick=()=>$('barb').click();
  $('pdf').onclick=()=>{try{if(!window.jspdf){$('pm').textContent='O gerador de PDF não carregou. Conecte à internet uma vez e tente de novo.';return}
    const d=makePdf(sObj(q));const nome=(q.cliente||'Cliente').replace(/[^\p{L}\p{N} .-]/gu,'').trim()||'Cliente';d.save('Proposta '+S.cat.config.empresa+' - '+nome+'.pdf');$('pm').textContent='PDF gerado.'}catch(e){$('pm').textContent='Erro ao gerar o PDF: '+(e.message||e)}};
}
function copy(text){const fb=()=>{const a=document.createElement('textarea');a.value=text;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}a.remove();toast(ok?'Copiado':'Não consegui copiar')};
  try{navigator.clipboard.writeText(text).then(()=>toast('Copiado'),fb)}catch(e){fb()}}

function vHist(v){
  if(!S.quotes.length){v.innerHTML='<div class="card"><h3>Histórico</h3><p class="hint">Nenhum orçamento salvo ainda.</p></div>';return}
  v.innerHTML=S.quotes.map(q=>`<div class="card" data-id="${q.id}"><div class="hist"><div><h4>${esc(q.cliente||'Sem nome')}</h4><small>${esc(q.servResumo||q.tipoServ||'')} · ${fmtD(new Date(q.criado))}</small></div><div style="text-align:right"><b style="font:400 24px var(--disp)">${brl(q.total)}</b><br><span class="badge b-${q.status}">${q.status}</span></div></div>
    <div class="row" style="margin-top:10px"><select data-st>${opt(STATUS,q.status)}</select><button class="btn" data-ab>Abrir / editar</button></div>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-dup>Duplicar</button><button class="btn sm" data-del style="color:#ff6b6b">Excluir</button></div></div>`).join('');
  v.onclick=e=>{const c=e.target.closest('[data-id]');if(!c)return;const q=S.quotes.find(x=>x.id===c.dataset.id);
    if(e.target.closest('[data-ab]')){S.cur=JSON.parse(JSON.stringify(q));S.tab='Calcular';render();toast('Orçamento aberto')}
    if(e.target.closest('[data-dup]')){const n=JSON.parse(JSON.stringify(q));n.id=uid();n.criado=new Date().toISOString();n.status='Rascunho';saveQuote(n);render();toast('Duplicado')}
    if(e.target.closest('[data-del]')&&confirm('Excluir este orçamento?')){delQuote(q.id);render()}};
  v.onchange=e=>{if(!e.target.matches('[data-st]'))return;const c=e.target.closest('[data-id]');const q=S.quotes.find(x=>x.id===c.dataset.id);q.status=e.target.value;saveQuote(q);render()};
}

function vDash(v){
  const Q=S.quotes,by=s=>Q.filter(q=>q.status===s);const ac=by('Aceita'),en=by('Enviada'),rc=by('Recusada');
  const dec=ac.length+en.length+rc.length;const taxa=dec?Math.round(ac.length/dec*100):0;
  const comL=ac.filter(q=>q.lucro!=null);const lt=comL.reduce((a,q)=>a+q.lucro,0);
  const vm=Q.length?Q.reduce((a,q)=>a+q.total,0)/Q.length:0;
  const rec=ac.reduce((a,q)=>a+q.total,0);
  const serv={};ac.forEach(q=>{const k=q.servResumo||q.tipoServ||'Outros';serv[k]=(serv[k]||0)+q.total});
  const top=Object.entries(serv).sort((a,b)=>b[1]-a[1]).slice(0,6);
  v.innerHTML=`<div class="kpi"><div class="k"><small>TOTAL DE PROPOSTAS</small><b>${Q.length}</b></div><div class="k g"><small>ACEITAS</small><b>${ac.length}</b></div><div class="k"><small>ENVIADAS</small><b>${en.length}</b></div><div class="k"><small>RECUSADAS</small><b>${rc.length}</b></div></div>
  <div class="card" style="margin-top:12px"><h3>Taxa de fechamento</h3><b style="font:400 44px var(--disp);color:var(--ok)">${taxa}%</b><p class="hint">Aceitas ÷ (aceitas + enviadas + recusadas)</p></div>
  <div class="card"><h3>Análise</h3><div class="ln"><span>Receita aceita</span><span>${brl(rec)}</span></div><div class="ln"><span>Lucro total (orçamentos por custo)</span><span>${brl(lt)}</span></div><div class="ln"><span>Lucro médio por projeto</span><span>${brl(comL.length?lt/comL.length:0)}</span></div><div class="ln"><span>Valor médio de proposta</span><span>${brl(vm)}</span></div></div>
  <div class="card"><h3>Serviços que mais faturam</h3>${top.length?top.map(([k,x])=>`<div class="ln"><span>${esc(k)}</span><span>${brl(x)}</span></div>`).join(''):'<p class="hint">Aparece quando houver orçamentos aceitos.</p>'}</div>`;
}

function vTab(v){
  const c=S.cat;
  v.innerHTML=`<div class="card"><h3>Tabela de serviços</h3><p class="hint">Toque no valor para editar. <b>Mín / Médio / Máx</b> são a faixa de referência; <b>Preço</b> entra no orçamento; <b>Seu custo</b> alimenta o lucro e a margem. Vale nos dois celulares.</p>
    <div id="tbl"></div>
    <div class="grp">ADICIONAR SERVIÇO</div><div class="row"><input id="sg" placeholder="Grupo (ex.: Filmmaker)"><input id="sn" placeholder="Nome do serviço"></div>
    <div class="row3" style="margin-top:8px"><input id="smin" type="number" inputmode="decimal" placeholder="Mín"><input id="smed" type="number" inputmode="decimal" placeholder="Médio"><input id="smax" type="number" inputmode="decimal" placeholder="Máx"></div>
    <div class="row" style="margin-top:8px"><input id="su" placeholder="Unidade (diária, evento, mês)"><input id="sd" placeholder="Descrição curta"></div>
    <button class="btn red full" id="sadd">Adicionar serviço</button></div>
    <button class="btn full" id="reset">Restaurar valores originais</button>`;
  const draw=()=>{const g={};c.servicos.forEach(s=>(g[s.grupo]=g[s.grupo]||[]).push(s));
    $('tbl').innerHTML=Object.keys(g).map(k=>`<div class="grp">${esc(k)}</div>`+g[k].map(s=>`<div class="sv" data-s="${s.id}"><div style="display:flex;gap:6px"><input data-k="nome" value="${esc(s.nome)}" style="font-size:15px"><button class="x" data-x>×</button></div><small style="color:var(--mu)">valor por ${esc(s.unidade)}</small>
      <div class="q4"><label>MÍN<input data-k="min" type="number" inputmode="decimal" value="${s.min||''}"></label><label>MÉDIO<input data-k="medio" type="number" inputmode="decimal" value="${s.medio||''}"></label><label>MÁX<input data-k="max" type="number" inputmode="decimal" value="${s.max||''}"></label><label style="color:var(--red)">PREÇO<input data-k="preco" type="number" inputmode="decimal" value="${s.preco||''}"></label></div>
      <label style="margin-top:8px;font-size:10px">SEU CUSTO POR ${esc((s.unidade||'').toUpperCase())} (R$), usado no lucro<input data-k="custo" type="number" inputmode="decimal" value="${s.custo||''}" placeholder="opcional" style="margin-top:3px"></label></div>`).join('')).join('')};
  draw();let t;const later=()=>{clearTimeout(t);t=setTimeout(saveCat,600)};
  v.oninput=e=>{const k=e.target.dataset.k;if(!k)return;const s=c.servicos.find(x=>x.id===e.target.closest('[data-s]').dataset.s);s[k]=k==='nome'?e.target.value:num(e.target.value);later()};
  v.onclick=e=>{const b=e.target.closest('[data-x]');if(b){const id=b.closest('[data-s]').dataset.s;if(confirm('Excluir este serviço da tabela?')){c.servicos=c.servicos.filter(x=>x.id!==id);delete S.cur.pacotes[id];draw();saveCat()}}};
  $('sadd').onclick=()=>{const n=$('sn').value.trim();if(!n){toast('Informe o nome');return}const med=num($('smed').value);
    c.servicos.push({id:uid(),grupo:$('sg').value.trim()||'Outros',nome:n,desc:$('sd').value.trim(),unidade:$('su').value.trim()||'item',tipo:'',min:num($('smin').value),medio:med,max:num($('smax').value),preco:med||num($('smin').value),main:1});
    ['sn','smin','smed','smax','sd','su'].forEach(i=>$(i).value='');draw();saveCat();toast('Serviço adicionado')};
  $('reset').onclick=()=>{if(confirm('Voltar a tabela e os equipamentos aos valores originais? Seus ajustes serão perdidos.')){S.cat=DEF_CAT();saveCat();render()}};
}

/* ---------- PDF (mesmo layout do gerador da Draft) ---------- */
function makePdf(s){
  const d=new window.jspdf.jsPDF({unit:'mm',format:'a4'});const F=window.DF_FONTS;let DISP='helvetica',MONO='courier';
  if(F){try{d.addFileToVFS('Bebas.ttf',F.bebas);d.addFont('Bebas.ttf','Bebas','normal');d.addFileToVFS('DMMono.ttf',F.mono);d.addFont('DMMono.ttf','DMMono','normal');d.addFileToVFS('DMMonoM.ttf',F.monob);d.addFont('DMMonoM.ttf','DMMono','bold');DISP='Bebas';MONO='DMMono'}catch(e){}}
  const W=210,L=16,R=194,LIM=268;let y=0;const M='[preencher]';const val=v=>v?v:M;
  const T=(t,x,yy,o)=>d.text(L1(t),x,yy,o);
  const page=()=>{d.setFillColor(0,0,0);d.rect(0,0,W,297,'F');d.setFont(MONO,'normal');d.setFontSize(7);d.setTextColor(255,255,255);d.setFillColor(225,6,0);d.circle(L+1,12.6,.9,'F');T('00:00:00:01',L+3.5,13.2);T('DRAFT_FRAME_SYSTEM',R,12.4,{align:'right'});T('24FPS / SOCIAL / '+new Date().getFullYear(),R,16,{align:'right'});y=28};
  const need=h=>{if(y+h>LIM){d.addPage();page()}};page();
  const main=s.lines.filter(l=>l.main),add=s.lines.filter(l=>!l.main);
  d.setFont(DISP,'normal');d.setFontSize(40);d.setTextColor(255,255,255);T('PROPOSTA COMERCIAL',L,y+11);y+=11;
  const nomes=(main.map(l=>l.n).join(' + ')||'SERVIÇOS').toUpperCase();d.setFontSize(62);d.splitTextToSize(L1(nomes),R-L).slice(0,3).forEach(l=>{y+=21;d.text(l,L,y)});
  y+=6;d.setFillColor(225,6,0);d.rect(L,y,62,2.2,'F');y+=9;
  d.setFont(MONO,'normal');d.setFontSize(8.5);d.setTextColor(200,200,196);T('PRODUÇÃO AUDIOVISUAL ESTRATÉGICA',L,y);y+=5;d.setTextColor(140,140,136);T('Emitida em '+fmtD(s.hoje)+'  /  atendimento: '+s.resp,L,y);y+=11;
  const head=(n,t)=>{need(16);d.setDrawColor(48,48,48);d.setLineWidth(.25);d.line(L,y,R,y);y+=6;d.setFont(MONO,'bold');d.setFontSize(8);d.setTextColor(225,6,0);T(n+' / ',L,y);d.setTextColor(255,255,255);T(t.toUpperCase(),L+d.getTextWidth(L1(n+' / ')),y);y+=6};
  const para=(t,c)=>{d.setFont(MONO,'normal');d.setFontSize(9.2);d.setTextColor(...(c||[236,235,230]));const ls=d.splitTextToSize(L1(t),R-L);need(ls.length*5+3);ls.forEach(l=>{d.text(l,L,y);y+=5});y+=3};
  const row=(a,b,o)=>{o=o||{};d.setFont(MONO,o.bold?'bold':'normal');d.setFontSize(9.2);d.setTextColor(236,235,230);const ls=d.splitTextToSize(L1(a),R-L-38);need(ls.length*5+2);ls.forEach((l,i)=>d.text(l,L,y+i*5));if(b)d.text(L1(b),R,y,{align:'right'});y+=ls.length*5+1};
  const bullets=a=>{d.setFont(MONO,'normal');d.setFontSize(7.6);d.setTextColor(165,165,160);a.forEach(t=>{const ls=d.splitTextToSize(L1(t),R-L-8);need(ls.length*4.2+1);d.setFillColor(225,6,0);d.rect(L+1.5,y-2,1.2,1.2,'F');ls.forEach(l=>{d.text(l,L+6,y);y+=4.2});y+=.8});y+=2};
  const li=l=>l.q>1?l.q+'x '+l.n+' ('+brl(l.p)+' cada)':l.n;
  head('01','Cliente e contato');para(val(s.nome)+'   ·   '+val(s.contato));
  head('02','Evento ou projeto');para(val(s.proj));
  head('03','Data, horário e local');para(val(s.data)+'   ·   '+val(s.ini&&s.fim?s.ini+' às '+s.fim:'')+'   ·   '+val(s.local));
  head('04','Serviços incluídos');
  if(main.length)main.forEach(l=>{row(li(l),brl(l.sub),{bold:1});if(l.scope)bullets(l.scope);else if(l.d)para(l.d,[165,165,160])});else para(M);
  head('05','Adicionais');if(add.length)add.forEach(l=>row(li(l),brl(l.sub)));else para('Nenhum.',[165,165,160]);y+=2;
  const h2=56+(s.desc?5.5:0);need(h2+16);head('06','Valor e pagamento');
  d.setFillColor(14,14,14);d.setDrawColor(225,6,0);d.setLineWidth(.6);d.roundedRect(L,y,R-L,h2,3,3,'FD');
  let yy=y+8;d.setFont(MONO,'normal');d.setFontSize(8);d.setTextColor(150,150,146);T('INVESTIMENTO',L+6,yy);yy+=18;
  d.setFont(DISP,'normal');d.setFontSize(60);d.setTextColor(255,255,255);T(brl(s.total),L+6,yy);yy+=8;
  d.setFont(MONO,'normal');d.setFontSize(8);d.setTextColor(225,6,0);T((main[0]?main[0].n.toUpperCase():'TOTAL')+' / SINAL '+s.pct+'%',L+6,yy);yy+=7;
  d.setFontSize(9);d.setTextColor(200,200,196);
  if(s.desc){T('Subtotal '+brl(s.sub)+'   Desconto - '+brl(s.desc),L+6,yy);yy+=5.5}
  T('Sinal de '+brl(s.sinal)+' para reservar a data',L+6,yy);yy+=5.5;T('Saldo de '+brl(s.saldo)+' '+(s.saldoTxt||'a combinar'),L+6,yy);
  y+=h2+8;head('07','Condições gerais e validade');
  [...new Set(s.lines.map(l=>l.cond).filter(Boolean))].forEach(c=>para(c,[165,165,160]));
  if(s.obs)para('Observações: '+s.obs,[165,165,160]);
  para('Pagamento: '+(s.pagamento||'a combinar')+'. Entrega: '+val(s.prazo)+'. Proposta válida até '+fmtD(s.val)+'. A data é reservada com a confirmação do sinal.',[165,165,160]);
  const n=d.getNumberOfPages();
  for(let i=1;i<=n;i++){d.setPage(i);try{d.addImage($('logo'),'PNG',L,276,30,8.8)}catch(e){}
    d.setFont(MONO,'normal');d.setFontSize(7);d.setTextColor(150,150,146);d.text('DRAFT FILMS / VISUAL LAB / '+new Date().getFullYear(),R,281,{align:'right'});d.text(i+'/'+n,R,285,{align:'right'});d.setFillColor(225,6,0);d.circle(R-1,291,.8,'F')}
  return d;
}

/* ---------- login e inicialização ---------- */
function loginView(){return `<div class="card login"><h3>Entrar</h3><p class="hint">Use o e-mail e a senha criados no Supabase. A mesma conta funciona no seu celular e no da Janaína.</p>
  <label>E-MAIL</label><input id="le" type="email" autocomplete="username"><label>SENHA</label><input id="lp" type="password" autocomplete="current-password">
  <button class="btn red full" id="lg">Entrar</button><p class="warn" id="lm">${esc(S.msg)}</p></div>`}
function bindLogin(){$('lg').onclick=async()=>{const r=await S.sb.auth.signInWithPassword({email:$('le').value.trim(),password:$('lp').value});
  if(r.error){$('lm').textContent='Não entrou: '+r.error.message;return}await afterLogin()}}
async function afterLogin(){
  S.needLogin=false;S.user=S.user||{};S.online=true;setSync('conectando…');
  try{await remoteLoad();await pushPending();if(!S.pend.size&&!S.pendCat)setSync('sincronizado','on');
    if(!S.quotes.length&&LS.get('dq',[]).length===0&&!S.catRemote){/* primeiro uso */}}
  catch(e){S.online=false;setSync('offline','err')}
  const first=await S.sb.from('catalogo').select('id').eq('id','main').maybeSingle();
  if(!first.error&&!first.data){S.pendCat=true;await pushPending()}
  S.cur=NEW_Q(S.cat.config);render();
}
async function init(){
  S.cat=mergeCat(LS.get('dc',null));S.quotes=LS.get('dq',[]);S.pend=new Set(LS.get('dp',[]));S.pendCat=!!LS.get('dpc',false);
  S.cur=NEW_Q(S.cat.config);
  if(cfgOK()){
    const c=window.DRAFT_CONFIG;S.sb=window.supabase.createClient(c.SUPABASE_URL,c.SUPABASE_ANON_KEY);
    const ses=await S.sb.auth.getSession();
    if(ses.data&&ses.data.session){S.user=ses.data.session.user;render();await afterLogin()}
    else{S.needLogin=true;setSync('entrar');render()}
    window.addEventListener('online',()=>{S.online=true;pushPending()});window.addEventListener('focus',()=>{if(S.sb&&S.user&&!S.pend.size&&!S.pendCat)remoteLoad().then(()=>{if(S.tab==='Histórico'||S.tab==='Dashboard')render();else drawTabs()}).catch(()=>{})});
  }else{setSync('só neste aparelho');render()}
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
init();
