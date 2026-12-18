/**
 * design.md i18n contract: server enums (`classification`,
 * `recommended_action`, `signals[].severity`) map client-side to
 * `result.classification.<CODE>` / `result.action.<CODE>` /
 * `evidence.severity.<level>` message keys. An unknown signal `code` has no
 * catalogued key — the server-provided `description` field is the only
 * text for it, so `signalKey` intentionally returns `undefined` for any
 * code not in the caller-supplied `known` map (DESIGN.md §13 "Server
 * enums").
 *
 * This module only maps codes to message keys; it does not call `t()`
 * itself. Wiring these into components is slice 3b's sweep.
 */

export const CLASSIFICATION_KEYS: Readonly<Record<string, string>> = {
  LOW_RISK: 'result.classification.LOW_RISK',
  REVIEW_RECOMMENDED: 'result.classification.REVIEW_RECOMMENDED',
  SUSPICIOUS: 'result.classification.SUSPICIOUS',
  HIGH_RISK: 'result.classification.HIGH_RISK',
  INCONCLUSIVE: 'result.classification.INCONCLUSIVE'
};

export const ACTION_KEYS: Readonly<Record<string, string>> = {
  STANDARD_MANUAL_RECONCILIATION: 'result.action.STANDARD_MANUAL_RECONCILIATION',
  PRIORITY_MANUAL_RECONCILIATION: 'result.action.PRIORITY_MANUAL_RECONCILIATION',
  DO_NOT_RELY_ON_RECEIPT: 'result.action.DO_NOT_RELY_ON_RECEIPT'
};

export const SEVERITY_KEYS: Readonly<Record<string, string>> = {
  info: 'evidence.severity.info',
  low: 'evidence.severity.low',
  medium: 'evidence.severity.medium',
  high: 'evidence.severity.high',
  critical: 'evidence.severity.critical'
};

export function classificationKey(code: string): string | undefined {
  return CLASSIFICATION_KEYS[code];
}

export function actionKey(code: string): string | undefined {
  return ACTION_KEYS[code];
}

export function severityKey(code: string): string | undefined {
  return SEVERITY_KEYS[code];
}

/**
 * Every code the server emits today (apps/api `SignalCode`). Signal codes are
 * open-ended — the server can add new ones without a client release — so a
 * code missing here has no key and keeps using the server's `description`.
 */
export const SIGNAL_KEYS: Readonly<Record<string, string>> = {
  METADATA_EDITOR_SOFTWARE: 'evidence.signal.METADATA_EDITOR_SOFTWARE',
  METADATA_AI_GENERATED_CLAIM: 'evidence.signal.METADATA_AI_GENERATED_CLAIM',
  VALID_AI_GENERATED_CLAIM: 'evidence.signal.VALID_AI_GENERATED_CLAIM',
  AI_GENERATED_CLAIM_UNTRUSTED_SIGNER: 'evidence.signal.AI_GENERATED_CLAIM_UNTRUSTED_SIGNER',
  PROVENANCE_VALIDATION_FAILED: 'evidence.signal.PROVENANCE_VALIDATION_FAILED',
  INVALID_CBU_CHECK_DIGIT: 'evidence.signal.INVALID_CBU_CHECK_DIGIT',
  INVALID_CUIT_CHECK_DIGIT: 'evidence.signal.INVALID_CUIT_CHECK_DIGIT',
  AMOUNT_DATE_CONTRADICTION: 'evidence.signal.AMOUNT_DATE_CONTRADICTION',
  DATE_OUT_OF_BOUNDS: 'evidence.signal.DATE_OUT_OF_BOUNDS',
  CORE_FIELD_EXTRACTION_FAILED: 'evidence.signal.CORE_FIELD_EXTRACTION_FAILED',
  ANALYZER_UNAVAILABLE: 'evidence.signal.ANALYZER_UNAVAILABLE',
  VISUAL_ANOMALY_DETECTED: 'evidence.signal.VISUAL_ANOMALY_DETECTED'
};

export function signalKey(code: string, known: Readonly<Record<string, string>> = SIGNAL_KEYS): string | undefined {
  return known[code];
}
