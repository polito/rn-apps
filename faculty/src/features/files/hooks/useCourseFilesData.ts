import { useMemo } from 'react';

import { CourseDirectoryEntry } from '@polito/faculty-api-client';

import { useGetFacultyCourseFiles } from '../../../core/queries/facultyCourseHooks';
import { Directory } from '../types/Directory';
import { FileEntry } from '../types/FileEntry';

const flattenTree = (
  entries: CourseDirectoryEntry[],
  parentId: string | null,
  files: FileEntry[],
  directories: Directory[],
) => {
  entries.forEach(entry => {
    if (entry.type === 'file') {
      files.push({
        id: entry.id,
        name: entry.name,
        date: entry.createdAt.toISOString(),
        size: entry.sizeInKiloBytes * 1024,
        mimeType: entry.mimeType,
        parentId,
      });
      return;
    }
    const directory: Directory = {
      id: entry.id,
      name: entry.name,
      parentId,
      files: [],
    };
    directories.push(directory);
    const childFiles: FileEntry[] = [];
    flattenTree(entry.files, entry.id, childFiles, directories);
    directory.files = childFiles.filter(file => file.parentId === entry.id);
    files.push(...childFiles);
  });
};

export const useCourseFilesData = (courseId: number | undefined) => {
  const filesQuery = useGetFacultyCourseFiles(courseId);

  const { files, directories } = useMemo(() => {
    const flatFiles: FileEntry[] = [];
    const flatDirectories: Directory[] = [];
    flattenTree(filesQuery.data ?? [], null, flatFiles, flatDirectories);
    return { files: flatFiles, directories: flatDirectories };
  }, [filesQuery.data]);

  return { files, directories, filesQuery };
};
