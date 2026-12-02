// 家人共用庫存（Firebase）＋ Google 門牌定位。設定值放在 config.js。
(function(){
const CFG=window.APP_CONFIG||{};
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const loadScript=src=>new Promise((ok,bad)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=bad;document.head.appendChild(s);});

/* ---------- Google 門牌定位 ---------- */
if(CFG.googleMapsKey){
  let ready=null;
  const load=()=>ready||(ready=new Promise((ok,bad)=>{window.__gmReady=ok;
    loadScript('https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(CFG.googleMapsKey)+'&language=zh-TW&region=TW&loading=async&callback=__gmReady').catch(bad);}));
  window.__gGeocode=async(addr)=>{
    await load();
    const geocoder=new google.maps.Geocoder();
    const res=await geocoder.geocode({address:addr,region:'tw'});
    const r=res&&res.results&&res.results[0]; if(!r) return null;
    const exact=r.types.some(t=>['street_address','premise','subpremise'].includes(t));
    return {c:[r.geometry.location.lat(),r.geometry.location.lng()],exact};
  };
}

/* ---------- 家人共用庫存 ---------- */
const FKEY='family.code';
const FIXED=CFG.familyCode||''; // 寫在 config.js：全家自動共用，不用輸入代碼
let code=FIXED;if(!code){try{code=localStorage.getItem(FKEY)||'';}catch(e){}}
let fs=null,status='off',remote={},remoteMeta=null,unsub=[];
const enabled=!!(CFG.firebase&&CFG.firebase.projectId);
const V='10.12.2';

function card(){
  const el=$('#syncCard'); if(!el||!enabled) return;
  const txt={off:'還沒加入家庭，庫存只存在這支手機。',connecting:'連線中…',on:'已和家人同步',offline:'目前沒有網路，改動會在連上網路後自動同步',error:'同步失敗，請稍後再試'}[status];
  if(FIXED){el.innerHTML=`<div class="tile" style="grid-template-columns:1fr"><span><b>家人共用</b><span>${esc(txt)}</span></span></div>`;return;}
  el.innerHTML=`<button class="tile" id="syncOpen" style="width:100%;grid-template-columns:1fr auto"><span><b>家人共用</b><span>${esc(txt)}${code?`・家庭代碼 ${esc(code)}`:''}</span></span><span class="go">›</span></button>`;
  $('#syncOpen').onclick=openSheet;
}
function sheet(html){$('#sheetHost').innerHTML=`<div class="scrim" id="scrim2"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;
  $('#scrim2').addEventListener('click',e=>{if(e.target.id==='scrim2')close();});}
const close=()=>{$('#sheetHost').innerHTML='';};
function newCode(){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';const r=crypto.getRandomValues(new Uint32Array(12));r.forEach((x,i)=>{s+=a[x%a.length];if(i===3||i===7)s+='-';});return s;}
function openSheet(){
  sheet(`<h2>家人共用庫存</h2>
  ${code?`<p style="margin:0">這支手機已加入家庭，代碼是：</p><div class="notice" style="justify-content:space-between"><b style="font-family:var(--mono);font-size:1.15rem;letter-spacing:.05em">${esc(code)}</b><button class="btn" id="cp" style="flex:none">複製</button></div>
    <span class="hint">把這組代碼傳給家人，他們在自己手機的這個畫面輸入，就會看到同一份庫存。路線規劃不會同步，每個人用自己的。</span>
    <div class="actions"><button class="btn danger" id="leave">這支手機退出家庭</button><button class="btn primary" id="cx">完成</button></div>`
  :`<p style="margin:0">全家用同一組「家庭代碼」，就會看到同一份庫存，任何人改數量，大家手機上都會更新。</p>
    <div class="field"><label for="jc">家人給你的代碼</label><input id="jc" placeholder="例如 K7QM-2XPA-9TDE" autocapitalize="characters" autocomplete="off"></div>
    <span class="hint">加入後會顯示家人的庫存，這支手機原本的庫存會被取代。</span><div class="actions"><button class="btn primary" id="join">加入</button></div>
    <div class="hint" style="text-align:center">還沒有人建立過？</div>
    <div class="actions"><button class="btn" id="mk">建立新的家庭代碼（第一次由一個人建立）</button></div>`}`);
  if(code){$('#cx').onclick=close;
    $('#cp').onclick=()=>{navigator.clipboard.writeText(code).then(()=>window.__inv.toast('已複製代碼'),()=>window.__inv.toast('請長按代碼自行複製'));};
    $('#leave').onclick=()=>{setCode('');close();window.__inv.toast('已退出，庫存回到只存在這支手機');};}
  else{$('#join').onclick=()=>{const raw=$('#jc').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(raw.length!==12){window.__inv.toast('代碼是 12 個英文字和數字，請再確認');return;}setCode(raw.match(/.{4}/g).join('-'),false);close();};
    $('#mk').onclick=()=>{setCode(newCode(),true);openSheet();};}
}
function setCode(c,isNew){code=c;try{c?localStorage.setItem(FKEY,c):localStorage.removeItem(FKEY);}catch(e){}
  unsub.forEach(f=>f());unsub=[];remote={};remoteMeta=null;status='off';card();
  if(c)connect(isNew);}

let fsReady=null;
function ensureFs(){return fsReady||(fsReady=(async()=>{
  if(!window.firebase){await loadScript(`https://www.gstatic.com/firebasejs/${V}/firebase-app-compat.js`);await loadScript(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore-compat.js`);}
  if(!fs){firebase.initializeApp(CFG.firebase);fs=firebase.firestore();try{await fs.enablePersistence({synchronizeTabs:true});}catch(e){}}
})().catch(e=>{fsReady=null;throw e;}));}
async function connect(isNew){
  status='connecting';card();
  try{
    await ensureFs();
  }catch(e){status=navigator.onLine?'error':'offline';card();return;}
  const fam=fs.collection('families').doc(code);
  let first=true;
  unsub.push(fam.collection('items').onSnapshot(snap=>{
    remote={};snap.forEach(d=>remote[d.id]=d.data());
    const inv=window.__inv,db=inv.getDb();
    if(first){first=false;
      // 第一次連上：雲端是空的 → 把這支手機的庫存（範例除外）上傳
      if(!snap.size){const mine=db.items.filter(i=>!i.sample);inv.apply(mine,null);push(inv.getDb());status='on';card();return;}
    }
    inv.apply(Object.entries(remote).map(([id,v])=>({...v,id})).sort((a,b)=>a.name.localeCompare(b.name,'zh-Hant')),remoteMeta);
    status=snap.metadata.fromCache&&!navigator.onLine?'offline':'on';card();
  },err=>{status='error';card();}));
  unsub.push(fam.collection('meta').doc('main').onSnapshot(d=>{if(d.exists){remoteMeta=d.data();const db=window.__inv.getDb();window.__inv.apply(db.items,remoteMeta);}}));
}
function clean(it){const o={...it};delete o.id;delete o.sample;Object.keys(o).forEach(k=>o[k]===undefined&&delete o[k]);return o;}
function push(db){
  if(!fs||!code) return;
  const fam=fs.collection('families').doc(code),batch=fs.batch();let n=0;
  const ids=new Set();
  db.items.forEach(it=>{if(it.sample)return;ids.add(it.id);const v=clean(it);if(JSON.stringify(v)!==JSON.stringify(remote[it.id])){batch.set(fam.collection('items').doc(it.id),v);remote[it.id]=v;n++;}});
  Object.keys(remote).forEach(id=>{if(!ids.has(id)){batch.delete(fam.collection('items').doc(id));delete remote[id];n++;}});
  const meta={cats:db.cats||[],learn:db.learn||{}};
  if(JSON.stringify(meta)!==JSON.stringify(remoteMeta)){batch.set(fam.collection('meta').doc('main'),meta);remoteMeta=meta;n++;}
  if(n)batch.commit().catch(()=>{status='error';card();});
}
if(enabled){
  window.__sync={push};
  window.addEventListener('online',()=>{if(code&&status!=='connecting'){status='on';card();}});
  window.addEventListener('offline',()=>{if(code){status='offline';card();}});
  card(); if(code) connect(false);
}

/* ---------- 中午 12 點提醒（Web Push） ---------- */
const PUB=CFG.vapidPublicKey;
const lc=$('#lunchCard');
const pushOK='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const isIOS=/iPhone|iPad|iPod/.test(navigator.userAgent);
const standalone=window.navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const b64=s=>{const p='='.repeat((4-s.length%4)%4);const r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)));};
async function hashId(t){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return 'sub_'+[...new Uint8Array(h)].slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('');}
async function currentSub(){try{const reg=await navigator.serviceWorker.ready;return await reg.pushManager.getSubscription();}catch(e){return null;}}
async function lunchCard(){
  if(!lc||!PUB||!enabled||!code) return;
  const tile=(txt,btn)=>`<div class="tile" style="grid-template-columns:1fr auto"><span><b>中午 12 點提醒</b><span>${txt}</span></span>${btn||''}</div>`;
  if(!pushOK){lc.innerHTML=tile(isIOS&&!standalone?'要先把 App 加入主畫面，從主畫面打開後才能開啟提醒。':'這支手機的瀏覽器不支援通知。');return;}
  const sub=Notification.permission==='granted'?await currentSub():null;
  if(sub){lc.innerHTML=tile('已開啟：每天中午會收到「辛苦了！要記得準時吃飯喔」','<button class="btn" id="lunchOff" style="flex:none;padding:8px 12px">關閉</button>');
    $('#lunchOff').onclick=async()=>{try{const id=await hashId(sub.endpoint);await sub.unsubscribe();await ensureFs();await fs.collection('families').doc(code).collection('meta').doc(id).delete();window.__inv.toast('已關閉中午提醒');}catch(e){window.__inv.toast('關閉失敗，請再試一次');}lunchCard();};
    return;}
  if(Notification.permission==='denied'){lc.innerHTML=tile('通知被關掉了。請到 iPhone「設定」→「通知」→「工作助手」打開允許通知。');return;}
  lc.innerHTML=tile('每天中午提醒你吃飯','<button class="btn primary" id="lunchOn" style="flex:none;padding:8px 12px">開啟</button>');
  $('#lunchOn').onclick=async()=>{
    try{
      const perm=await Notification.requestPermission();
      if(perm!=='granted'){window.__inv.toast('沒有允許通知，所以無法提醒');lunchCard();return;}
      const reg=await navigator.serviceWorker.ready;
      const s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(PUB)});
      await ensureFs();
      await fs.collection('families').doc(code).collection('meta').doc(await hashId(s.endpoint)).set({type:'push',sub:JSON.stringify(s.toJSON()),at:Date.now(),device:navigator.userAgent.slice(0,120)});
      reg.showNotification('工作助手',{body:'中午提醒已開啟，每天 12 點見！',icon:'icons/icon-192.png'});
      window.__inv.toast('已開啟中午提醒');
    }catch(e){window.__inv.toast('開啟失敗：'+(e&&e.message||e));}
    lunchCard();
  };
}
lunchCard();
})();
