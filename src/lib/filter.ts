import type {
  FacetOption,
  FilterFacets,
  FilterState,
  IndexedFormasi,
  SortField,
} from './types'

export const DEFAULT_FILTER_STATE: FilterState = {
  query: '',
  instansi: [],
  jenisPengadaan: [],
  jenisFormasi: [],
  groupPendidikan: [],
  pendidikanQuery: '',
  lokasiQuery: '',
  minSalary: null,
  minQuota: null,
  applicantAge: null,
  disabilitas: 'all',
  butuhStr: 'all',
  sortBy: 'jumlah_desc',
}

function tokenize(input: string): string[] {
  return input
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
}

function toFacetList(map: Map<string, number>, limit?: number): FacetOption[] {
  const arr: FacetOption[] = []
  for (const [value, count] of map.entries()) {
    arr.push({ value, count })
  }
  arr.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
  return limit ? arr.slice(0, limit) : arr
}

export function extractFacets(items: IndexedFormasi[]): FilterFacets {
  const instansiMap = new Map<string, number>()
  const pengadaanMap = new Map<string, number>()
  const formasiMap = new Map<string, number>()
  const groupEduMap = new Map<string, number>()
  const majorMap = new Map<string, number>()

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    if (item.instansi) {
      instansiMap.set(item.instansi, (instansiMap.get(item.instansi) ?? 0) + 1)
    }
    if (item.jenis_pengadaan) {
      pengadaanMap.set(
        item.jenis_pengadaan,
        (pengadaanMap.get(item.jenis_pengadaan) ?? 0) + 1,
      )
    }
    if (item.jenis_formasi) {
      formasiMap.set(
        item.jenis_formasi,
        (formasiMap.get(item.jenis_formasi) ?? 0) + 1,
      )
    }
    for (let j = 0; j < item.eduGroups.length; j++) {
      const g = item.eduGroups[j]
      groupEduMap.set(g, (groupEduMap.get(g) ?? 0) + 1)
    }
    for (let j = 0; j < item.eduMajors.length; j++) {
      const m = item.eduMajors[j]
      majorMap.set(m, (majorMap.get(m) ?? 0) + 1)
    }
  }

  return {
    instansi: toFacetList(instansiMap),
    jenisPengadaan: toFacetList(pengadaanMap),
    jenisFormasi: toFacetList(formasiMap),
    groupPendidikan: toFacetList(groupEduMap),
    topPendidikan: toFacetList(majorMap, 80),
  }
}

export function filterAndSortFormasi(
  items: IndexedFormasi[],
  filter: FilterState,
): IndexedFormasi[] {
  const queryTerms = tokenize(filter.query)
  const eduTerms = tokenize(filter.pendidikanQuery)
  const lokasiTerms = tokenize(filter.lokasiQuery)

  const instansiSet = filter.instansi.length > 0 ? new Set(filter.instansi) : null
  const pengadaanSet =
    filter.jenisPengadaan.length > 0 ? new Set(filter.jenisPengadaan) : null
  const formasiSet =
    filter.jenisFormasi.length > 0 ? new Set(filter.jenisFormasi) : null
  const groupEduSet =
    filter.groupPendidikan.length > 0 ? new Set(filter.groupPendidikan) : null

  const minSalary = filter.minSalary
  const minQuota = filter.minQuota
  const age = filter.applicantAge

  const filtered: IndexedFormasi[] = []

  for (let i = 0; i < items.length; i++) {
    const item = items[i]

    if (instansiSet && !instansiSet.has(item.instansi)) continue
    if (pengadaanSet && !pengadaanSet.has(item.jenis_pengadaan)) continue
    if (formasiSet && !formasiSet.has(item.jenis_formasi)) continue

    if (groupEduSet) {
      let matchedGroup = false
      for (let j = 0; j < item.eduGroups.length; j++) {
        if (groupEduSet.has(item.eduGroups[j])) {
          matchedGroup = true
          break
        }
      }
      if (!matchedGroup) continue
    }

    if (filter.disabilitas === 'yes' && !item.disabilitas) continue
    if (filter.disabilitas === 'no' && item.disabilitas) continue

    if (filter.butuhStr === 'yes' && !item.butuhStr) continue
    if (filter.butuhStr === 'no' && item.butuhStr) continue

    if (minQuota !== null && (item.jumlah ?? 0) < minQuota) continue

    if (minSalary !== null) {
      const upper = item.penghasilan_max ?? item.penghasilan_min ?? 0
      if (upper < minSalary) continue
    }

    if (age !== null) {
      if (item.usia_min !== null && age < item.usia_min) continue
      if (item.usia_max !== null && age > item.usia_max) continue
    }

    if (lokasiTerms.length > 0) {
      let ok = true
      for (let t = 0; t < lokasiTerms.length; t++) {
        if (!item._lokasiLower.includes(lokasiTerms[t])) {
          ok = false
          break
        }
      }
      if (!ok) continue
    }

    if (eduTerms.length > 0) {
      let ok = true
      for (let t = 0; t < eduTerms.length; t++) {
        if (!item._eduLower.includes(eduTerms[t])) {
          ok = false
          break
        }
      }
      if (!ok) continue
    }

    if (queryTerms.length > 0) {
      let ok = true
      for (let t = 0; t < queryTerms.length; t++) {
        if (!item._search.includes(queryTerms[t])) {
          ok = false
          break
        }
      }
      if (!ok) continue
    }

    filtered.push(item)
  }

  sortFormasiInPlace(filtered, filter.sortBy)
  return filtered
}

