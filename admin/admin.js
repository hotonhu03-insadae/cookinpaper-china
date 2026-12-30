(()=>{
"use strict";
const MAP=window.CIP_MAP,DEF=window.CIP_DEF,cfg=window.CIP_CMS||{},live=!!(cfg.url&&cfg.key),solo=!!window.CIP_SOLO;
const L=["zh","en"],LN={zh:"中文",en:"English"},ST={new:"신규",doing:"처리 중",done:"완료"};
const app=document.getElementById("app"),clone=o=>JSON.parse(JSON.stringify(o));
/* 화면 요소 만들기: 문자열은 항상 텍스트로만 들어간다 */
const h=(t,a,...c)=>{const e=document.createElement(t);for(const k in a||{}){const v=a[k];if(v==null||v===false)continue;
 if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else if(k==="value")e.value=v;else e.setAttribute(k,v===true?"":v)}
 e.append(...c.flat(9).filter(x=>x!=null&&x!==false));return e};
const mem={},store=n=>({get(k){try{return JSON.parse(window[n].getItem(k))}catch(e){return mem[k]??null}},set(k,v){mem[k]=v;try{window[n].setItem(k,JSON.stringify(v))}catch(e){}},del(k){delete mem[k];try{window[n].removeItem(k)}catch(e){}}});
const LS=store("localStorage"),SS=store("sessionStorage");
class Err extends Error{}

/* ---------- 저장소: 실제(Supabase) / 데모(이 브라우저) ---------- */
let ses=SS.get("cip-ses");
const raw=async(path,o={},tok)=>{let r;const hd={apikey:cfg.key,"Content-Type":"application/json",...o.headers};if(tok||cfg.key.startsWith("eyJ"))hd.Authorization="Bearer "+(tok||cfg.key);
 try{r=await fetch(cfg.url+path,{method:o.method||"GET",headers:hd,body:o.body?JSON.stringify(o.body):undefined})}catch(e){throw new Err("서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.")}
 const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(e){}
 if(!r.ok){const e=new Err("요청이 실패했습니다. ("+r.status+")");e.status=r.status;e.code=j&&(j.error_code||j.code);throw e}return j};
const setSes=j=>{ses={at:j.access_token,rt:j.refresh_token,exp:Date.now()+j.expires_in*1000,email:j.user&&j.user.email,uid:j.user&&j.user.id};SS.set("cip-ses",ses)};
let refreshing=null;
const authed=async(path,o)=>{if(!ses){logout();throw new Err("다시 로그인해 주세요.")}
 if(ses.exp-Date.now()<60000){refreshing=refreshing||raw("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:{refresh_token:ses.rt}}).then(setSes).finally(()=>refreshing=null);
  try{await refreshing}catch(e){if(e.status)expired();throw e.status?new Err("로그인이 만료되었습니다."):e}}
 try{return await raw(path,o,ses.at)}catch(e){if(e.status===401){expired();throw new Err("로그인이 만료되었습니다.")}throw e}};
const inqPath="/rest/v1/inquiries";
const api=live?{
 async login(email,password){let j;try{j=await raw("/auth/v1/token?grant_type=password",{method:"POST",body:{email,password}})}catch(e){throw e.status===400?new Err("이메일 또는 비밀번호가 올바르지 않습니다."):e.status===429?new Err("시도가 너무 많습니다. 잠시 후 다시 시도해 주세요."):e}
  setSes(j);const a=await authed("/rest/v1/admins?select=user_id");if(!a.length){await api.logout();throw new Err("관리자로 등록되지 않은 계정입니다.")}},
 async logout(){const t=ses&&ses.at;ses=null;SS.del("cip-ses");if(t)try{await raw("/auth/v1/logout?scope=local",{method:"POST"},t)}catch(e){}},
 async load(){const r=await authed("/rest/v1/site_content?id=eq.main&select=data,updated_at");if(!r[0])throw new Err("내용을 불러오지 못했습니다. setup.sql 실행 여부를 확인해 주세요.");return{data:r[0].data,ver:r[0].updated_at}},
 async save(data,ver){const r=await authed("/rest/v1/site_content?id=eq.main&updated_at=eq."+encodeURIComponent(ver)+"&select=updated_at",{method:"PATCH",headers:{Prefer:"return=representation"},body:{data}});
  if(!r.length)throw new Err("다른 곳에서 먼저 저장된 내용이 있습니다. 새로고침한 뒤 다시 수정해 주세요.");return r[0].updated_at},
 async inq(){const out=[];for(let o=0;;o+=1000){const r=await authed(inqPath+"?select=*&order=created_at.desc,id.desc&limit=1000&offset="+o);out.push(...r);if(r.length<1000)return out}},
 async upd(id,p){const r=await authed(inqPath+"?id=eq."+id+"&select=id",{method:"PATCH",headers:{Prefer:"return=representation"},body:p});if(!r.length)throw new Err("이미 삭제된 문의입니다.")},
 async del(id){await authed(inqPath+"?id=eq."+id,{method:"DELETE"})},
 /* 파일 올리기: 진행률 표시를 위해 XHR 사용 */
 async up(blob,ext,prog){await authed("/rest/v1/admins?select=user_id");const name=Date.now()+"-"+Math.random().toString(36).slice(2,8)+"."+ext;
  await new Promise((ok,no)=>{const x=new XMLHttpRequest();x.open("POST",cfg.url+"/storage/v1/object/media/"+name);x.setRequestHeader("apikey",cfg.key);x.setRequestHeader("Authorization","Bearer "+ses.at);x.setRequestHeader("Content-Type",blob.type);x.setRequestHeader("cache-control","max-age=31536000");
   x.upload.onprogress=e=>e.lengthComputable&&prog(Math.round(e.loaded/e.total*100));x.onload=()=>x.status<300?ok():no(new Err(x.status===413||/too large|exceeded/i.test(x.responseText)?"파일이 너무 큽니다. (최대 50MB)":"파일을 올리지 못했습니다. ("+x.status+")"));x.onerror=()=>no(new Err("업로드가 중단되었습니다. 인터넷 연결을 확인해 주세요."));x.send(blob)});
  return cfg.url+"/storage/v1/object/public/media/"+name},
 async rm(names){for(const n of names)await authed("/storage/v1/object/media/"+n,{method:"DELETE"})},
 async pw(cur,password){try{await raw("/auth/v1/token?grant_type=password",{method:"POST",body:{email:ses.email,password:cur}}).then(setSes)}catch(e){throw e.status===400?new Err("현재 비밀번호가 올바르지 않습니다."):e}
  try{await authed("/auth/v1/user",{method:"PUT",body:{password}})}catch(e){throw e.code==="weak_password"?new Err("더 안전한 비밀번호를 입력해 주세요."):e.code==="same_password"?new Err("현재 비밀번호와 다른 비밀번호를 입력해 주세요."):e}}
}:{
 async login(){ses={email:"demo"};SS.set("cip-ses",ses)},async logout(){ses=null;SS.del("cip-ses")},
 async load(){const c=LS.get("cip-demo-content");return{data:(c&&c.data)||{},ver:0}},
 async save(data){LS.set("cip-demo-content",{data});return 0},
 async inq(){let a=LS.get("cip-demo-inq")||[];if(!LS.get("cip-demo-seed")){LS.set("cip-demo-seed",1);const s=(d,o)=>({id:"s"+d,created_at:new Date(Date.now()-d*864e5).toISOString(),status:"new",memo:"",lang:"zh",phone:"000-0000-0000",email:"sample@example.com",...o});
   a=a.concat([s(0.1,{name:"샘플 1",company:"샘플 회사 A",subject:"[샘플] KORA PRO 采购咨询",message:"这是用于演示的示例咨询。"}),s(1.2,{name:"샘플 2",company:"샘플 회사 B",subject:"[샘플] Custom paper pot",message:"This is a sample inquiry for the demo.",lang:"en",status:"doing"}),s(3.1,{name:"샘플 3",company:"",subject:"[샘플] 纸锅样品",message:"这是用于演示的示例咨询。",status:"done"})]);LS.set("cip-demo-inq",a)}return a},
 async upd(id,p){const a=LS.get("cip-demo-inq")||[];Object.assign(a.find(x=>x.id===id)||{},p);LS.set("cip-demo-inq",a)},
 async del(id){LS.set("cip-demo-inq",(LS.get("cip-demo-inq")||[]).filter(x=>x.id!==id))},
 async up(blob){if(blob.size>7e5)throw new Err("데모 모드에서는 용량이 큰 파일을 저장할 수 없습니다.");return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(blob)})},async rm(){},
 async pw(){throw new Err("데모 모드에서는 비밀번호를 바꿀 수 없습니다.")}
};

/* ---------- 상태 ---------- */
let doc={},saved="{}",ver=null,inq=[],view="dash",open=new Set(),flt="all",qry="",busy=false;
const DH=DEF.HIST.map(x=>({y:x.y,zh:x.zh,en:x.en})),DF=DEF.FAQ.map(f=>({q:f.q,a:f.a}));
/* 기본값과 같은 내용은 저장하지 않는다 */
const norm=d=>{const o={};const t={};for(const l of L){const e=Object.entries((d.t||{})[l]||{}).filter(([k,v])=>v!==DEF.T[l][k]);if(e.length)t[l]=Object.fromEntries(e.sort((a,b)=>a[0]<b[0]?-1:1))}
 if(Object.keys(t).length)o.t=t;if((d.off||[]).length)o.off=[...d.off].sort();if(Object.keys(d.m||{}).length)o.m=Object.fromEntries(Object.entries(d.m).sort((a,b)=>a[0]<b[0]?-1:1));
 if(d.hist&&JSON.stringify(d.hist)!==JSON.stringify(DH))o.hist=d.hist;if(d.faq&&JSON.stringify(d.faq)!==JSON.stringify(DF))o.faq=d.faq;return o};
const ser=()=>JSON.stringify(norm(doc)),dirty=()=>ser()!==saved;
const val=(l,k)=>((doc.t||{})[l]||{})[k]??DEF.T[l][k]??"";
const setVal=(l,k,v)=>{doc.t=doc.t||{};doc.t[l]=doc.t[l]||{};if(v===DEF.T[l][k])delete doc.t[l][k];else doc.t[l][k]=v;mark()};
const isOff=id=>(doc.off||[]).includes(id);
const setOff=(id,v)=>{const s=new Set(doc.off||[]);v?s.add(id):s.delete(id);doc.off=[...s];mark()};
const hist=()=>doc.hist||(doc.hist=clone(DH)),faq=()=>doc.faq||(doc.faq=clone(DF));

/* ---------- 공통 ---------- */
let tt;const toast=(m,bad)=>{document.querySelectorAll(".toast").forEach(e=>e.remove());const e=h("div",{class:"toast"+(bad?" bad":""),role:"status"},m);document.body.append(e);clearTimeout(tt);tt=setTimeout(()=>e.remove(),bad?6000:2600)};
const guard=f=>async(...a)=>{if(busy)return;busy=true;try{await f(...a)}catch(e){if(!(e instanceof Err))console.error(e);toast(e instanceof Err?e.message:"오류가 발생했습니다.",true)}busy=false};
const ask=(title,text,yes)=>new Promise(r=>{let v=false;const d=h("dialog",{onclose:()=>{d.remove();r(v)}},h("div",{class:"dlg"},h("h2",{},title),h("p",{class:"note"},text),h("div",{class:"act",style:"justify-content:flex-end"},h("button",{class:"btn",onclick:()=>d.close()},"취소"),h("button",{class:"btn pri",onclick:()=>{v=true;d.close()}},yes))));document.body.append(d);d.showModal()});
const sw=(on,f,label)=>{const b=h("button",{class:"sw",type:"button",role:"switch","aria-checked":String(on),"aria-label":label+" 표시",onclick:()=>{on=!on;b.setAttribute("aria-checked",on);b.lastChild.textContent=on?"표시":"숨김";f(on)}},h("span",{},on?"표시":"숨김"));return b};
const p2=n=>String(n).padStart(2,"0"),dt=(s,t)=>{const d=new Date(s);return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate())+(t?" "+p2(d.getHours())+":"+p2(d.getMinutes()):"")};

