/**
 * MCP инструменты для работы с историей задач
 */
import { Tool } from '@modelcontextprotocol/sdk/types.js';
import * as taskService from '../services/task-service.js';
import { HistoryEntry, FileReference } from '../models/history.js';
import { getOrCreateAITMPath } from '../utils/path-resolver.js';
import * as tagService from '../services/tag-service.js';

/**
 * Получает путь к .aitm папке
 */
async function getAITMPath(): Promise<string> {
  return await getOrCreateAITMPath();
}

/**
 * Инструмент добавления записи в историю
 */
export const addHistoryEntryTool: Tool = {
  name: 'add_history_entry',
  description: 'Добавляет запись в историю задачи',
  inputSchema: {
    type: 'object',
    properties: {
      taskId: {
        type: 'number',
        description: 'ID задачи',
      },
      text: {
        type: 'string',
        description: 'Текст записи истории',
      },
      agentType: {
        type: 'string',
        enum: ['manager', 'architect', 'developer', 'reviewer'],
        description: 'Тип агента, создавшего запись',
      },
      tagNames: {
        type: 'array',
        items: { type: 'string' },
        description: 'Массив имен тегов для записи истории',
      },
      files: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            path: { type: 'string' },
            comment: { type: 'string' },
          },
          required: ['path', 'comment'],
        },
        description: 'Массив файлов',
      },
    },
    required: ['taskId', 'text'],
  },
};

/**
 * Инструмент получения истории задачи
 */
export const getTaskHistoryTool: Tool = {
  name: 'get_task_history',
  description: 'Получает историю задачи',
  inputSchema: {
    type: 'object',
    properties: {
      taskId: {
        type: 'number',
        description: 'ID задачи',
      },
    },
    required: ['taskId'],
  },
};

/**
 * Инструмент обновления записи истории
 */
export const updateHistoryEntryTool: Tool = {
  name: 'update_history_entry',
  description: 'Обновляет запись в истории задачи',
  inputSchema: {
    type: 'object',
    properties: {
      taskId: {
        type: 'number',
        description: 'ID задачи',
      },
      entryIndex: {
        type: 'number',
        description: 'Индекс записи в массиве history',
      },
      text: {
        type: 'string',
        description: 'Новый текст записи',
      },
      agentType: {
        type: 'string',
        enum: ['manager', 'architect', 'developer', 'reviewer'],
        description: 'Тип агента, создавшего запись',
      },
      tagNames: {
        type: 'array',
        items: { type: 'string' },
        description: 'Новый массив имен тегов',
      },
      files: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            path: { type: 'string' },
            comment: { type: 'string' },
          },
          required: ['path', 'comment'],
        },
        description: 'Новый массив файлов',
      },
    },
    required: ['taskId', 'entryIndex'],
  },
};

/**
 * Обработчик инструментов истории
 */
export async function handleHistoryTool(
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  const aitmPath = await getAITMPath();

  switch (name) {
    case 'add_history_entry': {
      const { taskId, text, agentType, tagNames, files } = args as {
        taskId: number;
        text: string;
        agentType?: 'manager' | 'architect' | 'developer' | 'reviewer';
        tagNames?: string[];
        files?: Array<{ path: string; comment: string }>;
      };

      const task = await taskService.getTask(aitmPath, taskId);
      if (!task) {
        throw new Error(`Задача с ID ${taskId} не найдена`);
      }

      // Находим или создаем теги
      let tagIds: number[] = [];
      if (tagNames && tagNames.length > 0) {
        tagIds = await tagService.findOrCreateTags(aitmPath, tagNames);
      }

      const historyEntry: HistoryEntry = {
        text,
        tagIds,
        files: (files || []) as FileReference[],
        timestamp: new Date().toISOString(),
        agentType,
      };

      const updatedTask = await taskService.updateTask(aitmPath, taskId, {
        history: [...task.history, historyEntry],
      });

      return updatedTask;
    }

    case 'get_task_history': {
      const { taskId } = args as { taskId: number };
      const task = await taskService.getTask(aitmPath, taskId);
      if (!task) {
        throw new Error(`Задача с ID ${taskId} не найдена`);
      }

      // Разрешаем имена тегов для каждой записи истории
      const historyWithTagNames = await Promise.all(
        task.history.map(async (entry) => {
          const tagNames = await tagService.resolveTagNames(aitmPath, entry.tagIds);
          return {
            ...entry,
            tagNames,
          };
        })
      );

      return historyWithTagNames;
    }

    case 'update_history_entry': {
      const { taskId, entryIndex, text, agentType, tagNames, files } = args as {
        taskId: number;
        entryIndex: number;
        text?: string;
        agentType?: 'manager' | 'architect' | 'developer' | 'reviewer';
        tagNames?: string[];
        files?: Array<{ path: string; comment: string }>;
      };

      const task = await taskService.getTask(aitmPath, taskId);
      if (!task) {
        throw new Error(`Задача с ID ${taskId} не найдена`);
      }

      if (entryIndex < 0 || entryIndex >= task.history.length) {
        throw new Error(`Индекс записи истории ${entryIndex} вне диапазона`);
      }

      const entry = task.history[entryIndex];
      let tagIds = entry.tagIds;

      if (tagNames !== undefined) {
        tagIds = await tagService.findOrCreateTags(aitmPath, tagNames);
      }

      const updatedEntry: HistoryEntry = {
        text: text !== undefined ? text : entry.text,
        tagIds,
        files: files !== undefined ? (files as FileReference[]) : entry.files,
        timestamp: entry.timestamp, // Сохраняем оригинальный timestamp
        agentType: agentType !== undefined ? agentType : entry.agentType,
      };

      const updatedHistory = [...task.history];
      updatedHistory[entryIndex] = updatedEntry;

      const updatedTask = await taskService.updateTask(aitmPath, taskId, {
        history: updatedHistory,
      });

      return updatedTask;
    }

    default:
      throw new Error(`Неизвестный инструмент: ${name}`);
  }
}

/**
 * Список всех инструментов истории
 */
export const historyTools: Tool[] = [
  addHistoryEntryTool,
  getTaskHistoryTool,
  updateHistoryEntryTool,
];

