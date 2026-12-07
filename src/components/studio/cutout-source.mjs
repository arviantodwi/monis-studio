// Public filenames stay stable for the placement measurements. Give retouched
// artwork a new optimizer URL so returning visitors get the same cutouts.
export const cutoutSearch = '?v=2';

/** @param {string} path */
export function cutoutSource(path) {
  return path + cutoutSearch;
}
