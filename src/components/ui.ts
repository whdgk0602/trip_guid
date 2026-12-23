/** 시안 공통 버튼 모양. 링크와 버튼이 함께 쓴다 */
const button =
  "flex min-h-[50px] items-center justify-center gap-1.5 rounded-control px-5 text-body font-semibold no-underline disabled:opacity-60";
export const primaryButton = `${button} bg-primary text-white hover:text-white`;
export const outlineButton = `${button} border border-[#CFCFCF] bg-white text-text hover:text-text`;
export const textButton =
  "inline-flex min-h-11 items-center gap-1 text-meta font-medium text-text-sub no-underline hover:text-primary";

/** 데스크톱 내용 폭 1120px (좌우 여백 24px 포함 1168px) */
export const container = "mx-auto w-full max-w-[1168px] px-5 lg:px-6";
/** 결과·체크인·여행기 화면의 안내 상자 */
export const noteBox = "rounded-control bg-surface px-3.5 py-3 text-meta text-text-sub";
/** 화면 제목 (갤러리, 내 코스) */
export const pageTitle = "font-title text-[26px] leading-[1.4] font-normal tracking-[-0.03em] lg:text-[34px]";
