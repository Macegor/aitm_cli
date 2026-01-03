/**
 * Сервис для работы с задачами
 */
import { Task, TaskType, Status } from '../models/task.js';
import * as jsonStorage from '../storage/json-storage.js';
import * as indexStorage from '../storage/index-storage.js';
import * as tagStorage from '../storage/tag-storage.js';
import * as tagService from './tag-service.js';
import { generateTaskId } from '../utils/id-generator.js';

/**
 * Фильтры для списка задач
 */
export interface TaskFilters {
  type?: TaskType;
  status?: Status;
  tagIds?: number[];
}

/**
 * Создает новую задачу
 * @param aitmPath - путь к папке .aitm
 * @param data - данные задачи
 * @returns созданная задача
 */
export async function createTask(
  aitmPath: string,
  data: Partial<Omit<Task, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<Task> {
  const taskIds = await jsonStorage.listTaskFiles(aitmPath);
  const newId = generateTaskId(taskIds);

  // Обрабатываем теги: находим или создаем
  let tagIds: number[] = [];
  if (data.tagIds && data.tagIds.length > 0) {
    // Если переданы ID тегов, проверяем их существование и увеличиваем счетчики
    for (const tagId of data.tagIds) {
      const tag = await tagStorage.getTag(aitmPath, tagId);
      if (tag) {
        await tagStorage.incrementTagUsage(aitmPath, tagId);
        tagIds.push(tagId);
      }
    }
  }

  const now = new Date().toISOString();
  const task: Task = {
    id: newId,
    type: data.type || 'task',
    title: data.title || '',
    description: data.description || '',
    status: data.status || 'Запланирована',
    tagIds,
    subtasks: data.subtasks || [],
    history: data.history || [],
    files: data.files || [],
    createdAt: now,
    updatedAt: now,
  };

  await jsonStorage.writeTask(aitmPath, task);
  await indexStorage.updateIndexEntry(aitmPath, task);

  return task;
}

/**
 * Обновляет задачу
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи
 * @param updates - обновления
 * @returns обновленная задача
 */
export async function updateTask(
  aitmPath: string,
  taskId: number,
  updates: Partial<Omit<Task, 'id' | 'createdAt'>> & { updatedAt?: string }
): Promise<Task> {
  const existingTask = await jsonStorage.readTask(aitmPath, taskId);
  if (!existingTask) {
    throw new Error(`Задача с ID ${taskId} не найдена`);
  }

  // Обрабатываем изменения тегов
  let newTagIds = updates.tagIds !== undefined ? updates.tagIds : existingTask.tagIds;
  
  // Уменьшаем счетчики для старых тегов, которых больше нет
  const oldTagIds = new Set(existingTask.tagIds);
  const newTagIdsSet = new Set(newTagIds);
  
  for (const oldTagId of oldTagIds) {
    if (!newTagIdsSet.has(oldTagId)) {
      await tagStorage.decrementTagUsage(aitmPath, oldTagId);
    }
  }

  // Увеличиваем счетчики для новых тегов
  for (const newTagId of newTagIds) {
    if (!oldTagIds.has(newTagId)) {
      await tagStorage.incrementTagUsage(aitmPath, newTagId);
    }
  }

  const updatedTask: Task = {
    ...existingTask,
    ...updates,
    tagIds: newTagIds,
    updatedAt: updates.updatedAt || new Date().toISOString(),
  };

  await jsonStorage.writeTask(aitmPath, updatedTask);
  await indexStorage.updateIndexEntry(aitmPath, updatedTask);

  return updatedTask;
}

/**
 * Получает задачу по ID
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи
 * @returns задача или null
 */
export async function getTask(
  aitmPath: string,
  taskId: number
): Promise<Task | null> {
  return await jsonStorage.readTask(aitmPath, taskId);
}

/**
 * Удаляет задачу
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи
 */
export async function deleteTask(aitmPath: string, taskId: number): Promise<void> {
  const task = await jsonStorage.readTask(aitmPath, taskId);
  if (!task) {
    throw new Error(`Задача с ID ${taskId} не найдена`);
  }

  // Уменьшаем счетчики использования тегов
  for (const tagId of task.tagIds) {
    await tagStorage.decrementTagUsage(aitmPath, tagId);
  }

  // Удаляем файл задачи
  await jsonStorage.deleteTask(aitmPath, taskId);
  
  // Удаляем из индекса
  await indexStorage.removeIndexEntry(aitmPath, taskId);
}

/**
 * Получает список задач с фильтрами
 * @param aitmPath - путь к папке .aitm
 * @param filters - фильтры
 * @returns массив задач
 */
export async function listTasks(
  aitmPath: string,
  filters?: TaskFilters
): Promise<Task[]> {
  const taskIds = await jsonStorage.listTaskFiles(aitmPath);
  const tasks: Task[] = [];

  for (const taskId of taskIds) {
    const task = await jsonStorage.readTask(aitmPath, taskId);
    if (!task) continue;

    // Применяем фильтры
    if (filters) {
      if (filters.type && task.type !== filters.type) {
        continue;
      }
      if (filters.status && task.status !== filters.status) {
        continue;
      }
      if (filters.tagIds && filters.tagIds.length > 0) {
        const hasMatchingTag = task.tagIds.some((id) => filters.tagIds!.includes(id));
        if (!hasMatchingTag) {
          continue;
        }
      }
    }

    tasks.push(task);
  }

  return tasks;
}

/**
 * Получает задачи по тегу
 * @param aitmPath - путь к папке .aitm
 * @param tagId - ID тега
 * @returns массив задач
 */
export async function getTasksByTag(
  aitmPath: string,
  tagId: number
): Promise<Task[]> {
  return await listTasks(aitmPath, { tagIds: [tagId] });
}

