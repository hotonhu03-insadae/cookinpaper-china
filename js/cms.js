/* 관리자에서 저장한 내용을 홈페이지에 적용하고, 문의를 접수합니다. */
(()=>{
const C=window.CIP,M=window.CIP_MAP,cfg=window.CIP_CMS||{};if(!C||!M)return;
const live=!!(cfg.url&&cfg.key),base=JSON.parse(JSON.stringify(C.T));
const $$=(q,r=document)=>[...r.querySelectorAll(q)];
const get=(s,k)=>{try{return JSON.parse(s.getItem(k))}catch(e){return null}},put=(s,k,v)=>{try{s.setItem(k,JSON.stringify(v))}catch(e){}};
const head=()=>{const h={apikey:cfg.key,"Content-Type":"application/json"};if(cfg.key.startsWith("eyJ"))h.Authorization="Bearer "+cfg.key;return h};
const hide=(el,v)=>el&&el.classList.toggle("cms-off",v);
const navLinks=k=>$$('.sub [data-t="'+k+'"],.drawer p [data-t="'+k+'"],footer a[data-t="'+k+'"],.ptabs [data-t="'+k+'"],.kpn [data-t="'+k+'"]');

/* 사진·영상 자리: 원본 파일 경로로 찾는다 */
const rel=u=>(u||"").replace(/^(\.\.?\/)+/,""),slots={},add=(p,o)=>{if(p)(slots[p]=slots[p]||[]).push(o)};
$$("#home img,.pga img").forEach(e=>add(rel(e.getAttribute("src")),{e,src:e.getAttribute("src")}));
$$("video").forEach(e=>{const s=e.querySelector("source");add(rel(s?s.getAttribute("src"):e.dataset.src),{e,v:1,lazy:!s,src:s?s.getAttribute("src"):e.dataset.src,poster:e.getAttribute("poster")})});
const media=m=>{for(const p in slots)for(const o of slots[p]){const n=m[p]||{},src=n.src||o.src;
 if(!o.v){if(!m[p]&&o.by)continue;if(o.e.getAttribute("src")!==src)o.e.src=src;continue}
 const po=n.poster||o.poster;if(o.e.getAttribute("poster")!==po){o.e.setAttribute("poster",po);if(o.e.id==="hv")o.e.style.backgroundImage=n.poster?'url("'+n.poster+'")':"";
  (slots[rel(o.poster)]||[]).forEach(x=>{if(!x.v){x.by=!!n.poster;x.e.src=po}})}
 if((o.now||o.src)===src)continue;o.now=src;
 if(o.lazy){o.e.dataset.src=src;if(!o.e.getAttribute("src"))continue}
 o.e.src=src;o.e.load();o.e.play().catch(()=>{})}};

const apply=d=>{d=d&&typeof d==="object"?d:{};const off=new Set(d.off||[]),t=d.t||{};
 for(const l of ["zh","en"])Object.assign(C.T[l],base[l],t[l]||{});
 C.set(Array.isArray(d.hist)?d.hist:null,Array.isArray(d.faq)?d.faq:null);
 $$(".cms-off").forEach(e=>e.classList.remove("cms-off"));
 media(d.m||{});
 $$(".fsl").forEach(f=>{const im=$$("img,video",f),o=im.map(e=>{const p=Object.keys(slots).find(k=>slots[k].some(x=>x.e===e));return off.has("m:"+p)});if(o.every(Boolean))return;
  const dots=[...(f.parentElement.querySelector(".fdots")||{children:[]}).children];im.forEach((e,i)=>{hide(e,o[i]);hide(dots[i],o[i])});
  const c=im.findIndex(e=>e.classList.contains("on"));if(o[c]){const n=o.indexOf(false);im.forEach((e,i)=>{e.classList.toggle("on",i===n);if(dots[i])dots[i].classList.toggle("on",i===n)})}});
 const navOff=new Set();
 for(const p of M)for(const s of p.secs){
  if(off.has("sec:"+s.id)){(s.sel||[]).forEach(q=>$$(q).forEach(e=>hide(e,true)));(s.nav||[]).forEach(k=>navOff.add(k))}
  for(const i of s.items||[]){const o=off.has("it:"+i.id);
   if(i.box==="nav"){if(o)navOff.add(i.id);continue}
   const boxes=new Set($$('[data-t="'+i.f[0].k+'"]').map(e=>e.closest(i.box)).filter(Boolean));
   boxes.forEach(b=>{if(o)hide(b,true)})}}
 navOff.forEach(k=>navLinks(k).forEach(e=>hide(e.closest("footer")?e.closest("p"):e,true)));
 /* 상위 메뉴: 하위가 모두 숨겨지면 같이 숨기고, 아니면 보이는 첫 하위로 연결 */
 $$(".gnb>div,#dr>div").forEach(g=>{const a=g.querySelector(":scope>a"),su=$$(".sub a,p a",g),vis=su.filter(x=>!x.classList.contains("cms-off"));
  a.dataset.h=a.dataset.h||a.getAttribute("href");hide(g,!vis.length);
  if(vis.length)a.setAttribute("href",su.some(x=>x.classList.contains("cms-off")&&x.getAttribute("href")===a.dataset.h)?vis[0].getAttribute("href"):a.dataset.h)});
 $$(".vv,.nws,.kwg,.kpal,.ppg,.kfg").forEach(g=>{const n=[...g.children].filter(c=>!c.classList.contains("cms-off")).length,all=g.children.length;
  n<all?g.style.setProperty("--n",Math.max(n,1)):g.style.removeProperty("--n")});
 $$(".kpal").forEach(g=>[...g.children].filter(c=>!c.classList.contains("cms-off")).forEach((c,i)=>{const e=c.querySelector("em");if(e)e.textContent="0"+(i+1)}));
 C.refresh();dispatchEvent(new Event("resize"))};

/* 미리보기: 관리자에서 저장 전 내용을 새 탭으로 확인 */
const ss=(()=>{try{return sessionStorage}catch(e){return null}})(),ls=(()=>{try{return localStorage}catch(e){return null}})();
if(ss&&new URLSearchParams(location.search).has("preview"))put(ss,"cip-preview",1);
const draft=ss&&ls&&get(ss,"cip-preview")?get(ls,"cip-draft"):null;
if(draft){apply(draft);
 const b=document.createElement("button");b.type="button";b.textContent="미리보기 (저장 전) · 닫기 ✕";
 b.style.cssText="position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:999;background:#23231e;color:#fff;border:0;border-radius:99px;padding:12px 22px;font-size:15px;cursor:pointer";
 b.onclick=()=>{try{ss.removeItem("cip-preview")}catch(e){}location.href=location.pathname};document.body.append(b)
}else if(live){
 const c=ls&&get(ls,"cip-content");if(c)apply(c);
 fetch(cfg.url+"/rest/v1/site_content?id=eq.main&select=data",{headers:head()}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(r=>{const d=(r[0]&&r[0].data)||{};
  if(JSON.stringify(d)!==JSON.stringify(c||{}))apply(d);if(ls)put(ls,"cip-content",d)}).catch(e=>console.warn("[cms] 기본 문구로 표시합니다:",e));
}else{const c=ls&&get(ls,"cip-demo-content");if(c&&c.data)apply(c.data)}

/* 문의 접수 */
const fm=document.getElementById("fm"),fo=document.getElementById("fo"),bt=fm.querySelector("button[type=submit]"),v=id=>document.getElementById(id).value.trim();
fm.addEventListener("submit",async e=>{e.preventDefault();if(bt.disabled)return;const T=()=>C.T[C.lang];fo.classList.remove("err");
 if(document.getElementById("f-web").value){fm.reset();fo.textContent=T().fOkL;return}
 const q={name:v("f-name"),company:v("f-co"),phone:v("f-tel"),email:v("f-mail"),subject:v("f-sub"),message:v("f-msg"),lang:C.lang};
 bt.disabled=true;fo.textContent=T().fIng;
 try{
  if(live){const r=await fetch(cfg.url+"/rest/v1/inquiries",{method:"POST",headers:{...head(),Prefer:"return=minimal"},body:JSON.stringify(q)});if(!r.ok)throw r.status;fm.reset();fo.textContent=T().fOkL}
  else{const a=(ls&&get(ls,"cip-demo-inq"))||[];a.unshift({...q,id:"d"+Date.now(),created_at:new Date().toISOString(),status:"new",memo:""});if(ls)put(ls,"cip-demo-inq",a);fm.reset();fo.textContent=T().fOk}
 }catch(x){console.warn("[cms] 문의 전송 실패:",x);fo.classList.add("err");fo.textContent=T().fErr}
 bt.disabled=false});
})();
