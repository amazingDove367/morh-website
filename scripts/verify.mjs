// 브라우저 검증: node scripts/verify.mjs [base]   (npm run build && npm run preview 실행 중, 시스템 Chrome 사용)
// 홈 장면 · 상세페이지 · 후기 · 주문 체험 · 다국어/RTL · 모바일 · 키보드 · 측정 이벤트 · 개인정보 전송 여부
import { chromium } from 'playwright-core';

const BASE = process.argv[2] || process.env.BASE || 'http://127.0.0.1:4321';
let pass = 0, fail = 0;
const ok = (name, cond, info = '') => {
  if (cond) pass++; else fail++;
  console.log(`${cond ? '✓' : '✗'} ${name}${!cond && info ? `  → ${typeof info === 'string' ? info : JSON.stringify(info)}` : ''}`);
};

const browser = await chromium.launch({ channel: 'chrome' });
const DESKTOP = { viewport: { width: 1440, height: 900 } };
const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

async function open(path, opts = DESKTOP) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [], requests = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => requests.push(r.url()));
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  return { ctx, page, errors, requests };
}
const overflowX = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/* ───────── 홈 장면 ───────── */
async function scrollToP(page, p) {
  await page.evaluate((p) => {
    const sec = document.querySelector('[data-ritual]');
    const top0 = document.querySelector('.morh-header').offsetHeight;
    const H = document.querySelector('[data-stage]').clientHeight;
    const u = window.__ritualToRaw ? window.__ritualToRaw(p) : p; // 한국어 긴 타임라인: 장면 진행도 → 스크롤 비율
    scrollTo(0, Math.round(sec.getBoundingClientRect().top + scrollY - top0 + u * (sec.offsetHeight - H)));
  }, p);
  await page.waitForTimeout(450); // 보간이 목표에 도착할 때까지
  return page.evaluate(() => window.__ritual());
}

