/* =========================================================
   Psicored · landing para pacientes + formulario + panel de consultas de Dai.
   El formulario guarda en la base de datos (src/worker.js) y el panel la lee.
   ========================================================= */
/* ---------- configuración ---------- */
const WA_NUMERO='';   // WhatsApp de Psicored, solo dígitos con código de país (ej. 549351XXXXXXX). Vacío = los botones avisan que falta.
const DAI_MIN=15;                                   // duración de la admisión, en minutos
const DAI_LINK='';                                  // link fijo de videollamada de Dai, si tiene
const DAI_DIR='';                                   // dirección donde Dai hace admisiones presenciales
const TZ='America/Argentina/Cordoba';
const TS_KEY=/^(localhost|127\.)/.test(location.hostname)?'1x00000000000000000000AA':'0x4AAAAAAGxiljEmQWqLxX7y';   // Turnstile (anti-robots); en local, la clave de prueba
const ADMIN_USER='';                                // usuario del panel (para el gestor de contraseñas); con el dominio: hola@…
const BASE=document.body.dataset.base||'';
const VIEW=document.body.dataset.view||'landing';   // 'landing' (index.html) o 'panel' (interno/index.html)
function abrirWa(msg){
  if(!WA_NUMERO){ toast('Versión de prueba: falta cargar el número de WhatsApp'); return; }
  window.open('https://wa.me/'+WA_NUMERO+'?text='+encodeURIComponent(msg),'_blank','noopener');
}

const C={azul:'#A9C6DE',azul2:'#E4EEF6',pizarra:'#2F4A62',terra:'#D9542F',terra2:'#FBE3D9',mostaza2:'#F7EDD2',salvia2:'#E4EBDD'};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I={
  check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>', back:'<path d="M19 12H5M11 6l-6 6 6 6"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>',
  wa:'<path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/><path d="M9 9.5c.3 2 2.3 4.2 5 5l1.2-1.3-1.8-1-1 .7c-.8-.4-1.6-1.2-2-2l.7-1-1-1.8z"/>',
  video:'<rect x="2.5" y="6" width="13" height="12" rx="3"/><path d="m15.5 10.5 6-3.5v10l-6-3.5"/>', pin:'<path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>', arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>', users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .8 3.2 2.8 3.8 5.5"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', ig:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/>'
};
const ic=(n,s=22,w=1.9)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const logo=(s=24)=>`<span class="wordmark" style="font-size:${s}px">psico<span class="bar">|</span><span class="red">red</span></span>`;
function formOk(a){ return (a.name||'').trim().length>1 && (a.wa||'').replace(/\D/g,'').length>=(a.pais==='Otro país'?8:10) && a.ok; }
const PRECIO='$40.000', PRECIO_INT='USD 20';  // valor de cada sesión con la psicóloga: en Argentina y desde otro país (la admisión con Dai es gratis)
const DAI_IMG=BASE+'assets/dai.jpg';
const DAI_FACE=BASE+'assets/dai-cara.jpg';
const ORIG={ig:'Instagram (bio)',ads:'Anuncio en Instagram',google:'Google',wa:'WhatsApp'};

/* ---------- preguntas del formulario ---------- */
const Q=[
  {k:'para',type:'one',title:'¿Para quién es la consulta?',sub:'Así sé por dónde empezar.',opts:['Para mí','Para mi hijo o hija adolescente','Para mi pareja y yo']},
  {k:'temas',type:'many',title:'¿Qué te gustaría trabajar?',sub:'Podés elegir varias. Si preferís, lo charlamos en la admisión.',opts:['Ansiedad o estrés','Tristeza o desgano','Relaciones o pareja','Un duelo o una pérdida','Autoestima','Trabajo o estudio','Un cambio importante en mi vida','Prefiero contarlo en la admisión'],urg:true},
  {k:'antes',type:'one',title:'¿Hiciste terapia antes?',sub:'No hay respuesta correcta.',opts:['No, sería mi primera vez','Sí, y quiero retomar','Empecé alguna vez, pero dejé']},
  {k:'mod',type:'one',title:'¿Cómo te gustaría hacer terapia?',sub:'Las sesiones online sirven también si vivís fuera de Córdoba.',opts:['Online','Presencial, en Córdoba capital','Me da igual']},
  {k:'horas',type:'many',title:'¿Qué horarios te quedan mejor?',sub:'Podés elegir varios.',opts:['Mañana','Mediodía','Tarde','Noche']},
  {k:'pausa',type:'dai'},
  {k:'datos',type:'form'}
];

/* ---------- estado ---------- */
const S={view:VIEW,src:'',filter:'todas',tab:'consultas',authed:false,loading:VIEW==='panel',consultas:[],psicologas:[],turnos:[]};
{ const o=new URLSearchParams(location.search).get('src'); if(o&&Object.hasOwn(ORIG,o)) S.src=o; }   // ?src=ig | ads | google | wa
let EQ=null;         // equipo público del inicio (null = cargando)
let F=null;          // formulario abierto: {step, ans}
let sheet=null;      // función que dibuja la hoja abierta (o null)
const root=document.getElementById('root');
function toast(m){document.querySelectorAll('.toast').forEach(t=>t.remove());const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),3200);}
async function api(path,opt={}){
  const r=await fetch('/api'+path,{method:opt.method||'GET',headers:opt.body?{'content-type':'application/json'}:{},body:opt.body?JSON.stringify(opt.body):undefined,credentials:'same-origin'});
  let d=null; try{d=await r.json()}catch(e){}
  if(!r.ok){ const e=new Error((d&&d.error)||String(r.status)); e.status=r.status; throw e; }
  return d;
}

function render(keep=true){
  const y=window.scrollY, cr=document.getElementById('carr'), cx=cr?cr.scrollLeft:0;
  let h=S.view==='landing'?`<div class="demobar"><span><b>Versión de prueba.</b> Las consultas ya se guardan, pero el sitio todavía no está lanzado.</span></div>`:'';
  h+= S.view==='landing'?landing():S.authed?panel():dLogin();
  if(F) h+=funnel();
  if(sheet) h+=`<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true">${sheet()}</div></div>`;
  root.innerHTML=h;
  if(keep) window.scrollTo(0,y);
  const cr2=document.getElementById('carr'); if(cr2) cr2.scrollLeft=cx;
}

/* =========================================================
   LANDING
   ========================================================= */
