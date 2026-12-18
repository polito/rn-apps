import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  faArrowDown,
  faChevronRight,
  faPlus,
} from '@fortawesome/free-solid-svg-icons';
import { useFeedbackContext } from '@polito/lib/core';
import {
  CtaButton,
  DirectoryListItem,
  IconButton,
  IndentedDivider,
  OverviewList,
  Row,
  Text,
  TextButton,
  Theme,
  useHideTabs,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import {
  useCreateCourseFolder,
  useGetFacultyCourseFiles,
  useMoveCourseItems,
} from '../../../core/queries/facultyCourseHooks';
import { NewFolderModal } from '../components/NewFolderModal';
import { FileStackParamList } from '../navigation/FileNavigator';
import {
  getBlockedDirectoryIds,
  getDirectoryContent,
  getSubdirectories,
} from '../utils/fileTree';

type Props = NativeStackScreenProps<
  FileStackParamList,
  'CourseFilesMoveScreen'
>;

type DirectoryCrumb = { id: string; name: string };

export const CourseFilesMoveScreen = ({ navigation, route }: Props) => {
  const { courseId, fileIds, directoryIds } = route.params;
  const { t } = useTranslation();
  const { palettes, fontSizes } = useTheme();
  const styles = useStylesheet(createStyles);
  const { setFeedback } = useFeedbackContext();
  const filesQuery = useGetFacultyCourseFiles(courseId);
  const { mutateAsync: moveItems, isPending: isMoving } =
    useMoveCourseItems(courseId);
  const { mutateAsync: createFolder } = useCreateCourseFolder(courseId);
  const [path, setPath] = useState<DirectoryCrumb[]>([]);
  const [isNewFolderVisible, setIsNewFolderVisible] = useState(false);
  const allowExitRef = useRef(false);

  useHideTabs();

  const tree = useMemo(() => filesQuery.data ?? [], [filesQuery.data]);
  const currentDirectory = path[path.length - 1];
  const currentDirectoryId = currentDirectory?.id ?? null;
  const currentLabel = currentDirectory?.name ?? t('courseFilesTab.title');
  const itemIds = useMemo(
    () => [...fileIds, ...directoryIds],
    [fileIds, directoryIds],
  );

  const isSameLocation = useMemo(() => {
    const content = getDirectoryContent(tree, currentDirectoryId);
    return itemIds.every(id => content.some(entry => entry.id === id));
  }, [tree, currentDirectoryId, itemIds]);
  const canMove = itemIds.length > 0 && !isSameLocation && !isMoving;

  const subdirectories = useMemo(() => {
    const blocked = getBlockedDirectoryIds(tree, directoryIds);
    return getSubdirectories(tree, currentDirectoryId).filter(
      directory => !blocked.has(directory.id),
    );
  }, [tree, currentDirectoryId, directoryIds]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    navigation.setOptions({ headerTitle: currentLabel });
  }, [currentLabel, navigation]);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', event => {
        if (allowExitRef.current || !path.length) return;
        event.preventDefault();
        setPath(prev => prev.slice(0, -1));
      }),
    [navigation, path.length],
  );

  const handleCreateFolder = async (name: string) => {
    try {
      await createFolder({ name, parentId: currentDirectoryId });
      setIsNewFolderVisible(false);
    } catch {
      Alert.alert(t('common.error'));
    }
  };

  const moveHere = async () => {
    if (!canMove) return;
    try {
      await moveItems({ itemIds, destinationFolderId: currentDirectoryId });
      setFeedback({
        text: t('courseFilesTab.movedFeedback', {
          count: itemIds.length,
          folder: currentLabel,
        }),
      });
      allowExitRef.current = true;
      navigation.pop(2);
    } catch {
      Alert.alert(t('common.error'));
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {Platform.OS === 'ios' ? (
        <Row justify="space-between" align="center" ph={5} pv={2}>
          <TextButton onPress={() => navigation.goBack()}>
            {path.length ? t('common.back') : t('common.close')}
          </TextButton>
          <Text variant="subHeading" accessibilityRole="header">
            {currentLabel}
          </Text>
          <View style={styles.headerSpacer} />
        </Row>
      ) : null}

      <FlatList
        data={subdirectories}
        keyExtractor={item => item.id}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={Platform.select({ ios: IndentedDivider })}
        renderItem={({ item, index }) => (
          <DirectoryListItem
            title={item.name}
            onPress={() =>
              setPath(prev => [...prev, { id: item.id, name: item.name }])
            }
            accessibilityHint={t('courseFilesTab.openFolder', {
              name: item.name,
            })}
            containerStyle={[
              styles.row,
              index === 0 && styles.firstRow,
              index === subdirectories.length - 1 && styles.lastRow,
            ]}
            trailingItem={
              <IconButton
                icon={faChevronRight}
                color={palettes.gray[500]}
                size={fontSizes.md}
                adjustSpacing="right"
                accessible={false}
                importantForAccessibility="no"
              />
            }
          />
        )}
        ListEmptyComponent={
          <OverviewList emptyStateText={t('courseFilesTab.noSubfolders')} />
        }
      />

      <Row gap={3} style={styles.ctaRow}>
        <CtaButton
          title={t('courseFilesTab.newFolder')}
          icon={faPlus}
          variant="outlined"
          absolute={false}
          disabled={isMoving}
          action={() => setIsNewFolderVisible(true)}
          containerStyle={styles.ctaButtonContainer}
        />
        <CtaButton
          title={t('courseFilesTab.moveHere')}
          icon={faArrowDown}
          absolute={false}
          loading={isMoving}
          disabled={!canMove}
          accessibilityHint={t('courseFilesTab.moveHereHint', {
            folder: currentLabel,
          })}
          action={moveHere}
          containerStyle={styles.ctaButtonContainer}
        />
      </Row>

      <NewFolderModal
        visible={isNewFolderVisible}
        location={currentLabel}
        onClose={() => setIsNewFolderVisible(false)}
        onSubmit={handleCreateFolder}
      />
    </SafeAreaView>
  );
};

const createStyles = ({ colors, spacing, shapes }: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    headerSpacer: {
      width: spacing[12],
    },
    list: {
      flex: 1,
    },
    listContent: {
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[3],
    },
    row: {
      backgroundColor: colors.surface,
    },
    firstRow: {
      borderTopLeftRadius: shapes.lg,
      borderTopRightRadius: shapes.lg,
    },
    lastRow: {
      borderBottomLeftRadius: shapes.lg,
      borderBottomRightRadius: shapes.lg,
    },
    ctaRow: {
      paddingHorizontal: spacing[1],
    },
    ctaButtonContainer: {
      flex: 1,
    },
  });
