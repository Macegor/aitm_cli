/**
 * Модель индекса задач для быстрого поиска
 */
import { z } from 'zod';
import { TaskTypeSchema, StatusSchema } from './task.js';

/**
 * Схема валидации записи индекса
 */
export const TaskIndexEntrySchema = z.object({
  id: z.number().int().positive(),
  type: TaskTypeSchema,
  status: StatusSchema,
  title: z.string().min(1).max(200),
  tagIds: z.array(z.number().int().positive()), // массив ID тегов для быстрого поиска
});

/**
 * Тип записи индекса
 */
export type TaskIndexEntry = z.infer<typeof TaskIndexEntrySchema>;

/**
 * Схема валидации индекса задач
 */
export const TaskIndexSchema = z.object({
  tasks: z.array(TaskIndexEntrySchema),
  lastSync: z.string().datetime(),
});

/**
 * Тип индекса задач
 */
export type TaskIndex = z.infer<typeof TaskIndexSchema>;