const TAR={
  ar:{tab:'Vivo en Argentina',short:'En Argentina',icon:'pin',bg:C.azul2,dot:C.azul,ink:C.pizarra,price:PRECIO,per:'Por sesión con tu psicóloga',
      inc:['Admisión gratis conmigo, online o presencial en Córdoba','Pienso con quién del equipo te conviene seguir','Te presento a tu psicóloga y coordinan tus sesiones','Sesiones online o presenciales en Córdoba'],cta:'Quiero mi admisión',pais:'Argentina'},
  ext:{tab:'Vivo en otro país',short:'En otro país',icon:'video',bg:C.mostaza2,dot:C.mostaza,ink:'#6B5014',price:PRECIO_INT,per:'Por sesión online',
      inc:['Admisión gratis conmigo, por videollamada','Desde cualquier país, en tu horario','Te derivo con una psicóloga del equipo que atiende online','Te pasamos cómo pagar desde el exterior'],cta:'Quiero mi admisión',pais:'Otro país'},
  os:{tab:'Tengo obra social',short:'Obra social',icon:'heart',bg:C.salvia2,dot:'#B9C9AE',ink:'#45603A',price:'Consultanos',per:'Según tu obra social',
      inc:['Algunas psicólogas de la red trabajan con obras sociales','Contanos cuál tenés en el formulario','En la admisión te contamos tus opciones','Si no hay cobertura, buscamos la mejor alternativa para vos'],cta:'Contar mi obra social',pais:'Argentina'}
};
function tarifas(){
  const k=S.tar||'ar', t=TAR[k];
  return `<div class="ptabs" role="tablist" aria-label="Tu caso">${Object.entries(TAR).map(([id,x])=>`<button role="tab" aria-selected="${id===k}" class="${id===k?'on':''}" data-act="tar" data-v="${id}">${ic(x.icon,17)} <span class="tl">${x.tab}</span><span class="ts">${x.short}</span></button>`).join('')}</div>
  <div class="pcard" role="tabpanel">
    <div class="pl" style="background:${t.bg};color:${t.ink}"><style>.pcard .pl::after{background:${t.dot}}</style>
      <span class="chip" style="background:#ffffffb0;color:${t.ink}">${t.tab}</span>
      <div class="big" style="${k==='os'?'font-size:clamp(40px,5.4vw,56px)':''}">${t.price}</div>
      <p class="per">${t.per}</p>
      <div class="row mt24" style="gap:12px;position:relative;z-index:1"><span class="dai-av" style="width:50px;height:50px"><img src="${DAI_FACE}" alt=""></span><p class="small" style="max-width:240px">"No tenés que saber con quién vas. Para eso estoy yo."<br><b>Dai</b></p></div>
    </div>
    <div class="pr"><b>Qué incluye</b>
      <div class="inc">${t.inc.map(x=>`<div><i style="background:${t.ink}">${ic('check',14,3)}</i><span>${x}</span></div>`).join('')}</div>
      <button class="btn terra block" style="margin-top:auto;margin-top:24px" data-act="startTar" data-v="${k}">${t.cta} ${ic('arrow',20)}</button>
    </div>
  </div>`;
}
const WORDS=[
  {t:'Ansiedad y estrés',  c:'#D9542F', s:1.15, x:0,  y:10, mx:0,  my:0,  r:-2},            // terracota: agitación
  {t:'Duelos',             c:'#1E2B36', s:1.1,  x:22, y:0,  mx:58, my:4,  r:2, dark:true},  // negro: pérdida
  {t:'Tristeza o desgano', c:'#5F7C98', s:1,    x:33, y:38, mx:8,  my:16, r:1},             // azul apagado
  {t:'Relaciones y pareja',c:'#C2577A', s:1.05, x:52, y:4,  mx:30, my:30, r:-1},            // rosa: vínculo
  {t:'Autoestima',         c:'#C9962E', s:1.15, x:80, y:22, mx:2,  my:44, r:2},             // dorado: valor propio
  {t:'Trabajo y estudio',  c:'#2F4A62', s:0.95, x:5,  y:66, mx:40, my:52, r:-2},            // pizarra: lo cotidiano
  {t:'Adolescencia',       c:'#8E6FAE', s:1.05, x:58, y:62, mx:4,  my:68, r:1},             // lila
  {t:'Cambios de vida',    c:'#6F8765', s:1.1,  x:76, y:72, mx:34, my:82, r:-1}             // verde: crecer
];
function landing(){
  const team=['#E4EEF6','#FBE3D9','#F7EDD2','#E4EBDD','#EDE6F2'];
  return `<header class="hero"><div class="wrap">
    <nav class="nav">${logo(28)}<button class="psi-pill" data-act="psiSoon">¿Sos psicóloga? <em>Pronto</em></button></nav>
    <div class="hero-grid">
      <div class="h-text">
        <p class="kicker" style="color:var(--pizarra)">Red de psicólogas · Córdoba y online</p>
        <h1 class="mt10">Empezar terapia<br>puede ser <em>simple.</em></h1>
        <p class="lead">Soy Dai, psicóloga y fundadora de Psicored. Sabemos que dar el paso no es fácil ✨ Por eso te acompañamos desde el inicio: primero charlamos vos y yo, y después pienso con quién del equipo te conviene seguir.</p>
        <div class="meta"><span>${ic('video',17)} Online desde cualquier país</span><span>${ic('pin',17)} Presencial en Córdoba</span></div>
      </div>
      <div class="h-card"><div class="hcard">
        <h2>Contanos qué te pasa</h2>
        <div class="hsteps"><b>Paso 1 de ${Q.length}</b> · Tu consulta</div>
        <div class="hprog"><i></i></div>
        <p class="mt18" style="font-weight:700">¿Para quién es la consulta?</p>
        <div class="tiles">
          <button class="tile" data-act="startWith" data-v="Para mí"><span class="ti">${ic('user',30,1.7)}</span><b>Para mí</b><span>18 o más</span></button>
          <button class="tile" data-act="startWith" data-v="Para mi hijo o hija adolescente"><span class="ti">${ic('user',24,1.7)}</span><b>Hijo o hija</b><span>adolescente</span></button>
          <button class="tile" data-act="startWith" data-v="Para mi pareja y yo"><span class="ti">${ic('users',30,1.7)}</span><b>Pareja</b><span>los dos</span></button>
        </div>
        <div class="foot-note"><span>${ic('clock',15)} 2 minutos</span><span>${ic('wa',15)} Te respondo por WhatsApp</span><span>${ic('lock',15)} Solo yo veo tus respuestas</span></div>
      </div></div>
      <div class="h-photo"><div class="photo"><img src="${DAI_IMG}" alt="Dai Alfaro, psicóloga y fundadora de Psicored">
        <span class="sticker2">+30 psicólogas</span>
        <div class="sticker"><b>Lic. Dai Alfaro</b><span class="tiny muted">Psicóloga · MP 10818<br>Fundadora de Psicored</span></div></div></div>
    </div></div></header>

  <main class="wrap">
    <section class="block" id="como"><p class="kicker">Cómo empezar terapia con nosotras</p><h2>No tenés que saber con quién vas.</h2>
      <div class="steps">
        <div class="step"><span class="n" style="background:${C.azul2};color:${C.pizarra}">1</span><h3>Nos escribís</h3><p>Respondés unas preguntas cortas. Nada es obligatorio contar en detalle.</p></div>
        <div class="step"><span class="n" style="background:${C.mostaza2};color:#80601A">2</span><h3>Hacemos una pequeña admisión</h3><p>Una primera charla conmigo, online o presencial, para entender qué necesitás.</p></div>
        <div class="step"><span class="n" style="background:${C.terra2};color:${C.terra}">3</span><h3>Te derivamos con la indicada</h3><p>Pensamos cuál es la mejor derivación dentro del equipo, y empezás tu proceso con ella.</p></div>
      </div></section>

    <section class="block"><p class="kicker">Por qué Psicored</p><h2>Una red grande, con trato de cerca.</h2>
      <div class="why">
        <div class="card" style="background:${C.azul2}"><h3>Cuidado desde el primer momento</h3><p>No es un algoritmo ni un listado: la primera charla es conmigo y la derivación la pienso para vos.</p></div>
        <div class="card" style="background:${C.mostaza2}"><h3>Más de 30 psicólogas</h3><p>Con distintas especialidades, para adolescentes, adultos y parejas.</p></div>
        <div class="card" style="background:${C.salvia2}"><h3>Presencial y online</h3><p>Consultorios en Córdoba capital, y sesiones online desde donde estés.</p></div>
        <div class="card" style="background:${C.terra2}"><h3>Un mismo criterio</h3><p>Todas trabajamos con los mismos lineamientos, y yo sigo cerca de tu proceso.</p></div>
      </div></section>

    <section class="block"><p class="kicker">Te podemos acompañar con</p><h2>Lo que te esté pasando.</h2>
      <ul class="cloud" aria-label="Temas con los que acompañamos">${WORDS.map((w,k)=>`<li class="fw ${w.dark?'dark':''}" style="--x:${w.x}%;--y:${w.y}%;--mx:${w.mx}%;--my:${w.my}%;--s:${w.s};--c:${w.c};--d:${(5.5+(k%4)*0.9).toFixed(1)}s;--dl:-${(k*0.7).toFixed(1)}s;--r:${w.r}deg">${w.t}</li>`).join('')}</ul></section>

    <section class="block" id="equipo"><p class="kicker">El equipo</p><h2>Somos más de 30 psicólogas.</h2>
      ${EQ&&EQ.length?carrusel():`<div class="team">${Array.from({length:18},(_,i)=>`<i style="background:${team[i%5]}">${'MLCSAPVGRNJFEBTDKI'[i]}</i>`).join('')}<i style="background:${C.pizarra};color:#fff;font-size:15px">+30</i></div>`}</section>

    <section class="block" id="tarifas"><p class="kicker">Tarifas</p><h2>Terapia alcanzable, estés donde estés.</h2>
      <p class="muted mt10" style="max-width:640px">Queremos que empezar terapia sea posible para cualquier persona. Elegí tu caso y mirá cuánto sale cada sesión.</p>
      ${tarifas()}
      <p class="small muted mt14">La admisión conmigo es gratis y sin compromiso.</p></section>

    <section class="block"><p class="kicker">Preguntas frecuentes</p><h2>Lo que más nos preguntan.</h2>
      <div class="faq">
        <details><summary>¿Cuánto cuesta?</summary><p>La admisión conmigo es gratis. Cada sesión con tu psicóloga cuesta ${PRECIO} si vivís en Argentina y ${PRECIO_INT} si vivís en otro país.</p></details>
        <details><summary>¿Cómo es la admisión?</summary><p>Es una primera charla conmigo, online o presencial, para entender qué te trae y pensar cuál es la mejor derivación dentro del equipo. No hace falta que sepas nada de antemano.</p></details>
        <details><summary>¿Qué pasa cuando les escribo?</summary><p>Te respondo yo, coordinamos tu admisión y, después de charlar, te presento a la psicóloga del equipo que te va a acompañar.</p></details>
        <details><summary>¿Puedo hacer terapia online si no vivo en Córdoba?</summary><p>Sí. Muchas psicólogas de la red atienden online, también a personas que viven en otras ciudades o países.</p></details>
        <details><summary>¿Y si no me siento cómoda con la psicóloga?</summary><p>Me avisás y buscamos otra opción dentro de la red. Que te sientas a gusto es parte del proceso.</p></details>
        <details><summary>¿Atienden por obra social?</summary><p>Algunas psicólogas de la red sí. Contanos cuál tenés en el formulario y en la admisión te contamos las opciones.</p></details>
        <details><summary>¿Cómo pago si vivo en otro país?</summary><p>Te pasamos las opciones de pago internacional cuando coordinás tus sesiones con tu psicóloga.</p></details>
      </div></section>

    <section class="cta-final"><div><h2>Dar el paso no es fácil.<br>Y lo sabemos.</h2><p class="mt10" style="opacity:.85;position:relative;z-index:1">Si todavía tenés dudas, está bien. Podés escribirnos 💌</p></div><div class="row" style="gap:10px;flex-wrap:wrap;position:relative;z-index:1"><button class="btn" data-act="start">Quiero empezar ${ic('arrow',20)}</button><button class="btn wa" data-act="waFab">${ic('wa',20)} Escribirnos</button></div></section>
  </main>
  <footer class="wrap"><div class="foot">
    <div>${logo(22)}<p class="mt10">Red de psicólogas en Córdoba. Terapia presencial y online.</p><p class="mt10 row" style="gap:8px">${ic('ig',18)} @psicolred</p></div>
    <div class="urg"><b>¿Estás atravesando una urgencia?</b><br>Este formulario no es para urgencias. Llamá al 107 o acercate a la guardia más cercana.</div>
    <div><b style="color:var(--ink)">¿Sos psicóloga?</b><p class="mt6">Muy pronto vas a poder sumarte a la red desde acá.</p><p class="tiny mt10"><a href="/privacidad/" style="color:inherit">Privacidad y términos</a></p></div>
  </div></footer>
  <div class="stickycta"><button class="btn terra" data-act="start">Quiero empezar</button></div>
  <button class="fab" data-act="waFab" aria-label="Escribir por WhatsApp">${ic('wa',28)}</button>`;
}

