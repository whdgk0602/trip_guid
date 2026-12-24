"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { OptionRow } from "@/components/OptionRow";
import { SiteHeader } from "@/components/SiteHeader";
import { noteBox, outlineButton, primaryButton } from "@/components/ui";
import { getOrCreateAnonymousId } from "@/lib/anonymousId";
import { getTier, setTier, type Tier } from "@/lib/tier";

type Phase = "compare" | "payment" | "complete";

const PRICE = "4,900원";

const ROWS: { label: string; free: string; premium: string }[] = [
  { label: "다녀온 기록", free: "없음", premium: "사진과 메모" },
  { label: "AI 여행기", free: "없음", premium: "여행마다 한 편" },
  { label: "공유 카드", free: "서비스 이름 표시", premium: "표시 없음" },
];

/** 지어낸 예시. 실제 가게의 후기처럼 보이지 않게 공공 장소만 쓰고, 화면에 예시라고 적는다 */
const SAMPLE_NOTES = [
  { place: "대릉원", note: "능 사이 길이 조용했다. 말없이 걸어도 좋았음" },
  { place: "첨성대", note: "생각보다 작아서 둘 다 웃었다" },
  { place: "월정교", note: "불 켜질 때까지 기다림. 손이 시렸지만 잘한 일" },
];

const SAMPLE_STORY = [
  "대릉원에서는 둘 다 말이 없었다. 둥근 능 사이로 난 길이 조용해서, 말없이 걸어도 어색하지 않았다.",
  "첨성대 앞에서는 같이 웃었다. 교과서에서 보던 것보다 작았기 때문이다. 월정교에 불이 켜질 때까지는 손이 시렸다. 그래도 기다리길 잘했다고, 돌아오는 길에 몇 번이나 말했다.",
];

const METHODS = [
  { value: "card", title: "신용·체크카드", desc: "카드 번호는 입력하지 않아요" },
  { value: "easy", title: "간편결제", desc: "비밀번호를 묻지 않아요" },
  { value: "phone", title: "휴대폰 결제", desc: "통신 요금에 더해지지 않아요" },
];

/** 실제 결제 없음 — 전달 문서 6장: 안내 화면과 결제 화면에 꼭 남긴다 */
const DEMO_NOTE = "체험용이라 실제로 결제되지 않아요. 돈이 나가지 않으니 편하게 눌러 보세요.";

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
              <p className={`${noteBox} mt-7 lg:mt-[22px]`}>{DEMO_NOTE}</p>
              <button type="submit" className={`${primaryButton} mt-3 w-full`}>
                {PRICE} 결제하기 (체험)
              </button>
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
            저장한 코스에서 바로 기록을 시작할 수 있어요.
          </p>
          <ul className="mb-[26px] border-y border-line py-[18px]">
            {["서비스 이름 없는 공유 카드", "체크인 기록과 AI 여행기"].map((t) => (
              <li key={t} className="flex min-h-9 items-center gap-2.5 text-body">
                <Icon name="check" size={20} className="text-primary" />
                {t}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2">
            <Link href="/my" className={primaryButton}>
              내 코스에서 기록 시작하기
            </Link>
            <Link href="/" className={outlineButton}>
              새 여행 만들기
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
      <main className="mx-auto w-full max-w-[1168px] px-5 pt-[26px] pb-8 lg:flex lg:items-start lg:gap-[72px] lg:px-6 lg:pt-14 lg:pb-[72px]">
        <div className="lg:min-w-0 lg:flex-1">
          <h1 className={`${heading} text-title lg:text-[36px]`}>
            다녀온 여행이
            <br />
            한 편의 글이 됩니다
          </h1>
          <p className="mt-2 text-[15px] leading-[1.65] text-text-sub lg:mt-2.5 lg:text-body">
            다녀온 곳마다 메모 한 줄과 사진을 남기면, AI가 그 기록을 엮어 여행기로 써 드려요.
          </p>

          <section aria-labelledby="sample" className="mt-7 rounded-panel bg-surface px-5 py-6 lg:p-8">
            <h2 id="sample" className="text-meta font-semibold text-primary">
              예시로 보는 여행기
            </h2>
            <p className="mt-0.5 text-caption text-text-mute">실제 후기가 아니라 지어낸 글이에요.</p>
            <dl className="mt-4 border-y border-line-strong py-3 text-[15px] leading-[1.6]">
              {SAMPLE_NOTES.map((n) => (
                <div key={n.place} className="flex gap-3 py-1">
                  <dt className="w-14 shrink-0 font-semibold">{n.place}</dt>
                  <dd className="min-w-0 text-text-sub">{n.note}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex flex-col gap-3 text-body leading-[1.8]">
              {SAMPLE_STORY.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
          </section>
        </div>

        <div className="mt-9 lg:mt-0 lg:min-w-0 lg:flex-1">
          <h2 className="text-section font-semibold tracking-[-0.02em]">프리미엄에서 달라지는 것</h2>
          <p className="mt-1 mb-2 text-meta text-text-mute">여행 만들기, 장소 소개, 축제, 1박 2일은 모두 무료예요.</p>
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
          <p className={noteBox}>{DEMO_NOTE}</p>
          <p className="mt-3 text-caption text-text-mute">
            등급은 이 브라우저에만 저장돼요. 브라우저 데이터를 지우거나 기기를 바꾸면 무료로 돌아가요.
          </p>
        </div>
      </main>
    </div>
  );
}
