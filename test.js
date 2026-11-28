// Kiểm thử logic bằng IndexedDB giả lập (có hủy giao dịch/rollback) chạy mã nguồn thật: node test.js
const vm=require('vm'),fs=require('fs');
const clone=v=>JSON.parse(JSON.stringify(v));
function fakeIDB(){const data={};const db={objectStoreNames:{contains:n=>n in data},createObjectStore:n=>{data[n]=new Map()},
 transaction(stores){const names=[].concat(stores),snap={};names.forEach(n=>snap[n]=new Map([...data[n]].map(([k,v])=>[k,clone(v)])));const tx={pending:0,dead:false};
  const done=()=>setTimeout(()=>{if(tx.dead||tx.pending)return;tx.dead=true;tx.oncomplete&&tx.oncomplete()},0);
  const req=f=>{const r={};tx.pending++;Promise.resolve().then(()=>{if(tx.dead)return;r.result=f();tx.pending--;r.onsuccess&&r.onsuccess();done()});return r};
  tx.abort=()=>{if(tx.dead)return;tx.dead=true;names.forEach(n=>data[n]=snap[n]);setTimeout(()=>tx.onabort&&tx.onabort(),0)};
  tx.objectStore=n=>({get:k=>req(()=>{const v=data[n].get(k);return v&&clone(v)}),put:v=>req(()=>{data[n].set(v.id,clone(v))}),getAll:()=>req(()=>[...data[n].values()].map(clone)),clear:()=>req(()=>data[n].clear())});
  done();return tx}};
 return{open(){const r={};setTimeout(()=>{r.result=db;r.onupgradeneeded&&r.onupgradeneeded();r.onsuccess&&r.onsuccess()},0);return r},data}}
const els={},L={},ls=new Map(),el=s=>els[s]||(els[s]={value:'',innerHTML:'',hidden:true,style:{},dataset:{},textContent:'',disabled:false});
const ctx={console,setTimeout,clearTimeout,setInterval:()=>0,Intl,Date,Math,JSON,Promise,confirm:()=>true,navigator:{},localStorage:{getItem:k=>ls.get(k)??null,setItem:(k,v)=>ls.set(k,String(v))},
 addEventListener:()=>{},indexedDB:fakeIDB(),document:{querySelector:el,querySelectorAll:()=>[],addEventListener:(e,f)=>(L[e]=L[e]||[]).push(f),documentElement:{dataset:{}},title:'',visibilityState:'visible'}};
