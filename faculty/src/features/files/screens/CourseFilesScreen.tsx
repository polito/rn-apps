import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { faFolder } from '@fortawesome/free-regular-svg-icons';
import {
  faArrowsRotate,
  faChevronDown,
  faChevronUp,
  faDownload,
  faEllipsis,
  faSearch,
} from '@fortawesome/free-solid-svg-icons';
import { useFeedbackContext } from '@polito/lib/core';
import {
  BottomBarSpacer,
  FileListItem,
  GlobalStyles,
  Icon,
  IconButton,
  ListItem,
  OverviewList,
  RefreshControl,
  Row,
  StatefulMenuView,
  Text,
  TextButton,
  Theme,
  TranslucentTextField,
  useSafeAreaSpacing,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import {
  errorCodes,
  isErrorWithCode,
  pick,
} from '@react-native-documents/picker';
import { MenuAction, NativeActionEvent } from '@react-native-menu/menu';
import { useHeaderHeight } from '@react-navigation/elements';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import {
  useCreateCourseFolder,
  useGetFacultyCourseFiles,
  useUploadCourseFiles,
} from '../../../core/queries/facultyCourseHooks';
import { useCourseContext } from '../../../screens/Teaching/CourseContext';
import { NewFolderModal } from '../components/NewFolderModal';
import { useFileManagement } from '../hooks/useFileManagement';
import { FileStackParamList } from '../navigation/FileNavigator';
import { Directory } from '../types/Directory';
import { FileEntry } from '../types/FileEntry';
import {
  findDirectoryEntry,
  getDirectoryContent,
  getEntrySubtitle,
  isDirectoryEntry,
} from '../utils/fileTree';

const MANAGE_ACTIONS = {
  SELECT: 'select',
  NEW_FOLDER: 'newFolder',
  UPLOAD: 'upload',
} as const;

type Props = NativeStackScreenProps<
  FileStackParamList,
  'CourseFilesScreen' | 'CourseFolderFilesScreen'
>;

export const CourseFilesScreen = ({ route, navigation }: Props) => {
  const styles = useStylesheet(createStyles);
  const { colors, spacing, palettes, fontSizes } = useTheme();
  const { paddingHorizontal } = useSafeAreaSpacing();
  const headerHeight = useHeaderHeight();
  const { setFeedback } = useFeedbackContext();
  const [isSortOpen, setSortOpen] = useState(false);
  const [isNewFolderVisible, setIsNewFolderVisible] = useState(false);
  const courseId = useCourseContext();
  const { t } = useTranslation();
  const filesQuery = useGetFacultyCourseFiles(courseId);
  const { mutateAsync: createFolder } = useCreateCourseFolder(courseId);
  const { mutateAsync: uploadFiles } = useUploadCourseFiles(courseId);
  const directoryId = route.params?.directoryId ?? null;
  const tree = useMemo(() => filesQuery.data ?? [], [filesQuery.data]);
  const activeDirectory = directoryId
    ? findDirectoryEntry(tree, directoryId)
    : undefined;
  const locationLabel = activeDirectory?.name ?? t('courseFilesTab.title');

  const { files, directories, entriesById } = useMemo(() => {
    const content = getDirectoryContent(tree, directoryId);
    const fileEntries: FileEntry[] = [];
    const directoryEntries: Directory[] = [];
    content.forEach(entry => {
      if (isDirectoryEntry(entry)) {
        directoryEntries.push({ id: entry.id, name: entry.name, files: [] });
      } else {
        fileEntries.push({
          id: entry.id,
          name: entry.name,
          date: entry.createdAt.toISOString(),
          size: entry.sizeInKiloBytes * 1024,
          mimeType: entry.mimeType,
        });
      }
    });
    return {
      files: fileEntries,
      directories: directoryEntries,
      entriesById: new Map(content.map(entry => [entry.id, entry])),
    };
  }, [tree, directoryId]);

  const {
    search,
    setSearch,
    sortOptions,
    onPressSortOption,
    sortedFiles,
    sortedDirectories,
    startDownload,
    openFile,
    getFileStatus,
  } = useFileManagement({
    courseId,
    files,
    directories,
    storageKey: String(courseId),
  });

  const onPressSortAction = useCallback(
    ({ nativeEvent: { event } }: NativeActionEvent) => onPressSortOption(event),
    [onPressSortOption],
  );

  const uploadFromDevice = useCallback(async () => {
    let picked;
    try {
      picked = await pick({ allowMultiSelection: true });
    } catch (error) {
      if (
        isErrorWithCode(error) &&
        error.code === errorCodes.OPERATION_CANCELED
      )
        return;
      Alert.alert(t('common.error'));
      return;
    }
    try {
      await uploadFiles({
        files: picked.map(file => ({
          uri: file.uri,
          name: file.name ?? file.uri.split('/').pop() ?? '',
          type: file.type ?? 'application/octet-stream',
        })),
        parentId: directoryId ?? undefined,
      });
      setFeedback({
        text: t('courseFilesTab.filesUploaded', { count: picked.length }),
      });
    } catch {
      Alert.alert(t('common.error'));
    }
  }, [directoryId, setFeedback, t, uploadFiles]);

  const handleCreateFolder = async (name: string) => {
    try {
      await createFolder({ name, parentId: directoryId });
      setIsNewFolderVisible(false);
    } catch {
      Alert.alert(t('common.error'));
    }
  };

  const openMultiSelect = useCallback(
    (initialSelectedIds?: string[]) =>
      navigation.navigate('CourseFileMultiSelectScreen', {
        courseId,
        directoryId: directoryId ?? undefined,
        initialSelectedIds,
      }),
    [courseId, directoryId, navigation],
  );

  const menuActions: MenuAction[] = useMemo(
    () => [
      {
        id: MANAGE_ACTIONS.SELECT,
        title: t('courseFilesTab.select'),
        image: Platform.select({ ios: 'checkmark.circle' }),
      },
      {
        id: MANAGE_ACTIONS.NEW_FOLDER,
        title: activeDirectory
          ? t('courseFilesTab.newSubfolder')
          : t('courseFilesTab.newFolder'),
        image: Platform.select({ ios: 'folder.badge.plus' }),
      },
      {
        id: MANAGE_ACTIONS.UPLOAD,
        title: t('courseFilesTab.uploadHere'),
        image: Platform.select({ ios: 'plus' }),
      },
    ],
    [activeDirectory, t],
  );

  const onPressMenuAction = useCallback(
    ({ nativeEvent: { event } }: NativeActionEvent) => {
      if (event === MANAGE_ACTIONS.SELECT) openMultiSelect();
      if (event === MANAGE_ACTIONS.NEW_FOLDER) setIsNewFolderVisible(true);
      if (event === MANAGE_ACTIONS.UPLOAD) uploadFromDevice();
    },
    [openMultiSelect, uploadFromDevice],
  );

  const promptOverwriteDownload = useCallback(
    (fileId: string) => {
      Alert.alert(
        t('courseFilesTab.download'),
        t('courseFilesTab.overwriteMessage'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('common.confirm'),
            isPreferred: true,
            onPress: () => startDownload(fileId),
          },
        ],
      );
    },
    [startDownload, t],
  );

  useEffect(() => {
    if (activeDirectory) {
      navigation.setOptions({
        headerShown: true,
        headerTitle: activeDirectory.name,
        headerLeft:
          Platform.OS === 'ios'
            ? () => (
                <TextButton onPress={() => navigation.goBack()}>
                  {t('common.back')}
                </TextButton>
              )
            : undefined,
      });
      return;
    }
    navigation.setOptions({ headerShown: false, headerTitle: '' });
  }, [activeDirectory, navigation, t]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const teachingStackNavigation = navigation.getParent()?.getParent();
    if (!teachingStackNavigation) return;
    teachingStackNavigation.setOptions({ headerShown: !activeDirectory });
    return () => {
      teachingStackNavigation.setOptions({ headerShown: true });
    };
  }, [activeDirectory, navigation]);

  return (
    <View
      style={[
        styles.screen,
        Platform.OS === 'ios' &&
          activeDirectory && { paddingTop: headerHeight + spacing[2] },
      ]}
    >
      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[paddingHorizontal, styles.scrollContent]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl queries={[filesQuery]} manual />}
      >
        <View style={styles.searchBar}>
          <TranslucentTextField
            autoCorrect={false}
            leadingIcon={faSearch}
            value={search}
            onChangeText={setSearch}
            style={GlobalStyles.grow}
            containerStyle={styles.searchField}
            label={t('courseDirectoryScreen.search')}
            editable
            isClearable={search.length > 0}
            onClear={() => setSearch('')}
          />
        </View>

        <Row
          mh={4}
          justify="space-between"
          align="center"
          style={styles.filterRow}
        >
          <StatefulMenuView
            actions={sortOptions}
            onPressAction={onPressSortAction}
            onOpenMenu={() => setSortOpen(true)}
            onCloseMenu={() => setSortOpen(false)}
          >
            <Row align="center" gap={1}>
              <Text weight="semibold" style={styles.filterLabel}>
                {sortOptions.find(action => action.state === 'on')?.title}
              </Text>
              <Icon
                icon={isSortOpen ? faChevronUp : faChevronDown}
                size={fontSizes.sm}
                color={palettes.primary[400]}
              />
            </Row>
          </StatefulMenuView>
          <StatefulMenuView
            actions={menuActions}
            onPressAction={onPressMenuAction}
          >
            <IconButton
              icon={faEllipsis}
              color={palettes.primary[400]}
              size={fontSizes.lg}
              iconPadding={spacing[1.5]}
              style={styles.moreButton}
              accessibilityLabel={t('common.moreOptions')}
            />
          </StatefulMenuView>
        </Row>

        <OverviewList
          dividers
          indented
          style={styles.list}
          emptyStateText={
            filesQuery.isLoading ? undefined : t('courseFilesTab.empty')
          }
        >
          {sortedDirectories.map(directory => {
            const entry = entriesById.get(directory.id);
            return (
              <ListItem
                key={directory.id}
                title={directory.name}
                subtitle={entry ? getEntrySubtitle(entry) : undefined}
                leadingItem={
                  <Icon
                    icon={faFolder}
                    size={fontSizes.xl}
                    color={palettes.secondary[500]}
                  />
                }
                isAction
                onPress={() =>
                  navigation.push('CourseFolderFilesScreen', {
                    courseId,
                    directoryId: directory.id,
                  })
                }
                onLongPress={() => openMultiSelect([directory.id])}
              />
            );
          })}
          {sortedFiles.map(file => {
            const entry = entriesById.get(file.id);
            const status = getFileStatus(file.id);
            const onActionPress =
              status === 'idle'
                ? () => startDownload(file.id)
                : status === 'downloaded'
                  ? () => promptOverwriteDownload(file.id)
                  : undefined;
            return (
              <FileListItem
                key={file.id}
                title={file.name}
                subtitle={entry ? getEntrySubtitle(entry) : undefined}
                mimeType={file.mimeType}
                isDownloaded={status === 'downloaded'}
                onPress={
                  status === 'syncing' ? undefined : () => openFile(file.id)
                }
                onLongPress={() => openMultiSelect([file.id])}
                trailingItem={
                  <IconButton
                    icon={status === 'syncing' ? faArrowsRotate : faDownload}
                    size={fontSizes.md}
                    color={colors.secondaryText}
                    adjustSpacing="right"
                    onPress={onActionPress}
                    disabled={!onActionPress}
                    accessibilityLabel={t('courseFilesTab.download')}
                  />
                }
              />
            );
          })}
        </OverviewList>
        <BottomBarSpacer />
      </ScrollView>

      <NewFolderModal
        visible={isNewFolderVisible}
        location={locationLabel}
        onClose={() => setIsNewFolderVisible(false)}
        onSubmit={handleCreateFolder}
      />
    </View>
  );
};

const createStyles = ({ colors, spacing, palettes, fontSizes }: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingTop: spacing[4],
    },
    searchBar: {
      marginHorizontal: spacing[4],
    },
    searchField: {
      marginHorizontal: 0,
      marginTop: spacing[2],
    },
    filterRow: {
      marginTop: spacing[2],
      marginBottom: spacing[2],
    },
    filterLabel: {
      color: palettes.primary[400],
      fontSize: fontSizes.sm,
      marginLeft: spacing[3],
    },
    moreButton: {
      marginRight: spacing[1],
    },
    list: {
      marginHorizontal: spacing[4],
      marginTop: 0,
    },
  });
