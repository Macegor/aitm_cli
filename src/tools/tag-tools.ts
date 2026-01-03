/**
 * MCP инструменты для работы с тегами
 */
import { Tool } from '@modelcontextprotocol/sdk/types.js';
import * as tagService from '../services/tag-service.js';
import * as taskService from '../services/task-service.js';
import { getOrCreateAITMPath } from '../utils/path-resolver.js';

/**
 * Получает путь к .aitm папке
 */
async function getAITMPath(): Promise<string> {
  return await getOrCreateAITMPath();
}

/**
 * Инструмент списка тегов
 */
export const listTagsTool: Tool = {
  name: 'list_tags',
  description: 'Получает список всех тегов с информацией об использовании',
  inputSchema: {
    type: 'object',
    properties: {},
  },
};

/**
 * Инструмент получения тега
 */
export const getTagTool: Tool = {
  name: 'get_tag',
  description: 'Получает тег по ID или имени',
  inputSchema: {
    type: 'object',
    properties: {
      id: {
        type: 'number',
        description: 'ID тега',
      },
      name: {
        type: 'string',
        description: 'Имя тега',
      },
    },
  },
};

/**
 * Инструмент создания тега
 */
export const createTagTool: Tool = {
  name: 'create_tag',
  description: 'Создает новый тег',
  inputSchema: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        description: 'Имя тега',
      },
      description: {
        type: 'string',
        description: 'Описание тега',
      },
    },
    required: ['name'],
  },
};

/**
 * Инструмент обновления тега
 */
export const updateTagTool: Tool = {
  name: 'update_tag',
  description: 'Обновляет тег',
  inputSchema: {
    type: 'object',
    properties: {
      id: {
        type: 'number',
        description: 'ID тега',
      },
      name: {
        type: 'string',
        description: 'Новое имя тега',
      },
      description: {
        type: 'string',
        description: 'Новое описание тега',
      },
    },
    required: ['id'],
  },
};

/**
 * Инструмент удаления тега
 */
export const deleteTagTool: Tool = {
  name: 'delete_tag',
  description: 'Удаляет тег (только если не используется)',
  inputSchema: {
    type: 'object',
    properties: {
      id: {
        type: 'number',
        description: 'ID тега',
      },
    },
    required: ['id'],
  },
};

/**
 * Инструмент получения задач по тегу
 */
export const getTasksByTagTool: Tool = {
  name: 'get_tasks_by_tag',
  description: 'Получает задачи по тегу (ID или имя)',
  inputSchema: {
    type: 'object',
    properties: {
      tagId: {
        type: 'number',
        description: 'ID тега',
      },
      tagName: {
        type: 'string',
        description: 'Имя тега',
      },
    },
  },
};

/**
 * Инструмент добавления тега к задаче
 */
export const addTagToTaskTool: Tool = {
  name: 'add_tag_to_task',
  description: 'Добавляет тег к задаче (поиск или создание)',
  inputSchema: {
    type: 'object',
    properties: {
      taskId: {
        type: 'number',
        description: 'ID задачи',
      },
      tagName: {
        type: 'string',
        description: 'Имя тега',
      },
      tagId: {
        type: 'number',
        description: 'ID тега (если известен)',
      },
    },
    required: ['taskId'],
  },
};

/**
 * Инструмент удаления тега из задачи
 */
export const removeTagFromTaskTool: Tool = {
  name: 'remove_tag_from_task',
  description: 'Удаляет тег из задачи',
  inputSchema: {
    type: 'object',
    properties: {
      taskId: {
        type: 'number',
        description: 'ID задачи',
      },
      tagId: {
        type: 'number',
        description: 'ID тега',
      },
    },
    required: ['taskId', 'tagId'],
  },
};

/**
 * Инструмент объединения тегов
 */
export const mergeTagsTool: Tool = {
  name: 'merge_tags',
  description: 'Объединяет теги (переносит все ссылки на один тег)',
  inputSchema: {
    type: 'object',
    properties: {
      sourceTagIds: {
        type: 'array',
        items: { type: 'number' },
        description: 'Массив ID тегов для объединения',
      },
      targetTagId: {
        type: 'number',
        description: 'ID целевого тега',
      },
    },
    required: ['sourceTagIds', 'targetTagId'],
  },
};

/**
 * Обработчик инструментов тегов
 */