/* ---------- 저장 막대 ---------- */
const bar=h("div",{class:"save",hidden:true},h("span",{role:"status"},""),h("div",{},
 h("button",{class:"btn",onclick:async()=>{if(await ask("변경 사항을 취소할까요?","마지막으로 저장한 상태로 돌아갑니다.","변경 취소")){doc=JSON.parse(saved);draw();sweep([])}}},"변경 취소"),
 solo?null:h("button",{class:"btn",onclick:()=>preview()},"미리보기"),
 h("button",{class:"btn pri",onclick:guard(async()=>{const s=ser(),was=files(JSON.parse(saved));ver=await api.save(JSON.parse(s),ver);saved=s;sweep(was);mark();toast("저장했습니다. 홈페이지에 바로 반영됩니다.")})},"저장하고 게시")));
/* 편집 화면에서는 항상 보이고, 바뀐 내용이 있을 때만 버튼이 켜진다 */
const mark=()=>{const d=dirty(),t=d?"저장하지 않은 변경 사항이 있습니다.":"내용을 수정한 뒤 [저장하고 게시]를 누르면 홈페이지에 반영됩니다.";bar.hidden=!d&&["dash","inq","acc"].includes(view);bar.classList.toggle("on",d);if(bar.firstChild.textContent!==t)bar.firstChild.textContent=t;bar.querySelectorAll("button").forEach(b=>b.disabled=!d)};
const siteUrl=(p,q)=>"../"+p+(location.protocol==="file:"?"index.html":"")+(q||"");
const preview=()=>{LS.set("cip-draft",norm(doc));const p=MAP.find(x=>x.id===view);window.open(siteUrl(p?p.path:view==="faq"?"kora-pro/":view==="hist"?"company/":"","?preview=1"),"_blank")};
addEventListener("beforeunload",e=>{if(ses&&dirty())e.preventDefault()});

