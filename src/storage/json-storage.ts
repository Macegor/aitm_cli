/**
 * Работа с JSON файлами задач
 */
import { existsSync, readFileSync, writeFileSync, unlinkSync, readdirSync } from 'fs';
import { Task, TaskSchema } from '../models/task.js';
import { getTaskPath } from '../utils/path-resolver.js';

/**
 * Читает задачу из файла
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи
 * @returns задача или null если не найдена
 */
export async function readTask(
  aitmPath: string,
  taskId: number
): Promise<Task | null> {
  const taskPath = getTaskPath(aitmPath, taskId);

  if (!existsSync(taskPath)) {
    return null;
  }

  try {
    const content = readFileSync(taskPath, 'utf-8');
    const parsed = JSON.parse(content);
    const validated = TaskSchema.parse(parsed);
    return validated;
  } catch (error) {
    throw new Error(`Ошибка чтения задачи ${taskId}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Записывает задачу в файл
 * @param aitmPath - путь к папке .aitm
 * @param task - задача для записи
 */
export async function writeTask(aitmPath: string, task: Task): Promise<void> {
  const taskPath = getTaskPath(aitmPath, task.id);

  // Валидация перед записью
  const validated = TaskSchema.parse(task);
  writeFileSync(taskPath, JSON.stringify(validated, null, 2), 'utf-8');
}

/**
 * Удаляет файл задачи
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи
 */
export async function deleteTask(aitmPath: string, taskId: number): Promise<void> {
  const taskPath = getTaskPath(aitmPath, taskId);

  if (existsSync(taskPath)) {
    unlinkSync(taskPath);
  }
}

/**
 * Получает список всех ID задач из папки tasks
 * @param aitmPath - путь к папке .aitm
 * @returns массив ID задач
 */
export async function listTaskFiles(aitmPath: string): Promise<number[]> {
  const tasksDir = `${aitmPath}/tasks`;

  if (!existsSync(tasksDir)) {
    return [];
  }

  try {
    const files = readdirSync(tasksDir);
    const taskIds = files
      .filter((file) => file.endsWith('.json'))
      .map((file) => {
        const id = parseInt(file.replace('.json', ''), 10);
        return isNaN(id) ? null : id;
      })
      .filter((id): id is number => id !== null)
      .sort((a, b) => a - b);

    return taskIds;
  } catch (error) {
    throw new Error(`Ошибка чтения списка задач: ${error instanceof Error ? error.message : String(error)}`);
  }
}

