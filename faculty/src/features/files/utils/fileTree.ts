import type {
  CourseDirectory,
  CourseDirectoryEntry,
} from '@polito/faculty-api-client';
import { formatDate } from '@polito/lib/core';

import { formatFileSize } from './files';

type DirectoryEntry = CourseDirectory & { type: 'directory' };

export const isDirectoryEntry = (
  entry: CourseDirectoryEntry,
): entry is DirectoryEntry => entry.type === 'directory';

export const findDirectoryEntry = (
  tree: CourseDirectoryEntry[],
  directoryId: string,
): DirectoryEntry | undefined => {
  for (const entry of tree) {
    if (!isDirectoryEntry(entry)) continue;
    if (entry.id === directoryId) return entry;
    const found = findDirectoryEntry(entry.files, directoryId);
    if (found) return found;
  }
  return undefined;
};

export const getDirectoryContent = (
  tree: CourseDirectoryEntry[],
  directoryId?: string | null,
) =>
  directoryId ? (findDirectoryEntry(tree, directoryId)?.files ?? []) : tree;

export const getSubdirectories = (
  tree: CourseDirectoryEntry[],
  directoryId?: string | null,
) => getDirectoryContent(tree, directoryId).filter(isDirectoryEntry);

const getDirectorySizeInKiloBytes = (entry: DirectoryEntry): number =>
  entry.files.reduce(
    (total, child) =>
      total +
      (isDirectoryEntry(child)
        ? getDirectorySizeInKiloBytes(child)
        : child.sizeInKiloBytes),
    0,
  );

const collectDirectoryIds = (entry: DirectoryEntry): string[] => [
  entry.id,
  ...entry.files.filter(isDirectoryEntry).flatMap(collectDirectoryIds),
];

export const getBlockedDirectoryIds = (
  tree: CourseDirectoryEntry[],
  directoryIds: string[],
) =>
  new Set(
    directoryIds.flatMap(id => {
      const directory = findDirectoryEntry(tree, id);
      return directory ? collectDirectoryIds(directory) : [];
    }),
  );

export const getEntrySubtitle = (entry: CourseDirectoryEntry) =>
  isDirectoryEntry(entry)
    ? formatFileSize(getDirectorySizeInKiloBytes(entry) * 1024)
    : `${formatDate(entry.createdAt)} · ${formatFileSize(entry.sizeInKiloBytes * 1024)}`;
