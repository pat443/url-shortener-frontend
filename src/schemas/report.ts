import { z } from 'zod';

/** Matches backend CreateReportDto: trimmed reason 5–1000 characters. */
export const createReportSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, 'Razlog mora imeti vsaj 5 znakov.')
    .max(1000, 'Razlog ima lahko največ 1000 znakov.'),
});

export type CreateReportFormValues = z.infer<typeof createReportSchema>;
