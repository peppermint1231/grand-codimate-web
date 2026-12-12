import { validProfilePhoto } from "../core/profilePhoto";

export async function prepareProfilePhoto(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("JPG·PNG·WebP 사진을 선택하세요.");
  if (file.size > 10 * 1024 * 1024)
    throw new Error("10MB 이하의 사진을 선택하세요.");
  const bitmap = await createImageBitmap(file);
  try {
    if (!bitmap.width || !bitmap.height)
      throw new Error("사진을 읽을 수 없습니다.");
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 300;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("사진을 처리할 수 없습니다.");
    ctx.fillStyle = "#f1f4ef";
    ctx.fillRect(0, 0, 240, 300);
    const scale = Math.max(240 / bitmap.width, 300 / bitmap.height);
    ctx.drawImage(
      bitmap,
      (240 - bitmap.width * scale) / 2,
      (300 - bitmap.height * scale) / 2,
      bitmap.width * scale,
      bitmap.height * scale,
    );
    for (const quality of [0.85, 0.7, 0.55, 0.4, 0.25]) {
      const photo = canvas.toDataURL("image/jpeg", quality);
      if (validProfilePhoto(photo)) return photo;
    }
    throw new Error("사진 용량을 줄이지 못했습니다. 다른 사진을 선택하세요.");
  } finally {
    bitmap.close();
  }
}
