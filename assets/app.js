/* =========================================================
   Psicored · Fase 1: landing para pacientes + formulario + panel de consultas de Dai.
   Cada respuesta del formulario se guarda como "consulta nueva": es la misma
   tabla que usa la sección Ingresos del sistema completo (fase 3).
   ========================================================= */
/* ---------- configuración ---------- */
const WA_NUMERO='';   // WhatsApp de Psicored, solo dígitos con código de país (ej. 549351XXXXXXX). Vacío = los botones avisan que falta.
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
const PRECIO='$40.000', PRECIO_INT='USD 20';  // admisión con Dai: en Argentina y desde otro país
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
const seedC=()=>[
  {id:'c1',name:'Rocío Benítez',pais:'Argentina',os:'OSDE',wa:'351 555-0101',email:'',when:'Hoy 09:12',src:'ig',para:'Para mí',temas:['Ansiedad o estrés'],antes:'No, sería mi primera vez',mod:'Online',horas:['Tarde'],st:'nueva',note:''},
  {id:'c2',name:'Ignacio Pérez',wa:'351 555-0102',email:'',when:'Ayer 21:40',src:'google',para:'Para mí',temas:['Un duelo o una pérdida'],antes:'No, sería mi primera vez',mod:'Presencial, en Córdoba capital',horas:['Mañana'],st:'contactada',note:'Le escribí, me contesta mañana.'},
  {id:'c3',name:'Lautaro Vega',pais:'España',wa:'+34 600 000 000',email:'',when:'Lun 7 dic',src:'ads',para:'Para mí',temas:['Trabajo o estudio','Ansiedad o estrés'],antes:'Empecé alguna vez, pero dejé',mod:'Online',horas:['Noche'],st:'entrevista',note:'Admisión jueves 10, 16 hs.'},
  {id:'c4',name:'Paula Correa',wa:'351 555-0103',email:'',when:'Vie 4 dic',src:'ig',para:'Para mi pareja y yo',temas:['Relaciones o pareja'],antes:'No, sería mi primera vez',mod:'Presencial, en Córdoba capital',horas:['Tarde'],st:'derivada',note:'Derivada a Carla (parejas).'},
  {id:'c5',name:'Florencia M.',wa:'351 555-0104',email:'',when:'Mié 2 dic',src:'ads',para:'Para mí',temas:['Autoestima'],antes:'No, sería mi primera vez',mod:'Online',horas:['Mañana'],st:'nosiguio',note:'No respondió después de dos mensajes.'}
];
let S; try{S=JSON.parse(localStorage.getItem('psicored-landing'));if(!S||S.v!==3)S=null}catch(e){S=null}
if(!S) S={v:3,view:'landing',src:'ig',filter:'todas',consultas:seedC()};
S.view=VIEW; S.authed=false;
{ const o=new URLSearchParams(location.search).get('src'); if(o&&Object.hasOwn(ORIG,o)) S.src=o; }   // ?src=ig | ads | google | wa
let F=null;          // formulario abierto: {step, ans}
let sheet=null, newId=null;
const save=()=>{try{localStorage.setItem('psicored-landing',JSON.stringify(S))}catch(e){}};
const root=document.getElementById('root');
function toast(m){document.querySelectorAll('.toast').forEach(t=>t.remove());const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2800);}

function render(keep=true){
  const y=window.scrollY;
  let h=`<div class="demobar"><span><b>Versión de prueba.</b> ${S.view==='landing'?'Las consultas todavía no le llegan a nadie: no cargues datos reales.':'Las consultas son de ejemplo y el ingreso todavía no tiene seguridad.'}</span></div>`;
  h+= S.view==='landing'?landing():S.authed?panel():dLogin();
  if(F) h+=funnel();
  if(sheet) h+=`<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true">${sheet}</div></div>`;
  root.innerHTML=h;
  if(keep) window.scrollTo(0,y);
  save();
}

/* =========================================================
   LANDING
   ========================================================= */
