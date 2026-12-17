/** Resizes to at most 1280 px and encodes at roughly 150 KB. Falls back to JPEG where WebP encoding is missing (Safari). */
export async function compressImage(file: File, maxEdge = 1280, targetBytes = 150_000): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  let edge = maxEdge;
  let type = "image/webp";
  let quality = 0.82;
  for (let attempt = 0; attempt < 10; attempt++) {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));
    if (!blob) break;
    if (blob.type !== type) {
      type = "image/jpeg";
      continue;
    }
    if (blob.size <= targetBytes || (attempt > 6 && blob.size <= 500_000)) {
      bitmap.close();
      return new File([blob], `meal.${type.split("/")[1]}`, { type });
    }
    if (quality > 0.55) quality -= 0.12;
    else edge = Math.round(edge * 0.8);
  }
  bitmap.close();
  throw new Error("Couldn't compress that photo.");
}
