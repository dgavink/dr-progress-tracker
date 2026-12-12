import { z } from 'zod';
import { OBJECTIVES, STATUSES } from './types.js';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const iso = z.string().max(40);

export const taskSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(200),
  objective: z.enum(OBJECTIVES),
  status: z.enum(STATUSES),
  due: z.union([date, z.literal('')]),
  estHours: z.number().min(0).max(1000),
  spentHours: z.number().min(0).max(1000),
  notes: z.string().max(4000),
  updatedAt: iso,
  doneAt: iso.optional(),
});

export const logSchema = z.object({
  id: z.string().min(1).max(64),
  date,
  text: z.string().min(1).max(4000),
  hours: z.number().min(0).max(24),
  taskId: z.string().max(64).optional(),
});

export const settingsSchema = z.object({
  projectStart: date,
  interimDate: date,
  targetPercent: z.number().min(0).max(100),
});

export const putDataSchema = z
  .object({
    tasks: z.array(taskSchema).max(500).optional(),
    logs: z.array(logSchema).max(2000).optional(),
    settings: settingsSchema.optional(),
  })
  .strict();

export const commentInputSchema = z.object({
  targetType: z.enum(['task', 'log']),
  targetId: z.string().min(1).max(64),
  text: z.string().trim().min(1).max(1000),
});
