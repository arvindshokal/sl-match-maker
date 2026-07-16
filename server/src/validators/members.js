import { z } from 'zod';

const skillSchema = z.number().int().min(0).max(100);

export const skillsSchema = z.object({
  batting: skillSchema,
  bowling: skillSchema,
});

export const createMemberSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  skills: skillsSchema,
});

export const updateMemberSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').optional(),
  skills: skillsSchema.optional(),
}).refine((data) => data.name !== undefined || data.skills !== undefined, {
  message: 'At least one of name or skills is required',
});
