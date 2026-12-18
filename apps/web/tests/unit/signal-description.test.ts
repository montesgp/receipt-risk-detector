/**
 * DESIGN.md §13 "Server enums": `signals[].code` maps client-side to
 * `evidence.signal.<CODE>` keys so the evidence text follows the active
 * locale; an unknown code, or a catalogued code whose template needs an
 * evidence value the server did not send, falls back to the server
 * `description`. The API stays locale-free.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import EvidenceList from '../../src/lib/components/EvidenceList.svelte';
import type { SignalModel } from '../../src/lib/api/types';
import { I18N_CONTEXT_KEY, I18n } from '../../src/lib/i18n/i18n.svelte';
import { SIGNAL_KEYS, signalKey } from '../../src/lib/i18n/enum-map';
import es from '../../src/lib/i18n/messages/es.json';
import en from '../../src/lib/i18n/messages/en.json';

afterEach(() => cleanup());

// Every code in apps/api/src/receipt_risk/domain/signals.py (SignalCode).
const SERVER_SIGNAL_CODES = [
  'METADATA_EDITOR_SOFTWARE',
  'VALID_AI_GENERATED_CLAIM',
  'PROVENANCE_VALIDATION_FAILED',
  'INVALID_CBU_CHECK_DIGIT',
  'INVALID_CUIT_CHECK_DIGIT',
  'AMOUNT_DATE_CONTRADICTION',
  'DATE_OUT_OF_BOUNDS',
  'CORE_FIELD_EXTRACTION_FAILED',
  'ANALYZER_UNAVAILABLE',
  'VISUAL_ANOMALY_DETECTED',
  'AI_GENERATED_CLAIM_UNTRUSTED_SIGNER',
  'METADATA_AI_GENERATED_CLAIM'
];

function signal(overrides: Partial<SignalModel>): SignalModel {
  return {
    code: 'INVALID_CBU_CHECK_DIGIT',
    category: 'financial_consistency',
    severity: 'high',
    confidence: 1,
    description: 'Extracted CBU/CVU fails its check-digit algorithm.',
    evidence: {},
    score_contribution: 60,
    ...overrides
  };
}

function renderList(signals: SignalModel[], locale: 'es' | 'en') {
  return render(EvidenceList, {
    props: { signals },
    context: new Map([[I18N_CONTEXT_KEY, new I18n(locale)]])
  });
}

function evidenceText(): string {
  const item = screen.getAllByRole('listitem')[0];
  return item.querySelectorAll('p')[1].textContent ?? '';
}

describe('signal description localization', () => {
  it('catalogues every server signal code in both locales', () => {
    expect(Object.keys(SIGNAL_KEYS).sort()).toEqual([...SERVER_SIGNAL_CODES].sort());
    for (const code of SERVER_SIGNAL_CODES) {
      const key = signalKey(code) as keyof typeof es;
      expect(key).toBe(`evidence.signal.${code}`);
      expect(es[key], `es ${key}`).toBeTruthy();
      expect(en[key], `en ${key}`).toBeTruthy();
    }
  });

  it('shows the Spanish text for a known code instead of the English server description', () => {
    renderList([signal({})], 'es');

    expect(evidenceText()).toBe('El CBU/CVU extraído no supera la validación de su dígito verificador.');
    expect(screen.queryByText('Extracted CBU/CVU fails its check-digit algorithm.')).toBeNull();
  });

  it('shows the English catalogue text in English', () => {
    renderList([signal({ description: 'server wording' })], 'en');

    expect(evidenceText()).toBe('Extracted CBU/CVU fails its check-digit algorithm.');
  });

  it('interpolates a translated analyzer name', () => {
    renderList(
      [
        signal({
          code: 'ANALYZER_UNAVAILABLE',
          severity: 'info',
          description: 'The vision analyzer could not complete this request.',
          evidence: { analyzer: 'vision' },
          score_contribution: 0
        })
      ],
      'es'
    );

    expect(evidenceText()).toBe('El analizador de imagen no pudo completar esta solicitud.');
  });

  it('interpolates the translated field label of a contradiction', () => {
    renderList(
      [
        signal({
          code: 'AMOUNT_DATE_CONTRADICTION',
          severity: 'medium',
          description: "Multiple extracted occurrences of 'amount' disagree.",
          evidence: { field: 'amount' }
        })
      ],
      'es'
    );

    expect(evidenceText()).toBe('Las apariciones extraídas del campo "Monto" no coinciden entre sí.');
  });

  it('keeps an evidence value that has no translated label', () => {
    renderList(
      [
        signal({
          code: 'AMOUNT_DATE_CONTRADICTION',
          severity: 'medium',
          description: "Multiple extracted occurrences of 'reference' disagree.",
          evidence: { field: 'reference' }
        })
      ],
      'en'
    );

    expect(evidenceText()).toBe('Multiple extracted occurrences of "reference" disagree.');
  });

  it('falls back to the server description when a template value is missing', () => {
    renderList(
      [
        signal({
          code: 'ANALYZER_UNAVAILABLE',
          severity: 'info',
          description: 'The metadata analyzer could not complete this request.',
          evidence: {},
          score_contribution: 0
        })
      ],
      'es'
    );

    expect(evidenceText()).toBe('The metadata analyzer could not complete this request.');
  });

  it('falls back to the server description for an unknown code', () => {
    renderList([signal({ code: 'SOME_NEW_SIGNAL', description: 'Brand-new server signal.' })], 'es');

    expect(evidenceText()).toBe('Brand-new server signal.');
  });
});
