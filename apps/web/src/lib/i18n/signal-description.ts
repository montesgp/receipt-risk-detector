/**
 * DESIGN.md §13 "Server enums": the evidence text of a signal follows the
 * active locale through its `evidence.signal.<CODE>` key. Templates may name
 * evidence values (`{field}`, `{analyzer}`); a value with a translated label
 * is shown by that label, any other value verbatim. The server
 * `description` stays the fallback for an unknown code or a template whose
 * value the server did not send, so the evidence is never blank or
 * half-rendered.
 */
import type { SignalModel } from '$lib/api/types';
import { signalKey } from './enum-map';

type Translate = (key: string, params?: Record<string, string | number>) => string;

const VALUE_LABEL_PREFIXES: Readonly<Record<string, string>> = {
  field: 'result.field.',
  analyzer: 'evidence.analyzer.'
};

export function localizeSignalDescription(signal: SignalModel, t: Translate): string {
  const key = signalKey(signal.code);
  if (!key) return signal.description;

  const params: Record<string, string> = {};
  for (const [name, value] of Object.entries(signal.evidence ?? {})) {
    const prefix = VALUE_LABEL_PREFIXES[name];
    const labelKey = prefix ? `${prefix}${value}` : undefined;
    const label = labelKey ? t(labelKey) : undefined;
    params[name] = label && label !== labelKey ? label : value;
  }

  const text = t(key, params);
  return text === key || /\{\w+\}/.test(text) ? signal.description : text;
}
