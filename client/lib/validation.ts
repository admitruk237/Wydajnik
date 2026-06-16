import { z } from 'zod';

/**
 * A required numeric field for zod v4.
 *
 * - Empty string / null / undefined  -> "required" error
 * - Non-numeric string (e.g. "abc")  -> "number" error
 * - Valid numeric string (e.g. "5")  -> parsed to number
 *
 * The form field holds a raw string; the schema preprocess converts on submit.
 * This prevents the Number('') = 0 bug where clearing an input resets to 0.
 *
 * Usage:
 *   requiredNumber({ required: tv('required'), number: tv('number') })
 *     .pipe(z.number().min(0, tv('nonNegative')))
 */
export const requiredNumber = (msg: { required: string; number: string }) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : v),
    z
      .custom<unknown>((v) => v !== undefined, { message: msg.required })
      .transform((v) => {
        const n = Number(v);
        return n;
      })
      .refine((n) => !isNaN(n), { message: msg.number }),
  );

/**
 * An optional numeric field for zod v4.
 *
 * - Empty string / null / undefined  -> undefined (valid, no error)
 * - Non-numeric string               -> "number" error
 * - Valid numeric string              -> parsed to number
 *
 * Usage:
 *   optionalNumber({ number: tv('number') })
 */
export const optionalNumber = (msg: { number: string }) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : v),
    z.union([
      z.undefined(),
      z
        .unknown()
        .transform((v) => Number(v))
        .refine((n) => !isNaN(n), { message: msg.number }),
    ]),
  );
