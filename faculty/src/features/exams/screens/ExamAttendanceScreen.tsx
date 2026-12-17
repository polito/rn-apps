import { useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { faInbox } from '@fortawesome/free-solid-svg-icons';
import { useFeedbackContext } from '@polito/lib/core';
import { EmptyState, TextButton, useHideTabs } from '@polito/lib/ui';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { ExamAttendanceCard } from '../components/ExamAttendanceCard';
import { ExamAttendanceCounters } from '../components/ExamAttendanceCounters';
import { ExamStudentFilters } from '../components/ExamStudentFilters';
import { ExamStudentsFlatList } from '../components/ExamStudentsFlatList';
import { ExamStudentsSheet } from '../components/ExamStudentsSheet';
import { useExam, useExams } from '../contexts/ExamsContext';
import { useStudentSearch } from '../hooks/useStudentSearch';
import { ExamsStackParamList } from '../navigation/ExamsScreens';
import { useCheckExamAttendance } from '../queries/examHooks';
import { ExamAttendanceStatus } from '../types/exams';

type Props = NativeStackScreenProps<ExamsStackParamList, 'ExamAttendance'>;

export const ExamAttendanceScreen = ({ navigation, route }: Props) => {
  useHideTabs();
  const { id } = route.params;
  const { t } = useTranslation();
  const { setFeedback } = useFeedbackContext();
  const { saveAttendance } = useExams();
  const { exam, bookedStudents } = useExam(id);
  const checkAttendance = useCheckExamAttendance(id);
  const [attendance, setAttendance] = useState<
    Record<string, ExamAttendanceStatus>
  >(() => ({ ...exam?.attendance }));
  const { searchText, setSearchText, filter, setFilter, filteredStudents } =
    useStudentSearch(bookedStudents, attendance);

  useLayoutEffect(() => {
    if (!exam) return;
    navigation.setOptions({
      headerRight: () => (
        <TextButton
          accessibilityRole="button"
          accessibilityHint={t('examAttendanceScreen.confirmHint')}
          disabled={checkAttendance.isPending}
          onPress={async () => {
            if (exam.fromApi) {
              try {
                await checkAttendance.mutateAsync(
                  bookedStudents.map(student => ({
                    studentId: student.id,
                    isPresent: attendance[student.id]
                      ? attendance[student.id] === 'present'
                      : null,
                    isWithdrawn: attendance[student.id] === 'withdrawn',
                  })),
                );
              } catch {
                setFeedback({
                  text: t('examAttendanceScreen.saveError'),
                  isError: true,
                });
                return;
              }
            }
            saveAttendance(exam.id, attendance);
            setFeedback({ text: t('examAttendanceScreen.saved') });
            navigation.goBack();
          }}
        >
          {t('common.confirm')}
        </TextButton>
      ),
    });
  }, [
    attendance,
    checkAttendance,
    exam,
    navigation,
    saveAttendance,
    setFeedback,
    t,
    bookedStudents,
  ]);

  if (!exam) {
    return <EmptyState icon={faInbox} message={t('examScreen.notFound')} />;
  }

  const onChange = (studentId: string, status: ExamAttendanceStatus) =>
    setAttendance(prev => ({ ...prev, [studentId]: status }));

  return (
    <ExamStudentsSheet
      scrollable={false}
      searchText={searchText}
      onChangeSearch={setSearchText}
      filters={
        <ExamStudentFilters
          filters={['all', 'specialNeeds', 'present', 'absent', 'withdrawn']}
          value={filter}
          onChange={setFilter}
        />
      }
    >
      <ExamStudentsFlatList
        students={filteredStudents}
        emptyStateText={t('examStudentsList.noStudentsFound')}
        header={
          <ExamAttendanceCounters
            students={bookedStudents}
            attendance={attendance}
          />
        }
        renderStudent={(student, index) => (
          <ExamAttendanceCard
            student={student}
            status={attendance[student.id]}
            highlight={searchText}
            index={index}
            total={filteredStudents.length}
            onChange={onChange}
          />
        )}
      />
    </ExamStudentsSheet>
  );
};
