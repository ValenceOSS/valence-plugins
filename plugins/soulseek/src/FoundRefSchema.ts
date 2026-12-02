import { z } from 'zod';

const FoundRefSchema = z.object({
  u: z.string().min(1),
  d: z.string(),
  f: z.array(z.tuple([z.string().min(1), z.number().int().nonnegative()])).min(1),
});

type FoundRef = z.infer<typeof FoundRefSchema>;

export type { FoundRef };

export { FoundRefSchema };
