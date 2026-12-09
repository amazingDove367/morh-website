/**
 * 한국어 페이지에만 쓰는 문구 (2026-10 홈 개편 · 2026-11 상세 설명 개편).
 * 다른 언어(en·ja·zh-cn·ar)에는 이 문구가 없으므로, 컴포넌트에서 locale === 'ko' 일 때만 사용하고
 * 그 밖의 언어는 기존 사전(dict) 문구를 그대로 보여 줍니다. 문구는 요청받은 그대로 — 임의로 다듬지 않음.
 * 사진: name 은 public/images/{name}-800.webp(·-400·-1254) 규칙. 파일이 없으면 같은 비율의 빈 박스로 표시.
 */
// 각주: 시험 조건(광고 각주와 같은 문장)
const FN_DEVICE = '20–45세 여성 32명, 1일 2회 14일 사용 후 기기 측정 결과. 개인차가 있을 수 있습니다.';
const FN_DEVICE_4W = '20–45세 여성 32명, 1일 2회 4주 사용 후 기기 측정 결과. 개인차가 있을 수 있습니다.';
const FN_DIARY = '20–45세 여성 32명, 1일 2회 4주간 사용.\n사용 전 1주 대비, 사용 4주차에 참여자가 매일 작성한 아침 행동 일지의 평균값이며, 개인차가 있을 수 있습니다.';
const FOOTNOTE = '20–45세 여성 32명, 4주, 1일 2회 도포 (화장대 지표는 피험자 자가 기록)';

import type { RitualCount } from '../data/ritual-timeline';

