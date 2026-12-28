/** Review-only single-process limits; durable multi-instance storage remains a release gate. */
export const PYQ_MAX_FILES = 5;
export const PYQ_MAX_OWNER_BYTES = 8 * 1024 * 1024;
export const PYQ_MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const PYQ_MAX_JOBS_PER_OWNER = 2;
export const PYQ_MAX_OWNERS = 8;
export const PYQ_JOB_TTL_MS = 60 * 60 * 1000;
export const PYQ_MAX_ANSWERS_PER_REQUEST = 5;
export const PYQ_MAX_QUESTIONS = 200;
export function validPyqUserId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
