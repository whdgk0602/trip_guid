import { createHash } from "node:crypto";
import { isSceneKey, isTourSpot, type CourseMeta, type SpotPhoto } from "@/lib/course";
import { parseTrip } from "@/lib/trip";
import type { Spot } from "./buildCourse";
import { verifyCourse, type SignableCourse } from "./courseSignature";
import type { GalleryRecord, GalleryStore } from "./galleryStore";

export const GALLERY_PAGE_SIZE = 50;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_SPOTS = 9;
const MAX_FIELD = 300;

export type GalleryErrorCode = "INVALID" | "BAD_SIGNATURE" | "FORBIDDEN";

export class GalleryError extends Error {
  constructor(public readonly code: GalleryErrorCode) {
    super(code);
    this.name = "GalleryError";
  }
}

/** 갤러리 응답에 나가는 형태 — 소유자 정보 없음 */
export type PublicCourse = Omit<GalleryRecord, "ownerHash">;

export function hashOwner(ownerId: string): string {
  return createHash("sha256").update(`dailyroute:${ownerId}`).digest("hex");
}

function isText(value: unknown, max = MAX_FIELD): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= max;
}

/** 사진은 관광공사 것만 받는다. 없으면 undefined, 형식이 틀리면 null */
function toPhoto(value: unknown): SpotPhoto | undefined | null {
  if (value === undefined) return undefined;
  const p = value as Record<string, unknown> | null;
  if (
    p?.source !== "tourapi" ||
    !isText(p.url) ||
    !p.url.startsWith("https://") ||
    !isText(p.credit, 60) ||
    typeof p.canExport !== "boolean"
  ) {
    return null;
  }
  return { url: p.url, source: "tourapi", credit: p.credit, canExport: p.canExport };
}

function toSpots(value: unknown): Spot[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_SPOTS) return null;
  const spots: Spot[] = [];
  for (const s of value as Record<string, unknown>[]) {
    if (
      !isText(s?.id, 64) ||
      !isTourSpot({ id: s.id }) ||
      !isText(s?.name) ||
      !isText(s?.category, 40) ||
      !isText(s?.description) ||
      typeof s?.address !== "string" ||
      s.address.length > MAX_FIELD
    ) {
      return null;
    }
    const photo = toPhoto(s.photo);
    if (photo === null) return null;
    const located = s.lat !== undefined || s.lng !== undefined;
    if (located && !(Number.isFinite(s.lat) && Number.isFinite(s.lng))) return null;
    spots.push({
      id: s.id,
      name: s.name,
      category: s.category,
      description: s.description,
      address: s.address,
      ...(located && { lat: s.lat as number, lng: s.lng as number }),
      ...(photo && { photo }),
    });
  }
  return spots;
}

const MAX_STATION = 30;

/** 역명판·풍경 메타 — 없으면 예전 코스. 형식이 틀리면 null */
function toMeta(course: Record<string, unknown>): CourseMeta | null {
  const meta: CourseMeta = {};
  for (const key of ["from", "to"] as const) {
    const v = course[key];
    if (v === undefined) continue;
    if (!isText(v, MAX_STATION)) return null;
    meta[key] = v;
  }
  if (course.scene !== undefined) {
    if (!isSceneKey(course.scene)) return null;
    meta.scene = course.scene;
  }
  const trip = parseTrip(course.trip);
  if (trip) meta.trip = trip;
  return meta;
}

/** 밖에서 돌아온 코스를 검사해 우리 서버가 서명한 것만 돌려준다 */
export function readSignedCourse(value: unknown, signature: unknown, secret: string): SignableCourse {
  const course = value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  const spots = toSpots(course?.spots);
  const meta = course ? toMeta(course) : null;
  if (!meta || !isText(course?.title, 60) || !isText(course?.intro) || !spots || typeof signature !== "string") {
    throw new GalleryError("INVALID");
  }
  const signed = { title: course.title as string, intro: course.intro as string, spots, ...meta };
  if (!verifyCourse(signed, signature, secret)) throw new GalleryError("BAD_SIGNATURE");
  return signed;
}

export type PublishInput = {
  id: unknown;
  ownerId: unknown;
  course: unknown;
  signature: unknown;
  createdAt: unknown;
};

/**
 * 공개 코스 게시 (같은 id로 다시 보내도 결과가 같음 — 마이페이지 동기화에 사용).
 * - 생성 API 서명이 맞아야 함 (위조 콘텐츠 차단)
 * - 이미 다른 사람이 같은 id로 올렸다면 거부
 */
export async function publishCourse(
  store: GalleryStore,
  input: PublishInput,
  secret: string,
  now: Date = new Date(),
): Promise<PublicCourse> {
  const course = input.course as Record<string, unknown> | null;
  if (
    typeof input.id !== "string" ||
    !UUID.test(input.id) ||
    typeof input.ownerId !== "string" ||
    !UUID.test(input.ownerId)
  ) {
    throw new GalleryError("INVALID");
  }
  const { title, intro, spots, ...meta } = readSignedCourse(course, input.signature, secret);

  const ownerHash = hashOwner(input.ownerId);
  const existing = await store.get(input.id);
  if (existing && existing.ownerHash !== ownerHash) {
    throw new GalleryError("FORBIDDEN");
  }

  // 클라이언트가 보낸 저장 시각은 미래만 아니면 신뢰 (최신순 정렬 기준)
  const claimed = typeof input.createdAt === "string" ? Date.parse(input.createdAt) : NaN;
  const createdAt =
    existing?.createdAt ??
    (Number.isFinite(claimed) && claimed <= now.getTime()
      ? new Date(claimed).toISOString()
      : now.toISOString());

  const record: GalleryRecord = { id: input.id, ownerHash, title, intro, spots, ...meta, createdAt };
  await store.put(record);
  return toPublic(record);
}

/** 게시 취소 (비공개 전환). 없는 코스는 성공으로 취급 */
export async function unpublishCourse(
  store: GalleryStore,
  id: unknown,
  ownerId: unknown,
): Promise<void> {
  if (typeof id !== "string" || !UUID.test(id) || typeof ownerId !== "string") {
    throw new GalleryError("INVALID");
  }
  const existing = await store.get(id);
  if (!existing) return;
  if (existing.ownerHash !== hashOwner(ownerId)) {
    throw new GalleryError("FORBIDDEN");
  }
  await store.remove(id);
}

function toPublic(record: GalleryRecord): PublicCourse {
  const { id, title, intro, spots, from, to, scene, trip, createdAt } = record;
  return { id, title, intro, spots, from, to, scene, trip, createdAt };
}

export async function listGallery(store: GalleryStore): Promise<PublicCourse[]> {
  const records = await store.listNewest(GALLERY_PAGE_SIZE);
  // 카카오 장소가 든 예전 코스는 보관할 수 없어 보이는 대로 지운다 (2026-12-23)
  const legacy = records.filter((r) => !r.spots.every(isTourSpot));
  await Promise.all(legacy.map((r) => store.remove(r.id)));
  return records.filter((r) => !legacy.includes(r)).map(toPublic);
}

/** 공유 링크로 여는 공개 코스 하나. 비공개로 바꿨거나 지웠으면 null */
export async function getPublicCourse(store: GalleryStore, id: string): Promise<PublicCourse | null> {
  if (!UUID.test(id)) return null;
  const record = await store.get(id);
  return record && record.spots.every(isTourSpot) ? toPublic(record) : null;
}
