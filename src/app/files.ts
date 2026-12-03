import { chapters, plateUrls } from "../content/chapters";
import { toEmbeddedImage, warmPlates } from "../content/plates";
import {
  ExperienceError, exportFileName, isEmbeddedImage, MAX_FILE_BYTES, MAX_PHOTO_BYTES, parseExperience, serializeExperience
} from "../domain/experience";
import { ACCEPTED_PHOTO_TYPES, scaleToLongEdge } from "../domain/image";
import type { Experience } from "../domain/types";
import { blobToDataUrl } from "../content/plates";

const unreadablePhoto = "Could not read this photo.";

/** Confirms the browser can actually decode an embedded image. */
export async function checkPhoto(source: string): Promise<void> {
  if (!isEmbeddedImage(source)) throw new ExperienceError("Choose a JPG, PNG, or WebP up to 12 MB.");
  const image = new Image();
  image.src = source;
  try {
    await image.decode();
  } catch {
    throw new ExperienceError(unreadablePhoto);
  }
}

async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; release(): void }> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
  } catch {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      URL.revokeObjectURL(url);
      throw new ExperienceError(unreadablePhoto);
    }
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, release: () => URL.revokeObjectURL(url) };
  }
}

/**
 * Turns an uploaded photo into a compact embedded image. Re-encoding through a canvas applies
 * the camera orientation and drops EXIF metadata (including GPS) before the photo is stored or shared.
 */
export async function preparePhoto(file: File): Promise<string> {
  if (!(ACCEPTED_PHOTO_TYPES as readonly string[]).includes(file.type) || file.size > MAX_PHOTO_BYTES) {
    throw new ExperienceError("Choose a JPG, PNG, or WebP up to 12 MB.");
  }
  const decoded = await decode(file);
  try {
    const size = scaleToLongEdge(decoded);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    canvas.getContext("2d")!.drawImage(decoded.source, 0, 0, size.width, size.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.86));
    const encoded = blob?.type === "image/webp"
      ? blob
      : await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.88));
    if (!encoded) throw new ExperienceError(unreadablePhoto);
    const source = await blobToDataUrl(encoded);
    await checkPhoto(source);
    return source;
  } finally {
    decoded.release();
  }
}

/** Reads and validates a `.lockbox` file. Throws ExperienceError with a user-facing message. */
export async function readExperienceFile(file: File): Promise<Experience> {
  if (file.size > MAX_FILE_BYTES) throw new ExperienceError("This LOCKBOX file is too large.");
  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    throw new ExperienceError("Could not open this LOCKBOX file.");
  }
  await warmPlates();
  const experience = parseExperience(json);
  await checkPhoto(experience.image);
  return experience;
}

/** The draft as a portable `.lockbox` file with its image embedded. */
export async function experienceFile(draft: Experience): Promise<File> {
  const portable: Experience = { ...draft, image: await toEmbeddedImage(draft.image) };
  const text = serializeExperience(portable);
  if (text.length > MAX_FILE_BYTES) throw new ExperienceError("This mystery is too large to export. Try a smaller photo.");
  return new File([text], exportFileName(draft.title), { type: "application/json" });
}

/** Downloads the draft as a portable `.lockbox` file. */
export async function downloadExperience(draft: Experience): Promise<void> {
  const file = await experienceFile(draft);
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

/** True when the browser can hand a file to the system share sheet (most phones). */
export function canShareFiles(): boolean {
  try {
    const probe = new File(["{}"], "probe.lockbox", { type: "application/json" });
    return typeof navigator.share === "function" && Boolean(navigator.canShare?.({ files: [probe] }));
  } catch {
    return false;
  }
}

/** Opens the system share sheet with the `.lockbox` file. Returns false when the user cancels. */
export async function shareExperience(draft: Experience): Promise<boolean> {
  const file = await experienceFile(draft);
  try {
    await navigator.share({ files: [file], title: draft.title, text: "Open this file at LOCKBOX to play my mystery." });
    return true;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return false;
    throw new ExperienceError("Sharing is not available here. Use Export and send the file instead.");
  }
}

/** Restores an autosaved draft, tolerating anything unreadable. */
export async function restoreDraft(stored: unknown): Promise<Experience | null> {
  if (!stored) return null;
  try {
    const draft = parseExperience(stored, { allowDraft: true, allowedImageUrls: plateUrls });
    if (draft.image.startsWith("data:")) await checkPhoto(draft.image);
    return draft;
  } catch {
    return null;
  }
}

export const sampleChapter = (id: string) => chapters.find(chapter => chapter.id === id);
