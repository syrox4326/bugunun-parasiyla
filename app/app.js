// Bugünün Parasıyla · ofis uygulaması
// Veri: Supabase (giriş zorunlu). config.js boşsa ve bilgisayarda (localhost) açıldıysa deneme modu.
import { createOffice, ROOMS3D, roomOf } from './ofis3d.js';

const ROOMS=[
{g:'1 · Yönetim Merkezi'},{id:'ofis3d',n:'3D Ofis'},{id:'dashboard',n:'Dashboard'},{id:'gorevler',n:'Görev Yönetimi'},{id:'ekip',n:'Ekip ve Organizasyon'},
{g:'2 · İçerik Üretim'},{id:'takvim',n:'İçerik Takvimi'},{id:'studyo',n:'İçerik Stüdyosu'},{id:'tasarim',n:'Video ve Görsel Tasarım'},{id:'onay',n:'Onay Merkezi'},
{g:'3 · Araştırma ve Strateji'},{id:'arastirma',n:'Araştırma Merkezi'},{id:'rakip',n:'Rakip Analiz Merkezi'},{id:'strateji',n:'Strateji Odası'},
{g:'4 · Analiz ve Yönetim'},{id:'performans',n:'Performans Analizi'},{id:'sistem',n:'Sistem ve Otomasyon'}];
const DEPTS=[{id:'yonetim',n:'Yönetim Merkezi',room:'gorevler'},{id:'icerik',n:'İçerik Üretim Departmanı',room:'studyo'},{id:'arastirma',n:'Araştırma ve Strateji Departmanı',room:'arastirma'},{id:'analiz',n:'Analiz ve Yönetim Departmanı',room:'performans'}];
const STAGES=[['fikir','Fikir'],['senaryo','Senaryo'],['tasarim','Tasarım'],['onay','Onayda'],['planli','Planlandı'],['yayinda','Yayında'],['ertelendi','Ertelendi']];
const STAGE=Object.fromEntries(STAGES);
const ST={calisiyor:'Çalışıyor',bosta:'Boşta',bekliyor:'Bekliyor',hata:'Hata'};
const TS={bekliyor:'Bekleyen',devam:'Devam eden',tamam:'Tamamlanan'};
const PR={yuksek:'Yüksek',orta:'Orta',dusuk:'Düşük'};
const JS={bekliyor:'Sırada',calisiyor:'Çalışıyor',tamam:'Bitti',hata:'Hata'};
const COLS=['agents','tasks','contents','research','competitors','metrics','automations','logs','assets','jobs'];
const S={agents:[],tasks:[],contents:[],research:[],competitors:[],metrics:[],automations:[],logs:[],assets:[],jobs:[],strategy:null};
let route='ofis3d',resTab='hepsi',calMonth=null,office=null;
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fmtD=s=>{if(!s)return '';const p=String(s).slice(0,10).split('-');return p.length===3?p[2]+'.'+p[1]+'.'+p[0]:esc(s)};
const fmtT=s=>{if(!s)return '';const d=new Date(s);return isNaN(d)?esc(s):d.toLocaleString('tr-TR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})};
const agent=id=>S.agents.find(a=>a.id===id);
const who=id=>id==='kerem'?'Kerem Bey':(agent(id)?.name||id||'Atanmadı');
const ini=n=>String(n||'?').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
const mcls=m=>/opus/i.test(m)?'opus':/haiku/i.test(m)?'haiku':/sonnet/i.test(m)?'sonnet':'';
const av=a=>`<span class="av" aria-hidden="true">${esc(ini(a.name))}<i class="st-${esc(a.status||'bosta')}"></i></span>`;
const fmtN=n=>n==null||n===''?'–':Number(n).toLocaleString('tr-TR');
const empty=t=>`<div class="empty">${t}</div>`;
const newId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const setLive=(color,text)=>{$('#liveDot').style.background=color;$('#liveTxt').textContent=text};

// ================= VERİ KATMANI =================
// R: {koleksiyon:{kimlik:veri}}  →  S: ekranda kullanılan diziler
const R={};
function rebuild(){for(const k of COLS)S[k]=Object.entries(R[k]||{}).map(([id,v])=>({id,...v}));
S.agents.sort((a,b)=>(a.order||99)-(b.order||99));S.logs.sort((a,b)=>String(b.time).localeCompare(String(a.time)));S.logs=S.logs.slice(0,80);
S.jobs.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));S.strategy=(R.meta||{}).strategy||null;render()}
const put=(k,id,v)=>{(R[k]||={})[id]=v};

const AYAR=window.OFIS_AYAR||{};
const LOCAL=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||location.protocol==='file:';
let backend=null;

