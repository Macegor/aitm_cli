/**
 * Главный компонент CLI приложения
 */
import React, { useState, useEffect } from 'react';
import { Box, Text } from 'ink';
import { getOrCreateAITMPath } from '../utils/path-resolver.js';
import TaskListView from './components/TaskList.js';
import TaskDetailsView from './components/TaskDetails.js';
import TaskFormView from './components/TaskForm.js';
import SearchView from './components/SearchView.js';
import TagManagerView from './components/TagManager.js';

type View = 'list' | 'details' | 'form' | 'search' | 'tags' | 'help';

interface AppProps {
  command?: string;
  args?: string[];
}

export default function App({ command = 'view', args = [] }: AppProps) {
  const [view, setView] = useState<View>('list');
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [aitmPath, setAitmPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Инициализация пути к .aitm
    getOrCreateAITMPath()
      .then((path) => {
        setAitmPath(path);
      })
      .catch((err) => {
        setError(`Ошибка инициализации: ${err instanceof Error ? err.message : String(err)}`);
      });
  }, []);

  // Обработка команд
  useEffect(() => {
    if (command === 'list') {
      setView('list');
    } else if (command === 'view') {
      if (args[0]) {
        const taskId = parseInt(args[0], 10);
        if (!isNaN(taskId)) {
          setSelectedTaskId(taskId);
          setView('details');
        } else {
          setView('list');
        }
      } else {
        setView('list');
      }
    } else if (command === 'add') {
      setView('form');
    } else if (command === 'search') {
      setView('search');
    } else if (command === 'tags') {
      setView('tags');
    } else {
      setView('help');
    }
  }, [command, args]);

  if (error) {
    return (
      <Box padding={1}>
        <Text color="red">{error}</Text>
      </Box>
    );
  }

  if (!aitmPath) {
    return (
      <Box padding={1}>
        <Text>Инициализация...</Text>
      </Box>
    );
  }

  // Рендеринг текущего представления
  switch (view) {
    case 'list':
      return (
        <TaskListView
          aitmPath={aitmPath}
          onSelectTask={(id) => {
            setSelectedTaskId(id);
            setView('details');
          }}
          onAddTask={() => setView('form')}
          onSearch={() => setView('search')}
          onTags={() => setView('tags')}
          onEdit={(id) => {
            setSelectedTaskId(id);
            setView('form');
          }}
        />
      );

    case 'details':
      return (
        <TaskDetailsView
          aitmPath={aitmPath}
          taskId={selectedTaskId!}
          onBack={() => setView('list')}
          onEdit={(id) => {
            setSelectedTaskId(id);
            setView('form');
          }}
        />
      );

    case 'form':
      return (
        <TaskFormView
          aitmPath={aitmPath}
          taskId={selectedTaskId}
          onSave={() => {
            setSelectedTaskId(null);
            setView('list');
          }}
          onCancel={() => {
            setSelectedTaskId(null);
            setView('list');
          }}
        />
      );

    case 'search':
      return (
        <SearchView
          aitmPath={aitmPath}
          initialQuery={args.join(' ')}
          onSelectTask={(id) => {
            setSelectedTaskId(id);
            setView('details');
          }}
          onBack={() => setView('list')}
        />
      );

    case 'tags':
      return (
        <TagManagerView
          aitmPath={aitmPath}
          onBack={() => setView('list')}
        />
      );

    case 'help':
    default:
      return (
        <Box flexDirection="column" padding={1}>
          <Text bold color="cyan">
            AITM Task Tracker
          </Text>
          <Text>Команды:</Text>
          <Text>  aitm init         - Инициализация проекта AITM</Text>
          <Text>  aitm list         - Список задач</Text>
          <Text>  aitm view [id]   - Просмотр задачи</Text>
          <Text>  aitm add          - Создать задачу</Text>
          <Text>  aitm search      - Поиск задач</Text>
          <Text>  aitm tags         - Управление тегами</Text>
          <Text>  aitm updaterules  - Обновить правила и промпты</Text>
        </Box>
      );
  }
}