/* ---------- 로그인 ---------- */
const expired=()=>{const d=ser();api.logout();loginView("로그인이 만료되었습니다. 다시 로그인해 주세요.");if(d!==saved)keep={d,ver}};
let keep=null;
const logout=()=>{api.logout();doc={};saved="{}";inq=[];loginView()};
const loginView=msg=>{bar.remove();document.querySelectorAll("dialog").forEach(d=>d.close());
 const er=h("p",{class:"err",role:"alert"},msg||"");
 const go=guard(async()=>{er.textContent="";try{await api.login(em&&em.value.trim(),pw&&pw.value)}catch(e){if(e instanceof Err){er.textContent=e.message;return}throw e}await start()});
 let em,pw;
 app.replaceChildren(h("main",{class:"login"},h("span",{class:"logo",role:"img","aria-label":"Cook In Paper"}),h("p",{},"관리자 페이지"),
  h("form",{onsubmit:e=>{e.preventDefault();go()}},live?[h("label",{},"관리자 이메일",em=h("input",{type:"email",required:true,autocomplete:"username"})),h("label",{},"비밀번호",pw=h("input",{type:"password",required:true,autocomplete:"current-password"}))]
   :h("p",{class:"note"},"데모 모드입니다. 아직 서버에 연결되지 않아 로그인 없이 둘러볼 수 있고, 수정한 내용은 이 브라우저에만 저장됩니다."),
   h("button",{class:"btn pri"},live?"로그인":"둘러보기"),er)));(em||app.querySelector("button")).focus()};
