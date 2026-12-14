(() => {
'use strict';
const $ = s => document.querySelector(s);
const HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const ls = {
  get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
};
const P = {
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
  cam:'<path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
  qr:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v.01M14 20h3M20 17v4"/>',
  cols:'<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 4h4v16h-4z"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  sort:'<path d="M8 4v16M4 16l4 4 4-4M16 20V4M12 8l4-4 4 4"/>',
  wa:'<path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.5z"/><path d="M9 9.5c.5 2.5 2.5 4.5 5.5 5.5l1.2-1.4-2-1-.9.7c-.8-.4-1.6-1.2-2-2l.7-.9-1-2z"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  form:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  ver:'<path d="M12 3l2.4 1.8 3 .1.9 2.8 2.4 1.8-.9 2.9.9 2.9-2.4 1.8-.9 2.8-3 .1L12 21l-2.4-1.8-3-.1-.9-2.8-2.4-1.8.9-2.9-.9-2.9 2.4-1.8.9-2.8 3-.1z"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/>'
};
const ic = n => `<svg viewBox="0 0 24 24">${P[n]}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const p2 = n => String(n).padStart(2,'0');
const dstr = d => `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const nowTs = () => { const d=new Date(); return `${dstr(d)} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; };
const dayOf = ds => HARI[new Date(ds+'T00:00:00').getDay()];
const up = s => String(s||'').trim().toUpperCase();

const S = { loc:null, atur:[], db:[], baseLog:[], mode:'scan', date:dstr(new Date()), kelas:'', sess:null,
  sort:{k:'nama',d:1}, facing:ls.get('nf_facing','environment'), stream:null, scanning:false, busy:false };

/* ---------- data ---------- */
async function getJSON(u){ const r = await fetch(u,{cache:'no-store'}); if(!r.ok) throw new Error(u); return r.json(); }
async function loadData(){
  [S.atur,S.db,S.baseLog] = await Promise.all([getJSON('data/atur.json'),getJSON('data/db.json'),getJSON('data/log.json').catch(()=>[])]);
}
const localLog = () => ls.get('nf_log',[]);
const allLog = () => S.baseLog.concat(localLog()).filter(l => up(l.kodeLokasi)===S.loc);
const students = () => S.db.filter(s => up(s.kodeLokasi)===S.loc);
const aturLoc = () => S.atur.filter(a => up(a.kodeLokasi)===S.loc || up(a.kodeLokasiCaption)===S.loc);
function schedule(ds){ // kelas -> waktuMulai untuk tanggal tsb
  const h = dayOf(ds).toLowerCase(), m = {};
  aturLoc().forEach(a => {
    if(!a.kelas || !a.jadwalKBM) return;
    if(a.jadwalKBM.split(',').map(x=>x.trim().toLowerCase()).includes(h)) m[a.kelas] = a.waktuMulai || '';
  });
  return m;
}
const hadirLog = ds => allLog().filter(l => up(l.keterangan)==='HADIR' && l.timestamp.slice(0,10)===ds);
const izinLog = (ds,id) => allLog().filter(l => ['IZIN','SAKIT'].includes(up(l.keterangan)) && l.timestamp.slice(0,10)===ds && l.idNF===id).pop();
function belumList(ds){
  const sc = schedule(ds), ok = new Set(hadirLog(ds).map(l=>l.idNF));
  return students().filter(s => s.kelas in sc && !ok.has(s.idNF));
}
function addLog(s, ket, catatan='', status=''){
  const ts = nowTs();
  const e = { timestamp:ts, kodeLokasi:S.loc, idNF:s.idNF, namaLengkap:s.namaLengkap, kelas:s.kelas, keterangan:ket,
    tepatWaktuTerlambat:status, catatan, idUniq:`${s.idNF}_${ts.slice(0,10)}_${ket}` };
  const l = localLog(); l.push(e); ls.set('nf_log', l); return e;
}

/* ---------- WhatsApp ---------- */
const waNum = n => { let d=String(n||'').replace(/\D/g,''); if(d.startsWith('0')) d='62'+d.slice(1); else if(d.startsWith('8')) d='62'+d; return d; };
function caption(s, ket, extra={}){
  const ds = S.date && S.mode!=='scan' ? S.date : dstr(new Date()), hari = dayOf(dstr(new Date()));
  const rows = aturLoc().filter(a => a.caption && /ortu|ibu|ayah/i.test(a.status||'') && up(a.keterangan)===ket);
  const r = rows.find(a => (a.hari||'').toLowerCase()===hari.toLowerCase()) || rows.find(a => !a.hari);
  let t = r ? r.caption : (ket==='HADIR' ? 'Assalamu\'alaikum, {nama} ({kelas}) sudah hadir pukul {jam}.' : 'Assalamu\'alaikum, {nama} ({kelas}) belum hadir hari ini. Mohon konfirmasinya.');
  const v = { nama:s.namaLengkap, panggilan:s.namaPanggilan||s.namaLengkap, kelas:s.kelas, hari, tanggal:dstr(new Date()), jam:'', status:'', ...extra };
  return t.replace(/\{(\w+)\}/g, (_,k) => v[k] ?? '');
}
const waKey = (ds,id,who,ket) => `${ds}|${id}|${who}|${ket}`;
const waDone = (ds,id,who,ket) => ls.get('nf_wa',[]).includes(waKey(ds,id,who,ket));
function sendWA(s, who, ket, extra){
  const num = waNum(who==='siswa' ? s.waSiswa : s.waIbu);
  if(!num){ alert('Nomor WhatsApp belum tersedia.'); return; }
  const w = ls.get('nf_wa',[]), k = waKey(dstr(new Date()),s.idNF,who,ket);
  if(!w.includes(k)){ w.push(k); ls.set('nf_wa',w); }
  window.open(`https://wa.me/${num}?text=${encodeURIComponent(caption(s,ket,extra))}`,'_blank');
  if(S.mode!=='scan') renderList();
}

/* ---------- kamera & scan ---------- */
async function startCam(){
  stopCam(); $('#camMsg').hidden = true;
  try{
    if(!navigator.mediaDevices?.getUserMedia) throw new Error('Kamera memerlukan HTTPS (GitHub Pages sudah HTTPS).');
    S.stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:S.facing},width:{ideal:1280},height:{ideal:1280}},audio:false});
    const v = $('#video'); v.srcObject = S.stream; await v.play();
    S.scanning = true; loop();
  }catch(e){
    $('#camMsgTxt').textContent = 'Kamera tidak dapat dibuka. Izinkan akses kamera lalu coba lagi.';
    $('#camMsg').hidden = false;
  }
}
function stopCam(){ S.scanning=false; if(S.stream){ S.stream.getTracks().forEach(t=>t.stop()); S.stream=null; } }
const cv = document.createElement('canvas'), cx = cv.getContext('2d',{willReadFrequently:true});
function loop(){
  if(!S.scanning) return;
  const v = $('#video');
  if(!S.busy && v.videoWidth){
    const side = Math.min(v.videoWidth,v.videoHeight), N = 480;
    cv.width = cv.height = N;
    cx.drawImage(v,(v.videoWidth-side)/2,(v.videoHeight-side)/2,side,side,0,0,N,N);
    const r = window.jsQR && jsQR(cx.getImageData(0,0,N,N).data,N,N,{inversionAttempts:'dontInvert'});
    if(r && r.data){ S.busy = true; beep(); handleScan(r.data); }
  }
  setTimeout(()=>requestAnimationFrame(loop),90);
}
let actx;
function beep(){
  try{
    actx = actx || new (window.AudioContext||window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type='sine'; o.frequency.value=1000; g.gain.value=.25; o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime+.14);
  }catch(e){}
  navigator.vibrate && navigator.vibrate(60);
}
function handleScan(text){
  const id = text.split(' - ')[0].trim();
  const s = students().find(x => up(x.idNF)===up(id));
  if(!s) return modal(`<div class="big"><div class="ic bad">${ic('x')}</div><div><h2>QR tidak dikenali</h2><div class="meta">${esc(text.slice(0,60))}</div></div></div>
    <p class="meta">Siswa tidak ada pada lokasi ${esc(S.loc)}.</p><button class="btn primary wide" data-act="again">Scan Lagi</button>`);
  const today = dstr(new Date());
  const prev = hadirLog(today).find(l => l.idNF===s.idNF);
  let e = prev;
  if(!e){
    const sc = schedule(today)[s.kelas], t = nowTs().slice(11,16);
    const st = sc ? (t <= sc ? 'Tepat Waktu' : 'Terlambat') : 'Tepat Waktu';
    e = addLog(s,'HADIR','',st); updatePill();
  }
  modal(`<div class="big"><div class="ic">${ic('check')}</div><div><h2>${esc(s.namaLengkap)}</h2>
    <div class="meta">${esc(s.kelas)} · ${esc(e.timestamp.slice(11,16))} · ${esc(e.tepatWaktuTerlambat)}${prev?' · sudah tercatat':''}</div></div></div>
    <div class="two"><button class="btn green" data-act="send">${ic('wa')}Kirim Kehadiran</button><button class="btn" data-act="again">Scan Lagi</button></div>`,
    { send:()=>sendWA(s,'ibu','HADIR',{jam:e.timestamp.slice(11,16),status:e.tepatWaktuTerlambat}) });
}

