import { z } from 'zod';

export const SportIdSchema = z.enum([
  'football',
  'basketball',
  'tennis',
  'cricket',
  'rugby',
  'american-football',
]);

export const MatchStatusFilterSchema = z.enum([
  'all',
  'live',
  'upcoming',
  'completed',
  'disrupted',
]);

export const SafeIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-zA-Z0-9_-]+$/, 'Identifier contains invalid characters');

export const DateParamSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .optional();

export const MatchesQuerySchema = z.object({
  sport: SportIdSchema.optional(),
  competitionId: SafeIdSchema.optional(),
  status: MatchStatusFilterSchema.optional(),
  date: DateParamSchema,
  teamId: SafeIdSchema.optional(),
  q: z.string().trim().max(80).optional(),
});

export const StandingsQuerySchema = z.object({
  competitionId: SafeIdSchema.optional(),
  season: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9/-]{2,16}$/)
    .optional(),
});

export const NewsQuerySchema = z.object({
  sport: SportIdSchema.optional(),
  competitionId: SafeIdSchema.optional(),
  teamId: SafeIdSchema.optional(),
});

export const SearchQuerySchema = z.object({
  q: z.string().trim().min(1).max(80),
});
