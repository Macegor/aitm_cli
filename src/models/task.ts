/**
 * Модели задач
 */
import { z } from 'zod';
import { HistoryEntrySchema, FileReferenceSchema } from './history.js';

/**
 * Тип задачи
 */
export const TaskTypeSchema = z.enum(['epic', 'task', 'bug']);
export type TaskType = z.infer<typeof TaskTypeSchema>;

/**
 * Статус задачи
 */
export const StatusSchema = z.enum([
  'Запланирована',
  'В работе',
  'Ревью',
  'Проверка',
  'Ожидает',
  'Завершена',
  'Отменена',
]);
export type Status = z.infer<typeof StatusSchema>;

/**
 * Схема валидации подзадачи
 */
export const SubtaskSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1).max(200),
});

/**
 * Тип подзадачи
 */
export type Subtask = z.infer<typeof SubtaskSchema>;

/**
 * Схема валидации задачи
 */
export const TaskSchema = z.object({
  id: z.number().int().positive(),
  type: TaskTypeSchema,
  title: z.string().min(1).max(200),
  description: z.string().max(5000),
  status: StatusSchema,
  priority: z.number().int().min(1).max(4).default(4), // 1 - самый важный, 4 - самый не нужный
  parentTaskId: z.number().int().positive().optional(), // ID родительской задачи для подзадач
  tagIds: z.array(z.number().int().positive()), // массив ID тегов
  subtasks: z.array(SubtaskSchema),
  history: z.array(HistoryEntrySchema),
  files: z.array(FileReferenceSchema),
  currentPlan: z.string().optional(), // текущий план реализации (заполняет архитектор)
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

/**
 * Тип задачи
 */
export type Task = z.infer<typeof TaskSchema>;

