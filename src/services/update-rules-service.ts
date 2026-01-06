/**
 * Сервис для обновления правил и промптов
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync } from 'fs';
import { join } from 'path';
import { getPackagePromptsPath } from '../utils/path-resolver.js';

/**
 * Список файлов промптов ролей для копирования
 */
const ROLE_PROMPTS = ['analyst.md', 'developer.md', 'manager.md', 'reviewer.md'];

/**
 * Копирует файлы промптов ролей из папки prompts пакета в .cursor/commands проекта
 * @param projectRoot - корневая директория проекта (по умолчанию process.cwd())
 * @throws Error если не удалось скопировать файлы
 */
export function copyRolePrompts(projectRoot: string = process.cwd()): void {
  try {
    const promptsPath = getPackagePromptsPath();

    // Проверяем существование папки prompts/ в пакете
    if (!existsSync(promptsPath)) {
      throw new Error(`Папка prompts не найдена в пакете: ${promptsPath}`);
    }

    const commandsDir = join(projectRoot, '.cursor', 'commands');

    // Создаем директорию .cursor/commands если не существует
    try {
      if (!existsSync(commandsDir)) {
        mkdirSync(commandsDir, { recursive: true });
      }
    } catch (error) {
      throw new Error(`Не удалось создать директорию ${commandsDir}. Проверьте права на запись: ${error instanceof Error ? error.message : String(error)}`);
    }

    // Удаляем устаревший architect.md если он существует
    const architectPath = join(commandsDir, 'architect.md');
    if (existsSync(architectPath)) {
      try {
        unlinkSync(architectPath);
      } catch (error) {
        throw new Error(`Не удалось удалить файл ${architectPath}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    // Копируем каждый файл промпта роли
    for (const fileName of ROLE_PROMPTS) {
      const sourcePath = join(promptsPath, fileName);
      const targetPath = join(commandsDir, fileName);

      // Проверяем существование исходного файла
      if (!existsSync(sourcePath)) {
        throw new Error(`Файл промпта не найден: ${sourcePath}`);
      }

      try {
        // Читаем содержимое исходного файла
        const content = readFileSync(sourcePath, 'utf-8');

        // Записываем в целевой файл (создаем или заменяем)
        writeFileSync(targetPath, content, 'utf-8');
      } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'EACCES') {
          throw new Error(`Нет прав на запись в файл ${targetPath}. Проверьте права доступа.`);
        }
        throw new Error(`Ошибка при копировании файла ${fileName}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error(`Неизвестная ошибка при копировании промптов: ${String(error)}`);
  }
}

/**
 * Обрабатывает aitm.md: объединяет строки 1-3 из .cursor/rules/aitm.mdc (если существует)
 * с содержимым prompts/aitm.md и создает .cursor/rules/aitm.mdc с заголовком alwaysApply: true
 * @param projectRoot - корневая директория проекта (по умолчанию process.cwd())
 * @throws Error если не удалось обработать файл
 */
export function processAitmRules(projectRoot: string = process.cwd()): void {
  try {
    const promptsPath = getPackagePromptsPath();

    // Проверяем существование папки prompts/ в пакете
    if (!existsSync(promptsPath)) {
      throw new Error(`Папка prompts не найдена в пакете: ${promptsPath}`);
    }

    const aitmSourcePath = join(promptsPath, 'aitm.md');
    const aitmMdcPath = join(projectRoot, '.cursor', 'rules', 'aitm.mdc');

    // Проверяем существование исходного файла aitm.md
    if (!existsSync(aitmSourcePath)) {
      throw new Error(`Файл промпта не найден: ${aitmSourcePath}`);
    }

    // Читаем содержимое aitm.md
    let aitmContent: string;
    try {
      aitmContent = readFileSync(aitmSourcePath, 'utf-8');
    } catch (error) {
      throw new Error(`Не удалось прочитать файл ${aitmSourcePath}: ${error instanceof Error ? error.message : String(error)}`);
    }

    let resultContent = '';

    // Если файл .cursor/rules/aitm.mdc существует, читаем строки 1-3
    if (existsSync(aitmMdcPath)) {
      try {
        const aitmMdcContent = readFileSync(aitmMdcPath, 'utf-8');
        const lines = aitmMdcContent.split('\n');
        const firstThreeLines = lines.slice(0, 3).join('\n');
        resultContent = firstThreeLines + '\n' + aitmContent;
      } catch (error) {
        throw new Error(`Не удалось прочитать файл ${aitmMdcPath}: ${error instanceof Error ? error.message : String(error)}`);
      }
    } else {
      // Если файл не существует, используем только содержимое aitm.md
      resultContent = aitmContent;
    }

    // Создаем директорию .cursor/rules если не существует
    const rulesDir = join(projectRoot, '.cursor', 'rules');
    try {
      if (!existsSync(rulesDir)) {
        mkdirSync(rulesDir, { recursive: true });
      }
    } catch (error) {
      throw new Error(`Не удалось создать директорию ${rulesDir}. Проверьте права на запись: ${error instanceof Error ? error.message : String(error)}`);
    }

    // Добавляем заголовок alwaysApply: true в начало файла
    const header = '---\nalwaysApply: true\n---\n';
    const finalContent = header + resultContent;

    // Создаем или заменяем файл .cursor/rules/aitm.mdc
    try {
      writeFileSync(aitmMdcPath, finalContent, 'utf-8');
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'EACCES') {
        throw new Error(`Нет прав на запись в файл ${aitmMdcPath}. Проверьте права доступа.`);
      }
      throw new Error(`Не удалось записать файл ${aitmMdcPath}: ${error instanceof Error ? error.message : String(error)}`);
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error(`Неизвестная ошибка при обработке aitm.md: ${String(error)}`);
  }
}

/**
 * Выполняет обновление всех правил и промптов
 * @param projectRoot - корневая директория проекта (по умолчанию process.cwd())
 * @throws Error если не удалось обновить правила
 */
export function updateRules(projectRoot: string = process.cwd()): void {
  copyRolePrompts(projectRoot);
  processAitmRules(projectRoot);
}

