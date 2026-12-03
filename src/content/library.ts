import { assetPaths, LIBRARY, type LibraryAsset } from "../domain/library";
import { assetUrl } from "./chapters";

export { LIBRARY };

/** Thumbnail for the library panel: the closed pose or the first layer. */
export const thumbnailUrl = (asset: LibraryAsset): string => assetUrl(asset.frames?.paths[0] ?? asset.layers[0].path);

const warmed = new Set<string>();

/** Starts downloading every file of an asset so its animation plays without a gap. */
export function preloadAsset(asset: LibraryAsset): void {
  for (const path of assetPaths(asset)) {
    if (warmed.has(path)) continue;
    warmed.add(path);
    const image = new Image();
    image.src = assetUrl(path);
  }
}
