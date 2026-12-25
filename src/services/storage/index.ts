import { IndexedDBStorageAdapter, LocalStorageAdapter } from './adapters';
import { IStorageAdapter } from './types';

function createDefaultStorage(): IStorageAdapter {
  if (typeof window !== 'undefined' && 'indexedDB' in window) {
    return new IndexedDBStorageAdapter();
  }
  return new LocalStorageAdapter();
}

/**
 * Instance lưu trữ dùng chung toàn app.
 * Sau này chỉ cần thay bằng `new SupabaseStorageAdapter(supabaseClient)` là hoàn tất đồng bộ cloud.
 */
export const storageService: IStorageAdapter = createDefaultStorage();

export * from './types';
export * from './adapters';
