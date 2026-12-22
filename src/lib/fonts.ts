import { Do_Hyeon, Gaegu, Gothic_A1 } from "next/font/google";

// 한글 글꼴은 용량이 커서 preload를 끄고, 필요한 조각만 받게 해요.
const doHyeon = Do_Hyeon({ weight: '400', preload: false, variable: '--font-do-hyeon' });
const gothicA1 = Gothic_A1({ weight: ['400', '500', '700'], preload: false, variable: '--font-gothic-a1' });
const gaegu = Gaegu({ weight: '700', preload: false, variable: '--font-gaegu' });

/** app/layout.tsx의 <html className={fontVariables}>에 넣어 주세요. */
export const fontVariables = [doHyeon.variable, gothicA1.variable, gaegu.variable].join(' ');
