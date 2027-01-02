// Resize in the browser before uploading, including images restored from an older draft.
// The server still validates the format, byte size and decoded pixel count independently.
type Role = 'avatar' | 'background';
const maxSourceBytes = 20 * 1024 * 1024;
const maxUploadBytes = 2500000;
const allowed = ['image/png', 'image/jpeg', 'image/webp'];
const sizes = { avatar: [480, 480], background: [3200, 840] } as const;

function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error('读取图片失败，请重新选择。'));
    reader.readAsDataURL(blob);
  });
}

async function resizeProfileImage(blob: Blob, role: Role): Promise<string> {
  if (!allowed.includes(blob.type) || blob.size > maxSourceBytes)
    throw Error('请选择不超过 20 MB 的 PNG、JPG 或 WebP 图片。');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    throw Error('无法读取图片，请重新选择 PNG、JPG 或 WebP。');
  }
  try {
    const [width, height] = sizes[role];
    // A previously optimized draft needs no second canvas compression.
    if (blob.type === 'image/webp' && bitmap.width === width && bitmap.height === height && blob.size <= maxUploadBytes)
      return dataUrl(blob);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('浏览器无法处理图片，请重试。');
    const scale = Math.max(width / bitmap.width, height / bitmap.height);
    const sw = width / scale, sh = height / scale;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, (bitmap.width - sw) / 2, (bitmap.height - sh) / 2, sw, sh, 0, 0, width, height);
    for (const mime of ['image/webp', 'image/jpeg']) {
      for (const quality of [0.94, 0.88, 0.80, 0.70]) {
        const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));
        if (out && allowed.includes(out.type) && out.size <= maxUploadBytes)
          return dataUrl(out);
        if (out?.type !== mime) break; // Browser fallback (e.g. PNG) ignores quality.
      }
    }
    throw Error('图片自动压缩失败，请尝试另一张图片。');
  } finally {
    bitmap.close();
  }
}

export function readProfileUpload(file: File, role: Role) {
  return resizeProfileImage(file, role);
}

export async function prepareProfileDraft(value: string, role: Role) {
  if (value === '') return '';
  if (!/^data:image\/(png|jpeg|webp);base64,/.test(value))
    throw Error('草稿中的图片格式不正确，请重新选择。');
  const blob = await (await fetch(value)).blob();
  return resizeProfileImage(blob, role);
}
