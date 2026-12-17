import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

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

interface UseFileManagementOptions {
  files: FileEntry[];
  directories: Directory[];
  initialSortMode?: FileSortMode;
  storageKey?: string;
}

export const useFileManagement = ({
  files,
  directories,
  initialSortMode = 'oldestFirst',
  storageKey,
}: UseFileManagementOptions) => {
  const { t } = useTranslation();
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
  const downloadTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>(
    {},
  );

  useEffect(() => {
    return () => {
      Object.values(downloadTimers.current).forEach(clearTimeout);
      downloadTimers.current = {};
    };
  }, []);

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

  const startDownload = useCallback((fileId: string) => {
    setStatusOverrides(prev => ({
      ...prev,
      [fileId]: 'syncing',
    }));

    if (downloadTimers.current[fileId]) {
      clearTimeout(downloadTimers.current[fileId]);
    }

    downloadTimers.current[fileId] = setTimeout(() => {
      setStatusOverrides(prev => ({
        ...prev,
        [fileId]: 'downloaded',
      }));
      delete downloadTimers.current[fileId];
    }, 2000);
  }, []);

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
    getFileStatus,
  };
};
