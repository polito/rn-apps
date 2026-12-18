import { useLayoutEffect, useMemo } from 'react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';

import { APP_TIMEZONE, usePreferencesContext } from '@polito/lib/core';
import { resolvePlaceId } from '@polito/lib/features/places';
import {
  ActivityIndicator,
  BottomBarSpacer,
  Card,
  GlobalStyles,
  IndentedDivider,
  ListItem,
  Metric,
  OverviewList,
  PersonListItem,
  RefreshControl,
  Row,
  ScreenTitle,
  Section,
  SectionHeader,
  Text,
} from '@polito/lib/ui';
import { Theme, useStylesheet, useTheme } from '@polito/lib/ui';
import { Person } from '@polito/student-api-client';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { DateTime } from 'luxon';

import { Lesson, useCourses } from '../../core/contexts/CoursesContext';
import {
  useGetCourse,
  useGetCourseExams,
  useGetNextLecture,
} from '../../core/queries/courseHooks';
import { useGetPersons } from '../../core/queries/peopleHooks';
import { CourseTabsParamList } from './CourseNavigator';
import { CourseNextLecture } from './CourseNextLecture';
import { ExamListItem } from './ExamListItem';
// Moodle hidden until the integration is implemented
// import { MoodleStatusBadge } from './MoodleStatusBagde';
import { getStaffRole } from './courseRole';

const StaffSectionHeader = () => {
  const { t } = useTranslation();
  // why: edit link removed while the staff tab is hidden
  return <SectionHeader title={t('courseInfoTab.staffSectionTitle')} />;
};

const ApiCourseInfo = ({
  courseId,
  uniqueShortcode,
}: {
  courseId: number;
  uniqueShortcode?: string;
}) => {
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);
  const navigation = useNavigation();
  const courseQuery = useGetCourse(courseId);
  const nextLectureQuery = useGetNextLecture(courseId);
  const course = courseQuery.data;
  const examsQuery = useGetCourseExams(courseId);
  const staffIds = course?.staff.map(member => member.id);
  const { queries: staffQueries } = useGetPersons(staffIds);
  const { courses: coursesPrefs } = usePreferencesContext();
  const shortName = uniqueShortcode
    ? coursesPrefs[uniqueShortcode]?.shortName
    : undefined;

  const nextLessons: Lesson[] = useMemo(() => {
    const lecture = nextLectureQuery.data;
    if (!lecture) return [];
    const start = DateTime.fromJSDate(lecture.startsAt).setZone(APP_TIMEZONE);
    const end = DateTime.fromJSDate(lecture.endsAt).setZone(APP_TIMEZONE);
    return [
      {
        id: lecture.id,
        title: lecture.courseName,
        date: start.toISODate() ?? '',
        time: `${start.toFormat('HH:mm')}-${end.toFormat('HH:mm')}`,
        room: lecture.place?.name,
        placeId: lecture.place ? resolvePlaceId(lecture.place) : undefined,
      },
    ];
  }, [nextLectureQuery.data]);

  useLayoutEffect(() => {
    const headerTitle = course?.name ?? t('common.course');
    navigation.setOptions({
      headerTitle,
      headerBackTitleVisible: headerTitle.length <= 20,
    });
  }, [course?.name, navigation, t]);

  if (courseQuery.isLoading) {
    return <ActivityIndicator style={styles.loader} />;
  }

  if (!course) {
    return null;
  }

  const periodLabel = `${course.teachingPeriod ?? '--'} - ${course.year ?? '--'}`;
  const periodMetric = (
    <Metric
      title={t('common.period')}
      value={periodLabel}
      style={styles.periodMetric}
    />
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={
        <RefreshControl
          queries={[courseQuery, nextLectureQuery, examsQuery, ...staffQueries]}
          manual
        />
      }
    >
      <SafeAreaView>
        <Section style={styles.screenTitle}>
          <ScreenTitle
            title={shortName ? `[${shortName}] ${course.name}` : course.name}
          />
          <Text variant="caption">
            {course.shortcode}
            {course.cfu
              ? ` - ${course.cfu} ${t('common.cfu').toLowerCase()}`
              : ''}
          </Text>
        </Section>
        <Card style={styles.metricsCard}>
          <View style={GlobalStyles.grow}>
            <Row justify="space-between" align="center">
              {periodMetric}
              {/* Moodle hidden until the integration is implemented: <MoodleStatusBadge /> */}
            </Row>
          </View>
        </Card>

        <CourseNextLecture lessons={nextLessons} />

        {course.staff.length > 0 && (
          <Section>
            <StaffSectionHeader />
            <OverviewList indented style={styles.listContainer}>
              {course.staff.map((member, index) => {
                const person = staffQueries[index]?.data;
                const roleLabel = t(
                  member.role === 'teacher'
                    ? 'teachingScreen.owner'
                    : 'teachingScreen.collaborator',
                );
                return (
                  <React.Fragment key={`${member.id}-${index}`}>
                    {person ? (
                      <PersonListItem person={person} subtitle={roleLabel} />
                    ) : (
                      <ListItem title={member.name} subtitle={roleLabel} />
                    )}
                    {index < course.staff.length - 1 && <IndentedDivider />}
                  </React.Fragment>
                );
              })}
            </OverviewList>
          </Section>
        )}

        <Section>
          <SectionHeader title={t('examsScreen.title')} />
          <OverviewList
            indented
            loading={examsQuery.isLoading}
            style={styles.listContainer}
            emptyStateText={t('examsScreen.emptyState')}
          >
            {examsQuery.data?.map((exam, index) => (
              <React.Fragment key={`${exam.id}-${exam.moduleNumber}`}>
                <ExamListItem exam={exam} />
                {index < (examsQuery.data?.length ?? 0) - 1 && (
                  <IndentedDivider />
                )}
              </React.Fragment>
            ))}
          </OverviewList>
        </Section>

        <Section>
          <SectionHeader title={t('courseInfoTab.moreSectionTitle')} />
          <OverviewList style={styles.listContainer}>
            <ListItem
              title={t('courseGuideScreen.title')}
              linkTo={{ screen: 'CourseGuide', params: { courseId } }}
            />
          </OverviewList>
        </Section>

        <BottomBarSpacer />
      </SafeAreaView>
    </ScrollView>
  );
};

