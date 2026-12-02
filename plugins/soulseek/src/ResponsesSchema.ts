import { z } from 'zod';

const ResponsesSchema = z.array(
  z.object({
    username: z.string(),
    hasFreeUploadSlot: z.boolean().default(false),
    queueLength: z.number().default(0),
    uploadSpeed: z.number().default(0),
    files: z
      .array(
        z.object({
          filename: z.string(),
          size: z.number().int().nonnegative(),
          extension: z.string().nullish(),
          bitRate: z.number().nullish(),
          bitDepth: z.number().nullish(),
          isVariableBitRate: z.boolean().nullish(),
          isLocked: z.boolean().nullish(),
        }),
      )
      .default([]),
  }),
);

type SlskdResponse = z.infer<typeof ResponsesSchema>[number];

export type { SlskdResponse };

export { ResponsesSchema };
