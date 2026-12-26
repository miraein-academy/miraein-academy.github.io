/* ════════════════════════════════════════════════════════════════════
   일루미대입 · 무료 문항 풀이 / 논술 바로찾기 목차 데이터
   ────────────────────────────────────────────────────────────────────
   ▶ 새 영상·논술을 추가할 때는 아래 배열에 "한 줄"만 넣으면 됩니다.
     (illumi.html 이 이 파일을 읽어 카드·탭·검색을 자동으로 다시 그립니다.)

   ▶ 한 줄 형식
     { id:"고유ID", series:"시리즈번호", cat:"탭이름", title:"제목", tag:"한 줄 설명",
       facts:["핵심사실","정답","오답률 등"], kw:"검색용 낱말...",
       status:"live" | "soon", badge:"카드 오른쪽 배지(선택)", date:"YYYY-MM-DD",
       links:{ shorts:{url:"...", sub:"45초"}, main:{url:"...", sub:"3:28"},
               insta:{url:"..."}, blog:{url:"..."}, form:{url:"..."} } }

   ▶ 규칙
     - links 에는 실제로 공개·확인된 URL만 넣습니다. 모르는 ID는 추측하지 않습니다.
     - 아직 공개 전인 편은 status:"soon" 으로 두고 links 를 비워 둡니다.
       (공개가 확인되면 같은 줄의 status 를 "live" 로 바꾸고 links 를 채웁니다.)
     - cat 은 "수학" | "영어" | "국어" | "인문논술" | "약술형" | "입시특보" 중 하나.
     - 금지: 옛 전화번호, 구 명칭(자기주도학습관리로 통일), 내부 호칭은 넣지 않습니다.
   ════════════════════════════════════════════════════════════════════ */
window.ILLUMI_TABS = ["전체", "수학", "영어", "국어", "인문논술", "약술형", "입시특보"];
window.ILLUMI_UPDATED = "2026-12-26";

