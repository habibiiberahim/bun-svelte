import type { IndexedFormasi, RawFormasi, SscasnEvent } from './types'

const API_BASE = '/api/sscasn'
const DB_NAME = 'sscasn-dashboard-cache'
const STORE_NAME = 'formasi'

const memoryCache = new Map<string, { items: IndexedFormasi[]; fetchedAt: number }>()

interface CachedPayload {
  eventId: string
  fetchedAt: number
  data: RawFormasi[]
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'eventId' })
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

async function getCachedFormasi(eventId: string): Promise<CachedPayload | null> {
  const db = await openCacheDb()
  if (!db) return null
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      const req = store.get(eventId)
      req.onsuccess = () => resolve((req.result as CachedPayload) ?? null)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

async function setCachedFormasi(payload: CachedPayload): Promise<void> {
  const db = await openCacheDb()
  if (!db) return
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      store.put(payload)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    } catch {
      resolve()
    }
  })
}

export async function fetchEvents(): Promise<SscasnEvent[]> {
  const res = await fetch(`${API_BASE}/event`)
  if (!res.ok) {
    throw new Error(`Gagal memuat daftar seleksi (HTTP ${res.status})`)
  }
  const json = await res.json()
  if (json?.error || !Array.isArray(json?.data)) {
    throw new Error(json?.message || 'Format respons event tidak valid')
  }
  return json.data as SscasnEvent[]
}

function splitPipe(value: string | null | undefined): string[] {
  if (!value) return []
  return value
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function indexFormasiList(raw: RawFormasi[]): IndexedFormasi[] {
  const result = new Array<IndexedFormasi>(raw.length)
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i]
    const eduGroups = splitPipe(item.group_pendidikan)
    const eduMajors = splitPipe(item.nama_pendidikan)
    const locationParts = splitPipe(item.lokasi_formasi)
    const disabilitas = String(item.is_disabilitas ?? '0') === '1'
    const butuhStr =
      item.is_butuh_str === true ||
      item.is_butuh_str === 1 ||
      item.is_butuh_str === '1' ||
      item.is_butuh_str === 'true'

    const lokasiLower = (item.lokasi_formasi ?? '').toLowerCase()
    const eduLower = (item.nama_pendidikan ?? '').toLowerCase()
    const search = [
      item.nama_jabatan,
      item.instansi,
      item.jabatan_kode,
      item.lokasi_formasi,
      item.nama_pendidikan,
      item.jenis_formasi,
      item.jenis_pengadaan,
      item.jobdesc,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    result[i] = {
      ...item,
      eduGroups,
      eduMajors,
      locationParts,
      disabilitas,
      butuhStr,
      _search: search,
      _lokasiLower: lokasiLower,
      _eduLower: eduLower,
    }
  }
  return result
}

export interface LoadProgress {
  phase: 'cache' | 'downloading' | 'parsing' | 'indexing'
  receivedBytes: number
  totalBytes: number | null
}

export async function fetchFormasiByEvent(
  eventId: string,
  options?: {
    forceRefresh?: boolean
    onProgress?: (progress: LoadProgress) => void
  },
): Promise<{ items: IndexedFormasi[]; fromCache: boolean; fetchedAt: number }> {
  const { forceRefresh = false, onProgress } = options ?? {}

  if (!forceRefresh) {
    const memCached = memoryCache.get(eventId)
    if (memCached) {
      return { items: memCached.items, fromCache: true, fetchedAt: memCached.fetchedAt }
    }

    onProgress?.({ phase: 'cache', receivedBytes: 0, totalBytes: null })
    const cached = await getCachedFormasi(eventId)
    if (cached && Array.isArray(cached.data)) {
      onProgress?.({ phase: 'indexing', receivedBytes: 0, totalBytes: null })
      const items = indexFormasiList(cached.data)
      memoryCache.set(eventId, { items, fetchedAt: cached.fetchedAt })
      return { items, fromCache: true, fetchedAt: cached.fetchedAt }
    }
  }

  const res = await fetch(`${API_BASE}/spf/${encodeURIComponent(eventId)}`)
  if (!res.ok) {
    throw new Error(`Gagal memuat data formasi (HTTP ${res.status})`)
  }

  const contentLengthHeader = res.headers.get('content-length')
  const totalBytes = contentLengthHeader ? Number(contentLengthHeader) : null

  let jsonText = ''
  if (res.body) {
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    const chunks: string[] = []
    let receivedBytes = 0

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        receivedBytes += value.byteLength
        chunks.push(decoder.decode(value, { stream: true }))
        onProgress?.({ phase: 'downloading', receivedBytes, totalBytes })
      }
    }
    chunks.push(decoder.decode())
    jsonText = chunks.join('')
  } else {
    onProgress?.({ phase: 'downloading', receivedBytes: 0, totalBytes })
    jsonText = await res.text()
  }

  onProgress?.({ phase: 'parsing', receivedBytes: jsonText.length, totalBytes })
  const json = JSON.parse(jsonText)
  if (json?.error || !Array.isArray(json?.data)) {
    throw new Error(json?.message || 'Format data formasi tidak valid')
  }

  const rawData = json.data as RawFormasi[]
  const fetchedAt = Date.now()

  // Cache asynchronously without blocking UI
  void setCachedFormasi({ eventId, fetchedAt, data: rawData })

  onProgress?.({ phase: 'indexing', receivedBytes: jsonText.length, totalBytes })
  const items = indexFormasiList(rawData)
  memoryCache.set(eventId, { items, fetchedAt })
  return { items, fromCache: false, fetchedAt }
}
