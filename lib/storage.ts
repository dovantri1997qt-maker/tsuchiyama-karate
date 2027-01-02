import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';

const BUCKET = 'media';

/** Lấy lại "đường dẫn trong bucket" từ 1 public URL do getPublicUrl() trả về, để xóa đúng file đó.
 * Dạng URL: https://<project>.supabase.co/storage/v1/object/public/media/<path...> */
function extractStoragePath(publicUrl: string): string | null {
  const marker = `/object/public/${BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  const rest = publicUrl.slice(idx + marker.length).split('?')[0];
  try {
    return decodeURIComponent(rest);
  } catch {
    return rest;
  }
}

/** Xóa (best-effort) các ảnh trong Storage tương ứng với danh sách image_url — dùng khi xóa tin nhắn,
 * để ảnh không bị "rác" nằm lại mãi trong Storage sau khi tin nhắn đã bị xóa.
 * Không bao giờ ném lỗi ra ngoài — lỗi dọn rác không được làm hỏng việc xóa tin nhắn chính. */
export async function deleteMediaByPublicUrls(urls: Array<string | null | undefined>): Promise<void> {
  const paths = urls
    .filter((u): u is string => !!u)
    .map(extractStoragePath)
    .filter((p): p is string => !!p);
  if (!paths.length) return;
  try {
    const admin = createAdminClient();
    await admin.storage.from(BUCKET).remove(paths);
  } catch {
    // best-effort — im lặng bỏ qua, không ảnh hưởng việc xóa tin nhắn.
  }
}
