import { z } from 'zod';

/** Matches backend CredentialsDto (S-08): email max 255, password 8–72 characters. */
export const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'E-poštni naslov je obvezen.')
    .max(255, 'E-poštni naslov je lahko dolg največ 255 znakov.')
    .email('Vnesite veljaven e-poštni naslov.'),
  password: z
    .string()
    .min(8, 'Geslo mora imeti vsaj 8 znakov.')
    .max(72, 'Geslo ima lahko največ 72 znakov.'),
});

export type CredentialsFormValues = z.infer<typeof credentialsSchema>;
