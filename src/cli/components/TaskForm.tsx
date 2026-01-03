/**
 * Компонент формы создания/редактирования задачи
 */
import React, { useState, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import SelectInput from 'ink-select-input';
import * as taskService from '../../services/task-service.js';
import * as tagService from '../../services/tag-service.js';
import { Task, TaskType, Status } from '../../models/task.js';
import { Tag } from '../../models/tag.js';
import { normalizeInput } from '../../utils/keyboard-mapper.js';

interface TaskFormProps {
  aitmPath: string;
  taskId?: number | null;
  onSave: () => void;
  onCancel: () => void;
}

type FormStep = 'type' | 'title' | 'description' | 'status' | 'priority' | 'tags' | 'done';

const taskTypes: Array<{ label: string; value: TaskType }> = [
  { label: 'Epic - глобальная задача', value: 'epic' },
  { label: 'Task - задача к реализации', value: 'task' },
  { label: 'Bug - ошибка и решение', value: 'bug' },
];

const statuses: Array<{ label: string; value: Status }> = [
  { label: 'Запланирована', value: 'Запланирована' },
  { label: 'В работе', value: 'В работе' },
  { label: 'Ревью', value: 'Ревью' },
  { label: 'Проверка', value: 'Проверка' },
  { label: 'Ожидает', value: 'Ожидает' },
  { label: 'Завершена', value: 'Завершена' },
  { label: 'Отменена', value: 'Отменена' },
];

const priorities: Array<{ label: string; value: number }> = [
  { label: 'P1 - Самый важный', value: 1 },
  { label: 'P2 - Важный', value: 2 },
  { label: 'P3 - Средний', value: 3 },
  { label: 'P4 - Низкий (по умолчанию)', value: 4 },
];

export default function TaskForm({ aitmPath, taskId, onSave, onCancel }: TaskFormProps) {
  const [step, setStep] = useState<FormStep>('type');
  const [task, setTask] = useState<Partial<Task>>({
    type: 'task',
    status: 'Запланирована',
    priority: 4,
    tagIds: [],
    subtasks: [],
    history: [],
    files: [],
  });
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [selectedTagNames, setSelectedTagNames] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTags();
    if (taskId) {
      loadTask();
    }
  }, [taskId]);

  async function loadTags() {
    const tags = await tagService.getAllTags(aitmPath);
    setAllTags(tags);
  }

  async function loadTask() {
    if (!taskId) return;
    const taskData = await taskService.getTask(aitmPath, taskId);
    if (taskData) {
      setTask(taskData);
      const tagData = await tagService.resolveTagIds(aitmPath, taskData.tagIds);
      setSelectedTagNames(tagData.map((t) => t.name));
    }
  }

  async function handleSave() {
    try {
      setLoading(true);
      
      // Находим или создаем теги
      const tagIds = await tagService.findOrCreateTags(aitmPath, selectedTagNames);
      task.tagIds = tagIds;

      if (taskId) {
        await taskService.updateTask(aitmPath, taskId, task);
      } else {
        await taskService.createTask(aitmPath, task);
      }

      onSave();
    } catch (error) {
      console.error('Ошибка сохранения задачи:', error);
    } finally {
      setLoading(false);
    }
  }

  useInput((input, key) => {
    const normalizedInput = normalizeInput(input);
    if (normalizedInput === 'q' || key.escape) {
      onCancel();
    }
  });

  if (loading) {
    return (
      <Box padding={1}>
        <Text>Сохранение...</Text>
      </Box>
    );
  }

  const renderStep = () => {
    switch (step) {
      case 'type':
        return (
          <Box flexDirection="column">
            <Box marginBottom={1}>
              <Text bold>
                Выберите тип задачи:
              </Text>
            </Box>
            <SelectInput
              items={taskTypes}
              onSelect={(item) => {
                setTask({ ...task, type: item.value });
                setStep('title');
              }}
            />
          </Box>
        );

      case 'title':
        return (
          <Box flexDirection="column">
            <Box marginBottom={1}>
              <Text bold>
                Введите название задачи:
              </Text>
            </Box>
            <TextInput
              value={task.title || ''}
              onChange={(value) => setTask({ ...task, title: value })}
              onSubmit={(value) => {
                if (value.trim()) {
                  setTask({ ...task, title: value });
                  setStep('description');
                }
              }}
            />
          </Box>
        );

      case 'description':
        return (
          <Box flexDirection="column">
            <Box marginBottom={1}>
              <Text bold>
                Введите описание (Enter для пропуска):
              </Text>
            </Box>
            <TextInput
              value={task.description || ''}
              onChange={(value) => setTask({ ...task, description: value })}
              onSubmit={() => setStep('status')}
            />
          </Box>
        );

      case 'status':
        return (
          <Box flexDirection="column">
            <Box marginBottom={1}>
              <Text bold>
                Выберите статус:
              </Text>
            </Box>
            <SelectInput
              items={statuses}
              initialIndex={statuses.findIndex((s) => s.value === task.status)}
              onSelect={(item) => {
                setTask({ ...task, status: item.value });
                setStep('priority');
              }}
            />
          </Box>
        );

      case 'priority':
        return (
          <Box flexDirection="column">
            <Box marginBottom={1}>
              <Text bold>
                Выберите приоритет:
              </Text>
            </Box>
            <SelectInput
              items={priorities}
              initialIndex={priorities.findIndex((p) => p.value === (task.priority || 4))}
              onSelect={(item) => {
                setTask({ ...task, priority: item.value });
                setStep('tags');
              }}
            />
          </Box>
        );

      case 'tags':
        return (
          <Box flexDirection="column">
            <Box marginBottom={1}>
              <Text bold>
                Теги (введите имя и Enter, или Enter для завершения):
              </Text>
            </Box>
            <Box marginBottom={1}>
              <Text dimColor>
                Выбранные: {selectedTagNames.join(', ') || 'нет'}
              </Text>
            </Box>
            <TextInput
              value={tagInput}
              onChange={setTagInput}
              onSubmit={(value) => {
                const trimmed = value.trim().toLowerCase();
                if (trimmed && !selectedTagNames.includes(trimmed)) {
                  setSelectedTagNames([...selectedTagNames, trimmed]);
                  setTagInput('');
                } else if (!trimmed) {
                  setStep('done');
                }
              }}
            />
            <Box marginTop={1}>
              <Text dimColor>
                Доступные теги: {allTags.slice(0, 10).map((t) => t.name).join(', ')}
              </Text>
            </Box>
          </Box>
        );

      case 'done':
        handleSave();
        return (
          <Box padding={1}>
            <Text>Сохранение...</Text>
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Box flexDirection="column" padding={1}>
      <Box borderStyle="round" borderColor="cyan" paddingX={1} marginBottom={1}>
        <Text bold color="cyan">
          {taskId ? 'Редактирование задачи' : 'Создание задачи'}
        </Text>
      </Box>
      {renderStep()}
      <Box marginTop={1} paddingX={1}>
        <Text dimColor>q(й) - отмена</Text>
      </Box>
    </Box>
  );
}