function sortFormasiInPlace(list: IndexedFormasi[], sortBy: SortField): void {
  switch (sortBy) {
    case 'jumlah_desc':
      list.sort((a, b) => (b.jumlah ?? 0) - (a.jumlah ?? 0))
      break
    case 'jumlah_asc':
      list.sort((a, b) => (a.jumlah ?? 0) - (b.jumlah ?? 0))
      break
    case 'gaji_max_desc':
      list.sort(
        (a, b) =>
          (b.penghasilan_max ?? b.penghasilan_min ?? 0) -
          (a.penghasilan_max ?? a.penghasilan_min ?? 0),
      )
      break
    case 'gaji_min_desc':
      list.sort((a, b) => (b.penghasilan_min ?? 0) - (a.penghasilan_min ?? 0))
      break
    case 'jabatan_asc':
      list.sort((a, b) => a.nama_jabatan.localeCompare(b.nama_jabatan))
      break
    case 'instansi_asc':
      list.sort((a, b) => a.instansi.localeCompare(b.instansi))
      break
  }
}

export interface SummaryStats {
  totalRecords: number
  totalQuota: number
  uniqueInstansi: number
  highestSalary: number
  lowestSalary: number | null
}

export function computeSummaryStats(items: IndexedFormasi[]): SummaryStats {
  let totalQuota = 0
  const instansiSet = new Set<string>()
  let highestSalary = 0
  let lowestSalary: number | null = null

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    totalQuota += item.jumlah ?? 0
    if (item.instansi) instansiSet.add(item.instansi)

    const maxS = item.penghasilan_max ?? item.penghasilan_min ?? 0
    if (maxS > highestSalary) highestSalary = maxS

    const minS = item.penghasilan_min ?? item.penghasilan_max
    if (minS !== null && minS > 0 && (lowestSalary === null || minS < lowestSalary)) {
      lowestSalary = minS
    }
  }

  return {
    totalRecords: items.length,
    totalQuota,
    uniqueInstansi: instansiSet.size,
    highestSalary,
    lowestSalary,
  }
}

export function formatRupiah(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || amount <= 0) return '-'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('id-ID').format(n)
}

export function countActiveFilters(filter: FilterState): number {
  let count = 0
  if (filter.query.trim()) count++
  if (filter.instansi.length > 0) count++
  if (filter.jenisPengadaan.length > 0) count++
  if (filter.jenisFormasi.length > 0) count++
  if (filter.groupPendidikan.length > 0) count++
  if (filter.pendidikanQuery.trim()) count++
  if (filter.lokasiQuery.trim()) count++
  if (filter.minSalary !== null) count++
  if (filter.minQuota !== null) count++
  if (filter.applicantAge !== null) count++
  if (filter.disabilitas !== 'all') count++
  if (filter.butuhStr !== 'all') count++
  return count
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '')
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function exportFormasiCsv(items: IndexedFormasi[], filename: string): void {
  const headers = [
    'Kode Jabatan',
    'Nama Jabatan',
    'Instansi',
    'Jenis Pengadaan',
    'Jenis Formasi',
    'Kuota',
    'Jenjang Pendidikan',
    'Kualifikasi Pendidikan',
    'Lokasi Formasi',
    'Gaji Min',
    'Gaji Max',
    'Usia Min',
    'Usia Max',
    'Disabilitas',
    'Butuh STR',
  ]

  const rows = [headers.join(',')]
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    rows.push(
      [
        escapeCsvCell(item.jabatan_kode),
        escapeCsvCell(item.nama_jabatan),
        escapeCsvCell(item.instansi),
        escapeCsvCell(item.jenis_pengadaan),
        escapeCsvCell(item.jenis_formasi),
        escapeCsvCell(item.jumlah),
        escapeCsvCell(item.group_pendidikan),
        escapeCsvCell(item.nama_pendidikan),
        escapeCsvCell(item.lokasi_formasi),
        escapeCsvCell(item.penghasilan_min),
        escapeCsvCell(item.penghasilan_max),
        escapeCsvCell(item.usia_min),
        escapeCsvCell(item.usia_max),
        escapeCsvCell(item.disabilitas ? 'Ya' : 'Tidak'),
        escapeCsvCell(item.butuhStr ? 'Ya' : 'Tidak'),
      ].join(','),
    )
  }

  const blob = new Blob(['\uFEFF' + rows.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
