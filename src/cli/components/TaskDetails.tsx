/**
 * Компонент детального просмотра задачи
 */
import React, { useState, useEffect, useRef } from 'react';
import { Box, Text, useInput } from 'ink';
import * as taskService from '../../services/task-service.js';
import * as tagService from '../../services/tag-service.js';
import { Task } from '../../models/task.js';
import { HistoryEntry } from '../../models/history.js';
import { Tag } from '../../models/tag.js';
import { normalizeInput } from '../../utils/keyboard-mapper.js';

/**
 * Количество записей истории на одной странице
 */
const HISTORY_PER_PAGE = 10;

interface TaskDetailsProps {
  aitmPath: string;
  taskId: number;
  onBack: () => void;
  onEdit: (id: number) => void;
}

export default function TaskDetails({
  aitmPath,
  taskId,
  onBack,
  onEdit,
}: TaskDetailsProps) {
  const [task, setTask] = useState<Omit<Task, 'history'> | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [tags, setTags] = useState<Tag[]>([]);
  const [historyTagsMap, setHistoryTagsMap] = useState<Map<number, Tag>>(new Map());
  const [loading, setLoading] = useState(true);
  const [historyPage, setHistoryPage] = useState(1);
  
  // Используем ref для хранения актуального значения historyTotal
  // чтобы useInput всегда имел доступ к последней версии
  const historyTotalRef = useRef(0);
  historyTotalRef.current = historyTotal;
  
  // Вычисляем totalHistoryPages и сохраняем в ref для использования в useInput
  // Ref обновляется при каждом рендере, обеспечивая актуальное значение в обработчике
  const totalHistoryPagesRef = useRef(1);
  if (historyTotal > 0) {
    totalHistoryPagesRef.current = Math.ceil(historyTotal / HISTORY_PER_PAGE);
  } else {
    totalHistoryPagesRef.current = 1;
  }

  useEffect(() => {
    loadTask();
    // Сбрасываем страницу истории при смене задачи
    setHistoryPage(1);
  }, [aitmPath, taskId]);

  async function loadTask() {
    try {
      setLoading(true);
      const taskData = await taskService.getTask(aitmPath, taskId);
      if (taskData) {
        setTask(taskData);
        if (taskData.tagIds.length > 0) {
          const tagData = await tagService.resolveTagIds(aitmPath, taskData.tagIds);
          setTags(tagData);
        } else {
          setTags([]);
        }
      }
      await loadHistory();
    } catch (error) {
      console.error('Ошибка загрузки задачи:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadHistory() {
    try {
      const offset = (historyPage - 1) * HISTORY_PER_PAGE;
      const historyData = await taskService.getTaskHistory(
        aitmPath,
        taskId,
        offset,
        HISTORY_PER_PAGE
      );
      setHistory(historyData.entries);
      setHistoryTotal(historyData.total);

      // Собираем все уникальные tagIds из истории
      const uniqueTagIds = new Set(
        historyData.entries.flatMap((entry) => entry.tagIds || [])
      );

      // Загружаем теги истории, если они есть
      if (uniqueTagIds.size > 0) {
        const historyTags = await tagService.resolveTagIds(
          aitmPath,
          Array.from(uniqueTagIds)
        );
        // Создаем Map для быстрого поиска тега по ID
        const tagsMap = new Map<number, Tag>(
          historyTags.map((t) => [t.id, t])
        );
        setHistoryTagsMap(tagsMap);
      } else {
        setHistoryTagsMap(new Map());
      }
    } catch (error) {
      console.error('Ошибка загрузки истории:', error);
    }
  }

  useEffect(() => {
    if (task) {
      loadHistory();
    }
  }, [historyPage, task]);

  useInput((input, key) => {
    const normalizedInput = normalizeInput(input);
    if (normalizedInput === 'q' || key.escape) {
      onBack();
    } else if (key.leftArrow) {
      // Навигация на предыдущую страницу истории (←)
      // Используем historyTotalRef для получения актуального значения
      const total = historyTotalRef.current;
      console.log('[LEFT] historyTotal:', total, 'historyPage:', historyPage, 'totalPages:', totalHistoryPagesRef.current);
      if (total > 0) {
        setHistoryPage((prev) => {
          const newPage = Math.max(1, prev - 1);
          console.log('[LEFT] setHistoryPage:', prev, '→', newPage);
          return newPage;
        });
      }
    } else if (key.rightArrow) {
      // Навигация на следующую страницу истории (→)
      // Используем historyTotalRef для получения актуального значения
      const total = historyTotalRef.current;
      console.log('[RIGHT] historyTotal:', total, 'historyPage:', historyPage, 'totalPages:', totalHistoryPagesRef.current);
      if (total > 0) {
        setHistoryPage((prev) => {
          const newPage = Math.min(totalHistoryPagesRef.current, prev + 1);
          console.log('[RIGHT] setHistoryPage:', prev, '→', newPage);
          return newPage;
        });
      }
    } else if (normalizedInput === 'e') {
      onEdit(taskId);
    }
  });

  if (loading) {
    return (
      <Box padding={1}>
        <Text>Загрузка задачи...</Text>
      </Box>
    );
  }

  if (!task) {
    return (
      <Box padding={1}>
        <Text color="red">Задача не найдена</Text>
      </Box>
    );
  }

  const statusColors: Record<string, string> = {
    'Запланирована': 'yellow',
    'В работе': 'blue',
    'Ревью': 'magenta',
    'Проверка': 'cyan',
    'Ожидает': 'gray',
    'Завершена': 'green',
    'Отменена': 'red',
  };

  const priorityColors: Record<number, string> = {
    1: 'red',
    2: 'yellow',
    3: 'blue',
    4: 'gray',
  };

  const getPriorityColor = (priority: number): string => {
    return priorityColors[priority] || 'white';
  };

  const agentTypeLabels: Record<string, string> = {
    'manager': 'Менеджер',
    'architect': 'Архитектор',
    'developer': 'Разработчик',
    'reviewer': 'Ревьюер',
  };

  return (
    <Box flexDirection="column" padding={1}>
      <Box borderStyle="round" borderColor="cyan" paddingX={1} marginBottom={1}>
        <Text bold color="cyan">
          Задача #{task.id}
        </Text>
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Text>
          <Text bold>Тип:</Text> {task.type}
        </Text>
        <Text>
          <Text bold>Статус:</Text>{' '}
          <Text color={statusColors[task.status] || 'white'}>{task.status}</Text>
        </Text>
        <Text>
          <Text bold>Приоритет:</Text>{' '}
          <Text color={getPriorityColor(task.priority)}>P{task.priority}</Text>
        </Text>
        <Text>
          <Text bold>Название:</Text> {task.title}
        </Text>
        {task.description && (
          <Box marginTop={1}>
            <Text bold>Описание: </Text>
            <Text>{task.description}</Text>
          </Box>
        )}
        {task.currentPlan && (
          <Box marginTop={1}>
            <Text bold>Текущий план:</Text>
            <Text>{task.currentPlan}</Text>
          </Box>
        )}
        {tags.length > 0 && (
          <Box marginTop={1}>
            <Text bold>Теги:</Text>
            <Text> {tags.map((t) => t.name).join(', ')}</Text>
          </Box>
        )}
        {task.subtasks.length > 0 && (
          <Box marginTop={1} flexDirection="column">
            <Text bold>Подзадачи:</Text>
            {task.subtasks.map((subtask) => (
              <Text key={subtask.id}>  • {subtask.title}</Text>
            ))}
          </Box>
        )}
        {task.files.length > 0 && (
          <Box marginTop={1} flexDirection="column">
            <Text bold>Файлы:</Text>
            {task.files.map((file, idx) => (
              <Text key={idx}>
                {'  '}
                <Text dimColor>{file.path}</Text> - {file.comment}
              </Text>
            ))}
          </Box>
        )}
        {history.length > 0 && (() => {
          const totalPages = Math.ceil(historyTotal / HISTORY_PER_PAGE);
          const reversedHistory = [...history].reverse();

          return (
            <Box marginTop={1} flexDirection="column">
              <Text bold>
                История ({historyTotal} {historyTotal === 1 ? 'запись' : historyTotal < 5 ? 'записи' : 'записей'}, страница {historyPage} из {totalPages}):
              </Text>
              {reversedHistory.map((entry, idx) => (
                <Box key={idx} marginTop={1} borderStyle="single" flexDirection="column">
                  <Box flexDirection="row" justifyContent="space-between">
                    <Text dimColor>
                      {new Date(entry.timestamp).toLocaleString('ru-RU')}
                    </Text>
                    <Text dimColor>
                      {entry.agentType ? (agentTypeLabels[entry.agentType] || entry.agentType) : ''}
                    </Text>
                  </Box>
                  <Box justifyContent="center">
                    <Text>{entry.text}</Text>
                  </Box>
                  {entry.tagIds && entry.tagIds.length > 0 && (() => {
                    const entryTags = entry.tagIds
                      .map((id) => historyTagsMap.get(id))
                      .filter((tag): tag is Tag => tag !== undefined);
                    return entryTags.length > 0 ? (
                      <Text dimColor>
                        Теги: {entryTags.map((t) => t.name).join(', ')}
                      </Text>
                    ) : null;
                  })()}
                  {entry.files.length > 0 && (
                    <Text dimColor>
                      Файлы: {entry.files.map((f) => f.path).join(', ')}
                    </Text>
                  )}
                </Box>
              ))}
              {totalPages > 1 && (
                <Box marginTop={1}>
                  <Text dimColor>
                    Используйте ← → для навигации по страницам
                  </Text>
                </Box>
              )}
            </Box>
          );
        })()}
      </Box>

      <Box marginTop={1} paddingX={1}>
        <Text dimColor>
          Горячие клавиши: e(у) - редактировать, q(й) - назад
          {historyTotal > 0 && ', ← → - навигация по истории'}
        </Text>
      </Box>
    </Box>
  );
}


