#!/usr/bin/env node

/**
 * Точка входа CLI для AITM
 */
import { render } from 'ink';
import React from 'react';
import App from './app.js';

// Получаем аргументы командной строки
const args = process.argv.slice(2);
const command = args[0] || 'view';

render(React.createElement(App, { command, args: args.slice(1) }));

