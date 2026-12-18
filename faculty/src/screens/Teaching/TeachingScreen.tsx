import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import {
  IS_IOS,
  useOfflineDisabled,
  usePreferencesContext,
} from '@polito/lib/core';
import {
  BottomBarSpacer,
  OverviewList,
  RefreshControl,
  Section,
  SectionHeader,
  useStylesheet,
} from '@polito/lib/ui';
import type { Theme } from '@polito/lib/ui';
import { useHeaderHeight } from '@react-navigation/elements';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { DateTime } from 'luxon';

import { SectionHeaderLink } from '../../core/components/SectionHeaderLink';
import { useCourses } from '../../core/contexts/CoursesContext';
import { useGetCourses } from '../../core/queries/courseHooks';
import { AppPreferences } from '../../core/types/preferences';
import { ExamListItem } from '../../features/exams/components/ExamListItem';
import { useExams } from '../../features/exams/contexts/ExamsContext';
import { CourseListItem } from './CourseListItem';
import { TeachingStackParamList, useTeachingScroll } from './TeachingNavigator';

export const getUniqueShortcode = (course: {
  shortcode: string;
  modules?: unknown[] | null;
}) =>
  course.modules && course.modules.length > 0
    ? course.shortcode
    : `${course.shortcode}1`;

const getCurrentAcademicYearLabel = () => {
  const now = DateTime.now();
  const startYear = now.month >= 9 ? now.year : now.year - 1;
  return `${startYear}/${String(startYear + 1).slice(-2)}`;
};

export const TeachingScreen = () => {
  const { t } = useTranslation();
  const coursesQuery = useGetCourses();
  const isOffline = useOfflineDisabled();
  const { courses: coursePreferences } =
    usePreferencesContext<AppPreferences>();
  const { setSelectedCourse } = useCourses();
  const { exams: allExams } = useExams();
  const navigation =
    useNavigation<NativeStackNavigationProp<TeachingStackParamList>>();
  const styles = useStylesheet(createStyles);
  const headerHeight = useHeaderHeight();
  const { setIsScrolled } = useTeachingScroll();

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = e.nativeEvent.contentOffset.y;
    setIsScrolled(IS_IOS ? offsetY > -headerHeight + 10 : offsetY > 10);
  };

  const courses = useMemo(
    () =>
      (coursesQuery.data ?? []).filter(
        course => !coursePreferences[getUniqueShortcode(course)]?.isHidden,
      ),
    [coursesQuery.data, coursePreferences],
  );

  const hiddenCoursesCount = useMemo(() => {
    if (!coursesQuery.data) return undefined;
    let count = 0;
    coursesQuery.data.forEach(course => {
      const uniqueShortcode = getUniqueShortcode(course);
      if (coursePreferences[uniqueShortcode]?.isHidden) {
        count += 1 + (course.modules?.length ?? 0);
        return;
      }
      if (!course.modules?.length) return;
      const hiddenModules = course.modules.filter(
        (_, index) =>
          coursePreferences[`${course.shortcode}${index + 1}`]?.isHidden,
      ).length;
      count += hiddenModules;
      if (hiddenModules === course.modules.length) {
        count += 1;
      }
    });
    return count > 0 ? count : undefined;
  }, [coursesQuery.data, coursePreferences]);

  const exams = useMemo(() => {
    if (!coursesQuery.data) return [];

    const hiddenCourses = Object.keys(coursePreferences).filter(
      key =>
        coursePreferences[key].isHidden ||
        coursePreferences[key].isExamCallsHidden,
    );

    return allExams
      .filter(exam => {
        const course = coursesQuery.data?.find(
          item => item.id === exam.courseId,
        );
        const uniqueShortcode = course ? getUniqueShortcode(course) : '';
        return (
          !hiddenCourses.includes(uniqueShortcode) &&
          DateTime.fromJSDate(exam.examStartsAt).endOf('day') > DateTime.now()
        );
      })
      .sort((a, b) => a.examStartsAt.getTime() - b.examStartsAt.getTime())
      .slice(0, 4);
  }, [allExams, coursePreferences, coursesQuery.data]);

  const getSeeAllLabel = (moreCount?: number) =>
    moreCount && moreCount > 0
      ? `${t('sectionHeader.cta')} ${t('sectionHeader.ctaMoreSuffix', { count: moreCount })}`
      : t('sectionHeader.cta');

  const myCoursesTitle = `${t('other.myCourses')} (${t('common.academicYearShort')} ${getCurrentAcademicYearLabel()})`;
  const myCoursesLinkLabel = getSeeAllLabel(hiddenCoursesCount);
  const examsLinkLabel = getSeeAllLabel(
    coursesQuery.data ? allExams.length - exams.length : undefined,
  );

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      contentInset={{ top: headerHeight }}
      scrollIndicatorInsets={{ top: headerHeight }}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      refreshControl={
        <RefreshControl
          queries={[coursesQuery]}
          manual
          progressViewOffset={headerHeight}
        />
      }
    >
      <View style={styles.topSpacer} />

      <Section>
        <SectionHeader
          title={myCoursesTitle}
          linkTo="MyCourses"
          accessibilityLabel={[myCoursesTitle, myCoursesLinkLabel].join(', ')}
          trailingItem={<SectionHeaderLink label={myCoursesLinkLabel} />}
        />
        <OverviewList
          loading={coursesQuery.isLoading && !isOffline}
          indented
          emptyStateText={(() => {
            if (isOffline) return t('common.cacheMiss');
            return (coursesQuery.data?.length ?? 0) > 0
              ? t('teachingScreen.allCoursesHidden')
              : t('coursesScreen.emptyState');
          })()}
        >
          {courses.map(course => (
            <CourseListItem
              key={`${course.shortcode}${course.id}`}
              course={{
                id: course.id,
                title: course.name,
                code: course.shortcode,
                uniqueShortcode: getUniqueShortcode(course),
              }}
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
          ))}
        </OverviewList>
      </Section>

      <Section>
        <SectionHeader
          title={t('other.appeals')}
          linkTo="Exams"
          accessibilityLabel={[t('other.appeals'), examsLinkLabel].join(', ')}
          trailingItem={<SectionHeaderLink label={examsLinkLabel} />}
        />
        <OverviewList
          loading={!isOffline && coursesQuery.isLoading}
          indented
          emptyStateText={
            isOffline && coursesQuery.isLoading
              ? t('common.cacheMiss')
              : t('examsScreen.emptyState')
          }
        >
          {exams.map((exam, index) => (
            <ExamListItem
              key={exam.id}
              exam={exam}
              index={index}
              total={exams.length}
              onPress={() => navigation.navigate('Exam', { id: exam.id })}
            />
          ))}
        </OverviewList>
      </Section>

      <BottomBarSpacer />
    </ScrollView>
  );
};

const createStyles = (_theme: Theme) =>
  StyleSheet.create({
    topSpacer: {
      paddingTop: 20,
    },
  });
