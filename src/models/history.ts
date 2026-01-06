/**
 * Модели для истории изменений и файлов
 */
import { z } from 'zod';

/**
 * Схема валидации ссылки на файл
 */
export const FileReferenceSchema = z.object({
  path: z.string().min(1), // относительный путь
  comment: z.string().max(1000),
});

/**
 * Тип ссылки на файл
 */
export type FileReference = z.infer<typeof FileReferenceSchema>;

/**
 * Схема валидации записи истории
 */
export const HistoryEntrySchema = z.object({
  text: z.string().min(1),
  tagIds: z.array(z.number().int().positive()), // массив ID тегов
  files: z.array(FileReferenceSchema),
  timestamp: z.string().datetime(), // ISO 8601
  agentType: z.enum(['manager', 'architect', 'developer', 'reviewer']).default('manager'), // тип агента, создавшего запись (по умолчанию 'manager' для обратной совместимости)
});

/**
 * Тип записи истории
 */
export type HistoryEntry = z.infer<typeof HistoryEntrySchema>;

