export interface SscasnEvent {
  event_id: string
  nama_event: string
}

export interface PersyaratanItem {
  id: string
  nama: string
  mandatory: number
  jenis_formasi_id: string | null
  jenis_formasi_nama: string | null
  jabatan_id: string | null
  lokasi_formasi_id: string | null
}

export interface RawFormasi {
  id: string
  event_id: string
  nama_event: string
  rekrutmen_id: string
  instansi: string
  jenis_pengadaan: string
  jenis_formasi: string
  periode: number
  jabatan_kode: string
  nama_jabatan: string
  group_pendidikan: string | null
  nama_pendidikan: string | null
  lokasi_formasi: string | null
  is_disabilitas: string | number | null
  jumlah: number
  usia_min: number | null
  usia_max: number | null
  jobdesc: string | null
  penghasilan_min: number | null
  penghasilan_max: number | null
  is_butuh_str: string | number | boolean | null
  persyaratan?: PersyaratanItem[]
}

export interface IndexedFormasi extends RawFormasi {
  /** Pre-split education groups */
  eduGroups: string[]
  /** Pre-split education majors */
  eduMajors: string[]
  /** Pre-split location hierarchy */
  locationParts: string[]
  /** Normalized disabilitas flag */
  disabilitas: boolean
  /** Normalized STR requirement flag */
  butuhStr: boolean
  /** Lowercased search haystack for fast multi-term matching */
  _search: string
  /** Lowercased location string */
  _lokasiLower: string
  /** Lowercased education string */
  _eduLower: string
}

export type SortField =
  | 'jumlah_desc'
  | 'jumlah_asc'
  | 'gaji_max_desc'
  | 'gaji_min_desc'
  | 'jabatan_asc'
  | 'instansi_asc'

export type TriStateFlag = 'all' | 'yes' | 'no'

export interface FilterState {
  query: string
  instansi: string[]
  jenisPengadaan: string[]
  jenisFormasi: string[]
  groupPendidikan: string[]
  pendidikanQuery: string
  lokasiQuery: string
  minSalary: number | null
  minQuota: number | null
  applicantAge: number | null
  disabilitas: TriStateFlag
  butuhStr: TriStateFlag
  sortBy: SortField
}

export interface FacetOption {
  value: string
  count: number
}

export interface FilterFacets {
  instansi: FacetOption[]
  jenisPengadaan: FacetOption[]
  jenisFormasi: FacetOption[]
  groupPendidikan: FacetOption[]
  topPendidikan: FacetOption[]
}