vm.createContext(ctx);ctx.window=ctx;ctx.globalThis=ctx;
const run=c=>vm.runInContext(c,ctx),tick=ms=>new Promise(r=>setTimeout(r,ms));
for(const f of['db.js','app.js','rev.js','sync.js','v6.js','v8.js','v81.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
let pass=0,fail=0;const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n)};
const val=(id,v)=>{el('#'+id).value=String(v)};
const click=async(a,data={})=>{L.click.forEach(f=>f({target:{closest:()=>({dataset:{a,...data}})}}));await tick(80)};
const change=async(f,v,data={})=>{L.change.forEach(h=>h({target:{dataset:{f,...data},value:v}}));await tick(80)};
(async()=>{await tick(50);run("S.profile={name:'Chủ test',lockMin:30}");await tick(200);
 const all=async s=>run(`DB.all('${s}')`),get=async(s,k)=>run(`DB.get('${s}','${k}')`);
 const mk=async(n,dept,cat,cost,retail,stock)=>{val('f_name',n);val('f_code','');val('f_dept',dept);val('f_cat',cat);val('f_model','');val('f_quality','');val('f_cost',cost);val('f_retail',retail);val('f_stock',stock);val('f_low',2);await run("savep('')")};
 await mk('Ốp iPhone 13','ban','Ốp lưng',30000,80000,10);await mk('Màn iPhone 11','sua','Màn hình',500000,800000,10);
 let P=await all('products');const ob=P.find(p=>p.dept=='ban'),ms=P.find(p=>p.dept=='sua');
 ok('Nhập 10 sản phẩm ở đúng kho (bán/sửa chữa)',ob.stock==10&&ms.stock==10&&ob.type=='acc'&&ms.type=='part');
 const sell=async(q,price=80000)=>{run(`st.cart={id:uid('HD'),items:[{pid:'${ob.id}',qty:${q},price:${price}}],disc:0,method:'cash',paid:null}`);await run('sell2()')};
 await sell(3);let o=(await all('products')).find(p=>p.id==ob.id),sales=await all('sales');
 ok('Bán 3 → tồn còn 7, giá vốn lưu cố định',o.stock==7&&sales[0].cogs==90000);
 ok('Lưu tên người bán và người thực hiện',sales[0].seller=='Chủ test'&&sales[0].by=='Chủ test');
 let j=(await all('journal'))[0];ok('Sổ tiền gắn bộ phận Bán hàng + người thực hiện',j.dept=='ban'&&j.by=='Chủ test'&&j.amount==240000);
 await sell(99);o=(await all('products')).find(p=>p.id==ob.id);ok('Không cho bán vượt tồn khả dụng',o.stock==7&&(await all('sales')).length==1);
 run(`st.cart={id:uid('HD'),items:[{pid:'${ob.id}',qty:2,price:80000}],disc:0,method:'cash',paid:null}`);await Promise.all([run('sell2()'),run('sell2()')]);
 o=(await all('products')).find(p=>p.id==ob.id);ok('Bấm xác nhận hai lần chỉ trừ kho một lần (7→5)',o.stock==5&&(await all('sales')).length==2);
 run(`st.po={id:'PNT1',dept:'ban',supplier:'A',lines:[{pid:'${ob.id}',qty:10,price:40000}],ship:0,disc:0,paid:null,method:'cash',status:'draft'}`);await run('poConfirm()');
 o=(await all('products')).find(p=>p.id==ob.id);ok('Nhập giá khác → bình quân gia quyền (5×30000+10×40000)/15',o.stock==15&&Math.abs(o.cost-36666.67)<1);
 const sid=(await all('sales'))[0].id;val('rq_0',1);val('rt_c','good');val('rt_r','Khách đổi ý');val('rt_m','cash');await run(`rtDo('${sid}')`);
 o=(await all('products')).find(p=>p.id==ob.id);ok('Trả hàng tốt cộng lại kho (15→16)',o.stock==16);
 val('rq_0',1);val('rt_c','bad');await run(`rtDo('${sid}')`);o=(await all('products')).find(p=>p.id==ob.id);ok('Trả hàng lỗi không cộng kho khả dụng, vào kho lỗi',o.stock==16&&o.defect==1);
 val('r_c','Khách A');val('r_p','0900');val('r_m','iPhone 11');val('r_i','Vỡ màn');val('r_s','');val('r_l',1000000);val('r_d',100000);val('r_dm','cash');await run('rSave()');
 let rp=(await all('repairs'))[0];ok('Tiếp nhận sửa chữa, cọc ghi là tiền thu (journal dept sua)',rp.deposit==100000&&(await all('journal')).some(x=>x.type=='Đặt cọc'&&x.dept=='sua'));
 await change('radd',ms.id);let m1=(await all('products')).find(p=>p.id==ms.id);ok('Giữ linh kiện: tồn 10, khả dụng 9',m1.stock==10&&m1.reserved==1);
 await click('rissue',{i:'0'});m1=(await all('products')).find(p=>p.id==ms.id);ok('Xuất linh kiện: tồn 9, hết giữ, đúng một lần',m1.stock==9&&m1.reserved==0);
 await run('rDeliver1()');val('g_a',900000);val('g_m','transfer');val('g_bank','Khách A');await run('rDeliver2()');await run('rDeliver2()');
 rp=(await all('repairs'))[0];m1=(await all('products')).find(p=>p.id==ms.id);
 ok('Giao máy: doanh thu 1.000.000, giá vốn 500.000, không trừ kho lần nữa',rp.rev==1000000&&rp.cogs==500000&&m1.stock==9&&rp.debt==0);
 ok('Cọc không tính hai lần (cọc 100k + thu thêm 900k)',(await all('journal')).filter(x=>x.ref==rp.id).reduce((a,x)=>a+x.amount,0)==1000000);
 await click('rsvrm',{i:'0'}).catch(()=>{});
 run("RV.p='today';RV.m='';RV.sel='';RV.day=null;RV.tab='sum'");let M=await run('model()');
 const sNet=(await all('sales')).reduce((a,s)=>a+s.net,0),refunds=(await all('sales')).flatMap(s=>s.returns||[]).reduce((a,r)=>a+r.refundRev,0);
 ok('Doanh thu thuần = bán + sửa − hoàn',M.net==sNet+1000000-refunds&&M.repRev==1000000);
 run("RV.tab='ban'");let Mb=await run('model()');run("RV.tab='sua'");let Ms=await run('model()');
 ok('Tab Bán hàng và Sửa chữa tách riêng, cộng lại = Tổng hợp',Mb.repRev==0&&Ms.salesRev==0&&Mb.net+Ms.net==M.net);
 ok('Chuyển khoản tách khỏi tiền mặt',Ms.bankIn==900000&&Ms.cashIn==100000);
 run("RV.tab='sum'");
 await run("localStorage.setItem('mm_dept','ban')");val('o_tot',500000);val('o_by','');val('o_n','');await run('openDay()');
 const dayB=(await all('days'))[0];ok('Mở ca bộ phận Bán hàng, tiền đầu ca lưu riêng',dayB.dept=='ban'&&dayB.openCash==500000&&dayB.id.endsWith('_ban'));
 const cashNet=(await all('journal')).filter(x=>x.dept=='ban'&&x.method=='cash').reduce((a,x)=>a+x.amount,0);
 val('c_tot',500000+cashNet);val('c_n','');await run('closeDay()');const closed=(await all('days'))[0];
 ok('Chốt quỹ khớp (chênh lệch 0), tiền đầu ca không vào doanh thu',closed.status=='closed'&&closed.report.diff==0&&closed.report.expected==500000+cashNet);
 const before=(await all('sales')).length;await sell(1);ok('Sau chốt: chặn giao dịch bộ phận Bán hàng',(await all('sales')).length==before);
 await change('radd',ms.id).catch(()=>{});val('r_c','Khách B');val('r_m','iPhone 12');val('r_i','x');val('r_l',0);val('r_d',0);await run('rSave()');
 ok('Bộ phận Sửa chữa vẫn hoạt động độc lập khi Bán hàng đã chốt',(await all('repairs')).length==2);
 await run(`DB.tx(['products','ledger','repairs'],async h=>{h.raw('ledger',{id:'KHO-REMOTE',ts:1,pid:'${ob.id}',delta:-2,before:0,after:0,type:'Bán hàng'});h.raw('ledger',{id:'KHO-REMOTE',ts:1,pid:'${ob.id}',delta:-2,before:0,after:0,type:'Bán hàng'});await recompute(h)},true)`);
 o=(await all('products')).find(p=>p.id==ob.id);const sumL=(await all('ledger')).filter(x=>x.pid==ob.id).reduce((a,x)=>a+x.delta,0);
 ok('Đồng bộ: tồn kho tính lại từ nhật ký, ghi trùng không trừ hai lần',o.stock==sumL);
 const before2=JSON.stringify(await run('DB.dump()'));await run('(async()=>DB.restore(await DB.dump()))()');
 ok('Sao lưu/khôi phục giữ nguyên dữ liệu',JSON.stringify(await run('DB.dump()'))==before2);
 let err=null;for(const t of['home','kho','ban','sua','ql','dt']){run(`st.tab='${t}';st.sub=null;st.rid=null`);for(const d of['ban','sua']){await run(`localStorage.setItem('mm_dept','${d}')`);try{await run('render()')}catch(e){err=t+' '+d+': '+e.message}}}
 for(const s of['nhap','so','lich','tra','loi','no','ngay','sao','cai','ho','sync']){run(`st.tab='ql';st.sub='${s}'`);try{await run('render()')}catch(e){err=s+': '+e.message}}
 run(`st.tab='sua';st.rid='${rp.id}'`);try{await run('render()')}catch(e){err='repair detail '+e.message}
 for(const t of['sum','ban','sua']){run(`st.tab='dt';RV.tab='${t}';RV.day=null`);try{await run('render()')}catch(e){err='rev '+t+' '+e.message}}
 run(`RV.day=dkey();st.tab='dt'`);try{await run('render()')}catch(e){err='rev day '+e.message}
 ok('Tất cả màn hình hiển thị không lỗi'+(err?' ('+err+')':''),!err);
 run("RV.day=null;RV.tab='sum';S.sb={role:'staff'};S.profile.name='NV khác'");M=await run('model()');
 ok('Nhân viên chỉ thấy phạm vi của mình (không thấy đơn người khác, dòng tiền)',M.own&&M.net==0&&M.jr.length==0);
 run("S.profile.name='Chủ test'");M=await run('model()');ok('Nhân viên xem đúng đơn do mình xác nhận',M.salesRev>0&&M.repRev==1000000);
 run("S.sb=null");
 run("localStorage.setItem('mm_dept','sua')");const pp=(await all('products')).find(p=>p.dept=='sua');const prev=pp.stock,jcount=(await all('journal')).length;val('v6pid',pp.id);val('v6n',1);val('v6why','Test lỗi');await click('v6def');const after=await get('products',pp.id);ok('V6 hàng lỗi giảm kho, không ghi tiền',after.stock===prev-1&&(await all('journal')).length===jcount);
 run(`st.rid='${rp.id}'`);for(const [k,v] of Object.entries({customer:'Khách sửa tên',phone:'0900000000',model:'iPhone 11',issue:'Thay màn',preDamage:'Nứt lưng',note:'Test'}))val('v6_'+k,v);await click('v6editsave');const edited=await get('repairs',rp.id);ok('V6 sửa thông tin phiếu đã giao không đổi doanh thu',edited.customer==='Khách sửa tên'&&edited.rev===1000000&&edited.edits.length===1);
 ok('V6 service worker có danh sách cache',fs.readFileSync('sw.js','utf8').includes('v6.js'));
 const p81=await get('products',pp.id);await run(`stockCount('${pp.id}',${p81.stock},${p81.stock+2},'Kiểm đếm')`);ok('V8.1 kiểm kho cập nhật tồn', (await get('products',pp.id)).stock===p81.stock+2);let rejected=false;try{await run(`stockCount('${pp.id}',${p81.stock},1,'Cũ')`)}catch(e){rejected=true}ok('V8.1 từ chối kiểm kho cũ',rejected);ok('V8.1 lọc ngày',run("rangeOK('2026-11-29',{from:'2026-11-28',to:'2026-11-30'})&&!rangeOK('2026-11-27',{from:'2026-11-28',to:''})"));
 const rr=await get('repairs',rp.id);const ix=rr.parts.findIndex(x=>x.state==='issued');const part=rr.parts[ix];const beforeAdj=await get('products',part.pid);await run(`adjustIssued('${rr.id}',${ix},${part.qty-1},'Sửa sai số lượng',false)`);const rr2=await get('repairs',rr.id);ok('V8.2 điều chỉnh phiếu đã giao giữ nguyên doanh thu và cập nhật giá vốn',rr2.rev===rr.rev&&rr2.cogs===rr.cogs-part.cost&&(await get('products',part.pid)).stock===beforeAdj.stock+1);ok('V8.2 lọc ngày giao',run("repairDates.kind='delivered';repairDates.from='2026-01-01';repairDates.to='2026-12-31';repairRange({dday:'2026-11-29'})&&!repairRange({day:'2026-11-29'})"));ok('V8.2 bỏ menu bảo hành và đối soát',!(await run('vHome()')).includes('Đối soát CK')&&!(await run('vHome()')).includes('Bảo hành'));
 console.log(`\nKết quả: ${pass} đạt, ${fail} lỗi`);process.exit(fail?1:0)})();
