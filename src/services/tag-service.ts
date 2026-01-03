/**
 * Сервис для работы с тегами
 */
import { Tag } from '../models/tag.js';
import * as tagStorage from '../storage/tag-storage.js';
import { normalizeTagName } from './tag-service-utils.js';

/**
 * Получает все теги
 * @param aitmPath - путь к папке .aitm
 * @returns массив всех тегов
 */
export async function getAllTags(aitmPath: string): Promise<Tag[]> {
  const tagsIndex = await tagStorage.readTags(aitmPath);
  return tagsIndex.tags;
}

/**
 * Получает тег по ID
 * @param aitmPath - путь к папке .aitm
 * @param tagId - ID тега
 * @returns тег или null
 */
export async function getTag(aitmPath: string, tagId: number): Promise<Tag | null> {
  return await tagStorage.getTag(aitmPath, tagId);
}

/**
 * Получает тег по имени
 * @param aitmPath - путь к папке .aitm
 * @param name - имя тега
 * @returns тег или null
 */
export async function getTagByName(
  aitmPath: string,
  name: string
): Promise<Tag | null> {
  return await tagStorage.getTagByName(aitmPath, name);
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
  const normalizedName = normalizeTagName(name);
  return await tagStorage.createTag(aitmPath, normalizedName, description);
}

/**
 * Обновляет тег
 * @param aitmPath - путь к папке .aitm
 * @param tagId - ID тега
 * @param updates - обновления
 * @returns обновленный тег
 */
export async function updateTag(
  aitmPath: string,
  tagId: number,
  updates: Partial<Omit<Tag, 'id' | 'createdAt' | 'usageCount'>>
): Promise<Tag> {
  const normalizedUpdates = updates.name
    ? { ...updates, name: normalizeTagName(updates.name) }
    : updates;
  return await tagStorage.updateTag(aitmPath, tagId, normalizedUpdates);
}

/**
 * Удаляет тег (только если не используется)
 * @param aitmPath - путь к папке .aitm
 * @param tagId - ID тега
 */
export async function deleteTag(aitmPath: string, tagId: number): Promise<void> {
  return await tagStorage.deleteTag(aitmPath, tagId);
}


/**
 * Получает Tag объекты по массиву ID
 * @param aitmPath - путь к папке .aitm
 * @param tagIds - массив ID тегов
 * @returns массив тегов
 */
export async function resolveTagIds(
  aitmPath: string,
  tagIds: number[]
): Promise<Tag[]> {
  const tagsIndex = await tagStorage.readTags(aitmPath);
  const tagMap = new Map(tagsIndex.tags.map((t) => [t.id, t]));
  return tagIds.map((id) => tagMap.get(id)).filter((tag): tag is Tag => tag !== undefined);
}

/**
 * Получает имена тегов по массиву ID
 * @param aitmPath - путь к папке .aitm
 * @param tagIds - массив ID тегов
 * @returns массив имен тегов
 */
export async function resolveTagNames(
  aitmPath: string,
  tagIds: number[]
): Promise<string[]> {
  const tags = await resolveTagIds(aitmPath, tagIds);
  return tags.map((t) => t.name);
}

/**
 * Находит существующие теги или создает новые по именам
 * @param aitmPath - путь к папке .aitm
 * @param names - массив имен тегов
 * @returns массив ID тегов
 */
export async function findOrCreateTags(
  aitmPath: string,
  names: string[]
): Promise<number[]> {
  const tagIds: number[] = [];

  for (const name of names) {
    const normalizedName = normalizeTagName(name);
    if (!normalizedName) continue;

    let tag = await tagStorage.getTagByName(aitmPath, normalizedName);
    if (!tag) {
      tag = await tagStorage.createTag(aitmPath, normalizedName);
    }
    tagIds.push(tag.id);
  }

  return tagIds;
}

