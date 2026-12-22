"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { SiteHeader } from "@/components/SiteHeader";
import { Stamp } from "@/components/Stamp";
import { getOrCreateAnonymousId } from "@/lib/anonymousId";
import { getTier, setTier, type Tier } from "@/lib/tier";

type Phase = "compare" | "payment" | "complete";

const PRICE = "4,900원";

const ROWS: { label: string; free: string; premium: string }[] = [
  { label: "코스 만들기", free: "무제한", premium: "무제한" },
  { label: "코스당 스팟", free: "3개", premium: "5개" },
  { label: "공유 카드", free: "워터마크 포함", premium: "워터마크 없음" },
  { label: "체크인", free: "잠금", premium: "이용 가능" },
  { label: "AI 여행기", free: "잠금", premium: "이용 가능" },
];

const METHODS: { value: string; title: string; desc: string; icon: IconName }[] = [
  { value: "card", title: "신용·체크카드", desc: "카드 번호는 입력하지 않아요", icon: "card" },
  { value: "easy", title: "간편결제", desc: "버튼 한 번으로 결제해요", icon: "easy" },
  { value: "phone", title: "휴대폰 결제", desc: "통신 요금에 더해져요", icon: "phone" },
];

const primaryButton =
  "flex min-h-[54px] w-full items-center justify-center gap-2 rounded-pill bg-route px-[22px] font-display text-button text-white no-underline hover:text-white";
const secondaryButton =
  "flex min-h-[54px] w-full items-center justify-center gap-2 rounded-pill border-2 border-ink px-[22px] font-display text-button text-ink no-underline";

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2 rounded-[14px] bg-mute px-4 py-3.5 text-label leading-[1.55] text-ink-2">
      <Icon name="info" size={18} className="mt-0.5" />
      <span>{children}</span>
    </div>
  );
}

