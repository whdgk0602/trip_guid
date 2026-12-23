"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { OptionRow } from "@/components/OptionRow";
import { SiteHeader } from "@/components/SiteHeader";
import { CoverImage } from "@/components/SpotPhoto";
import { outlineButton, primaryButton } from "@/components/ui";
import { getOrCreateAnonymousId } from "@/lib/anonymousId";
import { getTier, setTier, type Tier } from "@/lib/tier";

type Phase = "compare" | "payment" | "complete";

const PRICE = "4,900원";

const ROWS: { label: string; free: string; premium: string }[] = [
  { label: "코스 만들기", free: "무제한", premium: "무제한" },
  { label: "코스당 스팟", free: "3곳", premium: "5곳" },
  { label: "공유 카드", free: "서비스 이름 표시", premium: "표시 없음" },
  { label: "체크인 기록", free: "없음", premium: "사진과 메모" },
  { label: "AI 여행기", free: "없음", premium: "있음" },
];

const METHODS = [
  { value: "card", title: "신용·체크카드", desc: "카드 번호는 입력하지 않아요" },
  { value: "easy", title: "간편결제", desc: "버튼 한 번으로 결제해요" },
  { value: "phone", title: "휴대폰 결제", desc: "통신 요금에 더해져요" },
];

/** 실제 결제 없음 — 전달 문서 6장: 안내 화면과 결제 화면에 꼭 남긴다 */
const DEMO_NOTE = "포트폴리오 시연용 서비스라 실제 결제는 이루어지지 않아요.";

const heading = "font-title font-normal leading-[1.4] tracking-[-0.03em]";

