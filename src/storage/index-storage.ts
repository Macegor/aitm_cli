/**
 * Работа с индексом задач
 */
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { TaskIndex, TaskIndexSchema, TaskIndexEntry } from '../models/index.js';
import { Task } from '../models/task.js';
import { getIndexPath } from '../utils/path-resolver.js';

/**
 * Читает индекс из файла
 * @param aitmPath - путь к папке .aitm
 * @returns индекс или пустой индекс если файл не существует
 */
export async function readIndex(aitmPath: string): Promise<TaskIndex> {
  const indexPath = getIndexPath(aitmPath);

  if (!existsSync(indexPath)) {
    return {
      tasks: [],
      lastSync: new Date().toISOString(),
    };
  }

  try {
    const content = readFileSync(indexPath, 'utf-8');
    const parsed = JSON.parse(content);
    const validated = TaskIndexSchema.parse(parsed);
    return validated;
  } catch (error) {
    // Если ошибка парсинга, возвращаем пустой индекс
    return {
      tasks: [],
      lastSync: new Date().toISOString(),
    };
  }
}

/**
 * Записывает индекс в файл
 * @param aitmPath - путь к папке .aitm
 * @param index - индекс для записи
 */
export async function writeIndex(aitmPath: string, index: TaskIndex): Promise<void> {
  const indexPath = getIndexPath(aitmPath);

  // Валидация перед записью
  const validated = TaskIndexSchema.parse(index);
  writeFileSync(indexPath, JSON.stringify(validated, null, 2), 'utf-8');
}

/**
 * Обновляет запись в индексе на основе задачи
 * @param aitmPath - путь к папке .aitm
 * @param task - задача для обновления индекса
 */
export async function updateIndexEntry(
  aitmPath: string,
  task: Task
): Promise<void> {
  const index = await readIndex(aitmPath);

  const entry: TaskIndexEntry = {
    id: task.id,
    type: task.type,
    status: task.status,
    title: task.title,
    tagIds: task.tagIds,
  };

  const existingIndex = index.tasks.findIndex((t) => t.id === task.id);
  if (existingIndex >= 0) {
    index.tasks[existingIndex] = entry;
  } else {
    index.tasks.push(entry);
  }

  index.lastSync = new Date().toISOString();
  await writeIndex(aitmPath, index);
}

/**
 * Удаляет запись из индекса
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи для удаления
 */
export async function removeIndexEntry(
  aitmPath: string,
  taskId: number
): Promise<void> {
  const index = await readIndex(aitmPath);
  index.tasks = index.tasks.filter((t) => t.id !== taskId);
  index.lastSync = new Date().toISOString();
  await writeIndex(aitmPath, index);
}

