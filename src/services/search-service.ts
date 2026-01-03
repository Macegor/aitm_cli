/**
 * Сервис полнотекстового поиска
 */
import { Task } from '../models/task.js';
import * as jsonStorage from '../storage/json-storage.js';
import * as tagService from './tag-service.js';
import { AITMConfig } from '../models/config.js';
import * as configStorage from '../storage/config-storage.js';

/**
 * Опции поиска
 */
export interface SearchOptions {
  caseSensitive?: boolean;
  limit?: number;
}

/**
 * Выполняет полнотекстовый поиск по задачам
 * @param aitmPath - путь к папке .aitm
 * @param query - поисковый запрос
 * @param options - опции поиска
 * @returns массив найденных задач
 */
export async function search(
  aitmPath: string,
  query: string,
  options?: SearchOptions
): Promise<Task[]> {
  const config = await configStorage.readConfig(aitmPath);
  const caseSensitive = options?.caseSensitive ?? config.search?.caseSensitive ?? false;
  const limit = options?.limit;

  const taskIds = await jsonStorage.listTaskFiles(aitmPath);
  const results: Task[] = [];

  // Нормализуем запрос для поиска
  const normalizedQuery = caseSensitive ? query : query.toLowerCase();

  for (const taskId of taskIds) {
    const task = await jsonStorage.readTask(aitmPath, taskId);
    if (!task) continue;

    // Поиск по названию
    const titleMatch = caseSensitive
      ? task.title.includes(query)
      : task.title.toLowerCase().includes(normalizedQuery);

    // Поиск по описанию
    const descriptionMatch = caseSensitive
      ? task.description.includes(query)
      : task.description.toLowerCase().includes(normalizedQuery);

    // Поиск по именам тегов
    let tagMatch = false;
    if (task.tagIds.length > 0) {
      const tagNames = await tagService.resolveTagNames(aitmPath, task.tagIds);
      tagMatch = tagNames.some((name) =>
        caseSensitive ? name.includes(query) : name.toLowerCase().includes(normalizedQuery)
      );
    }

    // Поиск по комментариям файлов
    const fileCommentMatch = task.files.some((file) =>
      caseSensitive
        ? file.comment.includes(query)
        : file.comment.toLowerCase().includes(normalizedQuery)
    );

    // Поиск по путям файлов
    const filePathMatch = task.files.some((file) =>
      caseSensitive ? file.path.includes(query) : file.path.toLowerCase().includes(normalizedQuery)
    );

    // Поиск по тексту истории
    const historyTextMatch = task.history.some((entry) =>
      caseSensitive
        ? entry.text.includes(query)
        : entry.text.toLowerCase().includes(normalizedQuery)
    );

    // Поиск по комментариям файлов в истории
    const historyFileCommentMatch = task.history.some((entry) =>
      entry.files.some((file) =>
        caseSensitive
          ? file.comment.includes(query)
          : file.comment.toLowerCase().includes(normalizedQuery)
      )
    );

    // Поиск по путям файлов в истории
    const historyFilePathMatch = task.history.some((entry) =>
      entry.files.some((file) =>
        caseSensitive ? file.path.includes(query) : file.path.toLowerCase().includes(normalizedQuery)
      )
    );

    if (
      titleMatch ||
      descriptionMatch ||
      tagMatch ||
      fileCommentMatch ||
      filePathMatch ||
      historyTextMatch ||
      historyFileCommentMatch ||
      historyFilePathMatch
    ) {
      results.push(task);
      if (limit && results.length >= limit) {
        break;
      }
    }
  }

  return results;
}