export async function handleTagTool(
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  const aitmPath = await getAITMPath();

  switch (name) {
    case 'list_tags':
      return await tagService.getAllTags(aitmPath);

    case 'get_tag': {
      const { id, name } = args as { id?: number; name?: string };
      if (id) {
        return await tagService.getTag(aitmPath, id);
      }
      if (name) {
        return await tagService.getTagByName(aitmPath, name);
      }
      throw new Error('Необходимо указать id или name');
    }

    case 'create_tag': {
      const { name, description } = args as { name: string; description?: string };
      return await tagService.createTag(aitmPath, name, description);
    }

    case 'update_tag': {
      const { id, ...updates } = args as { id: number; [key: string]: unknown };
      return await tagService.updateTag(aitmPath, id, updates as any);
    }

    case 'delete_tag': {
      const { id } = args as { id: number };
      await tagService.deleteTag(aitmPath, id);
      return { success: true };
    }

    case 'get_tasks_by_tag': {
      const { tagId, tagName } = args as { tagId?: number; tagName?: string };
      if (tagId) {
        return await taskService.getTasksByTag(aitmPath, tagId);
      }
      if (tagName) {
        const tag = await tagService.getTagByName(aitmPath, tagName);
        if (!tag) {
          throw new Error(`Тег "${tagName}" не найден`);
        }
        return await taskService.getTasksByTag(aitmPath, tag.id);
      }
      throw new Error('Необходимо указать tagId или tagName');
    }

    case 'add_tag_to_task': {
      const { taskId, tagName, tagId } = args as {
        taskId: number;
        tagName?: string;
        tagId?: number;
      };
      const task = await taskService.getTask(aitmPath, taskId);
      if (!task) {
        throw new Error(`Задача с ID ${taskId} не найдена`);
      }

      let finalTagId: number;
      if (tagId) {
        finalTagId = tagId;
      } else if (tagName) {
        let tag = await tagService.getTagByName(aitmPath, tagName);
        if (!tag) {
          tag = await tagService.createTag(aitmPath, tagName);
        }
        finalTagId = tag.id;
      } else {
        throw new Error('Необходимо указать tagId или tagName');
      }

      // Добавляем тег, если его еще нет
      if (!task.tagIds.includes(finalTagId)) {
        await taskService.updateTask(aitmPath, taskId, {
          tagIds: [...task.tagIds, finalTagId],
        });
      }

      return await taskService.getTask(aitmPath, taskId);
    }

    case 'remove_tag_from_task': {
      const { taskId, tagId } = args as { taskId: number; tagId: number };
      const task = await taskService.getTask(aitmPath, taskId);
      if (!task) {
        throw new Error(`Задача с ID ${taskId} не найдена`);
      }

      await taskService.updateTask(aitmPath, taskId, {
        tagIds: task.tagIds.filter((id) => id !== tagId),
      });

      return await taskService.getTask(aitmPath, taskId);
    }

    case 'merge_tags': {
      const { sourceTagIds, targetTagId } = args as {
        sourceTagIds: number[];
        targetTagId: number;
      };

      // Получаем все задачи с исходными тегами
      const allTasks: number[] = [];
      for (const sourceTagId of sourceTagIds) {
        const tasks = await taskService.getTasksByTag(aitmPath, sourceTagId);
        for (const task of tasks) {
          if (!allTasks.includes(task.id)) {
            allTasks.push(task.id);
          }
        }
      }

      // Заменяем исходные теги на целевой во всех задачах
      for (const taskId of allTasks) {
        const task = await taskService.getTask(aitmPath, taskId);
        if (!task) continue;

        const newTagIds = task.tagIds
          .filter((id) => !sourceTagIds.includes(id))
          .concat(task.tagIds.some((id) => sourceTagIds.includes(id)) ? [targetTagId] : [])
          .filter((id, index, arr) => arr.indexOf(id) === index); // Удаляем дубликаты

        await taskService.updateTask(aitmPath, taskId, { tagIds: newTagIds });
      }

      // Удаляем исходные теги
      for (const sourceTagId of sourceTagIds) {
        if (sourceTagId !== targetTagId) {
          try {
            await tagService.deleteTag(aitmPath, sourceTagId);
          } catch (error) {
            // Игнорируем ошибки, если тег все еще используется
          }
        }
      }

      return { success: true, mergedTasks: allTasks.length };
    }

    default:
      throw new Error(`Неизвестный инструмент: ${name}`);
  }
}

/**
 * Список всех инструментов тегов
 */
export const tagTools: Tool[] = [
  listTagsTool,
  getTagTool,
  createTagTool,
  updateTagTool,
  deleteTagTool,
  getTasksByTagTool,
  addTagToTaskTool,
  removeTagFromTaskTool,
  mergeTagsTool,
];

