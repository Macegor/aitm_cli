#!/usr/bin/env node

/**
 * Точка входа CLI для AITM
 */
import { render } from 'ink';
import React from 'react';
import App from './app.js';
import { updateRules } from '../services/update-rules-service.js';
import { init } from '../services/init-service.js';

// Получаем аргументы командной строки
const args = process.argv.slice(2);
const command = args[0] || 'view';

// Обработка команды updaterules до рендеринга React
if (command === 'updaterules') {
  try {
    updateRules();
    console.log('Правила и промпты успешно обновлены');
    process.exit(0);
  } catch (error) {
    console.error('Ошибка при обновлении правил:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

// Обработка команды init до рендеринга React
if (command === 'init') {
  (async () => {
    try {
      await init();
      console.log('Проект AITM успешно инициализирован');
      process.exit(0);
    } catch (error) {
      console.error('Ошибка при инициализации проекта:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  })();
}

render(React.createElement(App, { command, args: args.slice(1) }));

