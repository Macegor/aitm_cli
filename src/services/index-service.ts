/**
 * Сервис для работы с индексом задач
 */
import * as indexStorage from '../storage/index-storage.js';
import * as jsonStorage from '../storage/json-storage.js';
import { Task } from '../models/task.js';

/**
 * Синхронизирует индекс со всеми файлами задач
 * @param aitmPath - путь к папке .aitm
 */
export async function syncIndex(aitmPath: string): Promise<void> {
  const taskIds = await jsonStorage.listTaskFiles(aitmPath);
  const index = await indexStorage.readIndex(aitmPath);

  // Обновляем индекс для всех существующих задач
  for (const taskId of taskIds) {
    const task = await jsonStorage.readTask(aitmPath, taskId);
    if (task) {
      await indexStorage.updateIndexEntry(aitmPath, task);
    }
  }

  // Удаляем из индекса задачи, которых нет в файлах
  const existingIds = new Set(taskIds);
  index.tasks = index.tasks.filter((entry) => existingIds.has(entry.id));
  index.lastSync = new Date().toISOString();
  await indexStorage.writeIndex(aitmPath, index);
}

/**
 * Пересобирает индекс из всех файлов задач
 * @param aitmPath - путь к папке .aitm
 */
export async function rebuildIndex(aitmPath: string): Promise<void> {
  const taskIds = await jsonStorage.listTaskFiles(aitmPath);
  const index = await indexStorage.readIndex(aitmPath);

  // Очищаем индекс
  index.tasks = [];

  // Пересобираем из всех файлов
  for (const taskId of taskIds) {
    const task = await jsonStorage.readTask(aitmPath, taskId);
    if (task) {
      await indexStorage.updateIndexEntry(aitmPath, task);
    }
  }
}

/**
 * Проверяет целостность индекса
 * @param aitmPath - путь к папке .aitm
 * @returns true если индекс корректен, false если есть расхождения
 */
export async function validateIndex(aitmPath: string): Promise<boolean> {
  const taskIds = await jsonStorage.listTaskFiles(aitmPath);
  const index = await indexStorage.readIndex(aitmPath);

  const fileIds = new Set(taskIds);
  const indexIds = new Set(index.tasks.map((t) => t.id));

  // Проверяем, что все файлы есть в индексе
  for (const fileId of fileIds) {
    if (!indexIds.has(fileId)) {
      return false;
    }
  }

  // Проверяем, что все записи индекса соответствуют файлам
  for (const entry of index.tasks) {
    if (!fileIds.has(entry.id)) {
      return false;
    }

    // Проверяем, что данные в индексе соответствуют файлу
    const task = await jsonStorage.readTask(aitmPath, entry.id);
    if (!task) {
      return false;
    }

    if (
      task.type !== entry.type ||
      task.status !== entry.status ||
      task.title !== entry.title
    ) {
      return false;
    }
  }

  return true;
}

