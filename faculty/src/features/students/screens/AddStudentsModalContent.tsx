import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { faCircleUser } from '@fortawesome/free-regular-svg-icons';
import {
  faCheck,
  faMinus,
  faPlus,
  faSearch,
} from '@fortawesome/free-solid-svg-icons';
import { FacultyCourseStudentOverview } from '@polito/faculty-api-client';
import { useDebounceValue, useFeedbackContext } from '@polito/lib/core';
import { HighlightedText } from '@polito/lib/features/people';
import {
  CtaButton,
  GlobalStyles,
  Icon,
  ListItem,
  OverviewList,
  Row,
  TextButton,
  Theme,
  TranslucentTextField,
  useHideTabs,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import {
  useEnrollStudentsInCourse,
  useSearchEnrollableStudents,
} from '../../../core/queries/facultyCourseHooks';
import type { StudentsStackParamList } from '../navigation/StudentsNavigator';

type Props = NativeStackScreenProps<StudentsStackParamList, 'AddStudents'>;

export const AddStudentsModalContent = ({ navigation, route }: Props) => {
  const { courseId } = route.params;
  useHideTabs();
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);
  const { palettes, dark } = useTheme();
  const { setFeedback } = useFeedbackContext();
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounceValue(searchText, 500);
  const searchQuery = useSearchEnrollableStudents(courseId, debouncedSearch);
  const { mutateAsync: enrollStudents, isPending: isEnrolling } =
    useEnrollStudentsInCourse(courseId);
  const [selectedStudents, setSelectedStudents] = useState<
    FacultyCourseStudentOverview[]
  >([]);
  const isConfirmEnabled = selectedStudents.length > 0 && !isEnrolling;

  const selectedIds = useMemo(
    () => new Set(selectedStudents.map(student => student.id)),
    [selectedStudents],
  );
  const filteredStudents = useMemo(
    () =>
      (searchQuery.data ?? []).filter(student => !selectedIds.has(student.id)),
    [searchQuery.data, selectedIds],
  );

  const handleAdd = (student: FacultyCourseStudentOverview) => {
    setSelectedStudents(prev => [...prev, student]);
  };

  const handleRemove = (student: FacultyCourseStudentOverview) => {
    setSelectedStudents(prev => prev.filter(s => s.id !== student.id));
  };

  const handleConfirm = useCallback(() => {
    enrollStudents(selectedStudents.map(student => student.id))
      .then(() => navigation.goBack())
      .catch(() => setFeedback({ text: t('common.error'), isError: true }));
  }, [enrollStudents, navigation, selectedStudents, setFeedback, t]);

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      {Platform.OS === 'ios' ? (
        <View style={styles.header}>
          <TextButton onPress={() => navigation.goBack()}>
            {t('common.close')}
          </TextButton>
        </View>
      ) : null}

      <View style={styles.searchBarWrap}>
        <Row align="center" style={styles.searchBar}>
          <TranslucentTextField
            autoCorrect={false}
            leadingIcon={faSearch}
            value={searchText}
            onChangeText={setSearchText}
            style={[GlobalStyles.grow, styles.textField]}
            containerStyle={styles.searchField}
            label={t('other.lookForStudent')}
            editable
            isClearable={searchText.length > 0}
            onClear={() => setSearchText('')}
            onClearLabel={t('contactsScreen.clearSearch')}
          />
        </Row>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {selectedStudents.length > 0 && (
            <OverviewList
              dividers
              indented
              style={[
                styles.list,
                styles.selectedList,
                dark && styles.selectedListDark,
              ]}
            >
              {selectedStudents.map(student => (
                <ListItem
                  key={student.id}
                  title={
                    <HighlightedText
                      text={`${student.firstName} ${student.lastName}`}
                      highlight={searchText}
                    />
                  }
                  subtitle={student.username}
                  leadingItem={
                    <Icon
                      icon={faCircleUser}
                      size={20}
                      color={dark ? palettes.gray[50] : palettes.primary[700]}
                    />
                  }
                  trailingItem={
                    <Icon
                      icon={faMinus}
                      size={16}
                      color={dark ? palettes.gray[400] : palettes.primary[600]}
                    />
                  }
                  onPress={() => handleRemove(student)}
                />
              ))}
            </OverviewList>
          )}

          {filteredStudents.length > 0 ? (
            <OverviewList
              dividers
              indented
              style={[
                styles.list,
                selectedStudents.length > 0 && styles.availableListWithSelected,
              ]}
            >
              {filteredStudents.map(student => (
                <ListItem
                  key={student.id}
                  title={
                    <HighlightedText
                      text={`${student.firstName} ${student.lastName}`}
                      highlight={searchText}
                    />
                  }
                  subtitle={student.username}
                  leadingItem={
                    <Icon
                      icon={faCircleUser}
                      size={20}
                      color={dark ? palettes.gray[50] : palettes.primary[700]}
                    />
                  }
                  trailingItem={
                    <Icon
                      icon={faPlus}
                      size={16}
                      color={dark ? palettes.gray[400] : palettes.primary[600]}
                    />
                  }
                  onPress={() => handleAdd(student)}
                />
              ))}
            </OverviewList>
          ) : debouncedSearch.trim() && !searchQuery.isFetching ? (
            <OverviewList
              emptyStateText={t('other.noStudentsFound')}
              style={[
                styles.list,
                selectedStudents.length > 0 && styles.availableListWithSelected,
              ]}
            />
          ) : null}
        </ScrollView>

        <View style={styles.ctaRow}>
          <CtaButton
            title={t('other.confirm', { defaultValue: 'Confirm' })}
            action={handleConfirm}
            icon={faCheck}
            disabled={!isConfirmEnabled}
            absolute={false}
            containerStyle={styles.ctaButtonContainer}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const createStyles = ({ colors, spacing, palettes, shapes }: Theme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: spacing[5],
      paddingVertical: spacing[2],
    },
    searchBarWrap: {
      overflow: 'hidden',
      paddingTop: spacing[3],
    },
    searchBar: {
      paddingBottom: spacing[2],
    },
    textField: {
      borderRadius: shapes.lg,
    },
    searchField: {
      marginHorizontal: spacing[5],
    },
    keyboardAvoiding: {
      flex: 1,
      minHeight: 0,
    },
    scroll: {
      flex: 1,
      minHeight: 0,
    },
    content: {
      paddingBottom: spacing[4],
    },
    list: {
      marginHorizontal: spacing[5],
    },
    selectedList: {
      backgroundColor: palettes.gray[200],
    },
    selectedListDark: {
      backgroundColor: palettes.gray[600],
    },
    availableListWithSelected: {
      marginTop: spacing[3],
    },
    ctaRow: {
      backgroundColor: colors.background,
      paddingHorizontal: spacing[5],
      paddingTop: spacing[2],
      paddingBottom: spacing[4],
    },
    ctaButtonContainer: {
      paddingTop: 0,
      paddingHorizontal: 0,
      paddingBottom: 0,
    },
  });
