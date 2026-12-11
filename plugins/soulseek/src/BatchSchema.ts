import { z } from 'zod';

const BatchSchema = z.object({
  id: z.string(),
  username: z.string(),
  transfers: z
    .array(
      z.object({
        id: z.string(),
        filename: z.string().default(''),
        state: z.string(),
        size: z.number().nonnegative(),
        bytesTransferred: z.number().nonnegative().default(0),
        averageSpeed: z.number().nonnegative().default(0),
        exception: z.string().nullish(),
        placeInQueue: z.number().int().nullish(),
      }),
    )
    .nullish()
    .transform((transfers) => transfers ?? []),
});

type Batch = z.infer<typeof BatchSchema>;

export type { Batch };

export { BatchSchema };
