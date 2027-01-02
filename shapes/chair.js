// 의자: 식탁 의자, 스툴, 바퀴 달린 의자, 바 스툴, 벤치, 접이식, 쉘, 좌식, 유아, 흔들, 캠핑, 둥근 라탄 의자. 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/chair.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const MINE = ['office', 'stool', 'chair', 'barstool', 'bench', 'folding', 'shell', 'floor', 'highchair', 'rocker', 'camping', 'papasan'];
g.Shape.family({
  types: {
    office: '바퀴 달린 사무용, 게이밍 의자', stool: '등받이 없는 낮은 의자(스툴)', chair: '의자',
    barstool: '앉는 면이 높은 바 스툴', bench: '여럿이 앉는 긴 의자(벤치, 피아노 의자)', folding: '다리가 X자로 접히는 접이식 의자', shell: '좌판과 등받이가 한 덩어리인 플라스틱 의자',
    floor: '다리 없이 바닥에 놓는 좌식 의자', highchair: '유아 식탁 의자', rocker: '흔들의자', camping: '천과 접는 틀로 된 캠핑 의자', papasan: '둥근 그릇 모양의 라탄 의자',
  },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이기고, 같은 자리에서 끝나면 위에 적은 것이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['barstool', /(?:^|\s|홈|아일랜드\s?)바\s?(?:스툴|체어|의자)|bar\s?stool|카운터\s?스툴|아일랜드\s?(?:식탁\s?)?의자/],
    ['camping', /캠핑\s?(?:용\s?)?(?:의자|체어)|(?:릴렉스|릴랙스|감독|낚시|비치)\s?(?:의자|체어)|문\s?체어|체어\s?원|camping\s?chair/],
    ['folding', /(?:접이식|접는|접이|폴딩)\s?(?:의자|체어)|folding\s?chair/],
    ['shell', /(?:쉘|셸|에펠|임스|플라스틱|사출)\s?(?:의자|체어)|shell\s?chair/],
    ['floor', /좌식\s?(?:의자|체어)|좌의자|방석\s?의자|등받이\s?방석|floor\s?chair/],
    ['highchair', /하이\s?체어|(?:유아|아기|이유식)\s?(?:용\s?)?(?:식탁\s?)?(?:의자|체어)|아기\s?식탁|high\s?chair/],
    ['rocker', /흔들\s?의자|(?:로킹|락킹|록킹)\s?체어|rocking\s?chair/],
    ['papasan', /파파산(?:\s?라탄)?(?:\s?(?:의자|체어))?|papasan|라탄\s?원형\s?의자|서클\s?체어/],
    ['bench', /벤치(?!\s?프레스)(?:\s?의자)?|bench(?!\s?press)|피아노\s?의자|긴\s?의자/],
    ['office', /(?:시디즈|허먼밀러|에어론|듀오백|게이밍|사무(?:용)?|컴퓨터).*(?:의자|체어)|사무(용)?\s?의자|게이밍\s?의자|컴퓨터\s?의자|오피스\s?체어|office\s?chair|회전\s?의자|시디즈|허먼밀러|에어론|바퀴\s?의자|학생\s?의자/],
    ['stool', /스툴|stool|화장대\s?의자|발받침|오토만/],
    ['chair', /의자|체어|chair/],
  ],
  keys: {
    bent: 'flag',
    chairBack: { none: '등받이 없음', slat: '가로살', spindle: '세로살', panel: '통판', rattan: '라탄', cushion: '쿠션', cross: 'X자', mesh: '메쉬', racing: '어깨가 튀어나온 게이밍 등받이', rail: '윗대만' },
    chairSeat: { flat: '판', cushion: '쿠션', saddle: '가운데가 파인 판', woven: '라탄이나 끈으로 엮음' },
    chairArm: { post: '기둥 위 가로대', loop: '등받이에서 둥글게 이어짐', pad: '쿠션', t: 'T자' },
    campStyle: { quad: '팔걸이와 컵홀더가 있는 접이식', director: '나무 팔걸이의 감독 의자', relax: '등받이가 길고 낮게 눕는 것', moon: '낮고 둥근 것' },
    headrest: 'flag', footRing: 'flag', babyTray: 'flag', folded: 'flag',
  },
  legs: { cantilever: '뒷다리 없이 ㄷ자로 꺾은 철제', wire: '철사로 엮은 받침과 나무 다리', star: '바퀴 없는 다섯 발', rocker: '흔들 다리' },
  rules: `의자: chairBack(등받이. none, slat 가로살, spindle 세로살, panel 통판, rattan, cushion, cross X자, mesh, racing 게이밍, rail 윗대만), chairSeat(앉는 면. flat 판, cushion, saddle 파인 판, woven 엮음), chairArm(팔걸이. post 기둥, loop 둥글게 이어짐, pad 쿠션, t T자)
    headrest(머리받침), footRing(바 스툴 발걸이), babyTray(유아 의자 식판), folded(접어 둔 상태), bent(얇은 나무를 휘어 만든 틀)는 해당할 때만 true. campStyle(캠핑 의자. quad 컵홀더 있는 접이식, director 감독 의자, relax 길게 눕는 것, moon 낮고 둥근 것)`,
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type, wood = { color: '#c79a66', finish: s.color ? 'paint' : 'wood' }, thin = Math.min(w, d, h);
    if (!MINE.includes(t)) return;
    if (s.chairArm) D({ arms: true });
    if (t === 'office') { if (s.chairBack === 'racing') D({ headrest: true, arms: true, color: '#26262a', seatColor: '#b8322c', finish: 'leather' }); D({ legs: 'caster', color: '#33363c', legColor: '#2b2d31', arms: w > 560, finish: 'fabric', chairBack: 'cushion', headrest: h > 1230 }); }
    if (t === 'stool') D({ legs: 'taper', ...wood });
    if (t === 'chair') D({ legs: 'taper', ...wood, seatColor: s.color || '#c79a66', chairBack: 'slat' });
    if (t === 'barstool') D({ legs: 'metal', ...wood, legColor: '#2b2d31', footRing: true, chairBack: h > 880 ? 'rail' : 'none' });
    if (t === 'bench') D({ legs: 'block', ...wood, chairBack: h > 700 ? 'slat' : 'none' });
    if (t === 'folding') D({ legs: 'metal', color: '#3a3d42', finish: 'paint', legColor: '#b9bcc0', folded: thin < 200 });
    if (t === 'shell') { const wood = !s.legs || s.legs === 'wire' || s.legs === 'taper'; D({ legs: 'wire', color: '#f4f3ef', finish: 'paint', legColor: wood ? '#c79a66' : '#b9bcc0', legFinish: wood ? 'wood' : 'metal' }); }
    if (t === 'floor') D({ legs: 'none', color: '#8d8a7c', finish: 'fabric', folded: h < 230 });
    if (t === 'highchair') D({ legs: 'taper', color: '#dcc29a', finish: s.color ? 'paint' : 'wood', babyTray: true, chairBack: 'panel' });
    if (t === 'rocker') D({ legs: 'rocker', ...wood, chairBack: 'spindle', arms: true });
    if (t === 'camping') D({ legs: 'metal', color: '#56634f', finish: 'fabric', legColor: '#2b2d31', legFinish: 'metal', campStyle: h < 560 && Math.abs(w - d) < 150 ? 'moon' : 'quad', folded: thin < 260 && Math.max(w, d, h) > thin * 2.6 });
    if (t === 'papasan') D({ legs: 'none', color: '#b98a5a', finish: 'wood', seatColor: '#e8e0cf' });
    if (['cantilever', 'star'].includes(s.legs)) D({ legFinish: 'metal', legColor: s.legs === 'star' ? '#2b2d31' : '#b9bcc0' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징
    const t = s.type; if (!MINE.includes(t)) return;
    if (t === 'office') { if (/게이밍|레이싱|gaming/.test(q)) s.chairBack = 'racing'; else if (/메쉬|매쉬|mesh|에어론/.test(q)) s.chairBack = 'mesh'; if (/헤드레스트|머리\s?받침|목\s?받침/.test(q)) s.headrest = true; }
    if (t === 'chair' || t === 'bench' || t === 'barstool' || t === 'rocker') {
      if (/라탄|rattan|등나무/.test(q)) s.chairBack = 'rattan'; else if (/윈저|세로\s?살/.test(q)) s.chairBack = 'spindle'; else if (/등받이/.test(q) && t !== 'chair' && !/등받이\s?없/.test(q)) s.chairBack = 'slat';
      if (/캔틸레버|cantilever/.test(q)) s.legs = 'cantilever'; else if (/스태킹|스택|철제|스틸/.test(q) && t !== 'rocker') s.legs = 'metal';
      if (/쿠션|패브릭|가죽|벨벳/.test(q)) s.chairSeat = 'cushion'; else if (/라탄|엮/.test(q) && t !== 'bench') s.chairSeat = 'woven';
    }
    if (t === 'bench' && /피아노/.test(q)) Object.assign(s, { chairBack: 'none', chairSeat: 'cushion' }, s.color ? {} : { color: '#26262a', seatColor: '#1d1d20' });
    if (t === 'barstool' && /회전|가스|높이\s?조절/.test(q)) s.legs = 'pedestal';
    if (t === 'shell' && /회전|바퀴/.test(q)) s.legs = /바퀴/.test(q) ? 'caster' : 'star';
    if (t === 'camping') { if (/감독/.test(q)) s.campStyle = 'director'; else if (/릴렉스|릴랙스|롱\s?체어|하이백/.test(q)) s.campStyle = 'relax'; else if (/문\s?체어|체어\s?원|경량|백패킹/.test(q)) s.campStyle = 'moon'; }
    if (/접은|접힌|접어/.test(q) && (t === 'folding' || t === 'camping' || t === 'floor')) s.folded = true;
  },
});
})(typeof window === 'undefined' ? globalThis : window);
