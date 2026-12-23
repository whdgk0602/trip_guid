// 우리 코스에 나오는 장소의 사진을 얼마나 찾을 수 있는지 세어 보는 점검용 스크립트예요. (Node 18 이상)
// 실행: TOURAPI_KEY=일반인증키(Decoding) GOOGLE_KEY=... node scripts/check-photos.mjs spots.json
// spots.json: [{ "name": "서울숲", "category": "공원", "lat": 37.5444, "lng": 127.0374 }, ...]
// GOOGLE_KEY는 없어도 돼요. 넣으면 구글 요금이 생길 수 있으니 하루 한도를 먼저 걸어 주세요.
import { readFile, writeFile } from 'node:fs/promises';

const { TOURAPI_KEY, GOOGLE_KEY } = process.env;
const spots = JSON.parse(await readFile(process.argv[2] ?? 'spots.json', 'utf8'));
if (!TOURAPI_KEY && !GOOGLE_KEY) throw new Error('TOURAPI_KEY나 GOOGLE_KEY가 필요해요');

const norm = (s) => s.replace(/\(.*?\)|\[.*?\]|\s/g, '').toLowerCase();
const same = (a, b) => { const [x, y] = [norm(a), norm(b)]; return x.length > 1 && y.length > 1 && (x.includes(y) || y.includes(x)); };

async function tour(s) {
  const q = new URLSearchParams({ serviceKey: TOURAPI_KEY, MobileOS: 'ETC', MobileApp: 'dailyroute', _type: 'json', mapX: s.lng, mapY: s.lat, radius: '300', numOfRows: '100', pageNo: '1', arrange: 'O' });
  const r = await fetch(`https://apis.data.go.kr/B551011/KorService2/locationBasedList2?${q}`);
  const text = await r.text();
  let body;
  try { body = JSON.parse(text).response.body; } catch { throw new Error(`TourAPI ${r.status}: ${text.slice(0, 160)}`); }
  const items = [body?.items?.item ?? []].flat();
  const hit = items.find((i) => i.firstimage && same(i.title, s.name));
  return hit ? { found: hit.title, url: hit.firstimage, license: hit.cpyrhtDivCd || '확인 필요' } : null;
}

async function google(s) {
  const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GOOGLE_KEY, 'X-Goog-FieldMask': 'places.displayName,places.photos' },
    body: JSON.stringify({ textQuery: s.name, languageCode: 'ko', pageSize: 3, locationBias: { circle: { center: { latitude: s.lat, longitude: s.lng }, radius: 300 } } }),
  });
  if (!r.ok) throw new Error(`Google ${r.status}: ${(await r.text()).slice(0, 160)}`);
  const hit = ((await r.json()).places ?? []).find((p) => p.photos?.length && same(p.displayName.text, s.name));
  return hit ? { found: hit.displayName.text, count: hit.photos.length } : null;
}

const rows = [];
for (const s of spots) {
  const row = { name: s.name, category: s.category };
  if (TOURAPI_KEY) row.tourapi = await tour(s);
  if (GOOGLE_KEY) row.google = await google(s);
  rows.push(row);
}
const pct = (list, f) => `${list.filter(f).length}/${list.length} (${Math.round((list.filter(f).length / list.length) * 100)}%)`;
const table = {};
for (const c of ['전체', ...new Set(rows.map((r) => r.category))]) {
  const l = c === '전체' ? rows : rows.filter((r) => r.category === c);
  table[c] = { ...(TOURAPI_KEY && { 'TourAPI 사진': pct(l, (r) => r.tourapi), 'TourAPI 1유형': pct(l, (r) => r.tourapi?.license === 'Type1') }), ...(GOOGLE_KEY && { '구글 사진': pct(l, (r) => r.google) }) };
}
console.table(table);
await writeFile('photo-check.json', JSON.stringify(rows, null, 2));
console.log('장소별 결과: photo-check.json (이름이 맞게 연결됐는지 눈으로 확인해 주세요)');
