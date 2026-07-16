import { z } from 'zod';
import { MATCH_STATUSES } from '../models/Match.js';

const objectIdString = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const createMatchSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  matchDate: z.coerce.date({ required_error: 'Match date is required' }),
});

export const updateMatchSchema = z
  .object({
    title: z.string().trim().min(1).optional(),
    matchDate: z.coerce.date().optional(),
    status: z.enum(MATCH_STATUSES).optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.matchDate !== undefined ||
      data.status !== undefined,
    { message: 'At least one field is required' }
  );

export const selectionSchema = z.object({
  selectedMemberIds: z.array(objectIdString),
});

export const generateTeamsSchema = z.object({
  selectedMemberIds: z.array(objectIdString).optional(),
});

export const manualTeamsSchema = z.object({
  teamA: z.array(objectIdString).min(1, 'Team A needs at least one player'),
  teamB: z.array(objectIdString).min(1, 'Team B needs at least one player'),
  selectedMemberIds: z.array(objectIdString).optional(),
});

export const swapSchema = z.object({
  memberOutId: objectIdString,
  memberInId: objectIdString,
  otherTeamId: objectIdString,
});

export const captainSchema = z.object({
  memberId: objectIdString,
});
