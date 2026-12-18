import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import {
  IndentedDivider,
  OverviewList,
  Section,
  SectionHeader,
  Theme,
  useStylesheet,
} from '@polito/lib/ui';
import { CourseOverview } from '@polito/student-api-client';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useCourses } from '../../core/contexts/CoursesContext';
import { useGetCourses } from '../../core/queries/courseHooks';
import { CourseListItem } from './CourseListItem';
import { TeachingStackParamList } from './TeachingNavigator';
import { getUniqueShortcode } from './TeachingScreen';
import { CourseRole } from './courseRole';

type SectionKey = 'mine' | 'collaborator' | 'manager' | 'viewer' | 'other';

const SECTION_BY_ROLE: Record<string, SectionKey> = {
  owner: 'mine',
  teacher: 'mine',
  collaborator: 'collaborator',
  manager: 'manager',
  viewer: 'viewer',
};

const SECTIONS: { key: SectionKey; title: string; role?: CourseRole }[] = [
  { key: 'mine', title: 'other.myCourses', role: 'owner' },
  {
    key: 'collaborator',
    title: 'coursesScreen.collaboratorCourses',
    role: 'collaborator',
  },
  { key: 'manager', title: 'other.managedCourses', role: 'manager' },
  { key: 'viewer', title: 'coursesScreen.viewerCourses', role: 'viewer' },
  { key: 'other', title: 'coursesScreen.otherCoursesSectionTitle' },
];

export const CoursesScreen = () => {
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);
  const coursesQuery = useGetCourses();
  const { setSelectedCourse } = useCourses();
  const navigation =
    useNavigation<NativeStackNavigationProp<TeachingStackParamList>>();

  const coursesBySection = useMemo(() => {
    const grouped: Partial<Record<SectionKey, CourseOverview[]>> = {};
    (coursesQuery.data ?? []).forEach(course => {
      const key = SECTION_BY_ROLE[course.enrollmentRole as string] ?? 'other';
      (grouped[key] = grouped[key] ?? []).push(course);
    });
    return grouped;
  }, [coursesQuery.data]);

  const sections = SECTIONS.filter(
    section => coursesBySection[section.key]?.length,
  );

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic">
      <View style={styles.sectionsContainer}>
        {sections.length === 0 ? (
          <OverviewList
            loading={coursesQuery.isLoading}
            emptyStateText={t('coursesScreen.emptyState')}
          />
        ) : (
          sections.map(section => {
            const courses = coursesBySection[section.key] ?? [];
            const title = t(section.title);
            return (
              <Section key={section.key}>
                <SectionHeader
                  title={title}
                  accessibilityLabel={`${title}. ${t('coursesScreen.total', {
                    total: courses.length,
                  })}`}
                />
                <OverviewList style={styles.listContainer}>
                  {courses.map((course, index) => (
                    <React.Fragment key={`${course.shortcode}${course.id}`}>
                      <CourseListItem
                        course={{
                          id: course.id,
                          title: course.name,
                          code: course.shortcode,
                          uniqueShortcode: getUniqueShortcode(course),
                        }}
                        role={section.role}
                        disabled={course.id === null}
                        onPress={() => {
                          if (course.id === null) return;
                          setSelectedCourse(null);
                          navigation.navigate('Course', {
                            id: course.id,
                            uniqueShortcode: getUniqueShortcode(course),
                          });
                        }}
                      />
                      {index < courses.length - 1 && (
                        <IndentedDivider style={styles.divider} />
                      )}
                    </React.Fragment>
                  ))}
                </OverviewList>
              </Section>
            );
          })
        )}
      </View>
    </ScrollView>
  );
};

const createStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    sectionsContainer: {
      paddingVertical: spacing[5],
    },
    listContainer: {
      borderRadius: spacing[3],
      marginHorizontal: spacing[5],
      elevation: 0,
    },
    divider: {
      marginLeft: spacing[4],
      backgroundColor: colors.divider,
    },
  });
