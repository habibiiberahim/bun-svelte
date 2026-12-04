<script lang="ts">
  import { onMount } from 'svelte'
  import { fetchEvents, fetchFormasiByEvent, type LoadProgress } from './lib/api'
  import FilterSidebar from './lib/components/FilterSidebar.svelte'
  import FormasiDetailModal from './lib/components/FormasiDetailModal.svelte'
  import {
    computeSummaryStats,
    countActiveFilters,
    DEFAULT_FILTER_STATE,
    exportFormasiCsv,
    extractFacets,
    filterAndSortFormasi,
    formatNumber,
    formatRupiah,
  } from './lib/filter'
  import type {
    FilterFacets,
    FilterState,
    IndexedFormasi,
    SortField,
    SscasnEvent,
  } from './lib/types'

  let events = $state<SscasnEvent[]>([])
  let activeEventId = $state<string>('')
  let loadingEvents = $state(true)
  let loadingFormasi = $state(false)
  let errorMsg = $state<string | null>(null)
  let progress = $state<LoadProgress | null>(null)
  let fromCache = $state(false)
  let fetchedAt = $state<number | null>(null)

  let allItems = $state<IndexedFormasi[]>([])
  let filter = $state<FilterState>(structuredClone(DEFAULT_FILTER_STATE))
  let debouncedFilter = $state<FilterState>(structuredClone(DEFAULT_FILTER_STATE))

  let viewMode = $state<'table' | 'cards'>('table')
  let page = $state(1)
  let pageSize = $state(25)
  let mobileFiltersOpen = $state(false)
  let selectedItem = $state<IndexedFormasi | null>(null)

  let facets = $derived<FilterFacets>(extractFacets(allItems))

  // Debounce text/numeric filter changes so 50k+ row filtering never stutters typing
  $effect(() => {
    const snapshot: FilterState = {
      ...filter,
      instansi: [...filter.instansi],
      jenisPengadaan: [...filter.jenisPengadaan],
      jenisFormasi: [...filter.jenisFormasi],
      groupPendidikan: [...filter.groupPendidikan],
    }
    const timer = setTimeout(() => {
      debouncedFilter = snapshot
      page = 1
    }, 150)
    return () => clearTimeout(timer)
  })

  let filteredItems = $derived.by(() => filterAndSortFormasi(allItems, debouncedFilter))
  let stats = $derived.by(() => computeSummaryStats(filteredItems))
  let activeFilterCount = $derived(countActiveFilters(filter))

  let totalPages = $derived(Math.max(1, Math.ceil(filteredItems.length / pageSize)))
  let safePage = $derived(Math.min(page, totalPages))
  let pagedItems = $derived.by(() => {
    const start = (safePage - 1) * pageSize
    return filteredItems.slice(start, start + pageSize)
  })

  let activeEventName = $derived(
    events.find((e) => e.event_id === activeEventId)?.nama_event ?? 'Daftar Formasi',
  )

  async function loadEventData(eventId: string, forceRefresh = false) {
    if (!eventId) return
    loadingFormasi = true
    errorMsg = null
    progress = { phase: 'cache', receivedBytes: 0, totalBytes: null }

    try {
      const res = await fetchFormasiByEvent(eventId, {
        forceRefresh,
        onProgress: (p) => {
          progress = p
        },
      })
      allItems = res.items
      fromCache = res.fromCache
      fetchedAt = res.fetchedAt
      page = 1
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data'
      allItems = []
    } finally {
      loadingFormasi = false
      progress = null
    }
  }

  function handleEventChange(newId: string) {
    if (newId === activeEventId) return
    activeEventId = newId
    resetFilters()
    void loadEventData(newId)
  }

  function resetFilters() {
    filter = structuredClone(DEFAULT_FILTER_STATE)
  }

  function formatBytes(bytes: number): string {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  function formatTime(ts: number): string {
    return new Date(ts).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  onMount(async () => {
    try {
      loadingEvents = true
      const list = await fetchEvents()
      events = list
      if (list.length > 0) {
        activeEventId = list[0].event_id
        await loadEventData(activeEventId)
      }
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : 'Gagal memuat daftar seleksi SSCASN'
    } finally {
      loadingEvents = false
    }
  })
</script>

<div class="app-shell">
  <!-- Top Bar -->
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <div class="brand-logo" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <path d="M14 17.5h7M17.5 14v7" />
          </svg>
        </div>
        <div>
          <h1>Dashboard Formasi SSCASN BKN</h1>
          <p class="subtitle">
            Data live dari
            <a href="https://sscasn.bkn.go.id/daftar-formasi/" target="_blank" rel="noopener noreferrer">
              sscasn.bkn.go.id
            </a>
            dengan filter multi-faset &amp; analisis cepat
          </p>
        </div>
      </div>

      <div class="topbar-actions">
        <div class="event-picker">
          <label for="event-select" class="sr-only">Pilih Seleksi</label>
          <select
            id="event-select"
            class="select"
            disabled={loadingEvents || loadingFormasi}
            value={activeEventId}
            onchange={(e) => handleEventChange(e.currentTarget.value)}
          >
            {#if loadingEvents}
              <option>Memuat daftar seleksi...</option>
            {:else}
              {#each events as ev}
                <option value={ev.event_id}>{ev.nama_event}</option>
              {/each}
            {/if}
          </select>
        </div>

        <button
          type="button"
          class="btn-secondary"
          disabled={loadingFormasi || !activeEventId}
          onclick={() => loadEventData(activeEventId, true)}
          title="Ambil ulang data terbaru dari server BKN"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            class:spin={loadingFormasi}
          >
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
          <span>Refresh</span>
        </button>

        <button
          type="button"
          class="btn-primary"
          disabled={filteredItems.length === 0}
          onclick={() =>
            exportFormasiCsv(
              filteredItems,
              `formasi-sscasn-${activeEventId.slice(0, 8)}.csv`,
            )}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>Export CSV ({formatNumber(filteredItems.length)})</span>
        </button>
      </div>
    </div>
  </header>

  <main class="main-container">
    <!-- Loading Banner -->
    {#if loadingFormasi}
      <div class="progress-banner">
        <div class="progress-text">
          <strong>
            {#if progress?.phase === 'cache'}
              Memeriksa cache lokal...
            {:else if progress?.phase === 'downloading'}
              Mengunduh data {activeEventName}...
              {#if progress.receivedBytes > 0}
                <span class="mono">
                  ({formatBytes(progress.receivedBytes)}{progress.totalBytes
                    ? ` / ${formatBytes(progress.totalBytes)}`
                    : ''})
                </span>
              {/if}
            {:else if progress?.phase === 'parsing'}
              Memproses JSON ({formatBytes(progress.receivedBytes)})...
            {:else}
              Mengindeks data untuk pencarian instan...
            {/if}
          </strong>
        </div>
        <div class="progress-track">
          {#if progress?.phase === 'downloading' && progress.totalBytes}
            <div
              class="progress-fill"
              style="width: {Math.min(100, (progress.receivedBytes / progress.totalBytes) * 100)}%"
            ></div>
          {:else}
            <div class="progress-fill indeterminate"></div>
          {/if}
        </div>
      </div>
    {/if}

    <!-- Error Banner -->
    {#if errorMsg}
      <div class="error-banner" role="alert">
        <div>
          <strong>Gagal memuat data:</strong> {errorMsg}
        </div>
        <button
          type="button"
          class="btn-secondary"
          onclick={() => loadEventData(activeEventId, true)}
        >
          Coba Lagi
        </button>
      </div>
    {/if}

    <!-- KPI Summary Cards -->
    <section class="kpi-grid" aria-label="Ringkasan Statistik">
      <div class="kpi-card">
        <span class="kpi-label">Formasi Cocok</span>
        <span class="kpi-value mono">{formatNumber(stats.totalRecords)}</span>
        <span class="kpi-sub">dari {formatNumber(allItems.length)} total formasi</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Total Kebutuhan (Kuota)</span>
        <span class="kpi-value mono">{formatNumber(stats.totalQuota)}</span>
        <span class="kpi-sub">kursi tersedia pada hasil filter</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Instansi Unik</span>
        <span class="kpi-value mono">{formatNumber(stats.uniqueInstansi)}</span>
        <span class="kpi-sub">kementerian / lembaga / pemda</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Rentang Penghasilan</span>
        <span class="kpi-value mono kpi-salary">
          {stats.lowestSalary ? formatRupiah(stats.lowestSalary) : '-'}
        </span>
        <span class="kpi-sub">
          s/d {stats.highestSalary > 0 ? formatRupiah(stats.highestSalary) : '-'}
        </span>
      </div>
    </section>

    <!-- Workspace Layout: Sidebar + Results -->
    <div class="workspace">
      <div class="sidebar-col" class:mobile-open={mobileFiltersOpen}>
        {#if mobileFiltersOpen}
          <div class="mobile-drawer-bar">
            <strong>Filter Formasi</strong>
            <button type="button" class="btn-secondary" onclick={() => (mobileFiltersOpen = false)}>
              Selesai
            </button>
          </div>
        {/if}
        <FilterSidebar
          bind:filter
          {facets}
          activeCount={activeFilterCount}
          onReset={resetFilters}
        />
      </div>

      <div class="results-col">
        <!-- Search & Toolbar -->
        <div class="toolbar">
          <div class="search-box">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              class="search-input"
              placeholder="Cari jabatan, instansi, kode, jurusan, atau kata kunci jobdesc..."
              bind:value={filter.query}
            />
          </div>

          <div class="toolbar-controls">
            <button
              type="button"
              class="btn-secondary mobile-filter-btn"
              onclick={() => (mobileFiltersOpen = !mobileFiltersOpen)}
            >
              Filter {#if activeFilterCount > 0}({activeFilterCount}){/if}
            </button>

            <select
              class="select"
              aria-label="Urutkan berdasarkan"
              bind:value={filter.sortBy}
              onchange={() => (page = 1)}
            >
              <option value="jumlah_desc">Kuota Terbanyak</option>
              <option value="jumlah_asc">Kuota Tersedikit</option>
              <option value="gaji_max_desc">Gaji Tertinggi</option>
              <option value="gaji_min_desc">Gaji Minimal Tertinggi</option>
              <option value="jabatan_asc">Jabatan (A–Z)</option>
              <option value="instansi_asc">Instansi (A–Z)</option>
            </select>

            <div class="view-toggle" role="group" aria-label="Mode Tampilan">
              <button
                type="button"
                class:active={viewMode === 'table'}
                onclick={() => (viewMode = 'table')}
                title="Tampilan Tabel"
              >
                Tabel
              </button>
              <button
                type="button"
                class:active={viewMode === 'cards'}
                onclick={() => (viewMode = 'cards')}
                title="Tampilan Kartu"
              >
                Kartu
              </button>
            </div>
          </div>
        </div>

        <!-- Active Filter Chips -->
        {#if activeFilterCount > 0}
          <div class="active-chips">
            {#if filter.query.trim()}
              <button type="button" class="active-chip" onclick={() => (filter.query = '')}>
                Kata kunci: "{filter.query}" ×
              </button>
            {/if}
            {#each filter.instansi as inst}
              <button
                type="button"
                class="active-chip"
                onclick={() => (filter.instansi = filter.instansi.filter((x) => x !== inst))}
              >
                Instansi: {inst} ×
              </button>
            {/each}
            {#each filter.groupPendidikan as gp}
              <button
                type="button"
                class="active-chip"
                onclick={() =>
                  (filter.groupPendidikan = filter.groupPendidikan.filter((x) => x !== gp))}
              >
                Jenjang: {gp} ×
              </button>
            {/each}
            {#if filter.pendidikanQuery.trim()}
              <button
                type="button"
                class="active-chip"
                onclick={() => (filter.pendidikanQuery = '')}
              >
                Jurusan: "{filter.pendidikanQuery}" ×
              </button>
            {/if}
            {#if filter.lokasiQuery.trim()}
              <button type="button" class="active-chip" onclick={() => (filter.lokasiQuery = '')}>
                Lokasi: "{filter.lokasiQuery}" ×
              </button>
            {/if}
            {#if filter.minSalary !== null}
              <button type="button" class="active-chip" onclick={() => (filter.minSalary = null)}>
                Gaji ≥ {formatRupiah(filter.minSalary)} ×
              </button>
            {/if}
            {#if filter.applicantAge !== null}
              <button type="button" class="active-chip" onclick={() => (filter.applicantAge = null)}>
                Usia: {filter.applicantAge} thn ×
              </button>
            {/if}
            {#if filter.minQuota !== null}
              <button type="button" class="active-chip" onclick={() => (filter.minQuota = null)}>
                Kuota ≥ {filter.minQuota} ×
              </button>
            {/if}
            {#if filter.disabilitas !== 'all'}
              <button type="button" class="active-chip" onclick={() => (filter.disabilitas = 'all')}>
                Disabilitas: {filter.disabilitas === 'yes' ? 'Ya' : 'Tidak'} ×
              </button>
            {/if}
            {#if filter.butuhStr !== 'all'}
              <button type="button" class="active-chip" onclick={() => (filter.butuhStr = 'all')}>
                {filter.butuhStr === 'yes' ? 'Wajib STR' : 'Tanpa STR'} ×
              </button>
            {/if}
          </div>
        {/if}

        <!-- Meta Status Bar -->
        <div class="meta-bar">
          <span>
            Menampilkan
            <strong class="mono">
              {filteredItems.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–{Math.min(
                safePage * pageSize,
                filteredItems.length,
              )}
            </strong>
            dari <strong class="mono">{formatNumber(filteredItems.length)}</strong> formasi
          </span>
          {#if fetchedAt}
            <span class="cache-note">
              {fromCache ? 'Cache lokal' : 'Data live'} · diperbarui {formatTime(fetchedAt)}
            </span>
          {/if}
        </div>

        <!-- Results Content -->
        {#if !loadingFormasi && filteredItems.length === 0}
          <div class="empty-state">
            <h3>Tidak ada formasi yang cocok</h3>
            <p>Coba longgarkan kata kunci atau hapus sebagian filter.</p>
            {#if activeFilterCount > 0}
              <button type="button" class="btn-primary" onclick={resetFilters}>
                Reset Semua Filter
              </button>
            {/if}
          </div>
        {:else if viewMode === 'table'}
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Jabatan &amp; Kode</th>
                  <th>Instansi &amp; Penempatan</th>
                  <th>Pendidikan</th>
                  <th class="num">Kuota</th>
                  <th class="num">Penghasilan</th>
                  <th class="num">Usia</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {#each pagedItems as item (item.id)}
                  <tr onclick={() => (selectedItem = item)}>
                    <td>
                      <div class="cell-title">{item.nama_jabatan}</div>
                      <div class="cell-badges">
                        <span class="badge badge-blue">{item.jenis_pengadaan}</span>
                        <span class="badge badge-purple">{item.jenis_formasi}</span>
                        {#if item.disabilitas}
                          <span class="badge badge-green">Disabilitas</span>
                        {/if}
                        {#if item.butuhStr}
                          <span class="badge badge-amber">STR</span>
                        {/if}
                      </div>
                    </td>
                    <td>
                      <div class="cell-instansi">{item.instansi}</div>
                      <div class="cell-sub" title={item.lokasi_formasi ?? ''}>
                        {item.lokasi_formasi ?? '-'}
                      </div>
                    </td>
                    <td>
                      <div class="cell-edu-group">{item.group_pendidikan ?? '-'}</div>
                      <div class="cell-sub" title={item.nama_pendidikan ?? ''}>
                        {item.eduMajors.slice(0, 3).join(', ')}{item.eduMajors.length > 3
                          ? ` +${item.eduMajors.length - 3} lainnya`
                          : ''}
                      </div>
                    </td>
                    <td class="num">
                      <span class="quota-pill mono">{formatNumber(item.jumlah)}</span>
                    </td>
                    <td class="num mono cell-salary">
                      <div>{formatRupiah(item.penghasilan_min)}</div>
                      <div class="cell-sub">s/d {formatRupiah(item.penghasilan_max)}</div>
                    </td>
                    <td class="num mono">
                      {item.usia_min ?? '-'}–{item.usia_max ?? '-'}
                    </td>
                    <td>
                      <button
                        type="button"
                        class="btn-detail"
                        onclick={(e) => {
                          e.stopPropagation()
                          selectedItem = item
                        }}
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {:else}
          <div class="cards-grid">
            {#each pagedItems as item (item.id)}
              <button type="button" class="formasi-card" onclick={() => (selectedItem = item)}>
                <div class="card-top">
                  <div class="cell-badges">
                    <span class="badge badge-blue">{item.jenis_pengadaan}</span>
                    <span class="badge badge-purple">{item.jenis_formasi}</span>
                    {#if item.disabilitas}
                      <span class="badge badge-green">Disabilitas</span>
                    {/if}
                  </div>
                  <span class="quota-pill mono">{formatNumber(item.jumlah)} Kuota</span>
                </div>
                <h3 class="card-title">{item.nama_jabatan}</h3>
                <p class="card-instansi">{item.instansi}</p>
                <p class="card-loc">{item.lokasi_formasi ?? '-'}</p>
                <div class="card-edu">
                  {item.eduMajors.slice(0, 3).join(' · ')}{item.eduMajors.length > 3
                    ? ` (+${item.eduMajors.length - 3})`
                    : ''}
                </div>
                <div class="card-footer">
                  <span class="mono">
                    {formatRupiah(item.penghasilan_min)} – {formatRupiah(item.penghasilan_max)}
                  </span>
                  <span class="mono muted">Usia {item.usia_min ?? '-'}–{item.usia_max ?? '-'}</span>
                </div>
              </button>
            {/each}
          </div>
        {/if}

        <!-- Pagination -->
        {#if filteredItems.length > 0}
          <div class="pagination-bar">
            <div class="page-size">
              <label for="page-size-select">Baris per halaman:</label>
              <select
                id="page-size-select"
                class="select"
                bind:value={pageSize}
                onchange={() => (page = 1)}
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>

            <div class="page-controls">
              <button
                type="button"
                class="btn-secondary"
                disabled={safePage <= 1}
                onclick={() => (page = 1)}
              >
                «
              </button>
              <button
                type="button"
                class="btn-secondary"
                disabled={safePage <= 1}
                onclick={() => (page = safePage - 1)}
              >
                Sebelumnya
              </button>
              <span class="page-info mono">
                Hal {formatNumber(safePage)} / {formatNumber(totalPages)}
              </span>
              <button
                type="button"
                class="btn-secondary"
                disabled={safePage >= totalPages}
                onclick={() => (page = safePage + 1)}
              >
                Berikutnya
              </button>
              <button
                type="button"
                class="btn-secondary"
                disabled={safePage >= totalPages}
                onclick={() => (page = totalPages)}
              >
                »
              </button>
            </div>
          </div>
        {/if}
      </div>
    </div>
  </main>
</div>

<FormasiDetailModal item={selectedItem} onClose={() => (selectedItem = null)} />

<style>
  .app-shell {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
  }

  .topbar {
    position: sticky;
    top: 0;
    z-index: 40;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border);
    box-shadow: var(--shadow-sm);
  }

  .topbar-inner {
    max-width: 1480px;
    margin: 0 auto;
    padding: 12px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .brand-logo {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background: var(--accent);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .brand h1 {
    margin: 0;
    font-size: 17px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }

  .subtitle {
    margin: 1px 0 0;
    font-size: 12px;
    color: var(--text-muted);
  }

  .subtitle a {
    color: var(--accent);
    text-decoration: none;
    font-weight: 600;
  }

  .topbar-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .select {
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-strong);
    background: var(--bg-page);
    font-size: 13px;
    font-weight: 500;
  }

  .btn-primary,
  .btn-secondary {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 13px;
    border-radius: var(--radius-sm);
    font-size: 13px;
    font-weight: 600;
    border: 1px solid transparent;
    transition: all 0.15s;
  }

  .btn-primary {
    background: var(--accent);
    color: #fff;
  }

  .btn-primary:hover:not(:disabled) {
    background: var(--accent-hover);
  }

  .btn-secondary {
    background: var(--bg-surface);
    border-color: var(--border-strong);
    color: var(--text-primary);
  }

  .btn-secondary:hover:not(:disabled) {
    background: var(--bg-subtle);
  }

  .btn-primary:disabled,
  .btn-secondary:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .spin {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .main-container {
    max-width: 1480px;
    width: 100%;
    margin: 0 auto;
    padding: 18px 20px 40px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .progress-banner {
    background: var(--bg-surface);
    border: 1px solid var(--accent-border);
    border-radius: var(--radius-md);
    padding: 12px 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .progress-text {
    font-size: 13px;
    color: var(--accent);
  }

  .progress-track {
    height: 6px;
    border-radius: 999px;
    background: var(--accent-soft);
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: var(--accent);
    transition: width 0.2s ease;
  }

  .progress-fill.indeterminate {
    width: 35%;
    animation: slide 1.2s ease-in-out infinite;
  }

  @keyframes slide {
    0% {
      transform: translateX(-100%);
    }
    100% {
      transform: translateX(320%);
    }
  }

  .error-banner {
    background: var(--danger-soft);
    border: 1px solid var(--danger);
    color: var(--danger);
    border-radius: var(--radius-md);
    padding: 12px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
  }

  .kpi-card {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    box-shadow: var(--shadow-sm);
  }

  .kpi-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-muted);
  }

  .kpi-value {
    font-size: 24px;
    font-weight: 800;
    color: var(--text-primary);
    line-height: 1.2;
  }

  .kpi-value.kpi-salary {
    font-size: 18px;
    padding-top: 4px;
  }

  .kpi-sub {
    font-size: 12px;
    color: var(--text-muted);
  }

  .workspace {
    display: grid;
    grid-template-columns: 310px 1fr;
    gap: 18px;
    align-items: start;
  }

  .sidebar-col {
    position: sticky;
    top: 76px;
    max-height: calc(100vh - 96px);
    overflow-y: auto;
  }

  .mobile-drawer-bar {
    display: none;
  }

  .results-col {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .toolbar {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 10px 12px;
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    box-shadow: var(--shadow-sm);
  }

  .search-box {
    flex: 1;
    min-width: 240px;
    display: flex;
    align-items: center;
    gap: 8px;
    background: var(--bg-page);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    padding: 0 10px;
    color: var(--text-muted);
  }

  .search-box:focus-within {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px var(--accent-soft);
  }

  .search-input {
    border: none;
    background: transparent;
    width: 100%;
    padding: 8px 0;
    font-size: 13.5px;
    color: var(--text-primary);
  }

  .search-input:focus {
    outline: none;
  }

  .toolbar-controls {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .mobile-filter-btn {
    display: none;
  }

  .view-toggle {
    display: flex;
    background: var(--bg-subtle);
    padding: 3px;
    border-radius: var(--radius-sm);
  }

  .view-toggle button {
    border: none;
    background: transparent;
    padding: 5px 10px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .view-toggle button.active {
    background: var(--bg-surface);
    color: var(--text-primary);
    box-shadow: var(--shadow-sm);
  }

  .active-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .active-chip {
    border: 1px solid var(--accent-border);
    background: var(--accent-soft);
    color: var(--accent);
    border-radius: 999px;
    padding: 4px 10px;
    font-size: 12px;
    font-weight: 600;
  }

  .meta-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12.5px;
    color: var(--text-secondary);
    padding: 0 2px;
  }

  .cache-note {
    color: var(--text-muted);
    font-size: 12px;
  }

  .table-wrap {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    overflow-x: auto;
    box-shadow: var(--shadow-sm);
  }

  .data-table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
  }

  .data-table th {
    background: var(--bg-subtle);
    padding: 10px 12px;
    font-size: 11.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-secondary);
    border-bottom: 1px solid var(--border);
    white-space: nowrap;
  }

  .data-table td {
    padding: 11px 12px;
    border-bottom: 1px solid var(--border);
    vertical-align: top;
    font-size: 13px;
  }

  .data-table tbody tr {
    cursor: pointer;
    transition: background 0.12s;
  }

  .data-table tbody tr:hover {
    background: var(--bg-hover);
  }

  .data-table .num {
    text-align: right;
    white-space: nowrap;
  }

  .cell-title {
    font-weight: 700;
    color: var(--text-primary);
    margin-bottom: 4px;
  }

  .cell-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .cell-instansi {
    font-weight: 600;
    color: var(--text-primary);
  }

  .cell-edu-group {
    font-weight: 600;
    font-size: 12.5px;
  }

  .cell-sub {
    font-size: 11.5px;
    color: var(--text-muted);
    max-width: 260px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .cell-salary {
    font-size: 12px;
  }

  .quota-pill {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--success-soft);
    color: var(--success);
    font-weight: 700;
    font-size: 12px;
  }

  .btn-detail {
    border: 1px solid var(--border-strong);
    background: var(--bg-page);
    border-radius: var(--radius-sm);
    padding: 5px 10px;
    font-size: 12px;
    font-weight: 600;
  }

  .btn-detail:hover {
    border-color: var(--accent);
    color: var(--accent);
  }

  .cards-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
    gap: 12px;
  }

  .formasi-card {
    width: 100%;
    text-align: left;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    cursor: pointer;
    box-shadow: var(--shadow-sm);
    transition: border-color 0.15s, transform 0.15s;
  }

  .formasi-card:hover {
    border-color: var(--accent);
    transform: translateY(-1px);
  }

  .card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .card-title {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
  }

  .card-instansi {
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    color: var(--accent);
  }

  .card-loc {
    margin: 0;
    font-size: 12px;
    color: var(--text-muted);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .card-edu {
    font-size: 12px;
    background: var(--bg-subtle);
    padding: 6px 8px;
    border-radius: var(--radius-sm);
    color: var(--text-secondary);
  }

  .card-footer {
    margin-top: auto;
    padding-top: 8px;
    border-top: 1px solid var(--border);
    display: flex;
    justify-content: space-between;
    font-size: 12px;
  }

  .muted {
    color: var(--text-muted);
  }

  .empty-state {
    background: var(--bg-surface);
    border: 1px dashed var(--border-strong);
    border-radius: var(--radius-md);
    padding: 40px 20px;
    text-align: center;
  }

  .empty-state h3 {
    margin: 0 0 6px;
  }

  .empty-state p {
    margin: 0 0 16px;
    color: var(--text-muted);
  }

  .pagination-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 10px 14px;
  }

  .page-size {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12.5px;
    color: var(--text-secondary);
  }

  .page-controls {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .page-info {
    font-size: 12.5px;
    padding: 0 8px;
    color: var(--text-secondary);
  }

  @media (max-width: 1024px) {
    .kpi-grid {
      grid-template-columns: repeat(2, 1fr);
    }

    .workspace {
      grid-template-columns: 1fr;
    }

    .mobile-filter-btn {
      display: inline-flex;
    }

    .sidebar-col {
      display: none;
    }

    .sidebar-col.mobile-open {
      display: block;
      position: fixed;
      inset: 0;
      z-index: 90;
      background: var(--bg-page);
      padding: 16px;
      max-height: 100dvh;
      overflow-y: auto;
    }

    .mobile-drawer-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }
  }

  @media (max-width: 768px) {
    .topbar-inner {
      flex-wrap: wrap;
      padding: 10px 16px;
      gap: 10px;
    }

    .topbar-actions {
      width: 100%;
      flex-wrap: wrap;
      justify-content: space-between;
    }

    .main-container {
      padding: 16px 12px 48px;
    }

    .toolbar {
      flex-direction: column;
      align-items: stretch;
      gap: 10px;
    }

    .toolbar-controls {
      flex-wrap: wrap;
      justify-content: space-between;
    }

    .btn-primary,
    .btn-secondary {
      min-height: 38px;
    }

    .pagination-bar {
      flex-direction: column;
      align-items: stretch;
      gap: 10px;
      text-align: center;
    }

    .page-controls {
      justify-content: center;
      flex-wrap: wrap;
    }
  }

  @media (max-width: 600px) {
    .kpi-grid {
      grid-template-columns: 1fr;
    }

    .cards-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
