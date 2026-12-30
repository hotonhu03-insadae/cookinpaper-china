/* 홈페이지 구조표: 홈페이지(js/cms.js)와 관리자(admin/)가 함께 사용합니다.
   sec : id, name, sel(숨길 영역), nav(함께 숨길 메뉴), f(문구 키), m(사진·영상), items(개별로 숨길 수 있는 항목) */
(()=>{
const F=(...a)=>a.map(x=>{const [k,n]=x.split("|");return{k,n}});
const it=(id,box,name,...f)=>({id,box,name,f:F(...f)});
const W=(...a)=>a.map(x=>{const [p,n,o]=x.split("|");return{p:(/^(img|video)\//.test(p)?"":"img/")+p,n,o:!!o}}); /* 사진·영상 자리: 원본 파일|이름|o=숨길 수 있음(슬라이드) */
const tx=(id,box,name,a="제목",b="설명")=>it(id,box,name,id+"t|"+a,id+"x|"+b);
const P=[
{id:"home",name:"메인 페이지",path:"",secs:[
 {id:"ticker",name:"상단 띠 공지",sel:[".ticker"],f:F("tk1|문구 1","tk2|문구 2","tk3|문구 3")},
 {id:"hero",m:W("video/hero.mp4|배경 영상"),name:"메인 배너 (영상)",fixed:1,f:F("h1|큰 제목 (회사 요약에도 표시)","h1s|스크롤 후 문구")},
 {id:"featured",m:W("lineup-a.jpg|제품 사진","lineup-b.jpg|마우스를 올렸을 때 사진"),name:"대표 제품",sel:["#featured"],f:F("lbFeat|섹션 이름","ft|제품 제목","fp|제품 설명"),items:[it("f1","li","특징 1","f1|제목","f1d|설명"),it("f2","li","특징 2","f2|제목","f2d|설명"),it("f3","li","특징 3","f3|제목","f3d|설명")]},
 {id:"about",m:W("g-vision.jpg|비전","g-tech.jpg|기술력","g-main.jpg|주요 제품","g-export.jpg|해외 수출"),name:"회사 핵심 소개",sel:["#about"],f:F("lbGlance|섹션 이름","g1|비전 · 제목","g1t|비전 · 설명","g2|기술력 · 제목","g2t|기술력 · 설명","g3|주요 제품 · 제목","g3t|주요 제품 · 설명 1","g3s|주요 제품 · 설명 2","s1v|생산량 · 숫자","s1|생산량 · 이름","s2v|재구매율 · 숫자","s2|재구매율 · 이름","s3v|연간 매출 · 숫자","s3|연간 매출 · 이름","g4|해외 수출 · 제목","g4t|해외 수출 · 설명")},
 {id:"overview",m:W("ov-bowl.jpg|사진"),name:"회사 요약",sel:["#overview"],f:F("lbOverview|섹션 이름","ab2|본문","bAbout|버튼")},
 {id:"vision",m:W("video/vision4.mp4|배경 영상"),name:"비전 (영상)",sel:["#vision"],f:F("vL|작은 제목","ab1|큰 제목","vTp|본문"),items:[it("v1",".vi","항목 1","v1|제목","v1d|설명"),it("vT",".vi","항목 2","vT|제목","vTd|설명"),it("v2",".vi","항목 3","v2|제목","v2d|설명")]},
 {id:"safety",m:W("cert/pat.jpg|특허","cert/um1.jpg|지적재산권 1","cert/um2.jpg|지적재산권 2","cert/um3.jpg|지적재산권 3","cert/um4.jpg|지적재산권 4","cert/kcl1.jpg|안전 인증 1","cert/kcl3.jpg|안전 인증 2","cert/kcl4.jpg|안전 인증 3","cert/jp1.jpg|안전 인증 4","cert/fda1.jpg|FDA 1","cert/fda2.jpg|FDA 2","cert/fda3.jpg|FDA 3"),name:"제품 안전성",sel:["#safety"],f:F("lbSafety|섹션 이름","sf|큰 제목"),items:[it("sf1",".row","인증 1","sf1|제목"),it("sf2",".row","인증 2","sf2|제목"),it("sf3",".row","인증 3","sf3|제목"),it("sf4",".row","인증 4","sf4|제목")]},
 {id:"news",name:"소식 바로가기",sel:["#news"],nav:["n3a"],f:F("lbNews|섹션 이름"),items:[it("nw1",".nw","카드 1","nw1|제목","nw1d|설명"),it("nw2",".nw","카드 2","nw2|제목","nw2d|설명"),it("nw3",".nw","카드 3","nw3|제목","nw3d|설명")]},
 {id:"custom",m:W("custom.jpg|배경 사진"),name:"맞춤 제작 (OEM)",sel:["#customsec","#custom"],nav:["n2c"],f:F("lbCustom|섹션 이름","c1|큰 제목","c2|본문")},
 {id:"contact",name:"문의",sel:["#contact"],nav:["n3b"],f:F("lbContact|섹션 이름","q1|안내 제목","q2|안내 문구","fName|입력칸 · 성함","fCo|입력칸 · 회사명","fTel|입력칸 · 연락처","fMail|입력칸 · 이메일","fSub|입력칸 · 제목","fMsg|입력칸 · 문의 내용","fSend|버튼","fOkL|접수 완료 메시지","fErr|전송 실패 메시지")}
]},
{id:"about",name:"회사소개",path:"company/",secs:[
 {id:"abhead",name:"상단 사진",fixed:1,m:W("hanriver.jpg|배경 사진"),f:[]},
 {id:"greeting",m:W("greet.png|사진"),name:"인사말",sel:["#greeting"],nav:["n1a"],f:F("ag1|큰 제목","ag2|부제목","agp1|본문 1","agp2|본문 2","agp3|본문 3")},
 {id:"agquote",name:"인용 문구",sel:[".aqt"],f:F("agp4|문구","agS|서명")},
 {id:"biz",m:W("biz1.jpg|사업 현황과 성과","biz2.jpg|사업 현황","biz3.jpg|비전과 사명"),name:"사업 현황",sel:[".biz"],f:[],items:[it("bz1",".bzr","사업 현황과 성과","bz1|제목","bz1p|본문"),it("bz2",".bzr","사업 현황","bz2|제목","bz2s|요약","bz2p1|본문 1","bz2p2|본문 2"),it("bz3",".bzr","비전과 사명","bz3|제목","bz3p|본문")]},
 {id:"tagline",m:W("video/tagline.mp4|배경 영상"),name:"영상 문구",sel:[".tgb"],f:F("tg1|작은 문구","tg2|큰 문구")},
 {id:"history",name:"회사 연혁 (제목)",sel:["#history"],nav:["n1b"],link:"history",f:F("hTit|큰 제목","hSub|부제목")}
]},
{id:"kora",name:"KORA PRO",path:"kora-pro/",secs:[
 {id:"kphead",m:W("kp-h1.jpg|슬라이드 1|o","kp-h2.jpg|슬라이드 2|o","kp-h3.jpg|슬라이드 3|o","kp-h4.jpg|슬라이드 4|o","kp-h5.jpg|슬라이드 5|o","kp-h6.jpg|슬라이드 6|o","kp-h7.jpg|슬라이드 7|o","kp-h8.jpg|슬라이드 8|o"),name:"상단 소개",fixed:1,f:F("kp0|제품 이름","kp1|강조 문구 1","kp2|강조 문구 2","kp3|본문")},
 {id:"kpfeat",m:W("kp-f1a.jpg|고민 5가지 1|o","kp-f1b.jpg|고민 5가지 2|o","kp-f2a.jpg|비즈니스 도구 1|o","kp-f2b.jpg|비즈니스 도구 2|o","kp-c1.jpg|스마트 조리 안내 1|o","kp-c2.jpg|스마트 조리 안내 2|o","video/kp-c3.mp4|스마트 조리 안내 영상|o"),name:"특징",sel:["#kp-feat"],nav:["knF"],f:[],items:[
  it("kp4",".fb","고민 5가지","kp4|제목","kp5|항목 1","kp6|항목 2","kp7|항목 3","kp8|항목 4","kp9|항목 5"),
  it("kp10",".fb","비즈니스 도구","kp10|제목","kp11t|항목 1 · 제목","kp11x|항목 1 · 설명","kp12t|항목 2 · 제목","kp12x|항목 2 · 설명","kp13t|항목 3 · 제목","kp13x|항목 3 · 설명","kp14|마무리 문구"),
  it("kp15",".fb","스마트 조리 안내","kp15|제목","kp16|설명","kp17t|1단계 · 제목","kp17x|1단계 · 설명","kp18t|2단계 · 제목","kp18x|2단계 · 설명","kp19t|3단계 · 제목","kp19x|3단계 · 설명","kp20t|4단계 · 제목","kp20x|4단계 · 설명","kp21t|5단계 · 제목","kp21x|5단계 · 설명","kp22|마무리 문구")]},
 {id:"kpfunc",name:"핵심 기능",sel:["#kp-func"],nav:["knU"],f:F("kp23|큰 제목"),items:[24,25,26,27,28,29].map((n,i)=>tx("kp"+n,".kcard","기능 "+(i+1)))},
 {id:"kpwat",m:W("kp-w1.jpg|슬라이드 1|o","kp-w2.jpg|슬라이드 2|o","kp-w3.jpg|슬라이드 3|o","kp-w4.jpg|슬라이드 4|o","kp-w5.jpg|슬라이드 5|o"),name:"급수 시스템",sel:[".kwat"],f:F("keY|작은 제목","kp30|큰 제목","kp31|설명"),items:[32,33,34].map((n,i)=>tx("kp"+n,".kwc","설치 장소 "+(i+1)))},
 {id:"kpfield",name:"현장",sel:[".kfield"],f:F("keD|작은 제목","kp35|큰 제목"),items:[36,37].map((n,i)=>tx("kp"+n,".kfr","사례 "+(i+1)))},
 {id:"kpsafe",name:"신뢰성",sel:[".ksafe"],f:F("keR|작은 제목","kp38|큰 제목","kp39|설명"),items:[40,41,42,43,44].map((n,i)=>tx("kp"+n,".ksr","항목 "+(i+1)))},
 {id:"kpspec",m:W("kp-spec.jpg|제품 사진"),name:"제품 사양",sel:["#kp-spec"],nav:["knS"],f:F("kp45|큰 제목"),items:Array.from({length:13},(_,i)=>tx("kp"+(46+i),"li","사양 "+(i+1),"이름","값"))},
 {id:"kpcert",name:"인증",sel:[".kcert"],f:F("keC|작은 제목","kp59|큰 제목","kp60|설명"),items:[61,62,63,64].map((n,i)=>tx("kp"+n,".kcr","인증 "+(i+1)))},
 {id:"kpfaq",name:"자주 묻는 질문 (제목)",sel:["#kp-faq"],nav:["knQ"],link:"faq",f:F("keQ|작은 제목","kp65|큰 제목")},
 {id:"kppartner",name:"파트너",sel:["#kp-partner"],nav:["knP"],f:F("kp82|큰 제목","kp83|설명","kp87|마무리 문구"),items:[84,85,86].map((n,i)=>tx("kp"+n,"li","카드 "+(i+1)))}
]},
{id:"pot",name:"종이냄비",path:"paper-pot/",secs:[
 {id:"pphead",m:W("pp-hero.jpg|슬라이드 1|o","pp-hero2.jpg|슬라이드 2|o","pp-hero3.jpg|슬라이드 3|o","pp-hero4.jpg|슬라이드 4|o"),name:"상단 소개",fixed:1,f:F("pp0|페이지 제목","pp1|큰 제목","pp2|설명")},
 {id:"pplist",m:W("pp-r1.jpg|원형 종이냄비","pp-f1.jpg|접이식 종이냄비","pp-s1.jpg|사각 종이냄비"),name:"제품 목록",sel:[".ppl"],f:F("ppn|하단 안내"),items:[it("pr1",".ppc","원형 종이냄비","pr1|이름","pr1d|설명","pr1z|용량 (한 줄에 하나)"),it("pf1",".ppc","접이식 종이냄비","pf1|이름","pf1d|설명","pf1z|용량 (한 줄에 하나)"),it("ps1",".ppc","사각 종이냄비","ps1|이름","ps1d|설명","ps1c|용량 문의 버튼")]},
 {id:"ppban",m:W("pp-hgr.jpg|배경 사진"),name:"쿡인한강라면 배너",sel:[".ppban"],f:F("ph1|제목","ph1d|설명")},
 {id:"ppq",m:W("pp-q.jpg|사진"),name:"제조 기술과 품질",sel:[".ppq"],f:F("pq1|제목","pq1d|본문")},
 {id:"ppcta",name:"맞춤 제작 안내",sel:[".ppcta"],f:F("pc1|제목","pc1d|설명")}
]},
{id:"menu",name:"메뉴 이름",path:"",group:"공통",note:"상단 메뉴, 모바일 메뉴, 푸터에 함께 적용됩니다. 메뉴를 숨겨도 페이지 주소로는 접속할 수 있습니다.",secs:[
 {id:"m1",name:"회사소개",menu:1,f:F("n1|상위 메뉴"),items:[it("n1a","nav","인사말","n1a|메뉴 이름"),it("n1b","nav","회사 연혁","n1b|메뉴 이름")]},
 {id:"m2",name:"제품",menu:1,f:F("n2|상위 메뉴"),items:[it("n2a","nav","KORA PRO","n2a|메뉴 이름"),it("n2b","nav","종이냄비","n2b|메뉴 이름"),it("n2c","nav","OEM","n2c|메뉴 이름")]},
 {id:"m3",name:"고객지원",menu:1,f:F("n3|상위 메뉴"),items:[it("n3a","nav","소식","n3a|메뉴 이름"),it("n3b","nav","문의하기","n3b|메뉴 이름 (버튼에도 표시)")]},
 {id:"m4",name:"KORA PRO 페이지 안 메뉴",fixed:1,note:"작은 섹션 제목에도 함께 표시됩니다.",f:F("knF|특징","knU|기능","knS|사양","knQ|자주 묻는 질문","knP|파트너")}
]},
{id:"footer",name:"회사 정보 (푸터)",path:"",group:"공통",secs:[
 {id:"finfo",name:"회사 정보",fixed:1,f:F("fh1|제목"),items:[["1","상호"],["2","사업자등록번호"],["3","주소"],["4","대표자"],["5","대표 연락처 / 팩스"],["6","대표 이메일"]].map(([n,t])=>it("ci"+n,"p",t,"ci"+n+"|항목 이름","cv"+n+"|내용"))},
 {id:"fetc",name:"그 밖의 푸터 문구",fixed:1,f:F("fh2|회사 메뉴 제목","cr|저작권 문구"),items:[it("fh3","div","소셜 (Social)","fh3|제목","cvS|내용")]}
]}];
window.CIP_MAP=P;
})();