/** 실제 결제 없음 — README 3장: 안내 화면과 결제 화면에 꼭 남긴다 */
const DEMO_NOTE = "포트폴리오 시연용 서비스예요. 실제 결제는 이루어지지 않아요.";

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
      <div className="flex min-h-screen flex-col bg-paper text-ink">
        <div className="mx-auto w-full max-w-[1200px] px-2 py-3 lg:px-6">
          <button
            type="button"
            onClick={() => setPhase("compare")}
            aria-label="프리미엄 안내로"
            className="flex size-11 items-center justify-center rounded-pill"
          >
            <Icon name="back" size={24} />
          </button>
        </div>
        <main className="mx-auto flex w-full max-w-[560px] flex-col gap-[22px] px-4 pt-1 pb-8">
          <h1 className="px-1 font-display text-[36px] leading-[1.16] font-normal tracking-[-0.01em] lg:text-title-1-lg">
            프리미엄 결제
          </h1>
          <form
            className="flex flex-col gap-[22px]"
            onSubmit={(e) => {
              e.preventDefault();
              handlePay();
            }}
          >
            <fieldset className="flex flex-col gap-2.5">
              <legend className="pb-3 pl-1 font-display text-title-3">결제수단</legend>
              {METHODS.map((m) => {
                const checked = method === m.value;
                return (
                  <label
                    key={m.value}
                    className={`flex cursor-pointer items-center gap-3.5 rounded-card border-[2.5px] bg-surface p-4 ${
                      checked ? "border-ink" : "border-line"
                    }`}
                  >
                    <span
                      className={`flex size-12 shrink-0 items-center justify-center rounded-[14px] ${checked ? "bg-sun" : "bg-mute"}`}
                    >
                      <Icon name={m.icon} size={24} />
                    </span>
                    <span className="flex flex-1 flex-col gap-0.5">
                      <span className="font-display text-[20px]">{m.title}</span>
                      <span className="text-label leading-[1.5] text-ink-2">{m.desc}</span>
                    </span>
                    <input
                      type="radio"
                      name="method"
                      value={m.value}
                      checked={checked}
                      onChange={() => setMethod(m.value)}
                      className="m-0 size-[22px] shrink-0 accent-route"
                    />
                  </label>
                );
              })}
            </fieldset>
            <dl className="grid grid-cols-[1fr_auto] gap-y-3 rounded-card bg-surface p-[18px] text-body">
              <dt className="text-ink-2">프리미엄 1개월</dt>
              <dd className="text-right">{PRICE}</dd>
              <dt className="border-t-[1.5px] border-line pt-3 font-bold">결제 금액</dt>
              <dd className="border-t-[1.5px] border-line pt-3 text-right font-display text-title-3">{PRICE}</dd>
            </dl>
            <Note>{DEMO_NOTE}</Note>
            <button type="submit" className={primaryButton}>
              {PRICE} 결제하기
            </button>
          </form>
        </main>
      </div>
    );
  }

  if (phase === "complete") {
    const today = new Date();
    return (
      <div className="flex min-h-screen flex-col bg-paper text-ink">
        <SiteHeader premium />
        <main className="mx-auto flex w-full max-w-[560px] flex-col gap-7 px-4 pt-10 pb-8">
          <div className="flex flex-col gap-2.5 px-1">
            <h1 className="font-display text-title-1 font-normal tracking-[-0.01em] lg:text-[48px] lg:leading-[1.16]">
              이제 다섯 정거장까지
              <br />갈 수 있어요
            </h1>
            <p className="text-body text-ink-2">프리미엄이 시작됐어요. 지금 만든 코스부터 바로 달라져요.</p>
          </div>
          <div className="overflow-hidden">
            <div className="relative flex animate-ticket overflow-hidden rounded-[20px] bg-sun">
              <div className="flex flex-1 flex-col gap-1.5 px-5 py-[22px]">
                <span className="text-label font-bold">데일리루트</span>
                <span className="font-display text-[30px] leading-[1.15]">프리미엄 승차권</span>
                <span className="text-[15px]">월 {PRICE}</span>
              </div>
              <div className="flex w-[92px] items-center justify-center border-l-[3px] border-dashed border-ink">
                <Stamp date={`${today.getMonth() + 1}.${today.getDate()}`} label="탑승" size={70} />
              </div>
              <span aria-hidden className="absolute -top-3 right-[81px] size-6 rounded-pill bg-paper" />
              <span aria-hidden className="absolute right-[81px] -bottom-3 size-6 rounded-pill bg-paper" />
            </div>
          </div>
          <ul className="flex flex-col gap-3.5 px-1 text-body font-medium">
            {["코스마다 스팟 5개", "워터마크 없는 공유 카드", "체크인과 AI 여행기"].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <Icon name="check" className="text-leaf" />
                {t}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2.5">
            <Link href="/my" className={primaryButton}>
              내 코스 보기
            </Link>
            <Link href="/" className={secondaryButton}>
              새 코스 만들기
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const isPremium = tier === "premium";

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <div className="bg-sun">
        <SiteHeader premium={isPremium} />
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2.5 px-5 pt-[22px] pb-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:px-6 lg:pt-8 lg:pb-10">
          <div className="flex flex-col gap-2.5">
            <h1 className="font-display text-display font-normal tracking-[-0.01em] lg:text-[72px] lg:leading-[1.16]">
              같은 길에서
              <br />두 정거장 더
            </h1>
            <p className="text-body font-medium lg:text-[19px]">다섯 곳을 걷고, 도장을 찍고, 여행기로 남겨요.</p>
          </div>
          <img
            src="/plan-stops.svg"
            alt="무료는 세 정거장, 프리미엄은 다섯 정거장"
            width={350}
            height={172}
            className="w-full max-w-[350px] lg:max-w-[460px]"
          />
        </div>
      </div>

      <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-5 px-4 pt-6 pb-9 lg:flex-row lg:items-start lg:gap-12 lg:px-6 lg:pt-12">
        <table className="w-full overflow-hidden rounded-[20px] bg-surface lg:flex-[1.3]">
          <caption className="sr-only">무료와 프리미엄 비교</caption>
          <thead>
            <tr>
              <th scope="col" className="w-[32%] px-2 py-[15px] pl-4 text-left text-[15px] font-normal text-ink-2">
                기능
              </th>
              <th scope="col" className="w-[34%] px-2 py-[15px] text-center font-display text-[19px] font-normal">
                무료
              </th>
              <th scope="col" className="w-[34%] bg-sun px-2 py-[15px] text-center font-display text-[19px] font-normal">
                프리미엄
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.label}>
                <th scope="row" className="border-t-[1.5px] border-line px-2 py-[15px] pl-4 text-left text-[15px] font-medium">
                  {r.label}
                </th>
                <td className="border-t-[1.5px] border-line px-2 py-[15px] text-center text-[15px] text-ink-2">{r.free}</td>
                <td className="border-t-[1.5px] border-[#EBD48F] bg-sun-soft px-2 py-[15px] text-center text-[15px] font-bold">
                  {r.premium}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex flex-col gap-5 lg:flex-1">
          {isPremium ? (
            <>
              <p className="px-1 pt-2 font-display text-title-2">프리미엄을 쓰고 있어요</p>
              <Link href="/my" className={primaryButton}>
                내 코스 보기
              </Link>
              <button type="button" onClick={handleRevertToFree} className={secondaryButton}>
                무료로 되돌리기 (시연용)
              </button>
            </>
          ) : (
            <>
              <div className="px-1 pt-2">
                <span className="font-display text-display leading-none">월 {PRICE}</span>
              </div>
              <button type="button" onClick={() => setPhase("payment")} className={primaryButton}>
                프리미엄 구매하기
              </button>
            </>
          )}
          <Note>{DEMO_NOTE}</Note>
          <Note>등급은 이 브라우저에만 저장돼요. 브라우저 데이터를 지우거나 기기를 바꾸면 무료로 돌아가요.</Note>
        </div>
      </main>
    </div>
  );
}
