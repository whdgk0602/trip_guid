"use client";

import { useState } from "react";
import { addDays, COMPANIONS, koreanDate, TASTES, thisWeekend, type Trip } from "@/lib/trip";

type When = "any" | "weekend" | "date";

const WHENS: [When, string][] = [
  ["any", "아직 몰라요"],
  ["weekend", "이번 주말"],
  ["date", "날짜 고르기"],
];

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-11 rounded-full border px-4 text-[15px] ${
        on ? "border-primary bg-primary font-semibold text-white" : "border-line-strong"
      }`}
    >
      {children}
    </button>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="mt-5">
      <p className="mb-2 text-meta font-semibold">{label}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

function initialWhen(trip: Trip): When {
  if (!trip.start) return "any";
  const weekend = thisWeekend(koreanDate());
  return trip.start === weekend.start && trip.end === weekend.end ? "weekend" : "date";
}

/** 며칠·언제·누구와·취향. 하나도 고르지 않아도 된다 */
export function TripOptions({ value, onChange }: { value: Trip; onChange: (trip: Trip) => void }) {
  const [when, setWhen] = useState<When>(() => initialWhen(value));
  const today = koreanDate();

  function choose(next: When) {
    setWhen(next);
    const dates =
      next === "weekend" ? thisWeekend(today) : next === "date" ? { start: today, end: today } : { start: undefined, end: undefined };
    onChange({ ...value, ...dates });
  }

  return (
    <>
      <Group label="얼마나 머무나요?">
        <Chip on={!value.nights} onClick={() => onChange({ ...value, nights: undefined })}>
          당일치기
        </Chip>
        <Chip on={value.nights === 1} onClick={() => onChange({ ...value, nights: 1 })}>
          1박 2일
        </Chip>
      </Group>
      <Group label="언제 가나요?">
        {WHENS.map(([key, label]) => (
          <Chip key={key} on={when === key} onClick={() => choose(key)}>
            {label}
          </Chip>
        ))}
        {when === "date" && (
          <input
            type="date"
            aria-label="여행 날짜"
            value={value.start ?? today}
            min={today}
            max={addDays(today, 365)}
            onChange={(e) => e.target.value && onChange({ ...value, start: e.target.value, end: e.target.value })}
            className="h-11 rounded-control border border-line-strong px-3 text-[15px]"
          />
        )}
      </Group>
      <Group label="누구와 가나요?">
        {COMPANIONS.map(([key, label]) => (
          <Chip
            key={key}
            on={value.companion === key}
            onClick={() => onChange({ ...value, companion: value.companion === key ? undefined : key })}
          >
            {label}
          </Chip>
        ))}
      </Group>
      <Group label="무엇을 좋아하나요? 여러 개 골라도 돼요">
        {TASTES.map(([key, label]) => {
          const on = value.tastes?.includes(key) ?? false;
          return (
            <Chip
              key={key}
              on={on}
              onClick={() =>
                onChange({
                  ...value,
                  tastes: on ? value.tastes?.filter((t) => t !== key) : [...(value.tastes ?? []), key],
                })
              }
            >
              {label}
            </Chip>
          );
        })}
      </Group>
    </>
  );
}