export default function PlanPage() {
  const [anonymousId, setAnonymousId] = useState("");
  const [tier, setTierState] = useState<Tier>("free");
  const [phase, setPhase] = useState<Phase>("compare");
  const [method, setMethod] = useState("card");

  useEffect(() => {
    const id = getOrCreateAnonymousId(localStorage);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnonymousId(id);
    setTierState(getTier(localStorage, id));
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [phase]);

  function handlePay() {
    setTier(localStorage, anonymousId, "premium");
    setTierState("premium");
    setPhase("complete");
  }

  function handleRevertToFree() {
    setTier(localStorage, anonymousId, "free");
    setTierState("free");
    setPhase("compare");
  }

  if (phase === "payment") {
    return (
      <div className="flex min-h-screen flex-col">
        <div className="hidden lg:block">
          <SiteHeader />
        </div>
        <div className="px-2 py-1.5 lg:mx-auto lg:w-full lg:max-w-[928px] lg:px-3 lg:pt-6 lg:pb-0">
          <button
            type="button"
            onClick={() => setPhase("compare")}
            aria-label="프리미엄 안내로"
            className="flex size-11 items-center justify-center"
          >
            <Icon name="back" size={24} />
          </button>
        </div>
        <main className="mx-auto w-full max-w-[928px] px-5 pt-1 pb-8 lg:px-6 lg:pb-[72px]">
          <h1 className={`${heading} text-[26px] lg:text-[34px]`}>결제하기</h1>
          <form
            className="mt-6 flex flex-col gap-[30px] lg:mt-8 lg:flex-row lg:items-start lg:gap-16"
            onSubmit={(e) => {
              e.preventDefault();
              handlePay();
            }}
          >
            <fieldset className="min-w-0 lg:flex-1">
              <legend className="text-[17px] font-semibold">결제수단</legend>
              {METHODS.map((m) => (
                <OptionRow
                  key={m.value}
                  name="method"
                  value={m.value}
                  title={m.title}
                  description={m.desc}
                  checked={method === m.value}
                  onSelect={() => setMethod(m.value)}
                />
              ))}
            </fieldset>
            <div className="lg:w-[340px] lg:shrink-0 lg:rounded-panel lg:border lg:border-line lg:p-6">
              <dl className="grid grid-cols-[1fr_auto] items-center gap-y-2.5 text-[15px]">
                <dt className="text-text-sub">프리미엄 1개월</dt>
                <dd className="text-right">{PRICE}</dd>
                <dt className="self-stretch border-t border-line pt-3 font-semibold">결제 금액</dt>
                <dd className="border-t border-line pt-3 text-right text-name font-semibold">{PRICE}</dd>
              </dl>
              <button type="submit" className={`${primaryButton} mt-7 mb-3.5 w-full lg:mt-[22px]`}>
                {PRICE} 결제하기
              </button>
              <p className="text-caption text-text-mute">{DEMO_NOTE}</p>
            </div>
          </form>
        </main>
      </div>
    );
  }

  if (phase === "complete") {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-[488px] px-5 pt-14 pb-8 lg:px-6 lg:py-24">
          <span className="flex size-[26px] items-center justify-center rounded-full bg-primary text-white">
            <Icon name="check" size={16} strokeWidth={2} />
          </span>
          <h1 className={`${heading} mt-3.5 text-title lg:text-[34px]`}>프리미엄이 시작됐어요</h1>
          <p className="mt-1.5 mb-[26px] text-[15px] leading-[1.65] text-text-sub lg:text-body">
            이제 만드는 코스부터 바로 달라져요.
          </p>
          <ul className="mb-[26px] border-y border-line py-[18px]">
            {["코스마다 스팟 5곳", "서비스 이름 없는 공유 카드", "체크인 기록과 AI 여행기"].map((t) => (
              <li key={t} className="flex min-h-9 items-center gap-2.5 text-body">
                <Icon name="check" size={20} className="text-primary" />
                {t}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2">
            <Link href="/" className={primaryButton}>
              새 코스 만들기
            </Link>
            <Link href="/my" className={outlineButton}>
              내 코스 보기
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const cell = "border-b border-line py-[15px] text-[15px] leading-[1.6]";

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <div className="mx-auto w-full max-w-[1168px] lg:flex lg:items-start lg:gap-[72px] lg:px-6 lg:pt-14 lg:pb-[72px]">
        {/* 시안의 예시 사진 자리. 쓸 수 있는 사진이 생기기 전까지 공용 이미지를 쓴다 */}
        <CoverImage className="h-[220px] lg:h-[560px] lg:w-[400px] lg:flex-1 lg:rounded-panel" />
        <main className="px-5 pt-[26px] pb-8 lg:min-w-0 lg:flex-[1.15] lg:p-0">
          <h1 className={`${heading} text-title lg:text-[36px]`}>
            같은 길을 조금 더
            <br />
            깊게 걷고 싶다면
          </h1>
          <p className="mt-2 mb-[22px] text-[15px] leading-[1.65] text-text-sub lg:mt-2.5 lg:mb-6 lg:text-body">
            다섯 곳을 추천받고, 다녀온 기록을 여행기로 남겨 보세요.
          </p>
          <table className="w-full">
            <caption className="sr-only">무료와 프리미엄 비교</caption>
            <thead>
              <tr>
                <th scope="col" className={`${cell} w-[32%] text-left font-normal text-text-mute`}>
                  기능
                </th>
                <th scope="col" className={`${cell} w-[34%] text-center font-medium text-text-mute`}>
                  무료
                </th>
                <th scope="col" className={`${cell} w-[34%] text-center font-semibold text-primary`}>
                  프리미엄
                </th>
              </tr>
            </thead>
            <tbody className="[&>tr:last-child>*]:border-b-0">
              {ROWS.map((r) => (
                <tr key={r.label}>
                  <th scope="row" className={`${cell} text-left font-medium`}>
                    {r.label}
                  </th>
                  <td className={`${cell} text-center text-text-mute`}>{r.free}</td>
                  <td className={`${cell} text-center font-semibold`}>{r.premium}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-5 mb-4 flex flex-col gap-3.5 border-t border-text pt-[22px] lg:mt-3.5 lg:mb-[18px] lg:flex-row lg:items-center lg:justify-between lg:gap-4">
            <p className="text-[26px] leading-[1.6] font-semibold tracking-[-0.02em]">
              {tier === "premium" ? <span className="text-section">프리미엄을 쓰고 있어요</span> : `월 ${PRICE}`}
            </p>
            {tier === "premium" ? (
              <button type="button" onClick={handleRevertToFree} className={outlineButton}>
                무료로 되돌리기 (시연용)
              </button>
            ) : (
              <button type="button" onClick={() => setPhase("payment")} className={`${primaryButton} lg:w-[220px]`}>
                프리미엄 구매하기
              </button>
            )}
          </div>
          <p className="text-caption text-text-mute">{DEMO_NOTE}</p>
          <p className="text-caption text-text-mute">
            등급은 이 브라우저에만 저장돼요. 브라우저 데이터를 지우거나 기기를 바꾸면 무료로 돌아가요.
          </p>
        </main>
      </div>
    </div>
  );
}
