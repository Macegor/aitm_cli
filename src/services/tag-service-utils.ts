/**
 * Утилиты для работы с тегами
 */

/**
 * Нормализует имя тега (trim, lowercase)
 * @param name - исходное имя тега
 * @returns нормализованное имя
 */
export function normalizeTagName(name: string): string {
  return name.trim().toLowerCase();
}