const start=async()=>{const c=await api.load();doc=c.data||{};ver=c.ver;saved=ser();if(keep){if(keep.ver===ver)doc=JSON.parse(keep.d);keep=null}inq=await api.inq();draw()};

/* ---------- 화면 뼈대 ---------- */
const nav=()=>{const nw=inq.filter(x=>x.status==="new").length;const b=(id,n,c)=>h("button",{"aria-current":view===id&&"page",onclick:()=>{view=id;app.firstChild.classList.remove("open");draw();scrollTo(0,0);if(id==="dash"||id==="inq")reload()}},n,c!=null&&h("i",{},c));
 const pg=g=>MAP.filter(p=>(p.group||"")===g).map(p=>b(p.id,p.name));
 return h("nav",{"aria-label":"관리자 메뉴"},h("h6",{},"운영"),b("dash","대시보드"),b("inq","문의함",nw),h("h6",{},"콘텐츠"),pg(""),b("hist","회사 연혁",(doc.hist||DH).length),b("faq","자주 묻는 질문",(doc.faq||DF).length),h("h6",{},"공통"),pg("공통"),h("h6",{},"시스템"),b("acc","계정"))};
const reload=guard(async()=>{inq=await api.inq();if(view==="dash"||view==="inq")draw()});
const draw=()=>{const P=MAP.find(p=>p.id===view),[title,body,right]=P?[P.name,page(P)]:({dash:()=>["대시보드",dash()],inq:()=>["문의함",inqView(),solo?null:h("button",{class:"btn",onclick:csv,disabled:!inq.length},"엑셀용 CSV 받기")],hist:()=>["회사 연혁",histView(),reset("hist")],faq:()=>["자주 묻는 질문",faqView(),reset("faq")],acc:()=>["계정",acc()]})[view]();
 app.replaceChildren(h("div",{class:"shell"},h("aside",{class:"side"},h("div",{class:"top"},h("span",{class:"logo",role:"img","aria-label":"Cook In Paper"}),h("small",{},"관리자 페이지")),nav(),
   h("div",{class:"bot"},solo?null:h("button",{class:"btn sm",onclick:()=>window.open(siteUrl(""),"_blank")},"사이트"),h("button",{class:"btn sm",onclick:async()=>{if(!dirty()||await ask("로그아웃할까요?","저장하지 않은 변경 사항은 사라집니다.","로그아웃"))logout()}},"로그아웃"))),
  h("main",{class:"main"},h("header",{class:"bar"},h("button",{class:"btn sm burger","aria-label":"메뉴 열기",onclick:e=>{e.stopPropagation();app.firstChild.classList.toggle("open")}},"☰"),h("h1",{},title),h("div",{},right)),
   h("div",{class:"body"},!live&&h("div",{class:"demo"},"데모 모드: 수정한 내용과 문의는 이 브라우저에만 저장됩니다."),body)),bar));mark()};
document.addEventListener("click",e=>{const s=app.firstChild;if(s&&s.classList.contains("open")&&!e.target.closest(".side"))s.classList.remove("open")});

/* ---------- 대시보드 ---------- */
const dash=()=>{const day=Array.from({length:7},(_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-6+i);return d}),n=day.map(d=>inq.filter(x=>dt(x.created_at)===dt(d)).length),mx=Math.max(1,...n);
 const off=(doc.off||[]).length+(doc.faq||[]).filter(f=>f.off).length+(doc.hist||[]).reduce((s,y)=>s+(y.off?1:0)+y.zh.filter(r=>r[2]).length,0);
 const c=(l,v,s)=>h("div",{class:"card"},h("span",{},l),h("b",{},v),h("span",{},s));
 return[h("div",{class:"stats"},c("누적 문의",inq.length,"신규 "+inq.filter(x=>x.status==="new").length+"건"),c("최근 7일 문의",n.reduce((a,b)=>a+b,0),"오늘 "+n[6]+"건"),c("처리 중",inq.filter(x=>x.status==="doing").length,"완료 "+inq.filter(x=>x.status==="done").length+"건"),c("숨긴 항목",off,"홈페이지에 표시되지 않음")),
  h("section",{class:"card"},h("h2",{},"최근 7일 문의 추이"),h("div",{class:"chart"},day.map((d,i)=>h("div",{},h("p",{},n[i]?h("span",{},n[i]):null,n[i]?h("i",{style:"height:"+Math.round(n[i]/mx*115)+"px"}):null),(d.getMonth()+1)+"/"+d.getDate())))),
  h("section",{class:"card"},h("div",{class:"hd"},h("h2",{style:"font-size:16px;margin:0"},"최근 문의"),h("button",{class:"btn sm",onclick:()=>{view="inq";draw()}},"전체 보기")),table(inq.slice(0,6)))]};

