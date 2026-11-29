// 휴대폰(안드로이드·iOS): 기기 안의 SQLite에 저장
import Storage from 'expo-sqlite/kv-store';

export async function load<T>(key: string, fallback: T): Promise<T> {
  try {
    const v = await Storage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function save(key: string, value: unknown) {
  try {
    await Storage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 실패는 다음 변경 때 다시 시도된다
  }
}
