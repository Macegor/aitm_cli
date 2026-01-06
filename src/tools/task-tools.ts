/**
 * MCP инструменты для работы с задачами
 */
import { Tool } from '@modelcontextprotocol/sdk/types.js';
import * as taskService from '../services/task-service.js';
import * as searchService from '../services/search-service.js';
import { TaskType, Status } from '../models/task.js';
import { getOrCreateAITMPath } from '../utils/path-resolver.js';
import { handleHistoryTool } from './history-tools.js';

/**
 * Получает путь к .aitm папке
 */
async function getAITMPath(): Promise<string> {
  return await getOrCreateAITMPath();
}

/**
 * Инструмент создания задачи
 */
export const createTaskTool: Tool = {
  name: 'create_task',
  description: 'Создает новую задачу',
  inputSchema: {
    type: 'object',
    properties: {
      type: {
        type: 'string',
        enum: ['epic', 'task', 'bug'],
        description: 'Тип задачи',
      },
      title: {
        type: 'string',
        description: 'Название задачи',
      },
      description: {
        type: 'string',
        description: 'Описание задачи',
      },
      status: {
        type: 'string',
        enum: ['Запланирована', 'В работе', 'Ревью', 'Проверка', 'Ожидает', 'Завершена', 'Отменена'],
        description: 'Статус задачи',
      },
      priority: {
        type: 'number',
        minimum: 1,
        maximum: 4,
        description: 'Приоритет задачи (1 - самый важный, 4 - самый не нужный)',
      },
      parentTaskId: {
        type: 'number',
        description: 'ID родительской задачи (для создания подзадачи)',
      },
      tagIds: {
        type: 'array',
        items: { type: 'number' },
        description: 'Массив ID тегов',
      },
      currentPlan: {
        type: 'string',
        description: 'Текущий план реализации (заполняет архитектор)',
      },
    },
    required: ['title'],
  },
};

/**
 * Инструмент обновления задачи
 */
export const updateTaskTool: Tool = {
  name: 'update_task',
  description: 'Обновляет существующую задачу (history, files, subtasks управляются только через специальные MCP инструменты)',
  inputSchema: {
    type: 'object',
    properties: {
      id: {
        type: 'number',
        description: 'ID задачи',
      },
      type: {
        type: 'string',
        enum: ['epic', 'task', 'bug'],
        description: 'Тип задачи',
      },
      title: {
        type: 'string',
        description: 'Название задачи',
      },
      description: {
        type: 'string',
        description: 'Описание задачи',
      },
      status: {
        type: 'string',
        enum: ['Запланирована', 'В работе', 'Ревью', 'Проверка', 'Ожидает', 'Завершена', 'Отменена'],
        description: 'Статус задачи',
      },
      priority: {
        type: 'number',
        minimum: 1,
        maximum: 4,
        description: 'Приоритет задачи (1 - самый важный, 4 - самый не нужный)',
      },
      tagIds: {
        type: 'array',
        items: { type: 'number' },
        description: 'Массив ID тегов',
      },
      currentPlan: {
        type: 'string',
        description: 'Текущий план реализации (заполняет архитектор)',
      },
    },
    required: ['id'],
  },
};

/**
 * Инструмент получения задачи
 */
export const getTaskTool: Tool = {
  name: 'get_task',
  description: 'Получает задачу по ID (без истории). Для получения истории используйте get_task_history.',
  inputSchema: {
    type: 'object',
    properties: {
      id: {
        type: 'number',
        description: 'ID задачи',
      },
    },
    required: ['id'],
  },
};

/**
 * Инструмент списка задач
 */
export const listTasksTool: Tool = {
  name: 'list_tasks',
  description: 'Получает список задач с фильтрами',
  inputSchema: {
    type: 'object',
    properties: {
      type: {
        type: 'string',
        enum: ['epic', 'task', 'bug'],
        description: 'Фильтр по типу задачи',
      },
      status: {
        type: 'string',
        enum: ['Запланирована', 'В работе', 'Ревью', 'Проверка', 'Ожидает', 'Завершена', 'Отменена'],
        description: 'Фильтр по статусу',
      },
      tagIds: {
        type: 'array',
        items: { type: 'number' },
        description: 'Фильтр по ID тегов',
      },
    },
  },
};

/**
 * Инструмент удаления задачи
 */
export const deleteTaskTool: Tool = {
  name: 'delete_task',
  description: 'Удаляет задачу',
  inputSchema: {
    type: 'object',
    properties: {
      id: {
        type: 'number',
        description: 'ID задачи',
      },
    },
    required: ['id'],
  },
};

/**
 * Инструмент поиска задач
 */
export const searchTasksTool: Tool = {
  name: 'search_tasks',
  description: 'Выполняет полнотекстовый поиск по задачам',
  inputSchema: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'Поисковый запрос',
      },
      caseSensitive: {
        type: 'boolean',
        description: 'Учитывать регистр при поиске',
      },
      limit: {
        type: 'number',
        description: 'Максимальное количество результатов',
      },
    },
    required: ['query'],
  },
};

/**
 * Инструмент превращения задачи в подзадачу
 */
export const makeTaskSubtaskTool: Tool = {
  name: 'make_task_subtask',
  description: 'Превращает задачу в подзадачу указанной родительской задачи',
  inputSchema: {
    type: 'object',
    properties: {
      taskId: {
        type: 'number',
        description: 'ID задачи для превращения в подзадачу',
      },
      parentTaskId: {
        type: 'number',
        description: 'ID родительской задачи',
      },
    },
    required: ['taskId', 'parentTaskId'],
  },
};

/**
 * Обработчик инструментов задач
 */
export async function handleTaskTool(
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  const aitmPath = await getAITMPath();

  switch (name) {
    case 'create_task':
      return await taskService.createTask(aitmPath, args as any);

    case 'update_task': {
      const { id, ...updates } = args as { id: number; [key: string]: unknown };
      return await taskService.updateTask(aitmPath, id, updates as any);
    }

    case 'get_task': {
      const { id } = args as { id: number };
      return await taskService.getTask(aitmPath, id);
    }

    case 'list_tasks': {
      const filters = args as { type?: TaskType; status?: Status; tagIds?: number[] };
      return await taskService.listTasks(aitmPath, filters);
    }

    case 'delete_task': {
      const { id } = args as { id: number };
      await taskService.deleteTask(aitmPath, id);
      return { success: true };
    }

    case 'search_tasks': {
      const { query, caseSensitive, limit } = args as {
        query: string;
        caseSensitive?: boolean;
        limit?: number;
      };
      return await searchService.search(aitmPath, query, { caseSensitive, limit });
    }

    case 'make_task_subtask': {
      const { taskId, parentTaskId } = args as {
        taskId: number;
        parentTaskId: number;
      };
      const updatedTask = await taskService.makeTaskSubtask(aitmPath, taskId, parentTaskId);
      
      // Автоматически добавляем запись в историю задачи
      await handleHistoryTool('add_history_entry', {
        taskId,
        text: `Задача превращена в подзадачу задачи #${parentTaskId}`,
        agentType: 'manager',
        tagNames: ['система', 'подзадачи'],
        files: [],
      });
      
      return updatedTask;
    }

    default:
      throw new Error(`Неизвестный инструмент: ${name}`);
  }
}

/**
 * Список всех инструментов задач
 */
export const taskTools: Tool[] = [
  createTaskTool,
  updateTaskTool,
  getTaskTool,
  listTasksTool,
  deleteTaskTool,
  searchTasksTool,
  makeTaskSubtaskTool,
];