window.ILLUMI_VIDEOS = [
  { id:"2027-jeongsi-busan", series:"01", cat:"입시특보", title:"2027 부산권 정시 상담참고표 핵심 정리", tag:"부산대 의예 404점 · 스마트가전 380점 — 부산 99개교 1만 6,083명 실채점 분석", facts:["2027 정시","부산·경남","부산대 의예 404점"], kw:"부산시교육청 정시 상담참고표 입시속보 정시 상담 참고표 배치표 부산대 의예 404 스마트가전 380 합격선 경쟁률", status:"live", badge:"입시속보", date:"2026-12-24", links:{ shorts:{url:"https://www.youtube.com/shorts/vCvM5wUzS5o", sub:"44초"}, insta:{url:"https://www.instagram.com/reel/DhULXiTBpJ1/"} } },

  { id:"2027-math-22", series:"02", cat:"수학", title:"2027 수능 수학 공통 22번", tag:"오답률 93.1% — 주기 3부터 정답 98까지, 세 캐릭터의 세 가지 풀이", facts:["수학 공통","단답형","정답 98","EBSi 오답률 93.1%"], kw:"수학 22번 공통 단답형 수열 주기 3 정답 98 오답률 93.1 세종대왕 부산쌤 AI로봇 캐릭터풀이", status:"live", badge:"오답률 93.1%", date:"2026-12-24", links:{ shorts:{url:"https://www.youtube.com/shorts/faSm1wJuZ58", sub:"51초"}, main:{url:"https://www.youtube.com/watch?v=MDWL1fr_nA8", sub:"3:28"}, insta:{url:"https://www.instagram.com/reel/DhUReuJBxfz/"} } },

  { id:"2027-math-22-ent", series:"예능", cat:"수학", title:"2027 수능 수학 공통 22번 — 예능형 티키타카 파일럿", tag:"세종대왕 5초 포기 · 부산 쌤 3초 컷 지름길 4개 · AI 로봇 함정 검증 — EBS 정석 대신 초간단 직관 풀이", facts:["수학 공통","단답형","정답 98","EBSi 오답률 93.1%","예능형 티키타카"], kw:"수학 22번 예능판 예능형 티키타카 콩트 지름길 4개 주기 3 정답 98 오답률 93.1 세종대왕 부산쌤 AI로봇", status:"live", badge:"예능형 파일럿", date:"2026-12-25", links:{ shorts:{url:"https://www.youtube.com/shorts/epAvcxTMGRs", sub:"57초"}, main:{url:"https://www.youtube.com/watch?v=MDWL1fr_nA8", sub:"3:28"}, insta:{url:"https://www.instagram.com/reel/DhX-UBYPs0L/"} } },

  { id:"2027-math-21", series:"03", cat:"수학", title:"2027 수능 수학 공통 21번", tag:"오답률 97.9% 전체 1위 — g(t)의 다섯 구간부터 정답 135까지", facts:["수학 공통","4점·단답형","정답 135","EBSi 오답률 97.9% · 전체 1위"], kw:"수학 21번 공통 단답형 삼차함수 미분계수 양수 조건 다섯 구간 정답 135 오답률 97.9 전체 1위", status:"live", badge:"전체 1위 · 97.9%", date:"2026-12-24", links:{ shorts:{url:"https://www.youtube.com/shorts/zLOwuPzvXHo", sub:"55초"}, main:{url:"https://www.youtube.com/watch?v=1ac1fq1PO_k", sub:"3:32"}, insta:{url:"https://www.instagram.com/reel/DhUeOrnBzul/"} } },
  { id:"2027-math-21-ent", series:"예능", cat:"수학", title:"2027 수능 수학 공통 21번 — 예능형 티키타카 2탄", tag:"세종대왕 5초 포기 · 부산 쌤 3초 컷 지름길 4개 · AI 로봇 함정 검증 — t²(3−t)=4 하나로 정답 135", facts:["수학 공통","단답형 4점","정답 135","EBSi 오답률 97.9% · 전체 1위","예능형 티키타카"], kw:"수학 21번 예능판 예능형 티키타카 2탄 콩트 지름길 4개 삼차함수 미분계수 양수 조건 정답 135 오답률 97.9 전체 1위 세종대왕 부산쌤 AI로봇", status:"live", badge:"예능형 2탄", date:"2026-12-26", links:{ shorts:{url:"https://www.youtube.com/shorts/qQPC1_lQ2W8", sub:"59초"}, main:{url:"https://www.youtube.com/watch?v=1ac1fq1PO_k", sub:"3:32"}, insta:{url:"https://www.instagram.com/reel/DhZM8H-MDe0/"} } },

  { id:"2027-eng-33", series:"04", cat:"영어", title:"2027 수능 영어 33번 — 빈칸 추론", tag:"오답률 76.7% 영어 1위 — 지문 구조부터 선택지 ①~⑤까지 한 문장도 건너뛰지 않고", facts:["영어","빈칸 추론 3점","정답 ⑤","해설 협조: 배은경 선생님"], kw:"영어 33번 빈칸 추론 오답률 76.7 영어 1위 정답 5 배은경 EBSi 지문 구조", status:"live", badge:"영어 1위 · 76.7%", date:"2026-12-24", links:{ shorts:{url:"https://www.youtube.com/shorts/Y_607xQl8GM", sub:"54초"}, main:{url:"https://www.youtube.com/watch?v=c-9rD2ZZ2Ck", sub:"3:27"}, insta:{url:"https://www.instagram.com/reel/DhUkPmrPkfG/"} } },

  { id:"2027-math-15", series:"05", cat:"수학", title:"2027 수능 수학 공통 15번", tag:"오답률 73.5% — x=0에서 연속일까? 함수의 극한과 연속, 정답 ③ 8", facts:["수학 공통","객관식 4점","정답 ③ 8","EBSi 오답률 73.5%"], kw:"수학 15번 공통 객관식 함수의 극한과 연속 연속 극한 g(x) 정답 3 8 오답률 73.5", status:"live", badge:"오답률 73.5%", date:"2026-12-24", links:{ shorts:{url:"https://www.youtube.com/shorts/DAO4G_oBN34", sub:"58초"}, main:{url:"https://www.youtube.com/watch?v=93tKxcWeCp4", sub:"2:58"}, insta:{url:"https://www.instagram.com/reel/DhU4BwbBDJu/"} } },

  { id:"2027-eng-34", series:"06", cat:"영어", title:"2027 수능 영어 34번 — 빈칸 추론", tag:"오답률 76.5% 영어 2위 — 지문 축부터 선택지 ①~⑤까지 한 문장도 건너뛰지 않고", facts:["영어","빈칸 추론 3점","정답 ③ (짝수형 ②)","해설 협조: 배은경 선생님"], kw:"영어 34번 빈칸 추론 오답률 76.5 영어 2위 정답 3 2 배은경 EBSi 지문", status:"live", badge:"영어 2위 · 76.5%", date:"2026-12-24", links:{ shorts:{url:"https://www.youtube.com/shorts/wLfA2_rj7mI", sub:"58초"}, main:{url:"https://www.youtube.com/watch?v=fbe1xf1TqfA", sub:"3:18"}, insta:{url:"https://www.instagram.com/reel/DhU3p_7BS3q/"} } },

  { id:"2027-kor-12", series:"08", cat:"국어", title:"2027 수능 국어 독서 12번", tag:"오답률 63.5% — 가상 메모리와 TLB, 최다 오답 ④ 33.9%의 함정", facts:["국어 독서","과학·기술 3점","정답 ⑤","해설 협조: 이동진 선생님"], kw:"국어 12번 독서 과학 기술 가상 메모리 TLB 히트 미스 OS 개입 회복 느려짐 정답 5 오답률 63.5 이동진", status:"live", badge:"오답률 63.5%", date:"2026-12-25", links:{ shorts:{url:"https://www.youtube.com/shorts/bS25FjSbYnw", sub:"59초"}, main:{url:"https://www.youtube.com/watch?v=2KxPKCt0zTY", sub:"3:09"}, insta:{url:"https://www.instagram.com/reel/DhX3W2Qsiyq/"} } },

  { id:"2028-essay-01-yonsei", series:"09", cat:"인문논술", title:"2028 연세대 인문논술 — 논술 01탄", tag:"수능최저 신설(국·수 포함 3합 6) · 논술 100% · 334명(+46) · 다면사고형", facts:["연세대(서울)","인문논술","주요 10개 대학 비교","2028 시행계획 기준"], kw:"연세대 2028 인문논술 논술 1탄 수능최저 3합 6 다면사고형 334명 논술 100% 비교표 블로그 희망 대학", status:"live", badge:"2028 논술", date:"2026-12-25", links:{ shorts:{url:"https://www.youtube.com/shorts/KR8oEqRH7XA", sub:"56초"}, main:{url:"https://www.youtube.com/watch?v=jmmI2lUhu44", sub:"3:42"}, insta:{url:"https://www.instagram.com/reel/DhXSASYhNQA/"}, blog:{url:"https://miraein-academy.blogspot.com/2026/12/2028-3-6-10.html", sub:"10개 대학 비교표"}, form:{url:"https://docs.google.com/forms/d/e/1FAIpQLSfZiodJEolMsLWP2NWXNORs3WBwqUdNJatqoXkSK7qIWZOq1w/viewform"} } },

  { id:"2028-essay-01-gachon", series:"10", cat:"약술형", title:"2028 가천대 약술형 논술 — 약술형 01탄", tag:"수능최저 2합 6 강화 · 논술 100% 1,054명 · 주요 20개 대학 비교 (2027 기준 80분·13문항)", facts:["가천대","약술형 논술","2028 시행계획 기준","주요 20개 대학 비교"], kw:"가천대 2028 약술형 논술 1탄 수능최저 2합 6 1,054명 20개 대학 비교 수원대 서경대 삼육대 내신 5등급", status:"live", badge:"2028 약술형", date:"2026-12-25", links:{ shorts:{url:"https://www.youtube.com/shorts/qerMFY_VvW4", sub:"58초"}, main:{url:"https://www.youtube.com/watch?v=A7U3ge0AtP0", sub:"4:55"}, insta:{url:"https://www.instagram.com/reel/DhYCQMWBqK7/"}, form:{url:"https://docs.google.com/forms/d/e/1FAIpQLSfZiodJEolMsLWP2NWXNORs3WBwqUdNJatqoXkSK7qIWZOq1w/viewform" } } },

  { id:"2028-essay-basic-00", series:"11", cat:"인문논술", title:"논술 기본 0강 — 원고지·답안 3원칙 (전 대학 공용)", tag:"논술이 처음이어도 절반은 먹고 들어갑니다 — 묻는 것만 쪼개기 · 주장→근거→연결 3단 문단 · 원고지·분량 감점 피하기", facts:["논술 기본 필수 강의","전 대학 공용 기초","원고지·답안 3원칙"], kw:"논술 기본 0강 원고지 답안 3원칙 전 대학 공용 기초 묻는 것만 쪼개서 답하기 주장 근거 연결 3단 문단 분량 90~100%", status:"live", badge:"논술 기본 0강", date:"2026-12-25", links:{ main:{url:"https://www.youtube.com/watch?v=_vMLqGVpxx4", sub:"4:08"}, form:{url:"https://docs.google.com/forms/d/e/1FAIpQLSfZiodJEolMsLWP2NWXNORs3WBwqUdNJatqoXkSK7qIWZOq1w/viewform" } } },

  { id:"2028-essay-basic-01-yonsei", series:"12", cat:"인문논술", title:"연세대 논술 1강 — 다면사고형 4단계 + 1분 미니 실전", tag:"다면사고형, 이렇게 하면 되겠다! — 태그→비교표→도표 연결→종합 판단 · 탈락 답안 vs 합격 3문장", facts:["연세대(서울)","인문논술 기본 필수 강의","수능최저 3합 6 신설 · 334명(+46)"], kw:"연세대 논술 1강 다면사고형 4단계 태그 비교표 도표 연결 종합 판단 1분 미니 실전 AI 학습 도구 수능최저 3합 6 334명", status:"live", badge:"연세대 1강", date:"2026-12-25", links:{ main:{url:"https://www.youtube.com/watch?v=R2onnc2BHT8", sub:"5:06"}, form:{url:"https://docs.google.com/forms/d/e/1FAIpQLSfZiodJEolMsLWP2NWXNORs3WBwqUdNJatqoXkSK7qIWZOq1w/viewform" } } },
  { id:"2028-essay-basic-02-korea", series:"13", cat:"인문논술", title:"고려대 논술 1강 — 80분, 제시문 5개 중 3개만 고르기 (4단계 루틴 + 1분 미니 실전)", tag:"뷔페 접시에 반찬 5개 중 3개만 — 1줄 태그→처방전→줄다리기→시간표 · 탈락 답안 vs 합격 3문장", facts:["고려대(서울)","인문논술 기본 필수 강의","수능최저 4합 8 + 한국사 4 · 367명(+16)"], kw:"고려대 논술 1강 인문논술 80분 5개 중 3개 고르기 처방전 줄다리기 700±50자 4단계 루틴 전동 킥보드 탈락 답안 합격 3문장 수능최저 4합 8 367명", status:"live", badge:"고려대 1강", date:"2026-12-26", links:{ main:{url:"https://www.youtube.com/watch?v=sZjqAXVcRUU", sub:"5:07"}, form:{url:"https://docs.google.com/forms/d/e/1FAIpQLSfZiodJEolMsLWP2NWXNORs3WBwqUdNJatqoXkSK7qIWZOq1w/viewform"} } },
  { id:"2027-math-5to3-ent", series:"예능", cat:"수학", title:"2027 수능 수학 [5→3등급 탈출 로드맵] — 예능형 티키타카 3탄", tag:"대학 1등급만 갑니꺼? 3등급만 받아도 갈 대학 천진데! — 90% 넘는 킬러 3개는 쿨하게 패스, 40%대부터 줍기, 60%대 얹기 3단 로드맵", facts:["수학 전 문항","킬러 3개 패스 → 40%대(4→3) → 60%대(3→2)","EBSi 입력 표본 기준","예능형 티키타카 3탄"], kw:"수학 5→3등급 탈출 로드맵 5to3 예능판 예능형 3탄 킬러 패스 쿨하게 패스 공통 21번 22번 선택 30번 확통 미적 기하 공통 10번 14번 선택 27번 공통 13번 20번 40%대 60%대 EBSi 오답률 등급 구간 부산사투리 세종대왕 부산쌤 AI로봇", status:"live", badge:"5→3 로드맵", date:"2026-12-26", links:{ shorts:{url:"https://www.youtube.com/shorts/QYzR5deeKQM", sub:"55초"}, insta:{url:"https://www.instagram.com/reel/DhZSh47hxOE/"}, ask:{url:"https://docs.google.com/forms/d/e/1FAIpQLSeNVAqx5qiVFQfd-MFe3ROT-lvNXc2faKHpQ66yeaW_va1DqA/viewform"} } },
];
