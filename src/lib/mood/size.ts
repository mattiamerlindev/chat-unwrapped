import manifest from './manifest.json';

/** Everything the browser downloads the first time mood analysis runs. */
export const MOOD_DOWNLOAD_BYTES = [...manifest.files, ...manifest.runtime].reduce(
  (sum, file) => sum + file.size,
  0,
);
