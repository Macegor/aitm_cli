/**
 * Модель конфигурации AITM
 */
import { z } from 'zod';
import { StatusSchema, TaskTypeSchema } from './task.js';

/**
 * Схема валидации конфигурации поиска
 */
const SearchConfigSchema = z.object({
  caseSensitive: z.boolean().optional().default(false),
});

/**
 * Схема валидации конфигурации AITM
 */
export const AITMConfigSchema = z.object({
  tasksDir: z.string().optional(),
  defaultStatus: StatusSchema.optional(),
  defaultType: TaskTypeSchema.optional(),
  search: SearchConfigSchema.optional(),
});

/**
 * Тип конфигурации AITM
 */
export type AITMConfig = z.infer<typeof AITMConfigSchema>;

