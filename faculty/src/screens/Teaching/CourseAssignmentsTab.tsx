import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { faInbox } from '@fortawesome/free-solid-svg-icons';
import {
  BottomBarSpacer,
  EmptyState,
  OverviewList,
  RefreshControl,
  Theme,
  useStylesheet,
} from '@polito/lib/ui';

import { AssignmentListItem } from '../../core/components/AssignmentListItem';
import { useGetFacultyCourseAssignments } from '../../core/queries/facultyCourseHooks';
import { useCourseContext } from './CourseContext';

export const CourseAssignmentsTab = () => {
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);
  const courseId = useCourseContext();
  const assignmentsQuery = useGetFacultyCourseAssignments(courseId);
  const assignments = assignmentsQuery.data ?? [];

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl queries={[assignmentsQuery]} manual />}
    >
      {assignmentsQuery.isLoading ? null : assignments.length === 0 ? (
        <EmptyState
          icon={faInbox}
          message={t('courseAssignmentsTab.emptyState')}
        />
      ) : (
        <OverviewList indented rounded>
          {assignments.map(assignment => (
            <AssignmentListItem
              key={assignment.id}
              courseId={courseId}
              assignment={assignment}
            />
          ))}
        </OverviewList>
      )}
      <BottomBarSpacer />
    </ScrollView>
  );
};

const createStyles = ({ spacing }: Theme) =>
  StyleSheet.create({
    content: {
      paddingTop: spacing[4],
    },
  });
