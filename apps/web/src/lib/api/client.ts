import { PUBLIC_API_BASE_URL } from '$env/static/public';
import type { AnalyzeResponse } from './types';
import {
  buildFailureFromResponse,
  parseRetryAfter,
  type AnalyzeResult,
  type ClientValidationReason
} from './errors';

const ANALYZE_PATH = '/v1/receipts/analyze';
const HEALTH_PATH = '/health';
const DEFAULT_WAKE_TIMEOUT_MS = 120_000;
const DEFAULT_WAKE_POLL_INTERVAL_MS = 2_000;
// A readable 502/503 without a problem body comes from the hosting edge,
// not from the API (which never answers either status), so it means the
// API process is not up yet.
const EDGE_COLD_START_STATUSES = new Set([502, 503]);

export interface AnalyzeOptions {
  /** Called once when the API looks asleep and the client starts waking it. */
  onWaking?: () => void;
  /** How long to wait for a sleeping API to answer `/health`. */
  wakeTimeoutMs?: number;
  wakePollIntervalMs?: number;
}
const SUPPORTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 10 * 1024 * 1024;

/**
 * Client-side pre-validation per the "File selection and validation"
 * requirement: the client MUST NOT call the API for a file it can already
 * reject locally (unsupported type or over the 10 MB limit).
 */
export function validateFileForUpload(file: File): ClientValidationReason | null {
  if (!SUPPORTED_TYPES.has(file.type)) {
    return 'unsupported-type';
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'too-large';
  }
  return null;
}

export async function analyzeReceipt(
  file: File,
  options: AnalyzeOptions = {}
): Promise<AnalyzeResult> {
  const validationReason = validateFileForUpload(file);
  if (validationReason) {
    return { ok: false, failure: { kind: 'client-validation', reason: validationReason } };
  }

  const first = await submitReceipt(file);
  if (!looksAsleep(first)) {
    return first.result;
  }

  // The demo API sleeps when idle (Railway Serverless; docs/adr/0005). The
  // first request after a sleep reaches only the hosting edge, which answers
  // without CORS headers, so the browser reports it as a network failure.
  if (!(await hostAnswers())) {
    return first.result;
  }
  options.onWaking?.();
  const awake = await waitUntilAwake(
    options.wakeTimeoutMs ?? DEFAULT_WAKE_TIMEOUT_MS,
    options.wakePollIntervalMs ?? DEFAULT_WAKE_POLL_INTERVAL_MS
  );
  if (!awake) {
    return first.result;
  }
  // Analysis is stateless and keyed by content, so resubmitting once is safe.
  return (await submitReceipt(file)).result;
}

type Submission = { result: AnalyzeResult; status?: number };

function looksAsleep(submission: Submission): boolean {
  const { result, status } = submission;
  if (result.ok) return false;
  if (result.failure.kind === 'network') return true;
  return result.failure.kind === 'malformed' && status !== undefined && EDGE_COLD_START_STATUSES.has(status);
}

async function submitReceipt(file: File): Promise<Submission> {
  const formData = new FormData();
  formData.append('file', file);

  let response: Response;
  try {
    response = await fetch(`${PUBLIC_API_BASE_URL}${ANALYZE_PATH}`, {
      method: 'POST',
      body: formData,
      headers: { Accept: 'application/json' }
    });
  } catch {
    return { result: { ok: false, failure: { kind: 'network' } } };
  }
  const status = response.status;

  if (status === 200) {
    try {
      const data: AnalyzeResponse = await response.json();
      return { result: { ok: true, data }, status };
    } catch {
      return { result: { ok: false, failure: { kind: 'malformed', status: 200 } }, status };
    }
  }

  const retryAfterSeconds =
    status === 429 ? parseRetryAfter(response.headers.get('Retry-After')) : undefined;

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { result: { ok: false, failure: { kind: 'malformed', status } }, status };
  }

  return {
    result: { ok: false, failure: buildFailureFromResponse(status, body, retryAfterSeconds) },
    status
  };
}

/**
 * An opaque (`no-cors`) probe resolves whenever any HTTP response arrives,
 * including the edge's answer for a sleeping service, and rejects only when
 * the host is unreachable (DNS failure, connection refused, offline).
 */
async function hostAnswers(): Promise<boolean> {
  try {
    await fetch(`${PUBLIC_API_BASE_URL}${HEALTH_PATH}`, { mode: 'no-cors', cache: 'no-store' });
    return true;
  } catch {
    return false;
  }
}

/** `/health` answers 200 only after the API finished loading its models. */
async function waitUntilAwake(timeoutMs: number, pollIntervalMs: number): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(deadline - Date.now(), 0));
    try {
      const response = await fetch(`${PUBLIC_API_BASE_URL}${HEALTH_PATH}`, {
        cache: 'no-store',
        signal: controller.signal
      });
      if (response.ok) return true;
    } catch {
      // Still asleep or starting: keep polling until the deadline.
    } finally {
      clearTimeout(timer);
    }
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }
  return false;
}
