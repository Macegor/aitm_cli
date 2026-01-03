# AITM Task Tracker

Инструмент для управления задачами агентов ИИ с поддержкой MCP сервера и TUI интерфейса.

## Возможности

- Управление задачами (epic, task, bug)
- Система тегов с переиспользованием
- История изменений с файлами
- Полнотекстовый поиск
- MCP сервер для интеграции с Cursor/Claude Desktop
- TUI интерфейс на Ink

## Установка

```bash
npm install -g .
```

## Использование

### CLI команды

```bash
# Список задач
aitm list

# Просмотр задачи
aitm view [id]

# Создание задачи
aitm add

# Поиск задач
aitm search [query]

# Управление тегами
aitm tags

# Канбан-доска
aitm kanban
```

### MCP сервер

MCP сервер запускается автоматически при настройке в Cursor или Claude Desktop.

**Конфигурация для Cursor** (`~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "aitm-task-tracker": {
      "command": "aitm-mcp",
      "env": {
        "TASKS_DIR": "/path/to/project/.aitm"
      }
    }
  }
}
```

## Структура данных

Все данные хранятся в папке `.aitm` внутри проекта:

```
.aitm/
├── config.json      # Конфигурация
├── index.json       # Индекс задач (метаданные)
├── tags.json        # Все теги проекта
└── tasks/
    ├── 1.json
    ├── 2.json
    └── ...
```

## MCP инструменты

### Задачи
- `create_task` - создание задачи
- `update_task` - обновление задачи
- `get_task` - получение задачи
- `list_tasks` - список задач с фильтрами
- `delete_task` - удаление задачи
- `search_tasks` - поиск задач

### Теги
- `list_tags` - список тегов
- `get_tag` - получение тега
- `create_tag` - создание тега
- `update_tag` - обновление тега
- `delete_tag` - удаление тега
- `get_tasks_by_tag` - задачи по тегу
- `add_tag_to_task` - добавление тега к задаче
- `remove_tag_from_task` - удаление тега из задачи
- `merge_tags` - объединение тегов

### История
- `add_history_entry` - добавление записи в историю
- `get_task_history` - получение истории задачи
- `update_history_entry` - обновление записи истории

## Промпты для агентов

В папке `prompts/` находятся готовые промпты для команд Cursor для различных ролей:

- **manager.md** - Менеджер задач, контролирует последовательность работы
- **architect.md** - Архитектор, изучает требования и составляет план
- **developer.md** - Разработчик, выполняет реализацию
- **reviewer.md** - Ревьюер, проверяет код и оставляет замечания

Использование:
```
use aitm [роль] task [id]
```

Подробнее см. [prompts/README.md](prompts/README.md)

## Разработка

```bash
# Установка зависимостей
npm install

# Сборка
npm run build

# Запуск CLI в режиме разработки
npm run dev

# Запуск MCP сервера в режиме разработки
npm run dev:mcp
```

## Лицензия

MIT

