// ===== Đồng bộ Supabase (tùy chọn). Chỉ gửi dữ liệu tới dự án Supabase CỦA BẠN sau khi bạn đăng nhập. =====
const SYNC_ST=['products','purchases','sales','ledger','journal','repairs','days','devices'];let syncing=false,tmSync;
function syncSoon(){if(!S.sb)return;clearTimeout(tmSync);tmSync=setTimeout(sbSync,3000)}
async function sbFetch(path,opt={},retry=true){const c=S.sb,r=await fetch(c.url+path,{...opt,headers:{apikey:c.key,Authorization:'Bearer '+c.token,'Content-Type':'application/json',...(opt.headers||{})}});
 if(r.status==401&&retry&&c.refresh){await sbRefresh();return sbFetch(path,opt,false)}
 if(!r.ok)throw new Error('Máy chủ báo lỗi '+r.status+': '+(await r.text()).slice(0,100));return r}
async function sbRefresh(){const c=S.sb,r=await fetch(c.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:c.key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:c.refresh})});if(!r.ok)throw new Error('Phiên đăng nhập hết hạn, hãy đăng nhập lại');const j=await r.json();c.token=j.access_token;c.refresh=j.refresh_token;await saveS()}
async function sbLogin(url,key,email,pw){url=url.trim().replace(/\/+$/,'');const r=await fetch(url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email,password:pw})});
 if(!r.ok)throw new Error('Sai email, mật khẩu, địa chỉ dự án hoặc khóa');const j=await r.json();S.sb={url,key:key.trim(),email,token:j.access_token,refresh:j.refresh_token,lastPull:0,lastPush:0};
 const m=await(await sbFetch('/rest/v1/members?select=shop_id,role,name&limit=1')).json();if(!m[0]){S.sb=null;throw new Error('Tài khoản chưa được thêm vào cửa hàng (xem bước 5 trong hướng dẫn)')}
 Object.assign(S.sb,{shop:m[0].shop_id,role:m[0].role,name:m[0].name||email});await saveS()}
async function recompute(h){const L=await h.all('ledger'),Rp=await h.all('repairs'),st={},rs={};L.forEach(x=>st[x.pid]=(st[x.pid]||0)+x.delta);Rp.forEach(r=>r.parts.filter(p=>p.state=='held').forEach(p=>rs[p.pid]=(rs[p.pid]||0)+p.qty));
 for(const p of await h.all('products')){const a=st[p.id]||0,b=rs[p.id]||0;if(p.stock!=a||p.reserved!=b){p.stock=a;p.reserved=b;h.raw('products',p)}}}
async function sbSync(){if(!S.sb||syncing)return;syncing=true;try{const c=S.sb;
 if(!S.deviceId){S.deviceId=crypto.randomUUID();await saveS()} const dev=await DB.get('devices',S.deviceId);if(!dev||Date.now()-dev.ts>300000){await DB.tx(['devices'],async h=>h.put('devices',{id:S.deviceId,name:S.profile?.device||'Điện thoại',person:ME(),ts:Date.now()}))}
 const pending=(await DB.all('outbox')).filter(x=>x.shop===c.shop).sort((a,b)=>a.ts-b.ts);
 for(const batch of pending){await sbFetch('/rest/v1/rpc/tt_commit',{method:'POST',body:JSON.stringify({batch_id:batch.id,rows:batch.rows})});await new Promise((resolve,reject)=>{const t=DB.db.transaction('outbox','readwrite');t.objectStore('outbox').delete(batch.id);t.oncomplete=resolve;t.onabort=reject})}
 // Full pull avoids sequence cursor races. Do not overwrite transactions created during sync.
 const got=[];for(let offset=0;;offset+=500){const r=await(await sbFetch(`/rest/v1/records?select=store,id,data,updated,seq&order=store.asc,id.asc&limit=500&offset=${offset}`)).json();got.push(...r);if(r.length<500)break}
 await DB.tx([...SYNC_ST,'outbox'],async h=>{if((await h.all('outbox')).some(x=>x.shop===c.shop))return;for(const g of got)if(SYNC_ST.includes(g.store))h.raw(g.store,g.data);await recompute(h)},true);
 c.pending=(await DB.all('outbox')).filter(x=>x.shop===c.shop).length;c.lastSync=Date.now();c.err='';await saveS();if(st.tab!='ban'&&$('#sheet').hidden)render()
 }catch(e){if(S.sb){S.sb.pending=(await DB.all('outbox')).filter(x=>x.shop===S.sb.shop).length;S.sb.err='Chưa xác nhận đồng bộ: '+e.message;await saveS()}}finally{syncing=false}}
const vSync=()=>{const c=S.sb;return `<h2>Đồng bộ Supabase</h2>`+(c?`<div class="card"><p class="ok">Đã đăng nhập · vai trò: ${c.role=='owner'?'Chủ cửa hàng':'Nhân viên'}${c.name?' · '+esc(c.name):''}</p><p class="note">Giao dịch chờ (lần kiểm tra gần nhất): ${c.pending||0}<br>Đồng bộ gần nhất: ${c.lastSync?dt(c.lastSync):'chưa'}${c.err?`<br><span class="bad">${esc(c.err)}</span>`:''}</p><br><button data-a="sbnow" style="width:100%;margin-bottom:8px">Đồng bộ ngay</button><button class="sec" data-a="sbout" style="width:100%">Đăng xuất đồng bộ</button></div>`:`<div class="card"><label>Địa chỉ dự án (Project URL)</label><input id="sb_u" placeholder="https://xxxx.supabase.co"><label>Khóa anon public</label><input id="sb_k"><label>Email</label><input id="sb_e" type="email"><label>Mật khẩu</label><input id="sb_p" type="password"><button data-a="sbin" style="width:100%">Đăng nhập và đồng bộ</button></div>`)+`<p class="card note">Ứng dụng tự đồng bộ sau mỗi giao dịch và mỗi 60 giây khi đang mở (không phải thời gian thực). Giao dịch lưu trên máy trước, máy chủ kiểm tra tồn kho khi đồng bộ. Nếu bị từ chối, dừng đồng bộ và báo chủ cửa hàng; không xóa giao dịch chờ.</p>`};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
 if(a=='sbin'){try{await sbLogin($('#sb_u').value,$('#sb_k').value.trim(),$('#sb_e').value.trim(),$('#sb_p').value);toast('Đang đồng bộ…');await sbSync();render()}catch(x){toast(x.message)}}
 else if(a=='sbnow'){toast('Đang đồng bộ…');await sbSync();toast(S.sb?.err||'Đã đồng bộ');render()}
 else if(a=='sbout'){if(confirm('Đăng xuất đồng bộ? Dữ liệu trên máy vẫn được giữ.')){S.sb=null;await saveS();render()}}});
setInterval(()=>{if(S.sb&&document.visibilityState=='visible')sbSync()},60000);setTimeout(()=>{if(S.sb)sbSync()},2500);

addEventListener('online',()=>sbSync());