/* ---------- modal ---------- */
function modal(html, acts={}, closable=false){
  const m = $('#modal'); m.hidden = false;
  m.innerHTML = `<div class="sheet">${closable?`<button class="ib sm x" data-act="close">${ic('x')}</button>`:''}${html}</div>`;
  m.onclick = ev => {
    const a = ev.target.closest('[data-act]')?.dataset.act;
    if(a==='again'||a==='close') return closeModal();
    if(a && acts[a]) acts[a](ev);
  };
}
function closeModal(){ $('#modal').hidden = true; $('#modal').innerHTML=''; S.busy=false; }

/* ---------- UI utama ---------- */
function updatePill(){
  const t = dstr(new Date());
  $('#nHadir').textContent = new Set(hadirLog(t).map(l=>l.idNF)).size;
  $('#nBelum').textContent = belumList(t).length;
}
function setMode(m){
  S.mode = m; S.kelas=''; S.sess=null;
  $('#viewScan').hidden = m!=='scan'; $('#viewList').hidden = m==='scan';
  $('#tabScan').classList.toggle('act', m==='scan');
  document.querySelectorAll('#seg button').forEach(b => b.classList.toggle('on', b.dataset.m===m));
  $('#viewList').classList.toggle('belum', m==='belum');
  if(m==='scan') startCam(); else { stopCam(); renderList(); }
}
const cmp = (a,b) => String(a).localeCompare(String(b),'id',{numeric:true});
function renderList(){
  const hadirMode = S.mode==='hadir', ds = S.date, today = dstr(new Date());
  const sc = schedule(ds);
  let items;
  if(hadirMode){
    const seen = new Set(), by = {}; students().forEach(s=>by[s.idNF]=s);
    items = hadirLog(ds).filter(l=>!seen.has(l.idNF)&&seen.add(l.idNF)).map(l=>({s:by[l.idNF]||{idNF:l.idNF,namaLengkap:l.namaLengkap,kelas:l.kelas},l}));
  } else items = belumList(ds).map(s=>({s}));
  const kelasAll = [...new Set(students().map(s=>s.kelas))].sort(cmp);
  const sessions = [...new Set(Object.values(sc).filter(Boolean))].sort();
  // rekap per kelas
  const rec = {}; items.forEach(i => rec[i.s.kelas]=(rec[i.s.kelas]||0)+1);
  $('#recap').innerHTML = (Object.keys(rec).length ? Object.keys(rec).sort(cmp).map(k =>
    `<button class="chip ${S.kelas===k?'on':''}" data-k="${esc(k)}">${ic('cols')}${esc(k)} <b>${rec[k]}</b></button>`).join('')
    : `<span class="dlabel">${ic('cols')}</span>`);
  // filter
  $('#filters').innerHTML = `<label class="ib dt" title="Tanggal">${ic('cal')}<input type="date" id="dateIn" value="${ds}"></label>
    <span class="dlabel">${ds===today?'Hari ini':ds}</span>
    <select id="kelasSel"><option value="">Semua kelas</option>${kelasAll.map(k=>`<option ${k===S.kelas?'selected':''}>${esc(k)}</option>`).join('')}</select>
    ${hadirMode?'':sessions.map((t,i)=>`<button class="chip ${S.sess===t?'on':''}" data-t="${t}" title="Jam ke-${i+1}">${ic('clock')}${i+1}</button>`).join('')}`;
  if(S.kelas) items = items.filter(i=>i.s.kelas===S.kelas);
  if(!hadirMode && S.sess) items = items.filter(i=>sc[i.s.kelas]===S.sess);
  const {k,d} = S.sort;
  items.sort((a,b)=> d*(k==='kelas' ? cmp(a.s.kelas,b.s.kelas)||cmp(a.s.namaLengkap,b.s.namaLengkap) : cmp(a.s.namaLengkap,b.s.namaLengkap)));
  const sb = (key,label) => `<button data-sort="${key}">${label}${ic('sort')}</button>`;
  const sessInfo = !hadirMode && sessions.length ? `<div class="dlabel" style="padding:4px 0">${sessions.map((t,i)=>`Jam ${i+1}: ${t}`).join(' · ')}</div>` : '';
  let h = sessInfo + (hadirMode
    ? `<div class="grid g-h head"><span>WA IBU</span>${sb('nama','Nama')}${sb('kelas','Kelas')}</div>`
    : `<div class="grid g-b head"><span>WA IBU</span><span>WA SISWA</span>${sb('nama','Nama')}${sb('kelas','Kelas')}<span>Form</span></div>`);
  if(!items.length) h += `<div class="empty">${hadirMode?'Belum ada siswa yang hadir.':'Semua siswa sudah hadir.'}</div>`;
  items.forEach(({s,l}) => {
    const wa = (who,ket) => { const done = waDone(today,s.idNF,who,ket);
      return `<button class="ib sm wa ${done?'done':''}" data-wa="${who}" data-id="${esc(s.idNF)}" data-ket="${ket}">${ic(done?'check':'wa')}</button>`; };
    if(hadirMode){
      const late = l.tepatWaktuTerlambat==='Terlambat';
      h += `<div class="grid g-h">${wa('ibu','HADIR')}<div class="nm">${esc(s.namaLengkap)}<small>${ic('clock').replace('<svg','<svg style="width:12px;height:12px;vertical-align:-2px"')} ${esc(l.timestamp.slice(11,16))}<span class="tag ${late?'late':'ok'}">${esc(l.tepatWaktuTerlambat||'Tepat Waktu')}</span></small></div><span class="kls">${esc(s.kelas)}</span></div>`;
    } else {
      const z = izinLog(ds,s.idNF);
      h += `<div class="grid g-b">${wa('ibu','KONFIRMASI')}${wa('siswa','KONFIRMASI')}<div class="nm">${esc(s.namaLengkap)}</div><span class="kls">${esc(s.kelas)}</span>
        <button class="ib sm ${z?'on':''}" data-form="${esc(s.idNF)}">${ic(z?'ver':'form')}</button></div>`;
    }
  });
  $('#rows').innerHTML = h;
}
function formModal(s){
  const ds = S.date;
  modal(`<div class="toggle" id="izTg"><button class="on" data-v="IZIN">Izin</button><button data-v="SAKIT">Sakit</button></div>
    <h2>${esc(s.namaLengkap)}</h2><div class="meta">${esc(s.kelas)} · ${ds}</div>
    <input class="field" id="alasan" placeholder="Alasan / keterangan">
    <button class="btn primary wide" data-act="submit">Submit</button>`,
    { submit:()=>{
      const v = document.querySelector('#izTg .on').dataset.v;
      addLog(s, v, $('#alasan').value.trim(), ''); closeModal(); updatePill(); renderList();
    }}, true);
  $('#izTg').onclick = e => { const b=e.target.closest('button'); if(!b) return;
    $('#izTg').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); };
}

