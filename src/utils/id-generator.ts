/**
 * Генератор числовых ID для задач и тегов
 */

/**
 * Генерирует следующий доступный числовой ID на основе существующих ID
 * @param existingIds - массив существующих ID
 * @returns следующий доступный ID
 */
export function generateNextId(existingIds: number[]): number {
  if (existingIds.length === 0) {
    return 1;
  }

  const maxId = Math.max(...existingIds);
  return maxId + 1;
}

/**
 * Генерирует следующий доступный ID для задач
 * @param taskIds - массив ID задач
 * @returns следующий доступный ID задачи
 */
export function generateTaskId(taskIds: number[]): number {
  return generateNextId(taskIds);
}

/**
 * Генерирует следующий доступный ID для тегов
 * @param tagIds - массив ID тегов
 * @returns следующий доступный ID тега
 */
export function generateTagId(tagIds: number[]): number {
  return generateNextId(tagIds);
}

