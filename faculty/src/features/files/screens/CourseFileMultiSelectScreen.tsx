import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { faFolder } from '@fortawesome/free-regular-svg-icons';
import {
  faArrowRightToBracket,
  faEllipsisVertical,
  faSearch,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import { CourseDirectoryEntry } from '@polito/faculty-api-client';
import { MENU_ACTIONS } from '@polito/lib/features/courses';
import {
  Checkbox,
  CtaButton,
  FileListItem,
  GlobalStyles,
  Icon,
  IconButton,
  ListItem,
  OverviewList,
  Row,
  StatefulMenuView,
  TextButton,
  Theme,
  TranslucentTextField,
  useHideTabs,
  useSafeAreaSpacing,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { NativeActionEvent } from '@react-native-menu/menu';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import {
  useDeleteCourseItems,
  useGetFacultyCourseFiles,
} from '../../../core/queries/facultyCourseHooks';
import { FileStackParamList } from '../navigation/FileNavigator';
import {
  getDirectoryContent,
  getEntrySubtitle,
  isDirectoryEntry,
} from '../utils/fileTree';

type Props = NativeStackScreenProps<
  FileStackParamList,
  'CourseFileMultiSelectScreen'
>;

const MODIFY_FILE_ACTION = 'modifyFile';

export const CourseFileMultiSelectScreen = ({ route, navigation }: Props) => {
  const { courseId, directoryId, initialSelectedIds } = route.params;
  const { t } = useTranslation();
  const filesQuery = useGetFacultyCourseFiles(courseId);
  const { mutateAsync: deleteItems } = useDeleteCourseItems(courseId);
  const { fontSizes, palettes } = useTheme();
  const styles = useStylesheet(createStyles);
  const { paddingHorizontal } = useSafeAreaSpacing();
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(initialSelectedIds),
  );

  useHideTabs();

  const entries = useMemo(
    () =>
      [...getDirectoryContent(filesQuery.data ?? [], directoryId)].sort(
        (a, b) => Number(isDirectoryEntry(b)) - Number(isDirectoryEntry(a)),
      ),
    [filesQuery.data, directoryId],
  );

  const listData = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(entry => entry.name.toLowerCase().includes(q));
  }, [entries, searchFilter]);

  const selectedEntries = useMemo(
    () => entries.filter(entry => selectedIds.has(entry.id)),
    [entries, selectedIds],
  );
  const selectedFileIds = selectedEntries
    .filter(entry => !isDirectoryEntry(entry))
    .map(entry => entry.id);
  const selectedDirectoryIds = selectedEntries
    .filter(isDirectoryEntry)
    .map(entry => entry.id);
  const selectedCount = selectedEntries.length;
  const allSelected = entries.length > 0 && selectedCount === entries.length;
  const singleSelectedFileId =
    selectedCount === 1 && selectedFileIds.length === 1
      ? selectedFileIds[0]
      : undefined;

  const toggleEntry = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    setSelectedIds(
      allSelected ? new Set() : new Set(entries.map(entry => entry.id)),
    );
  }, [allSelected, entries]);

  const handleMovePress = () =>
    navigation.navigate('CourseFilesMoveScreen', {
      courseId,
      fileIds: selectedFileIds,
      directoryIds: selectedDirectoryIds,
    });

  const handleDeletePress = () =>
    Alert.alert(
      t('courseFilesTab.deleteFromDeviceTitle'),
      undefined,
      [
        {
          text: t('courseFilesTab.deleteLocalFile'),
          onPress: () => navigation.goBack(),
        },
        {
          text: t('courseFilesTab.deleteForStudents'),
          style: 'destructive',
          onPress: () =>
            deleteItems({
              fileIds: selectedFileIds,
              directoryIds: selectedDirectoryIds,
            })
              .then(() => navigation.goBack())
              .catch(() => Alert.alert(t('common.error'))),
        },
        { text: t('common.cancel'), style: 'cancel' },
      ],
      { cancelable: true },
    );

  const headerMenuActions = useMemo(
    () => [
      ...(Platform.OS === 'android'
        ? [
            {
              id: MENU_ACTIONS.SELECT_ALL,
              title: allSelected
                ? t('common.deselectAll')
                : t('common.selectAll'),
            },
          ]
        : []),
      ...(singleSelectedFileId
        ? [
            {
              id: MODIFY_FILE_ACTION,
              title: t('courseFilesTab.modifyFileTitle'),
            },
          ]
        : []),
    ],
    [allSelected, singleSelectedFileId, t],
  );

  const onHeaderMenuAction = useCallback(
    ({ nativeEvent: { event } }: NativeActionEvent) => {
      if (event === MENU_ACTIONS.SELECT_ALL) toggleSelectAll();
      if (event === MODIFY_FILE_ACTION && singleSelectedFileId) {
        navigation.navigate('ModifyFileScreen', {
          courseId,
          fileId: singleSelectedFileId,
        });
      }
    },
    [courseId, navigation, singleSelectedFileId, toggleSelectAll],
  );

  const headerMenu = useMemo(
    () =>
      headerMenuActions.length ? (
        <StatefulMenuView
          actions={headerMenuActions}
          onPressAction={onHeaderMenuAction}
        >
          <IconButton
            icon={faEllipsisVertical}
            color={palettes.primary[400]}
            size={fontSizes.lg}
            accessibilityLabel={t('common.moreOptions')}
          />
        </StatefulMenuView>
      ) : null,
    [fontSizes.lg, headerMenuActions, onHeaderMenuAction, palettes.primary, t],
  );

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    navigation.setOptions({ headerRight: () => headerMenu });
  }, [navigation, headerMenu]);

  const renderCheckbox = (entry: CourseDirectoryEntry) => (
    <Checkbox
      isChecked={selectedIds.has(entry.id)}
      onPress={() => toggleEntry(entry.id)}
      textStyle={styles.checkboxText}
      containerStyle={styles.checkboxContainer}
    />
  );

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {Platform.OS === 'ios' ? (
        <Row justify="space-between" align="center" ph={5} pv={2}>
          <TextButton onPress={() => navigation.goBack()}>
            {t('common.close')}
          </TextButton>
          <Row align="center">
            <TextButton onPress={toggleSelectAll}>
              {allSelected ? t('common.deselectAll') : t('common.selectAll')}
            </TextButton>
            {headerMenu}
          </Row>
        </Row>
      ) : null}

      <View style={[styles.searchBarWrap, paddingHorizontal]}>
        <TranslucentTextField
          autoCorrect={false}
          leadingIcon={faSearch}
          value={searchFilter}
          onChangeText={setSearchFilter}
          style={[GlobalStyles.grow, styles.textField]}
          containerStyle={styles.searchField}
          label={t('courseDirectoryScreen.search')}
          editable
          isClearable={!!searchFilter}
          onClear={() => setSearchFilter('')}
        />
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.list}
          contentContainerStyle={[paddingHorizontal, styles.listContent]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <OverviewList
            dividers
            indented
            style={styles.overviewList}
            emptyStateText={t('courseFilesTab.empty')}
          >
            {listData.map(entry =>
              isDirectoryEntry(entry) ? (
                <ListItem
                  key={entry.id}
                  title={entry.name}
                  subtitle={getEntrySubtitle(entry)}
                  leadingItem={
                    <Icon
                      icon={faFolder}
                      size={fontSizes.xl}
                      color={palettes.secondary[500]}
                    />
                  }
                  onPress={() => toggleEntry(entry.id)}
                  accessibilityState={{ checked: selectedIds.has(entry.id) }}
                  trailingItem={renderCheckbox(entry)}
                />
              ) : (
                <FileListItem
                  key={entry.id}
                  title={entry.name}
                  subtitle={getEntrySubtitle(entry)}
                  mimeType={entry.mimeType}
                  onPress={() => toggleEntry(entry.id)}
                  accessibilityState={{ checked: selectedIds.has(entry.id) }}
                  trailingItem={renderCheckbox(entry)}
                />
              ),
            )}
          </OverviewList>
        </ScrollView>

        <Row
          justify="center"
          align="stretch"
          gap={2}
          ph={5}
          pv={2}
          style={styles.ctaRow}
        >
          <CtaButton
            title={t('courseFilesTab.delete')}
            action={handleDeletePress}
            icon={faTrash}
            destructive
            variant="outlined"
            disabled={selectedCount === 0}
            absolute={false}
            containerStyle={styles.ctaButtonContainer}
            style={styles.ctaButton}
            textStyle={styles.ctaButtonText}
          />
          <CtaButton
            title={t('courseFilesTab.moveCount', { count: selectedCount })}
            action={handleMovePress}
            icon={faArrowRightToBracket}
            disabled={selectedCount === 0}
            absolute={false}
            containerStyle={styles.ctaButtonContainer}
            style={styles.ctaButton}
            textStyle={styles.ctaButtonText}
          />
        </Row>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const createStyles = ({ colors, spacing, shapes }: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    searchBarWrap: {
      paddingTop: spacing[4],
    },
    searchField: {
      marginHorizontal: spacing[4],
      marginTop: spacing[2],
    },
    textField: {
      borderRadius: shapes.lg,
    },
    keyboardAvoiding: {
      flex: 1,
      minHeight: 0,
      gap: spacing[2],
    },
    list: {
      flex: 1,
      minHeight: 0,
    },
    listContent: {
      paddingTop: spacing[2],
    },
    overviewList: {
      marginHorizontal: spacing[4],
      marginTop: 0,
    },
    checkboxText: {
      marginHorizontal: 0,
    },
    checkboxContainer: {
      marginHorizontal: 0,
      marginVertical: spacing[2],
    },
    ctaRow: {
      backgroundColor: colors.background,
    },
    ctaButtonContainer: {
      flex: 1,
      padding: 0,
    },
    ctaButton: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: spacing[3],
    },
    ctaButtonText: {
      flexShrink: 1,
    },
  });
