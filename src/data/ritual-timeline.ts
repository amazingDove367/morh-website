/**
 * 홈 리추얼 장면 — 한국어 '긴 타임라인' (자막이 읽히도록 DAY 구간과 마지막 화면을 길게)
 * 스크롤 거리(svh) → 장면 진행도 p(src/scripts/ritual.ts 의 기존 타임라인) 대응표. 사이는 직선 보간.
 * - 0.56 까지(열기·붓기·확대)는 기존과 같은 속도(520svh 기준)
 * - 자막 1(DAY 01–06) · 자막 2(DAY 07–13): 각 약 한 화면 이상(110svh)
 * - DAY 14(140svh)와 마지막 화면(130svh)이 가장 오래 머묾
 * - DAY 14 자막이 사라진 뒤(0.88~0.935) 모래시계가 옮겨지고, 그다음 마지막 문구가 페이드인(0.935~0.985)
 * p 경계는 ritual.ts 의 dayAt(): DAY 07 이 되는 p≈0.672, DAY 14 가 되는 p≈0.821
 */
export const LONG_TIMELINE: [number, number][] = [
  [0, 0],
  [291.2, 0.56],
  [401.2, 0.672],
  [511.2, 0.821],
  [651.2, 0.88],
  [691.2, 0.935],
  [731.2, 0.985],
  [861.2, 1],
];
/** 자막 숫자 표기: 음수는 '−'(유니코드 빼기), prefix '+' 는 양수일 때만 붙임. 0 은 부호 없이 0.0% */
export type RitualCount = { fromDay: number; from: number; value: number; decimals: number; prefix: string; suffix: string };
export function fmtCount(c: Pick<RitualCount, 'decimals' | 'prefix' | 'suffix'>, v: number) {
  const s = Math.abs(v).toFixed(c.decimals);
  const zero = Number(s) === 0;
  return `${zero ? '' : v < 0 ? '−' : c.prefix}${s}${c.suffix}`;
}

/** 고정 구간 스크롤 길이(svh). 기존(다른 언어) 장면은 520 */
export const LONG_LEN = LONG_TIMELINE[LONG_TIMELINE.length - 1][0];