for (const [label, opts] of [['데스크톱', DESKTOP], ['모바일', MOBILE]]) {
  const { ctx, page, errors } = await open('/', opts);
  await page.waitForTimeout(800);
  let s = await scrollToP(page, 0);
  ok(`[홈 ${label}] 첫 화면: 닫힌 제품 + 14 DAYS, 모래시계 없음`, s.jar.closed > 0.99 && !s.glass.visible && (await page.isVisible('[data-days]')));
  s = await scrollToP(page, 0.16);
  ok(`[홈 ${label}] 회전·열림: 열린 용기 사진으로 전환, 대각선 기울기`, s.jar.open > 0.99 && s.jar.ang < -15, s.jar);
  s = await scrollToP(page, 0.3);
  ok(`[홈 ${label}] 크림 낙하: 줄기 x = 모래시계 중심 x (±2px)`, s.pour && Math.abs(s.pour.x - s.glass.x) <= 2, { pour: s.pour, glass: s.glass.x });
  ok(`[홈 ${label}] 크림 낙하: 용기 입구 → 모래시계 입구 → 크림 표면으로 연결`, s.pour && s.pour.top <= s.pour.seamY + 1 && s.pour.seamY < s.glass.mouthY && Math.abs(s.pour.bottom - s.pour.surfaceY) < 2, s.pour);
  ok(`[홈 ${label}] 크림 낙하: 위쪽 벌브가 채워지는 중`, s.upFrac > 0.1 && s.upFrac < 1 && s.loFrac === 0, s);
  s = await scrollToP(page, 0.52);
  ok(`[홈 ${label}] 확대: 제품이 화면 위로 퇴장, 모래시계 확대, 외부 크림 줄기 끝남`, s.jar.bottom < 0 && s.glass.g > 0.3 && !s.pour, { jar: s.jar.bottom, g: s.glass.g });
  const days = [];
  for (let p = 0.56; p <= 0.885; p += 0.0125) { const st = await scrollToP(page, p); days.push([st.day, st.upFrac, st.loFrac]); }
  ok(`[홈 ${label}] 14일: 날짜 01 → 14 순서대로 증가`, days[0][0] === 1 && days.at(-1)[0] === 14 && days.every((d, i) => i === 0 || d[0] >= days[i - 1][0]), days.map((d) => d[0]).join(','));
  ok(`[홈 ${label}] 14일: 위쪽 감소·아래쪽 증가, 합계 일정(같은 진행도)`, days.every((d, i) => Math.abs(d[1] + d[2] - 1) < 1e-6 && (i === 0 || d[2] >= days[i - 1][2])));
  const at7 = await scrollToP(page, 0.73);
  ok(`[홈 ${label}] 14일: DAY 07 에서 머무름(진하게 표시)`, at7.day === 7 && !(await page.getAttribute('[data-day]', 'class')).includes('is-passing'));
  s = await scrollToP(page, 0.99);
  const cta = page.locator('.ritual__cta');
  ok(`[홈 ${label}] 마지막: 위는 비고 아래에 모임 + 카피·버튼 표시`, s.upFrac === 0 && s.loFrac === 1 && (await cta.isVisible()) && (await page.textContent('.ritual__headline')).length > 0);
  const box = await cta.boundingBox();
  const glassRight = s.glass.right, glassLeft = s.glass.left;
  ok(`[홈 ${label}] 마지막: 모래시계와 카피가 겹치지 않음`, label === '모바일' ? box.y > s.glass.bottom + 4 - 30 /* 헤더 보정 */ : box.x > glassRight || box.x + box.width < glassLeft, { box, glassLeft, glassRight });
  // 역방향
  const fwd = await scrollToP(page, 0.3);
  await scrollToP(page, 0.8);
  const back = await scrollToP(page, 0.3);
  ok(`[홈 ${label}] 역방향 스크롤: 같은 위치에서 같은 상태`, JSON.stringify(fwd) === JSON.stringify(back));
  ok(`[홈 ${label}] 가로 넘침 없음`, (await overflowX(page)) <= 0);
  // 고정 해제 → 브랜드 소개·푸터
  await page.evaluate(() => document.querySelector('#about').scrollIntoView());
  await page.waitForTimeout(300);
  ok(`[홈 ${label}] 장면 뒤 브랜드 소개·푸터로 이어짐`, (await page.isVisible('#about-title')) && (await page.locator('.morh-footer').count()) === 1);
  ok(`[홈 ${label}] 콘솔 오류 없음`, errors.length === 0, errors);
  // 한국어 자막: DAY 01–14 자막 하나, 세 수치가 함께 변함, 날짜·자막은 모래시계를 가리지 않음, 마지막 화면과 겹치지 않음
  const capAt = async (p) => { const st = await scrollToP(page, p); await page.waitForTimeout(300); return page.evaluate((st) => {
    const b = (q) => document.querySelector(q).getBoundingClientRect();
    const stageTop = b('[data-stage]').top;
    return { day: st.day, on: [...document.querySelectorAll('[data-cap].is-on')].map((c) => c.dataset.cap), caps: Number(getComputedStyle(document.querySelector('[data-caps]')).opacity),
      dots: document.querySelectorAll('[data-dots]').length, fin: Number(getComputedStyle(document.querySelector('[data-final]')).opacity),
      fixedB: b('[data-counter]').bottom - stageTop, nums: [...document.querySelectorAll('[data-count]')].map((e) => e.textContent), num: document.querySelector('[data-count]').textContent, small: document.querySelector('[data-cap-small]').classList.contains('is-on'), capsT: b('[data-caps]').top - stageTop, capsB: b('[data-caps]').bottom - stageTop, capsR: b('[data-caps]').right,
      gTop: st.glass.top, gBottom: st.glass.bottom, gLeft: st.glass.left, H: st.H, mobile: st.W < 720 };
  }, st); };
  const c1 = await capAt(0.62), c2 = await capAt(0.8), c3 = await capAt(0.86), cf = await capAt(0.99);
  const mid = (n, lo, hi) => { const v = parseFloat(n.replace('−', '-')); return v > lo && v < hi; };
  ok(`[홈 ${label}] 자막: DAY 01–14 피부 밝기 0.0→10.0% · 멜라닌 0.0→−7.4% · 광택도 0.0→+21.5% 함께 변함, 점 14개 없음`, [c1, c2, c3].every((c) => c.on.join() === '14' && c.small && c.dots === 0) && c1.caps === 1 && mid(c1.nums[0], 0, 10) && mid(c2.nums[1], -7.4, 0) && mid(c2.nums[2], 0, 21.5) && c3.nums.join() === '10.0%,−7.4%,+21.5%', { c1: c1.nums, c2: c2.nums, c3: c3.nums });
  ok(`[홈 ${label}] 날짜·자막이 모래시계를 가리지 않음`, [c1, c2, c3].every((c) => c.mobile ? c.fixedB <= c.gTop && c.capsT >= c.gBottom && c.capsB <= c.H : c.capsR <= c.gLeft + 4), c2);
  ok(`[홈 ${label}] 마지막 화면은 DAY 14 자막이 사라진 뒤 표시(겹치지 않음)`, c3.fin === 0 && cf.caps === 0 && cf.fin > 0.99, { c3: c3.fin, cfCaps: cf.caps });
  ok(`[홈 ${label}] 마지막 문구: care, not cover · 가리기 바쁘던 지난날, / 보여 주고 싶은 피부로 · MORH, 피부 변화의 시작`, (await page.evaluate(() => document.querySelector('.ritual__final').innerText)).replace(/\s+/g, ' ').includes('care, not cover 가리기 바쁘던 지난날, 보여 주고 싶은 피부로 MORH, 피부 변화의 시작 14일간의 피부 변화 보기'));
  if (label === '데스크톱') {
    await scrollToP(page, 0.99);
    const attrs = await cta.evaluate((a) => [a.dataset.ga, a.dataset.gaCtaLocation]);
    await Promise.all([page.waitForURL(/\/product\/#skin$/), cta.click()]);
    await page.waitForTimeout(400);
    ok('[홈] 마지막 버튼 "14일간의 피부 변화 보기" → 상품 #skin (추적 속성 유지)', page.url().endsWith('/product/#skin') && attrs.join() === 'cta_click,ritual_final' && (await page.evaluate(() => { const t = document.querySelector('#skin').getBoundingClientRect().top; return t >= 0 && t < innerHeight; })), attrs);
  }
  await ctx.close();
}

// 움직임 줄이기 · 화면 크기 변경
{
  const ctx = await browser.newContext({ ...DESKTOP, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const st = await page.evaluate(() => ({
    cls: document.documentElement.className,
    canvas: getComputedStyle(document.querySelector('[data-canvas]')).display,
    glass: document.querySelector('.ritual__glass img').getBoundingClientRect().height,
    cta: !!document.querySelector('.ritual__cta[href$="/product/#skin"]'),
    h: document.querySelector('[data-ritual]').offsetHeight,
    list: [...document.querySelectorAll('.ritual__cap')].map((e) => [e.innerText.replace(/\s+/g, ' '), getComputedStyle(e).opacity, e.getBoundingClientRect().height > 0]),
    fin: document.querySelector('.ritual__final').innerText.replace(/\s+/g, ' '),
  }));
  ok('[홈] 움직임 줄이기: 정적 장면(캔버스 없음, DAY 14 모래시계 사진, 카피·버튼, 고정 구간 없음)', st.cls.includes('reduce-motion') && st.canvas === 'none' && st.glass > 100 && st.cta && st.h < 3000, st);
  ok('[홈] 움직임 줄이기: 자막 1개(최종 숫자 10.0% 개선·멜라닌·광택도) + 마지막 문구를 정적 목록으로', st.list.length === 1 && st.list.every((l) => l[1] === '1' && l[2]) && st.list[0][0].includes('피부 밝기가 10.0% 개선됐어요') && st.list[0][0].includes('멜라닌 지수 −7.4% · 피부 광택도 +21.5%') && st.fin.includes('가리기 바쁘던 지난날, 보여 주고 싶은 피부로'), st.list);
  await ctx.close();
  const { ctx: c2, page: p2 } = await open('/', DESKTOP);
  for (const vp of [{ width: 1024, height: 700 }, { width: 1920, height: 1080 }, { width: 844, height: 390 }, { width: 390, height: 844 }]) {
    await p2.setViewportSize(vp);
    const s = await scrollToP(p2, 0.3);
    ok(`[홈] ${vp.width}×${vp.height}: 줄기와 모래시계 정렬 유지, 가로 넘침 없음`, s.pour && Math.abs(s.pour.x - s.glass.x) <= 2 && (await overflowX(p2)) <= 0, s.pour);
  }
  await c2.close();
}

// 홈 개편(한국어): 첫 화면 한 줄 · 4주 패널 · About 슬로건 굵게 · 다른 언어 영향 없음
for (const [label, opts] of [['데스크톱', DESKTOP], ['모바일', MOBILE]]) {
  const { ctx, page } = await open('/', opts);
  await page.waitForTimeout(500);
  const h = await page.evaluate(() => {
    const b = (q) => document.querySelector(q).getBoundingClientRect();
    return { lead: document.querySelector('[data-lead]').textContent, leadT: b('[data-lead]').top, subB: b('[data-sub]').bottom, jarT: b('[data-lid]').top, leadB: b('[data-lead]').bottom };
  });
  ok(`[홈 ${label}] 첫 화면: 14 DAYS 제목 아래 한 줄(제품과 겹치지 않음)`, h.lead === '피부 밝기 +10.0%, 멜라닌 지수 −7.4%' && h.leadT > h.subB && h.leadB < h.jarT, h);
  await ctx.close();
}
{
  const { ctx, page } = await open('/');
  const w = await page.evaluate(() => {
    const y = (q) => document.querySelector(q).getBoundingClientRect().top + scrollY;
    const s = document.querySelector('.week4');
    return { after: y('.week4') > y('[data-ritual]') && y('.week4') < y('#about'), text: s.innerText.replace(/\s+/g, ' '), href: s.querySelector('a').getAttribute('href'), ga: s.querySelectorAll('[data-ga]').length,
      down: [...s.querySelectorAll('.st-down')].map((e) => getComputedStyle(e).color),
      strong: getComputedStyle(document.querySelector('.about__sub-strong')).fontWeight, strongTxt: document.querySelector('.about__sub-strong').textContent, sub: document.querySelector('.about__sub').textContent,
      card: document.querySelector('.about__card').getAttribute('href') };
  });
  ok('[홈] 4주 패널: 모래시계 구간 다음, 숫자 2개(줄어든 숫자 Imperial Plum)·버튼 → /product/#record·각주', w.after && w.text.includes('4주 후, 달라진 아침 화장') && w.text.includes('기록 자세히 보기') && w.text.includes('5.2회 → 2.1회') && w.text.includes('4분 → 30초') && !w.text.includes('쿠션은 그대로 써요.') && w.text.includes('20–45세 여성 32명') && w.href.endsWith('/product/#record') && w.ga === 1 && w.down.every((c) => c === 'rgb(75, 13, 80)'), w);
  ok('[홈] About: "빛을 입은 아름다움"만 SemiBold(캠페인 문장 삭제) · 제품 카드 링크 /product/', w.strong === '600' && w.strongTxt === '빛을 입은 아름다움' && w.sub === '빛을 입은 아름다움' && w.card.endsWith('/product/'), w);
  await ctx.close();
  const { ctx: c2, page: p2 } = await open('/en/');
  const en = await p2.evaluate(() => ({ extra: document.querySelectorAll('[data-lead], [data-caps], [data-dots], .week4, .about__sub-strong').length, cta: document.querySelector('.ritual__cta').getAttribute('href'), timeline: document.querySelector('[data-ritual]').dataset.timeline ?? null }));
  ok('[홈 en] 다른 언어 홈은 기존 그대로(추가 문구·4주 패널 없음, 버튼 → /en/product/, 기존 타임라인)', en.extra === 0 && en.cta.endsWith('/en/product/') && en.timeline === null, en);
  await c2.close();
}

/* ───────── 상세페이지 ───────── */
{
  const { ctx, page, errors, requests } = await open('/product/');
  const txt = (s) => page.textContent(s);
  ok('[상세] 기준가 59,000원 취소선 · 첫 구매 혜택가 41,300원 · 30%', (await txt('[data-base-price]')) === '59,000원' && (await page.evaluate(() => document.querySelector('[data-base-price]').tagName)) === 'S' && (await txt('[data-first-price]')) === '41,300원' && (await txt('.pp__price .pp__pct')) === '30%');
  ok('[상세] 첫 구매 조건 안내가 가격 바로 아래', (await page.locator('.pp__price .pp__note').count()) === 1);
  ok('[상세] 배송비 안내(3,000원 · 도서산간 총 5,000원)', (await txt('.pp__ship')).includes('3,000원') && (await txt('.pp__ship')).includes('5,000원'));
  await page.click('[data-qty="1"]');
  ok('[상세] 수량 +1 → 총액 82,600원, 구매 링크 qty=2&set=single', (await txt('.pp__total [data-total]')) === '82,600원' && (await page.getAttribute('#cta-main', 'href')).endsWith('/checkout/?qty=2&set=single'));
  // 구매후기 요약 위치·수치
  const order = await page.evaluate(() => {
    const y = (s) => document.querySelector(s).getBoundingClientRect().top + scrollY;
    return { grid: y('.pdp__grid'), summary: y('[data-review-summary]'), tabs: y('[data-tabs]') };
  });
  ok('[상세] 순서: 갤러리·구매 정보 → 구매후기 요약 → 탭', order.grid < order.summary && order.summary < order.tabs, order);
  const nums = await page.evaluate(() => ({
    avg: document.querySelector('[data-rs-average]').textContent,
    count: Number(document.querySelector('[data-rs-count]').dataset.rsCount),
    tab: Number(document.querySelector('[data-tab-count]').textContent),
    items: document.querySelectorAll('[data-review-list] > li').length,
    notices: document.querySelectorAll('[data-sample-notice]').length,
    panel: document.querySelector('.pp__rating').textContent,
  }));
  ok('[상세] 평균 5.0 · 14건이 요약·탭·목록·패널에서 일치', nums.avg === '5.0' && nums.count === 14 && nums.tab === 14 && nums.items === 14 && nums.panel.includes('5.0') && nums.panel.includes('14'), nums);
  ok('[상세] 샘플 후기 안내 문구 없음', nums.notices === 0);
  // 텍스처
  await page.click('#acc-texture-btn');
  await page.waitForTimeout(400);
  const tex = await page.evaluate(() => ({ texVisible: !document.querySelector('[data-pg-tex]').hidden, orbit: document.querySelector('[data-pg-orbit]').hidden, zoom: document.querySelector('[data-pg-zoom]').hidden, productHidden: [...document.querySelectorAll('[data-pg-img]')].every((i) => i.hidden) }));
  ok('[상세] THE TEXTURE: 크림 사진으로 전환, 360 대신 확대 슬라이더', tex.texVisible && tex.orbit && !tex.zoom && tex.productHidden, tex);
  await page.fill('[data-pg-range]', '3'); await page.dispatchEvent('[data-pg-range]', 'input');
  await page.evaluate(() => document.querySelector('[data-pg-stage]').scrollIntoView({ block: 'center' }));
  const stage = await page.locator('[data-pg-stage]').boundingBox();
  await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2);
  await page.mouse.down(); await page.mouse.move(stage.x + stage.width / 2 + 120, stage.y + stage.height / 2 + 60, { steps: 6 }); await page.mouse.up();
  const tr = await page.evaluate(() => document.querySelector('[data-pg-tex]').style.transform);
  ok('[상세] 텍스처 확대 3× + 드래그로 이동', /scale\(3\)/.test(tr) && /translate\(1\d\dpx, \d+px\)/.test(tr), tr);
  await page.click('#acc-texture-btn');
  const back = await page.evaluate(() => ({ tex: document.querySelector('[data-pg-tex]').hidden, orbit: document.querySelector('[data-pg-orbit]').hidden, zoom: document.querySelector('[data-pg-zoom]').hidden }));
  ok('[상세] THE TEXTURE 닫기: 제품 사진·360 복귀, 슬라이더 숨김', back.tex && !back.orbit && back.zoom, back);
  // 후기 탭 이동·페이지
  await page.click('.rs__all');
  await page.waitForTimeout(700);
  const rv = await page.evaluate(() => ({ sel: document.querySelector('#tab-reviews').getAttribute('aria-selected'), detailHidden: document.querySelector('#panel-detail').hidden, visible: [...document.querySelectorAll('[data-review-list] > li')].filter((l) => !l.hidden).length, top: document.querySelector('#reviews-list').getBoundingClientRect().top }));
  ok('[상세] 전체 후기 보기 → 구매후기 탭, 상세 설명 숨김, 5개 표시', rv.sel === 'true' && rv.detailHidden && rv.visible === 5, rv);
  await page.click('[data-page-go="2"]');
  await page.waitForTimeout(700);
  const p2 = await page.evaluate(() => ({ first: [...document.querySelectorAll('[data-review-list] > li')].find((l) => !l.hidden).id, cur: document.querySelector('[aria-current="page"][data-page-go]').dataset.pageGo, top: document.querySelector('#reviews-list').getBoundingClientRect().top, focus: document.activeElement.id }));
  ok('[상세] 2페이지 이동: 6~10번째 후기(s12부터), 목록 시작점(고정 헤더·탭 바로 아래)으로 이동·포커스', p2.first === 'review-s12' && p2.cur === '2' && p2.top >= 100 && p2.top <= 260 && p2.focus === 'reviews-list', p2);
  // 사진 확대 모달(사진 2장 후기 s09 는 3페이지)
  await page.click('[data-page-go="3"]'); await page.waitForTimeout(500);
  const thumb = page.locator('[data-review-list] > li:not([hidden]) [data-review-open="s09"]').first();
  await thumb.click();
  await page.waitForTimeout(200);
  const lb1 = await page.evaluate(() => ({ open: document.querySelector('[data-lightbox]').open, count: document.querySelector('[data-lb-count]').textContent, alt: document.querySelector('[data-lb-img]').alt }));
  await page.keyboard.press('ArrowRight');
  const lb2 = await page.evaluate(() => document.querySelector('[data-lb-count]').textContent);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  const lb3 = await page.evaluate(() => ({ open: document.querySelector('[data-lightbox]').open, focus: document.activeElement?.dataset?.reviewOpen }));
  ok('[상세] 후기 사진 확대: 여러 장 →, Esc 로 닫기, 포커스 복원', lb1.open && lb1.count === '1 / 2' && lb2 === '2 / 2' && !lb3.open && !!lb3.focus && lb1.alt.startsWith('후기 사진 — '), { lb1, lb2, lb3 });
  // 탭 키보드
  await page.focus('#tab-reviews'); await page.keyboard.press('ArrowLeft');
  ok('[상세] 탭 키보드(←/→) 이동', (await page.getAttribute('#tab-detail', 'aria-selected')) === 'true' && (await page.evaluate(() => document.activeElement.id)) === 'tab-detail');
  // 정보 아코디언 해시
  await page.goto(BASE + '/product/#info-shipping', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  ok('[상세] #info-shipping 링크 → 배송비 안내 펼침', await page.evaluate(() => document.querySelector('#info-shipping').open));
  ok('[상세] 제품 정보 6항목 + 미확정 항목 표시', (await page.locator('.pi__item').count()) === 6 && (await page.locator('.pi__table .pending').count()) >= 5);
  const ld = await page.evaluate(() => JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent));
  ok('[상세] 구조화 데이터에 가격·평점·후기 없음', !ld.offers && !ld.aggregateRating && !ld.review, Object.keys(ld));
  ok('[상세] 외부 요청 없음(분석 도구 미설정)', requests.every((u) => u.startsWith(BASE)), requests.filter((u) => !u.startsWith(BASE)));
  ok('[상세] 콘솔 오류 없음', errors.length === 0, errors);
  await ctx.close();
}
// 모바일 상세
{
  const { ctx, page } = await open('/product/', MOBILE);
  const m = await page.evaluate(() => { const ul = document.querySelector('.rs__photos'); return { sw: ul.scrollWidth, cw: ul.clientWidth }; });
  ok('[상세 모바일] 포토 후기 가로 스와이프(목록만 가로 스크롤)', m.sw > m.cw && (await overflowX(page)) <= 0, m);
  await page.evaluate(() => document.querySelector('.rs__photos').scrollBy(200, 0));
  await page.locator('.rs__thumb').first().scrollIntoViewIfNeeded();
  await page.locator('.rs__thumb').first().tap();
  await page.waitForTimeout(300);
  const lb = await page.evaluate(() => { const d = document.querySelector('[data-lightbox]').getBoundingClientRect(); const c = document.querySelector('[data-lb-close]').getBoundingClientRect(); const i = document.querySelector('[data-lb-img]').getBoundingClientRect(); return { d: [d.top, d.bottom, d.left, d.right], c: [c.top, c.right], i: [i.top, i.bottom], vh: innerHeight, vw: innerWidth }; });
  ok('[상세 모바일] 확대 사진·닫기 버튼이 화면 안', lb.d[0] >= 0 && lb.d[1] <= lb.vh && lb.d[2] >= 0 && lb.d[3] <= lb.vw && lb.c[0] >= 0 && lb.c[1] <= lb.vw && lb.i[1] <= lb.vh, lb);
  await page.click('[data-lb-close]');
  await page.evaluate(() => document.querySelector('[data-tabs]').scrollIntoView());
  await page.waitForTimeout(400);
  ok('[상세 모바일] 하단 구매 바(본문 버튼이 지나간 뒤 표시)', await page.evaluate(() => document.querySelector('[data-buybar]').classList.contains('is-visible')));
  await ctx.close();
}
// 상품 페이지(한국어, 2026-11 상세 설명 개편): 첫 화면은 제품명 · 갤러리는 바로 정면 사진 · 광고별 상세 첫 화면 · 순서 · 다른 언어 영향 없음
{
  const { ctx, page, errors } = await open('/product/');
  const top = await page.evaluate(() => ({
    title: document.querySelector('#product-title').textContent.trim(), titleFs: getComputedStyle(document.querySelector('#product-title')).fontSize,
    tagline: document.querySelector('.pp__tagline [lang="en"]')?.textContent, old: document.querySelectorAll('.pp__key, .pp-hero, .pp__chip, #self-check, .moist').length,
    views: [...document.querySelectorAll('[data-pg-img]')].map((e) => e.dataset.view).join(), count: document.querySelector('[data-pg-count]').textContent.trim(),
    first: (() => { const i = document.querySelector('[data-pg-img="0"]'); return !i.hidden && i.complete && i.naturalWidth > 0 && getComputedStyle(i).opacity === '1'; })(),
  }));
  ok('[상품] 첫 화면: 제품명(20px)·영문 한 줄, 키 카피·증거 칩·셀프 체크·촉촉함 섹션 없음', top.title === 'MORH 모르 미백크림' && top.titleFs === '20px' && top.tagline === 'A moment for your daily ritual.' && top.old === 0, top);
  ok('[상품] 갤러리: 페이지를 열면 바로 정면 제품 사진(01 / 05, 360 누르지 않아도 보임)', top.views === 'front,right,back,left,top' && top.count === '01 / 05' && top.first, top);
  const order = await page.evaluate(() => {
    const y = (s) => document.querySelector(s).getBoundingClientRect().top + scrollY;
    return [y('[data-review-summary]'), y('[data-tabs]'), y('[data-head="elevator"]'), y('.dt-offer'), y('#dt-target-title'), y('#dt-pain-title'), y('#dt-usp-title'), y('#dt-skin-title'), y('#record'), y('#dt-moist-title'), y('#dt-use-title'), y('.dt-final'), y('.fq'), y('[data-product-info]')];
  });
  ok('[상품] 상세 설명 순서: 광고별 첫 화면 → 첫 구매 혜택 → 타깃 → 고민 → POINT 01~04 → 사용법 → 마무리 혜택 → FAQ → 제품 정보', order.every((v, i) => i === 0 || v > order[i - 1]), order);
  const d = await page.evaluate(() => ({
    heads: [...document.querySelectorAll('[data-head]')].filter((e) => !e.hidden).map((e) => e.dataset.head).join(),
    text: document.querySelector('[data-detail]').innerText.replace(/\s+/g, ' '),
    tiers: [...document.querySelectorAll('.dt-tier')].map((e) => e.innerText.replace(/\s+/g, ' ')),
  }));
  ok('[상품] 광고 값 없이 들어오면 기본 첫 화면(14일 밝기 +10.0%) 하나만', d.heads === 'elevator' && d.text.includes('14일, 피부 밝기 +10.0%'), d.heads);
  ok('[상품] 수치: 밝기 +10.0% · 광택도 +21.5% · 멜라닌 −7.4% · 경피수분손실량 −19.2% · 4분 → 30초 · 컨실러 5.2회 → 2.1회 (5.2% 없음)', ['+10.0%', '+21.5%', '−7.4%', '−19.2%', '30초', '2.1회', '1.8단계'].every((x) => d.text.includes(x)) && !d.text.includes('5.2%'), d.text.slice(0, 200));
  ok('[상품] 첫 구매 혜택: 1개 30% · 2개 세트 40% · 3개 세트 50%(개당 최저가)', d.tiers.length === 3 && d.tiers[0].includes('30%') && d.tiers[0].includes('41,300원') && d.tiers[1].includes('40%') && d.tiers[1].includes('70,800원') && d.tiers[2].includes('50%') && d.tiers[2].includes('88,500원') && d.tiers[2].includes('개당 최저가'), d.tiers);
  await page.click('.dt-offer .dt-cta');
  await page.waitForTimeout(400);
  const off = await page.evaluate(() => ({ top: Math.round(document.querySelector('#buy-options').getBoundingClientRect().top), ev: window.__events.filter((e) => e[0] === 'cta_click').map((e) => e[1].cta_location) }));
  ok('[상품] 혜택 버튼 → 구성 선택으로 이동, cta_click · detail_offer', off.top >= 0 && off.top < 200 && off.ev.includes('detail_offer'), off);
  ok('[상품] 새 사진 자리: 파일이 없으면 빈 박스(깨진 이미지 없음)', await page.evaluate(() => [...document.querySelectorAll('[data-detail] [data-missing-image]')].filter((e) => !e.closest('[hidden]')).every((e) => e.tagName === 'DIV' && e.getBoundingClientRect().height > 0)));
  ok('[상품] 가로 넘침 없음 · 콘솔 오류 없음', (await overflowX(page)) <= 0 && errors.length === 0, errors);
  await ctx.close();
  // 광고별 첫 화면: utm_content 에 elevator · roblox · wanted 가 들어 있으면 그 화면. 홈으로 들어와도 세션 동안 유지
  for (const [q, key, txt] of [['MORH_rls_roblox_261102_v1', 'roblox', '4분에서 30초*로'], ['MORH_rls_wanted_261102_v1', 'wanted', 'WANTED? 잠깐, 저 아닌데요.'], ['MORH_rls_elevator_261102_v1', 'elevator', '14일, 피부 밝기']]) {
    const { ctx: c, page: pg } = await open(`/product/?utm_content=${q}`, MOBILE);
    const h = await pg.evaluate(() => { const v = [...document.querySelectorAll('[data-head]')].filter((e) => !e.hidden); return { keys: v.map((e) => e.dataset.head).join(), text: v[0]?.innerText.replace(/\s+/g, ' ') }; });
    ok(`[상품] utm_content=${q} → 첫 화면 ${key}`, h.keys === key && h.text.includes(txt), h);
    await c.close();
  }
  {
    const { ctx: c, page: pg } = await open('/?utm_content=MORH_rls_wanted_261102_v1');
    await pg.goto(BASE + '/product/', { waitUntil: 'networkidle' });
    ok('[상품] 홈에서 광고로 들어온 뒤 상품으로 이동해도 같은 첫 화면(wanted)', await pg.evaluate(() => [...document.querySelectorAll('[data-head]')].filter((e) => !e.hidden).map((e) => e.dataset.head).join() === 'wanted'));
    await c.close();
  }
  for (const [w, h] of [[360, 640], [430, 932]]) {
    const { ctx: c, page: pg } = await open('/product/', { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    ok(`[상품 ${w}×${h}] 상세 설명 가로 넘침 없음`, (await overflowX(pg)) <= 0);
    await c.close();
  }
  const { ctx: c2, page: p2 } = await open('/en/product/');
  const en = await p2.evaluate(() => ({ story: document.querySelectorAll('[data-detail], .fq, .dt-sec').length, intro: document.querySelectorAll('.detail__intro').length, tagline: document.querySelector('.pp__tagline [lang="en"]')?.textContent, count: document.querySelector('[data-pg-count]').textContent.trim() }));
  ok('[상품 en] 다른 언어는 기존 그대로(새 섹션 없음, 기존 Detail 문단, 사진 5장)', en.story === 0 && en.intro === 1 && en.tagline === 'A moment for your daily ritual.' && en.count === '01 / 05', en);
  await c2.close();
}
// 2026-11: 홈 첫 화면 버튼 · 가격(59,000 → 41,300) · 구성(세트) · Meta 픽셀 기본 코드는 GTM 으로만
for (const [label, opts] of [['데스크톱', DESKTOP], ['모바일', MOBILE]]) {
  const { ctx, page } = await open('/', opts);
  await page.waitForTimeout(500);
  const t0 = await page.evaluate(() => { const box = document.querySelector('[data-topcta]'); const a = box.querySelector('.btn'), b = box.querySelector('.ritual__topbuy'); const r = box.getBoundingClientRect(); return { txt: a.textContent.trim(), href: a.getAttribute('href'), ga: [a.dataset.ga, a.dataset.gaCtaLocation], buy: [b.textContent.trim(), b.getAttribute('href'), b.dataset.ga, b.dataset.gaCtaLocation], bottom: r.bottom, vh: innerHeight, op: getComputedStyle(box).opacity }; });
  ok(`[홈 ${label}] 첫 화면 버튼 "MORH 미백크림 자세히 보기 →"(cta_click · ritual_top) + 아래 "바로 구매하기"(주문/결제 1개 · ritual_top_buy) 가 스크롤 없이 보임`, t0.txt.startsWith('MORH 미백크림 자세히 보기') && t0.href.endsWith('/product/') && t0.ga.join() === 'cta_click,ritual_top' && t0.buy[0] === '바로 구매하기' && t0.buy[1].endsWith('/checkout/?qty=1&set=single') && t0.buy.slice(2).join() === 'cta_click,ritual_top_buy' && t0.bottom <= t0.vh && t0.op === '1', t0);
  await scrollToP(page, 0.12);
  ok(`[홈 ${label}] 스크롤을 시작하면 첫 화면 버튼은 사라짐(누를 수 없음)`, await page.evaluate(() => { const a = document.querySelector('[data-topcta]'); return getComputedStyle(a).visibility === 'hidden' && Number(getComputedStyle(a).opacity) < 0.05; }));
  if (label === '데스크톱') {
    await scrollToP(page, 0);
    await Promise.all([page.waitForURL(/\/product\/$/), page.click('[data-topcta] .btn')]);
    ok('[홈] 첫 화면 버튼 → 상품 상세', page.url().endsWith('/product/'));
    await page.goBack(); await page.waitForLoadState('networkidle'); await scrollToP(page, 0);
    await Promise.all([page.waitForURL(/\/checkout\//), page.click('.ritual__topbuy')]);
    await page.waitForLoadState('networkidle');
    const bc = await page.evaluate(() => ({ set: document.querySelector('[data-co-set]').textContent, total: document.querySelector('[data-sum="total"]').textContent, ev: window.__events.find((e) => e[0] === 'begin_checkout')?.[1] }));
    ok('[홈] 바로 구매하기 → 주문/결제(1개 · 41,300 + 3,000 = 44,300원, begin_checkout)', bc.set === '1개' && bc.total === '44,300원' && bc.ev?.value === 41300, bc);
  }
  await ctx.close();
}
{
  const { ctx, page, errors } = await open('/product/');
  const sets = await page.evaluate(() => [...document.querySelectorAll('.pp__set')].map((l) => l.innerText.replace(/\s+/g, ' ')));
  ok('[상품] 구성 3개(첫 구매 혜택 · 더할수록 커지는 할인): 1개 30% 41,300원(가볍게 시작) · 2개 세트 40% 70,800원(실속·무료배송) · 3개 세트 50% 88,500원(개당 최저가·1개당 29,500원)', sets.length === 3 && sets[0].includes('59,000원') && sets[0].includes('→') && sets[0].includes('30%') && sets[0].includes('41,300원') && sets[0].includes('가볍게 시작') && sets[1].includes('실속') && sets[1].includes('118,000원') && sets[1].includes('40%') && sets[1].includes('70,800원') && sets[1].includes('1개당 35,400원') && sets[1].includes('무료배송') && sets[2].includes('개당 최저가') && sets[2].includes('177,000원') && sets[2].includes('50%') && sets[2].includes('88,500원') && sets[2].includes('1개당 29,500원'), sets);
  const look = await page.evaluate(() => { const c = document.querySelectorAll('.pp__set')[2]; const st = (sel) => getComputedStyle(c.querySelector(sel)); return { label: document.querySelector('.pp__sets-label').textContent, strike: st('s').textDecorationLine, sGray: st('s').color, pct: st('.pp__set-pct').color, tag: st('.pp__set-tag').backgroundColor, best: c.classList.contains('pp__set--best'), w: document.documentElement.scrollWidth <= innerWidth }; });
  ok('[상품] 구성 카드: 기준가는 회색 취소선 → 할인율은 붉은색, 개당 최저가 태그는 붉은 바탕', look.label === '첫 구매 혜택 · 더할수록 커지는 할인' && look.strike === 'line-through' && look.sGray === 'rgb(94, 74, 80)' && look.pct === 'rgb(176, 20, 47)' && look.tag === 'rgb(176, 20, 47)' && look.best && look.w, look);
  await page.check('[data-set][value="set2"]');
  const sel = await page.evaluate(() => ({ total: document.querySelector('.pp__total [data-total]').textContent, bar: document.querySelector('[data-buybar] [data-total]').textContent, href: document.getElementById('cta-main').getAttribute('href'), ev: window.__events.filter((e) => e[0] === 'select_item').map((e) => e[1]) }));
  const si = sel.ev[0];
  ok('[상품] 2개 세트 선택 → 총액·하단 바 70,800원, 구매 링크 set=set2, select_item(set_option·item_variant·value)', sel.total === '70,800원' && sel.bar === '70,800원' && sel.href.endsWith('?qty=1&set=set2') && sel.ev.length === 1 && si.set_option === 'set2' && si.item_list_id === 'set_options' && si.value === 70800 && si.items[0].item_variant === 'set2' && si.items[0].price === 70800, sel);
  await Promise.all([page.waitForURL(/checkout/), page.click('#cta-main')]);
  await page.waitForLoadState('networkidle');
  const sum = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-sum]')].map((e) => [e.dataset.sum, e.textContent])));
  const co = await page.evaluate(() => ({ set: document.querySelector('[data-co-set]').textContent, price: document.querySelector('[data-co-price]').textContent, base: document.querySelector('[data-co-base]').textContent, ship: [...document.querySelectorAll('[data-ship-label]')].map((e) => e.textContent), atc: window.__events.find((e) => e[0] === 'begin_checkout')?.[1] }));
  let s = await sum();
  ok('[주문] 2개 세트: 118,000 − 47,200 + 배송비 0원(세트 무료배송) = 70,800원, begin_checkout value 70,800 · set2', co.set === '2개 세트' && co.price === '70,800원' && co.base === '118,000원' && co.ship.join() === '0원,2,000원' && s.subtotal === '118,000원' && s.benefit === '−47,200원' && s.shipping === '0원' && s.total === '70,800원' && co.atc.value === 70800 && co.atc.items[0].item_variant === 'set2', { co, s });
  await page.check('[data-region][value="remote"]');
  s = await sum();
  ok('[주문] 2개 세트 + 도서산간: 추가 배송비 2,000원 → 72,800원', s.shipping === '2,000원' && s.total === '72,800원', s);
  await Promise.all([page.waitForURL(/complete/), page.click('#cta-pay')]);
  await page.waitForLoadState('networkidle');
  ok('[완료] 주문 내역에 구성(2개 세트) 표시', (await page.textContent('[data-summary-list]')).includes('구성2개 세트'));
  ok('[구성] 콘솔 오류 없음', errors.length === 0, errors);
  await ctx.close();
}
// 2026-11 측정 추가: 기존 이벤트 이름에 새 값만 — 홈 4주 버튼 · 새 FAQ · 상세 마무리 혜택
{
  const { ctx, page } = await open('/');
  ok('[홈] 4주 패널 버튼 = cta_click · week4_record', await page.evaluate(() => { const a = document.querySelector('.week4__cta'); return a.dataset.ga === 'cta_click' && a.dataset.gaCtaLocation === 'week4_record'; }));
  await ctx.close();
}
{
  const { ctx, page, errors } = await open('/product/');
  await page.evaluate(() => { document.querySelector('[data-fq="toneup"]').open = true; });
  await page.click('.dt-final .dt-cta');
  await page.waitForTimeout(300);
  const ev = await page.evaluate(() => window.__events.map(([n, p]) => [n, p.cta_location || p.content_type, p.content_id || p.faq_question]));
  ok('[상품] 새 FAQ 열기 = faq_open · story_toneup (기존 제품 정보 FAQ 와 구분)', ev.some((e) => e[0] === 'faq_open' && e[2] === 'story_toneup'), ev);
  ok('[상품] 마무리 혜택 버튼 = cta_click · detail_final', ev.some((e) => e[0] === 'cta_click' && e[1] === 'detail_final'), ev);
  ok('[측정 추가] 콘솔 오류 없음', errors.length === 0, errors);
  await ctx.close();
}
// 2026-11 하단 플로팅 '첫 구매 혜택 받기' 바 + 혜택 시트 (데스크톱·모바일)
for (const [label, opts] of [['데스크톱', DESKTOP], ['모바일', MOBILE]]) {
  const { ctx, page, errors } = await open('/product/', opts);
  const hidden0 = await page.evaluate(() => !document.querySelector('[data-buybar]').classList.contains('is-visible'));
  await page.evaluate(() => document.querySelector('#dt-usp-title').scrollIntoView());
  await page.waitForTimeout(500);
  const bar = await page.evaluate(() => { const b = document.querySelector('[data-buybar]'); const r = b.querySelector('.buybar__inner').getBoundingClientRect(); return { vis: b.classList.contains('is-visible'), text: b.innerText.replace(/\s+/g, ' '), bottom: Math.round(r.bottom), vh: innerHeight, inSec: document.querySelector('#dt-usp-title').closest('.dt-sec').classList.contains('is-in') }; });
  ok(`[혜택 바 ${label}] 첫 화면엔 없고, 상세 설명으로 내려가면 '첫 구매 최대 50% 할인 · 첫 구매 혜택 받기' 바가 떠 있음`, hidden0 && bar.vis && bar.text.includes('첫 구매 최대 50% 할인') && bar.text.includes('첫 구매 혜택 받기') && bar.bottom <= bar.vh, bar);
  ok(`[상세 ${label}] 화면에 들어온 섹션은 떠오름(is-in)`, bar.inSec);
  await page.click('[data-offer-open]');
  await page.waitForTimeout(400);
  const open1 = await page.evaluate(() => ({ open: document.querySelector('[data-offer-sheet]').open, sets: [...document.querySelectorAll('.osheet__set')].map((e) => e.innerText.replace(/\s+/g, ' ')) }));
  ok(`[혜택 시트 ${label}] 바 버튼 → 시트 열림: 구성 3개(30% · 40% · 50%)`, open1.open && open1.sets.length === 3 && open1.sets[0].includes('30%') && open1.sets[1].includes('40%') && open1.sets[2].includes('50%') && open1.sets[2].includes('개당 최저가'), open1);
  await page.click('.osheet__set:nth-child(4)');
  await page.click('.osheet__qty [data-qty="1"]');
  const st = await page.evaluate(() => ({ panel: document.querySelector('[data-buy-panel] [data-set]:checked').value, total: document.querySelector('.osheet__total [data-total]').textContent, href: document.querySelector('.osheet__buy').getAttribute('href'),
    ev: window.__events.filter((e) => ['cta_click', 'select_item', 'quantity_change'].includes(e[0])).map(([n, p]) => [n, p.cta_location || p.location, p.set_option || p.quantity]) }));
  ok(`[혜택 시트 ${label}] 3개 세트 · 수량 2 → 총액 177,000원, 정보 패널도 3개 세트, 구매 링크 ?qty=2&set=set3`, st.panel === 'set3' && st.total === '177,000원' && st.href.endsWith('?qty=2&set=set3'), st);
  ok(`[혜택 시트 ${label}] 측정: cta_click · offer_bar → select_item · offer_sheet(set3) → quantity_change · offer_sheet`, JSON.stringify(st.ev.filter((e) => e[1] === 'offer_bar' || e[1] === 'offer_sheet')) === JSON.stringify([['cta_click', 'offer_bar', undefined], ['select_item', 'offer_sheet', 'set3'], ['quantity_change', 'offer_sheet', 2]]), st.ev);
  if (label === '모바일') {
    await page.keyboard.press('Escape');
    ok('[혜택 시트 모바일] Esc 로 닫힘', await page.evaluate(() => !document.querySelector('[data-offer-sheet]').open));
  } else {
    await Promise.all([page.waitForURL(/checkout/), page.click('.osheet__buy')]);
    await page.waitForLoadState('networkidle');
    const co = await page.evaluate(() => ({ set: document.querySelector('[data-co-set]').textContent, qty: document.querySelector('[data-co-qty-value]').textContent, total: document.querySelector('[data-sum="total"]').textContent }));
    ok('[혜택 시트] 구매하기 → 주문/결제(3개 세트 · 2 · 88,500 × 2 = 177,000원, 무료배송)', co.set === '3개 세트' && co.qty === '2' && co.total === '177,000원', co);
  }
  ok(`[혜택 바 ${label}] 가로 넘침 없음 · 콘솔 오류 없음`, (await overflowX(page)) <= 0 && errors.length === 0, errors);
  await ctx.close();
}
// Meta 픽셀 기본 코드는 GTM 태그로만 — 페이지 HTML 에 직접 들어 있지 않음(중복 PageView 방지)
for (const path of ['/', '/product/', '/checkout/', '/en/product/']) {
  const html = await (await fetch(BASE + path)).text();
  ok(`[픽셀] ${path} HTML 에 Meta 픽셀 기본 코드 없음`, !/fbevents\.js|fbq\(['"]init|facebook\.com\/tr/.test(html));
}

// 금지 표현(한국어 홈·상품 본문)
for (const path of ['/', '/product/']) {
  const { ctx, page } = await open(path);
  const txt = await page.evaluate(() => document.querySelector('main').innerText);
  const bad = txt.match(/요거트|우유|생크림|푸딩|젤리|최고|최상|역대급|즉시|\d+일 만에|재생|진피|세포|잡티 제거|흉터|워터프루프|가상 수치/g);
  ok(`[문구] ${path} 금지 표현 없음`, !bad, bad);
  await ctx.close();
}

// 후기 없음
{
  const { ctx, page } = await open('/qa/reviews-empty/');
  const e = await page.evaluate(() => ({ empty: document.querySelector('[data-rs-empty]')?.textContent, photos: document.querySelectorAll('.rs__photos').length, insight: document.querySelectorAll('.rs__insight').length, rating: document.querySelectorAll('.pp__rating').length, tab: document.querySelector('[data-tab-count]').textContent, notice: document.querySelectorAll('[data-sample-notice]').length }));
  ok('[후기 없음] 빈 상태 문구만 표시, 사진·요약·평점·샘플 안내 숨김, 탭 0', e.empty === '아직 등록된 구매후기가 없습니다' && !e.photos && !e.insight && !e.rating && e.tab === '0' && !e.notice, e);
  await ctx.close();
}

/* ───────── 주문 체험 ───────── */
{
  const { ctx, page, errors, requests } = await open('/product/');
  await page.click('[data-qty="1"]');
  await Promise.all([page.waitForURL(/checkout/), page.click('#cta-main')]);
  await page.waitForLoadState('networkidle');
  const sum = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-sum]')].map((e) => [e.dataset.sum, e.textContent])));
  let s = await sum();
  ok('[주문] 수량 2 전달 · 118,000 − 35,400 + 3,000 = 85,600원', s.subtotal === '118,000원' && s.benefit === '−35,400원' && s.shipping === '3,000원' && s.total === '85,600원', s);
  ok('[주문] 주소창에서 수량 값 정리', !page.url().includes('?'));
  const before = await page.evaluate(() => {
    const txt = document.querySelector('main').innerText; // 푸터의 포트폴리오 안내(한국어)는 본문과 별도로 아래에서 확인
    return { txt, pay: document.getElementById('cta-pay').textContent.trim(), title: document.querySelector('h1').textContent };
  });
  ok('[주문] 결제 전 화면에 포트폴리오·체험 문구 없음, 버튼은 결제하기', !/포트폴리오|체험/.test(before.txt) && before.pay === '결제하기' && before.title === '주문/결제', before.title + ' / ' + before.pay);
  await page.check('[data-region][value="remote"]');
  s = await sum();
  ok('[주문] 도서산간: 배송비 총 5,000원(추가 아님) → 87,600원', s.shipping === '5,000원' && s.total === '87,600원', s);
  const ev1 = await page.evaluate(() => window.__events.map((e) => e[0]));
  await Promise.all([page.waitForURL(/complete/), page.click('#cta-pay')]);
  await page.waitForLoadState('networkidle');
  const done = await page.evaluate(() => {
    const lead = document.getElementById('launch-alert').getBoundingClientRect();
    return { title: document.querySelector('h1').textContent, text: document.querySelector('.done__hero').innerText, img: document.querySelector('.done__figure img').naturalWidth,
      sum: document.querySelector('[data-summary-list]').textContent, store: sessionStorage.getItem('morh:demo-order'), events: window.__events, leadTop: lead.top, leadBottom: lead.bottom, vh: innerHeight };
  });
  ok('[주문] 결제하기 → 바로 완료 화면: 감사 인사 + 포트폴리오 공개 + 사진 + 주문 내역(1개 · 87,600원)', done.title.includes('결제하기까지') && done.text.includes('포트폴리오') && done.text.includes('반짝이는') && done.img > 0 && done.sum.includes('87,600원') && done.sum.includes('구성1개'), done.title);
  ok('[주문] 출시 알림 받기가 첫 화면 아래쪽에 살짝 보임(스크롤하면 전체)', done.leadTop < done.vh - 40 && done.leadBottom > done.vh, { top: done.leadTop, bottom: done.leadBottom, vh: done.vh });
  await page.click('#cta-lead');
  ok('[알림] 빈 칸 신청 불가 + 오류', (await page.isVisible('#lead-name-err')) && (await page.isVisible('#lead-email-err')));
  await page.fill('#lead-name', '홍길동'); await page.fill('#lead-email', 'hong@');
  await page.click('#cta-lead');
  ok('[알림] 이메일 형식 오류', (await page.textContent('#lead-email-err')).length > 0 && (await page.isHidden('[data-lead-done]')));
  await page.fill('#lead-email', 'hong@example.com');
  await page.click('#cta-lead');
  const lead = await page.evaluate(() => ({ done: !document.querySelector('[data-lead-done]').hidden, formHidden: document.getElementById('lead-form').hidden && document.getElementById('lead-form').offsetHeight === 0, n: document.getElementById('lead-name').value, m: document.getElementById('lead-email').value, events: window.__events, store: JSON.stringify({ ...sessionStorage }) + JSON.stringify({ ...localStorage }) + document.cookie }));
  const doneTxt = await page.textContent('[data-lead-done]');
  ok('[알림] 신청 전에는 저장 안내 없음 → 신청 후 저장되지 않았다는 안내·감사 인사·홈 버튼, 입력값 즉시 삭제', lead.done && lead.formHidden && lead.n === '' && lead.m === '' && doneTxt.includes('저장되지 않고') && doneTxt.includes('감사') && (await page.isVisible('[data-lead-done] a[href$="/"]')) && !(await page.locator('.lead__note').count()), doneTxt.slice(0, 60));
  const all = JSON.stringify({ url: page.url(), store: done.store, lstore: lead.store, events: lead.events, ev1, requests });
  ok('[주문·알림] 입력한 이름·이메일이 URL·저장소·이벤트·요청 어디에도 없음', !/홍길동|hong@/.test(all), all.slice(0, 300));
  ok('[측정] 주문서 시작(begin_checkout) → 알림 신청(generate_lead: launch_alert), purchase 없음', ev1.includes('begin_checkout') && lead.events.some((e) => e[0] === 'generate_lead' && e[1].lead_type === 'launch_alert') && !/"purchase"/.test(all));
  ok('[주문] 콘솔 오류 없음', errors.length === 0, errors);
  await ctx.close();
}
// 모바일 주문
{
  const { ctx, page } = await open('/checkout/?qty=1', MOBILE);
  ok('[주문 모바일] 가로 넘침 없음', (await overflowX(page)) <= 0);
  await ctx.close();
}

// 결제 전 화면(홈·상세·개인정보·주문) 본문에 포트폴리오·체험 문구 없음 — 단, 작은 가상 브랜드 표기(2026-12, 각주·후기 아래)는 허용
for (const path of ['/', '/product/', '/privacy/', '/checkout/']) {
  const { ctx, page } = await open(path);
  const txt = await page.evaluate(() => document.querySelector('main').innerText.replaceAll('포트폴리오용 가상 브랜드 · 후기와 시험 수치는 가상 · 실제 판매 없음', ''));
  ok(`[문구] ${path} 본문에 포트폴리오·체험·데모 문구 없음`, !/포트폴리오|체험|데모/.test(txt), (txt.match(/.{0,20}(포트폴리오|체험|데모).{0,20}/) || [''])[0]);
  await ctx.close();
}
// 푸터: 맨 아래 작은 가상 브랜드 표기(2026-12, 11px) · 한국어 태그라인은 '않아도,' 다음 줄바꿈
for (const path of ['/', '/product/', '/checkout/', '/privacy/', '/en/']) {
  const { ctx, page } = await open(path);
  const f = await page.evaluate(() => ({ text: document.querySelector('.morh-footer__disclaimer')?.textContent, fs: getComputedStyle(document.querySelector('.morh-footer__disclaimer')).fontSize, tag: document.querySelector('.morh-footer__tag').innerText }));
  const ko = path !== '/en/';
  ok(`[푸터] ${path} 가상 브랜드 표기(작게) · 태그라인`, f.fs === '11px' && (ko ? f.text === '포트폴리오용 가상 브랜드 · 후기와 시험 수치는 가상 · 실제 판매 없음' && f.tag === '컨실러로 한 겹 더 가리지 않아도,\n내 피부가 마음에 드는 아침.' : f.text.startsWith('Fictional brand')), f);
  await ctx.close();
}

/* ───────── 측정 이벤트 전체 ───────── */
{
  // 페이지를 넘어가는 클릭도 확인하도록, 테스트에서는 gtag 대신 탭 저장소(sessionStorage)에 기록
  const ctx = await browser.newContext(DESKTOP);
  await ctx.addInitScript(() => {
    window.gtag = (cmd, name, params) => {
      if (cmd !== 'event') return;
      const l = JSON.parse(sessionStorage.getItem('__ga') || '[]'); l.push([name, params]); sessionStorage.setItem('__ga', JSON.stringify(l));
    };
    window.fbq = (cmd, name, params) => {
      const l = JSON.parse(sessionStorage.getItem('__fb') || '[]'); l.push([cmd, name, params ?? null]); sessionStorage.setItem('__fb', JSON.stringify(l));
    };
  });
  const page = await ctx.newPage();
  const go = async (path) => { await page.goto(BASE + path, { waitUntil: 'networkidle' }); await page.waitForTimeout(300); };
  // 홈: 장면 진행 · 헤더 · 언어 메뉴
  await go('/');
  await page.evaluate(() => { const sec = document.querySelector('[data-ritual]'); scrollTo(0, sec.getBoundingClientRect().top + scrollY + sec.offsetHeight); });
  await page.waitForTimeout(800);
  await page.click('[data-lang] summary');
  await page.evaluate(() => document.querySelector('[data-ga="cta_click"][data-ga-cta-location="about_product"]').click());
  await page.waitForLoadState('networkidle');
  // 상세
  await go('/product/');
  await page.click('.pg__nav--next');
  await page.click('#acc-product-btn');
  await page.click('#acc-texture-btn');
  await page.click('[data-pg-zoom-step="0.5"]');
  await page.evaluate(() => document.querySelector('[data-pg-stage]').scrollIntoView({ block: 'center' }));
  const st = await page.locator('[data-pg-stage]').boundingBox();
  await page.mouse.move(st.x + st.width / 2, st.y + st.height / 2); await page.mouse.down(); await page.mouse.move(st.x + st.width / 2 + 80, st.y + st.height / 2 + 40, { steps: 5 }); await page.mouse.up();
  await page.click('#acc-texture-btn');
  // 구성 선택(select_item): 2개 세트를 봤다가 1개로 되돌림 → 이후 금액 검증은 1개 기준
  await page.check('[data-set][value="set2"]'); await page.check('[data-set][value="single"]');
  await page.click('[data-qty="1"]');
  await page.locator('.rs__thumb').first().click(); await page.click('[data-lb-close]');
  await page.locator('.rs__thumb[data-review-open="s09"]').click(); await page.click('[data-lb-step="1"]'); await page.keyboard.press('Escape');
  await page.click('.rs__all'); await page.waitForTimeout(500);
  await page.click('[data-page-go="2"]'); await page.waitForTimeout(400);
  await page.click('#tab-detail');
  await page.locator('#info-shipping summary').click();
  await Promise.all([page.waitForURL(/checkout/), page.click('#cta-main')]);
  await page.waitForLoadState('networkidle');
  // 주문/결제
  await page.click('[data-co-qty="1"]');
  await page.check('[data-region][value="remote"]');
  await Promise.all([page.waitForURL(/complete/), page.click('#cta-pay')]);
  await page.waitForLoadState('networkidle');
  // 공개 화면 · 알림 신청
  await page.click('.done__more');
  await page.click('#cta-lead');
  await page.fill('#lead-name', '김테스트'); await page.fill('#lead-email', 'tester@example.com');
  await page.locator('#lead-email').blur();
  await page.click('#cta-lead');
  await page.click('[data-lead-done] a');
  await page.waitForLoadState('networkidle');
  // 푸터 · 언어 변경
  await page.click('.morh-footer a[data-ga-menu-name="privacy"]'); await page.waitForLoadState('networkidle');
  await page.click('[data-lang] summary');
  await Promise.all([page.waitForURL(/\/en\//), page.click('[data-lang] a[hreflang="en"]')]);
  await page.waitForLoadState('networkidle');
  const log = await page.evaluate(() => JSON.parse(sessionStorage.getItem('__ga') || '[]'));
  const src = (await import('node:fs')).readFileSync(new URL('../src/scripts/analytics.ts', import.meta.url), 'utf8');
  const defined = [...src.slice(src.indexOf('export const EVENTS'), src.indexOf('} as const')).matchAll(/^  (\w+): \{ tier/gm)].map((m) => m[1]);
  const seen = new Set(log.map((e) => e[0]));
  const missing = defined.filter((n) => !seen.has(n));
  ok(`[측정] 정의한 이벤트 ${defined.length}개가 모두 실제 행동으로 발생`, missing.length === 0, missing);
  const pay = log.find((e) => e[0] === 'add_payment_info')?.[1];
  ok('[측정] 결제하기(add_payment_info): 상세 +1·주문서 +1 → 3개, KRW 123,900·items(item_variant single)·배송 지역', pay && pay.currency === 'KRW' && pay.value === 123900 && pay.items?.[0]?.item_variant === 'single' && pay.items?.[0]?.quantity === 3 && pay.shipping_tier === 'remote', pay);
  ok('[측정] 모든 이벤트에 page_locale·page_type', log.every((e) => e[1].page_locale && e[1].page_type), log.filter((e) => !e[1].page_type).map((e) => e[0]));
  ok('[측정] 입력한 이름·이메일이 어떤 이벤트에도 없음(칸 이름만)', !/김테스트|tester@/.test(JSON.stringify(log)) && log.some((e) => e[0] === 'form_field_complete' && e[1].field_name === 'email'));
  ok('[측정] 핵심 퍼널 순서: view_item → add_to_cart → begin_checkout → add_payment_info → form_start → generate_lead', (() => {
    const order = ['view_item', 'add_to_cart', 'begin_checkout', 'add_payment_info', 'form_start', 'generate_lead'].map((n) => log.findIndex((e) => e[0] === n));
    return order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1]));
  })());
  // Meta 픽셀: GA4 이벤트마다 같은 순간 1건(표준 이름 매핑, 나머지는 trackCustom), 스크롤 진행은 제외
  const fb = await page.evaluate(() => JSON.parse(sessionStorage.getItem('__fb') || '[]'));
  const MAP = { view_item: 'ViewContent', add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', generate_lead: 'Lead' };
  const expectFb = log.filter((e) => e[0] !== 'ritual_progress').map((e) => (MAP[e[0]] ? ['track', MAP[e[0]]] : ['trackCustom', e[0]]).join(':'));
  const gotFb = fb.map((e) => `${e[0]}:${e[1]}`);
  ok('[Meta] GA4 이벤트와 같은 순간 픽셀 이벤트(ViewContent·AddToCart·InitiateCheckout·Lead, 나머지 trackCustom)', JSON.stringify(gotFb) === JSON.stringify(expectFb), { gotFb: gotFb.slice(0, 12), expectFb: expectFb.slice(0, 12) });
  ok('[Meta] 스크롤 진행(ritual_progress)은 보내지 않음', log.some((e) => e[0] === 'ritual_progress') && !gotFb.some((n) => n.includes('ritual_progress')));
  await ctx.close();
}

/* ───────── 다국어 ───────── */
const LOCS = [['', 'ko', 'ltr'], ['/en', 'en', 'ltr'], ['/ja', 'ja', 'ltr'], ['/zh-cn', 'zh-Hans', 'ltr'], ['/ar', 'ar', 'rtl']];
for (const [pre, lang, dir] of LOCS) {
  for (const path of ['/', '/product/', '/checkout/', '/checkout/complete/', '/privacy/']) {
    const { ctx, page, errors } = await open(`${pre}${path}`, path === '/' ? MOBILE : DESKTOP);
    const h = await page.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir, title: document.title, robots: document.querySelector('meta[name=robots]')?.content }));
    const of = await overflowX(page);
    ok(`[${lang}] ${path} lang·dir·제목·noindex·가로 넘침·오류`, h.lang === lang && h.dir === dir && h.title.length > 0 && h.robots?.includes('noindex') && of <= 0 && errors.length === 0, { h, of, errors });
    await ctx.close();
  }
}
{
  const { ctx, page } = await open('/ja/product/');
  await page.click('[data-lang] summary');
  const links = await page.evaluate(() => [...document.querySelectorAll('[data-lang] a')].map((a) => a.getAttribute('href')));
  await Promise.all([page.waitForURL(/\/ar\/product\/$/), page.click('[data-lang] a[hreflang="ar"]')]);
  ok('[언어 선택] 같은 화면의 다른 언어로 이동(/ja/product/ → /ar/product/)', links.join(',') === '/product/,/en/product/,/ja/product/,/zh-cn/product/,/ar/product/' && page.url().endsWith('/ar/product/'), links);
  const rtl = await page.evaluate(() => {
    const panel = document.querySelector('.pp').getBoundingClientRect(), gal = document.querySelector('.pg').getBoundingClientRect();
    const img = getComputedStyle(document.querySelector('[data-pg-img]')).transform;
    const prevBtn = document.querySelector('.pg__nav--prev').getBoundingClientRect();
    return { panelLeftOfGallery: panel.right <= gal.left + 1, imgTransform: img, prevOnRight: prevBtn.left > gal.left + gal.width / 2, price: document.querySelector('[data-first-price]').textContent, logo: getComputedStyle(document.querySelector('.morh-header__logo')).direction };
  });
  ok('[ar] RTL 배치: 정보 패널 왼쪽·갤러리 오른쪽, 이전 버튼 오른쪽, 사진·로고 반전 없음, 서양식 숫자 가격', rtl.panelLeftOfGallery && rtl.prevOnRight && rtl.imgTransform === 'none' && rtl.logo === 'ltr' && /41,300/.test(rtl.price), rtl);
  await page.goto(BASE + '/ar/checkout/complete/', { waitUntil: 'networkidle' });
  const inp = await page.evaluate(() => getComputedStyle(document.querySelector('#lead-name')).direction);
  ok('[ar] 입력란 오른쪽→왼쪽', inp === 'rtl');
  await ctx.close();
}

/* ───────── 검색 설정 ───────── */
{
  const { ctx, page } = await open('/robots.txt');
  ok('[검색] 미리보기 robots.txt 전체 차단', (await page.textContent('body')).includes('Disallow: /'));
  await ctx.close();
}

await browser.close();
console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
