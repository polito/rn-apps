import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';

import {
  faAward,
  faCalendarCheck,
  faEnvelope,
  faFlag,
  faHandHoldingHeart,
  faInbox,
} from '@fortawesome/free-solid-svg-icons';
import { formatDate } from '@polito/lib/core';
import {
  BottomBarSpacer,
  Col,
  EmptyState,
  Icon,
  ListItem,
  OverviewList,
  Row,
  ScreenTitle,
  Section,
  SectionHeader,
  Text,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { ExamStudentPhoto } from '../components/ExamStudentPhoto';
import { useExam } from '../contexts/ExamsContext';
import { ExamsStackParamList } from '../navigation/ExamsScreens';
import { getStudentFullName } from '../utils/students';

type Props = NativeStackScreenProps<ExamsStackParamList, 'ExamStudent'>;

export const ExamStudentScreen = ({ route }: Props) => {
  const { examId, studentId } = route.params;
  const { t } = useTranslation();
  const { colors, fontSizes } = useTheme();
  const styles = useStylesheet(createStyles);
  const { exam, courseStudents } = useExam(examId);
  const student = courseStudents.find(item => item.id === studentId);

  if (!exam || !student) {
    return (
      <EmptyState icon={faInbox} message={t('examStudentScreen.notFound')} />
    );
  }

  const fullName = getStudentFullName(student);
  const course = exam.cfu
    ? `${exam.courseCode} - ${exam.cfu} CFU`
    : exam.courseCode;
  const degree =
    student.degreeName && `${student.degreeName} (${student.degreeCode})`;
  const resultDate = student.lastResult && formatDate(student.lastResult.date);

  const leadingIcon = (icon: typeof faFlag) => (
    <Icon icon={icon} size={fontSizes['2xl']} color={colors.prose} />
  );

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic">
      <View style={styles.heading}>
        <ScreenTitle title={fullName} />
        <Text variant="subHeading">{student.id}</Text>
      </View>
      <Row
        gap={5}
        align="center"
        style={styles.card}
        accessible
        accessibilityLabel={[
          `${t('examStudentScreen.course')} ${course}`,
          degree && `${t('examStudentScreen.degree')} ${degree}`,
        ]
          .filter(Boolean)
          .join(', ')}
      >
        <ExamStudentPhoto studentId={student.id} size={120} round />
        <Col flex={1} gap={1}>
          <Text variant="secondaryText">{t('examStudentScreen.course')}</Text>
          <Text weight="semibold">{course}</Text>
          {degree && (
            <>
              <Text variant="secondaryText">
                {t('examStudentScreen.degree')}
              </Text>
              <Text weight="semibold">{degree}</Text>
            </>
          )}
        </Col>
      </Row>
      <Section>
        <SectionHeader title={t('examStudentScreen.info')} />
        <OverviewList indented>
          {student.hasSpecialNeeds && (
            <ListItem
              leadingItem={leadingIcon(faHandHoldingHeart)}
              title={t('examStudentScreen.specialNeeds')}
              subtitle={t('examStudentScreen.specialNeedsSubtitle')}
              accessibilityLabel={`${t('examStudentScreen.specialNeeds')}, ${t('examStudentScreen.specialNeedsSubtitle')}`}
            />
          )}
          {student.email && (
            <ListItem
              leadingItem={leadingIcon(faEnvelope)}
              title={t('examStudentScreen.email')}
              subtitle={student.email}
              onPress={() => Linking.openURL(`mailto:${student.email}`)}
              accessibilityRole="link"
              accessibilityLabel={`${t('examStudentScreen.email')}, ${student.email}`}
              accessibilityHint={t('examStudentScreen.emailHint')}
            />
          )}
          {student.lastResult && (
            <ListItem
              leadingItem={leadingIcon(faAward)}
              title={t('examStudentScreen.examResult')}
              subtitle={resultDate}
              trailingItem={
                <Text weight="semibold" style={styles.grade}>
                  {student.lastResult.grade}
                </Text>
              }
              accessibilityLabel={`${t('examStudentScreen.examResult')}, ${resultDate}, ${student.lastResult.grade}`}
            />
          )}
          {student.attendanceYear && (
            <ListItem
              leadingItem={leadingIcon(faCalendarCheck)}
              title={t('examStudentScreen.attendanceYear')}
              subtitle={student.attendanceYear}
              accessibilityLabel={`${t('examStudentScreen.attendanceYear')}, ${student.attendanceYear}`}
            />
          )}
          {student.citizenship && (
            <ListItem
              leadingItem={leadingIcon(faFlag)}
              title={t('examStudentScreen.citizenship')}
              subtitle={student.citizenship}
              accessibilityLabel={`${t('examStudentScreen.citizenship')}, ${student.citizenship}`}
            />
          )}
        </OverviewList>
      </Section>
      <BottomBarSpacer />
    </ScrollView>
  );
};

const createStyles = ({ colors, fontSizes, shapes, spacing }: Theme) =>
  StyleSheet.create({
    heading: {
      paddingHorizontal: spacing[5],
      paddingVertical: spacing[4],
      gap: spacing[1],
    },
    card: {
      marginHorizontal: spacing[4],
      marginBottom: spacing[5],
      padding: spacing[4],
      borderRadius: shapes.lg,
      backgroundColor: colors.surface,
    },
    grade: {
      fontSize: fontSizes.lg,
    },
  });