/* ---------- 문의함 ---------- */
const table=a=>a.length?h("div",{class:"tw"},h("table",{},h("thead",{},h("tr",{},["일시","제목","회사","담당자","연락처","상태"].map(t=>h("th",{},t)))),h("tbody",{},a.map(x=>h("tr",{onclick:()=>detail(x)},h("td",{},dt(x.created_at,1)),h("td",{class:"w"},h("button",{class:"row"},x.subject)),h("td",{},x.company||"-"),h("td",{},x.name),h("td",{},x.phone||x.email),h("td",{},h("span",{class:"st "+x.status},ST[x.status]))))))):h("p",{class:"empty"},"문의가 없습니다.");
const match=()=>inq.filter(x=>(flt==="all"||x.status===flt)&&(!qry||[x.name,x.company,x.phone,x.email,x.subject,x.message,x.memo].join(" ").toLowerCase().includes(qry.toLowerCase())));
const inqView=()=>{const box=h("div",{},table(match()));return h("section",{class:"card"},h("div",{class:"flt"},[["all","전체"],...Object.entries(ST)].map(([k,n])=>h("button",{class:"chip","aria-pressed":String(flt===k),onclick:()=>{flt=k;draw()}},n+" "+(k==="all"?inq.length:inq.filter(x=>x.status===k).length))),h("input",{type:"search",placeholder:"이름, 회사, 내용 검색","aria-label":"문의 검색",value:qry,oninput:e=>{qry=e.target.value;box.replaceChildren(table(match()))}})),box)};
const detail=x=>{let st,me;const d=h("dialog",{onclose:()=>d.remove()},h("div",{class:"dlg"},h("h2",{},x.subject),
 h("dl",{},[["접수 일시",dt(x.created_at,1)],["성함",x.name],["회사명",x.company||"-"],["연락처",x.phone||"-"],["이메일",/^[^\s@<>?&]+@[^\s@<>?&]+$/.test(x.email)?h("a",{href:"mailto:"+encodeURIComponent(x.email)},x.email):x.email],["언어",LN[x.lang]||x.lang]].map(([a,b])=>[h("dt",{},a),h("dd",{},b)])),
 h("div",{class:"msg"},x.message),
 h("label",{},"처리 상태",st=h("select",{},Object.entries(ST).map(([k,n])=>h("option",{value:k,selected:x.status===k},n)))),
 h("label",{},"메모 (관리자만 볼 수 있음)",me=h("textarea",{rows:3,maxlength:5000,value:x.memo})),
 h("div",{class:"hd"},h("button",{class:"btn red",onclick:async()=>{if(await ask("이 문의를 삭제할까요?","삭제한 문의는 되돌릴 수 없습니다.","삭제"))guard(async()=>{await api.del(x.id);inq=inq.filter(y=>y!==x);d.close();draw();toast("삭제했습니다.")})()}},"삭제"),
  h("div",{class:"act"},h("button",{class:"btn",onclick:()=>d.close()},"닫기"),h("button",{class:"btn pri",onclick:guard(async()=>{const p={status:st.value,memo:me.value};await api.upd(x.id,p);Object.assign(x,p);d.close();draw();toast("저장했습니다.")})},"저장")))));document.body.append(d);d.showModal()};
