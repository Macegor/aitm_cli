/**
 * Сервис для инициализации проекта AITM
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync, unlinkSync } from 'fs';
import { join, resolve } from 'path';
import { getOrCreateAITMPath } from '../utils/path-resolver.js';
import { readConfig, writeConfig } from '../storage/config-storage.js';
import { readIndex, writeIndex } from '../storage/index-storage.js';
import { readTags, writeTags } from '../storage/tag-storage.js';
import { updateRules } from './update-rules-service.js';

/**
 * Интерфейс конфигурации MCP сервера
 */
interface MCPServerConfig {
  command: string;
  env?: {
    TASKS_DIR?: string;
  };
}

/**
 * Интерфейс конфигурации MCP
 */
interface MCPConfig {
  mcpServers?: {
    [key: string]: MCPServerConfig;
  };
}

/**
 * Создает структуру .aitm и базовые файлы
 * @param projectRoot - корневая директория проекта (по умолчанию process.cwd())
 * @returns абсолютный путь к папке .aitm
 * @throws Error если не удалось создать структуру
 */
export async function initAITMStructure(
  projectRoot: string = process.cwd()
): Promise<string> {
  try {
    // Создаем папку .aitm (включая tasks/)
    const aitmPath = await getOrCreateAITMPath(projectRoot);

    // Инициализируем config.json если не существует
    try {
      await readConfig(aitmPath);
    } catch (error) {
      // Если файл не существует, создаем конфигурацию по умолчанию
      await writeConfig(
        {
          defaultStatus: 'Запланирована',
          defaultType: 'task',
          search: {
            caseSensitive: false,
          },
        },
        aitmPath
      );
    }

    // Инициализируем index.json если не существует
    try {
      await readIndex(aitmPath);
    } catch (error) {
      // Если файл не существует, создаем пустой индекс
      await writeIndex(aitmPath, {
        tasks: [],
        lastSync: new Date().toISOString(),
      });
    }

    // Инициализируем tags.json если не существует
    try {
      await readTags(aitmPath);
    } catch (error) {
      // Если файл не существует, создаем пустой индекс тегов
      await writeTags(aitmPath, {
        tags: [],
        lastSync: new Date().toISOString(),
      });
    }

    return aitmPath;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(
        `Ошибка при создании структуры .aitm: ${error.message}`
      );
    }
    throw new Error(
      `Неизвестная ошибка при создании структуры .aitm: ${String(error)}`
    );
  }
}

/**
 * Инициализирует или обновляет конфигурацию MCP в .cursor/mcp.json
 * @param projectRoot - корневая директория проекта (по умолчанию process.cwd())
 * @param aitmPath - абсолютный путь к папке .aitm
 * @throws Error если не удалось обновить конфигурацию MCP
 */
export function initMCPConfig(
  projectRoot: string = process.cwd(),
  aitmPath: string
): void {
  try {
    const mcpConfigPath = join(projectRoot, '.cursor', 'mcp.json');
    const resolvedProjectRoot = resolve(projectRoot);
    const resolvedAitmPath = resolve(aitmPath);

    let mcpConfig: MCPConfig = {};

    // Читаем существующий файл если есть
    if (existsSync(mcpConfigPath)) {
      try {
        const content = readFileSync(mcpConfigPath, 'utf-8');
        mcpConfig = JSON.parse(content) as MCPConfig;
      } catch (error) {
        throw new Error(
          `Не удалось прочитать файл ${mcpConfigPath}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }

    // Инициализируем mcpServers если не существует
    if (!mcpConfig.mcpServers) {
      mcpConfig.mcpServers = {};
    }

    // Добавляем или обновляем конфигурацию aitm
    mcpConfig.mcpServers['aitm'] = {
      command: 'aitm-mcp',
      env: {
        TASKS_DIR: resolvedAitmPath,
      },
    };

    // Создаем директорию .cursor если не существует
    const cursorDir = join(projectRoot, '.cursor');
    try {
      if (!existsSync(cursorDir)) {
        mkdirSync(cursorDir, { recursive: true });
      }
    } catch (error) {
      throw new Error(
        `Не удалось создать директорию ${cursorDir}. Проверьте права на запись: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    // Записываем обновленную конфигурацию
    try {
      writeFileSync(
        mcpConfigPath,
        JSON.stringify(mcpConfig, null, 2),
        'utf-8'
      );
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'EACCES') {
        throw new Error(
          `Нет прав на запись в файл ${mcpConfigPath}. Проверьте права доступа.`
        );
      }
      throw new Error(
        `Не удалось записать файл ${mcpConfigPath}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error(
      `Неизвестная ошибка при инициализации MCP конфигурации: ${String(error)}`
    );
  }
}

/**
 * Выполняет полную инициализацию проекта AITM
 * @param projectRoot - корневая директория проекта (по умолчанию process.cwd())
 * @throws Error если не удалось инициализировать проект
 */
export async function init(projectRoot: string = process.cwd()): Promise<void> {
  try {
    // Шаг 1: Создаем структуру .aitm
    const aitmPath = await initAITMStructure(projectRoot);

    // Шаг 2: Инициализируем MCP конфигурацию
    initMCPConfig(projectRoot, aitmPath);

    // Шаг 3: Выполняем обновление правил (аналогично команде updaterules)
    updateRules(projectRoot);

    // Шаг 4: Удаляем устаревший architect.md если он существует
    const architectPath = join(projectRoot, '.cursor', 'commands', 'architect.md');
    if (existsSync(architectPath)) {
      try {
        unlinkSync(architectPath);
      } catch (error) {
        throw new Error(
          `Не удалось удалить файл ${architectPath}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error(
      `Неизвестная ошибка при инициализации проекта: ${String(error)}`
    );
  }
}



