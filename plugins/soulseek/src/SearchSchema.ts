import { z } from 'zod';

const SearchSchema = z.object({
  id: z.string(),
  isComplete: z.boolean(),
  responseCount: z.number().int().nonnegative().catch(0),
});

export { SearchSchema };
