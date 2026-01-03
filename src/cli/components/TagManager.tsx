/**
 * Компонент управления тегами
 */
import React, { useState, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import SelectInput from 'ink-select-input';
import * as tagService from '../../services/tag-service.js';
import { Tag } from '../../models/tag.js';
import { normalizeInput } from '../../utils/keyboard-mapper.js';

interface TagManagerProps {
  aitmPath: string;
  onBack: () => void;
}

export default function TagManager({ aitmPath, onBack }: TagManagerProps) {
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTags();
  }, [aitmPath]);

  async function loadTags() {
    try {
      setLoading(true);
      const tagList = await tagService.getAllTags(aitmPath);
      setTags(tagList);
    } catch (error) {
      console.error('Ошибка загрузки тегов:', error);
    } finally {
      setLoading(false);
    }
  }

  useInput((input, key) => {
    const normalizedInput = normalizeInput(input);
    if (normalizedInput === 'q' || key.escape) {
      onBack();
    }
  });

  if (loading) {
    return (
      <Box padding={1}>
        <Text>Загрузка тегов...</Text>
      </Box>
    );
  }

  const items = tags.map((tag) => ({
    label: `${tag.name} (использований: ${tag.usageCount})`,
    value: tag.id.toString(),
    tag,
  }));

  return (
    <Box flexDirection="column" padding={1}>
      <Box borderStyle="round" borderColor="cyan" paddingX={1} marginBottom={1}>
        <Text bold color="cyan">
          Управление тегами ({tags.length})
        </Text>
      </Box>

      {items.length > 0 ? (
        <SelectInput
          items={items}
          onSelect={(item) => {
            // Можно добавить детальный просмотр тега
          }}
        />
      ) : (
        <Box marginTop={1}>
          <Text dimColor>Тегов не найдено</Text>
        </Box>
      )}

      <Box marginTop={1} paddingX={1}>
        <Text dimColor>q(й) - назад</Text>
      </Box>
    </Box>
  );
}