const iniciales=n=>String(n).replace(/^(lic|lica|licda|dra?|psic|mg|prof)\.?\s+/i,'').split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase();
const COLS=['#E4EEF6','#FBE3D9','#F7EDD2','#E4EBDD','#EDE6F2'];
function carrusel(){
  return `<div class="carr-wrap ${EQ.length>4?'many':''}"><button class="carr-btn prev" data-act="carr" data-v="-1" aria-label="Ver anteriores">${ic('back',22)}</button>
    <div class="carr" id="carr" tabindex="0" aria-label="Psicólogas del equipo">${EQ.map((p,i)=>`<article class="pcar">
      <div class="pf" style="background:${COLS[i%5]}">${p.foto?`<img src="${esc(p.foto)}" alt="${esc(p.name)}" loading="lazy">`:`<span>${esc(iniciales(p.name))}</span>`}</div>
      <b>${esc(p.name)}</b>${p.esp?`<span class="pe">${esc(p.esp)}</span>`:''}${p.bio?`<p>${esc(p.bio)}</p>`:''}
      ${p.bio&&p.bio.length>130?`<button class="more" data-act="bioMore" data-id="${p.id}">Leer más</button>`:''}</article>`).join('')}</div>
    <button class="carr-btn next" data-act="carr" data-v="1" aria-label="Ver más">${ic('arrow',22)}</button></div>`;
}
/* verificación invisible de Cloudflare: devuelve un token, o '' si no cargó */
function tokenRobot(){ return new Promise(res=>{
  if(!window.turnstile) return res('');
  let box=document.getElementById('ts-box');
  if(box){ try{ turnstile.remove(box.dataset.w); }catch(e){} } else { box=document.createElement('div'); box.id='ts-box'; document.body.appendChild(box); }
  const t=setTimeout(()=>res(''),15000), fin=v=>{ clearTimeout(t); res(v); };
  try{ box.dataset.w=turnstile.render(box,{sitekey:TS_KEY,callback:fin,'error-callback':()=>fin(''),'expired-callback':()=>fin('')}); }catch(e){ fin(''); }
}); }
async function cargarEquipo(){ try{ const r=await fetch('/api/equipo'); EQ=r.ok?(await r.json()).equipo:[]; }catch(e){ EQ=[]; } if(!F&&!sheet) render(); }

/* =========================================================
   FORMULARIO PASO A PASO
   ========================================================= */
function funnel(){
  const q=Q[F.step], total=Q.length, pct=Math.round((F.step+1)/(total+1)*100);
  const top=`<div class="f-top"><button class="icon" data-act="fback" aria-label="Volver">${ic('back')}</button><div class="prog" aria-label="Progreso"><i style="width:${F.done?100:pct}%"></i></div><button class="icon" data-act="fclose" aria-label="Cerrar">${ic('x')}</button></div>`;
  if(F.done){
    const anim=F.shown!=='done'; F.shown='done';
    return `<div class="funnel soft" role="dialog" aria-label="Formulario">${top}<div class="f-body ${anim?'slide':''}" style="text-align:center"><div class="done-ic" style="${anim?'':'animation:none'}">${ic('check',44,2.6)}</div>
      <h2>¡Listo, ${esc(F.doneName.split(/\s+/)[0])}!</h2><p class="sub" style="font-size:17px">Recibí tu consulta. Te escribo por WhatsApp en menos de 24 horas hábiles para coordinar tu admisión.</p>
      <div class="bubble mt24" style="text-align:left"><div class="row" style="gap:10px;margin-bottom:8px"><span class="dai-av" style="width:36px;height:36px"><img src="${DAI_FACE}" alt=""></span><b class="small">Dai</b></div>Gracias por animarte ✨ Dar el paso de empezar terapia no es fácil, y lo hiciste. Nos vemos pronto.</div>
      <p class="small muted mt24">¿Preferís no esperar?</p></div>
      <div class="f-bot"><button class="btn wa block" data-act="waDone">${ic('wa',22)} Escribirle a Dai ahora</button><button class="btn ghost block mt10" data-act="fclose">Volver al inicio</button></div></div>`;
  }
  let body='', can=true;
  if(q.type==='one'||q.type==='many'){
    const v=F.ans[q.k];
    can = q.type==='one' ? !!v : (v&&v.length>0);
    body=`<h2>${q.title}</h2><p class="sub">${q.sub}</p><div class="mt14" role="${q.type==='one'?'radiogroup':'group'}">${q.opts.map(o=>{const on=q.type==='one'?v===o:(v||[]).includes(o);return `<button class="opt ${q.type==='many'?'sq':''} ${on?'on':''}" data-act="pick" data-v="${esc(o)}" role="${q.type==='one'?'radio':'checkbox'}" aria-checked="${on}"><span>${o}</span><span class="c">${on?ic('check',15,3):''}</span></button>`;}).join('')}</div>
    ${q.urg?`<p class="tiny muted mt14">Si estás atravesando una urgencia, llamá al 107 o acercate a la guardia más cercana.</p>`:''}`;
  }
  if(q.type==='dai'){
    const t=F.ans.temas||[], first=(F.ans.antes||'').startsWith('No');
    body=`<div class="big-dai"><img src="${DAI_FACE}" alt="Dai"></div><div class="bubble">Gracias por contarme${t.length&&!t.includes('Prefiero contarlo en la admisión')?` sobre ${t.slice(0,2).map(x=>x.toLowerCase()).join(' y ')}`:''}. ${first?'Que sea tu primera vez está perfecto: para eso está la admisión, para que no tengas que saber nada de antemano.':'Me sirve mucho saber que ya tenés un recorrido.'}<br><br>Con esto ya puedo empezar a pensar quién de la red te puede acompañar. Solo me faltan tus datos para escribirte.</div><p class="tiny muted mt10" style="text-align:right">Dai, fundadora de Psicored</p>`;
  }
  if(q.type==='form'){
    const a=F.ans;
    can = formOk(a);
    const ext=a.pais==='Otro país';
    body=`<h2>¿Cómo te contacto?</h2><p class="sub">Te escribo yo por WhatsApp para coordinar tu admisión.</p>
    <div class="mt18"><div class="field"><label for="f-n">Nombre</label><input id="f-n" class="input" data-f="name" value="${esc(a.name||'')}" autocomplete="given-name"></div>
    <div class="field"><label>¿Dónde vivís?</label><div class="row" style="gap:8px">${['Argentina','Otro país'].map(p=>`<button class="btn sm ${a.pais===p?'':'ghost'}" style="${a.pais===p?'':'background:#fff'}" data-act="pais" data-v="${p}">${p}</button>`).join('')}</div></div>
    ${ext?`<div class="field"><label for="f-c">País</label><input id="f-c" class="input" data-f="paisN" value="${esc(a.paisN||'')}" placeholder="Por ejemplo: España"></div>`:''}
    <div class="field"><label for="f-w">WhatsApp</label><input id="f-w" class="input" data-f="wa" value="${esc(a.wa||'')}" inputmode="tel" placeholder="${ext?'+34 600 123 456':'351 123-4567'}" autocomplete="tel"><span class="tiny muted">${ext?'Con el código de tu país.':'Con característica, sin 0 ni 15.'}</span></div>
    ${!ext?`<div class="field"><label for="f-o">Obra social (opcional)</label><input id="f-o" class="input" data-f="os" value="${esc(a.os||'')}" placeholder="Si tenés, contanos cuál"></div>`:''}
    <div class="field"><label for="f-e">Email (opcional)</label><input id="f-e" class="input" type="email" data-f="email" value="${esc(a.email||'')}" autocomplete="email"><span class="tiny muted">Te mandamos la confirmación de tu consulta.</span></div>
    <input class="hp" data-f="web" tabindex="-1" autocomplete="off" aria-hidden="true">
    <label class="check mt10"><input type="checkbox" data-f="ok" ${a.ok?'checked':''}><span>Acepto que Psicored use mis datos, de forma confidencial, para coordinar mi admisión y derivarme con una psicóloga. <a href="/privacidad/" target="_blank" rel="noopener" style="color:var(--pizarra);font-weight:600">Cómo cuidamos tus datos</a></span></label>
    <p class="tiny muted mt14 row" style="gap:6px">${ic('lock',14)} Solo Dai ve tus respuestas.</p></div>`;
  }
  const btn=q.type==='form'?'Enviar':q.type==='dai'?'Seguir':'Siguiente';
  const anim=F.step!==F.shown; F.shown=F.step;
  return `<div class="funnel ${q.type==='dai'?'soft':''}" role="dialog" aria-label="Formulario">${top}<div class="f-body ${anim?'slide':''}">${body}</div>
    <div class="f-bot"><button class="btn block" data-act="fnext" ${can&&!F.sending?'':'disabled'}>${F.sending?'Enviando…':btn}</button>${q.type==='many'||q.type==='one'?`<p class="tiny muted mt10" style="text-align:center">Paso ${F.step+1} de ${total}</p>`:''}</div></div>`;
}

