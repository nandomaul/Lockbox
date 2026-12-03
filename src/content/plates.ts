import { chapters, type Chapter } from "./chapters";

const embeddedPlates = new Map<string, Chapter>();
let warmed: Promise<void> | undefined;

export const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/**
 * Prepares the embedded form of each chapter plate so imported `.lockbox` files made
 * from a chapter sample (including ones exported by the HTML prototype) keep their
 * original animations. Safe to call repeatedly.
 */
export function warmPlates(): Promise<void> {
  warmed ??= Promise.all(
    chapters.map(async chapter => {
      try {
        const response = await fetch(chapter.room);
        if (response.ok) embeddedPlates.set(await blobToDataUrl(await response.blob()), chapter);
      } catch {
        // Offline or blocked: samples then play with generic animations.
      }
    })
  ).then(() => undefined);
  return warmed;
}

/** Chapter whose plate this image is, by app URL or by embedded bytes. */
export const chapterForImage = (image: string): Chapter | null =>
  chapters.find(chapter => chapter.room === image) || embeddedPlates.get(image) || null;

/** Image source that is safe to write into a portable file. */
export async function toEmbeddedImage(source: string): Promise<string> {
  if (source.startsWith("data:")) return source;
  const response = await fetch(source);
  if (!response.ok) throw new Error("Could not read the scene image.");
  return blobToDataUrl(await response.blob());
}
