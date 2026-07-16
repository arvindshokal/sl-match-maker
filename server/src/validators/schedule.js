import { z } from 'zod';

export const upsertScheduleSchema = z.object({
  enabled: z.boolean(),
  dayOfWeek: z.number().int().min(0).max(6),
  hour: z.number().int().min(0).max(23),
  minute: z.number().int().min(0).max(59),
  title: z.string().trim().min(1).max(80).optional(),
  timezone: z.string().trim().min(1).optional(),
});
