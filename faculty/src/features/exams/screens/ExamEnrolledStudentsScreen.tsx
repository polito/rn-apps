import { useLayoutEffect, useMemo, useState, useTransition } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { faClipboardCheck, faInbox } from '@fortawesome/free-solid-svg-icons';
import { CtaButton, EmptyState, Theme, useStylesheet } from '@polito/lib/ui';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useGetFacultyCourseStudents } from '../../../core/queries/facultyCourseHooks';
import { ExamEnrolledStudentListItem } from '../components/ExamEnrolledStudentListItem';
import { ExamEnrolledSummary } from '../components/ExamEnrolledSummary';
import { ExamHeaderMenuButton } from '../components/ExamHeaderMenuButton';
import { ExamStudentFilters } from '../components/ExamStudentFilters';
import { ExamStudentSearchBar } from '../components/ExamStudentSearchBar';
import { ExamStudentsFlatList } from '../components/ExamStudentsFlatList';
import { useExam } from '../contexts/ExamsContext';
import { useStudentSearch } from '../hooks/useStudentSearch';
import { ExamsStackParamList } from '../navigation/ExamsScreens';
import { StudentSortKey, sortStudents } from '../utils/students';

type Props = NativeStackScreenProps<
  ExamsStackParamList,
  'ExamEnrolledStudents'
>;

export const ExamEnrolledStudentsScreen = ({ navigation, route }: Props) => {
  const { id } = route.params;
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);
  const { exam, bookedStudents, summary, isLoadingStudents } = useExam(id);
  const { data: courseStudents } = useGetFacultyCourseStudents(exam?.courseId);
  const [sort, setSort] = useState<{
    key: StudentSortKey;
    ascending: boolean;
  }>({ key: 'name', ascending: true });
  const [isSorting, startSorting] = useTransition();
  const sortedStudents = useMemo(
    () => sortStudents(bookedStudents, sort.key, sort.ascending),
    [bookedStudents, sort],
  );
  const {
    searchText,
    setSearchText,
    query,
    filter,
    setFilter,
    filteredStudents,
  } = useStudentSearch(sortedStudents);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <ExamHeaderMenuButton
          actions={[
            {
              id: 'contact',
              title: t('examEnrolledStudentsScreen.contactStudents'),
            },
            ...(['name', 'id'] as const).map(key => ({
              id: key,
              title: t(
                key === 'name'
                  ? 'examEnrolledStudentsScreen.sortByName'
                  : 'examEnrolledStudentsScreen.sortById',
              ),
              subtitle: {
                name: ['AA-ZZ', 'ZZ-AA'],
                id: ['123', '321'],
              }[key][sort.key === key && !sort.ascending ? 1 : 0],
              state: sort.key === key ? ('on' as const) : ('off' as const),
            })),
          ]}
          onPressAction={actionId => {
            if (actionId === 'contact') {
              navigation.navigate('ExamMessage', { id });
            } else if (actionId === 'name' || actionId === 'id') {
              startSorting(() =>
                setSort(prev => ({
                  key: actionId,
                  ascending: prev.key === actionId ? !prev.ascending : true,
                })),
              );
            }
          }}
        />
      ),
    });
  }, [id, navigation, sort, t]);

  if (!exam) {
    return <EmptyState icon={faInbox} message={t('examScreen.notFound')} />;
  }

  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <ExamStudentFilters
          filters={[
            'all',
            'firstAttendance',
            'specialNeeds',
            'attendanceDebt',
            'graduating',
          ]}
          value={filter}
          onChange={setFilter}
        />
        <ExamStudentSearchBar value={searchText} onChangeText={setSearchText} />
      </View>
      <ExamStudentsFlatList
        students={filteredStudents}
        loading={isLoadingStudents || isSorting}
        emptyStateText={t('examStudentsList.noStudentsFound')}
        bottomBarSpacer
        header={
          filter === 'all' &&
          !query && (
            <>
              <ExamEnrolledSummary
                summary={summary}
                enrolled={bookedStudents.length}
                total={exam?.capacity}
              />
              <CtaButton
                absolute={false}
                variant="outlined"
                title={t('examScreen.checkAttendance')}
                icon={faClipboardCheck}
                accessibilityHint={t('examScreen.checkAttendanceHint')}
                action={() => navigation.navigate('ExamAttendance', { id })}
                containerStyle={styles.cta}
              />
            </>
          )
        }
        renderStudent={(student, index) => (
          <ExamEnrolledStudentListItem
            student={student}
            highlight={searchText}
            index={index}
            total={filteredStudents.length}
            onPress={() => {
              const courseStudent = courseStudents?.find(
                item => String(item.id) === student.id,
              );
              if (courseStudent) {
                navigation.navigate('StudentContact', {
                  courseId: exam.courseId,
                  studentId: courseStudent.id,
                });
              } else {
                navigation.navigate('ExamStudent', {
                  examId: id,
                  studentId: student.id,
                });
              }
            }}
          />
        )}
      />
    </View>
  );
};

const createStyles = ({ colors, dark, palettes, spacing }: Theme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
    top: {
      paddingBottom: spacing[3],
      gap: spacing[1],
      backgroundColor: dark ? palettes.gray[800] : palettes.gray[100],
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    cta: {
      paddingHorizontal: spacing[4],
      paddingVertical: 0,
    },
  });
