/**
 * Модель тега для переиспользования между задачами
 */
import { z } from 'zod';

/**
 * Схема валидации тега
 */
export const TagSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  usageCount: z.number().int().nonnegative(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

/**
 * Тип тега
 */
export type Tag = z.infer<typeof TagSchema>;

/**
 * Схема валидации индекса тегов
 */
export const TagsIndexSchema = z.object({
  tags: z.array(TagSchema),
  lastSync: z.string().datetime(),
});

/**
 * Тип индекса тегов
 */
export type TagsIndex = z.infer<typeof TagsIndexSchema>;

