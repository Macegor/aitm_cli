/**
 * Сервис для работы с задачами
 */
import { Task, TaskType, Status } from '../models/task.js';
import * as jsonStorage from '../storage/json-storage.js';
import * as indexStorage from '../storage/index-storage.js';
import * as tagStorage from '../storage/tag-storage.js';
import * as tagService from './tag-service.js';
import { generateTaskId } from '../utils/id-generator.js';

/**
 * Фильтры для списка задач
 */
export interface TaskFilters {
  type?: TaskType;
  status?: Status;
  tagIds?: number[];
}

/**
 * Создает новую задачу
 * @param aitmPath - путь к папке .aitm
 * @param data - данные задачи
 * @returns созданная задача
 */
export async function createTask(
  aitmPath: string,
  data: Partial<Omit<Task, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<Task> {
  const taskIds = await jsonStorage.listTaskFiles(aitmPath);
  const newId = generateTaskId(taskIds);

  // Обрабатываем теги: находим или создаем
  let tagIds: number[] = [];
  if (data.tagIds && data.tagIds.length > 0) {
    // Если переданы ID тегов, проверяем их существование и увеличиваем счетчики
    for (const tagId of data.tagIds) {
      const tag = await tagStorage.getTag(aitmPath, tagId);
      if (tag) {
        await tagStorage.incrementTagUsage(aitmPath, tagId);
        tagIds.push(tagId);
      }
    }
  }

  const now = new Date().toISOString();
  const task: Task = {
    id: newId,
    type: data.type || 'task',
    title: data.title || '',
    description: data.description || '',
    status: data.status || 'Запланирована',
    priority: data.priority !== undefined ? data.priority : 4,
    parentTaskId: data.parentTaskId,
    tagIds,
    subtasks: data.subtasks || [],
    history: data.history || [],
    files: data.files || [],
    currentPlan: data.currentPlan,
    createdAt: now,
    updatedAt: now,
  };

  await jsonStorage.writeTask(aitmPath, task);
  await indexStorage.updateIndexEntry(aitmPath, task);

  // Если это подзадача, обновляем родительскую задачу
  if (data.parentTaskId) {
    const parentTask = await jsonStorage.readTask(aitmPath, data.parentTaskId);
    if (parentTask) {
      // Добавляем подзадачу в массив subtasks родительской задачи
      const updatedSubtasks = [
        ...parentTask.subtasks,
        { id: newId, title: task.title },
      ];
      await updateTask(aitmPath, data.parentTaskId, {
        subtasks: updatedSubtasks,
      });
    }
  }

  return task;
}

/**
 * Обновляет задачу
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи
 * @param updates - обновления (history, files, subtasks управляются только через специальные MCP инструменты)
 * @returns обновленная задача
 */
export async function updateTask(
  aitmPath: string,
  taskId: number,
  updates: Partial<Omit<Task, 'id' | 'createdAt' | 'history' | 'files' | 'subtasks'>> & { 
    updatedAt?: string;
    history?: Task['history']; // Разрешаем обновление только через специальные инструменты
    files?: Task['files']; // Разрешаем обновление только через специальные инструменты
    subtasks?: Task['subtasks']; // Разрешаем обновление только через специальные инструменты
  }
): Promise<Task> {
  const existingTask = await jsonStorage.readTask(aitmPath, taskId);
  if (!existingTask) {
    throw new Error(`Задача с ID ${taskId} не найдена`);
  }

  // Обрабатываем изменения тегов
  let newTagIds = updates.tagIds !== undefined ? updates.tagIds : existingTask.tagIds;
  
  // Уменьшаем счетчики для старых тегов, которых больше нет
  const oldTagIds = new Set(existingTask.tagIds);
  const newTagIdsSet = new Set(newTagIds);
  
  for (const oldTagId of oldTagIds) {
    if (!newTagIdsSet.has(oldTagId)) {
      await tagStorage.decrementTagUsage(aitmPath, oldTagId);
    }
  }

  // Увеличиваем счетчики для новых тегов
  for (const newTagId of newTagIds) {
    if (!oldTagIds.has(newTagId)) {
      await tagStorage.incrementTagUsage(aitmPath, newTagId);
    }
  }

  // Защищаем history, files, subtasks от случайного изменения
  // Эти поля обновляются только через специальные MCP инструменты
  const updatedTask: Task = {
    ...existingTask,
    ...updates,
    tagIds: newTagIds,
    // Устанавливаем priority по умолчанию для обратной совместимости
    priority: updates.priority !== undefined ? updates.priority : (existingTask.priority || 4),
    // Явно сохраняем защищенные поля, если они не переданы явно
    history: updates.history !== undefined ? updates.history : existingTask.history,
    files: updates.files !== undefined ? updates.files : existingTask.files,
    subtasks: updates.subtasks !== undefined ? updates.subtasks : existingTask.subtasks,
    updatedAt: updates.updatedAt || new Date().toISOString(),
  };

  await jsonStorage.writeTask(aitmPath, updatedTask);
  await indexStorage.updateIndexEntry(aitmPath, updatedTask);

  return updatedTask;
}

/**
 * Получает задачу по ID (без истории)
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи
 * @returns задача без поля history или null
 */
export async function getTask(
  aitmPath: string,
  taskId: number
): Promise<Omit<Task, 'history'> | null> {
  const task = await jsonStorage.readTask(aitmPath, taskId);
  if (!task) {
    return null;
  }
  
  // Создаем копию задачи без поля history
  const { history, ...taskWithoutHistory } = task;
  return taskWithoutHistory;
}

/**
 * Получает полную задачу по ID (с историей) - для внутреннего использования
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи
 * @returns полная задача с историей или null
 */
export async function getTaskWithHistory(
  aitmPath: string,
  taskId: number
): Promise<Task | null> {
  return await jsonStorage.readTask(aitmPath, taskId);
}

/**
 * Получает историю задачи с пагинацией
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи
 * @param offset - смещение для пагинации (по умолчанию 0)
 * @param limit - количество записей на странице (по умолчанию 50)
 * @returns объект с пагинированной историей
 */
export async function getTaskHistory(
  aitmPath: string,
  taskId: number,
  offset: number = 0,
  limit: number = 50
): Promise<{ entries: Task['history']; total: number; offset: number; limit: number }> {
  const task = await jsonStorage.readTask(aitmPath, taskId);
  if (!task) {
    throw new Error(`Задача с ID ${taskId} не найдена`);
  }

  const total = task.history.length;
  const startIndex = Math.max(0, offset);
  const endIndex = Math.min(total, startIndex + limit);
  const paginatedHistory = task.history.slice(startIndex, endIndex);

  return {
    entries: paginatedHistory,
    total,
    offset: startIndex,
    limit,
  };
}

/**
 * Удаляет задачу
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи
 */
export async function deleteTask(aitmPath: string, taskId: number): Promise<void> {
  const task = await jsonStorage.readTask(aitmPath, taskId);
  if (!task) {
    throw new Error(`Задача с ID ${taskId} не найдена`);
  }

  // Уменьшаем счетчики использования тегов
  for (const tagId of task.tagIds) {
    await tagStorage.decrementTagUsage(aitmPath, tagId);
  }

  // Удаляем файл задачи
  await jsonStorage.deleteTask(aitmPath, taskId);
  
  // Удаляем из индекса
  await indexStorage.removeIndexEntry(aitmPath, taskId);
}

/**
 * Получает список задач с фильтрами
 * @param aitmPath - путь к папке .aitm
 * @param filters - фильтры
 * @returns массив задач (иерархически: родительские задачи, затем их подзадачи)
 */
export async function listTasks(
  aitmPath: string,
  filters?: TaskFilters
): Promise<Task[]> {
  const taskIds = await jsonStorage.listTaskFiles(aitmPath);
  const allTasks: Task[] = [];
  const parentTasks: Task[] = [];
  const subtasksMap = new Map<number, Task[]>(); // parentTaskId -> subtasks[]

  // Собираем все задачи
  for (const taskId of taskIds) {
    const task = await jsonStorage.readTask(aitmPath, taskId);
    if (!task) continue;

    // Применяем фильтры
    if (filters) {
      if (filters.type && task.type !== filters.type) {
        continue;
      }
      if (filters.status && task.status !== filters.status) {
        continue;
      }
      if (filters.tagIds && filters.tagIds.length > 0) {
        const hasMatchingTag = task.tagIds.some((id) => filters.tagIds!.includes(id));
        if (!hasMatchingTag) {
          continue;
        }
      }
    }

    allTasks.push(task);
  }

  // Разделяем на родительские и подзадачи
  for (const task of allTasks) {
    if (task.parentTaskId) {
      // Это подзадача
      const parentId = task.parentTaskId;
      if (!subtasksMap.has(parentId)) {
        subtasksMap.set(parentId, []);
      }
      subtasksMap.get(parentId)!.push(task);
    } else {
      // Это родительская задача
      parentTasks.push(task);
    }
  }

  // Сортируем родительские задачи по ID
  parentTasks.sort((a, b) => a.id - b.id);

  // Формируем иерархический список: родительская задача, затем её подзадачи
  const result: Task[] = [];
  for (const parentTask of parentTasks) {
    result.push(parentTask);
    // Добавляем подзадачи этой родительской задачи
    const subtasks = subtasksMap.get(parentTask.id) || [];
    subtasks.sort((a, b) => a.id - b.id);
    result.push(...subtasks);
  }

  return result;
}

/**
 * Получает задачи по тегу
 * @param aitmPath - путь к папке .aitm
 * @param tagId - ID тега
 * @returns массив задач
 */
export async function getTasksByTag(
  aitmPath: string,
  tagId: number
): Promise<Task[]> {
  return await listTasks(aitmPath, { tagIds: [tagId] });
}

/**
 * Проверяет наличие циклических зависимостей при превращении задачи в подзадачу
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи, которую превращают в подзадачу
 * @param parentTaskId - ID родительской задачи
 * @returns true если обнаружен цикл, false если циклов нет
 */
export async function checkCircularDependency(
  aitmPath: string,
  taskId: number,
  parentTaskId: number
): Promise<boolean> {
  // Если родительская задача является подзадачей текущей задачи - это цикл
  let currentParentId: number | undefined = parentTaskId;
  const visitedIds = new Set<number>([taskId]); // Начинаем с текущей задачи

  // Рекурсивно проверяем всю цепочку родителей
  while (currentParentId !== undefined) {
    // Если родитель уже был посещен - обнаружен цикл
    if (visitedIds.has(currentParentId)) {
      return true;
    }

    visitedIds.add(currentParentId);

    // Получаем родительскую задачу
    const parentTask = await jsonStorage.readTask(aitmPath, currentParentId);
    if (!parentTask) {
      break; // Родитель не найден, циклов нет
    }

    // Переходим к следующему родителю
    currentParentId = parentTask.parentTaskId;
  }

  return false; // Циклов не обнаружено
}

/**
 * Превращает задачу в подзадачу указанной родительской задачи
 * @param aitmPath - путь к папке .aitm
 * @param taskId - ID задачи для превращения в подзадачу
 * @param parentTaskId - ID родительской задачи
 * @returns обновленная задача
 */
export async function makeTaskSubtask(
  aitmPath: string,
  taskId: number,
  parentTaskId: number
): Promise<Task> {
  // 1. Проверяем существование текущей задачи
  const task = await jsonStorage.readTask(aitmPath, taskId);
  if (!task) {
    throw new Error(`Задача с ID ${taskId} не найдена`);
  }

  // 2. Проверяем существование родительской задачи
  const parentTask = await jsonStorage.readTask(aitmPath, parentTaskId);
  if (!parentTask) {
    throw new Error(`Родительская задача с ID ${parentTaskId} не найдена`);
  }

  // 3. Проверяем циклические зависимости
  const hasCycle = await checkCircularDependency(aitmPath, taskId, parentTaskId);
  if (hasCycle) {
    throw new Error(`Обнаружена циклическая зависимость: задача #${parentTaskId} является подзадачей задачи #${taskId}`);
  }

  // 4. Если задача уже является подзадачей - сохраняем старый родитель для обновления
  const oldParentTaskId = task.parentTaskId;

  // 5. Обновляем задачу с новым parentTaskId
  const updatedTask = await updateTask(aitmPath, taskId, {
    parentTaskId,
  });

  // 6. Обновляем массив subtasks родительской задачи
  const parentSubtasks = [...parentTask.subtasks];
  const existingSubtaskIndex = parentSubtasks.findIndex((s) => s.id === taskId);
  if (existingSubtaskIndex === -1) {
    // Добавляем подзадачу если её там нет
    parentSubtasks.push({ id: taskId, title: updatedTask.title });
  } else {
    // Обновляем если уже есть (на случай изменения названия)
    parentSubtasks[existingSubtaskIndex] = { id: taskId, title: updatedTask.title };
  }
  await updateTask(aitmPath, parentTaskId, {
    subtasks: parentSubtasks,
  });

  // 7. Если у задачи был старый родитель - удаляем её из массива subtasks старого родителя
  if (oldParentTaskId) {
    const oldParentTask = await jsonStorage.readTask(aitmPath, oldParentTaskId);
    if (oldParentTask) {
      const oldParentSubtasks = oldParentTask.subtasks.filter((s) => s.id !== taskId);
      await updateTask(aitmPath, oldParentTaskId, {
        subtasks: oldParentSubtasks,
      });
    }
  }

  // 8. Возвращаем обновленную задачу
  return updatedTask;
}