/* ---------- init ---------- */
function setTheme(t){ document.documentElement.dataset.theme=t; ls.set('nf_theme',t); $('#themeBtn').innerHTML = ic(t==='dark'?'sun':'moon'); }
function exportLog(){
  const data = JSON.stringify(S.baseLog.concat(localLog()),null,2);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data],{type:'application/json'}));
  a.download='log.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
async function enter(){
  $('#login').hidden = true; $('#app').hidden = false;
  try{ await loadData(); }catch(e){ alert('Gagal memuat data/*.json. Jalankan lewat server (bukan file://).'); }
  updatePill(); setMode('scan');
}
function init(){
  $('#logoIcon').innerHTML = ic('qr'); $('#tabScan').innerHTML = ic('qr')+'Scan'; $('#camBtn').innerHTML = ic('cam');
  setTheme(ls.get('nf_theme', matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'));
  $('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
  $('#camFront').checked = S.facing==='user';
  $('#camBtn').onclick = e => { e.stopPropagation(); $('#camPop').hidden = !$('#camPop').hidden; };
  document.addEventListener('click', e => { if(!e.target.closest('.pop-wrap')) $('#camPop').hidden = true; });
  $('#camSave').onclick = () => { S.facing = $('#camFront').checked?'user':'environment'; ls.set('nf_facing',S.facing); $('#camPop').hidden=true; if(S.mode==='scan') startCam(); };
  $('#exportBtn').onclick = exportLog;
  $('#logoutBtn').onclick = () => { if(confirm('Keluar dari lokasi ini?')){ localStorage.removeItem('nf_loc'); stopCam(); location.reload(); } };
  $('#camRetry').onclick = startCam;
  $('#tabScan').onclick = () => setMode('scan');
  $('#seg').onclick = e => { const b=e.target.closest('button'); if(b) setMode(b.dataset.m); };
  $('#viewList').addEventListener('click', e => {
    const k = e.target.closest('[data-k]'), t = e.target.closest('[data-t]'), so = e.target.closest('[data-sort]'),
          wa = e.target.closest('[data-wa]'), f = e.target.closest('[data-form]');
    if(k){ S.kelas = S.kelas===k.dataset.k?'':k.dataset.k; renderList(); }
    else if(t){ S.sess = S.sess===t.dataset.t?null:t.dataset.t; renderList(); }
    else if(so){ const key=so.dataset.sort; S.sort = {k:key, d:S.sort.k===key?-S.sort.d:1}; renderList(); }
    else if(wa){ const s = students().find(x=>x.idNF===wa.dataset.id); if(s) sendWA(s,wa.dataset.wa,wa.dataset.ket); }
    else if(f){ const s = students().find(x=>x.idNF===f.dataset.form); if(!s) return;
      const z = izinLog(S.date,s.idNF);
      if(z) modal(`<div class="big"><div class="ic">${ic('ver')}</div><div><h2>${esc(z.keterangan)}</h2><div class="meta">${esc(s.namaLengkap)} · ${esc(s.kelas)}</div></div></div>
        <p>${esc(z.catatan||'Tanpa keterangan')}</p><p class="meta" style="margin-top:8px">Dicatat ${esc(z.timestamp)}</p>`, {}, true);
      else formModal(s); }
  });
  $('#viewList').addEventListener('change', e => {
    if(e.target.id==='dateIn'){ S.date = e.target.value || dstr(new Date()); S.kelas=''; S.sess=null; renderList(); }
    if(e.target.id==='kelasSel'){ S.kelas = e.target.value; renderList(); }
  });
  $('#loginBtn').onclick = async () => {
    const code = up($('#locInput').value); if(!code) return;
    try{ await loadData(); }catch(e){ $('#loginErr').textContent='Gagal memuat data. Buka lewat GitHub Pages atau server lokal.'; $('#loginErr').hidden=false; return; }
    if(!S.atur.concat(S.db).some(x=>up(x.kodeLokasi)===code)){ $('#loginErr').textContent='Kode lokasi tidak ditemukan.'; $('#loginErr').hidden=false; return; }
    S.loc = code; ls.set('nf_loc',code); enter();
  };
  $('#locInput').addEventListener('keydown', e => { if(e.key==='Enter') $('#loginBtn').click(); });
  const saved = ls.get('nf_loc',null);
  if(saved){ S.loc = saved; enter(); } else $('#login').hidden = false;
  document.addEventListener('visibilitychange', () => { if(!document.hidden && S.mode==='scan' && !$('#app').hidden && !S.stream) startCam(); });
  if('serviceWorker' in navigator) {} // statis murni, tanpa service worker
}
init();
})();