/* marca las opciones sin redibujar la pantalla: no salta ni vuelve arriba */
function paintOpts(q){
  const v=F.ans[q.k];
  document.querySelectorAll('.funnel .opt').forEach(b=>{ const on=q.type==='one'?v===b.dataset.v:(v||[]).includes(b.dataset.v);
    b.classList.toggle('on',on); b.setAttribute('aria-checked',on); b.querySelector('.c').innerHTML=on?ic('check',15,3):''; });
  const nb=document.querySelector('[data-act=fnext]'); if(nb) nb.disabled=q.type==='one'?!v:!(v&&v.length);
}

/* =========================================================
   PANEL DE DAI
   ========================================================= */
const ST=[['nueva','Nueva','bad'],['contactada','Contactada','warn'],['entrevista','Admisión agendada','info'],['derivada','Derivada','ok'],['nosiguio','No siguió','mute']];
let SH=null;         // datos de la hoja abierta del panel

/* fechas, siempre en hora de Argentina */
const dk=ms=>new Date(ms).toLocaleDateString('en-CA',{timeZone:TZ});   // AAAA-MM-DD
const hora=ms=>new Intl.DateTimeFormat('es-AR',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(ms);
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function diaLabel(ms){ const k=dk(ms); if(k===dk(Date.now())) return 'Hoy'; if(k===dk(Date.now()-864e5)) return 'Ayer';
  return cap(new Intl.DateTimeFormat('es-AR',{timeZone:TZ,weekday:'long',day:'numeric',month:'long'}).format(ms)); }
function fTurno(ms){ const p=new Intl.DateTimeFormat('es-AR',{timeZone:TZ,weekday:'long',day:'numeric',month:'numeric'}).formatToParts(ms), g=t=>(p.find(x=>x.type===t)||{}).value;
  return `${g('weekday')} ${g('day')}/${g('month')} a las ${hora(ms)} h`; }

/* WhatsApp: arma el número para wa.me */
function waNum(num,pais){ let d=String(num||'').replace(/\D/g,''); if(!d) return '';
  if(!pais||pais==='Argentina'){ d=d.replace(/^54/,'').replace(/^9/,'').replace(/^0/,''); return '549'+d; }
  return d.replace(/^00/,''); }
function abrirWaA(num,pais,msg){ const n=waNum(num,pais); if(!n){toast('Falta el número de WhatsApp');return;}
  window.open('https://wa.me/'+n+'?text='+encodeURIComponent(msg),'_blank','noopener'); }

/* mensajes ya armados */
const primero=x=>{ const w=String(x.name||'').trim().split(/\s+/); return w.find(t=>!/^(lic|lica|licda|dra?|psic|psi|mg|mgter|prof)\.?$/i.test(t))||w[0]; };   // salta títulos: Lic., Dra., …
const ext=c=>!!c.pais&&c.pais!=='Argentina';
const PLANT=[
  {k:'hola',t:'Primer contacto',m:c=>`Hola ${primero(c)}, ¿cómo estás? Soy Dai, de Psicored 😊 Recibí tu consulta, gracias por escribirnos.\n\n¿Te parece si coordinamos tu admisión? Es una charla corta conmigo${(c.modalidad||'').startsWith('Presencial')?'':', por videollamada'}. ¿Qué días y horarios te quedan cómodos?`},
  {k:'horarios',t:'Proponer horarios',m:c=>`Hola ${primero(c)}! Para tu admisión tengo estos horarios${ext(c)?' (hora de Argentina)':''}:\n\n• \n• \n• \n\n¿Alguno te queda bien?`},
  {k:'seguimiento',t:'Seguimiento',m:c=>`Hola ${primero(c)}, ¿cómo estás? Te escribo de Psicored por la consulta que nos dejaste. Si todavía querés empezar, contame y lo coordinamos. Y si no es el momento, está todo bien 💛`}
];
const urlTurno=tok=>location.origin+'/turno/'+tok;
function lugarTxt(t){ return t.modalidad==='online' ? (t.lugar?`por videollamada (link: ${t.lugar})`:'por videollamada') : (t.lugar?`presencial, en ${t.lugar}`:'presencial'); }
function msgPac(t,c,p){
  const zona=ext(c)?' (hora de Argentina; en el link lo ves en tu horario)':'';
  if(t.tipo==='admision') return `Hola ${primero(c)}! Te confirmo tu admisión conmigo el ${fTurno(t.start)}${zona}, ${lugarTxt(t)}.\n\nAgregala a tu calendario: ${urlTurno(t.tok_pac)}\n\nCualquier cosa me escribís. Dai · Psicored`;
  return `Hola ${primero(c)}! Como charlamos, vas a empezar tu proceso con ${p?p.name:'tu psicóloga'}. Tu primera sesión es el ${fTurno(t.start)}${zona}, ${lugarTxt(t)}.\n\nAgregala a tu calendario: ${urlTurno(t.tok_pac)}\n\n¡Te deseo un muy buen comienzo! Dai · Psicored`;
}
const INC=[['para','Para quién'],['temas','Qué quiere trabajar'],['antes','Terapia antes'],['horas','Horarios'],['os','Obra social'],['note','Mis notas']];
function msgPsi(t,c,p,inc){
  const v={para:c.para,temas:(c.temas||[]).join(', '),antes:c.antes,horas:(c.horas||[]).join(', '),os:c.os,note:c.note};
  const extra=INC.filter(([k])=>inc[k]&&v[k]).map(([k,l])=>`${l}: ${v[k]}`).join('\n');
  return `Hola ${primero(p)}! Te derivo a ${c.name}.\nPrimera sesión: ${fTurno(t.start)}, ${lugarTxt(t)}.\nSu WhatsApp: ${c.wa}${ext(c)?` (vive en ${c.pais})`:''}${extra?'\n\n'+extra:''}\n\nAgregala a tu calendario: ${urlTurno(t.tok_psi)}\n\n¡Gracias! Dai`;
}

/* datos */
async function cargar(silencioso){
  try{ const d=await api('/admin/datos'); Object.assign(S,d,{authed:true}); }
  catch(e){ if(e.status===401) S.authed=false; else if(!silencioso) toast('No se pudieron cargar las consultas. Revisá tu conexión.'); }
  S.loading=false;
  if(!silencioso || !document.activeElement || !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) render();
}
const byId=(arr,id)=>arr.find(x=>x.id===id);
async function patchC(c,cambios){ Object.assign(c,cambios); try{ await api('/admin/consultas/'+c.id,{method:'PATCH',body:cambios}); }catch(e){ toast('No se pudo guardar el cambio'); } }

function dLogin(){
  return `<main class="dlogin"><div class="dcard">
    <div style="text-align:center">${logo(34)}<p class="tiny muted mt6" style="letter-spacing:.08em;font-weight:700">USO INTERNO</p></div>
    <h2 class="mt18" style="font-size:26px;text-align:center">Hola, Dai</h2><p class="small muted mt6" style="text-align:center">Entrá para ver las consultas que llegan desde la web.</p>
    <form data-form="dlogin" class="mt18">
      <div class="field"><label for="dl-e">Email</label><input id="dl-e" name="email" type="email" class="input" autocomplete="username"></div>
      <div class="field"><label for="dl-p">Contraseña</label><input id="dl-p" name="password" class="input" type="password" autocomplete="current-password" required></div>
      <button class="btn block mt10" type="submit">Entrar</button>
    </form>
    <p class="tiny muted mt14" style="text-align:center">La sesión queda abierta 30 días en este dispositivo.</p>
  </div></main>`;
}
function panel(){
  if(S.loading) return `<div class="panel-wrap"><p class="muted">Cargando…</p></div>`;
  const cs=S.consultas, nuevas=cs.filter(c=>c.st==='nueva').length;
  const sub=S.tab==='equipo'?'Las psicólogas a las que derivás. Sus datos se usan para armar los mensajes y los turnos.'
    :nuevas?`Tenés ${nuevas} ${nuevas===1?'consulta nueva':'consultas nuevas'} para responder.`:cs.length?'Respondiste todas las consultas.':'Todavía no llegó ninguna consulta.';
  return `<div class="panel-wrap">
    <div class="ptop"><div>${logo(24)}<h1 class="mt14">${S.tab==='equipo'?'Equipo':'Consultas'}</h1><p class="muted mt6" style="font-size:18px">${sub}</p></div>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn ghost sm" style="background:#fff" data-act="reload">Actualizar</button><button class="btn ghost sm" style="background:#fff" data-act="passForm">${ic('lock',16)} Contraseña</button><button class="btn ghost sm" style="background:#fff" data-act="logout">Salir</button></div></div>
    <div class="seg ptab mt18"><button class="${S.tab==='consultas'?'on':''}" data-act="tab" data-v="consultas">Consultas</button><button class="${S.tab==='equipo'?'on':''}" data-act="tab" data-v="equipo">Equipo (${S.psicologas.length})</button></div>
    ${S.tab==='equipo'?equipo():consultasView()}
  </div>`;
}
function consultasView(){
  const cs=S.consultas, f=S.filter, n=k=>cs.filter(c=>c.st===k).length;
  const list=f==='todas'?cs:cs.filter(c=>c.st===f);
  const grupos=[]; list.forEach(c=>{ const k=dk(c.created_at); let g=grupos[grupos.length-1]; if(!g||g.k!==k){ g={k,label:diaLabel(c.created_at),items:[]}; grupos.push(g);} g.items.push(c); });
  return `<div class="seg mt14">${[['todas','Todas'],...ST.map(s=>[s[0],s[1]])].map(([k,l])=>`<button class="${f===k?'on':''}" data-act="filter" data-v="${k}">${l}${k!=='todas'&&n(k)?` (${n(k)})`:''}</button>`).join('')}</div>
    ${grupos.map(g=>`<h3 class="dayh">${g.label} <span>${g.items.length}</span></h3><div class="cards">${g.items.map(card).join('')}</div>`).join('')||`<p class="muted mt18">${cs.length?'No hay consultas con ese filtro.':'Cuando alguien complete el formulario de la web, aparece acá.'}</p>`}
    <p class="tiny muted mt24 row" style="gap:6px">${ic('lock',14)} Solo vos ves estas consultas. Se actualizan solas cada minuto.</p>`;
}
function card(c){
  const s=ST.find(x=>x[0]===c.st)||ST[0], ts=S.turnos.filter(t=>t.consulta_id===c.id);
  const fila=(l,v)=>v?`<span>${l}</span><span>${esc(v)}</span>`:'';
  return `<div class="ccard ${c.st==='nueva'?'new':''}"><div class="row between" style="align-items:flex-start"><div><b style="font-size:19px">${esc(c.name)}</b><div class="tiny muted">${hora(c.created_at)} h${c.src?` · llegó por ${ORIG[c.src]}`:''}</div></div><span class="chip ${s[2]}">${s[1]}</span></div>
    <div class="ans">${fila('Para',c.para)}${fila('Quiere trabajar',(c.temas||[]).join(', '))}${fila('Terapia antes',c.antes)}${fila('Modalidad',c.modalidad)}${fila('Horarios',(c.horas||[]).join(', '))}
      <span>Vive en</span><span>${esc(c.pais||'Argentina')} · sesión ${ext(c)?PRECIO_INT:PRECIO}</span>${fila('Obra social',c.os)}${fila('WhatsApp',c.wa)}${c.email?`<span>Email</span><span><a href="mailto:${esc(c.email)}" style="color:var(--pizarra)">${esc(c.email)}</a></span>`:''}</div>
    ${ts.map(t=>{ const p=byId(S.psicologas,t.psicologa_id); return `<div class="trow">${ic('clock',16)}<span><b>${t.tipo==='admision'?'Admisión':'Sesión'+(p?' con '+esc(primero(p)):'')}</b> · ${esc(fTurno(t.start))}</span><span class="grow"></span><button data-act="verTurno" data-id="${t.id}">Mensajes</button><button data-act="delTurno" data-id="${t.id}">Cancelar</button></div>`; }).join('')}
    <textarea class="note" data-note="${c.id}" placeholder="Notas (solo las ves vos)">${esc(c.note)}</textarea>
    <div class="row mt14" style="gap:8px;flex-wrap:wrap"><button class="btn wa sm" data-act="waC" data-id="${c.id}">${ic('wa',17)} Escribirle</button><button class="btn sm" data-act="agendar" data-id="${c.id}">${ic('clock',17)} Agendar</button></div>
    <div class="states" role="group" aria-label="Estado">${ST.map(x=>`<button class="${c.st===x[0]?'on':''}" data-act="st" data-id="${c.id}" data-v="${x[0]}">${x[1]}</button>`).join('')}<button class="del" data-act="delC" data-id="${c.id}">Borrar</button></div>
  </div>`;
}
const fotoUrl=p=>p.foto_v?`/api/foto/${p.id}?v=${p.foto_v}`:'';
function equipo(){
  const n=S.psicologas.length;
  return `<div class="row mt18" style="gap:10px;flex-wrap:wrap"><button class="btn sm" data-act="psiForm">+ Agregar psicóloga</button><a class="btn ghost sm" style="background:#fff" href="/#equipo" target="_blank" rel="noopener">Ver cómo queda en el inicio</a></div>
    <div class="cards">${S.psicologas.map((p,i)=>`<div class="ccard"><div class="row" style="gap:14px;align-items:flex-start">
      <div class="pthumb" style="background:${COLS[i%5]}">${fotoUrl(p)?`<img src="${fotoUrl(p)}" alt="">`:esc(iniciales(p.name))}</div>
      <div style="flex:1;min-width:0"><div class="row between" style="align-items:flex-start;gap:8px"><b style="font-size:19px">${esc(p.name)}</b><span class="chip ${p.publica?'ok':'mute'}">${p.publica?'En el inicio':'Oculta'}</span></div>
      ${p.esp?`<div class="small muted">${esc(p.esp)}</div>`:''}${p.bio?`<p class="small mt6 clamp">${esc(p.bio)}</p>`:`<p class="tiny mt6" style="color:var(--terra)">Falta el texto de presentación</p>`}</div></div>
      <div class="ans"><span>WhatsApp</span><span>${esc(p.wa||'—')}</span><span>Sesión</span><span>${p.dur} minutos</span>${p.direccion?`<span>Consultorio</span><span>${esc(p.direccion)}</span>`:''}${p.link?`<span>Videollamada</span><span style="word-break:break-all">${esc(p.link)}</span>`:''}${p.email?`<span>Email</span><span>${esc(p.email)}</span>`:''}</div>
      <div class="row mt14" style="gap:8px;flex-wrap:wrap"><button class="btn ghost sm" style="background:#fff" data-act="psiForm" data-id="${p.id}">Editar</button><button class="btn ghost sm" style="background:#fff" data-act="psiDel" data-id="${p.id}">Quitar</button><span class="grow" style="flex:1"></span>
        <button class="btn ghost sm" style="background:#fff" data-act="psiMove" data-id="${p.id}" data-v="-1" ${i===0?'disabled':''} aria-label="Mover antes">↑</button><button class="btn ghost sm" style="background:#fff" data-act="psiMove" data-id="${p.id}" data-v="1" ${i===n-1?'disabled':''} aria-label="Mover después">↓</button></div></div>`).join('')||'<p class="muted">Todavía no cargaste a nadie del equipo. Cargalas para poder derivar y armar los mensajes.</p>'}</div>`;
}

/* ---------- hojas del panel ---------- */
const cerrarX=`<button data-act="closeSheet" aria-label="Cerrar" style="width:40px;height:40px;border-radius:13px;background:#fff;display:grid;place-items:center;flex:none">${ic('x',20)}</button>`;
const hoja=(titulo,cuerpo)=>`<div class="row between">${`<h2 style="font-size:24px">${titulo}</h2>`}${cerrarX}</div>${cuerpo}`;
const campo=(l,k,v,extra='')=>`<div class="field"><label>${l}</label><input class="input" data-sh="${k}" value="${esc(v)}" ${extra}></div>`;
const SHEETS={
  wa(){ const c=byId(S.consultas,SH.id);
    return hoja(`Escribirle a ${esc(primero(c))}`,`<div class="plants mt14">${PLANT.map(p=>`<button class="${SH.pk===p.k?'on':''}" data-act="plant" data-v="${p.k}">${p.t}</button>`).join('')}</div>
      <textarea class="input ta mt14" data-sh="text" rows="8">${esc(SH.text)}</textarea>
      <p class="tiny muted mt6">Podés cambiar el texto acá o en WhatsApp antes de mandarlo.</p>
      <button class="btn wa block mt14" data-act="waSend">${ic('wa',20)} Abrir WhatsApp</button>`); },
  ag(){ const c=byId(S.consultas,SH.id), ses=SH.tipo==='sesion';
    const psiOpts=S.psicologas.map(p=>`<option value="${p.id}" ${SH.psi===p.id?'selected':''}>${esc(p.name)}</option>`).join('');
    return hoja(`Agendar a ${esc(primero(c))}`,`<div class="plants mt14"><button class="${!ses?'on':''}" data-act="agTipo" data-v="admision">Admisión conmigo</button><button class="${ses?'on':''}" data-act="agTipo" data-v="sesion">Sesión con psicóloga</button></div>
      <div class="mt14">${ses?(S.psicologas.length?`<div class="field"><label>Psicóloga</label><select class="input" data-shr="psi"><option value="">Elegí una</option>${psiOpts}</select></div>`:`<p class="small" style="background:var(--mostaza-2);padding:12px 14px;border-radius:14px">Primero cargá a las psicólogas en la pestaña <b>Equipo</b>.</p>`):''}
      <div class="row" style="gap:10px;align-items:flex-start"><div style="flex:1">${campo('Día','fecha',SH.fecha,'type="date"')}</div><div style="flex:1">${campo('Hora (Argentina)','hora',SH.hora,'type="time" step="300"')}</div><div style="width:92px">${campo('Minutos','dur',SH.dur,'type="number" min="5" max="240"')}</div></div>
      <div class="field"><label>Modalidad</label><div class="plants">${['online','presencial'].map(m=>`<button class="${SH.modalidad===m?'on':''}" data-act="agMod" data-v="${m}">${cap(m)}</button>`).join('')}</div></div>
      ${campo(SH.modalidad==='online'?'Link de la videollamada (opcional)':'Dirección del consultorio','lugar',SH.lugar,SH.modalidad==='online'?'inputmode="url" placeholder="https://meet.google.com/…"':'placeholder="Calle 123, Córdoba"')}
      ${ext(c)?`<p class="tiny muted">${esc(primero(c))} vive en ${esc(c.pais)}: el link le muestra el turno en su horario.</p>`:''}</div>
      <button class="btn block mt14" data-act="agSave" ${ses&&!SH.psi?'disabled':''}>Guardar y armar los mensajes</button>`); },
  msgs(){ const t=byId(S.turnos,SH.tid), c=byId(S.consultas,t.consulta_id), p=byId(S.psicologas,t.psicologa_id);
    return hoja('Turno guardado',`<p class="small muted mt6">${t.tipo==='admision'?'Admisión':'Sesión'} · ${esc(fTurno(t.start))}. Revisá los mensajes y mandalos.</p>
      <p class="mt18" style="font-weight:700">Para ${esc(c.name)}</p>
      <textarea class="input ta mt6" data-sh="tp" rows="7">${esc(SH.tp)}</textarea>
      <div class="row mt10" style="gap:8px;flex-wrap:wrap"><button class="btn wa sm" data-act="sendPac">${ic('wa',17)} Enviar a ${esc(primero(c))}</button><button class="btn ghost sm" style="background:#fff" data-act="copy" data-v="${urlTurno(t.tok_pac)}">Copiar link del calendario</button></div>
      ${t.tipo==='sesion'&&p?`<p class="mt24" style="font-weight:700">Para ${esc(p.name)}</p>
      <div class="plants mt6">${INC.map(([k,l])=>`<button class="${SH.inc[k]?'on':''}" data-act="inc" data-v="${k}">${SH.inc[k]?'✓ ':''}${l}</button>`).join('')}</div>
      <textarea class="input ta mt10" data-sh="tq" rows="9">${esc(SH.tq)}</textarea>
      <div class="row mt10" style="gap:8px;flex-wrap:wrap"><button class="btn wa sm" data-act="sendPsi">${ic('wa',17)} Enviar a ${esc(primero(p))}</button><button class="btn ghost sm" style="background:#fff" data-act="copy" data-v="${urlTurno(t.tok_psi)}">Copiar link del calendario</button></div>`:''}
      <button class="btn ghost block mt24" style="background:#fff" data-act="closeSheet">Listo</button>`); },
  psi(){ const src=SH.fotoData||(!SH.fotoDel&&SH.foto_v?`/api/foto/${SH.id}?v=${SH.foto_v}`:'');
    return hoja(SH.id?'Editar psicóloga':'Agregar psicóloga',`<p class="kicker mt18">Perfil público · se ve en el inicio</p><div class="mt10">
      <div class="field"><label>Foto</label><div class="row" style="gap:12px;flex-wrap:wrap"><div class="pthumb lg">${src?`<img src="${esc(src)}" alt="">`:ic('camera',28)}</div>
        <label class="btn ghost sm" style="background:#fff;cursor:pointer">${src?'Cambiar foto':'Elegir foto'}<input type="file" accept="image/*" data-foto hidden></label>${src?`<button class="btn ghost sm" style="background:#fff" data-act="fotoDel">Quitar foto</button>`:''}</div>
        <span class="tiny muted">Se recorta vertical, centrada en la cara. Mejor una foto con luz y fondo simple.</span></div>
      ${campo('Nombre','name',SH.name,'placeholder="Lic. Laura Gómez"')}
      ${campo('Especialidades','esp',SH.esp,'placeholder="Adolescentes · Parejas · Ansiedad" maxlength="120"')}
      <div class="field"><label>Texto de presentación</label><textarea class="input ta" data-sh="bio" rows="5" maxlength="600" placeholder="Soy psicóloga, trabajo con…">${esc(SH.bio)}</textarea><span class="tiny muted">En la tarjeta se ven unas 3 líneas; el resto con "Leer más".</span></div>
      <div class="field"><label>¿Se muestra en el inicio?</label><div class="plants"><button class="${SH.publica?'on':''}" data-act="psiPub" data-v="1">Sí, mostrar</button><button class="${!SH.publica?'on':''}" data-act="psiPub" data-v="0">No, ocultar</button></div></div></div>
      <p class="kicker mt18">Datos internos · solo los ves vos</p><div class="mt10">
      ${campo('WhatsApp','wa',SH.wa,'inputmode="tel" placeholder="351 123-4567"')}
      ${campo('Dirección del consultorio (si atiende presencial)','direccion',SH.direccion)}${campo('Link de videollamada fijo (si tiene)','link',SH.link,'inputmode="url"')}
      <div class="row" style="gap:10px"><div style="width:130px">${campo('Minutos por sesión','dur',SH.dur,'type="number" min="10" max="240"')}</div><div style="flex:1">${campo('Email (opcional)','email',SH.email,'type="email"')}</div></div></div>
      <button class="btn block mt10" data-act="psiSave">Guardar</button>`); },
  pass(){ const pf=(l,k,ac)=>`<div class="field"><label>${l}</label><input class="input" type="password" data-sh="${k}" value="${esc(SH[k])}" autocomplete="${ac}"></div>`;
    return hoja('Cambiar contraseña',`<p class="small muted mt6">Elegí una que uses solo acá, de 10 caracteres o más. Al cambiarla se cierran las sesiones abiertas en otros dispositivos.</p>
      <form data-form="pass" class="mt14"><input type="text" autocomplete="username" value="${esc(ADMIN_USER)}" hidden>
      ${pf('Contraseña actual','actual','current-password')}${pf('Contraseña nueva','nueva','new-password')}${pf('Repetí la nueva','rep','new-password')}
      <button class="btn block mt10" type="submit">Guardar contraseña</button></form>`); },
  confirm(){ return hoja(SH.title,`<p class="mt10">${SH.text}</p><div class="row mt24" style="gap:10px"><button class="btn terra" data-act="confirmOk">${SH.ok}</button><button class="btn ghost" style="background:#fff" data-act="closeSheet">Volver</button></div>`); }
};
function abrir(datos){ SH=datos; sheet=()=>SHEETS[SH.kind](); render(); }
function preguntar(title,text,ok,fn){ abrir({kind:'confirm',title,text,ok,fn}); }
function agDefaults(){ const p=byId(S.psicologas,SH.psi);
  if(SH.tipo==='admision'){ SH.dur=DAI_MIN; SH.lugar=SH.modalidad==='online'?DAI_LINK:DAI_DIR; }
  else { SH.dur=p?p.dur:50; SH.lugar=p?(SH.modalidad==='online'?p.link:p.direccion):''; } }

/* =========================================================
   ACCIONES
   ========================================================= */
let notaT={};
const A={
  start(){F={step:0,ans:{pais:'Argentina'}};render();},
  tar(el){S.tar=el.dataset.v;render();},
  startTar(el){const t=TAR[el.dataset.v]; F={step:0,ans:{pais:t.pais,osAsk:el.dataset.v==='os'}};render();},
  startWith(el){F={step:1,ans:{pais:'Argentina',para:el.dataset.v}};render();},
  psiSoon(){sheet=()=>`<div class="row between"><span class="chip warn">Próximamente</span>${cerrarX}</div>
    <h2 class="mt14" style="font-size:28px">¿Sos psicóloga?</h2>
    <p class="mt10">Psicored está creciendo. Muy pronto vas a poder postularte desde acá para sumarte a la red.</p>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">${['Pacientes derivados después de una admisión cuidada','Un equipo de más de 30 colegas, supervisiones y encuentros','Una forma de trabajo compartida, con tu propia agenda'].map(t=>`<div class="row" style="gap:10px;align-items:flex-start"><span style="color:${C.terra};margin-top:2px">${ic('check',16,2.6)}</span><p class="small">${t}</p></div>`).join('')}</div>
    <button class="btn wa block mt24" data-act="waFab">${ic('wa',20)} Mientras tanto, escribinos</button>`;render();},
  pais(el){F.ans.pais=el.dataset.v;render();},
  fclose(){F=null;render();},
  fback(){ if(F.done){F=null;render();return;} F.busy=false; if(F.step===0){F=null;}else F.step--; render(); },
  pick(el){ const q=Q[F.step], v=el.dataset.v;
    if(F.busy) return;
    if(q.type==='one'){ F.ans[q.k]=v; paintOpts(q);
      F.busy=true; setTimeout(()=>{ F.busy=false; if(F&&Q[F.step]===q){F.step++;render();} },280); return; }
    const P='Prefiero contarlo en la admisión'; let a=F.ans[q.k]||[];
    if(v===P) a=a.includes(v)?[]:[v]; else { a=a.filter(x=>x!==P); a=a.includes(v)?a.filter(x=>x!==v):a.concat(v); }
    F.ans[q.k]=a; paintOpts(q); },
  async fnext(){ const q=Q[F.step]; if(F.busy||F.sending) return;
    if(q.type==='form'){ const a=F.ans; if(!formOk(a)) return;
      F.sending=true; render();
      try{
        const ts=await tokenRobot();
        await api('/consultas',{method:'POST',body:{ts,name:a.name,wa:a.wa,email:a.email||'',pais:a.pais==='Otro país'?(a.paisN||'Otro país'):'Argentina',os:a.os||'',src:S.src,
          para:a.para,temas:a.temas||[],antes:a.antes,mod:a.mod,horas:a.horas||[],web:a.web||''}});
        F.done=true; F.doneName=a.name.trim();
      }catch(e){ toast(e.message==='robot'?'No pudimos verificar el envío. Recargá la página y probá de nuevo, o escribinos por WhatsApp.':e.status===429?'Ya recibimos varias consultas desde tu conexión. Escribinos por WhatsApp.':'No se pudo enviar. Revisá tu conexión y probá de nuevo.'); }
      F.sending=false; render(); return; }
    F.step++; render(); },
  waDone(){ abrirWa(`Hola Dai, soy ${F.doneName}. Acabo de completar el formulario de la web y quiero coordinar mi admisión.`); },
  waFab(){ abrirWa('Hola, quiero hacer una consulta sobre Psicored.'); },
  closeSheet(){sheet=null;SH=null;render();},
  scrim(el,e){if(e.target===el){sheet=null;SH=null;render();}},

  /* panel */
  async logout(){ try{await api('/logout',{method:'POST'});}catch(e){} S.authed=false; window.scrollTo(0,0); render(false); toast('Cerraste sesión'); },
  reload(){ cargar(); toast('Actualizado'); },
  tab(el){ S.tab=el.dataset.v; render(); },
  filter(el){S.filter=el.dataset.v;render();},
  st(el){ const c=byId(S.consultas,el.dataset.id); patchC(c,{st:el.dataset.v}); render(); },
  delC(el){ const c=byId(S.consultas,el.dataset.id); preguntar('¿Borrar la consulta?',`Se borra la consulta de <b>${esc(c.name)}</b> y sus turnos. No se puede deshacer. Si solo no siguió, mejor marcala como "No siguió".`,'Borrar',async()=>{
    await api('/admin/consultas/'+c.id,{method:'DELETE'}); S.consultas=S.consultas.filter(x=>x!==c); S.turnos=S.turnos.filter(t=>t.consulta_id!==c.id); toast('Consulta borrada'); }); },
  waC(el){ const c=byId(S.consultas,el.dataset.id), p=PLANT[c.st==='nueva'?0:c.st==='contactada'?1:2]; abrir({kind:'wa',id:c.id,pk:p.k,text:p.m(c)}); },
  plant(el){ const c=byId(S.consultas,SH.id), p=PLANT.find(x=>x.k===el.dataset.v); SH.pk=p.k; SH.text=p.m(c); render(); },
  waSend(){ const c=byId(S.consultas,SH.id); abrirWaA(c.wa,c.pais,SH.text); if(c.st==='nueva'){ patchC(c,{st:'contactada'}); toast('La consulta pasó a "Contactada"'); } sheet=null; SH=null; render(); },
  agendar(el){ const c=byId(S.consultas,el.dataset.id), ses=c.st==='entrevista';
    SH={kind:'ag',id:c.id,tipo:ses?'sesion':'admision',psi:'',fecha:'',hora:'',modalidad:(c.modalidad||'').startsWith('Presencial')?'presencial':'online'}; agDefaults(); abrir(SH); },
  agTipo(el){ SH.tipo=el.dataset.v; agDefaults(); render(); },
  agMod(el){ SH.modalidad=el.dataset.v; agDefaults(); render(); },
  async agSave(){ if(!SH.fecha||!SH.hora){ toast('Elegí el día y la hora'); return; }
    if(SH.tipo==='sesion'&&!SH.psi){ toast('Elegí la psicóloga'); return; }
    try{ const r=await api('/admin/turnos',{method:'POST',body:{consulta_id:SH.id,tipo:SH.tipo,psicologa_id:SH.psi,fecha:SH.fecha,hora:SH.hora,dur:SH.dur,modalidad:SH.modalidad,lugar:SH.lugar}});
      const t=r.turno, c=byId(S.consultas,t.consulta_id); S.turnos.push(t); c.st=t.tipo==='sesion'?'derivada':'entrevista'; A.verTurno({dataset:{id:t.id}});
    }catch(e){ toast('No se pudo guardar el turno. Revisá los datos.'); } },
  verTurno(el){ const t=byId(S.turnos,el.dataset.id), c=byId(S.consultas,t.consulta_id), p=byId(S.psicologas,t.psicologa_id);
    const inc={para:true,temas:true,antes:true,horas:false,os:true,note:false};
    abrir({kind:'msgs',tid:t.id,inc,tp:msgPac(t,c,p),tq:p?msgPsi(t,c,p,inc):''}); },
  inc(el){ const t=byId(S.turnos,SH.tid), c=byId(S.consultas,t.consulta_id), p=byId(S.psicologas,t.psicologa_id); SH.inc[el.dataset.v]=!SH.inc[el.dataset.v]; SH.tq=msgPsi(t,c,p,SH.inc); render(); },
  sendPac(){ const t=byId(S.turnos,SH.tid), c=byId(S.consultas,t.consulta_id); abrirWaA(c.wa,c.pais,SH.tp); },
  sendPsi(){ const t=byId(S.turnos,SH.tid), p=byId(S.psicologas,t.psicologa_id); abrirWaA(p.wa,'Argentina',SH.tq); },
  async copy(el){ try{ await navigator.clipboard.writeText(el.dataset.v); toast('Link copiado'); }catch(e){ toast(el.dataset.v); } },
  delTurno(el){ const t=byId(S.turnos,el.dataset.id); preguntar('¿Cancelar el turno?',`El turno del ${esc(fTurno(t.start))} se borra y su link de calendario deja de funcionar. Acordate de avisarle a la persona.`,'Cancelar turno',async()=>{
    await api('/admin/turnos/'+t.id,{method:'DELETE'}); S.turnos=S.turnos.filter(x=>x!==t); toast('Turno cancelado'); }); },
  psiForm(el){ const p=el.dataset.id?byId(S.psicologas,el.dataset.id):{};
    abrir({kind:'psi',id:p.id||'',name:p.name||'',wa:p.wa||'',email:p.email||'',direccion:p.direccion||'',link:p.link||'',dur:p.dur||50,bio:p.bio||'',esp:p.esp||'',publica:p.id?!!p.publica:true,foto_v:p.foto_v||0,fotoData:'',fotoDel:false}); },
  psiPub(el){ SH.publica=el.dataset.v==='1'; render(); },
  fotoDel(){ SH.fotoData=''; SH.fotoDel=true; render(); },
  async psiSave(el){ const b={name:SH.name,wa:SH.wa,email:SH.email,direccion:SH.direccion,link:SH.link,dur:SH.dur,bio:SH.bio,esp:SH.esp,publica:SH.publica};
    if((b.name||'').trim().length<2){ toast('Falta el nombre'); return; }
    el.disabled=true;
    try{ const r=await api('/admin/psicologas'+(SH.id?'/'+SH.id:''),{method:SH.id?'PATCH':'POST',body:b}), id=SH.id||r.id;
      if(SH.fotoData) await api('/admin/psicologas/'+id+'/foto',{method:'PUT',body:{data:SH.fotoData}});
      else if(SH.fotoDel&&SH.foto_v) await api('/admin/psicologas/'+id+'/foto',{method:'DELETE'});
      sheet=null; SH=null; await cargar(); toast('Guardado'); }
    catch(e){ el.disabled=false; toast(e.status===413||e.message==='foto'?'La foto no se pudo guardar. Probá con otra.':'No se pudo guardar'); } },
  async psiMove(el){ const a=S.psicologas, i=a.findIndex(x=>x.id===el.dataset.id), j=i+Number(el.dataset.v); if(j<0||j>=a.length) return;
    [a[i],a[j]]=[a[j],a[i]]; render();
    try{ await api('/admin/orden',{method:'PUT',body:{ids:a.map(x=>x.id)}}); }catch(e){ toast('No se pudo guardar el orden'); } },
  carr(el){ const c=document.getElementById('carr'); if(c) c.scrollBy({left:Number(el.dataset.v)*c.clientWidth,behavior:'smooth'}); },
  bioMore(el){ const i=EQ.findIndex(x=>x.id===el.dataset.id), p=EQ[i];
    sheet=()=>`<div class="row between" style="align-items:flex-start;gap:14px"><div class="row" style="gap:14px"><div class="pthumb lg" style="background:${COLS[i%5]}">${p.foto?`<img src="${esc(p.foto)}" alt="">`:esc(iniciales(p.name))}</div><div><h2 style="font-size:24px">${esc(p.name)}</h2>${p.esp?`<p class="small muted mt6">${esc(p.esp)}</p>`:''}</div></div>${cerrarX}</div>
      <p class="mt18" style="white-space:pre-line">${esc(p.bio)}</p><p class="small muted mt18">Si te gustaría trabajar con ella, contalo en la admisión.</p><button class="btn terra block mt14" data-act="startFromBio">Quiero empezar ${ic('arrow',20)}</button>`; render(); },
  startFromBio(){ sheet=null; A.start(); },
  psiDel(el){ const p=byId(S.psicologas,el.dataset.id); preguntar('¿Quitar del equipo?',`<b>${esc(p.name)}</b> deja de aparecer para derivar. Los turnos que ya tiene siguen funcionando.`,'Quitar',async()=>{
    await api('/admin/psicologas/'+p.id,{method:'DELETE'}); S.psicologas=S.psicologas.filter(x=>x!==p); toast('Quitada del equipo'); }); },
  passForm(){ abrir({kind:'pass',actual:'',nueva:'',rep:''}); },
  async confirmOk(){ const fn=SH.fn; sheet=null; SH=null; try{ await fn(); }catch(e){ toast('No se pudo completar'); } render(); }
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const fn=A[el.dataset.act];if(!fn)return;
  if(el.dataset.act==='scrim'){ if(e.target===el) fn(el,e); return; }   // el fondo de la hoja no cancela clics de adentro (ej. enviar un formulario)
  e.preventDefault();fn(el,e);});
