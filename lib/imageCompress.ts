// Nén ảnh ngay trên trình duyệt trước khi tải lên — dùng chung cho Chat và Newsfeed, đỡ tốn dung
// lượng lưu trữ của web. Ảnh GIF động được giữ nguyên (nén lại sẽ làm mất hoạt ảnh), chỉ chặn nếu quá nặng.
const MAX_DIM = 1280; // kích thước cạnh dài tối đa sau khi nén, đủ rõ để xem trên điện thoại/máy tính.
const TARGET_BYTES = 1.2 * 1024 * 1024; // mục tiêu dung lượng sau nén.

export async function compressImage(file: File): Promise<File> {
  if (file.type === 'image/gif') {
    if (file.size > 6 * 1024 * 1024) throw new Error('GIF quá lớn (tối đa 6MB).');
    return file;
  }
  const bitmap = await createImageBitmap(file);
  let { width, height } = bitmap;
  if (width > MAX_DIM || height > MAX_DIM) {
    const scale = MAX_DIM / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, width, height);

  let quality = 0.78;
  let blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  while (blob && blob.size > TARGET_BYTES && quality > 0.35) {
    quality -= 0.15;
    blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  }
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
}
