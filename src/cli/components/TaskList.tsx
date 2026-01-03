/**
 * Компонент списка задач
 */
import React, { useState, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import SelectInput from 'ink-select-input';
import * as taskService from '../../services/task-service.js';
import { Task } from '../../models/task.js';
import { normalizeInput } from '../../utils/keyboard-mapper.js';

/**
 * Количество задач на странице
 */
const TASKS_PER_PAGE = 20;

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
  const [showCompleted, setShowCompleted] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    loadTasks();
  }, [aitmPath]);

  // Сброс текущей страницы на 1 при переключении фильтра
  useEffect(() => {
    setCurrentPage(1);
  }, [showCompleted]);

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

  // Разделение задач на активные и завершенные (вычисляется до useInput для использования в обработчике)
  const activeTasks = tasks.filter((task) => task.status !== 'Завершена');
  const displayedTasks = showCompleted ? tasks : activeTasks;
  const totalPages = Math.max(1, Math.ceil(displayedTasks.length / TASKS_PER_PAGE));

  useInput((input, key) => {
    const normalizedInput = normalizeInput(input);
    if (normalizedInput === 'a') {
      onAddTask();
    } else if (normalizedInput === 's') {
      onSearch();
    } else if (normalizedInput === 't') {
      onTags();
    } else if (normalizedInput === 'c') {
      // Переключение показа завершенных задач
      setShowCompleted(!showCompleted);
    } else if (normalizedInput === 'u' && onEdit) {
      // Обновление задачи - нужно выбрать задачу из списка
      // Пока просто перезагружаем список
      loadTasks();
    } else if (key.leftArrow) {
      // Навигация на предыдущую страницу (←)
      setCurrentPage((prev) => Math.max(1, prev - 1));
    } else if (key.rightArrow) {
      // Навигация на следующую страницу (→)
      setCurrentPage((prev) => Math.min(totalPages, prev + 1));
    }
  });

  if (loading) {
    return (
      <Box padding={1}>
        <Text>Загрузка задач...</Text>
      </Box>
    );
  }

  // Вычисление завершенных задач для отображения
  const completedTasks = tasks.filter((task) => task.status === 'Завершена');
  const completedCount = completedTasks.length;

  // Получение задач текущей страницы с помощью slice
  const startIndex = (currentPage - 1) * TASKS_PER_PAGE;
  const endIndex = startIndex + TASKS_PER_PAGE;
  const paginatedTasks = displayedTasks.slice(startIndex, endIndex);

  const items = paginatedTasks.map((task) => {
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

  // Формирование заголовка с информацией о задачах и странице
  const headerParts = [
    `Активных: ${activeTasks.length}`,
  ];
  
  // Показываем завершенные только если они скрыты
  if (!showCompleted && completedCount > 0) {
    headerParts.push(`Завершено: ${completedCount}`);
  }
  
  // Добавляем информацию о текущей странице
  headerParts.push(`Страница ${currentPage}/${totalPages}`);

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
          AITM Task Tracker - Список задач ({headerParts.join(', ')})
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
          Горячие клавиши: ↑↓ - навигация по списку, ← → - переключение страниц, Enter - выбрать задачу, a(ф) - добавить задачу, u(г) - обновить список, s(ы) - поиск, t(е) - управление тегами, c(с) - {showCompleted ? 'скрыть' : 'показать'} завершенные задачи, q(й) - выход
        </Text>
      </Box>
    </Box>
  );
}

