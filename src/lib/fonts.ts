import { Gowun_Dodum } from "next/font/google";
import localFont from "next/font/local";

/** 제목용. 굵기가 하나뿐이라 font-normal로만 쓴다 */
const gowun = Gowun_Dodum({ weight: "400", preload: false, variable: "--font-gowun-dodum" });

/** 본문용. npm 패키지 pretendard의 PretendardVariable.woff2 사본 (OFL) */
const pretendard = localFont({
  src: "./PretendardVariable.woff2",
  weight: "45 920",
  display: "swap",
  variable: "--font-pretendard",
});

/** app/layout.tsx의 <html className={fontVariables}> */
export const fontVariables = `${gowun.variable} ${pretendard.variable}`;
