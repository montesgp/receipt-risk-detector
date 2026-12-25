<!--
  DESIGN.md §4.3 "Processing": honest coarse stages, never a fabricated
  precise percentage; announced through an ARIA live region (§10
  accessibility, NFR-004). Slice 1a has no real per-stage signal from the
  API yet, so this shows one honest indeterminate stage rather than
  simulating granular progress the API cannot actually report.
  `waking` adds a note while the demo API wakes from Serverless sleep
  (docs/adr/0005), so a slow first analysis is explained, not silent.
-->
<script lang="ts">
  import { getI18nContext } from '$lib/i18n/i18n.svelte';

  let { waking = false }: { waking?: boolean } = $props();

  const i18n = getI18nContext();
</script>

<div role="status" aria-live="polite" class="flex flex-col gap-3 p-6">
  <p class="processing__label">{i18n.t('processing.label')}</p>
  {#if waking}
    <p class="processing__note">{i18n.t('processing.waking')}</p>
  {/if}
  <div class="processing__bar" aria-hidden="true"></div>
</div>

<style>
  .processing__label,
  .processing__note {
    margin: 0;
  }

  .processing__note {
    color: var(--color-text-muted);
    font-size: 0.875rem;
  }

  .processing__bar {
    height: 4px;
    border-radius: var(--radius);
    background: linear-gradient(90deg, var(--color-border), var(--color-focus), var(--color-border));
    background-size: 200% 100%;
    animation: processing-sweep 1.4s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .processing__bar {
      animation: none;
    }
  }

  @keyframes processing-sweep {
    from {
      background-position: 200% 0;
    }
    to {
      background-position: -200% 0;
    }
  }
</style>