export const koStory = {
  /* ───────── A. 상품 페이지 · 상세 설명 탭 (2026-11 개편: 광고 → 첫 화면 → 타깃 → 고민 → 해결) ─────────
     사진: image.name 파일이 없으면 빈 박스. hint = 넣으면 좋은 사진(화면에는 표시하지 않음). ad-* 3장은 릴스의 전/후 장면을 나란히 붙임 */
  detail: {
    /* 0. 첫 화면 — 광고 링크 utm_content 에 따라 하나만 보임(없으면 elevator). 광고가 던진 질문에 바로 답하기 */
    heads: {
      elevator: {
        ask: '14일이면, 피부는 어디까지 달라질까요?',
        title: ['14일, 피부 밝기', '+10.0%'],
        body: '미백 고시 함량 2~5% 중 가장 높은 5.0%. 나이아신아마이드를 꽉 채웠어요.',
        image: { name: 'ad-elevator', alt: '엘리베이터 광고 전후 장면: 다크서클을 만지며 피곤해하던 얼굴과, MORH 미백크림을 들고 환하게 웃는 얼굴', hint: '엘리베이터 릴스 전/후 나란히: 거울 앞 피곤한 얼굴(2.5초) → 연보라 배경에서 MORH를 들고 웃는 모델(11.8초), 전체 4:5' },
        footnote: FN_DEVICE,
      },
      roblox: {
        ask: '아침마다 가리는 데 몇 분 쓰세요?',
        title: ['아침 화장,', '4분에서 30초*로'],
        body: '4주 동안 매일 아침, 화장하는 데 걸린 시간과 제품을 기록했어요.',
        image: { name: 'ad-roblox', alt: '로블록스 광고 전후 장면: 아침, 화장대 앞에서 피부를 가리느라 급한 캐릭터와, MORH 미백크림을 바르며 웃는 캐릭터', hint: '로블록스 릴스 전/후 나란히(자막 포함): \'일단 가리고 보자\' 컨실러 바르는 장면(1.3초) → \'이젠 컨실러 패스~\' 가방에 팩트 하나만 넣는 장면(8.1초), 전체 4:5' },
        footnote: FN_DIARY,
      },
      wanted: {
        ask: 'WANTED? 잠깐, 저 아닌데요.',
        title: ['칙칙해 보이던 얼굴,', '피부 밝기 +10.0%*'],
        body: '수배범이 아니라 피부 관리 중이었어요.',
        image: { name: 'ad-wanted', alt: 'WANTED 광고 전후 장면: 칙칙한 얼굴로 한숨 쉬던 모습과, MORH 미백크림을 바른 뒤 환해진 얼굴', hint: 'WANTED 릴스 전/후 나란히: 가방을 꺼내기 전 한숨 쉬는 얼굴(2.6초) → 크림을 바른 뒤 환해진 얼굴(9.2초), 전체 4:5' },
        footnote: FN_DEVICE,
      },
    },
    badges: ['나이아신아마이드|5.0%', '14일 피부 밝기|+10.0%', '4주 베이스 화장|4분 → 30초'],

    /* 1. 장치(오퍼) — 가격은 src/data/commerce.ts 에서 */
    offer: {
      label: '첫 구매 혜택',
      title: '담을수록 커지는 할인',
      cta: '첫 구매 혜택 받기',
    },

    /* 2. 타깃(T) — 이런 아침이 익숙한 사람 */
    target: {
      ask: '이런 아침, 익숙하지 않나요?',
      title: ['톤업 선크림까지 발랐는데,', '여전히 가리고 싶은 아침'],
      bubbles: [
        '선크림 바르고 거울을 봤는데, 결국 컨실러를 또 꺼냈어요.',
        '커버하는 시간이 늘어날수록 출근 준비도 길어져요.',
        '오후 3시, 가리고 나왔는데도 생기 없어 보여요.',
        '유난히 칙칙해 보이는 날엔 더 가려도 똑같아요.',
      ],
    },

    /* 3. 고민(P) — 왜 매일 반복되는지 */
    pain: {
      title: ['아침마다 가리느라 바쁘고,', '오후 되면 건조해요'],
      photos: [
        { name: 'pain-concealer', alt: '볼에 컨실러를 찍어 바르는 얼굴 클로즈업', label: '또 꺼낸 컨실러', hint: '볼에 컨실러를 찍어 바르는 얼굴 클로즈업(1:1)' },
        { name: 'pain-office', alt: '에어컨 옆 모니터 앞에서 볼을 괴고 지친 얼굴', label: '냉난방 사무실', hint: '에어컨 옆 모니터 앞, 볼을 괴고 지친 얼굴(1:1)' },
        { name: 'pain-rush', alt: '출근 전 가방에서 쿠션과 컨실러를 급하게 꺼내는 모습', label: '늦어지는 출근', hint: '출근 전 가방에서 쿠션·컨실러를 급하게 꺼내는 모습(1:1)' },
      ],
      turn: '더 가리기보다, 근본적 해결이 필요합니다.',
    },

    /* 4. 해결(S) — POINT 01~04 */
    usp: {
      point: 'POINT 01',
      title: ['검증된 미백 성분에 집중했어요.', '나이아신아마이드 최대 함량 5.0%'],
      body: '유행 성분을 따라가는 대신, 나이아신아마이드 하나에 집중했어요.',
      rangeLabel: '미백 고시 함량',
      rangeMin: '2%',
      rangeMax: '5%',
      rangeMark: 'MORH 5.0%',
      vs: [
        { head: '흔한 방식', text: '유행 성분 여러 개를 조금씩' },
        { head: 'MORH', text: '검증된 미백 성분, 고시 상한까지' },
      ],
      before: { name: 'bright-before', alt: '사용 전, 톤이 고르지 않은 얼굴 클로즈업', label: '사용 전', hint: 'bright_before.jpg (4:5로 자름)' },
      after: { name: 'bright-after', alt: '사용 후, 톤이 맑아진 같은 얼굴 클로즈업', label: '사용 후', hint: 'bright_after.jpg (4:5로 자름)' },
    },
    skin: {
      point: 'POINT 02',
      title: ['14일·4주,', '피부 변화'],
      big: [
        { label: '피부 밝기', fn: '1)', value: '+10.0%' },
        { label: '피부 광택도', fn: '1)', value: '+21.5%' },
      ],
      // value: 막대 길이 계산용 절댓값(%)
      bars: [
        { label: '멜라닌 지수', fn: '2)', value: 7.4, text: '−7.4%' },
        { label: '경피수분손실량', fn: '2)', value: 19.2, text: '−19.2%' },
      ],
      before: { name: 'skin-before', alt: '사용 전, 광이 없는 볼 피부 클로즈업', label: '사용 전', hint: 'bright_before.jpg 눈 아래 볼 부분 (임시 — skinglow_before 가 after 와 같은 파일이라)' },
      after: { name: 'skin-after', alt: '사용 후, 윤기가 도는 볼 피부 클로즈업', label: '사용 후', hint: 'skinglow_after.png 눈 아래 볼 부분' },
      footnote: '20–45세 여성 32명, 1일 2회 1) 14일, 2) 4주 사용 후 기기 측정 결과. 개인차가 있을 수 있습니다.',
    },
    record: {
      point: 'POINT 03',
      title: ['4주 후,', '달라진 아침 화장'],
      body: '4주간 MORH를 사용하며, 아침 화장에 쓴 제품과 시간을 기록했어요.',
      cards: [
        { label: '베이스 화장 시간*', from: '4분', to: '30초' },
        { label: '주간 컨실러 사용*', from: '5.2회', to: '2.1회' },
        { label: '아침 베이스 단계*', from: '3.1단계', to: '1.8단계' },
      ],
      before: { name: 'vanity-before', alt: '사용 전 화장대: 톤업 크림·컨실러·쿠션·파우더', label: '사용 전', hint: 'step_4.jpg (4:5로 자름)' },
      after: { name: 'vanity-after', alt: '4주 후 화장대: MORH 미백크림과 쿠션만', label: '4주 후', hint: 'step_2.jpg (4:5로 자름)' },
      tableTitle: '아침 베이스 화장 (평균)',
      tableHead: ['제품', '사용 전', '4주 후'],
      tableRows: [
        ['톤업 크림', '50초', '없음'],
        ['컨실러', '1분 40초', '없음'],
        ['쿠션', '1분', '30초'],
        ['파우더', '30초', '없음'],
      ],
      tableTotal: ['합계', '4분', '30초'],
      note: '쿠션 하나로 마무리해도, 마음에 드는 피부로',
      footnote: FN_DIARY,
    },
    moist: {
      point: 'POINT 04',
      title: ['수분은 남고,', '유분은 남지 않아요'],
      hl: 0, // 띠 강조를 첫 줄(수분)에: 고민 '오후 되면 건조해요'와 아래 경피수분손실량 수치에 바로 이어짐
      body: '바로 선크림을 올려도 밀리지 않아요.',
      metricLabel: '경피수분손실량*',
      metric: '−19.2%',
      metricNote: '피부에서 빠져나가는 수분이 줄었다는 뜻이에요.',
      image: { name: 'moist-layer', alt: '볼에 MORH 크림을 펴 바르는 손가락 클로즈업', hint: 'texture.jpg (4:5로 자름)' },
      footnote: FN_DEVICE_4W,
    },
    use: {
      title: ['하루 두 번, [아침・저녁]으로', '4주째 아침, 가리지 않아도 마음에 드는 피부를 확인하세요.'],
      morning: ['토너', 'MORH', '선크림', '(필요하면) 쿠션'],
      timeline: ['DAY 1 저녁부터', '매일 아침·저녁', 'DAY 14 피부 측정', '4주, 화장대 다시 보기'],
    },
    final: {
      en: 'care, not cover',
      title: '가벼워진 아침, MORH.',
      cta: '첫 구매 혜택 받기',
    },
  },

  /* ───────── B. 홈 ───────── */
  home: {
    lead: '피부 밝기 +10.0%, 멜라닌 지수 −7.4%',
    // 모래시계 DAY 구간 자막. to = 이 자막을 보여 주는 마지막 DAY (2026-11-04: 2구간)
    // count: DAY fromDay → to 동안 숫자가 from → value 로 올라감(정적 화면·JS 없음에서는 최종값). small: DAY 14 에 나타남
    captions: [
      // DAY 1→14 동안 세 수치가 함께 변함(2026-12). small 은 [라벨, 숫자] 목록 — 숫자는 같은 DAY 진행도로 계산
      {
        to: 14, big: '피부 밝기가', count: { fromDay: 1, from: 0, value: 10, decimals: 1, prefix: '', suffix: '%' }, after: '개선됐어요',
        small: [
          { label: '멜라닌 지수', count: { fromDay: 1, from: 0, value: -7.4, decimals: 1, prefix: '', suffix: '%' } },
          { label: '피부 광택도', count: { fromDay: 1, from: 0, value: 21.5, decimals: 1, prefix: '+', suffix: '%' } },
        ],
      },
    ] as { to: number; big: string; after?: string; count?: RitualCount; small?: { label: string; count: RitualCount }[] }[],
    finalEn: 'care, not cover',
    // finalBig: \n 위치에서 줄바꿈
    finalBig: '가리기 바쁘던 지난날,\n보여 주고 싶은 피부로',
    finalSmall: 'MORH, 피부 변화의 시작',
    cta: '14일간의 피부 변화 보기',
    week4: {
      lead: '피부 말고도, 화장대도 기록했어요',
      title: '4주 후, 달라진 아침 화장',
      cards: [
        { label: '주간 컨실러', from: '5.2회', to: '2.1회' },
        { label: '선크림 다음 베이스 화장', from: '4분', to: '30초' },
      ],
      cta: '기록 자세히 보기',
      footnote: FOOTNOTE,
    },
  },

  // id 는 측정용 고정값(faq_open · faq_question = story_{id}). 문구를 바꿔도 그대로 둠
  faq: {
    label: 'FAQ',
    items: [
      { id: 'toneup', q: '톤업 크림인가요?', a: '아니요. 바르자마자 색을 바꾸지 않아요. 매일 바르는 미백 기능성 크림이에요.' },
      { id: 'cushion', q: '쿠션까지 안 써도 되나요?', a: '아니요. 쿠션을 없애는 제품이 아니에요. 쿠션 위에 컨실러를 덜 더하게 돕는 루틴이에요.' },
      { id: 'volume', q: '50mL로 얼마나 써요?', a: '아침·저녁 기준 약 3개월이에요.' },
    ],
  },
};
