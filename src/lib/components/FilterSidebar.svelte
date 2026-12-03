<script lang="ts">
  import { formatNumber } from '../filter'
  import type { FilterFacets, FilterState, TriStateFlag } from '../types'

  interface Props {
    filter: FilterState
    facets: FilterFacets
    activeCount: number
    onReset: () => void
  }

  let { filter = $bindable(), facets, activeCount, onReset }: Props = $props()

  let instansiSearch = $state('')
  let showAllInstansi = $state(false)

  let filteredInstansi = $derived.by(() => {
    const q = instansiSearch.trim().toLowerCase()
    const list = q
      ? facets.instansi.filter((item) => item.value.toLowerCase().includes(q))
      : facets.instansi
    return showAllInstansi || q ? list.slice(0, 60) : list.slice(0, 10)
  })

  function toggleArrayItem(arr: string[], val: string): string[] {
    return arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]
  }

  function setMinSalaryPreset(val: number | null) {
    filter.minSalary = filter.minSalary === val ? null : val
  }

  function setTriState(key: 'disabilitas' | 'butuhStr', val: TriStateFlag) {
    filter[key] = val
  }
</script>

<aside class="sidebar">
  <div class="sidebar-header">
    <div class="sidebar-title">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
      </svg>
      <span>Filter Lanjutan</span>
      {#if activeCount > 0}
        <span class="badge badge-blue">{activeCount}</span>
      {/if}
    </div>
    {#if activeCount > 0}
      <button type="button" class="btn-reset" onclick={onReset}>Reset</button>
    {/if}
  </div>

  <!-- Program Studi / Pendidikan -->
  <div class="filter-group">
    <label class="filter-label" for="edu-input">Program Studi / Jurusan</label>
    <input
      id="edu-input"
      type="text"
      class="input"
      list="top-edu-suggestions"
      placeholder="cth: Teknik Informatika, Akuntansi..."
      bind:value={filter.pendidikanQuery}
    />
    <datalist id="top-edu-suggestions">
      {#each facets.topPendidikan as opt}
        <option value={opt.value}>{opt.value} ({formatNumber(opt.count)})</option>
      {/each}
    </datalist>
    <span class="hint">Mendukung multi-kata, cth: <code>s-1 hukum</code></span>
  </div>

  <!-- Jenjang Pendidikan -->
  {#if facets.groupPendidikan.length > 0}
    <div class="filter-group">
      <div class="filter-label">Jenjang Pendidikan</div>
      <div class="pill-wrap">
        {#each facets.groupPendidikan as opt}
          {@const active = filter.groupPendidikan.includes(opt.value)}
          <button
            type="button"
            class="pill"
            class:active
            onclick={() => (filter.groupPendidikan = toggleArrayItem(filter.groupPendidikan, opt.value))}
          >
            <span>{opt.value}</span>
            <span class="pill-count">{formatNumber(opt.count)}</span>
          </button>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Lokasi Penempatan -->
  <div class="filter-group">
    <label class="filter-label" for="lokasi-input">Lokasi / Unit Penempatan</label>
    <input
      id="lokasi-input"
      type="text"
      class="input"
      placeholder="cth: Jakarta, Papua, Sekolah Rakyat..."
      bind:value={filter.lokasiQuery}
    />
  </div>

  <!-- Penghasilan Minimum -->
  <div class="filter-group">
    <label class="filter-label" for="salary-input">Penghasilan Maksimal Minimal (Rp)</label>
    <div class="preset-row">
      {#each [
        { label: '≥ 5 Jt', value: 5_000_000 },
        { label: '≥ 7 Jt', value: 7_000_000 },
        { label: '≥ 10 Jt', value: 10_000_000 },
        { label: '≥ 15 Jt', value: 15_000_000 },
      ] as preset}
        <button
          type="button"
          class="chip-btn"
          class:active={filter.minSalary === preset.value}
          onclick={() => setMinSalaryPreset(preset.value)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
    <input
      id="salary-input"
      type="number"
      min="0"
      step="500000"
      class="input"
      placeholder="Atau ketik nominal, cth: 6000000"
      bind:value={filter.minSalary}
    />
  </div>

  <!-- Usia & Kuota Minimum -->
  <div class="filter-group two-col">
    <div>
      <label class="filter-label" for="age-input">Usia Anda (Thn)</label>
      <input
        id="age-input"
        type="number"
        min="17"
        max="65"
        class="input"
        placeholder="cth: 26"
        bind:value={filter.applicantAge}
      />
    </div>
    <div>
      <label class="filter-label" for="quota-input">Kuota Min.</label>
      <input
        id="quota-input"
        type="number"
        min="1"
        class="input"
        placeholder="cth: 5"
        bind:value={filter.minQuota}
      />
    </div>
  </div>

  <!-- Jenis Pengadaan -->
  {#if facets.jenisPengadaan.length > 0}
    <div class="filter-group">
      <div class="filter-label">Jenis Pengadaan</div>
      <div class="pill-wrap">
        {#each facets.jenisPengadaan as opt}
          {@const active = filter.jenisPengadaan.includes(opt.value)}
          <button
            type="button"
            class="pill"
            class:active
            onclick={() => (filter.jenisPengadaan = toggleArrayItem(filter.jenisPengadaan, opt.value))}
          >
            <span>{opt.value}</span>
            <span class="pill-count">{formatNumber(opt.count)}</span>
          </button>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Jenis Formasi -->
  {#if facets.jenisFormasi.length > 0}
    <div class="filter-group">
      <div class="filter-label">Jenis Formasi</div>
      <div class="pill-wrap">
        {#each facets.jenisFormasi as opt}
          {@const active = filter.jenisFormasi.includes(opt.value)}
          <button
            type="button"
            class="pill"
            class:active
            onclick={() => (filter.jenisFormasi = toggleArrayItem(filter.jenisFormasi, opt.value))}
          >
            <span>{opt.value}</span>
            <span class="pill-count">{formatNumber(opt.count)}</span>
          </button>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Flags: Disabilitas & STR -->
  <div class="filter-group">
    <div class="filter-label">Ramah Disabilitas</div>
    <div class="seg-control">
      {#each [
        { val: 'all' as TriStateFlag, label: 'Semua' },
        { val: 'yes' as TriStateFlag, label: 'Ya' },
        { val: 'no' as TriStateFlag, label: 'Tidak' },
      ] as opt}
        <button
          type="button"
          class="seg-btn"
          class:active={filter.disabilitas === opt.val}
          onclick={() => setTriState('disabilitas', opt.val)}
        >
          {opt.label}
        </button>
      {/each}
    </div>
  </div>

  <div class="filter-group">
    <div class="filter-label">Wajib STR (Tenaga Kesehatan)</div>
    <div class="seg-control">
      {#each [
        { val: 'all' as TriStateFlag, label: 'Semua' },
        { val: 'no' as TriStateFlag, label: 'Tanpa STR' },
        { val: 'yes' as TriStateFlag, label: 'Wajib STR' },
      ] as opt}
        <button
          type="button"
          class="seg-btn"
          class:active={filter.butuhStr === opt.val}
          onclick={() => setTriState('butuhStr', opt.val)}
        >
          {opt.label}
        </button>
      {/each}
    </div>
  </div>

  <!-- Instansi Searchable Multi-Select -->
  <div class="filter-group">
    <div class="filter-label-row">
      <label class="filter-label" for="instansi-search">
        Instansi ({formatNumber(facets.instansi.length)})
      </label>
      {#if filter.instansi.length > 0}
        <button type="button" class="link-btn" onclick={() => (filter.instansi = [])}>
          Hapus ({filter.instansi.length})
        </button>
      {/if}
    </div>
    <input
      id="instansi-search"
      type="text"
      class="input"
      placeholder="Cari instansi..."
      bind:value={instansiSearch}
    />
    <div class="checklist">
      {#each filteredInstansi as opt}
        {@const checked = filter.instansi.includes(opt.value)}
        <label class="check-item" class:checked>
          <input
            type="checkbox"
            {checked}
            onchange={() => (filter.instansi = toggleArrayItem(filter.instansi, opt.value))}
          />
          <span class="check-text" title={opt.value}>{opt.value}</span>
          <span class="check-count">{formatNumber(opt.count)}</span>
        </label>
      {/each}
      {#if filteredInstansi.length === 0}
        <div class="empty-mini">Instansi tidak ditemukan</div>
      {/if}
    </div>
    {#if facets.instansi.length > 10 && !instansiSearch.trim()}
      <button
        type="button"
        class="link-btn show-more"
        onclick={() => (showAllInstansi = !showAllInstansi)}
      >
        {showAllInstansi ? 'Tampilkan lebih sedikit' : `Lihat lebih banyak (${facets.instansi.length} total)`}
      </button>
    {/if}
  </div>
</aside>

<style>
  .sidebar {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    box-shadow: var(--shadow-sm);
  }

  .sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--border);
  }

  .sidebar-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 700;
    font-size: 14px;
    color: var(--text-primary);
  }

  .btn-reset {
    border: 1px solid var(--border-strong);
    background: transparent;
    color: var(--text-secondary);
    border-radius: var(--radius-sm);
    padding: 3px 10px;
    font-size: 12px;
    font-weight: 600;
  }

  .btn-reset:hover {
    background: var(--bg-subtle);
    color: var(--text-primary);
  }

  .filter-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .filter-group.two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .filter-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .filter-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .input {
    width: 100%;
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-strong);
    background: var(--bg-page);
    font-size: 13px;
    transition: border-color 0.15s, box-shadow 0.15s;
  }

  .input:focus {
    outline: none;
    border-color: var(--accent);
    box-shadow: 0 0 0 3px var(--accent-soft);
  }

  .hint {
    font-size: 11px;
    color: var(--text-muted);
  }

  .hint code {
    font-family: var(--mono);
    background: var(--bg-subtle);
    padding: 1px 4px;
    border-radius: 4px;
  }

  .pill-wrap {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 9px;
    border-radius: 999px;
    border: 1px solid var(--border-strong);
    background: var(--bg-page);
    font-size: 12px;
    font-weight: 500;
    color: var(--text-secondary);
    transition: all 0.15s;
  }

  .pill:hover {
    border-color: var(--accent);
    color: var(--text-primary);
  }

  .pill.active {
    background: var(--accent);
    border-color: var(--accent);
    color: #fff;
  }

  .pill-count {
    font-family: var(--mono);
    font-size: 10px;
    opacity: 0.78;
  }

  .preset-row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 5px;
  }

  .chip-btn {
    padding: 4px 6px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-strong);
    background: var(--bg-page);
    font-size: 11px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .chip-btn.active {
    background: var(--accent-soft);
    border-color: var(--accent);
    color: var(--accent);
  }

  .seg-control {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    background: var(--bg-subtle);
    padding: 3px;
    border-radius: var(--radius-sm);
    gap: 2px;
  }

  .seg-btn {
    border: none;
    background: transparent;
    padding: 5px 6px;
    font-size: 12px;
    font-weight: 500;
    border-radius: 4px;
    color: var(--text-secondary);
  }

  .seg-btn.active {
    background: var(--bg-surface);
    color: var(--text-primary);
    font-weight: 600;
    box-shadow: var(--shadow-sm);
  }

  .checklist {
    max-height: 220px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-right: 2px;
  }

  .check-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 5px 6px;
    border-radius: var(--radius-sm);
    font-size: 12px;
    cursor: pointer;
  }

  .check-item:hover {
    background: var(--bg-subtle);
  }

  .check-item.checked {
    background: var(--accent-soft);
    color: var(--accent);
    font-weight: 600;
  }

  .check-text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .check-count {
    font-family: var(--mono);
    font-size: 11px;
    color: var(--text-muted);
  }

  .link-btn {
    border: none;
    background: transparent;
    color: var(--accent);
    font-size: 12px;
    font-weight: 600;
    padding: 0;
    text-align: left;
  }

  .link-btn:hover {
    text-decoration: underline;
  }

  .show-more {
    margin-top: 2px;
  }

  .empty-mini {
    font-size: 12px;
    color: var(--text-muted);
    padding: 8px;
    text-align: center;
  }
</style>
