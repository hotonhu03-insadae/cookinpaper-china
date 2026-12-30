Cook In Paper China – 정적 웹사이트 (업로드용)

1. (index.html을 더블클릭해 PC에서 바로 미리보기도 가능합니다.)
   이 폴더 안의 모든 파일을 서버에 그대로 업로드하세요 (도메인 루트 또는 하위 폴더 모두 가능).
2. 페이지 주소
   /              메인
   /company/      회사소개 (인사말, /company/#history 회사 연혁)
   /kora-pro/     KORA PRO
   /paper-pot/    종이냄비
   /admin/        관리자 페이지
3. 폰트(Noto Sans SC/KR)와 스크롤 스크립트는 /fonts, /js 에 포함되어 있어
   Google·외부 CDN 없이 중국에서도 동작합니다.
4. 관리자 페이지 연결 (Supabase, 최초 1회)
   a. supabase.com 에서 프로젝트를 만들고 Authentication > Users 에서 관리자 계정(이메일+비밀번호)을 추가합니다.
   b. SQL Editor 에서 supabase/setup.sql 전체를 실행하고, 맨 아래 줄의 이메일을 바꿔 관리자로 등록합니다.
   c. js/cms-config.js 에 Project URL 과 Publishable key 를 넣습니다. (Secret key 는 절대 넣지 마세요)
   비워 두면 데모 모드로 동작하며, 문의와 수정 내용은 각자의 브라우저에만 저장됩니다.
5. 아직 필요한 것: 회사 정보(푸터 "待定"), 맞춤 제작·소식 페이지.
   중국 본토 서버 사용 시 ICP 备案 필요, 홍콩 서버는 불필요.