const TAR={
  ar:{tab:'Vivo en Argentina',short:'En Argentina',icon:'pin',bg:C.azul2,dot:C.azul,ink:C.pizarra,price:PRECIO,per:'Admisión conmigo, una sola vez',
      inc:['Una primera charla conmigo, online o presencial en Córdoba','Pienso con quién del equipo te conviene seguir','Te presento a tu psicóloga y coordinan tus sesiones','Pagás por transferencia o Mercado Pago'],cta:'Quiero mi admisión',pais:'Argentina'},
  ext:{tab:'Vivo en otro país',short:'En otro país',icon:'video',bg:C.mostaza2,dot:C.mostaza,ink:'#6B5014',price:PRECIO_INT,per:'Admisión online, una sola vez',
      inc:['Una primera charla conmigo por videollamada','Desde cualquier país, en tu horario','Te derivo con una psicóloga del equipo que atiende online','Te pasamos cómo pagar desde el exterior'],cta:'Quiero mi admisión',pais:'Otro país'},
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

    <section class="block"><p class="kicker">El equipo</p><h2>Somos más de 30 psicólogas.</h2>
      <p class="muted mt10" style="max-width:620px">Acá va la grilla de fotos del equipo, como la que ya tienen en Instagram.</p>
      <div class="team">${Array.from({length:18},(_,i)=>`<i style="background:${team[i%5]}">${'MLCSAPVGRNJFEBTDKI'[i]}</i>`).join('')}<i style="background:${C.pizarra};color:#fff;font-size:15px">+30</i></div></section>

    <section class="block" id="tarifas"><p class="kicker">Tarifas</p><h2>Terapia alcanzable, estés donde estés.</h2>
      <p class="muted mt10" style="max-width:640px">Queremos que empezar terapia sea posible para cualquier persona. Elegí tu caso y mirá cuánto sale empezar.</p>
      ${tarifas()}
      <p class="small muted mt14">El valor de las sesiones lo acordás con tu psicóloga antes de empezar.</p></section>

    <section class="block"><p class="kicker">Preguntas frecuentes</p><h2>Lo que más nos preguntan.</h2>
      <div class="faq">
        <details><summary>¿Cuánto cuesta?</summary><p>La admisión conmigo cuesta ${PRECIO} si vivís en Argentina y ${PRECIO_INT} si vivís en otro país. El valor de las sesiones lo acordás con tu psicóloga antes de empezar.</p></details>
        <details><summary>¿Cómo es la admisión?</summary><p>Es una primera charla conmigo, online o presencial, para entender qué te trae y pensar cuál es la mejor derivación dentro del equipo. No hace falta que sepas nada de antemano.</p></details>
        <details><summary>¿Qué pasa cuando les escribo?</summary><p>Te respondo yo, coordinamos tu admisión y, después de charlar, te presento a la psicóloga del equipo que te va a acompañar.</p></details>
        <details><summary>¿Puedo hacer terapia online si no vivo en Córdoba?</summary><p>Sí. Muchas psicólogas de la red atienden online, también a personas que viven en otras ciudades o países.</p></details>
        <details><summary>¿Y si no me siento cómoda con la psicóloga?</summary><p>Me avisás y buscamos otra opción dentro de la red. Que te sientas a gusto es parte del proceso.</p></details>
        <details><summary>¿Atienden por obra social?</summary><p>Algunas psicólogas de la red sí. Contanos cuál tenés en el formulario y en la admisión te contamos las opciones.</p></details>
        <details><summary>¿Cómo pago si vivo en otro país?</summary><p>Te pasamos las opciones de pago internacional cuando coordinamos la admisión.</p></details>
      </div></section>

    <section class="cta-final"><div><h2>Dar el paso no es fácil.<br>Y lo sabemos.</h2><p class="mt10" style="opacity:.85;position:relative;z-index:1">Si todavía tenés dudas, está bien. Podés escribirnos 💌</p></div><div class="row" style="gap:10px;flex-wrap:wrap;position:relative;z-index:1"><button class="btn" data-act="start">Quiero empezar ${ic('arrow',20)}</button><button class="btn wa" data-act="waFab">${ic('wa',20)} Escribirnos</button></div></section>
  </main>
  <footer class="wrap"><div class="foot">
    <div>${logo(22)}<p class="mt10">Red de psicólogas en Córdoba. Terapia presencial y online.</p><p class="mt10 row" style="gap:8px">${ic('ig',18)} @psicolred</p></div>
    <div class="urg"><b>¿Estás atravesando una urgencia?</b><br>Este formulario no es para urgencias. Llamá al 107 o acercate a la guardia más cercana.</div>
    <div><b style="color:var(--ink)">¿Sos psicóloga?</b><p class="mt6">Muy pronto vas a poder sumarte a la red desde acá.</p><p class="tiny mt10">Política de privacidad · Términos</p></div>
  </div></footer>
  <div class="stickycta"><button class="btn terra" data-act="start">Quiero empezar</button></div>
  <button class="fab" data-act="waFab" aria-label="Escribir por WhatsApp">${ic('wa',28)}</button>`;
}

/* =========================================================
   FORMULARIO PASO A PASO
   ========================================================= */
function funnel(){
  const q=Q[F.step], total=Q.length, pct=Math.round((F.step+1)/(total+1)*100);
  const top=`<div class="f-top"><button class="icon" data-act="fback" aria-label="Volver">${ic('back')}</button><div class="prog" aria-label="Progreso"><i style="width:${F.done?100:pct}%"></i></div><button class="icon" data-act="fclose" aria-label="Cerrar">${ic('x')}</button></div>`;
  if(F.done){ const c=S.consultas.find(x=>x.id===F.done);
    const anim=F.shown!=='done'; F.shown='done';
    return `<div class="funnel soft" role="dialog" aria-label="Formulario">${top}<div class="f-body ${anim?'slide':''}" style="text-align:center"><div class="done-ic" style="${anim?'':'animation:none'}">${ic('check',44,2.6)}</div>
      <h2>¡Listo, ${esc(c.name.split(' ')[0])}!</h2><p class="sub" style="font-size:17px">Recibí tu consulta. Te escribo por WhatsApp en menos de 24 horas hábiles para coordinar tu admisión.</p>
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
    <div class="field"><label for="f-e">Email (opcional)</label><input id="f-e" class="input" data-f="email" value="${esc(a.email||'')}" inputmode="email" autocomplete="email"></div>
    <label class="check mt10"><input type="checkbox" data-f="ok" ${a.ok?'checked':''}><span>Sé que la admisión tiene un valor de ${ext?PRECIO_INT:PRECIO} y que mis datos se tratan de forma confidencial.</span></label>
    <p class="tiny muted mt14 row" style="gap:6px">${ic('lock',14)} Solo Dai ve tus respuestas.</p></div>`;
  }
  const btn=q.type==='form'?'Enviar':q.type==='dai'?'Seguir':'Siguiente';
  const anim=F.step!==F.shown; F.shown=F.step;
  return `<div class="funnel ${q.type==='dai'?'soft':''}" role="dialog" aria-label="Formulario">${top}<div class="f-body ${anim?'slide':''}">${body}</div>
    <div class="f-bot"><button class="btn block" data-act="fnext" ${can?'':'disabled'}>${btn}</button>${q.type==='many'||q.type==='one'?`<p class="tiny muted mt10" style="text-align:center">Paso ${F.step+1} de ${total}</p>`:''}</div></div>`;
}

/* =========================================================
   PANEL DE DAI (fase 1)
   ========================================================= */
const ST=[['nueva','Nueva','bad'],['contactada','Contactada','warn'],['entrevista','Admisión agendada','info'],['derivada','Derivada','ok'],['nosiguio','No siguió','mute']];
function dLogin(){
  return `<main class="dlogin"><div class="dcard">
    <div style="text-align:center">${logo(34)}<p class="tiny muted mt6" style="letter-spacing:.08em;font-weight:700">USO INTERNO</p></div>
    <h2 class="mt18" style="font-size:26px;text-align:center">Hola, Dai</h2><p class="small muted mt6" style="text-align:center">Entrá para ver las consultas que llegan desde la web.</p>
    <form data-form="dlogin" class="mt18">
      <div class="field"><label for="dl-e">Email</label><input id="dl-e" class="input" autocomplete="username"></div>
      <div class="field"><label for="dl-p">Contraseña</label><input id="dl-p" class="input" type="password" autocomplete="current-password"></div>
      <button class="btn block mt10" type="submit">Entrar</button>
    </form>
    <p class="tiny muted mt14" style="text-align:center">¿Olvidaste tu contraseña? Te llega un link a tu email.</p>
    <div style="background:${C.azul2};border-radius:16px;padding:12px 14px;margin-top:16px" class="tiny"><b>Sin registro.</b> La cuenta de Dai la crea el programador al instalar el sistema. Nadie más puede crearse una cuenta desde acá.</div>
  </div></main>`;
}
function panel(){
  const cs=S.consultas, f=S.filter;
  const list=f==='todas'?cs:cs.filter(c=>c.st===f);
  const n=k=>cs.filter(c=>c.st===k).length;
  return `<div class="panel-wrap">
    <div class="ptop"><div>${logo(24)}<h1 class="mt14">Consultas</h1><p class="muted mt6" style="font-size:18px">${n('nueva')?`Tenés ${n('nueva')} ${n('nueva')===1?'consulta nueva':'consultas nuevas'} para responder.`:'Respondiste todas las consultas.'}</p></div>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn ghost sm" style="background:#fff" data-act="howPush">${ic('mail',18)} Cómo me llegan las consultas</button><button class="btn ghost sm" style="background:#fff" data-act="logout">Salir</button></div></div>
    <div class="seg mt18">${[['todas','Todas'],...ST.map(s=>[s[0],s[1]])].map(([k,l])=>`<button class="${f===k?'on':''}" data-act="filter" data-v="${k}">${l}${k!=='todas'&&n(k)?` (${n(k)})`:''}</button>`).join('')}</div>
    <div class="cards">${list.map(card).join('')||'<p class="muted">No hay consultas con ese filtro.</p>'}</div>
    <p class="tiny muted mt18 row" style="gap:6px">${ic('lock',14)} Versión simple de la fase 1. Las consultas quedan guardadas en la misma base que va a usar el sistema completo.</p>
  </div>`;
}
function card(c){
  const s=ST.find(x=>x[0]===c.st);
  return `<div class="ccard ${c.id===newId?'new':''}"><div class="row between" style="align-items:flex-start"><div><b style="font-size:19px">${esc(c.name)}</b><div class="tiny muted">${c.when} · llegó por ${ORIG[c.src]}</div></div><span class="chip ${s[2]}">${s[1]}</span></div>
    <div class="ans"><span>Para</span><span>${esc(c.para)}</span><span>Quiere trabajar</span><span>${esc(c.temas.join(', '))}</span><span>Terapia antes</span><span>${esc(c.antes)}</span><span>Modalidad</span><span>${esc(c.mod)}</span><span>Horarios</span><span>${esc(c.horas.join(', '))}</span><span>Vive en</span><span>${esc(c.pais||'Argentina')}${(c.pais||'Argentina')!=='Argentina'?` · admisión ${PRECIO_INT}`:` · admisión ${PRECIO}`}</span>${c.os?`<span>Obra social</span><span>${esc(c.os)}</span>`:''}<span>WhatsApp</span><span>${esc(c.wa)}</span></div>
    <div class="row mt14" style="gap:8px;flex-wrap:wrap"><button class="btn wa sm" data-act="waC" data-id="${c.id}">${ic('wa',17)} Escribirle</button></div>
    <div class="states" role="group" aria-label="Estado">${ST.map(x=>`<button class="${c.st===x[0]?'on':''}" data-act="st" data-id="${c.id}" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
  </div>`;
}
/* marca las opciones sin redibujar la pantalla: no salta ni vuelve arriba */
function paintOpts(q){
  const v=F.ans[q.k];
  document.querySelectorAll('.funnel .opt').forEach(b=>{ const on=q.type==='one'?v===b.dataset.v:(v||[]).includes(b.dataset.v);
    b.classList.toggle('on',on); b.setAttribute('aria-checked',on); b.querySelector('.c').innerHTML=on?ic('check',15,3):''; });
  const nb=document.querySelector('[data-act=fnext]'); if(nb) nb.disabled=q.type==='one'?!v:!(v&&v.length);
}
function waMsg(c){ return `Hola ${c.name.split(' ')[0]}, ¿cómo estás? Soy Dai, de Psicored. Recibí tu consulta, gracias por escribirnos. ¿Te queda bien que coordinemos tu admisión? Te paso algunos horarios: …`; }

/* =========================================================
   ACCIONES
   ========================================================= */
const A={
  logout(){S.authed=false;window.scrollTo(0,0);render(false);toast('Cerraste sesión');},
  view(el){S.view=el.dataset.v;F=null;newId=null;window.scrollTo(0,0);render(false);},
  reset(){try{localStorage.removeItem('psicored-landing')}catch(e){} S={v:3,view:'landing',src:'ig',filter:'todas',consultas:seedC()};F=null;newId=null;render(false);toast('La maqueta volvió al inicio');},
  start(){F={step:0,ans:{pais:'Argentina'}};render();},
  tar(el){S.tar=el.dataset.v;render();},
  startTar(el){const t=TAR[el.dataset.v]; F={step:0,ans:{pais:t.pais,osAsk:el.dataset.v==='os'}};render();},
  startWith(el){F={step:1,ans:{pais:'Argentina',para:el.dataset.v}};render();},
  psiSoon(){sheet=`<div class="row between"><span class="chip warn">Próximamente</span><button data-act="closeSheet" aria-label="Cerrar" style="width:40px;height:40px;border-radius:13px;background:#fff;display:grid;place-items:center">${ic('x',20)}</button></div>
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
  fnext(){ const q=Q[F.step]; if(F.busy) return;
    if(q.type==='form'){ const a=F.ans, id='c'+Date.now(); if(!formOk(a)) return;
      const c={id,name:a.name.trim(),wa:a.wa,email:a.email||'',pais:a.pais==='Otro país'?(a.paisN||'Otro país'):'Argentina',os:a.os||'',when:'Recién',src:S.src,para:a.para,temas:a.temas||[],antes:a.antes,mod:a.mod,horas:a.horas||[],st:'nueva',note:''};
      S.consultas.unshift(c); F.done=id; newId=id; render();
      return; }
    F.step++; render(); },
  waDone(){ const c=S.consultas.find(x=>x.id===F.done); abrirWa(`Hola Dai, soy ${c.name}. Acabo de completar el formulario de la web y quiero coordinar mi admisión.`); },
  waFab(){ abrirWa('Hola, quiero hacer una consulta sobre Psicored.'); },
  filter(el){S.filter=el.dataset.v;render();},
  st(el){const c=S.consultas.find(x=>x.id===el.dataset.id);c.st=el.dataset.v;render();},
  waC(el){const c=S.consultas.find(x=>x.id===el.dataset.id); if(c.st==='nueva') c.st='contactada'; sheet=`<div class="row between"><h2 style="font-size:24px">Escribirle a ${esc(c.name.split(' ')[0])}</h2><button class="icon" data-act="closeSheet" aria-label="Cerrar" style="width:40px;height:40px;border-radius:13px;background:#fff;display:grid;place-items:center">${ic('x',20)}</button></div><p class="small muted mt6">Se abre tu WhatsApp Business con este mensaje. Lo podés cambiar antes de mandarlo.</p><div style="background:#E7F6E9;border-radius:18px;padding:16px 18px;margin-top:14px">${esc(waMsg(c))}</div><button class="btn wa block mt18" data-act="closeSheet">${ic('wa',20)} Abrir WhatsApp</button><p class="tiny muted mt10" style="text-align:center">La consulta pasó a "Contactada".</p>`;render();},
  howPush(){sheet=`<div class="row between"><h2 style="font-size:24px">Cómo te llegan las consultas</h2><button data-act="closeSheet" aria-label="Cerrar" style="width:40px;height:40px;border-radius:13px;background:#fff;display:grid;place-items:center">${ic('x',20)}</button></div>
    <div style="margin-top:16px;display:flex;flex-direction:column;gap:14px">
    <div class="row" style="align-items:flex-start"><span class="chip ok">Gratis</span><div><b>Un email por cada consulta</b><p class="small muted">Con todas las respuestas y un botón que abre interno.psicolred.com.ar. Te llega al celu como cualquier correo.</p></div></div>
    <div class="row" style="align-items:flex-start"><span class="chip ok">Gratis</span><div><b>La persona te escribe a tu WhatsApp</b><p class="small muted">Al terminar el formulario tiene el botón "Escribirle a Dai ahora", con un mensaje ya armado. Te llega a tu WhatsApp Business como cualquier chat.</p></div></div>
    <div class="row" style="align-items:flex-start"><span class="chip info">Siempre</span><div><b>Este panel</b><p class="small muted">Todas las consultas quedan guardadas acá, con su estado.</p></div></div>
    </div><button class="btn block mt24" data-act="closeSheet">Entendido</button>`;render();},
  closeSheet(){sheet=null;render();},
  scrim(el,e){if(e.target===el){sheet=null;render();}}
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const fn=A[el.dataset.act];if(fn){e.preventDefault();fn(el,e);}});
document.addEventListener('submit',e=>{ if(e.target.dataset.form==='dlogin'){ e.preventDefault(); S.authed=true; window.scrollTo(0,0); render(false); } });
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.f&&F){ if(t.type==='checkbox'){F.ans.ok=t.checked;} else F.ans[t.dataset.f]=t.value;
    const q=Q[F.step]; const a=F.ans; const b=document.querySelector('[data-act=fnext]'); if(b) b.disabled=!formOk(a); save(); }
  if(t.dataset.note){const c=S.consultas.find(x=>x.id===t.dataset.note);c.note=t.value;save();}
});
document.addEventListener('change',e=>{const t=e.target; if(t.dataset.src!==undefined){S.src=t.value;save();toast('Las próximas consultas quedan marcadas como: '+ORIG[S.src]);} if(t.dataset.f==='ok'&&F){F.ans.ok=t.checked; const a=F.ans; const b=document.querySelector('[data-act=fnext]'); if(b) b.disabled=!formOk(a);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){ if(sheet){sheet=null;render();} else if(F){F=null;render();} }});
window.addEventListener('scroll',()=>{ const h=document.querySelector('.hero'); document.body.classList.toggle('past-hero', !!h && window.scrollY > h.offsetHeight-80); },{passive:true});
render(false);