const supa={sb:null,
async start(){this.sb=window.supabase.createClient(AYAR.supabaseUrl,AYAR.supabaseAnonKey,{auth:{persistSession:true}});
const {data:{session}}=await this.sb.auth.getSession();if(!session)return showLogin();await this.open()},
async login(email,pass){const {error}=await this.sb.auth.signInWithPassword({email,password:pass});if(error)throw error;await this.open()},
async open(){hideLogin();$('#logout').hidden=false;setLive('#9AA59F','Veri alınıyor…');
const {data,error}=await this.sb.from('ofis_kayitlari').select('koleksiyon,kimlik,veri').range(0,9999);
if(error){setLive('var(--bad)','Veriye erişilemedi');$('#main').innerHTML=empty('Veriye erişilemedi: '+esc(error.message));return}
if(!data.length){setLive('var(--warn)','Ofis boş');banner('Giriş başarılı ama ofis boş görünüyor. Ya ilk veri henüz yüklenmedi (bilgisayarda: node araclar/ofis.mjs yukle) ya da hesabınız henüz "ofis sahibi" yapılmadı (REHBER/1-veritabani-kurulumu.md, 5. adım).')}
for(const r of data)put(r.koleksiyon,r.kimlik,r.veri);rebuild();
this.sb.channel('ofis').on('postgres_changes',{event:'*',schema:'public',table:'ofis_kayitlari'},p=>{
if(p.eventType==='DELETE'){const o=p.old||{};if(R[o.koleksiyon])delete R[o.koleksiyon][o.kimlik]}else{const n=p.new;put(n.koleksiyon,n.kimlik,n.veri)}rebuild()})
.subscribe(st=>{if(st==='SUBSCRIBED')setLive('#5CC08B','Canlı');else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT')setLive('var(--bad)','Bağlantı koptu, yeniden deneniyor');else if(st==='CLOSED')setLive('#9AA59F','Bağlantı kapalı')})},
async save(k,id,v){put(k,id,v);rebuild();const {error}=await this.sb.from('ofis_kayitlari').upsert({koleksiyon:k,kimlik:id,veri:v,guncellendi:new Date().toISOString()});if(error)setLive('var(--bad)','Kaydedilemedi: '+error.message)},
async logout(){await this.sb.auth.signOut();location.reload()}};

const demo={KEY:'bp-ofis-deneme',
async start(){banner('Deneme modu: veritabanı henüz bağlanmadı. Yaptığınız değişiklikler yalnızca bu tarayıcıda durur. Kurulum için REHBER klasörüne bakın.');
let d=null;try{d=JSON.parse(localStorage.getItem(this.KEY)||'null')}catch(e){}
if(!d){try{const j=await (await fetch('../veriler/ofis-verileri.json')).json();d={};for(const k of COLS)d[k]=j[k]&&!Array.isArray(j[k])?j[k]:{};d.meta={strategy:j.strategy||null}}catch(e){d={}}}
Object.assign(R,d);rebuild();setLive('var(--warn)','Deneme modu')},
async save(k,id,v){put(k,id,v);rebuild();try{localStorage.setItem(this.KEY,JSON.stringify(R))}catch(e){}},logout(){}};

async function save(k,id,v){if(!backend)return;await backend.save(k,id,v)}
async function update(k,id,part){const old=(R[k]||{})[id]||{};await save(k,id,{...old,...part,updatedAt:new Date().toISOString()})}
async function log(text){await save('logs',newId('l'),{time:new Date().toISOString(),agent:'kerem',text,level:'bilgi'})}
function banner(t){const b=$('#banner');b.textContent=t;b.classList.add('on')}

function showLogin(){$('#login').classList.add('on');setLive('#9AA59F','Giriş bekleniyor');setTimeout(()=>$('#lEmail')?.focus(),50)}
function hideLogin(){$('#login').classList.remove('on')}
function showSetupNeeded(){$('#login').classList.add('on');$('#loginSub').textContent='Ofis henüz bir veritabanına bağlanmadı. Kurulum bitince giriş ekranı burada açılacak.';$('#loginFields').hidden=true;setLive('var(--warn)','Kurulum bekleniyor')}

// ================= GÖRÜNÜMLER =================
const isUrgent=t=>t.status!=='tamam'&&(t.urgent||(t.due&&t.due<today()));
function navHtml(){const onay=S.contents.filter(c=>c.stage==='onay').length;const acil=S.tasks.filter(isUrgent).length;const busy=S.agents.filter(a=>a.status==='calisiyor').length;
return ROOMS.map(r=>r.g?`<div class="grp">${r.g}</div>`:`<a href="#${r.id}" class="${route===r.id?'on':''}">${r.n}${r.id==='onay'&&onay?`<span class="b">${onay}</span>`:''}${r.id==='gorevler'&&acil?`<span class="b">${acil}</span>`:''}${r.id==='ofis3d'&&busy?`<span class="b">${busy}</span>`:''}</a>`).join('')}

function render(){$('#nav').innerHTML=navHtml();
const is3d=route==='ofis3d';$('#v3d').classList.toggle('on',is3d);$('#main').hidden=is3d;
if(is3d){if(!office)office=createOffice($('#stage'),{onPickAgent:openAgent,onPickRoom:r=>{location.hash=r.go}});office.update(S);return}
const f=VIEWS[route]||VIEWS.dashboard;$('#main').innerHTML=f()}

const deskList=list=>list.length?`<div class="desks">${list.map(a=>`<span class="desk">${av(a)}${esc(a.name)}</span>`).join('')}</div>`:'<span class="note">Henüz kimse yok</span>';
const VIEWS={
dashboard(){const t=today();const tasksToday=S.tasks.filter(x=>x.status!=='tamam'&&x.due===t).length;
const ready=S.contents.filter(c=>c.stage==='planli').length;const prod=S.contents.filter(c=>['senaryo','tasarim'].includes(c.stage)).length;
const onay=S.contents.filter(c=>c.stage==='onay').length;const urgent=S.tasks.filter(isUrgent);
const boss=S.agents.filter(a=>roomOf(a)==='baskanlik');const working=S.agents.filter(a=>a.status==='calisiyor');
return `<h2>Günaydın Kerem Bey</h2><p class="sub">Ofisin şu anki durumu. Bir odaya dokunarak içeri girebilirsiniz.</p>
<div class="kpis"><div class="kpi"><b class="num">${tasksToday}</b><span>Bugünkü görev</span></div><div class="kpi"><b class="num">${ready}</b><span>Yayına hazır</span></div><div class="kpi"><b class="num">${prod}</b><span>Üretimde</span></div><div class="kpi"><b class="num">${onay}</b><span>Onayınızı bekleyen</span></div><div class="kpi"><b class="num" style="color:${urgent.length?'var(--bad)':'inherit'}">${urgent.length}</b><span>Acil müdahale</span></div></div>
<div class="floor" aria-label="Ofis kat planı">
<button class="room boss" data-go="ekip"><div class="rn"><span>Başkanlık Ofisi</span><span class="note" style="color:#C9D3CC">Ofis Başkanı</span></div>${deskList(boss)}</button>
${DEPTS.map(d=>{const list=S.agents.filter(a=>roomOf(a)===d.id);const busy=list.filter(a=>a.status==='calisiyor').length;return `<button class="room" data-go="${d.room}"><div class="rn"><span>${d.n}</span><span class="chip">${busy}/${list.length} çalışıyor</span></div>${deskList(list)}</button>`}).join('')}
</div>
<div class="grid g2" style="margin-top:14px">
<div class="card"><h3>Claude'un devam eden işleri</h3>${working.length?`<div class="list">${working.map(a=>`<div class="item row">${av(a)}<div><div class="t">${esc(a.name)}</div><div class="m">${esc(a.currentTask||'')}</div></div></div>`).join('')}</div>`:empty('Şu an çalışan agent yok. Zamanlanmış çalışma saatinde masalar dolacak.')}</div>
<div class="card"><h3>Acil müdahale gerektirenler</h3>${urgent.length?`<div class="list">${urgent.map(x=>`<div class="item"><div class="t">${esc(x.title)}</div><div class="m">${esc(who(x.owner))}${x.due?' · teslim '+fmtD(x.due):''}</div></div>`).join('')}</div>`:empty('Acil bir şey yok.')}</div>
<div class="card"><h3>Performans · son 7 ve 30 gün</h3>${perfSummary()}</div>
<div class="card"><h3>Son hareketler</h3>${S.logs.length?`<div class="list">${S.logs.slice(0,7).map(l=>`<div class="item"><div class="m">${fmtT(l.time)} · ${esc(who(l.agent))}</div><div>${esc(l.text)}</div></div>`).join('')}</div>`:empty('Henüz hareket yok.')}</div>
</div>`},
gorevler(){const owners=[['kerem','Kerem Bey'],...S.agents.map(a=>[a.id,a.name])];
const col=s=>{const l=S.tasks.filter(t=>(t.status||'bekliyor')===s).sort((a,b)=>({yuksek:0,orta:1,dusuk:2}[a.priority]??1)-({yuksek:0,orta:1,dusuk:2}[b.priority]??1)||String(a.due||'9').localeCompare(String(b.due||'9')));
return `<div class="col"><h3>${TS[s]} <span class="chip num">${l.length}</span></h3><div class="list">${l.length?l.map(t=>`<div class="item"><div class="t">${esc(t.title)}</div><div class="m">${esc(who(t.owner))}${t.due?' · '+fmtD(t.due):''}</div><div class="row" style="margin-top:6px"><span class="chip p-${esc(t.priority||'orta')}">${PR[t.priority]||'Orta'}</span>${isUrgent(t)?'<span class="chip p-yuksek">Acil</span>':''}</div>${t.note?`<div class="m" style="margin-top:6px">${esc(t.note)}</div>`:''}<div class="mv">${s!=='bekliyor'?`<button class="btn" data-mv="${esc(t.id)}" data-to="${s==='tamam'?'devam':'bekliyor'}">Geri al</button>`:''}${s!=='tamam'?`<button class="btn pri" data-mv="${esc(t.id)}" data-to="${s==='bekliyor'?'devam':'tamam'}">${s==='bekliyor'?'Başlat':'Tamamla'}</button>`:''}</div></div>`).join(''):empty('Boş')}</div></div>`};
return `<h2>Görev Yönetimi</h2><p class="sub">Okan Bey görevleri dağıtır; siz de buradan görev ekleyebilirsiniz.</p>
<form class="card form" id="taskForm" style="margin-bottom:14px"><div style="grid-column:1/-1"><label for="tTitle">Yeni görev</label><input id="tTitle" required placeholder="Ör. Asgari ücret videosunun rakamlarını doğrula"></div>
<div><label for="tOwner">Sorumlu</label><select id="tOwner">${owners.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select></div>
<div><label for="tPr">Öncelik</label><select id="tPr"><option value="yuksek">Yüksek</option><option value="orta" selected>Orta</option><option value="dusuk">Düşük</option></select></div>
<div><label for="tDue">Teslim tarihi</label><input id="tDue" type="date"></div><div><button class="btn pri" style="width:100%">Görev ekle</button></div></form>
<div class="kan">${col('bekliyor')}${col('devam')}${col('tamam')}</div>`},
ekip(){const by=p=>S.agents.filter(a=>a.reportsTo===p);const card=a=>`<button class="person" data-agent="${esc(a.id)}">${av(a)}<div><div class="who">${esc(a.name)}</div><div class="ttl">${esc(a.title)}</div><div class="row" style="gap:6px;margin-top:4px"><span class="model ${mcls(a.model)}">${esc(a.model)}</span><span class="chip">${ST[a.status]||'Boşta'}</span></div>${a.why?`<div class="note" style="margin-top:4px">${esc(a.why)}</div>`:''}</div></button>`;
const top=S.agents.filter(a=>!a.reportsTo);const second=top.flatMap(a=>by(a.id));
return `<h2>Ekip ve Organizasyon</h2><p class="sub">Kim kime bağlı, hangi modelle çalışıyor. Bir kişiye dokunarak işini görün ya da iş emri verin.</p>
${S.agents.length?`<div class="org"><div class="tier"><div class="person" style="background:var(--green);color:#F4EEE2;border-color:var(--green);cursor:default"><span class="av">KB</span><div><div class="who">Kerem Bey</div><div class="ttl" style="color:#C9D3CC">Kurucu ve Başkan</div></div></div></div>
<div class="tier">${top.map(card).join('')}</div><div class="tier">${second.map(card).join('')}</div>
${second.map(m=>{const t=by(m.id);return t.length?`<div class="card"><h3>${esc(m.name)} ekibi</h3><div class="tier" style="justify-content:flex-start">${t.map(card).join('')}</div></div>`:''}).join('')}</div>
<p class="note" style="margin-top:14px">Opus 5.5: karar, kalite ve strateji gerektiren işler. Sonnet 5.5: araştırma ve yazım. Haiku 5.5: hızlı, tekrarlanan rutin işler.</p>`:empty('Ekip bilgisi yükleniyor ya da henüz eklenmedi.')}`},
takvim(){if(!calMonth){const d=new Date();calMonth=[d.getFullYear(),d.getMonth()]}const [y,m]=calMonth;const first=new Date(y,m,1);const start=(first.getDay()+6)%7;const days=new Date(y,m+1,0).getDate();const t=today();
const cells=[];for(let i=0;i<42;i++){const d=new Date(y,m,i-start+1);const iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');const ev=S.contents.filter(c=>c.date===iso);cells.push(`<div class="d ${d.getMonth()!==m?'out':''} ${iso===t?'today':''}"><span class="num">${d.getDate()}</span>${ev.map(c=>`<span class="ev ${esc(c.stage)}" title="${esc(c.title)}">${esc(c.title)}</span>`).join('')}</div>`);if(i>=start+days-1&&i%7===6)break}
const wk=S.contents.filter(c=>c.date&&c.date>=t).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,10);
return `<h2>İçerik Takvimi</h2><p class="sub">Planlanan, yayınlanan ve ertelenen Reels paylaşımları.</p>
<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:10px"><button class="btn" data-cal="-1" aria-label="Önceki ay">‹</button><h3 style="margin:0">${first.toLocaleDateString('tr-TR',{month:'long',year:'numeric'})}</h3><button class="btn" data-cal="1" aria-label="Sonraki ay">›</button></div>
<div class="cal">${['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map(d=>`<div class="h">${d}</div>`).join('')}${cells.join('')}</div></div>
<div class="card" style="margin-top:14px"><h3>Yaklaşan paylaşımlar</h3>${wk.length?`<div class="list">${wk.map(c=>`<div class="item row" style="justify-content:space-between"><div><div class="t">${esc(c.title)}</div><div class="m">${fmtD(c.date)}${c.time?' · '+esc(c.time):''} · ${esc(c.pillar||'')}</div></div><span class="chip">${STAGE[c.stage]||esc(c.stage)}</span></div>`).join('')}</div>`:empty('Tarihi belirlenmiş paylaşım yok. Ece Hanım içerik planını hazırladığında burada görünecek.')}</div>`},
studyo(){const st=['fikir','senaryo','tasarim','onay'];return `<h2>İçerik Stüdyosu</h2><p class="sub">Fikirden onaya kadar her içerik burada üretilir. Ayrıntı için bir karta dokunun.</p>
<form class="card form" id="ideaForm" style="margin-bottom:14px"><div style="grid-column:span 2"><label for="iTitle">Yeni içerik fikri</label><input id="iTitle" required placeholder="Ör. 2000 yılında bir simit kaç liraydı?"></div><div><button class="btn gold" style="width:100%">Fikir havuzuna ekle</button></div></form>
<div class="kan">${st.map(s=>{const l=S.contents.filter(c=>c.stage===s);return `<div class="col"><h3>${STAGE[s]} <span class="chip num">${l.length}</span></h3><div class="list">${l.length?l.map(c=>`<button class="item" style="text-align:left;cursor:pointer;width:100%" data-open="${esc(c.id)}"><div class="t">${esc(c.title)}</div><div class="m">${esc(who(c.owner))}${c.pillar?' · '+esc(c.pillar):''}</div>${c.revisionNote?'<span class="chip p-orta" style="margin-top:6px">Revize istendi</span>':''}</button>`).join(''):empty('Boş')}</div></div>`}).join('')}</div>`},
tasarim(){const st=S.strategy||{};const brand=st.brand||{};const cols=brand.colors||[];const as=S.assets;
return `<h2>Video ve Görsel Tasarım</h2><p class="sub">Marka renkleri, yazı tipleri, kapak ve video şablonları.</p>
<div class="grid g2"><div class="card"><h3>Marka renkleri</h3>${cols.length?`<div class="grid g3" style="grid-template-columns:repeat(auto-fit,minmax(110px,1fr))">${cols.map(c=>`<div><div class="swatch" style="background:${/^#[0-9a-f]{3,8}$/i.test(c.hex)?c.hex:'#ccc'}"></div><div class="t" style="margin-top:6px">${esc(c.name)}</div><div class="note num">${esc(c.hex)}</div></div>`).join('')}</div>`:empty('Henüz tanımlı değil')}
<h3 style="margin-top:16px">Yazı tipleri</h3>${(brand.fonts||[]).length?`<div class="list">${brand.fonts.map(f=>`<div class="item"><div class="t">${esc(f.name)}</div><div class="m">${esc(f.use)}</div></div>`).join('')}</div>`:empty('Henüz tanımlı değil')}</div>
<div class="card"><h3>Tasarım dosyaları ve şablonlar</h3>${as.filter(a=>a.kind!=='kaynak').length?`<div class="list">${as.filter(a=>a.kind!=='kaynak').map(a=>`<div class="item"><div class="t">${/^https:\/\//.test(a.url)?`<a href="${esc(a.url)}">${esc(a.name)}</a>`:esc(a.name)}</div><div class="m">${esc(a.note||'')}</div></div>`).join('')}</div>`:empty('Dosya yok')}
<h3 style="margin-top:16px">Kullanılan görsel kaynakları</h3>${as.filter(a=>a.kind==='kaynak').length?`<div class="list">${as.filter(a=>a.kind==='kaynak').map(a=>`<div class="item"><div class="t">${esc(a.name)}</div><div class="m">${esc(a.note||'')}</div></div>`).join('')}</div>`:empty('Henüz kaynak kullanılmadı. Her görselin lisansı burada kayıt altına alınacak.')}</div></div>
<div class="card" style="margin-top:14px"><h3>Reels taslakları</h3>${S.contents.filter(c=>c.stage==='tasarim').length?`<div class="list">${S.contents.filter(c=>c.stage==='tasarim').map(c=>`<button class="item" style="text-align:left;width:100%;cursor:pointer" data-open="${esc(c.id)}"><div class="t">${esc(c.title)}</div><div class="m">${esc(c.designNote||'Tasarım aşamasında')}</div></button>`).join('')}</div>`:empty('Tasarım aşamasında içerik yok.')}</div>`},
onay(){const l=S.contents.filter(c=>c.stage==='onay');return `<h2>Onay Merkezi</h2><p class="sub">Zeynep Hanım'ın kalite kontrolünden geçen içerikler son onayınız için burada bekler. Onaylamadan hiçbir şey yayınlanmaz.</p>
${l.length?`<div class="list">${l.map(c=>`<div class="card row" style="align-items:flex-start;gap:16px"><div class="phone" aria-label="Kapak önizlemesi"><div class="hk"><span>${esc(c.coverTop||'')}</span><span>${esc(c.coverBottom||c.title)}</span></div></div>
<div style="flex:1 1 280px"><h3>${esc(c.title)}</h3><div class="note">${c.date?'Planlanan tarih '+fmtD(c.date)+' · ':''}${esc(c.pillar||'')}</div>
${c.hook?`<label style="margin-top:10px">Kanca</label><pre>${esc(c.hook)}</pre>`:''}${c.caption?`<label style="margin-top:10px">Açıklama</label><pre>${esc(c.caption)}</pre>`:''}${c.sources?`<label style="margin-top:10px">Kaynaklar</label><pre>${esc(c.sources)}</pre>`:''}
<div class="row" style="margin-top:12px"><button class="btn" data-open="${esc(c.id)}">Tam senaryo</button><button class="btn pri" data-approve="${esc(c.id)}">Onayla</button></div>
<label for="rev-${esc(c.id)}" style="margin-top:10px">Düzenleme talebi</label><textarea id="rev-${esc(c.id)}" rows="2" placeholder="Ör. Kancayı daha merak uyandırıcı yap"></textarea><button class="btn" style="margin-top:6px" data-revise="${esc(c.id)}">Revize iste</button></div></div>`).join('')}</div>`:empty('Onay bekleyen içerik yok.')}`},
arastirma(){const tabs=[['hepsi','Hepsi'],['trend','Trendler'],['viral','Viral Reels'],['nis','Niş'],['gundem','Güncel konular'],['fikir','Fikir havuzu']];const l=S.research.filter(r=>resTab==='hepsi'||r.type===resTab);
return `<h2>Araştırma Merkezi</h2><p class="sub">Ayşe Hanım ve Emre Bey'in bulguları.</p><div class="row" style="margin-bottom:12px">${tabs.map(t=>`<button class="btn ${resTab===t[0]?'pri':''}" data-rtab="${t[0]}">${t[1]}</button>`).join('')}</div>
${l.length?`<div class="grid g2">${l.map(r=>`<div class="card"><div class="row" style="justify-content:space-between"><span class="chip">${esc((tabs.find(t=>t[0]===r.type)||[,''])[1])}</span><span class="note">${fmtD(r.date)} · ${esc(who(r.by))}</span></div><h3 style="margin-top:8px">${esc(r.title)}</h3><div>${esc(r.note||'')}</div>${r.url&&/^https:\/\//.test(r.url)?`<a href="${esc(r.url)}">Kaynağa git</a>`:''}</div>`).join('')}</div>`:empty('Bu başlıkta henüz araştırma yok.')}`},
rakip(){const l=S.competitors;return `<h2>Rakip Analiz Merkezi</h2><p class="sub">Gizem Hanım'ın takip ettiği hesaplar.</p>
${l.length?`<div class="card scroll"><table><thead><tr><th>Hesap</th><th>Takipçi</th><th>Paylaşım sıklığı</th><th>Formatlar</th><th>En başarılı gönderi</th><th>Bizimle karşılaştırma</th></tr></thead><tbody>${l.map(c=>`<tr><td><b>${esc(c.handle)}</b><div class="note">${esc(c.note||'')}</div></td><td class="num">${fmtN(c.followers)}</td><td>${esc(c.freq||'–')}</td><td>${esc(c.formats||'–')}</td><td>${esc(c.best||'–')}</td><td>${esc(c.compare||'–')}</td></tr>`).join('')}</tbody></table></div>`:empty('Rakip listesi henüz oluşturulmadı.')}`},
strateji(){const s=S.strategy;if(!s)return `<h2>Strateji Odası</h2>${empty('Strateji belgesi henüz yazılmadı.')}`;
const sec=(t,b)=>`<div class="card"><h3>${t}</h3>${b}</div>`;const ul=a=>(a||[]).length?`<div class="list">${a.map(x=>`<div class="item">${typeof x==='string'?esc(x):`<div class="t">${esc(x.name)}</div><div class="m">${esc(x.desc||'')}</div>`}</div>`).join('')}</div>`:empty('Henüz yazılmadı');
return `<h2>Strateji Odası</h2><p class="sub">Murat Bey'in hesabın uzun vadeli planı.${s.updatedAt?' Son güncelleme '+fmtT(s.updatedAt)+'.':''}</p>
<div class="grid g2">${sec('Konsept',`<div>${esc(s.concept||'')}</div>`)}${sec('Hedef kitle profili',s.audience?`<div>${esc(s.audience)}</div>`:empty('Henüz yazılmadı'))}${sec('İçerik sütunları',ul(s.pillars))}${sec('Marka kimliği',`<div>${esc((s.brand||{}).voice||'')}</div>`)}${sec('Büyüme stratejisi',s.growth?`<div>${esc(s.growth)}</div>`:empty('Henüz yazılmadı'))}${sec('Aylık hedefler',ul(s.goals))}</div>`},
performans(){const m=[...S.metrics].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
return `<h2>Performans Analizi</h2><p class="sub">Yayınlanan içeriklerin gerçek sonuçları. Rakamlar yalnızca Instagram'dan gelir, tahmin edilmez.</p>
<div class="card" style="margin-bottom:14px">${perfSummary()}</div>
${m.length?`<div class="card scroll"><table><thead><tr><th>Gönderi</th><th>Tarih</th><th>Görüntülenme</th><th>Erişim</th><th>Ort. izlenme</th><th>Etkileşim</th><th>Kaydetme</th><th>Paylaşım</th><th>Yeni takipçi</th></tr></thead><tbody>${m.map(r=>`<tr><td>${esc(r.title)}</td><td>${fmtD(r.date)}</td><td class="num">${fmtN(r.views)}</td><td class="num">${fmtN(r.reach)}</td><td class="num">${r.avgWatch!=null?esc(r.avgWatch)+' sn':'–'}</td><td class="num">${r.engRate!=null?'%'+esc(r.engRate):'–'}</td><td class="num">${fmtN(r.saves)}</td><td class="num">${fmtN(r.shares)}</td><td class="num">${fmtN(r.follows)}</td></tr>`).join('')}</tbody></table></div>`:empty('Henüz veri yok. Instagram bağlantısı kurulup ilk video yayınlandığında Can Bey burayı dolduracak.')}`},
sistem(){const a=S.automations;const errs=S.logs.filter(l=>l.level==='hata');const ints=(S.strategy||{}).integrations||[];
return `<h2>Sistem ve Otomasyon Merkezi</h2><p class="sub">Tolga Bey'in sorumluluğundaki teknik altyapı.</p>
<div class="grid g2"><div class="card"><h3>Bağlantılar</h3>${ints.length?`<div class="list">${ints.map(i=>`<div class="item row" style="justify-content:space-between"><div><div class="t">${esc(i.name)}</div><div class="m">${esc(i.note||'')}</div></div><span class="chip" style="color:${i.ok?'var(--ok)':'var(--bad)'};border-color:currentColor">${i.ok?'Bağlı':'Bağlı değil'}</span></div>`).join('')}</div>`:empty('Bağlantı yok')}</div>
<div class="card"><h3>Hata kayıtları</h3>${errs.length?`<div class="list">${errs.slice(0,10).map(l=>`<div class="item"><div class="m">${fmtT(l.time)} · ${esc(who(l.agent))}</div><div>${esc(l.text)}</div></div>`).join('')}</div>`:empty('Hata yok.')}</div></div>
<div class="card scroll" style="margin-top:14px"><h3>İş emirleri</h3><p class="note" style="margin-top:-6px">Telefondan ya da buradan verilen işler. Bilgisayardaki iş emri dinleyicisi açıkken sırayla çalıştırılır.</p>${S.jobs.length?`<table><thead><tr><th>İş</th><th>Agent</th><th>Verildi</th><th>Durum</th><th>Sonuç</th></tr></thead><tbody>${S.jobs.slice(0,20).map(j=>`<tr><td>${esc(j.task)}</td><td>${esc(who(j.agent))}</td><td>${fmtT(j.createdAt)}</td><td><span class="chip">${JS[j.status]||esc(j.status)}</span></td><td class="note">${esc(j.result||'')}</td></tr>`).join('')}</tbody></table>`:empty('Henüz iş emri yok. 3D ofiste bir masaya dokunup iş emri verebilirsiniz.')}</div>
<div class="card scroll" style="margin-top:14px"><h3>Otomatik ve zamanlanmış görevler</h3>${a.length?`<table><thead><tr><th>Görev</th><th>Agent</th><th>Ne zaman</th><th>Durum</th><th>Son çalışma</th></tr></thead><tbody>${a.map(x=>`<tr><td><b>${esc(x.name)}</b><div class="note">${esc(x.note||'')}</div></td><td>${esc(who(x.agent))}</td><td>${esc(x.schedule||'')}</td><td><span class="chip" style="color:${x.status==='aktif'?'var(--ok)':'var(--warn)'};border-color:currentColor">${x.status==='aktif'?'Aktif':'Kurulmadı'}</span></td><td>${x.lastRun?fmtT(x.lastRun):'–'}</td></tr>`).join('')}</tbody></table>`:empty('Otomasyon yok')}</div>`}
};
function perfSummary(){if(!S.metrics.length)return empty('Instagram bağlı olmadığı için henüz performans verisi yok. Rakam uydurmuyoruz; bağlantı kurulunca gerçek veriler gelecek.');
const now=Date.now();const sum=(days,k)=>S.metrics.filter(r=>now-new Date(r.date)<=days*864e5).reduce((s,r)=>s+(Number(r[k])||0),0);
return `<div class="kpis" style="margin:0">${[['Görüntülenme · 7g',sum(7,'views')],['Görüntülenme · 30g',sum(30,'views')],['Yeni takipçi · 7g',sum(7,'follows')],['Yeni takipçi · 30g',sum(30,'follows')]].map(k=>`<div class="kpi"><b class="num">${fmtN(k[1])}</b><span>${k[0]}</span></div>`).join('')}</div>`}

// ================= ÇEKMECELER =================
function openDrawer(html,focusSel){$('#drawerBody').innerHTML=html;$('#drawer').classList.add('on');($('#drawerBody '+(focusSel||'[data-close]'))||$('#drawerBody [data-close]')).focus()}
function closeDrawer(){$('#drawer').classList.remove('on')}
function openContent(id){const c=S.contents.find(x=>x.id===id);if(!c)return;const f=(l,v)=>v?`<label style="margin-top:12px">${l}</label><pre>${esc(v)}</pre>`:'';
openDrawer(`<div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(c.title)}</h3><button class="btn" data-close aria-label="Kapat">Kapat</button></div><div class="note">${STAGE[c.stage]||''} · ${esc(who(c.owner))}${c.pillar?' · '+esc(c.pillar):''}</div>
${f('Düzenleme talebi',c.revisionNote)}${f('Kanca alternatifleri',c.hooks)}${f('Kanca',c.hook)}${f('Senaryo',c.script)}${f('Ekran yazıları',c.onscreen)}${f('Açıklama',c.caption)}${f('Hashtagler',c.hashtags)}${f('Kaynaklar ve hesaplama',c.sources)}${f('Tasarım notu',c.designNote)}${f('Revizyon geçmişi',c.history)}
${!c.hook&&!c.script?'<p class="note" style="margin-top:12px">Bu içerik henüz fikir aşamasında. Senaryo yazıldığında burada görünecek.</p>':''}`)}
function openAgent(id){const a=agent(id);if(!a)return;const tasks=S.tasks.filter(t=>t.owner===id&&t.status!=='tamam');const logs=S.logs.filter(l=>l.agent===id).slice(0,5);const jobs=S.jobs.filter(j=>j.agent===id).slice(0,5);
const boss=a.reportsTo?who(a.reportsTo):'Kerem Bey';
openDrawer(`<div class="row" style="justify-content:space-between"><div class="row">${av(a)}<div><h3 style="margin:0">${esc(a.name)}</h3><div class="note">${esc(a.title)} · bağlı: ${esc(boss)}</div></div></div><button class="btn" data-close aria-label="Kapat">Kapat</button></div>
<div class="row" style="margin-top:10px;gap:6px"><span class="model ${mcls(a.model)}">${esc(a.model)}</span><span class="chip">${ST[a.status]||'Boşta'}</span></div>
${a.status==='calisiyor'?`<label style="margin-top:12px">Şu an yaptığı iş</label><pre>${esc(a.currentTask||'Çalışıyor')}</pre>`:''}
${a.why?`<p class="note" style="margin-top:10px">${esc(a.why)}</p>`:''}
<label style="margin-top:12px">Açık görevleri</label>${tasks.length?`<div class="list">${tasks.map(t=>`<div class="item"><div class="t">${esc(t.title)}</div><div class="m">${TS[t.status]||''}${t.due?' · teslim '+fmtD(t.due):''}</div></div>`).join('')}</div>`:empty('Açık görevi yok.')}
${jobs.length?`<label style="margin-top:12px">Son iş emirleri</label><div class="list">${jobs.map(j=>`<div class="item"><div class="t">${esc(j.task)}</div><div class="m">${JS[j.status]||''} · ${fmtT(j.createdAt)}${j.result?' · '+esc(j.result):''}</div></div>`).join('')}</div>`:''}
${logs.length?`<label style="margin-top:12px">Son hareketleri</label><div class="list">${logs.map(l=>`<div class="item"><div class="m">${fmtT(l.time)}</div><div>${esc(l.text)}</div></div>`).join('')}</div>`:''}
<form id="jobForm" data-agent="${esc(id)}" style="margin-top:14px"><label for="jobTask">İş emri ver</label><textarea id="jobTask" rows="2" required placeholder="Ör. #01 videosu için asgari ücret rakamlarını resmi kaynaklardan bul"></textarea>
<button class="btn gold" style="margin-top:8px">${esc(a.name)} için sıraya ekle</button><p class="note">İş emri, bilgisayarınızdaki dinleyici açıkken çalışır. Ek ücret getirmez, kullanım limitinizden harcar.</p></form>`)}

// ================= OLAYLAR =================
document.addEventListener('click',async e=>{const t=e.target.closest('[data-go],[data-mv],[data-open],[data-close],[data-approve],[data-revise],[data-rtab],[data-cal],[data-agent]');if(!t){if(e.target.id==='drawer')closeDrawer();return}
if(t.matches('form'))return;
if(t.dataset.go){location.hash=t.dataset.go}
else if(t.dataset.agent){openAgent(t.dataset.agent)}
else if(t.dataset.mv){const task=S.tasks.find(x=>x.id===t.dataset.mv);await update('tasks',t.dataset.mv,{status:t.dataset.to});if(task)log(`"${task.title}" görevi: ${TS[t.dataset.to]}`)}
else if(t.dataset.open){openContent(t.dataset.open)}
else if(t.dataset.close!==undefined){closeDrawer()}
else if(t.dataset.approve){const c=S.contents.find(x=>x.id===t.dataset.approve);await update('contents',t.dataset.approve,{stage:'planli',approvedAt:new Date().toISOString(),approvedBy:'kerem',revisionNote:''});if(c)log(`"${c.title}" onaylandı`)}
else if(t.dataset.revise){const id=t.dataset.revise;const v=document.getElementById('rev-'+id).value.trim();if(!v){document.getElementById('rev-'+id).focus();return}const c=S.contents.find(x=>x.id===id);await update('contents',id,{stage:'senaryo',revisionNote:v,history:((c&&c.history)?c.history+'\n':'')+today()+' · Kerem Bey: '+v});if(c)log(`"${c.title}" için revize istendi`)}
else if(t.dataset.rtab){resTab=t.dataset.rtab;render()}
else if(t.dataset.cal){let [y,m]=calMonth;m+=Number(t.dataset.cal);if(m<0){m=11;y--}if(m>11){m=0;y++}calMonth=[y,m];render()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target;
if(f.id==='loginForm'){$('#loginErr').textContent='';try{await backend.login($('#lEmail').value.trim(),$('#lPass').value)}catch(err){$('#loginErr').textContent='Giriş yapılamadı. E-posta ya da şifre hatalı olabilir.'}return}
if(f.id==='taskForm'){const title=$('#tTitle').value.trim();if(!title)return;await save('tasks',newId('t'),{title,owner:$('#tOwner').value,priority:$('#tPr').value,due:$('#tDue').value||'',status:'bekliyor',createdAt:new Date().toISOString(),createdBy:'kerem'});log(`Yeni görev: "${title}"`)}
if(f.id==='ideaForm'){const title=$('#iTitle').value.trim();if(!title)return;await save('contents',newId('c'),{title,stage:'fikir',owner:'kerem',createdAt:new Date().toISOString()});log(`Fikir havuzuna eklendi: "${title}"`)}
if(f.id==='jobForm'){const task=$('#jobTask').value.trim();if(!task)return;const id=f.dataset.agent;await save('jobs',newId('j'),{agent:id,task,status:'bekliyor',createdAt:new Date().toISOString(),createdBy:'kerem'});log(`${who(id)} için iş emri: "${task}"`);closeDrawer()}});
$('#logout').addEventListener('click',()=>backend?.logout());
$('#reset3d').addEventListener('click',()=>office?.resetView());

function setRoute(){const h=location.hash.slice(1);route=h==='ofis3d'||VIEWS[h]?h:'ofis3d';render();window.scrollTo(0,0)}
window.addEventListener('hashchange',setRoute);setRoute();

// ================= BAŞLAT =================
(async()=>{
if(AYAR.supabaseUrl&&AYAR.supabaseAnonKey&&window.supabase){backend=supa;try{await supa.start()}catch(e){setLive('var(--bad)','Bağlantı hatası')}}
else if(LOCAL){backend=demo;await demo.start()}
else showSetupNeeded();
})();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
