/**
 * Работа с конфигурацией AITM
 */
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { AITMConfig, AITMConfigSchema } from '../models/config.js';
import { getOrCreateAITMPath, getConfigPath } from '../utils/path-resolver.js';
import { Status, TaskType } from '../models/task.js';

/**
 * Читает конфигурацию из файла
 * @param aitmPath - путь к папке .aitm
 * @returns конфигурация или значения по умолчанию
 */
export async function readConfig(aitmPath?: string): Promise<AITMConfig> {
  const path = aitmPath || (await getOrCreateAITMPath());
  const configPath = getConfigPath(path);

  if (!existsSync(configPath)) {
    // Возвращаем конфигурацию по умолчанию
    return {
      defaultStatus: 'Запланирована' as Status,
      defaultType: 'task' as TaskType,
      search: {
        caseSensitive: false,
      },
    };
  }

  try {
    const content = readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(content);
    const validated = AITMConfigSchema.parse(parsed);
    return validated;
  } catch (error) {
    // Если ошибка парсинга, возвращаем значения по умолчанию
    return {
      defaultStatus: 'Запланирована' as Status,
      defaultType: 'task' as TaskType,
      search: {
        caseSensitive: false,
      },
    };
  }
}

/**
 * Записывает конфигурацию в файл
 * @param config - конфигурация для записи
 * @param aitmPath - путь к папке .aitm
 */
export async function writeConfig(
  config: AITMConfig,
  aitmPath?: string
): Promise<void> {
  const path = aitmPath || (await getOrCreateAITMPath());
  const configPath = getConfigPath(path);

  // Валидация перед записью
  const validated = AITMConfigSchema.parse(config);
  writeFileSync(configPath, JSON.stringify(validated, null, 2), 'utf-8');
}
