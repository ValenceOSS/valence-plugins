import { z } from 'zod';

const SearchSchema = z.object({ id: z.string(), isComplete: z.boolean() });

export { SearchSchema };
