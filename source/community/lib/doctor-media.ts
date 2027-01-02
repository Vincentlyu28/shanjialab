import sharp from 'sharp';
import { check, Invalid } from './community-server';

export async function picture(value: unknown, role: 'avatar' | 'background' | 'cover') {
  if (value === '') return '';
  check(
    typeof value === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(value),
    '请选择 PNG、JPG 或 WebP。',
  );
  const bytes = Buffer.from(value.split(',')[1], 'base64');
  check(bytes.length <= 2500000, '图片不能超过 2.5 MB。');
  try {
    const image = sharp(bytes, { limitInputPixels: 16000000 });
    const { format } = await image.metadata();
    check(['png', 'jpeg', 'webp'].includes(format), '图片格式错误');
    const size = role === 'avatar' ? [480, 480] : role === 'background' ? [3200, 840] : [1280, 720];
    const out = await image
      .rotate()
      .resize(size[0], size[1], { fit: 'cover' })
      .webp({ quality: role === 'cover' ? 82 : 88 })
      .toBuffer();
    return 'data:image/webp;base64,' + out.toString('base64');
  } catch {
    throw new Invalid(role === 'cover' ? '无法读取图片，请更换图片或压缩到 1600 万像素以内。' : '无法读取优化后的图片，请刷新页面后重新保存个人资料。');
  }
}

export function videoBytes(data: unknown) {
  check(typeof data === 'string' && data.startsWith('data:video/mp4;base64,'), '请上传 MP4 视频。');
  const bytes = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
  check(
    bytes.length <= 12000000 &&
      bytes.length > 32 &&
      bytes.toString('ascii', 4, 8) === 'ftyp' &&
      bytes.includes('moov') &&
      bytes.includes('mdat') &&
      bytes.includes('vide'),
    '需要有效的 MP4 视频，最大 12 MB。',
  );
  return bytes;
}
