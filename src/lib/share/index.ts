export { cardFileName, cardModel, REPO_URL } from './model';
export { CARD_HEIGHT, CARD_WIDTH, renderCard } from './render';

const probe = () => new File([], 'card.png', { type: 'image/png' });

/** True when the browser can hand a PNG to the native share sheet. */
export const canShareFiles = () =>
  typeof navigator.canShare === 'function' && navigator.canShare({ files: [probe()] });

/**
 * Opens the share sheet when files can be shared, otherwise downloads the PNG.
 * Must run soon after a user gesture: Safari refuses navigator.share otherwise.
 */
export async function shareOrDownload(blob: Blob, fileName: string, title: string) {
  const file = new File([blob], fileName, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      // Any other failure (e.g. permission denied) falls through to a plain download.
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
