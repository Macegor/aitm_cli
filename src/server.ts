#!/usr/bin/env node

/**
 * MCP сервер для AITM Task Tracker
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { taskTools, handleTaskTool } from './tools/task-tools.js';
import { tagTools, handleTagTool } from './tools/tag-tools.js';
import { historyTools, handleHistoryTool } from './tools/history-tools.js';

// Создание MCP сервера
const server = new Server(
  {
    name: 'aitm-task-tracker',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Объединение всех инструментов
const allTools = [...taskTools, ...tagTools, ...historyTools];

// Регистрация обработчика списка инструментов
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: allTools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    })),
  };
});

// Регистрация обработчика вызова инструментов
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    // Определяем, к какой категории относится инструмент
    if (taskTools.some((t) => t.name === name)) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(await handleTaskTool(name, args || {}), null, 2),
          },
        ],
      };
    }

    if (tagTools.some((t) => t.name === name)) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(await handleTagTool(name, args || {}), null, 2),
          },
        ],
      };
    }

    if (historyTools.some((t) => t.name === name)) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(await handleHistoryTool(name, args || {}), null, 2),
          },
        ],
      };
    }

    throw new Error(`Инструмент ${name} не найден`);
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              error: error instanceof Error ? error.message : String(error),
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
});

// Запуск сервера
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Логирование в stderr, чтобы не мешать stdio протоколу
  console.error('AITM Task Tracker MCP сервер запущен');
}

main().catch((error) => {
  console.error('Ошибка запуска MCP сервера:', error);
  process.exit(1);
});

