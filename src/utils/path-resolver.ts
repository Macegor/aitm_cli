/**
 * Утилиты для поиска и работы с путями .aitm
 */
import { existsSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

/**
 * Находит папку .aitm в проекте, начиная с текущей директории и поднимаясь вверх
 * @param startPath - начальный путь для поиска (по умолчанию process.cwd())
 * @returns абсолютный путь к папке .aitm или null если не найдена
 */
export async function findAITMPath(startPath?: string): Promise<string | null> {
  const start = startPath || process.cwd();
  let currentPath = resolve(start);

  while (currentPath !== dirname(currentPath)) {
    const aitmPath = join(currentPath, '.aitm');
    if (existsSync(aitmPath)) {
      return aitmPath;
    }
    currentPath = dirname(currentPath);
  }

  return null;
}

/**
 * Получает или создает папку .aitm в проекте
 * @param projectRoot - корневая директория проекта (по умолчанию process.cwd())
 * @returns абсолютный путь к папке .aitm
 */
export async function getOrCreateAITMPath(projectRoot?: string): Promise<string> {
  const root = projectRoot || process.cwd();
  const aitmPath = join(resolve(root), '.aitm');

  if (!existsSync(aitmPath)) {
    mkdirSync(aitmPath, { recursive: true });
    // Создаем папку tasks
    mkdirSync(join(aitmPath, 'tasks'), { recursive: true });
  }

  return aitmPath;
}

/**
 * Получает путь к файлу конфигурации
 * @param aitmPath - путь к папке .aitm
 * @returns путь к config.json
 */
export function getConfigPath(aitmPath: string): string {
  return join(aitmPath, 'config.json');
}

/**
 * Получает путь к файлу индекса задач
 * @param aitmPath - путь к папке .aitm
 * @returns путь к index.json
 */
export function getIndexPath(aitmPath: string): string {
  return join(aitmPath, 'index.json');
}

/**
 * Получает путь к файлу тегов
 * @param aitmPath - путь к папке .aitm
 * @returns путь к tags.json
 */
export function getTagsPath(aitmPath: string): string {
  return join(aitmPath, 'tags.json');
}

/**
 * Получает путь к файлу задачи
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи
 * @returns путь к файлу задачи
 */
export function getTaskPath(aitmPath: string, taskId: number): string {
  return join(aitmPath, 'tasks', `${taskId}.json`);
}

/**
 * Получает абсолютный путь к папке prompts/ пакета
 * Использует fileURLToPath(import.meta.url) для определения местоположения текущего модуля
 * и dirname для получения корня пакета
 * @returns абсолютный путь к папке prompts/ пакета
 */
export function getPackagePromptsPath(): string {
  const currentFile = fileURLToPath(import.meta.url);
  const currentDir = dirname(currentFile);
  // Определяем корень пакета (на уровень выше от src/utils)
  const packageRoot = dirname(dirname(currentDir));
  return join(packageRoot, 'prompts');
}

