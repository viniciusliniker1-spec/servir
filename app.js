{
const APP_URL=location.origin+location.pathname;
const COLS=['teams','people','events','msgs','songs','mood','log'];
const S={};COLS.forEach(c=>S[c]={});
const COLORS=['#ff5a3c','#3b5bdb','#0c8599','#e8590c','#c2255c','#7048e8','#2f9e44','#b08900'];
const WD=['dom','seg','ter','qua','qui','sex','sáb'];
const WDL=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const MESL=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const MOODS=['Muito triste','Triste','Neutro','Feliz','Muito feliz'];
const app=document.getElementById('app'),dlg=document.getElementById('dlg');
let ready=false,myUid=null,localMe=null,dlgState=null,draft='',undoFn=null,tTimer=null;
const ui={team:'',open:false,past:false,q:'',days:90,sq:'',cal:false,cm:'',day:''};let lastV;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-5);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const today=()=>ymd(new Date());
const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const fdate=s=>{const d=pd(s);return WD[d.getDay()]+', '+d.getDate()+' '+MES[d.getMonth()]};
const mins=t=>{const[h,m]=String(t||'00:00').split(':').map(Number);return h*60+(m||0)};
const evTs=e=>pd(e.date).getTime()+mins(e.time)*6e4;
const monday=s=>{const d=pd(s);d.setDate(d.getDate()-((d.getDay()+6)%7));return ymd(d)};
const L=c=>Object.values(S[c]);
const byName=(a,b)=>(a.name||'').localeCompare(b.name||'','pt');
const teams=()=>L('teams').sort(byName);
const people=()=>L('people').sort(byName);
const songs=()=>L('songs').sort((a,b)=>(a.title||'').localeCompare(b.title||'','pt'));
const events=()=>L('events').sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
const upcoming=()=>events().filter(e=>e.date>=today());
const pname=id=>S.people[id]?.name||'Alguém';
const first=n=>String(n||'').split(' ')[0];
const tcolor=id=>S.teams[id]?.color||'#868e96';
const me=()=>(myUid&&people().find(x=>x.userId===myUid))||null;
const clone=o=>JSON.parse(JSON.stringify(o));
try{localMe=localStorage.getItem('servir-me')}catch(e){}