const csv=()=>{const q=v=>{v=String(v??"");if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 const s="\ufeff"+[["일시","상태","성함","회사명","연락처","이메일","제목","내용","언어","메모"],...match().map(x=>[dt(x.created_at,1),ST[x.status],x.name,x.company,x.phone,x.email,x.subject,x.message,x.lang,x.memo])].map(r=>r.map(q).join(",")).join("\r\n");
 const a=h("a",{href:URL.createObjectURL(new Blob([s],{type:"text/csv"})),download:"cookinpaper-inquiries-"+dt(Date.now())+".csv"});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};

/* ---------- 페이지 문구 ---------- */
const field=f=>{const ko=DEF.T.ko[f.k],ch=()=>L.some(l=>val(l,f.k)!==DEF.T[l][f.k]);let box;const mk=()=>{
  const back=h("button",{class:"lnk",type:"button",hidden:!ch(),onclick:()=>{L.forEach(l=>setVal(l,f.k,DEF.T[l][f.k]));const n=mk();box.replaceWith(n);box=n}},"원래 문구로");
  return h("div",{class:"fld"},h("div",{class:"lb"},f.n,back),ko&&ko!==DEF.T.en[f.k]&&h("div",{class:"ko"},"한국어 원고: "+ko),h("div",{class:"two"},L.map(l=>h("label",{},LN[l],h("textarea",{rows:1,lang:l,value:val(l,f.k),oninput:e=>{setVal(l,f.k,e.target.value);back.hidden=!ch()}})))))};return box=mk()};
const page=P=>[P.note&&h("p",{class:"note"},P.note),...P.secs.map(s=>{const id="sec:"+s.id,key=P.id+s.id,can=!s.fixed&&!s.menu;let ex=open.has(key);
 const inn=h("div",{class:"in",hidden:!ex}),fill=()=>{if(!inn.childNodes.length)inn.append(...[s.note&&h("p",{class:"note",style:"margin-top:12px"},s.note),s.m&&slots(s.m),...s.f.map(field),...(s.items||[]).map(item),s.link&&h("p",{style:"margin:16px 0 0"},h("button",{class:"btn sm",onclick:()=>{view=s.link==="faq"?"faq":"hist";draw();scrollTo(0,0)}},s.link==="faq"?"질문과 답변 편집하기":"연혁 편집하기"))].filter(Boolean))};if(ex)fill();
 const c=h("section",{class:"card sec"+(can&&isOff(id)?" offed":"")},h("div",{class:"hd"},h("button",{class:"ttl","aria-expanded":String(ex),onclick:e=>{ex=!ex;ex?open.add(key):open.delete(key);fill();inn.hidden=!ex;e.currentTarget.setAttribute("aria-expanded",ex)}},s.name),can&&sw(!isOff(id),v=>{setOff(id,!v);c.classList.toggle("offed",!v)},s.name)),inn);return c})].filter(Boolean);
const item=i=>{const id="it:"+i.id;const c=h("div",{class:"itm"+(isOff(id)?" offed":"")},h("div",{class:"hd"},h("b",{},i.name),sw(!isOff(id),v=>{setOff(id,!v);c.classList.toggle("offed",!v)},i.name)),i.f.map(field));return c};

/* ---------- 사진 · 영상 ---------- */
const AS=solo?"":"../",isV=p=>/\.mp4$/.test(p),PO={"video/hero.mp4":"video/poster.jpg","video/vision4.mp4":"video/vision4.jpg","video/tagline.mp4":"img/tagline.jpg","video/kp-c3.mp4":"img/kp-c3.jpg"};
const toBlob=(c,t,q)=>new Promise(r=>c.toBlob(r,t,q));
const paint=(src,w,h0,max)=>{const k=Math.min(1,max/Math.max(w,h0)),c=document.createElement("canvas");c.width=Math.round(w*k);c.height=Math.round(h0*k);const x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(src,0,0,c.width,c.height);return c};
const encode=async c=>{let b=await toBlob(c,"image/webp",live?.88:.7);if(!b||b.type!=="image/webp")b=await toBlob(c,"image/png");if(b.size>3e6)b=await toBlob(c,"image/jpeg",.88);return b};
const extOf=b=>({"image/webp":"webp","image/png":"png","image/jpeg":"jpg","video/mp4":"mp4","video/webm":"webm"})[b.type];
const prepImg=async f=>{if(!/^image\/(jpeg|png|webp)$/.test(f.type))throw new Err("JPG, PNG, WebP 사진만 올릴 수 있습니다.");let b;try{b=await createImageBitmap(f)}catch(e){throw new Err("사진 파일을 읽을 수 없습니다.")}return encode(paint(b,b.width,b.height,live?2400:1000))};
const prepVid=f=>new Promise((ok,no)=>{if(!/^video\/(mp4|webm)$/.test(f.type))return no(new Err("MP4 또는 WebM 영상만 올릴 수 있습니다."));if(f.size>50*1048576)return no(new Err("영상은 최대 50MB까지 올릴 수 있습니다. 지금 파일은 "+Math.ceil(f.size/1048576)+"MB입니다."));
 const u=URL.createObjectURL(f),v=document.createElement("video"),bad=()=>{clearTimeout(t);URL.revokeObjectURL(u);no(new Err("재생할 수 없는 영상 형식입니다. H.264 MP4로 변환해 주세요."))},t=setTimeout(bad,20000);
 v.muted=true;v.preload="auto";v.onerror=bad;v.onloadeddata=()=>{if(!v.videoWidth)return bad();v.onseeked=async()=>{clearTimeout(t);try{const c=paint(v,v.videoWidth,v.videoHeight,1600);const b=await encode(c);URL.revokeObjectURL(u);ok(b)}catch(e){bad()}};v.currentTime=Math.min(.1,(v.duration||1)/2)};v.src=u});
/* 더 이상 쓰지 않는 업로드 파일 정리 */
let ups=new Set();const files=d=>Object.values(d.m||{}).flatMap(x=>[x.src,x.poster]).filter(Boolean);
const sweep=was=>{const use=new Set([...files(JSON.parse(saved)),...files(doc)]),del=[...new Set([...was,...ups])].filter(u=>!use.has(u)&&u.includes("/public/media/"));ups=new Set([...ups].filter(u=>use.has(u)));if(del.length)api.rm(del.map(u=>u.split("/").pop())).catch(e=>console.warn("파일 정리 실패",e))};
const slot=s=>{const vid=isV(s.p),id="m:"+s.p;let box;const mk=()=>{const cur=(doc.m||{})[s.p],msg=h("span",{class:"note"},"");
  const size=(w,q)=>{if(!msg.dataset.b)msg.textContent=w+" × "+q};
  const view=vid?(cur||!solo?h("video",{controls:true,muted:true,playsinline:true,preload:"none",poster:cur?cur.poster:AS+PO[s.p],src:cur?cur.src:AS+s.p}):h("img",{src:PO[s.p],alt:s.n})):h("img",{src:cur?cur.src:AS+s.p,alt:s.n,loading:"lazy",onload:e=>size(e.target.naturalWidth,e.target.naturalHeight)});
  const inp=h("input",{type:"file",hidden:true,accept:vid?"video/mp4,video/webm":"image/jpeg,image/png,image/webp",onchange:guard(async()=>{const f=inp.files[0];inp.value="";if(!f)return;msg.dataset.b=1;box.setAttribute("aria-busy","true");btn.disabled=true;
   try{msg.textContent="준비 중…";const pic=await(vid?prepVid:prepImg)(f),pr=n=>msg.textContent="올리는 중 "+n+"%";const o={};
    if(vid){o.src=await api.up(f,extOf(f),pr);ups.add(o.src);o.poster=await api.up(pic,extOf(pic),()=>{});ups.add(o.poster)}else{o.src=await api.up(pic,extOf(pic),pr);ups.add(o.src)}
    doc.m=doc.m||{};doc.m[s.p]=o;mark();toast("바꿨습니다. 저장하면 홈페이지에 반영됩니다.")}finally{re()}})});
  const btn=h("button",{class:"btn sm",type:"button",onclick:()=>inp.click()},vid?"영상 바꾸기":"사진 바꾸기");
  const c=h("div",{class:"slot"+(s.o&&isOff(id)?" offed":"")},h("div",{class:"pic"},view),h("div",{class:"hd"},h("b",{},s.n),s.o&&sw(!isOff(id),v=>{setOff(id,!v);c.classList.toggle("offed",!v)},s.n)),msg,h("div",{class:"act"},btn,cur&&h("button",{class:"lnk",type:"button",onclick:()=>{delete doc.m[s.p];mark();re()}},vid?"원래 영상으로":"원래 사진으로")),inp);return c},re=()=>{const n=mk();box.replaceWith(n);box=n};return box=mk()};
const slots=a=>h("div",{class:"fld"},h("div",{class:"lb"},a.some(s=>isV(s.p))?(a.every(s=>isV(s.p))?"영상":"사진 · 영상"):"사진"),h("div",{class:"slots"},a.map(slot)),h("div",{class:"ko"},[a.some(s=>!isV(s.p))&&"사진은 지금과 비슷한 가로세로 비율이 좋습니다. 큰 사진은 자동으로 줄입니다.",a.some(s=>isV(s.p))&&"영상은 H.264 MP4, 최대 50MB(20MB 이하 권장)이며 소리 없이 반복 재생됩니다."].filter(Boolean).join(" ")));

/* ---------- 연혁 · FAQ ---------- */
const reset=k=>h("button",{class:"btn",disabled:!doc[k],onclick:async()=>{if(await ask("원래 내용으로 되돌릴까요?","이 화면에서 수정한 내용이 모두 처음 상태로 돌아갑니다. 저장해야 홈페이지에 반영됩니다.","되돌리기")){delete doc[k];draw()}}},"원래 내용으로");
const move=(a,i,d)=>{const j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];mark();draw()};
const mv=(a,i)=>[h("button",{class:"btn sm","aria-label":"위로",disabled:i===0,onclick:()=>move(a,i,-1)},"↑"),h("button",{class:"btn sm","aria-label":"아래로",disabled:i===a.length-1,onclick:()=>move(a,i,1)},"↓")];
const flag=(o,v)=>{if(v)delete o.off;else o.off=true};
const histView=()=>{const H=hist();return[h("p",{class:"note"},"위에 있는 연도가 홈페이지에서도 위에 표시됩니다."),h("div",{},h("button",{class:"btn pri",onclick:()=>{const y=Math.max(0,...H.map(x=>+x.y||0))+1;H.unshift({y:String(y>1?y:new Date().getFullYear()),zh:[["",""]],en:[["",""]]});mark();draw()}},"+ 연도 추가")),
 ...H.map((y,i)=>{const c=h("section",{class:"card"+(y.off?" offed":"")},h("div",{class:"hd",style:"flex-wrap:wrap"},h("label",{class:"yr"},h("input",{type:"text",value:y.y,"aria-label":"연도",oninput:e=>{y.y=e.target.value;mark()}}),"년"),h("div",{class:"act"},sw(!y.off,v=>{flag(y,v);c.classList.toggle("offed",!v);mark()},y.y+"년"),mv(H,i),h("button",{class:"btn sm red",onclick:async()=>{if(await ask(y.y+"년을 삭제할까요?","이 연도의 항목이 모두 삭제됩니다. 저장해야 홈페이지에 반영됩니다.","삭제")){H.splice(i,1);mark();draw()}}},"연도 삭제"))),
  h("div",{class:"hr hh"},h("span",{},"월 (中文)"),h("span",{},"내용 (中文)"),h("span",{},"월 (EN)"),h("span",{},"내용 (EN)"),h("span",{})),
  y.zh.map((_,r)=>{const inp=(l,n,t)=>h(n?"textarea":"input",{type:n?null:"text",rows:n?1:null,lang:l,"aria-label":t,value:y[l][r][n],oninput:e=>{y[l][r][n]=e.target.value;mark()}});const off=y.zh[r][2];
   const row=h("div",{class:"hr"+(off?" offed":"")},inp("zh",0,"월 中文"),inp("zh",1,"내용 中文"),inp("en",0,"월 English"),inp("en",1,"내용 English"),h("div",{class:"act"},sw(!off,v=>{L.forEach(l=>{v?y[l][r].length=2:y[l][r][2]=1});row.classList.toggle("offed",!v);mark()},"항목"),h("button",{class:"btn sm red",onclick:()=>{L.forEach(l=>y[l].splice(r,1));mark();draw()}},"삭제")));return row}),
  h("p",{style:"margin:14px 0 0"},h("button",{class:"btn sm",onclick:()=>{L.forEach(l=>y[l].push(["",""]));mark();draw()}},"+ 항목 추가")));return c})]};
