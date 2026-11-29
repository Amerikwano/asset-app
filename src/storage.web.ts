// 웹(브라우저): 그 브라우저의 localStorage에 저장
export async function load<T>(key: string, fallback: T): Promise<T> {
  try {
    const v = globalThis.localStorage?.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function save(key: string, value: unknown) {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간이 막힌 브라우저(시크릿 모드 등)
  }
}
