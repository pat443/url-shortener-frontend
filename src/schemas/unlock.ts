import { z } from 'zod';

/** Matches backend UnlockLinkDto: password 1–72 characters, not trimmed. */
export const unlockLinkSchema = z.object({
  password: z
    .string()
    .min(1, 'Geslo je obvezno.')
    .max(72, 'Geslo je lahko dolgo največ 72 znakov.'),
});

export type UnlockLinkFormValues = z.infer<typeof unlockLinkSchema>;
