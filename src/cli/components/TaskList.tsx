/**
 * Компонент списка задач
 */
import React, { useState, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import SelectInput from 'ink-select-input';
import * as taskService from '../../services/task-service.js';
import { Task } from '../../models/task.js';
import { normalizeInput } from '../../utils/keyboard-mapper.js';

interface TaskListProps {
  aitmPath: string;
  onSelectTask: (id: number) => void;
  onAddTask: () => void;
  onSearch: () => void;
  onTags: () => void;
  onEdit?: (id: number) => void;
}

export default function TaskList({
  aitmPath,
  onSelectTask,
  onAddTask,
  onSearch,
  onTags,
  onEdit,
}: TaskListProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTasks();
  }, [aitmPath]);

  async function loadTasks() {
    try {
      setLoading(true);
      const taskList = await taskService.listTasks(aitmPath);
      setTasks(taskList);
    } catch (error) {
      console.error('Ошибка загрузки задач:', error);
    } finally {
      setLoading(false);
    }
  }

  useInput((input, key) => {
    const normalizedInput = normalizeInput(input);
    if (normalizedInput === 'a') {
      onAddTask();
    } else if (normalizedInput === 's') {
      onSearch();
    } else if (normalizedInput === 't') {
      onTags();
    } else if (normalizedInput === 'u' && onEdit) {
      // Обновление задачи - нужно выбрать задачу из списка
      // Пока просто перезагружаем список
      loadTasks();
    }
  });

  if (loading) {
    return (
      <Box padding={1}>
        <Text>Загрузка задач...</Text>
      </Box>
    );
  }

  const items = tasks.map((task) => {
    const isSubtask = task.parentTaskId !== undefined;
    const prefix = isSubtask ? '  └─ ' : '';
    // Формат: [P1] [статус] [ID] название
    const label = `${prefix}[P${task.priority}] [${task.status}] [${task.id}] ${task.title}`;
    
    return {
      label,
      value: task.id.toString(),
      task,
    };
  });

  if (items.length === 0) {
    return (
      <Box flexDirection="column" padding={1}>
        <Text bold color="cyan">
          AITM Task Tracker
        </Text>
        <Text>Задач не найдено</Text>
        <Box marginTop={1}>
          <Text dimColor>
            Нажмите 'a(ф)' для создания задачи
          </Text>
        </Box>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" padding={1}>
      <Box borderStyle="round" borderColor="cyan" paddingX={1} marginBottom={1}>
        <Text bold color="cyan">
          AITM Task Tracker - Список задач ({tasks.length})
        </Text>
      </Box>
      <SelectInput
        items={items}
        onSelect={(item) => {
          const taskId = parseInt(item.value, 10);
          if (!isNaN(taskId)) {
            onSelectTask(taskId);
          }
        }}
      />
      <Box marginY={1} paddingX={1}>
        <Text dimColor>
          Горячие клавиши: ↑↓ - навигация, Enter - выбрать, a(ф) - добавить, u(г) - обновить, s(ы) - поиск, t(е) - теги, q(й) - выход
        </Text>
      </Box>
    </Box>
  );
}

