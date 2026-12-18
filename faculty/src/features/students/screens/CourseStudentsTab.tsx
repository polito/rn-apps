import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Defs, LinearGradient, Rect, Stop, Svg } from 'react-native-svg';

import { faCircleUser } from '@fortawesome/free-regular-svg-icons';
import {
  faEllipsis,
  faEnvelope,
  faGraduationCap,
  faHandHoldingHeart,
  faNoteSticky,
  faPlus,
  faSearch,
} from '@fortawesome/free-solid-svg-icons';
import { useFeedbackContext } from '@polito/lib/core';
import { HighlightedText } from '@polito/lib/features/people';
import {
  BottomBarSpacer,
  Card,
  CtaButton,
  CtaButtonSpacer,
  GlobalStyles,
  Icon,
  IconButton,
  ListItem,
  RefreshControl,
  Row,
  Text,
  Theme,
  TranslucentTextField,
  useSafeBottomBarHeight,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { MenuAction, MenuView } from '@react-native-menu/menu';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import {
  useGetCourseStudentsStats,
  useGetFacultyCourseStudents,
} from '../../../core/queries/facultyCourseHooks';
import { useCourseContext } from '../../../screens/Teaching/CourseContext';
import {
  TeachingNavigatorID,
  TeachingStackParamList,
} from '../../../screens/Teaching/TeachingNavigator';
import { ExamStudentsFlatList } from '../../exams/components/ExamStudentsFlatList';
import { ParentNavigatorNotFoundError } from '../errors/ParentNavigatorNotFoundError';
import type { StudentsStackParamList } from '../navigation/StudentsNavigator';

const CtaFade = () => {
  const { colors, spacing } = useTheme();
  const bottomBarHeight = useSafeBottomBarHeight();
  const styles = useStylesheet(createStyles);

  return (
    <View
      pointerEvents="none"
      style={[styles.fade, { bottom: bottomBarHeight, height: spacing[24] }]}
    >
      <Svg
        width="100%"
        height={spacing[24]}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="studentsCtaFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity="0" />
            <Stop offset="1" stopColor={colors.background} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect
          x="0"
          y="0"
          width="100"
          height="100"
          fill="url(#studentsCtaFade)"
        />
      </Svg>
    </View>
  );
};

export const CourseStudentsTab = () => {
  const courseId = useCourseContext();
  const studentsQuery = useGetFacultyCourseStudents(courseId);
  const statsQuery = useGetCourseStudentsStats(courseId);
  const stats = statsQuery.data;
  const { palettes, fontSizes, dark, spacing } = useTheme();
  const styles = useStylesheet(createStyles);
  const { setFeedback } = useFeedbackContext();
  const [searchText, setSearchText] = useState('');
  const { t } = useTranslation();
  const navigation =
    useNavigation<NativeStackNavigationProp<StudentsStackParamList>>();
  const students = studentsQuery.data;
  const query = searchText.trim().toLowerCase();

  const filteredStudents = useMemo(
    () =>
      (students ?? [])
        .filter(
          student =>
            !query ||
            student.username.toLowerCase().includes(query) ||
            student.firstName.toLowerCase().includes(query) ||
            student.lastName.toLowerCase().includes(query),
        )
        .sort(
          (a, b) =>
            a.lastName.localeCompare(b.lastName) ||
            a.firstName.localeCompare(b.firstName),
        ),
    [query, students],
  );

  const moreActions: MenuAction[] = useMemo(
    () => [
      {
        id: 'select',
        title: t('courseFilesTab.select', { defaultValue: 'Select' }),
      },
      {
        id: 'selectAll',
        title: t('courseFilesTab.selectAll', { defaultValue: 'Select All' }),
      },
    ],
    [t],
  );

  const getStudentTags = (student: NonNullable<typeof students>[number]) =>
    [
      student.isGraduating && {
        key: 'graduating',
        text: t('examEnrolledStudentsScreen.graduating'),
        icon: faGraduationCap,
        palette: palettes.primary,
      },
      student.hasSpecialNeeds && {
        key: 'specialNeeds',
        text: t('examEnrolledStudentsScreen.specialNeeds'),
        icon: faHandHoldingHeart,
        palette: palettes.purple,
      },
      student.notes.length > 0 && {
        key: 'notes',
        text: t('examEnrolledStudentsScreen.hasNotes'),
        icon: faNoteSticky,
        palette: palettes.gray,
      },
    ].filter((tag): tag is Exclude<typeof tag, false> => !!tag);

  const openStudent = useCallback(
    (student: NonNullable<typeof students>[number]) => {
      try {
        const getParentById = navigation.getParent as unknown as (
          id: typeof TeachingNavigatorID,
        ) => NativeStackNavigationProp<TeachingStackParamList> | undefined;
        const teachingNavigation = getParentById(TeachingNavigatorID);

        if (!teachingNavigation) {
          throw new ParentNavigatorNotFoundError(
            t('other.parentNavigatorNotFound', {
              defaultValue: 'Could not open the student profile.',
            }),
          );
        }

        teachingNavigation.navigate('StudentContact', {
          courseId,
          studentId: student.id,
        });
      } catch (e) {
        if (e instanceof ParentNavigatorNotFoundError) {
          setFeedback({ text: e.message, isError: true });
          return;
        }
        throw e;
      }
    },
    [courseId, navigation, setFeedback, t],
  );

  return (
    <View style={styles.root}>
      <ExamStudentsFlatList
        students={filteredStudents}
        loading={studentsQuery.isLoading}
        emptyStateText={t('other.noStudentsFound')}
        refreshControl={
          <RefreshControl queries={[studentsQuery, statsQuery]} manual />
        }
        footer={
          <>
            <CtaButtonSpacer />
            <BottomBarSpacer />
          </>
        }
        header={
          <View>
            <Card spaced={false} style={styles.infoCard}>
              <Row justify="space-between" align="center" mb={2}>
                <Text weight="medium" style={styles.infoLabel}>
                  {t('other.totalEnrolledStudents')}
                </Text>
                <Text weight="semibold">{stats?.totalEnrolled ?? '—'}</Text>
              </Row>
              <Row justify="space-between" align="center">
                <Text variant="secondaryText" style={styles.infoLabel}>
                  {t('other.studentsAttendanceIssues')}
                </Text>
                <Text weight="semibold">
                  {stats?.withAttendanceIssues ?? '—'}
                </Text>
              </Row>
              <Row justify="space-between" align="center">
                <Text variant="secondaryText" style={styles.infoLabel}>
                  {t('other.studentsTakenExam')}
                </Text>
                <Text weight="semibold">{stats?.tookExam ?? '—'}</Text>
              </Row>
              <Row justify="space-between" align="center">
                <Text variant="secondaryText" style={styles.infoLabel}>
                  {t('other.studentsExamDebts')}
                </Text>
                <Text weight="semibold">{stats?.withExamDebts ?? '—'}</Text>
              </Row>
              <Row justify="space-between" align="center">
                <Text variant="secondaryText" style={styles.infoLabel}>
                  {t('other.studentsEligible')}
                </Text>
                <Text weight="semibold">{stats?.eligibleForExam ?? '—'}</Text>
              </Row>
              <Row justify="space-between" align="center">
                <Text variant="secondaryText" style={styles.infoLabel}>
                  {t('other.studentsFirstTime')}
                </Text>
                <Text weight="semibold">
                  {stats?.firstTimeInAcademicYear ?? '—'}
                </Text>
              </Row>
            </Card>

            <View style={styles.searchBar}>
              <TranslucentTextField
                autoCorrect={false}
                leadingIcon={faSearch}
                value={searchText}
                onChangeText={setSearchText}
                style={GlobalStyles.grow}
                containerStyle={styles.searchField}
                label={t('other.searchForStudent')}
                editable
                isClearable={searchText.length > 0}
                onClear={() => setSearchText('')}
                onClearLabel={t('contactsScreen.clearSearch')}
              />
            </View>

            <Row
              mh={4}
              justify="flex-end"
              align="center"
              style={styles.filterRow}
            >
              <MenuView
                actions={moreActions}
                onPressAction={({ nativeEvent }) => {
                  const initialSelectAll = nativeEvent.event === 'selectAll';
                  if (
                    nativeEvent.event !== 'select' &&
                    nativeEvent.event !== 'selectAll'
                  ) {
                    return;
                  }

                  try {
                    const getParentById = navigation.getParent as unknown as (
                      id: typeof TeachingNavigatorID,
                    ) =>
                      | NativeStackNavigationProp<TeachingStackParamList>
                      | undefined;
                    const teachingNavigation =
                      getParentById(TeachingNavigatorID);

                    if (!teachingNavigation) {
                      throw new ParentNavigatorNotFoundError(
                        t('other.parentNavigatorNotFound', {
                          defaultValue: 'Could not open select students.',
                        }),
                      );
                    }

                    teachingNavigation.navigate('SelectStudents', {
                      courseId,
                      initialSelectAll,
                    });
                  } catch (e) {
                    if (e instanceof ParentNavigatorNotFoundError) {
                      setFeedback({ text: e.message, isError: true });
                      return;
                    }
                    throw e;
                  }
                }}
              >
                <IconButton
                  icon={faEllipsis}
                  color={palettes.primary[400]}
                  size={fontSizes.lg}
                  iconPadding={spacing[1.5]}
                  style={styles.moreButton}
                  accessibilityLabel={t('common.moreOptions', {
                    defaultValue: 'More options',
                  })}
                />
              </MenuView>
            </Row>
          </View>
        }
        renderStudent={student => {
          const tags = getStudentTags(student);
          return (
            <ListItem
              onPress={() => openStudent(student)}
              accessibilityLabel={[
                `${student.lastName} ${student.firstName}`,
                student.username,
                ...tags.map(tag => tag.text),
              ].join(', ')}
              title={
                <HighlightedText
                  text={`${student.lastName} ${student.firstName}`}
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
                <Row align="center" gap={2}>
                  {tags.map(tag => (
                    <View
                      key={tag.key}
                      importantForAccessibility="no-hide-descendants"
                      accessibilityElementsHidden
                      style={[
                        styles.tag,
                        {
                          backgroundColor: dark
                            ? tag.palette[800]
                            : tag.palette[100],
                        },
                      ]}
                    >
                      <Icon
                        icon={tag.icon}
                        size={fontSizes.sm}
                        color={dark ? tag.palette[200] : tag.palette[600]}
                      />
                    </View>
                  ))}
                  <View onStartShouldSetResponder={() => true}>
                    <IconButton
                      icon={faEnvelope}
                      size={16}
                      noPadding
                      color={dark ? palettes.gray[50] : palettes.primary[700]}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityLabel={t('other.contactStudent', {
                        defaultValue: 'Contact student by email',
                      })}
                      onPress={() => {
                        try {
                          const getParentById =
                            navigation.getParent as unknown as (
                              id: typeof TeachingNavigatorID,
                            ) =>
                              | NativeStackNavigationProp<TeachingStackParamList>
                              | undefined;
                          const teachingNavigation =
                            getParentById(TeachingNavigatorID);

                          if (!teachingNavigation) {
                            throw new ParentNavigatorNotFoundError(
                              t('other.parentNavigatorNotFound', {
                                defaultValue: 'Could not open email.',
                              }),
                            );
                          }

                          teachingNavigation.navigate('EmailCompose', {
                            courseId,
                            selectedIds: [student.id],
                          });
                        } catch (e) {
                          if (e instanceof ParentNavigatorNotFoundError) {
                            setFeedback({ text: e.message, isError: true });
                            return;
                          }
                          throw e;
                        }
                      }}
                    />
                  </View>
                </Row>
              }
            />
          );
        }}
      />

      <CtaFade />

      <CtaButton
        absolute={true}
        containerStyle={styles.ctaButton}
        title={t('other.addOneStudent')}
        icon={faPlus}
        action={() => {
          try {
            const getParentById = navigation.getParent as unknown as (
              id: typeof TeachingNavigatorID,
            ) => NativeStackNavigationProp<TeachingStackParamList> | undefined;
            const teachingNavigation = getParentById(TeachingNavigatorID);

            if (!teachingNavigation) {
              throw new ParentNavigatorNotFoundError(
                t('other.parentNavigatorNotFound', {
                  defaultValue: 'Could not open add students.',
                }),
              );
            }

            teachingNavigation.navigate('AddStudents', { courseId });
          } catch (e) {
            if (e instanceof ParentNavigatorNotFoundError) {
              setFeedback({ text: e.message, isError: true });
              return;
            }
            throw e;
          }
        }}
      />
    </View>
  );
};

const createStyles = ({ spacing, palettes, fontSizes, colors, dark }: Theme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
    searchBar: {
      marginHorizontal: spacing[4],
    },
    filterRow: {
      marginTop: spacing[2],
      marginBottom: spacing[2],
    },
    searchField: {
      marginHorizontal: 0,
      marginTop: spacing[2],
    },
    tag: {
      width: 26,
      height: 26,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
    },
    moreButton: {
      marginRight: spacing[1],
    },
    infoCard: {
      marginHorizontal: spacing[4],
      marginBottom: spacing[3],
      padding: spacing[5],
      backgroundColor: dark ? colors.surface : palettes.info[100],
      borderWidth: 1,
      borderColor: palettes.primary[dark ? 400 : 500],
      elevation: 0,
    },
    infoLabel: {
      flex: 1,
      fontSize: fontSizes.sm,
    },
    fade: {
      position: 'absolute',
      left: 0,
      right: 0,
      zIndex: 1,
      elevation: 3,
    },
    ctaButton: {
      zIndex: 2,
      elevation: 4,
    },
  });