/* ---------- icons ---------- */
const IC={bell:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5z"/><path d="M10 21a2 2 0 0 0 4 0"/>',heart:'<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/>',layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',bars:'<path d="M5 20V10M12 20V4M19 20v-7"/>',user:'<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.7-4 3.7-6 7.5-6s6.8 2 7.5 6"/>',userCheck:'<circle cx="10" cy="8" r="3.6"/><path d="M3.5 20c.7-4 3.2-6 6.5-6s5.8 2 6.5 6"/><path d="m16 11 2 2 3.5-3.8"/>',userPlus:'<circle cx="10" cy="8" r="3.6"/><path d="M3.5 20c.7-4 3.2-6 6.5-6 1.4 0 2.6.3 3.6.9"/><path d="M18 14v6M15 17h6"/>',copy:'<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>',chev:'<path d="m9 6 6 6-6 6"/>',crown:'<path d="M3.5 8.5 7.5 12 12 5l4.5 7 4-3.5-1.8 9.5H5.3z"/>',play:'<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',hourglass:'<path d="M6.5 3.5h11M6.5 20.5h11M7.5 3.5c0 5 4.5 5.5 4.5 8.5s-4.5 3.5-4.5 8.5M16.5 3.5c0 5-4.5 5.5-4.5 8.5s4.5 3.5 4.5 8.5"/>',trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.3 4.5 3.5 5M16 6h3.5c0 3-1.3 4.5-3.5 5M12 13v4M8.5 20.5h7M10 17h4"/>',cake:'<path d="M4 20.5h16V14H4zM4 14c2.7 0 2.7-2 5-2s2.7 2 5 2 2.7-2 6-2M12 12V8.5M12 4.5c1 1 1 2.2 0 3-1-.8-1-2 0-3z"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',circleCheck:'<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.3 2.6 2.6 5-5.4"/>',info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.7h.01"/>',logout:'<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M10 8l-4 4 4 4M6 12h9"/>',lock:'<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',note:'<path d="M5 4.5h14v15H5zM8.5 9h7M8.5 12.5h7M8.5 16h4"/>',plus:'<path d="M12 5v14M5 12h14"/>',music:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',auto:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>',team:'<circle cx="9" cy="8" r="3.3"/><path d="M2.8 20c.7-3.4 3.2-5.2 6.2-5.2s5.5 1.8 6.2 5.2"/><path d="M15.5 4.9a3.3 3.3 0 0 1 0 6.3M18 14.9c1.9.7 3 2.4 3.4 5.1"/>',chat:'<path d="M4 5h16v11H9l-5 4z"/>',dress:'<path d="M12 6a2 2 0 1 1 2-2M12 6v2L3 16h18l-9-8"/>',set:'<path d="M4 6h10M4 11h10M4 16h6"/><path d="M17 17.5V6l4-1.5"/><circle cx="15.5" cy="17.5" r="2"/>',crono:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M7.5 11h9M7.5 15h6"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',wa:'<path d="M4 20l1.4-4.2A8 8 0 1 1 8.4 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.6-2-1-1 .8a4 4 0 0 1-1.7-1.7l.8-1-1-2z"/>',sp:'<circle cx="12" cy="12" r="9"/><path d="M7.5 9.5c3-1 6.5-.7 9 .8M8 12.6c2.5-.7 5.2-.4 7.3.8M8.6 15.5c2-.5 4-.3 5.6.6"/>',yt:'<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M10.5 9.5v5l4-2.5z"/>',swap:'<path d="M5 8h13l-3-3M19 16H6l3 3"/>',pres:'<path d="M4 20V5h12l-2 4 2 4H4"/>'};
const svg=(k,extra)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra||''}>${IC[k]}</svg>`;
function face(v){const c=['#e8455c','#f39a3c','#e0b52a','#7dbb3c','#2fbf71'][v-1];const m=[-4,-2,0,2.5,4.5][v-1];return `<svg viewBox="0 0 32 32" width="44" height="44" aria-hidden="true" style="flex:none"><circle cx="16" cy="16" r="14" fill="${c}"/><circle cx="11" cy="13" r="2" fill="#1a1240"/><circle cx="21" cy="13" r="2" fill="#1a1240"/><path d="M9.5 ${21-m/2} Q16 ${21+m} 22.5 ${21-m/2}" stroke="#1a1240" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`}

/* ---------- storage ---------- */
/* ---------- server (Supabase) ---------- */
const SB_URL='https://peawpdfjpfzritckgppx.supabase.co',SB_KEY='sb_publishable_Knv8ahBa3dm_6BDLFUKbQA_gxV7ukaF';
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
let session=null,church=null,member=null,members=[],myChurches=null,chan=null,authMode='login',authMsg='',recovering=false,installEvt=null,rT=null;
const Q=[];let qT=null;
const cacheKey=()=>'servir-cache-'+church.id;
function cacheSave(){clearTimeout(cacheSave.t);cacheSave.t=setTimeout(()=>{try{localStorage.setItem(cacheKey(),JSON.stringify(S))}catch(e){}},400)}
function cacheLoad(){try{const j=JSON.parse(localStorage.getItem(cacheKey())||'null');if(j){COLS.forEach(c=>S[c]=j[c]||{});return true}}catch(e){}return false}
function sbErr(e){const m=e?.message||String(e||'');if(/row-level security|permission/i.test(m))return 'Você não tem permissão para isso. Fale com um líder.';if(/Failed to fetch|NetworkError|network/i.test(m))return 'Sem internet. A mudança não foi salva no servidor.';return m}
async function flush(){qT=null;if(!church)return;const rows=Q.splice(0);if(!rows.length)return;
 const up=new Map(),dels=[];for(const r of rows){const k=r.c+'/'+(r.o?.id||r.id);if(r.op==='put'){up.set(k,{church_id:church.id,col:r.c,id:r.o.id,data:r.o})}else{up.delete(k);dels.push(r)}}
 const list=[...up.values()];for(let i=0;i<list.length;i+=300){const {error}=await sb.from('docs').upsert(list.slice(i,i+300));if(error){toast('Não foi possível salvar: '+sbErr(error));setSync('Erro ao salvar')}}
 for(const r of dels){const {error}=await sb.from('docs').delete().match({church_id:church.id,col:r.c,id:r.id});if(error)toast('Não foi possível apagar: '+sbErr(error))}}
function queue(r){Q.push(r);if(!qT)qT=setTimeout(flush,40)}
async function put(c,o,quiet){S[c][o.id]=o;if(!quiet)render();queue({op:'put',c,o:clone(o)});cacheSave()}
async function del(c,id){delete S[c][id];render();queue({op:'del',c,id});cacheSave()}
function log(type,o){const p=me();put('log',{id:uid(),ts:Date.now(),type,by:p?.id||null,...o},true)}
function setSync(t){const e=document.getElementById('sync');if(e){e.textContent=t;e.classList.toggle('loc',!/Sincronizado/.test(t))}}
const renderSoon=()=>{if(!rT)rT=requestAnimationFrame(()=>{rT=null;render()})};
const isLeader=()=>member?.role==='leader';
async function fnCall(body){try{const {data,error}=await sb.functions.invoke('conta',{body});if(error){let m='';try{m=(await error.context.json()).error}catch(e){}return {error:m||'Não foi possível falar com o servidor. Tente de novo.'}}return data||{}}catch(e){return {error:'Sem conexão. Tente de novo.'}}}
async function loadMyChurches(){const {data,error}=await sb.from('members').select('role,church_id,churches(id,name,invite_code)').eq('user_id',myUid);if(error){authMsg=sbErr(error);myChurches=[];return}myChurches=(data||[]).filter(x=>x.churches).map(x=>({...x.churches,role:x.role}))}
async function loadMembers(){if(!church)return;const {data}=await sb.from('members').select('user_id,role,name,joined_at').eq('church_id',church.id);members=data||[];member=members.find(m=>m.user_id===myUid)||member;renderSoon()}
async function enterChurch(c){
 if(chan){sb.removeChannel(chan);chan=null}
 church={id:c.id,name:c.name,invite_code:c.invite_code};member={role:c.role,user_id:myUid};try{localStorage.setItem('servir-church',c.id)}catch(e){}
 COLS.forEach(k=>S[k]={});ready=cacheLoad();setSync('Carregando…');render();
 const all=[];let from=0;
 while(true){const {data,error}=await sb.from('docs').select('col,id,data').eq('church_id',church.id).range(from,from+999);if(error){toast('Erro ao carregar: '+sbErr(error));setSync(ready?'Offline: dados salvos no aparelho':'Sem conexão');if(!ready){ready=true;render()}return}all.push(...data);if(data.length<1000)break;from+=1000}
 COLS.forEach(k=>S[k]={});for(const r of all)if(S[r.col])S[r.col][r.id]={...r.data,id:r.id};ready=true;cacheSave();render();
 loadMembers();
 chan=sb.channel('church-'+church.id)
  .on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'church_id=eq.'+church.id},p=>{
   if(p.eventType==='DELETE'){const o=p.old;if(o&&S[o.col])delete S[o.col][o.id]}else{const r=p.new;if(r&&S[r.col])S[r.col][r.id]={...r.data,id:r.id}}cacheSave();renderSoon()})
  .on('postgres_changes',{event:'*',schema:'public',table:'members',filter:'church_id=eq.'+church.id},()=>loadMembers())
  .subscribe(st=>setSync(st==='SUBSCRIBED'?'Sincronizado':st==='CHANNEL_ERROR'||st==='TIMED_OUT'?'Reconectando…':'Conectando…'));
}
function leaveChurchView(){if(chan){sb.removeChannel(chan);chan=null}church=null;member=null;members=[];ready=false;try{localStorage.removeItem('servir-church')}catch(e){}myChurches=null;boot()}
async function boot(){
 if(!session){render();return}
 myUid=session.user.id;
 if(!myChurches)await loadMyChurches();
 const code=new URLSearchParams(location.search).get('convite');
 if(code&&!myChurches.some(c=>c.invite_code===code.toUpperCase())){render();return}
 let last=null;try{last=localStorage.getItem('servir-church')}catch(e){}
 const pick=myChurches.find(c=>c.id===last)||(myChurches.length===1?myChurches[0]:null);
 if(pick&&!church)return enterChurch(pick);
 render();
}
async function connect(){
 const {data}=await sb.auth.getSession();session=data.session;
 sb.auth.onAuthStateChange((ev,s)=>{const had=session?.user?.id;session=s;if(ev==='PASSWORD_RECOVERY'){recovering=true;render();return}if(ev==='SIGNED_OUT'){church=null;member=null;myChurches=null;ready=false;COLS.forEach(k=>S[k]={});render();return}if(s&&s.user.id!==had){myChurches=null;boot()}});
 boot();
}
const acctName=()=>session?.user?.user_metadata?.name||session?.user?.user_metadata?.full_name||(session?.user?.email||'').split('@')[0];
const inviteLink=()=>APP_URL+'?convite='+encodeURIComponent(church?.invite_code||'');

/* ---------- account screens ---------- */
const LOGO='<svg width="44" height="44" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="10" fill="#ff5a3c"/><circle cx="13.6" cy="9.2" r="3.1" fill="#fff"/><path d="M8 17.2l5.6 5.4L24.5 11.5" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function authScreen(){
 const m=authMode;const code=new URLSearchParams(location.search).get('convite');
 if(recovering)return `<section class="hero ob"><div class="in"><div class="copy"><p class="kick">Nova senha</p><h1>Crie uma nova senha</h1><form id="newPassF" class="card auth"><label>Nova senha<input type="password" id="np" minlength="6" required autocomplete="new-password"></label><button class="btn p">Salvar senha</button><p class="note" id="aMsg">${esc(authMsg)}</p></form></div>${crowd()}</div></section>`;
 return `<section class="hero ob"><div class="in"><div class="copy"><p class="kick">${code?'Você foi convidado para servir':'Escalas de voluntários da sua igreja'}</p><h1>${m==='signup'?'Crie sua conta':m==='forgot'?'Recuperar senha':'Entre no Servir'}</h1>
 <form id="authF" class="card auth">${m==='signup'?'<label>Seu nome<input type="text" id="aName" required autocomplete="name"></label>':''}
 <label>E-mail<input type="email" id="aEmail" required autocomplete="email"></label>
 ${m!=='forgot'?`<label>Senha<input type="password" id="aPass" required minlength="6" autocomplete="${m==='signup'?'new-password':'current-password'}"></label>`:''}
 ${m==='login'?'<button type="button" class="linkb" data-act="aMode" data-v="forgot">Esqueceu a senha?</button>':''}${m==='forgot'?'<p class="note" style="margin:0">Mais rápido: peça ao líder da sua igreja. Em Conta, ele toca em “Nova senha” ao lado do seu nome e te manda uma senha provisória.</p>':''}
 <button class="btn p">${m==='signup'?'Criar conta':m==='forgot'?'Enviar link de recuperação':'Entrar'}</button>
 ${m!=='forgot'?`<div class="or"><span>ou</span></div><button type="button" class="btn g" data-act="google"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"/></svg>Continuar com o Google</button>`:''}
 <p class="note" id="aMsg" role="status">${esc(authMsg)}</p>
 <p class="note" style="text-align:center">${m==='signup'?'Já tem conta? <button type="button" class="linkb" data-act="aMode" data-v="login">Entrar</button>':m==='forgot'?'<button type="button" class="linkb" data-act="aMode" data-v="login">Voltar para o login</button>':'É voluntário e ainda não tem login? <button type="button" class="linkb" data-act="aMode" data-v="signup">Criar conta</button>'}</p></form></div>${crowd()}</div></section>`;
}
function churchScreen(){
 const code=new URLSearchParams(location.search).get('convite')||'';
 if(!myChurches)return '<p style="padding:40px 0">Carregando…</p>';
 return `<div class="tool"><h1>Olá, ${esc(first(acctName()))}</h1><button class="btn g sm" data-act="logout">Sair</button></div>
 ${myChurches.length?`<h2 style="margin-top:0">Suas igrejas</h2><div class="list">${myChurches.map(c=>`<button class="card ev" data-act="enter" data-id="${esc(c.id)}"><b>${esc(c.name)}</b><span class="meta">${c.role==='leader'?'Líder':'Voluntário'}</span></button>`).join('')}</div>`:''}
 <div class="two"><div><h2>Entrar com convite</h2><form id="joinF" class="card"><label>Código de convite<input type="text" id="jCode" value="${esc(code.toUpperCase())}" required maxlength="12" placeholder="Ex.: 7F3K2A" style="text-transform:uppercase;letter-spacing:.1em"></label><button class="btn p">Entrar na igreja</button><p class="note">Peça o código ou o link de convite para o líder do seu ministério.</p></form></div>
 <div><h2>Sou líder: criar igreja</h2><form id="newChF" class="card"><label>Nome da igreja<input type="text" id="chName" required maxlength="120" placeholder="Igreja Batista Central"></label><button class="btn">Criar e virar líder</button><p class="note">Você recebe um código para convidar os voluntários.</p></form></div></div>
 <p class="note" id="chMsg" role="status">${esc(authMsg)}</p>`;
}
function contaView(){
 const p=me();const leader=isLeader();
 return `<section class="prof"><span class="pav">${p?av(p.id,'xl'):`<span class="av xl" style="--c:var(--acc)">${esc(ini(acctName()))}</span>`}</span><h1>${esc(acctName())}</h1><span class="meta">${esc(session?.user?.email||'')}</span><span class="meta">${leader?'Líder':'Voluntário'} em ${esc(church?.name||'')}</span></section>
 <div class="two"><div>
 <h2 style="margin-top:0">Convidar voluntários</h2><div class="card"><span class="meta">Código de convite</span><div class="codebox"><span class="big">${esc(church?.invite_code||'')}</span><button class="iconb" data-act="copyCode" aria-label="Copiar código">${svg('copy')}</button></div>
 <div class="row"><a class="btn p wide" href="${esc(waLink('',`Você foi convidado para servir na ${church?.name}! Crie sua conta no Servir e entre com o código ${church?.invite_code}: ${inviteLink()}`))}" target="_blank" rel="noopener">${svg('wa')}Enviar convite pelo WhatsApp</a><div class="row2"><button class="btn g" data-act="copyInv">${svg('copy')}Copiar link</button>${leader?'<button class="btn g" data-act="newCode">Gerar novo código</button>':''}</div></div></div>
 <h2>Pessoas com conta (${members.length})</h2><div>${members.sort((a,b)=>(a.name||'').localeCompare(b.name||'','pt')).map(m=>{const per=people().find(x=>x.userId===m.user_id);return `<div class="songr mrow">${per?av(per.id):'<span class="av" style="--c:#7a72a8">?</span>'}<div><b>${esc(m.name||per?.name||'Sem nome')}</b><div class="meta">${m.role==='leader'?'Líder':'Voluntário'}${per?' · '+esc(per.name):' · ainda não escolheu o nome na escala'}</div></div>${leader&&m.user_id!==myUid?`<div class="row" style="gap:6px">${m.role!=='leader'?`<button class="btn sm" data-act="resetPw" data-id="${esc(m.user_id)}">Nova senha</button>`:''}<button class="btn sm" data-act="role" data-id="${esc(m.user_id)}" data-v="${m.role==='leader'?'member':'leader'}">${m.role==='leader'?'Tirar líder':'Tornar líder'}</button><button class="rm" data-act="kick" data-id="${esc(m.user_id)}" aria-label="Remover da igreja">×</button></div>`:'<span></span>'}</div>`}).join('')}</div>
 </div><div>
 <h2 style="margin-top:0">Aplicativo</h2><div class="card">${installEvt?'<button class="btn p" data-act="install">Instalar o Servir no celular</button>':`<span class="meta">${/iphone|ipad/i.test(navigator.userAgent)?'No iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”.':matchMedia('(display-mode: standalone)').matches?'O Servir já está instalado neste aparelho.':'No Android: abra o menu do Chrome e toque em “Instalar app” ou “Adicionar à tela inicial”.'}</span>`}
 <button class="btn g linkrow" data-act="ics">${svg('cal')}<b>Baixar minhas escalas para a agenda</b>${svg('chev')}</button></div>
 <h2>Aparência</h2><div class="card"><div class="seg2 wide" role="group" aria-label="Tema">${[['auto','Automático'],['light','Claro'],['dark','Escuro']].map(([v,l])=>{let t='dark';try{t=localStorage.getItem('servir-theme')||'dark'}catch(e){}return `<button class="${t===v?'on':''}" data-act="theme" data-v="${v}">${svg(v==='auto'?'auto':v==='light'?'sun':'moon')}${l}</button>`}).join('')}</div></div>
 <h2>Conta</h2><div class="card"><form id="nameF" class="row"><span class="fi" style="flex:1">${svg('user')}<input type="text" id="myName" value="${esc(acctName())}" aria-label="Seu nome"></span><button class="btn sm">Salvar nome</button></form><form id="pwF" class="row" style="margin-top:10px"><span class="fi" style="flex:1">${svg('lock')}<input type="password" id="myPw" minlength="6" required autocomplete="new-password" placeholder="Nova senha" aria-label="Nova senha"></span><button class="btn sm">Trocar senha</button></form>
 <div class="row">${(myChurches||[]).length>1?'<button class="btn g sm" data-act="switch">Trocar de igreja</button>':''}<button class="btn g sm" data-act="logout">${svg('logout')}Sair da conta</button>${leader?'':'<button class="btn no sm" data-act="leave">Sair desta igreja</button>'}</div></div>
 </div></div>`;
}


/* ---------- integrations ---------- */
const waNum=ph=>{let d=String(ph||'').replace(/\D/g,'');if(!d)return '';if(d.length<=11)d='55'+d;return d};
const waLink=(ph,txt)=>`https://wa.me/${waNum(ph)}?text=${encodeURIComponent(txt)}`;
const spSearch=s=>'https://open.spotify.com/search/'+encodeURIComponent((s.title||'')+' '+(s.artist||''));
const ytSearch=s=>'https://www.youtube.com/results?search_query='+encodeURIComponent((s.title||'')+' '+(s.artist||''));
const ytId=u=>(String(u||'').match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/)||[])[1]||'';
const safeUrl=u=>/^https:\/\//.test(String(u||''))?String(u):'';
async function oembed(url){const t=[];if(/open\.spotify\.com\//.test(url))t.push('https://open.spotify.com/oembed?url='+encodeURIComponent(url));if(ytId(url))t.push('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(url));t.push('https://noembed.com/embed?url='+encodeURIComponent(url));
 for(const u of t){try{const r=await fetch(u);if(r.ok){const j=await r.json();if(j&&!j.error)return j}}catch(e){}}return null}
function personMsg(e,s){const p=S.people[s.pid];return `Olá, ${first(p?.name)}! Você está escalado(a) como *${s.role}* em *${e.title}*: ${fdate(e.date)} às ${e.time}.${e.dress?`\nDress code: ${e.dress}`:''}${(e.setlist||[]).length?`\nSetlist: ${e.setlist.map(id=>S.songs[id]?.title).filter(Boolean).join(', ')}`:''}\nConfirme ou peça troca no Servir: ${APP_URL}`}
function waText(e){const t=S.teams[e.teamId];const sl=(e.setlist||[]).map(id=>S.songs[id]).filter(Boolean);
 return `*${e.title}*\n${fdate(e.date)} · ${e.time}${t?' · '+t.name:''}\n\n`+e.slots.map(s=>`${s.role}: ${s.pid?pname(s.pid):'— vaga aberta —'}${s.pid?(s.st==='ok'?' ✅':' ⏳'):''}`).join('\n')
 +(sl.length?`\n\n*Setlist*\n`+sl.map((s,i)=>`${i+1}. ${s.title} — ${s.artist}${s.key?` (${s.key})`:''}${s.spotify?`\n   ${s.spotify}`:s.youtube?`\n   ${s.youtube}`:''}`).join('\n'):'')
 +((e.crono||[]).length?`\n\n*Cronograma*\n`+e.crono.map(c=>`${c.t} ${c.txt}`).join('\n'):'')
 +(e.dress?`\n\n*Dress code:* ${e.dress}`:'')+(e.notes?`\n\n${e.notes}`:'')+`\n\nConfirme no Servir: ${APP_URL}`}

/* ---------- scheduling brain ---------- */
const assigned=(e,pid)=>e.slots.some(s=>s.pid===pid&&s.st!=='no');
const conflict=(pid,e)=>L('events').find(x=>x.id!==e.id&&x.date===e.date&&Math.abs(mins(x.time)-mins(e.time))<180&&assigned(x,pid));
function loadOf(pid,around){let n=0;const c=pd(around).getTime();for(const e of L('events')){if(Math.abs(pd(e.date).getTime()-c)>42*864e5)continue;for(const s of e.slots)if(s.pid===pid&&s.st!=='no')n++}return n}
function lastServed(pid,before){let b='';for(const e of L('events'))if(e.date<before&&assigned(e,pid)&&e.date>b)b=e.date;return b}
function why(p,e,slot){
 if(!(p.teams||[]).includes(e.teamId))return 'fora do ministério';
 if(p.roles?.length&&!p.roles.includes(slot.role))return 'não faz '+slot.role;
 if((p.unavail||[]).includes(e.date))return 'indisponível';
 if((slot.declined||[]).includes(p.id))return 'recusou';
 if(e.slots.some(s=>s!==slot&&s.pid===p.id))return 'já está nesta escala';
 const c=conflict(p.id,e);if(c)return 'ocupado: '+c.title;return '';
}
const candidates=(e,slot)=>people().filter(p=>!why(p,e,slot)).map(p=>({p,n:loadOf(p.id,e.date),l:lastServed(p.id,e.date)})).sort((a,b)=>a.n-b.n||a.l.localeCompare(b.l)||a.p.name.localeCompare(b.p.name,'pt'));
function autofill(ev){const e=clone(ev);let n=0;for(const s of e.slots){if(s.pid)continue;const c=candidates(e,s)[0];if(c){s.pid=c.p.id;s.st='pend';if((s.declined||[]).length)s.sub=true;n++;S.events[e.id]=e}}return {e,n}}
const openSlots=e=>e.slots.filter(s=>!s.pid).length;
const pendSlots=e=>e.slots.filter(s=>s.pid&&s.st!=='ok').length;
const isPast=e=>e.date<today();
const isMusic=t=>!!t&&(t.music||/louvor|m[uú]sica|worship|banda|coral/i.test(t.name||''));
const musicEvents=()=>upcoming().filter(e=>isMusic(S.teams[e.teamId]));
const canSet=e=>{const p=me();return isLeader()||!p||(p.teams||[]).includes(e.teamId)||e.slots.some(s=>s.pid===p.id)};

/* ---------- points & metrics ---------- */
const RULES=[[10,'Serviu em uma escala (presença marcada)'],[5,'Cobriu a vaga de alguém que não pôde'],[3,'Confirmou com mais de 48 h de antecedência'],[2,'Confirmou presença'],[1,'Registrou o felicitômetro da semana']];
function points(from){const P={};const add=(pid,n,w,d)=>{if(!pid||!S.people[pid])return;(P[pid]=P[pid]||{t:0,h:[]});P[pid].t+=n;P[pid].h.push({n,w,d})};
 for(const e of L('events')){if(from&&e.date<from)continue;for(const s of e.slots){if(!s.pid)continue;
  if(s.st==='ok'){add(s.pid,2,`Confirmou ${s.role} · ${e.title}`,e.date);if(s.okAt&&s.okAt<evTs(e)-48*36e5)add(s.pid,3,'Confirmou com antecedência',e.date)}
  if(s.sub)add(s.pid,5,`Cobriu uma troca · ${e.title}`,e.date);
  if(e.attend?.[s.pid]===true)add(s.pid,10,`Serviu · ${e.title}`,e.date)}}
 for(const m of L('mood')){if(from&&m.week<from)continue;add(m.pid,1,'Felicitômetro',m.week)}
 Object.values(P).forEach(x=>x.h.sort((a,b)=>b.d.localeCompare(a.d)));return P}
function songCounts(from,to){const c={};for(const e of L('events')){if(e.date<from||e.date>to)continue;for(const id of e.setlist||[])if(S.songs[id])c[id]=(c[id]||0)+1}return Object.entries(c).map(([id,n])=>({s:S.songs[id],n})).sort((a,b)=>b.n-a.n||a.s.title.localeCompare(b.s.title,'pt'))}
function moodAvg(from,to){const m=L('mood').filter(x=>x.week>=from&&x.week<=to);return m.length?{v:m.reduce((a,x)=>a+x.v,0)/m.length,n:m.length}:null}

/* ---------- small renders ---------- */
const ini=n=>{const w=String(n||'?').trim().split(/\s+/);return ((w[0]?.[0]||'')+(w.length>1?w[w.length-1][0]:'')).toUpperCase()};
function av(pid,cls){const p=S.people[pid];const c=p?.teams?.map(t=>S.teams[t]?.color).find(Boolean)||'#7a72a8';return `<span class="av ${cls||''}" style="--c:${esc(c)}" aria-hidden="true">${esc(ini(p?.name))}</span>`}
const hue=s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))%360;return h};
function cover(s,cls){const src=safeUrl(s?.cover)||(ytId(s?.youtube)?`https://i.ytimg.com/vi/${ytId(s.youtube)}/hqdefault.jpg`:'');if(src)return `<img class="cover ${cls||''}" src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;const h=hue((s?.title||'')+(s?.artist||''));return `<div class="cover ${cls||''}" style="--c1:hsl(${h} 80% 58%);--c2:hsl(${(h+50)%360} 70% 26%)" aria-hidden="true">${esc(ini(s?.title))}</div>`}
function crowd(){return ''}
function stHtml(s){if(!s.pid)return '<span class="st no">vaga aberta</span>';return s.st==='ok'?'<span class="st ok">confirmado</span>':'<span class="st pend">aguardando</span>'}
function dateBox(e){const d=pd(e.date);return `<div class="date" style="--c:${esc(tcolor(e.teamId))}"><b>${d.getDate()}</b><span>${MES[d.getMonth()]} · ${WD[d.getDay()]}</span></div>`}
const evBadge=e=>isPast(e)?(e.done?'<span class="badge done">Realizada</span>':'<span class="badge nd">Não realizada</span>'):'';
function evChips(e){const c=e.slots.map(s=>s.pid?`<span class="chip ${s.st==='ok'?'ok':''}">${esc(s.role)}: ${esc(first(pname(s.pid)))}</span>`:`<span class="chip open">${esc(s.role)}</span>`);return c.slice(0,4).join('')+(c.length>4?`<span class="chip more">+${c.length-4}</span>`:'')}
function evProg(e){if(isPast(e)||!e.slots.length)return '';const t=e.slots.length,k=e.slots.filter(s=>s.pid&&s.st==='ok').length;return `<div class="prog" title="${k} de ${t} confirmados"><i class="${openSlots(e)?'lo':''}" style="width:${Math.round(k/t*100)}%"></i></div>`}
const ttl=(ic,t)=>`<div class="tool"><h1 class="ttl"><span class="ti">${svg(ic)}</span>${t}</h1></div>`;
const empty2=(ic,t,d,btn)=>`<div class="empty2"><span class="ei">${svg(ic)}</span><b>${t}</b>${d?`<p>${d}</p>`:''}${btn||''}</div>`;
function alerts(){const p=me();const t0=today(),h30=addDays(t0,30);const up=upcoming().filter(e=>e.date<=h30);
 return {mine:p?upcoming().filter(e=>e.slots.some(s=>s.pid===p.id&&s.st!=='ok'&&s.st!=='no')):[],open:up.filter(e=>openSlots(e)),nd:events().filter(e=>isPast(e)&&!e.done&&e.date>=addDays(t0,-30))}}
const greet=()=>{const h=new Date().getHours();return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'};
function grp(e){const d=pd(e.date);if(!isPast(e)){const n=Math.round((d-pd(today()))/864e5);if(n===0)return 'Hoje';if(n===1)return 'Amanhã';if(n<7)return 'Nesta semana';if(n<14)return 'Semana que vem'}return MESL[d.getMonth()]+' '+d.getFullYear()}
function evCard(e){const t=S.teams[e.teamId];const o=openSlots(e),p=pendSlots(e);const sl=(e.setlist||[]).length;
 return `<button class="card ev tk" data-act="openEv" data-id="${esc(e.id)}"><div class="evh">${dateBox(e)}<div class="body"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:6px"><div><div class="evt">${esc(e.title)}</div><div class="meta">${esc(e.time)} · ${esc(t?.name||'Sem ministério')}${sl?` · ${sl} música${sl>1?'s':''}`:''}${!isPast(e)&&o?` · <b style="color:var(--acct)">${o} vaga${o>1?'s':''}</b>`:''}${!isPast(e)&&!o&&p?` · ${p} aguardando`:''}${!isPast(e)&&!o&&!p&&e.slots.length?' · <span class="st ok">tudo confirmado</span>':''}</div></div>${evBadge(e)}</div>
 <div class="chips">${evChips(e)}</div>${evProg(e)}</div><span class="chev">${svg('chev')}</span></div></button>`}
const teamOpts=(sel,all)=>(all?`<option value="">Todos os ministérios</option>`:'')+teams().map(t=>`<option value="${esc(t.id)}" ${t.id===sel?'selected':''}>${esc(t.name)}</option>`).join('');
const seg=(items,on)=>`<div class="seg">${items.map(([h,l])=>`<a href="#${h}" class="${h===on?'on':''}">${l}</a>`).join('')}</div>`;
const pSeg=on=>seg([['pessoas','Voluntários'],['cuidado','Cuidado'],['ministerios','Ministérios']],on);
const bar=(label,v,max,txt,hi,lead)=>`<div class="bar">${lead||'<span></span>'}<span>${label}</span><span><i class="${hi?'hi':''}" style="width:${max?Math.max(2,v/max*100):0}%"></i></span><em>${txt??v}</em></div>`;
function bdays(month){return people().filter(p=>p.bday&&+p.bday.slice(-5,-3)===month+1).sort((a,b)=>a.bday.slice(-2).localeCompare(b.bday.slice(-2)))}

/* ---------- views ---------- */
const V={};
V.conta=contaView;
V.inicio=()=>{
 const up=upcoming();const next=up[0];const h30=addDays(today(),30);const m=up.filter(e=>e.date<=h30);
 const allS=m.flatMap(e=>e.slots);const filled=allS.filter(s=>s.pid);const ok=filled.filter(s=>s.st==='ok').length;
 const open=allS.length-filled.length;const rate=filled.length?Math.round(ok/filled.length*100):0;
 const att=m.filter(e=>openSlots(e)).slice(0,5);const nd=events().filter(e=>isPast(e)&&!e.done&&e.date>=addDays(today(),-30));
 const loads=people().map(p=>({p,n:m.reduce((a,e)=>a+e.slots.filter(s=>s.pid===p.id&&s.st!=='no').length,0)})).filter(x=>(x.p.teams||[]).length).sort((a,b)=>b.n-a.n);
 const mx=Math.max(1,...loads.map(x=>x.n));const avg=loads.length?loads.reduce((a,x)=>a+x.n,0)/loads.length:0;
 const bd=bdays(new Date().getMonth());
 const mp=me();const mine=mp?up.find(e=>e.slots.some(s=>s.pid===mp.id&&s.st!=='no')):null;const mslot=mine?mine.slots.find(s=>s.pid===mp.id):null;
 const nx=next;const nd0=nx?pd(nx.date):null;
 const nextCard=nx?`<div class="card nxt"><div class="nl">${svg('cal')}<span>Próxima escala · ${esc(S.teams[nx.teamId]?.name||'')}</span></div><h2 class="nt">${esc(nx.title)}</h2>
  <div class="meta nm">${svg('clock')}${esc(WDL[nd0.getDay()])}, ${nd0.getDate()} de ${MESL[nd0.getMonth()].toLowerCase()} · ${esc(nx.time)}${(nx.setlist||[]).length?` · ${nx.setlist.length} música${nx.setlist.length>1?'s':''}`:''}</div>
  <div class="mslots">${nx.slots.map(s=>`<span class="ms ${s.pid?'':'open'}">${s.pid?av(s.pid):'<i class="ph"></i>'}<span><small>${esc(s.role)}</small><b>${s.pid?esc(first(pname(s.pid))):'Vaga aberta'}</b></span>${s.pid?`<em class="${s.st==='ok'?'ok':'pe'}" title="${s.st==='ok'?'confirmado':'aguardando'}"></em>`:''}</span>`).join('')}</div>
  ${openSlots(nx)?`<button class="btn p wide" data-act="auto" data-id="${esc(nx.id)}">Preencher ${openSlots(nx)} vaga${openSlots(nx)>1?'s':''}${svg('chev')}</button>`:`<button class="btn p wide" data-act="openEv" data-id="${esc(nx.id)}">Abrir escala${svg('chev')}</button>`}
  <div class="row nr">${openSlots(nx)?`<button class="btn g sm" data-act="openEv" data-id="${esc(nx.id)}">Abrir escala</button>`:''}<a class="btn g sm" href="${esc(waLink('',waText(nx)))}" target="_blank" rel="noopener" data-log="wa" data-ev="${esc(nx.id)}">${svg('wa')}Enviar ao grupo</a></div></div>`
  :`<div class="card nxt"><div class="nl">${svg('cal')}<span>Nenhuma escala marcada</span></div><h2 class="nt">Monte o próximo mês em um clique</h2><p class="meta">Gere cultos recorrentes e deixe o Servir distribuir as funções com rodízio justo.</p><button class="btn p wide" data-act="gen">Escalar vários eventos${svg('chev')}</button><button class="btn g wide" data-act="newEv">Escala avulsa</button></div>`;
 return `<section class="hero2"><p class="hi">${greet()}, ${esc(first(acctName()))}</p><p class="hs">Vamos servir juntos?</p></section>
 ${nextCard}
 <div class="kt"><div class="k"><span class="ki" style="--kc:#ff8a2a">${svg('cal')}</span><div><b>${m.length}</b><span>escalas nos próximos 30 dias</span></div></div>
 <div class="k"><span class="ki" style="--kc:#a78bff">${svg('team')}</span><div><b>${open}</b><span>vagas abertas</span></div></div>
 <div class="k"><span class="ki" style="--kc:#ff5fa2">${svg('hourglass')}</span><div><b>${filled.length-ok}</b><span>aguardando confirmação</span></div></div>
 <div class="k"><span class="ki" style="--kc:#3fe0a0">${svg('circleCheck')}</span><div><b>${rate}%</b><span>confirmados</span></div></div></div>
 ${mine?`<button class="mine" data-act="openEv" data-id="${esc(mine.id)}">${av(mp.id,'l')}<div><span class="meta">Sua próxima escala</span><b>${esc(mine.title)}</b><span class="meta">${esc(WDL[pd(mine.date).getDay()])}, ${pd(mine.date).getDate()} ${MES[pd(mine.date).getMonth()]} às ${esc(mine.time)} · ${esc(mslot.role)}</span></div>${mslot.st==='ok'?'<span class="st ok">confirmado</span>':'<span class="st pend">confirmar</span>'}</button>`:''}
 ${L('teams').some(t=>t.sample)?'<p class="note">Dados de exemplo: edite ou apague à vontade.</p>':''}
 <div class="two"><div><h2>Precisa de atenção</h2>${nd.length?`<div class="card" style="margin-bottom:12px"><b>${nd.length} evento${nd.length>1?'s':''} passado${nd.length>1?'s':''} sem presença marcada</b><span class="meta">Marque quem serviu para os relatórios e pontos ficarem corretos.</span><div class="row"><button class="btn sm" data-act="openEv" data-id="${esc(nd[nd.length-1].id)}" data-tab="pres">Marcar presença</button></div></div>`:''}
 ${att.length?`<div class="list">${att.map(evCard).join('')}</div><div class="row" style="margin-top:12px"><button class="btn p" data-act="autoAll">Preencher todas as vagas</button></div>`:`${empty2('circleCheck','Tudo certo por aqui','Todas as escalas dos próximos 30 dias estão completas.')}`}</div>
 <div><h2>Equilíbrio do rodízio</h2><p class="note" style="margin-top:-8px">Vezes escalado nos próximos 30 dias. Em laranja, quem está acima da média.</p>
 <div class="bars">${loads.slice(0,10).map(x=>bar(esc(x.p.name),x.n,mx,null,x.n>avg+1,av(x.p.id))).join('')||'<p class="note">Cadastre pessoas nos ministérios.</p>'}</div>
 ${bd.length?`<h2>Aniversariantes de ${MESL[new Date().getMonth()].toLowerCase()}</h2><div class="chips">${bd.map(p=>`<span class="chip">${esc(first(p.name))} · dia ${+p.bday.slice(-2)}</span>`).join('')}</div><p><a href="#cuidado" class="btn sm" style="margin-top:10px">Mandar parabéns</a></p>`:''}</div></div>`;
};
V.escalas=()=>{
 let list=ui.past?events().filter(isPast).reverse():upcoming();
 if(ui.team)list=list.filter(e=>e.teamId===ui.team);
 if(ui.open)list=list.filter(e=>isPast(e)?!e.done:(openSlots(e)||pendSlots(e)));
 let last='',html='';
 for(const e of list){const k=grp(e);if(k!==last){html+=`<div class="day">${k}</div>`;last=k}html+=evCard(e)}
 const bar=`<div class="fbar"><div class="seg2"><button class="${!ui.past?'on':''}" data-act="setPast" data-v="">Próximas</button><button class="${ui.past?'on':''}" data-act="setPast" data-v="1">Anteriores</button></div>
  <div class="seg2"><button class="${!ui.cal?'on':''}" data-act="setCal" data-v="" aria-label="Ver em lista">${svg('list')}</button><button class="${ui.cal?'on':''}" data-act="setCal" data-v="1" aria-label="Ver em calendário">${svg('cal')}</button></div>
  <div class="tchips"><button class="tc ${!ui.team?'on':''}" data-act="setTeam" data-id="">Todos</button>${teams().map(t=>`<button class="tc ${ui.team===t.id?'on':''}" data-act="setTeam" data-id="${esc(t.id)}"><i style="background:${esc(t.color)}"></i>${esc(t.name)}</button>`).join('')}<label class="tc fl"><input type="checkbox" id="fOpen" ${ui.open?'checked':''}>Só pendências</label></div></div>`;
 return `${ttl('cal','Escalas')}
 <div class="row top2"><button class="btn p wide" data-act="gen">${svg('plus')}Escalar vários eventos</button><button class="btn g dk" data-act="newEv">${svg('plus')}Nova escala</button></div>
 ${bar}
 ${ui.cal?calView():`${!ui.past&&list.some(openSlots)?'<div class="row" style="margin:6px 0 2px"><button class="btn sm" data-act="autoAll">Preencher todas as vagas</button></div>':''}<div class="list evg">${html||empty2('cal','Nenhuma escala aqui','Crie uma escala ou escale vários eventos de uma vez.')}</div>`}`;
};
function calView(){
 if(!ui.cm)ui.cm=today().slice(0,7);const [y,m]=ui.cm.split('-').map(Number);const pad=n=>String(n).padStart(2,'0');
 const first0=new Date(y,m-1,1).getDay(),dim=new Date(y,m,0).getDate();
 const evs=events().filter(e=>!ui.team||e.teamId===ui.team);const by={};evs.forEach(e=>(by[e.date]=by[e.date]||[]).push(e));
 let cells='';for(let i=0;i<first0;i++)cells+='<span></span>';
 for(let d=1;d<=dim;d++){const ds=`${y}-${pad(m)}-${pad(d)}`;const es=by[ds]||[];const op=es.some(e=>!isPast(e)&&openSlots(e));
  cells+=`<button class="cd ${ds===today()?'tod':''} ${ui.day===ds?'sel':''} ${es.length?'has':''}" data-act="calDay" data-id="${ds}" aria-label="${d} de ${MESL[m-1].toLowerCase()}${es.length?`, ${es.length} escala${es.length>1?'s':''}`:''}"><b>${d}</b><i>${es.slice(0,3).map(e=>`<u style="background:${esc(tcolor(e.teamId))}"></u>`).join('')}</i>${op?'<s></s>':''}</button>`}
 const sel=ui.day?(by[ui.day]||[]):evs.filter(e=>e.date.slice(0,7)===ui.cm);
 const title=ui.day?`${pd(ui.day).getDate()} de ${MESL[pd(ui.day).getMonth()].toLowerCase()}`:`Em ${MESL[m-1].toLowerCase()}`;
 return `<div class="calx"><div class="cmh"><button class="btn sm g" data-act="calNav" data-v="-1" aria-label="Mês anterior">‹</button><b>${MESL[m-1]} ${y}</b><button class="btn sm g" data-act="calNav" data-v="1" aria-label="Próximo mês">›</button></div><div class="cgrid">${['D','S','T','Q','Q','S','S'].map(x=>`<span class="h">${x}</span>`).join('')}${cells}</div></div>
 <div class="day">${title}</div><div class="list evg">${sel.map(evCard).join('')||'<div class="empty">Nenhuma escala neste período.</div>'}</div>`}
V.minha=()=>{
 const p=me();
 if(!p)return `${ttl('userCheck','Minha escala')}<div class="card who"><div class="wh"><span class="ei">${svg('user')}</span><b>Quem é você?</b></div><p class="note" style="margin:0">Escolha seu nome para ver suas escalas, confirmar presença, pedir trocas e registrar o felicitômetro.</p>
  <select id="pickMe"><option value="">Selecione seu nome</option>${people().map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select><button class="btn p wide" data-act="setMe">Sou eu</button><button class="btn g wide" data-act="newMe">${svg('userPlus')}Não estou na lista: me cadastrar</button></div>`;
 const mine=upcoming().filter(e=>e.slots.some(s=>s.pid===p.id));const pts=points(today().slice(0,4)+'-01-01')[p.id]?.t||0;
 const t0=today();const start=pd(t0);start.setDate(start.getDate()-start.getDay());
 let cal='<div class="cal">'+WD.map(w=>`<div class="h">${w}</div>`).join('');
 for(let i=0;i<63;i++){const d=new Date(start);d.setDate(start.getDate()+i);const s=ymd(d);const srv=mine.some(e=>e.date===s);
  cal+=`<button type="button" data-act="unav" data-d="${s}" ${s<t0?'disabled':''} class="${(p.unavail||[]).includes(s)?'off':''} ${srv?'srv':''}" aria-label="${fdate(s)}">${d.getDate()===1?MES[d.getMonth()]+' ':''}${d.getDate()}</button>`}
 cal+='</div>';
 const card=e=>{const i=e.slots.findIndex(x=>x.pid===p.id);const s=e.slots[i];const ins=S.teams[e.teamId]?.instr?.[s.role];const d=pd(e.date);
  return `<div class="card"><div class="row" style="justify-content:space-between"><div class="evt">${esc(e.title)}</div>${stHtml(s)}</div>
  <div class="row" style="justify-content:space-between;align-items:baseline"><b style="color:var(--acct)">${d.getDate()} de ${MESL[d.getMonth()].toLowerCase()}</b><span class="big" style="font-size:34px">${esc(e.time)}</span></div>
  <div class="meta">${esc(S.teams[e.teamId]?.name||'')}</div>
  <button class="rolebtn" data-act="instr" data-id="${esc(e.id)}">${esc(s.role)}</button>${ui.instr===e.id?`<div class="instr">${esc(ins||'O líder ainda não escreveu instruções para esta função.')}</div>`:'<span class="note">Toque na função para ver as instruções</span>'}
  <div class="row"><button class="btn no" data-act="swap" data-ev="${esc(e.id)}" data-i="${i}" style="flex:1">${svg('swap')}Trocar</button>${s.st!=='ok'?`<button class="btn p" data-act="st" data-ev="${esc(e.id)}" data-i="${i}" data-v="ok" style="flex:1">${svg('check')}Confirmar</button>`:'<span class="btn" style="flex:1;color:var(--ok)">'+svg('check')+'Confirmado</span>'}</div>
  <div class="qa">${[['team','Time'],['chat','Chat'],['dress','Dress code'],['set','Setlist'],['crono','Cronograma']].map(([k,l])=>`<button data-act="openEv" data-id="${esc(e.id)}" data-tab="${k}">${svg(k)}${l}</button>`).join('')}</div></div>`};
 return `<div class="tool"><div class="pc" style="margin-right:auto">${av(p.id,'xl')}<div><h1 style="margin:0">Olá, ${esc(first(p.name))}</h1><span class="meta">${mine.length} escala${mine.length===1?'':'s'} pela frente · <a href="#cuidado">${pts} pontos em ${today().slice(0,4)}</a></span></div></div><button class="btn g sm" data-act="unsetMe">Não sou ${esc(first(p.name))}</button></div>
 <div class="two"><div><h2 style="margin-top:0">Você na escala</h2><div class="list">${mine.map(card).join('')||'<div class="empty">Você não está escalado nas próximas semanas.</div>'}</div></div>
 <div><h2 style="margin-top:0">Quando você não pode</h2><p class="note" style="margin-top:-8px">Toque nos dias para marcar indisponibilidade. O preenchimento automático respeita isso. Contorno laranja: dia em que você serve.</p>${cal}
 <h2>Como você está esta semana?</h2>${moodPicker(p)}</div></div>`;
};
function moodPicker(p){const w=monday(today());const cur=S.mood[p.id+'_'+w]?.v;return `<div class="faces">${MOODS.map((m,i)=>`<button type="button" data-act="mood" data-v="${i+1}" class="${cur===i+1?'on':''}">${face(i+1)}${m}</button>`).join('')}</div><p class="note">${cur?'Registrado. Você pode mudar até domingo.':'Vale 1 ponto e ajuda os líderes a cuidar do time.'}</p>`}
V.pessoas=()=>{
 const q=ui.q.trim().toLowerCase();const ps=people().filter(p=>!q||(p.name+' '+(p.roles||[]).join(' ')).toLowerCase().includes(q));const h30=addDays(today(),30);const up=upcoming().filter(e=>e.date<=h30);
 return `${pSeg('pessoas')}<div class="tool" style="margin-top:12px"><h1 class="ttl"><span class="ti">${svg('team')}</span>Voluntários</h1><button class="btn p dk" data-act="newP">${svg('plus')}Adicionar pessoa</button></div>
 <input type="search" id="q" placeholder="Buscar por nome ou função" value="${esc(ui.q)}" aria-label="Buscar">
 <p class="note">${ps.length} de ${L('people').length} voluntários</p>
 <div class="list plist">${ps.map(p=>{const n=up.filter(e=>e.slots.some(s=>s.pid===p.id)).length;const un=(p.unavail||[]).filter(d=>d>=today()).length;const t0=(p.teams||[]).find(t=>S.teams[t]);
  return `<button class="card ev prow" data-act="editP" data-id="${esc(p.id)}"><span class="avr" style="--rc:${esc(t0?tcolor(t0):'#7a72a8')}">${av(p.id,'l')}</span><div class="pi"><div class="evt">${esc(p.name)}</div><div class="meta">${(p.roles||[]).map(esc).join(', ')||'Qualquer função'}</div><div class="tdots">${(p.teams||[]).map(t=>S.teams[t]?`<span><i style="background:${esc(tcolor(t))}"></i>${esc(S.teams[t].name)}</span>`:'').join('')}${un?`<span class="un">${un} dia${un>1?'s':''} indisponível</span>`:''}</div></div><div class="pload"><b>${n}</b><span>em 30 dias</span></div></button>`}).join('')||(L('people').length?empty2('search','Ninguém encontrado','Tente outro nome ou função.'):empty2('team','Nenhum voluntário cadastrado','Adicione pessoas à equipe para começar a escalar.',`<button class="btn p" data-act="newP">${svg('plus')}Cadastrar voluntário</button>`))}</div>`;
};
V.cuidado=()=>{
 const now=new Date();const mo=now.getMonth();const y=now.getFullYear();const bd=bdays(mo);const P=points(y+'-01-01');
 const rank=people().map(p=>({p,t:P[p.id]?.t||0})).sort((a,b)=>b.t-a.t);const top=rank.slice(0,3);const p=me();const myPos=p?rank.findIndex(x=>x.p.id===p.id)+1:0;
 const mFrom=ymd(new Date(y,mo,1)),mTo=ymd(new Date(y,mo+1,0));let ma=moodAvg(addDays(mFrom,-6),mTo);
 const pod=i=>{const x=top[i];if(!x)return '<div></div>';return `<div class="g${i+1}"><span class="place">${i+1}º</span>${av(x.p.id,i===0?'xl':'l')}<b>${esc(x.p.name)}</b><span class="big" style="${i?'font-size:28px':''};color:${i===0?'var(--acc)':'var(--ok)'}">${x.t}</span><span class="note">pontos</span></div>`};
 return `${pSeg('cuidado')}<div class="tool" style="margin-top:12px"><h1 class="ttl"><span class="ti">${svg('heart')}</span>Cuidado</h1></div><div class="two"><div>
 <div class="sec"><h2>Ranking dos voluntários</h2><span class="pill">Ano ${y}</span></div>
 ${rank.length?`<div class="podium">${pod(1)}${pod(0)}${pod(2)}</div><div class="bars" style="margin-top:20px">${rank.slice(3,12).map((x,i)=>bar(`${i+4}º ${esc(x.p.name)}`,x.t,rank[0].t||1,null,false,av(x.p.id))).join('')}</div>`:empty2('trophy','Cadastre voluntários','Cadastre voluntários para exibir o ranking.')}
 <button class="card ev linkrow" data-act="rules" style="margin-top:14px">${svg('info')}<b>Como somar pontos</b>${svg('chev')}</button>
 ${p?`<h2>Seus pontos</h2><div class="card"><div class="row"><span class="big" style="color:var(--ok)">${P[p.id]?.t||0}</span><span class="meta">pontos</span><span class="pill" style="margin-left:auto">${myPos}º lugar</span></div><div class="row"><button class="btn sm" data-act="hist" data-id="${esc(p.id)}">Ver histórico completo</button></div></div>`:''}
 </div><div>
 <div class="sec"><h2>Aniversariantes</h2><span class="pill">${MESL[mo]}</span></div>
 <div class="list">${bd.map(b=>{const d=+b.bday.slice(-2);const passed=d<now.getDate();return `<div class="card"><div class="pc">${av(b.id,'l')}<div style="flex:1"><b>${esc(b.name)}</b><div class="meta">dia ${d}${d===now.getDate()?' · hoje!':passed?' · já passou':''}</div></div>${b.phone?`<a class="btn wa sm" href="${esc(waLink(b.phone,`Feliz aniversário, ${first(b.name)}! Obrigado por servir com a gente. Que Deus te abençoe muito neste novo ano de vida!`))}" target="_blank" rel="noopener" data-log="wa" data-kind="bday" data-pid="${esc(b.id)}">${svg('wa')}Parabéns</a>`:''}</div></div>`}).join('')||empty2('cake','Nenhum aniversariante este mês','Cadastre as datas em Voluntários.')}</div>
 <div class="sec"><h2>Felicitômetro do time</h2><span class="pill">${MESL[mo]}</span></div>
 <div class="card">${ma?`<div class="pc">${face(Math.round(ma.v))}<div><b style="font-size:20px">${MOODS[Math.round(ma.v)-1]}</b><div class="meta">${ma.n} registro${ma.n>1?'s':''} · média ${ma.v.toFixed(1).replace('.',',')} de 5</div></div></div><div class="mbar"><i style="left:${(ma.v-1)/4*100}%"></i></div><div class="mlab">${MOODS.map(m=>`<span>${m}</span>`).join('')}</div>`:'<p class="note">Ninguém registrou ainda este mês.</p>'}</div>
 <h2>Meu felicitômetro</h2>${p?moodPicker(p):'<p class="note">Escolha seu nome em Minha escala para registrar.</p>'}
 </div></div>`;
};
V.ministerios=()=>`${pSeg('ministerios')}<div class="tool" style="margin-top:12px"><h1 class="ttl"><span class="ti">${svg('layers')}</span>Ministérios</h1><button class="btn p dk" data-act="newT">Novo ministério</button></div>
 <div class="list" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))">${teams().map(t=>{const mem=people().filter(p=>(p.teams||[]).includes(t.id));
 return `<button class="card ev trow" data-act="editT" data-id="${esc(t.id)}"><div class="tt"><span class="ti2" style="--c:${esc(t.color)}">${svg('layers')}</span><div class="pi"><div class="evt">${esc(t.name)}</div><div class="meta">${mem.length} voluntário${mem.length===1?'':'s'}${t.wd!==''&&t.wd!=null?` · ${WDL[t.wd]} ${esc(t.time||'')}`:''}</div></div><span class="chev">${svg('chev')}</span></div><div class="chips">${(t.roles||[]).map(r=>`<span class="chip">${esc(r)}</span>`).join('')}</div><div class="meta">${mem.map(m=>esc(first(m.name))).join(', ')}</div></button>`}).join('')||'<div class="empty">Crie o primeiro ministério: louvor, recepção, kids, mídia…</div>'}</div>`;
V.musica=()=>{
 const y=today().slice(0,4);const rk=songCounts(y+'-01-01',today());const top=rk.slice(0,3);
 const pod=i=>{const x=top[i];if(!x)return '<div></div>';return `<div class="g${i+1}"><span class="place">${i+1}º</span>${cover(x.s)}<b>${esc(x.s.title)}</b><span class="meta">${esc(x.s.artist)}</span><b style="color:${i===0?'var(--acc)':'var(--ink)'}">${x.n} vez${x.n>1?'es':''}</b></div>`};
 const q=ui.sq.trim().toLowerCase();const reps=songs().filter(s=>!q||(s.title+' '+s.artist+' '+(s.tags||'')).toLowerCase().includes(q));
 const nextSets=musicEvents().slice(0,6);
 return `<div class="tool"><h1 class="ttl"><span class="ti">${svg('music')}</span>Música</h1><button class="btn p dk" data-act="newS">Adicionar música</button></div>
 <div class="two"><div><div class="sec"><h2 style="margin-top:8px">As mais tocadas</h2><span class="pill">${y}</span></div>
 ${rk.length?`<div class="rank">${rk.slice(0,6).map((x,i)=>`<div class="rr ${i===0?'top':''}"><span class="rn">${i===0?svg('crown'):i+1}</span>${cover(x.s,'s')}<div class="pi"><b>${esc(x.s.title)}</b><div class="meta">${esc(x.s.artist)} · ${x.n} vez${x.n>1?'es':''}</div></div><a class="play" href="${esc(safeUrl(x.s.spotify)||safeUrl(x.s.youtube)||spSearch(x.s))}" target="_blank" rel="noopener" data-log="spotify" data-song="${esc(x.s.id)}" aria-label="Ouvir ${esc(x.s.title)}">${svg('play')}</a></div>`).join('')}</div>`:empty2('music','Nenhuma música tocada ainda','Monte setlists nas escalas e o ranking aparece aqui.')}
 <h2>Repertório</h2><input type="search" id="sq" placeholder="Buscar música, artista ou tag" value="${esc(ui.sq)}" aria-label="Buscar no repertório">
 <div>${reps.map(s=>`<div class="songr">${cover(s,'s')}<button class="ev" data-act="editS" data-id="${esc(s.id)}" style="border:0;background:none;padding:0"><b>${esc(s.title)}</b><div class="meta">${esc(s.artist)}${s.key?` · tom ${esc(s.key)}`:''}${s.bpm?` · ${esc(s.bpm)} bpm`:''}</div></button><div class="row" style="gap:6px">${songLinks(s,true)}<button class="btn sm p" data-act="toCult" data-id="${esc(s.id)}" aria-label="Adicionar ${esc(s.title)} a um culto">+ Culto</button></div></div>`).join('')||'<p class="note">Nenhuma música no repertório.</p>'}</div></div>
 <div><h2 style="margin-top:8px">Setlists das próximas escalas</h2><div class="list">${nextSets.map(e=>`<button class="card ev" data-act="openEv" data-id="${esc(e.id)}" data-tab="set"><div class="row" style="justify-content:space-between"><b>${esc(e.title)}</b><span class="meta">${esc(fdate(e.date))}</span></div>${(e.setlist||[]).length?`<ol style="margin:0;padding-left:20px">${e.setlist.map(id=>S.songs[id]?`<li>${esc(S.songs[id].title)} <span class="meta">${esc(S.songs[id].key||'')}</span></li>`:'').join('')}</ol>`:'<span class="note">Setlist vazio. Toque para montar.</span>'}</button>`).join('')||'<div class="empty">Nenhuma escala do louvor marcada. Crie escalas para o ministério de louvor (ou marque "Ministério de música" no ministério).</div>'}</div>
 <div class="row" style="margin-top:12px"><button class="btn sm" data-act="fetchCovers">Buscar capas pelos links</button></div><p class="note">Cole o link do Spotify ou do YouTube em cada música: o app puxa a capa sozinho.</p></div></div>`;
};
function songLinks(s,sm){const c=sm?'btn sm':'btn';const sp=safeUrl(s.spotify),yt=safeUrl(s.youtube),ci=safeUrl(s.cifra);
 return `<a class="${c} sp" href="${esc(sp||spSearch(s))}" target="_blank" rel="noopener" data-log="spotify" data-song="${esc(s.id)}" title="${sp?'Ouvir no Spotify':'Buscar no Spotify'}">${svg('sp')}${sm?'':'Spotify'}</a><a class="${c} yt" href="${esc(yt||ytSearch(s))}" target="_blank" rel="noopener" data-log="youtube" data-song="${esc(s.id)}" title="${yt?'Ver no YouTube':'Buscar no YouTube'}">${svg('yt')}${sm?'':'YouTube'}</a>${ci&&!sm?`<a class="${c}" href="${esc(ci)}" target="_blank" rel="noopener">Cifra</a>`:''}`}
V.relatorios=()=>{
 const N=ui.days;const from=addDays(today(),-N),to=addDays(today(),-1);
 const evs=events().filter(e=>e.date>=from&&e.date<=to&&(!ui.team||e.teamId===ui.team));
 const sl=evs.flatMap(e=>e.slots.map(s=>({e,s})));const filled=sl.filter(x=>x.s.pid);const ok=filled.filter(x=>x.s.st==='ok');
 const att=evs.flatMap(e=>Object.values(e.attend||{}));const pres=att.filter(v=>v===true).length;
 const decl=sl.reduce((a,x)=>a+(x.s.declined||[]).length,0);const subs=sl.filter(x=>x.s.sub).length;
 const lead=ok.filter(x=>x.s.okAt).map(x=>(evTs(x.e)-x.s.okAt)/36e5);const avgLead=lead.length?lead.reduce((a,b)=>a+b,0)/lead.length:0;
 const logs=L('log').filter(l=>l.ts>=pd(from).getTime());const wa=logs.filter(l=>l.type==='wa').length;
 const pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
 const byTeam=teams().map(t=>{const x=sl.filter(y=>y.e.teamId===t.id&&y.s.pid);const o=x.filter(y=>y.s.st==='ok').length;const a=evs.filter(e=>e.teamId===t.id).flatMap(e=>Object.values(e.attend||{}));return {t,c:x.length?o/x.length:0,n:x.length,p:a.length?a.filter(v=>v).length/a.length:0,an:a.length}}).filter(x=>x.n);
 const months=[];for(let i=5;i>=0;i--){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);const k=ymd(d).slice(0,7);const es=events().filter(e=>e.date.startsWith(k)&&e.date<today()&&(!ui.team||e.teamId===ui.team));months.push({l:MESL[d.getMonth()].slice(0,3)+'/'+String(d.getFullYear()).slice(2),n:es.reduce((a,e)=>a+Object.values(e.attend||{}).filter(v=>v).length,0),ev:es.length})}
 const mxm=Math.max(1,...months.map(m=>m.n));
 const weeks=[];for(let i=7;i>=0;i--){const w=addDays(monday(today()),-7*i);const m=L('mood').filter(x=>x.week===w);weeks.push({w,v:m.length?m.reduce((a,x)=>a+x.v,0)/m.length:0,n:m.length})}
 const ppl=people().map(p=>{const mine=sl.filter(x=>x.s.pid===p.id);const d=sl.reduce((a,x)=>a+((x.s.declined||[]).includes(p.id)?1:0),0);const pr=evs.filter(e=>e.attend?.[p.id]===true).length,fa=evs.filter(e=>e.attend?.[p.id]===false).length;return {p,esc:mine.length,ok:mine.filter(x=>x.s.st==='ok').length,pr,fa,d}}).filter(x=>x.esc||x.d).sort((a,b)=>b.pr-a.pr||b.esc-a.esc);
 const sc=songCounts(from,to).slice(0,6);
 const TY={confirm:'confirmou',decline:'avisou que não pode',assign:'escalou',present:'marcou presença',done:'marcou evento como realizado',wa:'enviou WhatsApp',spotify:'abriu no Spotify',youtube:'abriu no YouTube',msg:'mandou mensagem',mood:'registrou o felicitômetro',playlist:'criou playlist no Spotify',swap:'cobriu uma troca',setlist:'adicionou ao setlist',cover:'colocou capa'};
 const feed=L('log').sort((a,b)=>b.ts-a.ts).slice(0,25);
 ui.csv=['Voluntário;Escalas;Confirmadas;Presenças;Faltas;Recusas',...ppl.map(x=>[x.p.name,x.esc,x.ok,x.pr,x.fa,x.d].join(';'))].join('\n');
 return `<div class="tool"><h1 class="ttl"><span class="ti">${svg('bars')}</span>Relatórios</h1><select id="fDays" aria-label="Período">${[[30,'Últimos 30 dias'],[90,'Últimos 90 dias'],[180,'Últimos 6 meses'],[365,'Último ano']].map(([v,l])=>`<option value="${v}" ${v===N?'selected':''}>${l}</option>`).join('')}</select><select id="fTeam" aria-label="Ministério">${teamOpts(ui.team,true)}</select></div>
 <p class="note">De ${fdate(from)} a ${fdate(to)}. Cada número vem das escalas, confirmações, presenças e ações registradas no app.</p>
 <div class="kpis r"><div class="kpi"><span class="ki" style="--kc:#ff8a2a">${svg('cal')}</span><b>${evs.length}</b><span>eventos no período</span><small>${evs.filter(e=>e.done).length} marcados como realizados</small></div>
 <div class="kpi"><span class="ki" style="--kc:#3fe0a0">${svg('circleCheck')}</span><b>${pct(ok.length,filled.length)}</b><span>taxa de confirmação</span><small>${ok.length} de ${filled.length} escalados confirmaram</small></div>
 <div class="kpi"><span class="ki" style="--kc:#a78bff">${svg('team')}</span><b>${pct(pres,att.length)}</b><span>presença</span><small>${pres} presenças, ${att.length-pres} faltas</small></div>
 <div class="kpi ${decl?'a':''}"><span class="ki" style="--kc:#ff8a2a">${svg('swap')}</span><b>${decl}</b><span>recusas e trocas</span><small>${subs} vagas cobertas por substitutos</small></div>
 <div class="kpi"><span class="ki" style="--kc:#ffcf5a">${svg('clock')}</span><b>${lead.length?String(Math.round(avgLead/24*10)/10).replace('.',','):'—'}${lead.length?' dias':''}</b><span>antecedência média da confirmação</span><small>em ${lead.length} confirmações com horário</small></div>
 <div class="kpi"><span class="ki" style="--kc:#3fe07a">${svg('wa')}</span><b>${wa}</b><span>avisos pelo WhatsApp</span><small>enviados pelo app no período</small></div></div>
 <div class="two"><div>
 <h2>Confirmação e presença por ministério</h2><div class="bars">${byTeam.map(x=>bar(esc(x.t.name),x.c*100,100,Math.round(x.c*100)+'%',false,`<span class="dot" style="--c:${esc(x.t.color)}"></span>`)+(x.an?bar('presença',x.p*100,100,Math.round(x.p*100)+'%',true,'<span></span>'):'')).join('')||'<p class="note">Sem eventos no período.</p>'}</div>
 <h2>Presenças por mês</h2><div class="bars">${months.map(m=>bar(m.l,m.n,mxm,m.n,false)).join('')}</div>
 <h2>Felicitômetro por semana</h2><div class="bars">${weeks.map(w=>bar(fdate(w.w).slice(5),w.v,5,w.n?w.v.toFixed(1).replace('.',','):'—',w.n&&w.v<3,w.n?face(Math.round(w.v)).replace('<svg','<svg width="26" height="26"'):'<span></span>')).join('')}</div>
 <h2>Músicas mais tocadas no período</h2><div class="bars">${sc.map(x=>bar(esc(x.s.title),x.n,sc[0].n,null,false,cover(x.s,'s'))).join('')||'<p class="note">Nenhum setlist no período.</p>'}</div>
 </div><div>
 <div class="sec"><h2>Por voluntário</h2><div class="row" style="gap:6px"><button class="btn sm" data-act="csvDl">Baixar planilha</button><button class="btn g sm" data-act="csv">Copiar</button></div></div>
 <div class="scroll"><table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="text-align:left;color:var(--mut)"><th style="padding:6px 4px">Nome</th><th>Esc.</th><th>Conf.</th><th>Pres.</th><th>Faltas</th><th>Recusas</th></tr></thead><tbody>${ppl.map(x=>`<tr style="border-top:1px solid var(--line)"><td style="padding:8px 4px">${esc(x.p.name)}</td><td>${x.esc}</td><td>${x.ok}</td><td>${x.pr}</td><td style="${x.fa?'color:var(--no);font-weight:700':''}">${x.fa}</td><td>${x.d}</td></tr>`).join('')}</tbody></table></div>
 <h2>Atividade recente</h2><div class="feed">${feed.map(l=>`<div><span class="dot" style="--c:${l.type==='decline'?'var(--no)':l.type==='wa'?'#25d366':l.type==='spotify'||l.type==='playlist'?'#1ed760':l.type==='youtube'?'#ff1f3d':'var(--acc)'}"></span><span><b>${esc(l.by?pname(l.by):'Alguém')}</b> ${TY[l.type]||esc(l.type)}${l.pid&&l.pid!==l.by?' · '+esc(pname(l.pid)):''}${l.ev&&S.events[l.ev]?' · '+esc(S.events[l.ev].title):''}${l.song&&S.songs[l.song]?' · '+esc(S.songs[l.song].title):''}</span><span class="note">${new Date(l.ts).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</span></div>`).join('')||'<p class="note">As ações feitas no app aparecem aqui.</p>'}</div>
 </div></div>`;
};
function onboarding(){if(!isLeader())return `<section class="hero ob"><div class="in"><div class="copy"><p class="kick">${esc(church?.name||'')}</p><h1>Você entrou! Agora é com o líder</h1><p class="sub">Quando o líder cadastrar os ministérios e as escalas, tudo aparece aqui automaticamente.</p><div class="row"><a class="btn w" href="#minha">Me cadastrar como voluntário</a></div></div>${crowd()}</div></section>`;return `<section class="hero ob"><div class="in"><div class="copy"><p class="kick">Bem-vindo ao Servir</p><h1>Escalas de voluntários sem planilha e sem grupo bagunçado</h1><p class="sub">Escalas com rodízio justo, setlist com Spotify e YouTube, avisos pelo WhatsApp e relatórios do seu time.</p>
 <div class="row"><button class="btn p" data-act="newT">Criar meu primeiro ministério</button><button class="btn g" data-act="seed">Ver com dados de exemplo</button></div></div>${crowd()}</div></section>
 <div class="feat">${[['crono','Escala automática','Distribui as funções priorizando quem serviu menos, respeitando indisponibilidades e conflitos de horário.'],['swap','Troca assistida','Quem não pode vê substitutos disponíveis e pede pelo WhatsApp ou passa a vaga direto.'],['set','Setlist com Spotify e YouTube','Repertório com tom, BPM e links; a capa vem sozinha do link do Spotify ou do YouTube.'],['wa','WhatsApp','Aviso personalizado para cada voluntário e escala completa formatada para o grupo.'],['team','Cuidado com o time','Aniversariantes, ranking de pontos e felicitômetro semanal.'],['pres','Métricas rastreáveis','Confirmação, presença, recusas, antecedência e atividade, por ministério e por pessoa.']].map(([i,a,b])=>`<div class="card"><span class="ic">${svg(i)}</span><b>${a}</b><span class="meta">${b}</span></div>`).join('')}</div>`}

/* ---------- render ---------- */
const NAVMAP={cuidado:'pessoas',ministerios:'pessoas',conta:''};
function view(){const h=location.hash.slice(1);return V[h]?h:'inicio'}
const FAB={escalas:['newEv','Nova escala'],pessoas:['newP','Adicionar pessoa'],ministerios:['newT','Novo ministério'],musica:['newS','Adicionar música']};
function applyTheme(){let t='dark';try{t=localStorage.getItem('servir-theme')||'dark'}catch(e){}const r=document.documentElement;if(t==='light'||t==='dark')r.dataset.theme=t;else delete r.dataset.theme;const lt=t==='light'||(t==='auto'&&matchMedia('(prefers-color-scheme: light)').matches);const m=document.querySelector('meta[name=theme-color]');if(m)m.content=lt?'#ffffff':'#0c0a1f'}
function render(){
 const v=view();document.body.dataset.v=v;
 const ae=document.activeElement;const fid=ae&&ae.id&&app.contains(ae)?ae.id:null;const sel=fid&&ae.selectionStart!=null?[ae.selectionStart,ae.selectionEnd]:null;
 document.querySelectorAll('#nav a').forEach(a=>{a.classList.toggle('on',a.dataset.v===(NAVMAP[v]||v));if(a.dataset.v==='minha'){const p=me();const n=p?upcoming().filter(e=>e.slots.some(s=>s.pid===p.id&&s.st!=='ok')).length:0;const b=a.querySelector('.n');b.textContent=n;b.hidden=!n}});
 const al=session&&church&&ready?alerts():null;const bn=document.getElementById('bellN');if(bn){const n=al?al.mine.length+al.open.length+al.nd.length:0;bn.textContent=n>9?'9+':n;bn.hidden=!n}
 document.body.classList.toggle('noapp',!session||!church||recovering);const ac=document.getElementById('acctAv');if(ac)ac.textContent=session?ini(acctName()):'';
 if(!session||recovering){app.innerHTML=authScreen();return}
 if(!church){app.innerHTML=churchScreen();return}
 if(!ready)app.innerHTML='<div class="sk" role="status" aria-label="Carregando escalas da equipe"><div></div><div></div><div></div><div></div></div>';
 else if(!L('teams').length&&!L('people').length&&!L('events').length&&v!=='ministerios'&&v!=='conta'&&v!=='minha')app.innerHTML=onboarding();
 else{app.innerHTML=V[v]();const fb=FAB[v];if(fb)app.insertAdjacentHTML('beforeend',`<button class="fab" data-act="${fb[0]}" aria-label="${fb[1]}">${svg('plus')}</button>`)}
 if(ready&&v!==lastV){app.classList.remove('vin');void app.offsetWidth;app.classList.add('vin');if(lastV!==undefined)window.scrollTo(0,0);lastV=v}
 if(fid){const el=document.getElementById(fid);if(el){el.focus();if(sel)try{el.setSelectionRange(sel[0],sel[1])}catch(e){}}}
 if(dlg.open&&dlgState?.type==='ev'){const f=document.activeElement;if(!(dlg.contains(f)&&/INPUT|TEXTAREA/.test(f.tagName)&&f.id!=='msg'))renderEv()}
}

/* ---------- dialogs ---------- */
function openDlg(html,state){dlgState=state;dlg.innerHTML=html;if(!dlg.open)dlg.showModal()}
function closeDlg(){dlgState=null;if(dlg.open)dlg.close()}
dlg.addEventListener('close',()=>{dlgState=null});
const head=(t,sub,color)=>`<div class="dh" ${color?`style="--c:${esc(color)}"`:''}><div><h3>${t}</h3>${sub?`<div style="opacity:.85">${sub}</div>`:''}</div><button class="x" type="button" data-act="close" aria-label="Fechar">×</button></div>`;
const TABS=[['team','Time'],['set','Setlist'],['crono','Cronograma'],['dress','Dress code'],['chat','Chat'],['pres','Presença']];
function renderEv(){
 const e=S.events[dlgState.id];if(!e){closeDlg();return}
 const tab=dlgState.tab||'team';const t=S.teams[e.teamId];const p=me();
 const chatEl=dlg.querySelector('.chat');const atBottom=!chatEl||chatEl.scrollHeight-chatEl.scrollTop-chatEl.clientHeight<40;const focusMsg=document.activeElement?.id==='msg';
 const nm=L('msgs').filter(m=>m.ev===e.id).length;
 let body='';const E=esc(e.id);
 if(tab==='team'){
  body=`<div>${e.slots.map((s,i)=>{const c=candidates(e,s);const cid=new Set(c.map(x=>x.p.id));const others=people().filter(x=>!cid.has(x.id)&&x.id!==s.pid&&(x.teams||[]).includes(e.teamId));
   const cur=s.pid&&!cid.has(s.pid)?`<option value="${esc(s.pid)}" selected>${esc(pname(s.pid))}</option>`:'';const warn=s.pid&&S.people[s.pid]?why(S.people[s.pid],e,s):'';const ph=S.people[s.pid]?.phone;
   return `<div class="sl"><div><b>${esc(s.role)}</b><div>${stHtml(s)}</div>${warn?`<div class="note" style="color:var(--no)">${esc(warn)}</div>`:''}${s.note&&!s.pid?`<div class="note">${esc(s.note)}</div>`:''}${s.sub&&s.pid?'<div class="note">substituto</div>':''}</div>
   <select data-ch="slot" data-ev="${E}" data-i="${i}" aria-label="Pessoa para ${esc(s.role)}"><option value="">— vaga aberta —</option>${cur}<optgroup label="Disponíveis · menos escalados primeiro">${c.map(x=>`<option value="${esc(x.p.id)}" ${x.p.id===s.pid?'selected':''}>${esc(x.p.name)} · ${x.n}×</option>`).join('')}</optgroup>${others.length?`<optgroup label="Outros do ministério">${others.map(x=>`<option value="${esc(x.id)}">${esc(x.name)} (${esc(why(x,e,s))})</option>`).join('')}</optgroup>`:''}</select>
   <div class="acts">${s.pid&&ph?`<a class="btn wa sm" href="${esc(waLink(ph,personMsg(e,s)))}" target="_blank" rel="noopener" data-log="wa" data-ev="${E}" data-pid="${esc(s.pid)}" title="Avisar no WhatsApp" aria-label="Avisar ${esc(pname(s.pid))} no WhatsApp">${svg('wa')}</a>`:''}${s.pid&&s.st!=='ok'?`<button class="btn ok sm" data-act="st" data-ev="${E}" data-i="${i}" data-v="ok" title="Confirmar" aria-label="Confirmar">${svg('check')}</button>`:''}${s.pid?`<button class="btn no sm" data-act="st" data-ev="${E}" data-i="${i}" data-v="no">Não pode</button>`:''}<button class="rm" data-act="rmSlot" data-ev="${E}" data-i="${i}" aria-label="Remover função">×</button></div></div>`}).join('')||'<p class="note">Nenhuma função. Adicione abaixo.</p>'}</div>
  <div class="row"><input type="text" id="newRole" placeholder="Nova função (ex.: Baixo)" style="flex:1;min-width:160px"><button class="btn sm" data-act="addSlot" data-ev="${E}">Adicionar</button></div>
  <div class="row">${openSlots(e)?`<button class="btn p" data-act="auto" data-id="${E}">Preencher vagas</button>`:''}<a class="btn wa" href="${esc(waLink('',waText(e)))}" target="_blank" rel="noopener" data-log="wa" data-ev="${E}">${svg('wa')}Enviar ao grupo</a><button class="btn" data-act="copy" data-id="${E}">Copiar escala</button></div>
  ${e.notes?`<p style="margin:0;white-space:pre-wrap" class="meta">${esc(e.notes)}</p>`:''}`;
 }else if(tab==='set'){
  const sl=(e.setlist||[]).map(id=>S.songs[id]).filter(Boolean);const avail=songs().filter(s=>!(e.setlist||[]).includes(s.id));const yt=sl.map(s=>ytId(s.youtube)).filter(Boolean);
  body=`<div>${sl.map((s,i)=>`<div class="songr">${cover(s,'s')}<div><b>${i+1}. ${esc(s.title)}</b><div class="meta">${esc(s.artist)}${s.key?` · tom <b>${esc(s.key)}</b>`:''}${s.bpm?` · ${esc(s.bpm)} bpm`:''}</div>${e.addedBy?.[s.id]?`<div class="by">adicionada por ${esc(first(pname(e.addedBy[s.id])))}</div>`:''}<div class="row" style="gap:6px;margin-top:6px">${songLinks(s,true)}</div></div><div class="row" style="gap:2px;flex-direction:column;${canSet(e)?'':'display:none'}"><button class="rm" data-act="mv" data-ev="${E}" data-i="${i}" data-d="-1" aria-label="Subir">↑</button><button class="rm" data-act="mv" data-ev="${E}" data-i="${i}" data-d="1" aria-label="Descer">↓</button><button class="rm" data-act="rmSong" data-ev="${E}" data-i="${i}" aria-label="Tirar do setlist">×</button></div></div>`).join('')||'<p class="note">Setlist vazio.</p>'}</div>
  ${canSet(e)?'':'<p class="note">Só quem é do ministério desta escala pode mexer no setlist.</p>'}<div class="row" style="${canSet(e)?'':'display:none'}"><select id="addSong" style="flex:1 1 100%"><option value="">Adicionar música do repertório…</option>${avail.map(s=>`<option value="${esc(s.id)}">${esc(s.title)} — ${esc(s.artist)}</option>`).join('')}</select><button class="btn sm" data-act="addSong" data-ev="${E}">Adicionar</button><button class="btn g sm" data-act="newS">Nova música</button></div>
  ${sl.length?`<div class="row"><button class="btn sp" data-act="copySet" data-ev="${E}">${svg('sp')}Copiar setlist com links</button>${yt.length?`<a class="btn yt" href="https://www.youtube.com/watch_videos?video_ids=${yt.join(',')}" target="_blank" rel="noopener" data-log="youtube" data-ev="${E}">${svg('yt')}Tocar no YouTube</a>`:''}</div><p class="note">${sl.length>yt.length?`${sl.length-yt.length} música${sl.length-yt.length>1?'s':''} sem link do YouTube fica${sl.length-yt.length>1?'m':''} fora da fila do YouTube.`:'A fila do YouTube toca o setlist inteiro em sequência.'}</p>`:''}`;
 }else if(tab==='crono'){
  body=`<div class="list">${(e.crono||[]).map((c,i)=>`<div class="crow"><input type="time" data-cr="t" data-i="${i}" value="${esc(c.t)}" aria-label="Horário"><input type="text" data-cr="txt" data-i="${i}" value="${esc(c.txt)}" aria-label="Momento"><button class="rm" data-act="rmCr" data-ev="${E}" data-i="${i}" aria-label="Remover">×</button></div>`).join('')}</div>
  <div class="row"><button class="btn sm" data-act="addCr" data-ev="${E}">Adicionar momento</button><button class="btn p sm" data-act="saveCr" data-ev="${E}">Salvar cronograma</button></div><p class="note">Ex.: 17:30 passagem de som, 18:30 oração com a equipe, 19:00 início.</p>`;
 }else if(tab==='dress'){
  body=`<label>Dress code<textarea id="dressT" placeholder="Ex.: preto básico, sem estampas">${esc(e.dress||'')}</textarea></label><div class="row"><button class="btn p sm" data-act="saveDress" data-ev="${E}">Salvar</button></div>
  <label>Observações do evento<textarea id="notesT" placeholder="Chegada, estacionamento, avisos">${esc(e.notes||'')}</textarea></label><div class="row"><button class="btn sm" data-act="saveNotes" data-ev="${E}">Salvar observações</button></div>`;
 }else if(tab==='chat'){
  const msgs=L('msgs').filter(m=>m.ev===e.id).sort((a,b)=>a.ts-b.ts);
  body=`<div class="chat">${msgs.map(m=>m.sys?`<div class="msg sys">${esc(m.text)}</div>`:`<div class="msg ${p&&m.by===p.id?'me':''}"><small>${esc(pname(m.by))} · ${new Date(m.ts).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</small>${esc(m.text)}</div>`).join('')||'<p class="note">Combine repertório, horários e avisos aqui.</p>'}</div>
  ${p?`<form class="row" id="chatF"><input type="text" id="msg" placeholder="Mensagem como ${esc(first(p.name))}" style="flex:1" autocomplete="off"><button class="btn p sm">Enviar</button></form>`:`<p class="note">Para conversar, escolha seu nome em Minha escala.</p>`}`;
 }else if(tab==='pres'){
  const ppl=[...new Set(e.slots.map(s=>s.pid).filter(Boolean))];
  body=isPast(e)||e.date===today()?`<p class="note" style="margin:0">Marque quem serviu. Presença vale 10 pontos e entra nos relatórios.</p><div>${ppl.map(pid=>{const v=e.attend?.[pid];return `<div class="songr">${av(pid)}<div><b>${esc(pname(pid))}</b><div class="meta">${esc(e.slots.filter(s=>s.pid===pid).map(s=>s.role).join(', '))}</div></div><div class="row" style="gap:6px"><button class="btn sm ${v===true?'ok':''}" data-act="att" data-ev="${E}" data-pid="${esc(pid)}" data-v="1">Presente</button><button class="btn sm ${v===false?'no':''}" data-act="att" data-ev="${E}" data-pid="${esc(pid)}" data-v="0">Faltou</button></div></div>`}).join('')||'<p class="note">Ninguém escalado.</p>'}</div>
  <div class="row"><button class="btn g sm" data-act="allPres" data-ev="${E}">Todos presentes</button><button class="btn ${e.done?'g':'p'}" data-act="done" data-ev="${E}">${e.done?'Marcar como não realizada':'Marcar como realizada'}</button></div>`:'<p class="note">A presença pode ser marcada no dia do evento.</p>';
 }
 dlg.innerHTML=head(esc(e.title),`${esc(fdate(e.date))} · ${esc(e.time)} · ${esc(t?.name||'Sem ministério')} ${isPast(e)?(e.done?'· realizada':'· não realizada'):''}`,tcolor(e.teamId))
  +`<div class="dtabs" role="tablist">${TABS.map(([k,l])=>`<button type="button" role="tab" aria-selected="${k===tab}" class="${k===tab?'on':''}" data-act="tab" data-v="${k}">${svg(k)}${l}${k==='chat'&&nm?` (${nm})`:''}${k==='set'&&(e.setlist||[]).length?` (${e.setlist.length})`:''}</button>`).join('')}</div>
  <div class="db">${body}<hr class="sep"><div class="row"><button class="btn g sm" data-act="editEv" data-id="${E}">Editar dados</button><button class="btn no sm" data-act="delEv" data-id="${E}">Apagar escala</button></div></div>`;
 const m=dlg.querySelector('#msg');if(m){m.value=draft;if(focusMsg)m.focus()}
 const ch=dlg.querySelector('.chat');if(ch&&(atBottom||tab==='chat'))ch.scrollTop=ch.scrollHeight;
 if(!dlg.open)dlg.showModal();
}
function evForm(e){
 const isNew=!e;e=e||{title:'',teamId:ui.team||teams()[0]?.id||'',date:today(),time:'19:00',notes:''};
 openDlg(head(isNew?'Nova escala':'Editar escala')+`<form class="db" id="evF">
  <label>Título<input type="text" id="eTitle" required value="${esc(e.title)}" placeholder="Culto de domingo"></label>
  <label>Ministério<select id="eTeam">${teamOpts(e.teamId)}</select></label>
  <div class="grid2"><label>Data<input type="date" id="eDate" required value="${esc(e.date)}"></label><label>Horário<input type="time" id="eTime" required value="${esc(e.time)}"></label></div>
  <label>Observações<textarea id="eNotes" placeholder="Chegada 1h antes, avisos…">${esc(e.notes)}</textarea></label>
  ${isNew?'<label class="chk"><input type="checkbox" id="eAuto" checked>Preencher as funções automaticamente</label>':''}
  <div class="row"><button class="btn p">${isNew?'Criar escala':'Salvar'}</button></div></form>`,{type:'evF',id:isNew?null:e.id});
}
function genForm(){const t=S.teams[ui.team]||teams()[0];
 openDlg(head('Escalar vários eventos','Crie e preencha várias semanas de uma vez')+`<form class="db" id="genF">
  <label>Ministério<select id="gTeam">${teamOpts(t?.id)}</select></label>
  <label>Título<input type="text" id="gTitle" required value="Culto de domingo"></label>
  <div class="grid2"><label>Dia da semana<select id="gWd">${WDL.map((w,i)=>`<option value="${i}" ${i===(+t?.wd||0)?'selected':''}>${w}</option>`).join('')}</select></label><label>Horário<input type="time" id="gTime" value="${esc(t?.time||'19:00')}" required></label></div>
  <div class="grid2"><label>A partir de<input type="date" id="gStart" value="${today()}" required></label><label>Quantas semanas<input type="number" id="gN" value="4" min="1" max="26" required></label></div>
  <label>Dress code (opcional)<input type="text" id="gDress" placeholder="Ex.: preto básico"></label>
  <label class="chk"><input type="checkbox" id="gCr" checked>Copiar o cronograma da última escala deste ministério</label>
  <label class="chk"><input type="checkbox" id="gAuto" checked>Preencher automaticamente com rodízio justo</label>
  <div class="row"><button class="btn p">Gerar escalas</button></div></form>`,{type:'gen'});
 const ts=dlg.querySelector('#gTeam');ts.onchange=()=>{const x=S.teams[ts.value];if(x){if(x.wd!=null&&x.wd!=='')dlg.querySelector('#gWd').value=x.wd;if(x.time)dlg.querySelector('#gTime').value=x.time}};
}
function personForm(p){
 const isNew=!p;p=p||{name:'',phone:'',teams:ui.team?[ui.team]:[],roles:[],unavail:[],bday:''};const up=(p.unavail||[]).filter(d=>d>=today()).sort();
 openDlg(head(isNew?'Nova pessoa':esc(p.name))+`<form class="db" id="pF">
  <div class="grid2"><label>Nome<input type="text" id="pName" required value="${esc(p.name)}"></label><label>WhatsApp<input type="tel" id="pPhone" value="${esc(p.phone||'')}" placeholder="(11) 95555-0100"></label></div>
  <label>Aniversário<input type="date" id="pBday" value="${esc(p.bday&&p.bday.length===10?p.bday:'')}"></label>
  <b>Ministérios e funções</b><p class="note" style="margin:-10px 0 0">Sem funções marcadas, a pessoa pode ser escalada em qualquer função do ministério.</p>
  ${teams().map(t=>`<div class="card" style="gap:4px"><label class="chk"><input type="checkbox" name="pt" value="${esc(t.id)}" ${(p.teams||[]).includes(t.id)?'checked':''}><span class="sw" style="background:${esc(t.color)}"></span><b>${esc(t.name)}</b></label><div class="row" style="padding-left:28px">${[...new Set(t.roles||[])].map(r=>`<label class="chk"><input type="checkbox" name="pr" value="${esc(r)}" ${(p.roles||[]).includes(r)?'checked':''}>${esc(r)}</label>`).join('')}</div></div>`).join('')||'<p class="note">Crie um ministério primeiro.</p>'}
  ${!isNew?`<b>Dias indisponíveis</b><div class="chips">${up.map(d=>`<button type="button" class="chip" data-act="rmUn" data-id="${esc(p.id)}" data-d="${esc(d)}">${esc(fdate(d))} ×</button>`).join('')||'<span class="note">Nenhum</span>'}</div><div class="row"><input type="date" id="pUn" style="width:auto"><button type="button" class="btn sm" data-act="addUn" data-id="${esc(p.id)}">Marcar indisponível</button></div>`:''}
  <div class="row"><button class="btn p">${isNew?'Adicionar':'Salvar'}</button>${!isNew&&isLeader()?`<button type="button" class="btn no" data-act="delP" data-id="${esc(p.id)}">Remover pessoa</button>`:''}</div></form>`,{type:'pF',id:isNew?null:p.id});
}
function teamForm(t){
 const isNew=!t;t=t||{name:'',color:COLORS[L('teams').length%COLORS.length],roles:[],wd:0,time:'19:00',instr:{}};
 openDlg(head(isNew?'Novo ministério':esc(t.name),'',t.color)+`<form class="db" id="tF">
  <label>Nome<input type="text" id="tName" required value="${esc(t.name)}" placeholder="Louvor"></label>
  <label>Funções de cada escala<input type="text" id="tRoles" value="${esc((t.roles||[]).join(', '))}" placeholder="Vocal, Vocal, Violão, Teclado, Bateria, Som"></label>
  <p class="note" style="margin:-8px 0 0">Separe por vírgula. Repita a função para ter mais de uma vaga.</p>
  <label>Instruções por função<textarea id="tInstr" placeholder="Baixo: chegar 1h antes para a passagem de som&#10;Som: ligar a mesa às 17h">${esc(Object.entries(t.instr||{}).map(([k,v])=>k+': '+v).join('\n'))}</textarea></label>
  <div class="grid2"><label>Dia habitual<select id="tWd">${WDL.map((w,i)=>`<option value="${i}" ${+t.wd===i?'selected':''}>${w}</option>`).join('')}</select></label><label>Horário habitual<input type="time" id="tTime" value="${esc(t.time||'19:00')}"></label></div>
  <label class="chk"><input type="checkbox" id="tMusic" ${t.music?'checked':''}>Ministério de música (usa setlist)</label>
  <b>Cor</b><div class="row">${COLORS.map(c=>`<label class="chk"><input type="radio" name="tc" value="${c}" ${c===t.color?'checked':''}><span class="sw" style="background:${c};width:28px;height:28px;border-radius:8px"></span></label>`).join('')}</div>
  <div class="row"><button class="btn p">${isNew?'Criar ministério':'Salvar'}</button>${!isNew&&isLeader()?`<button type="button" class="btn no" data-act="delT" data-id="${esc(t.id)}">Apagar ministério</button>`:''}</div></form>`,{type:'tF',id:isNew?null:t.id});
}
function songForm(s,back){
 const isNew=!s;s=s||{title:'',artist:'',key:'',bpm:'',spotify:'',youtube:'',cifra:'',tags:''};
 openDlg(head(isNew?'Nova música':esc(s.title))+`<form class="db" id="sF">
  <div class="grid2"><label>Música<input type="text" id="sTitle" required value="${esc(s.title)}"></label><label>Artista<input type="text" id="sArtist" value="${esc(s.artist)}"></label></div>
  <div class="cv"><div id="cvPrev">${cover(s)}</div><div style="display:grid;gap:8px"><b>Capa</b>${`<label class="btn sm g" style="display:inline-flex;width:max-content">Enviar imagem<input type="file" id="sFile" accept="image/*" hidden></label><div class="paste" id="sPaste" contenteditable="true" role="textbox" aria-label="Cole a capa aqui">Ou toque aqui e cole uma imagem</div>`}<span class="note" id="cvMsg">${s.album&&!s.cover?'Músicas do mesmo álbum usam a mesma capa automaticamente.':''}</span></div></div>
  <input type="hidden" id="sCover" value="${esc(s.cover||'')}"><input type="hidden" id="sAlb" value="${esc(s.album||'')}">
  <div class="row"><button type="button" class="btn sp sm" data-act="spOpen">${svg('sp')}Procurar no Spotify</button><button type="button" class="btn yt sm" data-act="ytOpen">${svg('yt')}Procurar no YouTube</button></div><p class="note" style="margin:-6px 0 0">Copie o link da música (Compartilhar → Copiar link) e cole abaixo: capa e nome vêm sozinhos.</p>
  <div class="grid2"><label>Tom<input type="text" id="sKey" value="${esc(s.key||'')}" placeholder="G"></label><label>BPM<input type="number" id="sBpm" value="${esc(s.bpm||'')}"></label></div>
  <label>Link do Spotify<input type="text" id="sSp" value="${esc(s.spotify||'')}" placeholder="https://open.spotify.com/track/…"></label>
  <label>Link do YouTube<input type="text" id="sYt" value="${esc(s.youtube||'')}" placeholder="https://www.youtube.com/watch?v=…"></label>
  <label>Link da cifra<input type="text" id="sCi" value="${esc(s.cifra||'')}" placeholder="https://…"></label>
  <label>Tags<input type="text" id="sTags" value="${esc(s.tags||'')}" placeholder="adoração, celebração, ceia"></label>
  <input type="hidden" id="sDur" value="${esc(s.dur||'')}">
  <div class="row"><button class="btn p">${isNew?'Adicionar ao repertório':'Salvar'}</button>${!isNew?`<button type="button" class="btn no" data-act="delS" data-id="${esc(s.id)}">Apagar</button>`:''}</div></form>`,{type:'sF',id:isNew?null:s.id,back});
}

/* ---------- actions ---------- */
function toast(m,undo){document.getElementById('tmsg').textContent=m;undoFn=undo||null;document.getElementById('tundo').style.display=undo?'':'none';const t=document.getElementById('toast');t.style.display='flex';clearTimeout(tTimer);tTimer=setTimeout(()=>{t.style.display='none';undoFn=null},5000)}
document.getElementById('tundo').onclick=()=>{if(undoFn)undoFn();undoFn=null;document.getElementById('toast').style.display='none'};
const sysMsg=(ev,text)=>put('msgs',{id:uid(),ev,text,sys:true,ts:Date.now()});
function newEvent(teamId,title,date,time,notes){const t=S.teams[teamId];return {id:uid(),title,teamId,date,time,notes:notes||'',slots:(t?.roles||[]).map(r=>({role:r,pid:null,st:null})),setlist:[],crono:[],dress:'',created:Date.now()}}
const evUpd=(id,f)=>{const e=clone(S.events[id]);f(e);put('events',e);return e};
const A={
 close:closeDlg,
 setPast:d=>{ui.past=!!d.v;render()},setCal:d=>{ui.cal=!!d.v;render()},setTeam:d=>{ui.team=d.id||'';render()},calDay:d=>{ui.day=ui.day===d.id?'':d.id;render()},
 calNav:d=>{const [y,m]=(ui.cm||today().slice(0,7)).split('-').map(Number);const n=new Date(y,m-1+(+d.v),1);ui.cm=`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}`;ui.day='';render()},
 theme:d=>{try{localStorage.setItem('servir-theme',d.v)}catch(e){}applyTheme();render()},
 bell:()=>{const a=alerts();const sec=(t,l)=>l.length?`<h2 class="bh">${t}</h2><div class="list">${l.map(evCard).join('')}</div>`:'';const n=a.mine.length+a.open.length+a.nd.length;openDlg(head('Avisos',n?`${n} coisa${n>1?'s':''} para olhar`:'Nada pendente')+`<div class="db">${n?sec('Para você confirmar',a.mine)+sec('Vagas abertas nos próximos 30 dias',a.open.slice(0,6))+sec('Presença para marcar',a.nd.slice(0,4)):empty2('circleCheck','Tudo em dia','Nenhuma confirmação, vaga ou presença pendente.')}</div>`,{type:'bell'})},
 openEv:d=>{dlgState={type:'ev',id:d.id,tab:d.tab||'team'};renderEv()},
 tab:d=>{dlgState.tab=d.v;renderEv()},
 newEv:()=>{if(!L('teams').length){toast('Crie um ministério primeiro.');return teamForm()}evForm()},
 editEv:d=>evForm(S.events[d.id]),
 gen:()=>{if(!L('teams').length){toast('Crie um ministério primeiro.');return teamForm()}genForm()},
 delEv:d=>{const e=S.events[d.id];closeDlg();del('events',d.id);toast('Escala apagada.',()=>put('events',e))},
 auto:d=>{const r=autofill(S.events[d.id]);put('events',r.e);if(r.n)log('assign',{ev:d.id,n:r.n});toast(r.n?`${r.n} vaga${r.n>1?'s':''} preenchida${r.n>1?'s':''}.`:'Ninguém disponível para as vagas abertas.')},
 autoAll:()=>{let n=0,left=0;for(const e of upcoming()){if(ui.team&&e.teamId!==ui.team)continue;if(!openSlots(e))continue;const r=autofill(e);n+=r.n;left+=openSlots(r.e);if(r.n)put('events',r.e)}if(n)log('assign',{n});toast(`${n} vaga${n===1?'':'s'} preenchida${n===1?'':'s'}${left?` · ${left} sem ninguém disponível`:''}.`)},
 copy:async d=>{try{await navigator.clipboard.writeText(waText(S.events[d.id]));toast('Escala copiada. Cole no grupo do WhatsApp.')}catch(e){toast('Não deu para copiar neste navegador.')}},
 csvDl:()=>dl('servir-relatorio.csv','\ufeff'+(ui.csv||''),'text/csv'),
 csv:async()=>{try{await navigator.clipboard.writeText(ui.csv||'');toast('Planilha copiada. Cole no Excel ou Google Planilhas.')}catch(e){toast('Não deu para copiar neste navegador.')}},
 st:d=>{const e=clone(S.events[d.ev]);const s=e.slots[+d.i];if(!s?.pid)return;const pid=s.pid,nm=pname(pid);
  if(d.v==='ok'){s.st='ok';s.okAt=Date.now();put('events',e);sysMsg(e.id,`${nm} confirmou como ${s.role}.`);log('confirm',{ev:e.id,pid})}
  else{s.declined=[...(s.declined||[]),pid];s.note=first(nm)+' não pode';s.pid=null;s.st=null;s.okAt=null;s.sub=false;put('events',e);sysMsg(e.id,`${nm} avisou que não pode servir como ${s.role}.`);log('decline',{ev:e.id,pid});
   const c=candidates(e,s)[0];toast(c?`Sugestão de substituto: ${c.p.name}.`:'Vaga aberta. Ninguém disponível no momento.')}},
 swap:d=>{const e=S.events[d.ev];const s=e.slots[+d.i];const c=candidates(e,{...s,declined:[...(s.declined||[]),s.pid]}).slice(0,6);
  openDlg(head('Pedir troca',`${esc(s.role)} · ${esc(e.title)} · ${esc(fdate(e.date))}`,tcolor(e.teamId))+`<div class="db"><p class="note" style="margin:0">Disponíveis nesse dia, quem serviu menos primeiro. Peça pelo WhatsApp ou passe a vaga direto.</p>
  ${c.map(x=>`<div class="songr">${av(x.p.id)}<div><b>${esc(x.p.name)}</b><div class="meta">${x.n} escala${x.n===1?'':'s'} nas últimas semanas</div></div><div class="row" style="gap:6px">${x.p.phone?`<a class="btn wa sm" href="${esc(waLink(x.p.phone,`Oi, ${first(x.p.name)}! Você consegue me cobrir como *${s.role}* em *${e.title}* (${fdate(e.date)} às ${e.time})? Se puder, aceite pelo Servir: ${APP_URL}`))}" target="_blank" rel="noopener" data-log="wa" data-ev="${esc(e.id)}" data-pid="${esc(x.p.id)}" aria-label="Pedir no WhatsApp">${svg('wa')}</a>`:''}<button class="btn p sm" data-act="giveTo" data-ev="${esc(e.id)}" data-i="${d.i}" data-pid="${esc(x.p.id)}">Passar vaga</button></div></div>`).join('')||'<div class="empty">Ninguém disponível. Avise o líder.</div>'}
  <hr class="sep"><button class="btn no" data-act="st" data-ev="${esc(e.id)}" data-i="${d.i}" data-v="no">Só avisar que não posso</button></div>`,{type:'swap'})},
 giveTo:d=>{const e=clone(S.events[d.ev]);const s=e.slots[+d.i];const old=s.pid;s.declined=[...(s.declined||[]),old];s.pid=d.pid;s.st='pend';s.sub=true;s.okAt=null;put('events',e);sysMsg(e.id,`${pname(old)} passou a vaga de ${s.role} para ${pname(d.pid)}.`);log('swap',{ev:e.id,pid:d.pid});closeDlg();toast(`Vaga passada para ${pname(d.pid)}. Avise pelo WhatsApp.`)},
 rmSlot:d=>evUpd(d.ev,e=>e.slots.splice(+d.i,1)),
 addSlot:d=>{const i=dlg.querySelector('#newRole');const r=i.value.trim();if(!r)return i.focus();evUpd(d.ev,e=>e.slots.push({role:r,pid:null,st:null}))},
 addSong:d=>{const v=dlg.querySelector('#addSong').value;if(!v)return;addToSet(d.ev,v)},
 toCult:d=>{const s=S.songs[d.id];const evs=musicEvents().slice(0,12);openDlg(head('Adicionar ao culto',esc(s.title))+`<div class="db">${evs.map(e=>{const has=(e.setlist||[]).includes(s.id);return `<div class="songr">${dateBox(e)}<div><b>${esc(e.title)}</b><div class="meta">${esc(e.time)} · ${(e.setlist||[]).length} música${(e.setlist||[]).length===1?'':'s'}</div></div>${has?'<span class="st ok">no setlist</span>':canSet(e)?`<button class="btn p sm" data-act="addTo" data-ev="${esc(e.id)}" data-id="${esc(s.id)}">Adicionar</button>`:'<span class="note">outro ministério</span>'}</div>`}).join('')||'<div class="empty">Nenhuma escala de louvor marcada.</div>'}</div>`,{type:'toCult'})},
 addTo:d=>{addToSet(d.ev,d.id);A.toCult({id:d.id});toast('Música adicionada ao setlist.')},
 rmSong:d=>evUpd(d.ev,e=>e.setlist.splice(+d.i,1)),
 mv:d=>evUpd(d.ev,e=>{const i=+d.i,j=i+ +d.d;if(j<0||j>=e.setlist.length)return;[e.setlist[i],e.setlist[j]]=[e.setlist[j],e.setlist[i]]}),
 copySet:async d=>{const e=S.events[d.ev];const t=`*Setlist · ${e.title} (${fdate(e.date)})*\n`+e.setlist.map(id=>S.songs[id]).filter(Boolean).map((x,i)=>`${i+1}. ${x.title}${x.artist?' — '+x.artist:''}${x.key?' ('+x.key+')':''}${x.spotify?'\n   '+x.spotify:x.youtube?'\n   '+x.youtube:''}`).join('\n');try{await navigator.clipboard.writeText(t);toast('Setlist copiado com os links.')}catch(err){toast('Não deu para copiar.')}},
 addCr:d=>{const rows=readCr();rows.push({t:'',txt:''});evUpd(d.ev,e=>e.crono=rows)},
 rmCr:d=>{const rows=readCr();rows.splice(+d.i,1);evUpd(d.ev,e=>e.crono=rows)},
 saveCr:d=>{const rows=readCr().filter(r=>r.t||r.txt).sort((a,b)=>a.t.localeCompare(b.t));evUpd(d.ev,e=>e.crono=rows);toast('Cronograma salvo.')},
 saveDress:d=>{const v=dlg.querySelector('#dressT').value.trim();evUpd(d.ev,e=>e.dress=v);toast('Dress code salvo.')},
 saveNotes:d=>{const v=dlg.querySelector('#notesT').value;evUpd(d.ev,e=>e.notes=v);toast('Observações salvas.')},
 att:d=>{const v=d.v==='1';evUpd(d.ev,e=>{e.attend={...(e.attend||{}),[d.pid]:v}});log(v?'present':'absent',{ev:d.ev,pid:d.pid})},
 allPres:d=>{evUpd(d.ev,e=>{const a={...(e.attend||{})};e.slots.forEach(s=>{if(s.pid&&a[s.pid]==null)a[s.pid]=true});e.attend=a});log('present',{ev:d.ev})},
 done:d=>{const e=evUpd(d.ev,e=>e.done=!e.done);if(e.done)log('done',{ev:d.ev});toast(e.done?'Evento marcado como realizado.':'Evento marcado como não realizado.')},
 instr:d=>{ui.instr=ui.instr===d.id?null:d.id;render()},
 mood:d=>{const p=me();if(!p)return;const w=monday(today());put('mood',{id:p.id+'_'+w,pid:p.id,week:w,v:+d.v,ts:Date.now()});log('mood',{});toast('Obrigado por compartilhar.')},
 rules:()=>openDlg(head('Como somar pontos')+`<div class="db">${RULES.map(([n,t])=>`<div class="songr"><span class="big" style="font-size:26px;color:var(--acct)">+${n}</span><span>${t}</span><span></span></div>`).join('')}<p class="note">Os pontos zeram a cada ano e são calculados a partir das escalas, confirmações e presenças registradas.</p></div>`,{type:'rules'}),
 hist:d=>{const P=points(today().slice(0,4)+'-01-01')[d.id];openDlg(head('Histórico de '+esc(first(pname(d.id))),`${P?.t||0} pontos em ${today().slice(0,4)}`)+`<div class="db"><div class="feed">${(P?.h||[]).map(h=>`<div><span class="dot" style="--c:var(--ok)"></span><span>${esc(h.w)}</span><span class="note">+${h.n} · ${esc(fdate(h.d))}</span></div>`).join('')||'<p class="note">Nenhum ponto ainda.</p>'}</div></div>`,{type:'hist'})},
 newP:()=>personForm(),editP:d=>personForm(S.people[d.id]),
 delP:d=>{const p=S.people[d.id];closeDlg();del('people',d.id);toast(p.name+' removido.',()=>put('people',p))},
 newT:()=>teamForm(),editT:d=>teamForm(S.teams[d.id]),
 delT:d=>{const t=S.teams[d.id];closeDlg();del('teams',d.id);toast('Ministério apagado.',()=>put('teams',t))},
 newS:()=>songForm(null,dlgState?.type==='ev'?dlgState:null),editS:d=>songForm(S.songs[d.id]),
 delS:d=>{const s=S.songs[d.id];closeDlg();del('songs',d.id);toast('Música apagada.',()=>put('songs',s))},
 spOpen:()=>window.open(spSearch({title:dlg.querySelector('#sTitle').value,artist:dlg.querySelector('#sArtist').value}),'_blank','noopener'),
 ytOpen:()=>window.open(ytSearch({title:dlg.querySelector('#sTitle').value,artist:dlg.querySelector('#sArtist').value}),'_blank','noopener'),
 fetchCovers:async()=>{const list=L('songs').filter(x=>!safeUrl(x.cover)&&safeUrl(x.spotify));if(!list.length){toast('Nenhuma música com link do Spotify sem capa.');return}toast('Buscando '+list.length+' capa(s)…');let n=0;for(const x of list){const j=await oembed(x.spotify);if(j?.thumbnail_url&&safeUrl(j.thumbnail_url)){put('songs',{...S.songs[x.id],cover:j.thumbnail_url},true);n++}}render();toast(n+' capa(s) encontrada(s).')},
 addUn:d=>{const v=dlg.querySelector('#pUn').value;if(!v)return;const p={...S.people[d.id]};p.unavail=[...new Set([...(p.unavail||[]),v])];put('people',p);personForm(p)},
 rmUn:d=>{const p={...S.people[d.id]};p.unavail=(p.unavail||[]).filter(x=>x!==d.d);put('people',p);personForm(p)},
 unav:d=>{const p={...me()};const u=new Set(p.unavail||[]);u.has(d.d)?u.delete(d.d):u.add(d.d);p.unavail=[...u].filter(x=>x>=addDays(today(),-60));put('people',p);
  if(u.has(d.d)){const e=upcoming().find(x=>x.date===d.d&&x.slots.some(s=>s.pid===p.id));if(e)toast(`Atenção: você está escalado em ${e.title} nesse dia. Use “Trocar” na escala.`)}},
 setMe:()=>{const v=document.getElementById('pickMe').value;if(!v)return;if(myUid){for(const x of people())if(x.userId===myUid&&x.id!==v)put('people',{...x,userId:null});put('people',{...S.people[v],userId:myUid})}else{localMe=v;try{localStorage.setItem('servir-me',v)}catch(e){}render()}},
 unsetMe:()=>{const p=me();if(p&&myUid&&p.userId===myUid)put('people',{...p,userId:null});localMe=null;try{localStorage.removeItem('servir-me')}catch(e){}render()},
 seed:()=>{if(!isLeader())return toast('Só líderes podem carregar o exemplo.');seed()},
 newMe:()=>{const o={id:uid(),name:acctName(),phone:'',teams:[],roles:[],unavail:[],bday:'',userId:myUid};put('people',o);personForm(o);toast('Escolha seus ministérios e funções.')},
 aMode:d=>{authMode=d.v;authMsg='';render()},
 google:async()=>{const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:APP_URL+location.search}});if(error){authMsg=/not enabled|provider/i.test(error.message)?'O login com Google ainda não foi ativado. Use e-mail e senha.':error.message;render()}},
 enter:d=>{const c=myChurches.find(x=>x.id===d.id);if(c)enterChurch(c)},
 logout:async()=>{await sb.auth.signOut();location.hash=''},
 switch:()=>leaveChurchView(),
 leave:async()=>{const {error}=await sb.from('members').delete().match({church_id:church.id,user_id:myUid});if(error)return toast(sbErr(error));leaveChurchView()},
 copyCode:async()=>{try{await navigator.clipboard.writeText(church?.invite_code||'');toast('Código copiado.')}catch(e){toast(church?.invite_code||'')}},
 copyInv:async()=>{try{await navigator.clipboard.writeText(inviteLink());toast('Link de convite copiado.')}catch(e){toast(inviteLink())}},
 newCode:async()=>{const {data,error}=await sb.rpc('new_invite_code',{cid:church.id});if(error)return toast(sbErr(error));church.invite_code=data;toast('Novo código: '+data+'. O anterior parou de funcionar.');render()},
 role:async d=>{const {error}=await sb.from('members').update({role:d.v}).match({church_id:church.id,user_id:d.id});if(error)return toast(sbErr(error));loadMembers()},
 resetPw:async d=>{const m=members.find(x=>x.user_id===d.id);const nm=m?.name||'essa pessoa';if(!confirm(`Criar uma senha provisória para ${nm}? A senha atual deixa de funcionar.`))return;const r=await fnCall({action:'reset',church_id:church.id,user_id:d.id});if(r.error)return toast(r.error);const per=people().find(x=>x.userId===d.id);const txt=`Oi, ${nm.split(' ')[0]}! Sua senha provisória do Servir é: ${r.password}\nEntre em ${APP_URL} com o e-mail ${r.email} e troque a senha em Conta.`;openDlg(head('Senha provisória',esc(nm))+`<div class="db"><p class="note" style="margin:0">E-mail: <b>${esc(r.email)}</b></p><p style="font:700 30px/1.1 var(--disp);letter-spacing:.06em;margin:6px 0;user-select:all">${esc(r.password)}</p><p class="note" style="margin:0">Mande só para a própria pessoa. Ela troca a senha em Conta.</p><div class="row"><a class="btn p" target="_blank" rel="noopener" href="${per?.phone?waLink(per.phone,txt):'https://wa.me/?text='+encodeURIComponent(txt)}">Enviar pelo WhatsApp</a><button class="btn g" type="button" data-act="close">Fechar</button></div></div>`,{type:'pw'})},
 kick:async d=>{const {error}=await sb.from('members').delete().match({church_id:church.id,user_id:d.id});if(error)return toast(sbErr(error));loadMembers();toast('Pessoa removida da igreja.')},
 install:async()=>{if(!installEvt)return;installEvt.prompt();await installEvt.userChoice;installEvt=null;render()},
 ics:()=>{const p=me();if(!p)return toast('Escolha seu nome em Minha escala primeiro.');const f=d=>d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'T'+pad(d.getHours())+pad(d.getMinutes())+'00';const evs=upcoming().filter(e=>e.slots.some(s=>s.pid===p.id));
  const tx=t=>String(t).replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n');
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Servir//Escalas//PT','CALSCALE:GREGORIAN',...evs.flatMap(e=>{const s=e.slots.find(x=>x.pid===p.id);const st=new Date(evTs(e));return ['BEGIN:VEVENT','UID:'+e.id+'@servir','DTSTAMP:'+f(new Date()),'DTSTART:'+f(st),'DTEND:'+f(new Date(evTs(e)+2*36e5)),'SUMMARY:'+tx(s.role+' · '+e.title),'DESCRIPTION:'+tx((S.teams[e.teamId]?.name||'')+(e.dress?' · Dress code: '+e.dress:'')+' · '+APP_URL),'BEGIN:VALARM','TRIGGER:-PT3H','ACTION:DISPLAY','DESCRIPTION:'+tx(e.title),'END:VALARM','END:VEVENT']}),'END:VCALENDAR'].join('\r\n');
  dl('servir-minhas-escalas.ics',ics,'text/calendar');toast(evs.length+' escala(s) exportada(s). Abra o arquivo para adicionar à agenda.')},

};
function addToSet(evId,songId){const p=me();evUpd(evId,e=>{if((e.setlist||[]).includes(songId))return;e.setlist=[...(e.setlist||[]),songId];if(p)e.addedBy={...(e.addedBy||{}),[songId]:p.id}});log('setlist',{ev:evId,song:songId});const p2=me();if(p2)sysMsg(evId,`${first(p2.name)} adicionou ${S.songs[songId]?.title||'uma música'} ao setlist.`)}
function readCr(){return [...dlg.querySelectorAll('.crow')].map(r=>({t:r.querySelector('[data-cr=t]').value,txt:r.querySelector('[data-cr=txt]').value}))}
document.addEventListener('click',ev=>{if(navigator.vibrate&&ev.target.closest('.btn.p,.fab,.tc,.seg2 button'))navigator.vibrate(6);

 const a=ev.target.closest('a[data-log]');if(a){log(a.dataset.log,{ev:a.dataset.ev||null,pid:a.dataset.pid||null,song:a.dataset.song||null,kind:a.dataset.kind||null});return}
 const b=ev.target.closest('[data-act]');if(!b)return;const f=A[b.dataset.act];if(f){ev.preventDefault();f(b.dataset,b)}});
document.addEventListener('change',ev=>{const t=ev.target;
 if(t.dataset.ch==='slot'){const e=clone(S.events[t.dataset.ev]);const s=e.slots[+t.dataset.i];s.pid=t.value||null;s.st=t.value?'pend':null;s.okAt=null;s.sub=!!(t.value&&(s.declined||[]).length);put('events',e);if(t.value){log('assign',{ev:e.id,pid:t.value});const c=conflict(t.value,e);if(c)toast(`${pname(t.value)} também está em ${c.title} nesse horário.`)}}
 if(t.id==='fTeam'){ui.team=t.value;render()}if(t.id==='fOpen'){ui.open=t.checked;render()}if(t.id==='fPast'){ui.past=t.checked;render()}if(t.id==='fDays'){ui.days=+t.value;render()}
});
document.addEventListener('input',ev=>{const id=ev.target.id;if(id==='q'){ui.q=ev.target.value;render()}if(id==='sq'){ui.sq=ev.target.value;render()}if(id==='msg')draft=ev.target.value});
document.addEventListener('submit',async ev=>{ev.preventDefault();const f=ev.target;const g=id=>f.querySelector('#'+id);
 const say=t=>{authMsg=t;const m=document.getElementById('aMsg')||document.getElementById('chMsg');if(m)m.textContent=t};
 if(f.id==='authF'){const em=g('aEmail').value.trim();const b=f.querySelector('.btn.p');b.disabled=true;
  if(authMode==='login'){say('Entrando…');const {error}=await sb.auth.signInWithPassword({email:em,password:g('aPass').value});if(error)say(/invalid login/i.test(error.message)?'E-mail ou senha incorretos.':/not confirmed/i.test(error.message)?'Confirme seu e-mail pelo link que enviamos e tente de novo.':error.message);else say('')}
  else if(authMode==='signup'){say('Criando conta…');const pw=g('aPass').value;const r=await fnCall({action:'signup',email:em,password:pw,name:g('aName').value.trim()});if(r.error)say(r.error);else{say('Conta criada! Entrando…');const {error}=await sb.auth.signInWithPassword({email:em,password:pw});say(error?error.message:'')}}
  else{const {error}=await sb.auth.resetPasswordForEmail(em,{redirectTo:APP_URL});say(error?(/rate limit/i.test(error.message)?'Muitos pedidos agora. Tente de novo mais tarde ou peça ao líder.':error.message):'Se esse e-mail tiver conta, chega um link para criar uma nova senha.')}
  b.disabled=false;return}
 if(f.id==='newPassF'){const {error}=await sb.auth.updateUser({password:g('np').value});if(error)return say(error.message);recovering=false;authMsg='';toast('Senha alterada.');boot();return}
 if(f.id==='joinF'){say('Entrando…');const {data,error}=await sb.rpc('join_church',{p_code:g('jCode').value.trim(),p_display:acctName()});if(error)return say(/inválido/i.test(error.message)?'Código de convite inválido. Confira com o líder.':sbErr(error));history.replaceState(null,'',location.pathname+location.hash);authMsg='';myChurches=null;await loadMyChurches();enterChurch({...data,role:'member'});location.hash='minha';return}
 if(f.id==='newChF'){const {data,error}=await sb.rpc('create_church',{p_name:g('chName').value.trim(),p_display:acctName()});if(error)return say(sbErr(error));authMsg='';myChurches=null;await loadMyChurches();enterChurch({...data,role:'leader'});return}
 if(f.id==='pwF'){const {error}=await sb.auth.updateUser({password:g('myPw').value});if(error)return toast(/different|same/i.test(error.message)?'Use uma senha diferente da atual.':error.message);f.reset();toast('Senha alterada.');return}
 if(f.id==='nameF'){const n=g('myName').value.trim();if(!n)return;await sb.auth.updateUser({data:{name:n}});await sb.from('members').update({name:n}).match({church_id:church.id,user_id:myUid});loadMembers();toast('Nome salvo.');return}
 if(f.id==='chatF'){const p=me();const t=draft.trim();if(!t||!p)return;draft='';g('msg').value='';put('msgs',{id:uid(),ev:dlgState.id,by:p.id,text:t,ts:Date.now()});log('msg',{ev:dlgState.id})}
 if(f.id==='evF'){const st=dlgState;if(st.id){const e={...S.events[st.id],title:g('eTitle').value.trim(),teamId:g('eTeam').value,date:g('eDate').value,time:g('eTime').value,notes:g('eNotes').value};put('events',e);A.openEv({id:e.id})}
  else{let e=newEvent(g('eTeam').value,g('eTitle').value.trim(),g('eDate').value,g('eTime').value,g('eNotes').value);S.events[e.id]=e;if(g('eAuto').checked)e=autofill(e).e;put('events',e);A.openEv({id:e.id})}}
 if(f.id==='genF'){const tid=g('gTeam').value,wd=+g('gWd').value,n=Math.min(26,Math.max(1,+g('gN').value||4));let d=pd(g('gStart').value);while(d.getDay()!==wd)d.setDate(d.getDate()+1);let c=0,dup=0;
  const prev=events().filter(x=>x.teamId===tid&&(x.crono||[]).length).pop();
  for(let i=0;i<n;i++){const ds=ymd(d);if(L('events').some(x=>x.teamId===tid&&x.date===ds&&x.time===g('gTime').value)){dup++}else{let e=newEvent(tid,g('gTitle').value.trim(),ds,g('gTime').value);e.dress=g('gDress').value.trim();if(g('gCr').checked&&prev)e.crono=clone(prev.crono);S.events[e.id]=e;if(g('gAuto').checked)e=autofill(e).e;put('events',e);c++}d.setDate(d.getDate()+7)}
  closeDlg();log('assign',{n:c});toast(`${c} escala${c===1?'':'s'} criada${c===1?'':'s'}${dup?` · ${dup} já existia${dup>1?'m':''}`:''}.`);if(location.hash!=='#escalas')location.hash='escalas'}
 if(f.id==='pF'){const st=dlgState;const o=st.id?{...S.people[st.id]}:{id:uid(),unavail:[]};o.name=g('pName').value.trim();o.phone=g('pPhone').value.trim();o.bday=g('pBday').value;o.teams=[...f.querySelectorAll('[name=pt]:checked')].map(x=>x.value);o.roles=[...new Set([...f.querySelectorAll('[name=pr]:checked')].map(x=>x.value))];put('people',o);closeDlg();toast(st.id?'Salvo.':o.name+' adicionado.')}
 if(f.id==='tF'){const st=dlgState;const o=st.id?{...S.teams[st.id]}:{id:uid()};o.name=g('tName').value.trim();o.roles=g('tRoles').value.split(',').map(x=>x.trim()).filter(Boolean);o.wd=+g('tWd').value;o.time=g('tTime').value;o.music=g('tMusic').checked;o.color=f.querySelector('[name=tc]:checked')?.value||COLORS[0];
  o.instr={};g('tInstr').value.split('\n').forEach(l=>{const i=l.indexOf(':');if(i>0)o.instr[l.slice(0,i).trim()]=l.slice(i+1).trim()});delete o.sample;put('teams',o);closeDlg();toast(st.id?'Ministério salvo.':'Ministério criado. Agora adicione pessoas.')}
 if(f.id==='sF'){const st=dlgState;const o=st.id?{...S.songs[st.id]}:{id:uid()};o.title=g('sTitle').value.trim();o.artist=g('sArtist').value.trim();o.key=g('sKey').value.trim();o.bpm=g('sBpm').value;o.spotify=safeUrl(g('sSp').value.trim());o.youtube=safeUrl(g('sYt').value.trim());o.cifra=safeUrl(g('sCi').value.trim());o.tags=g('sTags').value.trim();o.dur=g('sDur').value;o.cover=g('sCover').value;o.album=g('sAlb').value;if(!o.cover&&o.album){const tw=L('songs').find(x=>x.album===o.album&&x.cover);if(tw)o.cover=tw.cover}put('songs',o);if(o.cover&&o.album)L('songs').forEach(x=>{if(x.id!==o.id&&x.album===o.album&&!x.cover)put('songs',{...x,cover:o.cover},true)});
  const back=st.back;closeDlg();if(back){addToSet(back.id,o.id);A.openEv({id:back.id,tab:'set'})}toast(st.id?'Música salva.':'Música adicionada.')}
});
async function setCover(file){const msg=dlg.querySelector('#cvMsg');if(!file||!/^image\//.test(file.type)){if(msg)msg.textContent='Isso não é uma imagem.';return}
 if(msg)msg.textContent='Enviando capa…';
 try{const url=URL.createObjectURL(file);const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});const n=Math.min(img.width,img.height),c=document.createElement('canvas');c.width=c.height=Math.min(500,n);c.getContext('2d').drawImage(img,(img.width-n)/2,(img.height-n)/2,n,n,0,0,c.width,c.height);URL.revokeObjectURL(url);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));const path=church.id+'/'+uid()+'.jpg';const {error}=await sb.storage.from('covers').upload(path,blob,{contentType:'image/jpeg'});if(error)throw error;
  const pub=sb.storage.from('covers').getPublicUrl(path).data.publicUrl;const h=dlg.querySelector('#sCover');if(h){h.value=pub;dlg.querySelector('#cvPrev').innerHTML=cover({cover:pub});if(msg)msg.textContent='Capa pronta. Salve a música.'}log('cover',{})}
 catch(e){if(msg)msg.textContent=sbErr(e)||'Não foi possível enviar a capa.'}}
function dl(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
async function linkMeta(){const g=id=>dlg.querySelector('#'+id);if(!g('sF'.replace('sF','sTitle')))return;const sp=safeUrl(g('sSp').value.trim()),yt=safeUrl(g('sYt').value.trim());const msg=g('cvMsg');
 g('cvPrev').innerHTML=cover({title:g('sTitle').value,cover:g('sCover').value,youtube:yt});
 const j=await oembed(sp||yt);if(!j){if(msg)msg.textContent=yt&&ytId(yt)?'Capa puxada do YouTube.':(sp||yt)?'Não consegui ler esse link. Confira se está completo.':'';return}
 if(!g('sTitle').value.trim()&&j.title){let t=j.title;let a='';if(!sp&&/ - /.test(t)){[a,t]=t.split(' - ',2).map(x=>x.trim());if(/official|oficial|clipe|ao vivo|\(/i.test(a)&&!/\(/.test(t)){const z=a;a=t;t=z}}g('sTitle').value=t.replace(/\s*\((Official|Clipe Oficial|Video Oficial)[^)]*\)/i,'');if(a&&!g('sArtist').value.trim())g('sArtist').value=a}
 if(!g('sArtist').value.trim()&&j.author_name&&!sp)g('sArtist').value=String(j.author_name).replace(/ - Topic$/,'');
 if(!safeUrl(g('sCover').value)&&sp&&safeUrl(j.thumbnail_url)){g('sCover').value=j.thumbnail_url}
 g('cvPrev').innerHTML=cover({title:g('sTitle').value,cover:g('sCover').value,youtube:yt});if(msg)msg.textContent=sp?'Capa e nome puxados do Spotify.':'Capa puxada do YouTube.'}
document.addEventListener('change',ev=>{if(ev.target.id==='sSp'||ev.target.id==='sYt')linkMeta()});
document.addEventListener('paste',ev=>{if(ev.target.id==='sSp'||ev.target.id==='sYt')setTimeout(linkMeta,50)});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;renderSoon()});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
document.addEventListener('change',ev=>{if(ev.target.id==='sFile'&&ev.target.files[0])setCover(ev.target.files[0])});
document.addEventListener('paste',ev=>{if(ev.target.id!=='sPaste')return;ev.preventDefault();const it=[...(ev.clipboardData?.items||[])].find(i=>i.type.startsWith('image/'));if(it)setCover(it.getAsFile());else{const m=dlg.querySelector('#cvMsg');if(m)m.textContent='A área de transferência não tem imagem. Copie a imagem da capa (toque e segure nela) e cole aqui.'}});
document.addEventListener('beforeinput',ev=>{if(ev.target.id==='sPaste'&&ev.inputType!=='insertFromPaste')ev.preventDefault()});
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});

/* ---------- sample ---------- */
function seed(){
 const T=[['Louvor','#7048e8',['Vocal','Vocal','Violão','Baixo','Teclado','Bateria','Som'],0,'19:00',true],['Recepção','#ff5a3c',['Porta','Boas-vindas','Estacionamento'],0,'18:30'],['Kids','#0c8599',['Professor','Auxiliar'],0,'19:00'],['Mídia','#3b5bdb',['Projeção','Transmissão','Fotos'],0,'19:00']].map(([name,color,roles,wd,time,music])=>({id:uid(),name,color,roles,wd,time,music:!!music,sample:true,instr:{}}));
 T[0].instr={'Baixo':'Chegar 1h30 antes para a passagem de som. Levar o próprio cabo.','Som':'Ligar a mesa às 17h e testar os retornos com a banda.','Vocal':'Ensaio de vozes no sábado às 16h. Repertório no setlist.'};
 T[1].instr={'Porta':'Abrir as portas 30 min antes e cumprimentar cada pessoa.','Estacionamento':'Colete refletivo na sala da recepção.'};
 const N=[['Ana Souza',[0],['Vocal']],['Bruno Lima',[0],['Violão','Vocal']],['Carla Mendes',[0,2],['Teclado','Professor']],['Daniel Rocha',[0],['Bateria']],['Elisa Prado',[0],['Vocal']],['Felipe Nunes',[0,3],['Som','Transmissão']],['Gabriela Reis',[1],[]],['Henrique Alves',[1],['Estacionamento','Porta']],['Isabela Costa',[1,2],['Boas-vindas','Auxiliar']],['João Pedro',[3],['Projeção','Fotos']],['Karina Melo',[2],['Professor','Auxiliar']],['Lucas Teixeira',[3,0],['Transmissão','Som','Baixo']],['Marina Duarte',[1],[]],['Natan Freitas',[0],['Bateria','Violão','Baixo']],['Olívia Ramos',[2,1],['Auxiliar','Porta']],['Paulo Viana',[3],['Fotos','Projeção']]];
 const mo=new Date().getMonth()+1;const P=N.map(([name,ti,roles],i)=>({id:uid(),name,phone:`(11) 95555-01${pad(i)}`,teams:ti.map(x=>T[x].id),roles,unavail:[],bday:`199${i%10}-${pad(i%4===0?mo:((mo+i)%12)+1)}-${pad(3+i)}`}));
 const SG=[['Emaús','MORADA','G'],['Eu Navegarei','Gabriela Rocha','A'],['Lugar Secreto','Gabriela Rocha','E'],['Ousado Amor','Isaías Saad','B'],['Bondade de Deus','Isaías Saad','G'],['Raridade','Anderson Freire','D'],['Aquieta Minh\'alma','Ministério Zoe','C'],['Me Atraiu','Gabriela Rocha','F'],['A Casa É Sua','Casa Worship','A'],['Tua Graça Me Basta','Toque no Altar','D']].map(([title,artist,key])=>({id:uid(),title,artist,key,bpm:'',spotify:'',youtube:'',cifra:'',tags:''}));
 let d=pd(today());while(d.getDay()!==0)d.setDate(d.getDate()+1);const sun0=ymd(d);
 P[0].unavail=[addDays(sun0,7)];P[4].unavail=[sun0];
 T.forEach(t=>S.teams[t.id]=t);P.forEach(p=>S.people[p.id]=p);SG.forEach(s=>S.songs[s.id]=s);
 const evs=[];const pick=[[0,1,3,5],[0,2,4,6],[1,3,7,8],[0,5,9,2],[3,1,6,4],[0,7,2,8],[5,0,9,1],[2,3,4,0],[1,6,8,0],[4,5,7,3],[0,2,3,1]];
 const cr=[{t:'17:30',txt:'Passagem de som'},{t:'18:30',txt:'Oração com a equipe'},{t:'19:00',txt:'Início do culto'},{t:'20:30',txt:'Encerramento e desmontagem'}];
 for(let w=-6;w<5;w++){const ds=addDays(sun0,w*7);
  for(const t of T){let e=newEvent(t.id,t.name==='Louvor'?'Culto de domingo':'Culto de domingo · '+t.name,ds,t.time);e.crono=t.music?clone(cr):[];e.dress=t.music?'Preto básico':'';if(t.music)e.setlist=pick[w+6].map(i=>SG[i].id);S.events[e.id]=e;e=autofill(e).e;S.events[e.id]=e;evs.push(e)}
  let q=newEvent(T[0].id,'Culto de oração',addDays(ds,3),'20:00');q.slots=q.slots.slice(0,3);q.setlist=pick[(w+8)%11].slice(0,2).map(i=>SG[i].id);S.events[q.id]=q;q=autofill(q).e;S.events[q.id]=q;evs.push(q)}
 evs.forEach((e,i)=>{const past=isPast(e);e.slots.forEach((s,j)=>{if(!s.pid)return;if(past?(i+j)%9!==0:(i+j)%3!==0){s.st='ok';s.okAt=evTs(e)-((i*7+j*13)%120+6)*36e5}});
  if(past){e.done=(i%9)!==4;if(e.done){e.attend={};e.slots.forEach((s,j)=>{if(s.pid)e.attend[s.pid]=(i+j)%11!==0})}
   if(i%5===1&&e.slots[0]?.pid){const s=e.slots[0];const c=candidates(e,{...s,declined:[s.pid]})[0];if(c){s.declined=[s.pid];s.pid=c.p.id;s.sub=true;if(e.attend){e.attend[c.p.id]=true}}}}});
 const e0=evs.find(e=>!isPast(e)&&e.teamId===T[0].id);if(e0&&e0.slots[1]?.pid){const s=e0.slots[1];s.declined=[s.pid];s.note=first(pname(s.pid))+' não pode';s.pid=null;s.st=null;s.okAt=null}
 T.forEach(t=>put('teams',t,true));P.forEach(p=>put('people',p,true));SG.forEach(s=>put('songs',s,true));evs.forEach(e=>put('events',e,true));
 for(let w=1;w<=6;w++){const wk=addDays(monday(today()),-7*w);P.slice(0,11).forEach((p,i)=>{if((i+w)%3)put('mood',{id:p.id+'_'+wk,pid:p.id,week:wk,v:[4,5,4,3,5,4,2,4,5,3,4][(i+w)%11],ts:pd(wk).getTime()+864e5},true)})}
 if(e0){const a=e0.slots.find(s=>s.pid);if(a)put('msgs',{id:uid(),ev:e0.id,by:a.pid,text:'Repertório no setlist! Ensaio sábado às 16h.',ts:Date.now()-3600e3},true)}
 render();toast('Exemplo carregado.');
}

connect();
}