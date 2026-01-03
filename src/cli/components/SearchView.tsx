/**
 * Компонент поиска задач
 */
import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import SelectInput from 'ink-select-input';
import * as searchService from '../../services/search-service.js';
import { Task } from '../../models/task.js';
import { normalizeInput } from '../../utils/keyboard-mapper.js';

interface SearchViewProps {
  aitmPath: string;
  initialQuery?: string;
  onSelectTask: (id: number) => void;
  onBack: () => void;
}

export default function SearchView({
  aitmPath,
  initialQuery = '',
  onSelectTask,
  onBack,
}: SearchViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<Task[]>([]);
  const [searching, setSearching] = useState(false);

  async function performSearch(searchQuery: string) {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    try {
      setSearching(true);
      const searchResults = await searchService.search(aitmPath, searchQuery);
      setResults(searchResults);
    } catch (error) {
      console.error('Ошибка поиска:', error);
    } finally {
      setSearching(false);
    }
  }

  useInput((input, key) => {
    const normalizedInput = normalizeInput(input);
    if (normalizedInput === 'q' || key.escape) {
      onBack();
    }
  });

  const items = results.map((task) => {
    const statusIcon = task.status === 'Завершена' ? '✓' : task.status === 'В работе' ? '◐' : '○';
    return {
      label: `${statusIcon} [${task.id}] ${task.title}`,
      value: task.id.toString(),
      task,
    };
  });

  return (
    <Box flexDirection="column" padding={1}>
      <Box borderStyle="round" borderColor="cyan" paddingX={1} marginBottom={1}>
        <Text bold color="cyan">
          Поиск задач
        </Text>
      </Box>

      <Box marginBottom={1}>
        <Text>Поисковый запрос: </Text>
        <TextInput
          value={query}
          onChange={(value) => {
            setQuery(value);
            performSearch(value);
          }}
          onSubmit={(value) => {
            performSearch(value);
          }}
        />
      </Box>

      {searching && (
        <Box marginBottom={1}>
          <Text dimColor>Поиск...</Text>
        </Box>
      )}

      {!searching && query && (
        <Box marginBottom={1}>
          <Text>Найдено: {results.length}</Text>
        </Box>
      )}

      {results.length > 0 && (
        <SelectInput
          items={items}
          onSelect={(item) => {
            const taskId = parseInt(item.value, 10);
            if (!isNaN(taskId)) {
              onSelectTask(taskId);
            }
          }}
        />
      )}

      {!searching && query && results.length === 0 && (
        <Box marginTop={1}>
          <Text dimColor>Ничего не найдено</Text>
        </Box>
      )}

      <Box marginTop={1} paddingX={1}>
        <Text dimColor>q(й) - назад</Text>
      </Box>
    </Box>
  );
}