document.addEventListener('submit',async e=>{
  if(e.target.dataset.form==='pass'){ e.preventDefault();
    if(SH.nueva.length<10){ toast('La nueva tiene que tener 10 caracteres o más'); return; }
    if(SH.nueva!==SH.rep){ toast('Las dos contraseñas nuevas no coinciden'); return; }
    const b=e.target.querySelector('button[type=submit]'); b.disabled=true;
    try{ await api('/admin/password',{method:'POST',body:{actual:SH.actual,nueva:SH.nueva}}); sheet=null; SH=null; render(); toast('Contraseña cambiada'); }
    catch(err){ b.disabled=false; toast(err.status===401?'La contraseña actual no es correcta':err.status===429?'Demasiados intentos. Esperá 15 minutos.':'No se pudo cambiar. Probá de nuevo.'); }
    return; }
  if(e.target.dataset.form!=='dlogin') return; e.preventDefault();
  const fd=new FormData(e.target), b=e.target.querySelector('button'); b.disabled=true;
  try{ await api('/login',{method:'POST',body:{email:fd.get('email'),password:fd.get('password')}}); S.loading=true; render(false); await cargar(); }
  catch(err){ b.disabled=false; toast(err.status===429?'Demasiados intentos. Esperá 15 minutos.':err.status===401?'Email o contraseña incorrectos':'No se pudo entrar. Probá de nuevo.'); } });
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.f&&F){ if(t.type==='checkbox'){F.ans.ok=t.checked;} else F.ans[t.dataset.f]=t.value;
    const b=document.querySelector('[data-act=fnext]'); if(b) b.disabled=!formOk(F.ans); }
  if(t.dataset.sh&&SH){ SH[t.dataset.sh]=t.value; if(SH.kind==='ag'){ const b=document.querySelector('[data-act=agSave]'); if(b) b.disabled=SH.tipo==='sesion'&&!SH.psi; } }
  if(t.dataset.note){ const c=byId(S.consultas,t.dataset.note); c.note=t.value; clearTimeout(notaT[c.id]); notaT[c.id]=setTimeout(()=>patchC(c,{note:c.note}),700); }
});
/* recorta la foto a 4:5 (un poco hacia arriba, donde suele estar la cara) y la achica a 600×750 */
async function achicarFoto(file){
  const img=await createImageBitmap(file), W=600, H=750, r=W/H;
  let sw=img.width, sh=img.height; if(sw/sh>r) sw=sh*r; else sh=sw/r;
  const sx=(img.width-sw)/2, sy=(img.height-sh)*0.3, cv=document.createElement('canvas'); cv.width=W; cv.height=H;
  cv.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,W,H);
  return cv.toDataURL('image/jpeg',0.84);
}
document.addEventListener('change',async e=>{const t=e.target;
  if(t.dataset.foto!==undefined&&SH&&t.files&&t.files[0]){ try{ SH.fotoData=await achicarFoto(t.files[0]); SH.fotoDel=false; render(); }catch(err){ toast('No se pudo leer esa imagen. Probá con un JPG o PNG.'); } return; }
  if(t.dataset.f==='ok'&&F){F.ans.ok=t.checked; const b=document.querySelector('[data-act=fnext]'); if(b) b.disabled=!formOk(F.ans);}
  if(t.dataset.shr&&SH){ SH[t.dataset.shr]=t.value; if(SH.kind==='ag') agDefaults(); render(); }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){ if(sheet){sheet=null;SH=null;render();} else if(F){F=null;render();} }});
window.addEventListener('scroll',()=>{ const h=document.querySelector('.hero'); document.body.classList.toggle('past-hero', !!h && window.scrollY > h.offsetHeight-80); },{passive:true});
render(false);
if(VIEW==='landing') cargarEquipo();
if(VIEW==='panel'){ cargar(); setInterval(()=>{ if(S.authed&&!sheet&&document.visibilityState==='visible') cargar(true); },60000); }
