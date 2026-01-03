/**
 * Работа с тегами
 */
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { Tag, TagSchema, TagsIndex, TagsIndexSchema } from '../models/tag.js';
import { getTagsPath } from '../utils/path-resolver.js';
import { generateTagId } from '../utils/id-generator.js';

/**
 * Читает индекс тегов из файла
 * @param aitmPath - путь к папке .aitm
 * @returns индекс тегов или пустой индекс если файл не существует
 */
export async function readTags(aitmPath: string): Promise<TagsIndex> {
  const tagsPath = getTagsPath(aitmPath);

  if (!existsSync(tagsPath)) {
    return {
      tags: [],
      lastSync: new Date().toISOString(),
    };
  }

  try {
    const content = readFileSync(tagsPath, 'utf-8');
    const parsed = JSON.parse(content);
    const validated = TagsIndexSchema.parse(parsed);
    return validated;
  } catch (error) {
    // Если ошибка парсинга, возвращаем пустой индекс
    return {
      tags: [],
      lastSync: new Date().toISOString(),
    };
  }
}

/**
 * Записывает индекс тегов в файл
 * @param aitmPath - путь к папке .aitm
 * @param tagsIndex - индекс тегов для записи
 */
export async function writeTags(aitmPath: string, tagsIndex: TagsIndex): Promise<void> {
  const tagsPath = getTagsPath(aitmPath);

  // Валидация перед записью
  const validated = TagsIndexSchema.parse(tagsIndex);
  writeFileSync(tagsPath, JSON.stringify(validated, null, 2), 'utf-8');
}

/**
 * Получает тег по ID
 * @param aitmPath - путь к папке .aitm
 * @param tagId - ID тега
 * @returns тег или null если не найден
 */
export async function getTag(aitmPath: string, tagId: number): Promise<Tag | null> {
  const tagsIndex = await readTags(aitmPath);
  return tagsIndex.tags.find((t) => t.id === tagId) || null;
}

/**
 * Получает тег по имени
 * @param aitmPath - путь к папке .aitm
 * @param name - имя тега
 * @returns тег или null если не найден
 */
export async function getTagByName(
  aitmPath: string,
  name: string
): Promise<Tag | null> {
  const tagsIndex = await readTags(aitmPath);
  const normalizedName = name.toLowerCase().trim();
  return (
    tagsIndex.tags.find((t) => t.name.toLowerCase().trim() === normalizedName) ||
    null
  );
}

/**
 * Создает новый тег
 * @param aitmPath - путь к папке .aitm
 * @param name - имя тега
 * @param description - описание тега (опционально)
 * @returns созданный тег
 */
export async function createTag(
  aitmPath: string,
  name: string,
  description?: string
): Promise<Tag> {
  const tagsIndex = await readTags(aitmPath);

  // Проверяем, не существует ли уже тег с таким именем
  const existing = await getTagByName(aitmPath, name);
  if (existing) {
    throw new Error(`Тег с именем "${name}" уже существует`);
  }

  const existingIds = tagsIndex.tags.map((t) => t.id);
  const newId = generateTagId(existingIds);

  const now = new Date().toISOString();
  const newTag: Tag = {
    id: newId,
    name: name.trim(),
    description: description?.trim(),
    usageCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  tagsIndex.tags.push(newTag);
  tagsIndex.lastSync = now;
  await writeTags(aitmPath, tagsIndex);

  return newTag;
}

/**
 * Обновляет тег
 * @param aitmPath - путь к папке .aitm
 * @param tagId - ID тега
 * @param updates - обновления тега
 * @returns обновленный тег
 */
export async function updateTag(
  aitmPath: string,
  tagId: number,
  updates: Partial<Omit<Tag, 'id' | 'createdAt' | 'usageCount'>>
): Promise<Tag> {
  const tagsIndex = await readTags(aitmPath);
  const tagIndex = tagsIndex.tags.findIndex((t) => t.id === tagId);

  if (tagIndex === -1) {
    throw new Error(`Тег с ID ${tagId} не найден`);
  }

  // Если обновляется имя, проверяем уникальность
  if (updates.name) {
    const normalizedName = updates.name.toLowerCase().trim();
    const existing = tagsIndex.tags.find(
      (t) => t.id !== tagId && t.name.toLowerCase().trim() === normalizedName
    );
    if (existing) {
      throw new Error(`Тег с именем "${updates.name}" уже существует`);
    }
  }

  const updatedTag: Tag = {
    ...tagsIndex.tags[tagIndex],
    ...updates,
    name: updates.name?.trim() || tagsIndex.tags[tagIndex].name,
    description: updates.description?.trim() || tagsIndex.tags[tagIndex].description,
    updatedAt: new Date().toISOString(),
  };

  tagsIndex.tags[tagIndex] = updatedTag;
  tagsIndex.lastSync = new Date().toISOString();
  await writeTags(aitmPath, tagsIndex);

  return updatedTag;
}

/**
 * Удаляет тег (только если не используется)
 * @param aitmPath - путь к папке .aitm
 * @param tagId - ID тега
 */
export async function deleteTag(aitmPath: string, tagId: number): Promise<void> {
  const tagsIndex = await readTags(aitmPath);
  const tag = tagsIndex.tags.find((t) => t.id === tagId);

  if (!tag) {
    throw new Error(`Тег с ID ${tagId} не найден`);
  }

  if (tag.usageCount > 0) {
    throw new Error(
      `Невозможно удалить тег "${tag.name}": он используется в ${tag.usageCount} задачах`
    );
  }

  tagsIndex.tags = tagsIndex.tags.filter((t) => t.id !== tagId);
  tagsIndex.lastSync = new Date().toISOString();
  await writeTags(aitmPath, tagsIndex);
}

/**
 * Увеличивает счетчик использования тега
 * @param aitmPath - путь к папке .aitm
 * @param tagId - ID тега
 */
export async function incrementTagUsage(
  aitmPath: string,
  tagId: number
): Promise<void> {
  const tagsIndex = await readTags(aitmPath);
  const tag = tagsIndex.tags.find((t) => t.id === tagId);

  if (!tag) {
    throw new Error(`Тег с ID ${tagId} не найден`);
  }

  tag.usageCount += 1;
  tag.updatedAt = new Date().toISOString();
  tagsIndex.lastSync = new Date().toISOString();
  await writeTags(aitmPath, tagsIndex);
}

/**
 * Уменьшает счетчик использования тега
 * @param aitmPath - путь к папке .aitm
 * @param tagId - ID тега
 */
export async function decrementTagUsage(
  aitmPath: string,
  tagId: number
): Promise<void> {
  const tagsIndex = await readTags(aitmPath);
  const tag = tagsIndex.tags.find((t) => t.id === tagId);

  if (!tag) {
    throw new Error(`Тег с ID ${tagId} не найден`);
  }

  if (tag.usageCount > 0) {
    tag.usageCount -= 1;
    tag.updatedAt = new Date().toISOString();
    tagsIndex.lastSync = new Date().toISOString();
    await writeTags(aitmPath, tagsIndex);
  }
}