export const CourseInfoScreen = () => {
  const { params } =
    useRoute<RouteProp<CourseTabsParamList, 'CourseInfoScreen'>>();

  if (params?.courseId !== undefined) {
    return (
      <ApiCourseInfo
        courseId={params.courseId}
        uniqueShortcode={params.uniqueShortcode}
      />
    );
  }

  return <FakeCourseInfo />;
};

const FakeCourseInfo = () => {
  const { t } = useTranslation();
  const { palettes, spacing, fontFamilies } = useTheme();
  const { selectedCourse } = useCourses();
  const { courses: coursesPrefs } = usePreferencesContext();
  const isExamCallsHidden =
    !!selectedCourse && !!coursesPrefs[selectedCourse.code]?.isExamCallsHidden;
  const styles = useStylesheet(createStyles);
  const { setOptions } = useNavigation();

  useLayoutEffect(() => {
    const headerTitle = selectedCourse?.title || 'Course';
    setOptions({
      headerTitle,
      headerBackTitleVisible: headerTitle.length <= 20,
    });
  }, [selectedCourse?.title, setOptions]);

  if (!selectedCourse) {
    return (
      <View style={{ padding: spacing[5] }}>
        <Text
          style={{
            textAlign: 'center',
            fontSize: 16,
            color: palettes.red[600],
          }}
        >
          No course selected
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <SafeAreaView>
        <Section style={styles.screenTitle}>
          <ScreenTitle title={selectedCourse.title} />
          <Text variant="caption">
            {selectedCourse.code}
            {selectedCourse.cfu
              ? ` - ${selectedCourse.cfu}${t('common.cfu').toLowerCase()}`
              : ''}
          </Text>
        </Section>
        <Card style={styles.metricsCard}>
          <View style={GlobalStyles.grow}>
            <Row justify="space-between" align="center">
              <Metric
                title={t('common.period')}
                value={`${selectedCourse?.period ?? '--'} - ${
                  selectedCourse?.year.split('/')[selectedCourse?.period - 1] ??
                  '--'
                }`}
                valueStyle={{ fontFamily: fontFamilies.heading }}
                accessibilityLabel={`${t('degreeCourseScreen.period')}: ${
                  selectedCourse?.period ?? '--'
                } - ${selectedCourse?.year.split('/')[selectedCourse?.period - 1] ?? '--'}`}
                style={styles.periodMetric}
                color={palettes.secondary[700]}
              />
              {/* Moodle hidden until the integration is implemented: <MoodleStatusBadge /> */}
            </Row>
          </View>
        </Card>

        <CourseNextLecture lessons={selectedCourse.lessons} />

        <Section>
          <StaffSectionHeader />
          <OverviewList indented style={styles.listContainer}>
            {selectedCourse.staff.map((member, index) => {
              const person: Person = {
                id: member.idProfile ?? member.id,
                firstName:
                  member.name.split(' ')[0] ?? member.name?.split(' ')[0] ?? '',
                lastName: member.name?.split(' ').slice(1).join(' ') ?? '',
                picture: '',
                email: '',
                role: member.role,
                phoneNumbers: [],
                facilityShortName: '',
                profileUrl: '',
                courses: [],
              };

              return (
                <React.Fragment key={member.id}>
                  <PersonListItem
                    key={`${member.id}`}
                    person={person}
                    subtitle={t(`teachingScreen.${getStaffRole(member)}`)}
                  />
                  {index < selectedCourse.staff.length - 1 && (
                    <IndentedDivider />
                  )}
                </React.Fragment>
              );
            })}
          </OverviewList>
        </Section>

        {!isExamCallsHidden && (
          <Section>
            <SectionHeader title={t('examsScreen.title')} />
            <OverviewList indented style={styles.listContainer}>
              {selectedCourse.examcalls.map((call, index) => (
                <React.Fragment key={call.id}>
                  <ExamListItem
                    /* hardcoded exam object for the exam list item */
                    exam={{
                      courseId: selectedCourse.id,
                      isTimeToBeDefined: false,
                      uniqueShortcode: selectedCourse.code,
                      id: call.idExam,
                      courseShortcode: selectedCourse.code,
                      courseName: selectedCourse.title,
                      teacherId: 1,
                      type: '',
                      status: 'unavailable',
                      bookingStartsAt: new Date('2025-12-09 09:00:00'),
                      bookingEndsAt: new Date('2026-01-09 09:00:00'),
                      examStartsAt:
                        call.date === 'Oggi' || call.date === 'Today'
                          ? new Date()
                          : new Date(call.date),
                      examEndsAt: new Date('2026-01-19 12:00:00'),
                      bookedCount: 5,
                      availableCount: 100,
                      question: null,
                      feedback: null,
                      isReschedulable: false,
                      notes: 'Bring your ID card.',
                      moduleNumber: 1,
                      places: [
                        {
                          buildingId: 'R2',
                          name: 'Aula R2',
                          floorId: '1',
                          roomId: '101',
                          siteId: 'Centrale',
                        },
                      ],
                      requestReason: null,
                      requestDetails: null,
                    }}
                  />
                  {index < selectedCourse.examcalls.length - 1 && (
                    <IndentedDivider />
                  )}
                </React.Fragment>
              ))}
            </OverviewList>
          </Section>
        )}

        <BottomBarSpacer />
      </SafeAreaView>
    </ScrollView>
  );
};

const createStyles = ({ colors, spacing, shapes, palettes }: Theme) =>
  StyleSheet.create({
    container: {
      paddingTop: spacing[5],
    },
    content: {
      paddingBottom: spacing[5],
    },
    loader: {
      marginVertical: spacing[8],
    },
    screenTitle: {
      marginHorizontal: spacing[4],
    },
    metricsCard: {
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingVertical: spacing[3],
      marginTop: 0,
      marginBottom: spacing[5], // This overwrites the default vertical margin of Card
      borderRadius: shapes.lg,
      marginHorizontal: spacing[4],
      elevation: 0,
    },
    periodMetric: {
      marginRight: spacing[2.5],
    },
    periodDropdownIcon: {
      color: palettes.secondary['500'],
    },
    dotIcon: {
      marginBottom: spacing[2],
      color: colors.prose['600'],
    },
    listContainer: {
      borderRadius: shapes.lg,
      marginHorizontal: spacing[4],
      elevation: 0,
    },
    staffContainerTitle: {
      display: 'flex',
      alignItems: 'center',
      gap: spacing[2.5],
      justifyContent: 'space-between',
    },
  });
