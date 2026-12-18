import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';
import { open } from 'react-native-file-viewer-turbo';
import { CachesDirectoryPath, exists } from 'react-native-fs';

import { CoursesApi } from '@polito/faculty-api-client';
import { useFeedbackContext, withNativeDownloader } from '@polito/lib/core';
import { FileDownloadStatus } from '@polito/lib/ui';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MenuAction } from '@react-native-menu/menu';

import { Directory } from '../types/Directory';
import { FileEntry } from '../types/FileEntry';
import { sortByNameAsc, sortByNameDesc } from '../utils/sorting';

const sortStorageCache = new Map<string, string>();

const FILE_SORT_MODES = [
  'nameAsc',
  'nameDesc',
  'mostRecent',
  'oldestFirst',
] as const;

export type FileSortMode = (typeof FILE_SORT_MODES)[number];

const isFileSortMode = (value: unknown): value is FileSortMode =>
  FILE_SORT_MODES.includes(value as FileSortMode);

// shortcut: files are saved in the caches folder, which the OS may clear; move to a persistent folder when the students download system moves to lib
const localFileName = (courseId: number, file: FileEntry) =>
  `course-${courseId}-file-${file.id}-${file.name.replace(/[\\/]/g, '_')}`;

const localFilePath = (courseId: number, file: FileEntry) =>
  `${CachesDirectoryPath}/${localFileName(courseId, file)}`;

interface UseFileManagementOptions {
  courseId: number;
  files: FileEntry[];
  directories: Directory[];
  initialSortMode?: FileSortMode;
  storageKey?: string;
}

export const useFileManagement = ({
  courseId,
  files,
  directories,
  initialSortMode = 'oldestFirst',
  storageKey,
}: UseFileManagementOptions) => {
  const { t } = useTranslation();
  const { setFeedback } = useFeedbackContext();
  const [search, setSearch] = useState('');
  const sortStorageKey = storageKey
    ? `@files_sort_mode_${storageKey}`
    : undefined;
  const [sortMode, setSortMode] = useState<FileSortMode>(
    () =>
      (sortStorageKey &&
        (sortStorageCache.get(sortStorageKey) as FileSortMode)) ||
      initialSortMode,
  );
  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, FileDownloadStatus>
  >({});

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      files.map(async file =>
        (await exists(localFilePath(courseId, file))) ? file.id : undefined,
      ),
    )
      .then(ids => {
        if (cancelled) return;
        setStatusOverrides(prev => {
          const next = { ...prev };
          ids.forEach(id => {
            if (id && !next[id]) next[id] = 'downloaded';
          });
          return next;
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [courseId, files]);

  useEffect(() => {
    if (!sortStorageKey) {
      return;
    }
    const loadSortMode = async () => {
      try {
        const value = await AsyncStorage.getItem(sortStorageKey);
        if (isFileSortMode(value)) {
          sortStorageCache.set(sortStorageKey, value);
          setSortMode(value);
        }
      } catch {}
    };
    loadSortMode().catch(() => undefined);
  }, [sortStorageKey]);

  useEffect(() => {
    if (!sortStorageKey) return;
    sortStorageCache.set(sortStorageKey, sortMode);
    const saveSortMode = async () => {
      try {
        await AsyncStorage.setItem(sortStorageKey, sortMode);
      } catch {}
    };
    saveSortMode().catch(() => undefined);
  }, [sortMode, sortStorageKey]);

  const sortOptions: MenuAction[] = useMemo(() => {
    const titles: Record<FileSortMode, string> = {
      nameAsc: t('courseFilesTab.nameAZ', { defaultValue: 'Name A-Z' }),
      nameDesc: t('courseFilesTab.nameZA', { defaultValue: 'Name Z-A' }),
      mostRecent: t('courseFilesTab.mostRecent', {
        defaultValue: 'Most Recent',
      }),
      oldestFirst: t('common.oldestFirst', { defaultValue: 'Oldest first' }),
    };
    return FILE_SORT_MODES.map(id => ({
      id,
      title: titles[id],
      state: sortMode === id ? 'on' : 'off',
    }));
  }, [t, sortMode]);

  const onPressSortOption = useCallback((id: string) => {
    if (isFileSortMode(id)) setSortMode(id);
  }, []);

  const normalizedSearch = useMemo(() => search.trim().toLowerCase(), [search]);

  const sortedFiles = useMemo(() => {
    const filtered = normalizedSearch
      ? files.filter(file => file.name.toLowerCase().includes(normalizedSearch))
      : files;

    if (sortMode === 'nameAsc') return sortByNameAsc(filtered);
    if (sortMode === 'nameDesc') return sortByNameDesc(filtered);

    return [...filtered].sort((a, b) => {
      const aDate = Date.parse(a.date ?? '');
      const bDate = Date.parse(b.date ?? '');
      const aValid = Number.isFinite(aDate);
      const bValid = Number.isFinite(bDate);

      // Files without a date always go to the bottom regardless of sort direction
      if (!aValid && !bValid) return 0;
      if (!aValid) return 1;
      if (!bValid) return -1;

      return sortMode === 'mostRecent' ? bDate - aDate : aDate - bDate;
    });
  }, [files, normalizedSearch, sortMode]);

  const sortedDirectories = useMemo(() => {
    const filtered = normalizedSearch
      ? directories.filter(directory =>
          directory.name.toLowerCase().includes(normalizedSearch),
        )
      : directories;

    if (sortMode === 'nameAsc') return sortByNameAsc(filtered);
    if (sortMode === 'nameDesc') return sortByNameDesc(filtered);

    return [...filtered].sort((a, b) => {
      return a.id.localeCompare(b.id, undefined, { numeric: true });
    });
  }, [directories, normalizedSearch, sortMode]);

  const startDownload = useCallback(
    async (fileId: string) => {
      const file = files.find(item => item.id === fileId);
      if (!file) return false;
      const setStatus = (status: FileDownloadStatus) =>
        setStatusOverrides(prev => ({ ...prev, [fileId]: status }));
      setStatus('syncing');
      try {
        await withNativeDownloader(
          CoursesApi,
          client => client.getCourseFile({ courseId, fileId }),
          localFileName(courseId, file),
        );
        setStatus('downloaded');
        return true;
      } catch {
        setStatus('idle');
        setFeedback({ text: t('common.downloadError'), isError: true });
        return false;
      }
    },
    [courseId, files, setFeedback, t],
  );

  const openFile = useCallback(
    async (fileId: string) => {
      const file = files.find(item => item.id === fileId);
      if (!file) return;
      if (
        statusOverrides[fileId] !== 'downloaded' &&
        !(await startDownload(fileId))
      )
        return;
      try {
        await open(localFilePath(courseId, file));
      } catch (e) {
        // why: same messages as the students app
        Alert.alert(
          t('common.error'),
          e instanceof Error &&
            e.message === 'No app associated with this mime type'
            ? `Cannot open file: ${e.message}`
            : t('common.downloadError'),
          [{ text: t('common.ok') }],
        );
      }
    },
    [courseId, files, startDownload, statusOverrides, t],
  );

  const getFileStatus = useCallback(
    (fileId: string): FileDownloadStatus => {
      return statusOverrides[fileId] ?? 'idle';
    },
    [statusOverrides],
  );

  return {
    search,
    setSearch,
    sortMode,
    setSortMode,
    sortOptions,
    onPressSortOption,
    sortedFiles,
    sortedDirectories,
    startDownload,
    openFile,
    getFileStatus,
  };
};
