"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getOrCreateAnonymousId } from "@/lib/anonymousId";
import { addSavedRoute, findSameCourse, loadSavedRoutes, persistSavedRoutes, type Course } from "@/lib/savedRoutes";
import { Icon } from "./Icon";
import { outlineButton, primaryButton } from "./ui";

/**
 * 추천 여행을 내 코스에 담는다. 같은 추천 여행이 갤러리에 여러 번 올라가지 않게 비공개로 저장하고,
 * 공개는 내 코스에서 바꿀 수 있다.
 */
export function SavePackageButton({ course, className = "" }: { course: Course; className?: string }) {
  const [savedId, setSavedId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const routes = loadSavedRoutes(localStorage, getOrCreateAnonymousId(localStorage));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSavedId(findSameCourse(routes, course)?.id ?? null);
  }, [course]);

  function save() {
    try {
      const anonymousId = getOrCreateAnonymousId(localStorage);
      const routes = loadSavedRoutes(localStorage, anonymousId);
      // 다른 탭에서 이미 저장했으면 또 담지 않는다
      const same = findSameCourse(routes, course);
      const updated = same ? routes : addSavedRoute(routes, course, "private");
      if (!same) persistSavedRoutes(localStorage, anonymousId, updated);
      setSavedId((same ?? updated[updated.length - 1]).id);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  if (savedId) {
    return (
      <Link href={`/my/${savedId}`} className={`${outlineButton} ${className}`}>
        <Icon name="check" />
        저장했어요, 내 코스에서 보기
      </Link>
    );
  }
  return (
    <div className={`flex flex-col ${className}`}>
      <button type="button" onClick={save} className={primaryButton}>
        <Icon name="save" />
        내 코스에 저장
      </button>
      {failed && (
        <p role="alert" className="mt-2 text-meta text-danger">
          저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.
        </p>
      )}
    </div>
  );
}
