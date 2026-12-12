export const PROFILE_PHOTO_MAX_BYTES = 32 * 1024;
export const PROFILE_PHOTO_PREFIX = "data:image/jpeg;base64,";

/** Only small raster JPEGs are stored with the encrypted account. */
export function validProfilePhoto(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value === "") return true;
  if (!value.startsWith(PROFILE_PHOTO_PREFIX)) return false;
  const encoded = value.slice(PROFILE_PHOTO_PREFIX.length);
  if (
    encoded.length > Math.ceil(PROFILE_PHOTO_MAX_BYTES / 3) * 4 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)
  )
    return false;
  let bytes: string;
  try {
    bytes = atob(encoded);
  } catch {
    return false;
  }
  const byte = (i: number) => bytes.charCodeAt(i);
  const word = (i: number) => (byte(i) << 8) | byte(i + 1);
  if (
    bytes.length < 20 ||
    bytes.length > PROFILE_PHOTO_MAX_BYTES ||
    word(0) !== 0xffd8 ||
    word(bytes.length - 2) !== 0xffd9
  )
    return false;
  for (let i = 2; i + 8 < bytes.length;) {
    if (byte(i++) !== 0xff) return false;
    while (byte(i) === 0xff) i++;
    const marker = byte(i++);
    if (marker === 0xda || marker === 0xd9) return false;
    const length = word(i);
    if (length < 2 || i + length > bytes.length) return false;
    if (marker === 0xc0 || marker === 0xc2) {
      const height = word(i + 3),
        width = word(i + 5);
      return (
        length >= 8 && width > 0 && height > 0 && width <= 320 && height <= 320
      );
    }
    i += length;
  }
  return false;
}
