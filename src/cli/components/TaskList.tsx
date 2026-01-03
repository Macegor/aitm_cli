/**
 * Компонент списка задач
 */
import React, { useState, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import SelectInput from 'ink-select-input';
import * as taskService from '../../services/task-service.js';
import { Task } from '../../models/task.js';

interface TaskListProps {
  aitmPath: string;
  onSelectTask: (id: number) => void;
  onAddTask: () => void;
  onSearch: () => void;
  onTags: () => void;
}

export default function TaskList({
  aitmPath,
  onSelectTask,
  onAddTask,
  onSearch,
  onTags,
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
    if (input === 'a') {
      onAddTask();
    } else if (input === 's') {
      onSearch();
    } else if (input === 't') {
      onTags();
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
    const statusIcon = task.status === 'Завершена' ? '✓' : task.status === 'В работе' ? '◐' : '○';
    return {
      label: `${statusIcon} [${task.id}] ${task.title}`,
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
            Нажмите 'a' для создания задачи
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
          Горячие клавиши: ↑↓ - навигация, Enter - выбрать, a - добавить, s - поиск, t - теги, q - выход
        </Text>
      </Box>
    </Box>
  );
}

