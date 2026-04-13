import { z } from 'zod';

export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  allowed_origins: z.array(z.string()).default([]),
});
export type Project = z.infer<typeof ProjectSchema>;

export const ProjectEnvelopeSchema = z.object({ data: ProjectSchema });

export const SessionSchema = z.object({
  id: z.string(),
  project_id: z.string(),
  browser_info: z.unknown(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Session = z.infer<typeof SessionSchema>;

export const EventSchema = z.object({
  event_id: z.string(),
  timestamp: z.number(),
  event_type: z.string(),
  payload: z.unknown(),
});
export type TelemetryEvent = z.infer<typeof EventSchema>;

function wrapList<T extends z.ZodTypeAny>(schema: T) {
  return z.object({ data: z.array(schema) });
}

export const ProjectListSchema = wrapList(ProjectSchema);
export const SessionListSchema = wrapList(SessionSchema);
export const EventListSchema = wrapList(EventSchema);
