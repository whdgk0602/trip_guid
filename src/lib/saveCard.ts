import { toBlob } from 'html-to-image';

/** ShareCard의 원본 크기 노드를 PNG로 저장해요. 축소용 scale은 이 노드의 바깥 요소에 걸어 주세요. */
export async function saveCard(node: HTMLElement, fileName: string) {
  await document.fonts.ready;
  const blob = await toBlob(node, { pixelRatio: 1, width: node.offsetWidth, height: node.offsetHeight });
  if (!blob) throw new Error('이미지를 만들지 못했어요');

  const file = new File([blob], fileName, { type: 'image/png' });
  if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
