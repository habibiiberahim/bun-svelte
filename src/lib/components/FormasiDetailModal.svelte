<script lang="ts">
  import { formatNumber, formatRupiah } from '../filter'
  import type { IndexedFormasi } from '../types'

  interface Props {
    item: IndexedFormasi | null
    onClose: () => void
  }

  let { item, onClose }: Props = $props()

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && item) {
      onClose()
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if item}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="modal-backdrop" onclick={onClose}>
    <div
      class="modal-card"
      role="dialog"
      tabindex="-1"
      aria-modal="true"
      aria-labelledby="modal-title"
      onclick={(e) => e.stopPropagation()}
    >
      <div class="modal-header">
        <div>
          <div class="modal-badges">
            <span class="badge badge-blue">{item.jenis_pengadaan}</span>
            <span class="badge badge-purple">{item.jenis_formasi}</span>
            <span class="badge badge-neutral mono">{item.jabatan_kode}</span>
            {#if item.disabilitas}
              <span class="badge badge-green">Ramah Disabilitas</span>
            {/if}
            {#if item.butuhStr}
              <span class="badge badge-amber">Wajib STR</span>
            {/if}
          </div>
          <h2 id="modal-title" class="modal-title">{item.nama_jabatan}</h2>
          <p class="modal-subtitle">{item.instansi}</p>
        </div>
        <button type="button" class="close-btn" onclick={onClose} aria-label="Tutup">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div class="modal-body">
        <div class="stat-strip">
          <div class="stat-box">
            <span class="stat-label">Kebutuhan / Kuota</span>
            <span class="stat-val mono">{formatNumber(item.jumlah)} Formasi</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">Rentang Penghasilan</span>
            <span class="stat-val mono">
              {formatRupiah(item.penghasilan_min)} – {formatRupiah(item.penghasilan_max)}
            </span>
          </div>
          <div class="stat-box">
            <span class="stat-label">Batas Usia</span>
            <span class="stat-val mono">
              {item.usia_min ?? '-'} – {item.usia_max ?? '-'} tahun
            </span>
          </div>
        </div>

        {#if item.locationParts.length > 0}
          <div class="section">
            <h3>Lokasi Penempatan</h3>
            <div class="breadcrumbs">
              {#each item.locationParts as part, idx}
                <span class="crumb">{part}</span>
                {#if idx < item.locationParts.length - 1}
                  <span class="sep">›</span>
                {/if}
              {/each}
            </div>
          </div>
        {/if}

        <div class="section">
          <h3>Kualifikasi Pendidikan ({item.eduMajors.length})</h3>
          {#if item.eduGroups.length > 0}
            <div class="edu-groups">
              {#each item.eduGroups as g}
                <span class="badge badge-blue">{g}</span>
              {/each}
            </div>
          {/if}
          {#if item.eduMajors.length > 0}
            <div class="edu-chips">
              {#each item.eduMajors as major}
                <span class="edu-chip">{major}</span>
              {/each}
            </div>
          {:else}
            <p class="muted">Tidak ada detail program studi.</p>
          {/if}
        </div>

        {#if item.jobdesc}
          <div class="section">
            <h3>Uraian Tugas Jabatan</h3>
            <p class="jobdesc">{item.jobdesc}</p>
          </div>
        {/if}

        {#if item.persyaratan && item.persyaratan.length > 0}
          <div class="section">
            <h3>Persyaratan Dokumen & Ketentuan ({item.persyaratan.length})</h3>
            <ul class="req-list">
              {#each item.persyaratan as req}
                <li class="req-item">
                  <div class="req-head">
                    {#if req.mandatory === 1}
                      <span class="badge badge-amber">Wajib</span>
                    {:else}
                      <span class="badge badge-neutral">Opsional</span>
                    {/if}
                    {#if req.jenis_formasi_nama}
                      <span class="badge badge-purple">{req.jenis_formasi_nama}</span>
                    {/if}
                  </div>
                  <p>{req.nama}</p>
                </li>
              {/each}
            </ul>
          </div>
        {/if}
      </div>

      <div class="modal-footer">
        <a
          href="https://sscasn.bkn.go.id/daftar-formasi/"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-official"
        >
          Buka Portal SSCASN Resmi ↗
        </a>
        <button type="button" class="btn-close-footer" onclick={onClose}>Tutup</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.6);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    z-index: 100;
  }

  .modal-card {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    width: 100%;
    max-width: 780px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    padding: 20px 24px;
    border-bottom: 1px solid var(--border);
  }

  .modal-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
  }

  .modal-title {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    color: var(--text-primary);
  }

  .modal-subtitle {
    margin: 4px 0 0;
    font-size: 13px;
    color: var(--text-secondary);
    font-weight: 500;
  }

  .close-btn {
    border: 1px solid var(--border);
    background: var(--bg-page);
    border-radius: var(--radius-sm);
    padding: 6px;
    color: var(--text-secondary);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .close-btn:hover {
    background: var(--bg-subtle);
    color: var(--text-primary);
  }

  .modal-body {
    padding: 20px 24px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .stat-strip {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 12px;
  }

  .stat-box {
    background: var(--bg-page);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .stat-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .stat-val {
    font-size: 14px;
    font-weight: 700;
    color: var(--text-primary);
  }

  .section h3 {
    margin: 0 0 8px;
    font-size: 13px;
    font-weight: 700;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .breadcrumbs {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    background: var(--bg-page);
    border: 1px solid var(--border);
    padding: 10px 12px;
    border-radius: var(--radius-md);
    font-size: 13px;
  }

  .crumb {
    font-weight: 500;
  }

  .sep {
    color: var(--text-muted);
  }

  .edu-groups {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
  }

  .edu-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .edu-chip {
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    padding: 3px 9px;
    border-radius: var(--radius-sm);
    font-size: 12px;
    color: var(--text-primary);
  }

  .jobdesc {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.65;
    color: var(--text-secondary);
    white-space: pre-line;
  }

  .req-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .req-item {
    background: var(--bg-page);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 10px 12px;
    font-size: 13px;
  }

  .req-head {
    display: flex;
    gap: 6px;
    margin-bottom: 6px;
  }

  .req-item p {
    margin: 0;
    color: var(--text-secondary);
    line-height: 1.5;
  }

  .muted {
    margin: 0;
    font-size: 13px;
    color: var(--text-muted);
  }

  .modal-footer {
    padding: 14px 24px;
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    background: var(--bg-page);
  }

  .btn-official {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border-radius: var(--radius-sm);
    background: var(--accent);
    color: #fff;
    text-decoration: none;
    font-size: 13px;
    font-weight: 600;
  }

  .btn-official:hover {
    background: var(--accent-hover);
  }

  .btn-close-footer {
    padding: 8px 16px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    font-size: 13px;
    font-weight: 600;
  }
</style>