const faqView=()=>{const F=faq();return[h("p",{class:"note"},"KORA PRO 페이지에 표시됩니다. 번호(Q1, Q2 …)는 표시 중인 질문 순서대로 자동으로 붙습니다."),
 ...F.map((f,i)=>{const ko=(DEF.FAQ.find(d=>d.q.zh===f.q.zh)||{}).ko;const c=h("section",{class:"card"+(f.off?" offed":"")},h("div",{class:"hd",style:"flex-wrap:wrap"},h("b",{},"질문 "+(i+1)),h("div",{class:"act"},sw(!f.off,v=>{flag(f,v);c.classList.toggle("offed",!v);mark()},"질문 "+(i+1)),mv(F,i),h("button",{class:"btn sm red",onclick:async()=>{if(await ask("이 질문을 삭제할까요?","저장해야 홈페이지에 반영됩니다. 잠시 내리려면 ‘숨김’을 사용하세요.","삭제")){F.splice(i,1);mark();draw()}}},"삭제"))),
  ko&&h("div",{class:"ko",style:"color:var(--mute);font-size:13px"},"한국어 원고: "+ko),
  [["q","질문"],["a","답변"]].map(([k,n])=>h("div",{class:"fld"},h("div",{class:"lb"},n),h("div",{class:"two"},L.map(l=>h("label",{},LN[l],h("textarea",{rows:k==="a"?3:1,lang:l,value:f[k][l],oninput:e=>{f[k][l]=e.target.value;mark()}})))))));return c}),
 h("div",{},h("button",{class:"btn pri",onclick:()=>{F.push({q:{zh:"",en:""},a:{zh:"",en:""}});mark();draw();scrollTo(0,document.body.scrollHeight)}},"+ 질문 추가"))]};

/* ---------- 계정 ---------- */
const acc=()=>{let c,a,b;return h("section",{class:"card"},h("p",{class:"note",style:"margin-bottom:16px"},live?"로그인 계정: "+ses.email:"데모 모드에서는 계정이 없습니다."),h("form",{class:"pw",onsubmit:e=>{e.preventDefault();if(a.value!==b.value)return toast("새 비밀번호가 서로 다릅니다.",true);guard(async()=>{await api.pw(c.value,a.value);e.target.reset();toast("비밀번호를 바꿨습니다.")})()}},
 h("label",{},"현재 비밀번호",c=h("input",{type:"password",required:true,autocomplete:"current-password"})),h("label",{},"새 비밀번호 (8자 이상)",a=h("input",{type:"password",required:true,minlength:8,autocomplete:"new-password"})),h("label",{},"새 비밀번호 확인",b=h("input",{type:"password",required:true,minlength:8,autocomplete:"new-password"})),h("div",{},h("button",{class:"btn pri",disabled:!live},"비밀번호 변경"))))};

if(ses)guard(start)().then(()=>{if(!app.firstChild)loginView()});else loginView();
})();
