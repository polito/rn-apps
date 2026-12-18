import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  faAward,
  faCalendarCheck,
  faEnvelope,
  faFlag,
  faHandHoldingHeart,
} from '@fortawesome/free-solid-svg-icons';
import { formatDateFromString } from '@polito/lib/core';
import {
  ActivityIndicator,
  Badge,
  BottomBarSpacer,
  Card,
  Col,
  Icon,
  ListItem,
  Metric,
  OverviewList,
  Row,
  Section,
  SectionHeader,
  Text,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useGetFacultyCourseStudent } from '../../../core/queries/facultyCourseHooks';
import { ExamStudentPhoto } from '../../exams/components/ExamStudentPhoto';
import type { StudentsStackParamList } from '../navigation/StudentsNavigator';

const profileImageSize = 120;

type Props = NativeStackScreenProps<StudentsStackParamList, 'StudentContact'>;

export const StudentContact = ({ navigation, route }: Props) => {
  const { courseId, studentId } = route.params;
  const { colors, fontSizes, palettes, dark, shapes } = useTheme();
  const styles = useStylesheet(createStyles);
  const { data: selectedStudent, isLoading } = useGetFacultyCourseStudent(
    courseId,
    studentId,
  );
  const { t } = useTranslation();

  if (!selectedStudent) {
    return isLoading ? <ActivityIndicator style={styles.loader} /> : null;
  }

  const courseCode = `${selectedStudent.course.shortcode} - ${selectedStudent.course.cfu} CFU`;
  const studentEmail = selectedStudent.email;
  const latestExamDate = selectedStudent.examResult
    ? formatDateFromString(selectedStudent.examResult.date.toISOString())
    : '—';
  const subscriptionYear = selectedStudent.attendanceYear;
  const degreeName =
    selectedStudent.degreeName.charAt(0).toUpperCase() +
    selectedStudent.degreeName.slice(1).toLowerCase();
  const iconColor = dark ? palettes.gray[50] : colors.heading;

  return (
    <ScrollView
      style={styles.scroll}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
    >
      <SafeAreaView edges={['bottom', 'left', 'right']}>
        <Col pt={4} pb={5}>
          <Col ph={5} gap={1} mb={6}>
            <Text weight="bold" variant="title" style={styles.title}>
              {selectedStudent.firstName} {selectedStudent.lastName}
            </Text>
            <Text variant="secondaryText" uppercase weight="bold">
              {selectedStudent.username}
            </Text>
          </Col>
          <Card style={styles.profileCard}>
            <Row gap={6} align="center">
              <View
                accessible
                accessibilityLabel={t('common.profilePic', {
                  defaultValue: 'Profile picture',
                })}
                accessibilityRole="image"
              >
                <ExamStudentPhoto
                  studentId={selectedStudent.username}
                  size={profileImageSize}
                  round
                />
              </View>
              <Col style={styles.info}>
                <Metric
                  title={t('other.course', { defaultValue: 'Course' })}
                  value={courseCode}
                  color={palettes.primary[dark ? 400 : 500]}
                  valueStyle={styles.metricValue}
                  style={styles.spaceBottom}
                />
                <Metric
                  title={t('other.cds', { defaultValue: 'Cds' })}
                  value={degreeName}
                  color={palettes.primary[dark ? 400 : 500]}
                />
              </Col>
            </Row>
          </Card>

          <Section>
            <SectionHeader title={t('other.info', { defaultValue: 'Info' })} />
            <OverviewList indented>
              {selectedStudent.hasSpecialNeeds && (
                <ListItem
                  title={t('other.specialNeeds', {
                    defaultValue: 'Special Needs',
                  })}
                  subtitle={t('other.specialNeedsSubtitle', {
                    defaultValue: 'List of all compensative measures',
                  })}
                  leadingItem={
                    <Icon
                      icon={faHandHoldingHeart}
                      size={fontSizes.xl}
                      color={iconColor}
                    />
                  }
                  isAction
                  onPress={() =>
                    navigation.navigate('SpecialNeeds', { courseId, studentId })
                  }
                />
              )}
              <ListItem
                title={t('other.email', { defaultValue: 'Email' })}
                subtitle={studentEmail}
                leadingItem={
                  <Icon
                    icon={faEnvelope}
                    size={fontSizes.xl}
                    color={iconColor}
                  />
                }
                onPress={() =>
                  navigation.navigate('EmailCompose', {
                    courseId,
                    selectedIds: [selectedStudent.id],
                  })
                }
              />
              <ListItem
                title={t('other.examResult', { defaultValue: 'Exam result' })}
                subtitle={latestExamDate}
                leadingItem={
                  <Icon icon={faAward} size={fontSizes.xl} color={iconColor} />
                }
                trailingItem={
                  selectedStudent.examResult ? (
                    <Badge
                      text={selectedStudent.examResult.grade}
                      backgroundColor={
                        dark ? palettes.gray[500] : colors.background
                      }
                      foregroundColor={
                        dark ? palettes.gray[800] : palettes.gray[700]
                      }
                      style={{ borderRadius: shapes.md }}
                    />
                  ) : undefined
                }
              />
              <ListItem
                title={t('other.subscription', {
                  defaultValue: 'Subscription',
                })}
                subtitle={subscriptionYear}
                leadingItem={
                  <Icon
                    icon={faCalendarCheck}
                    size={fontSizes.xl}
                    color={iconColor}
                  />
                }
              />
              <ListItem
                title={t('other.citizenship', {
                  defaultValue: 'Citizenship',
                })}
                subtitle={selectedStudent.citizenship || '—'}
                leadingItem={
                  <Icon icon={faFlag} size={fontSizes.xl} color={iconColor} />
                }
              />
            </OverviewList>
          </Section>
        </Col>
        <BottomBarSpacer />
      </SafeAreaView>
    </ScrollView>
  );
};

const createStyles = ({ spacing, fontSizes }: Theme) =>
  StyleSheet.create({
    loader: {
      marginVertical: spacing[8],
    },
    scroll: {
      flex: 1,
    },
    title: {
      fontSize: fontSizes['2xl'],
    },
    profileCard: {
      marginTop: 0,
      marginBottom: spacing[6],
      padding: spacing[5],
    },
    info: {
      flex: 1,
      justifyContent: 'center',
    },
    spaceBottom: {
      marginBottom: spacing[2],
    },
    metricValue: {
      textTransform: 'uppercase',
    },
  });
