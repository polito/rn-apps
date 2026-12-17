import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { faHandHoldingHeart } from '@fortawesome/free-solid-svg-icons';
import { HighlightedText } from '@polito/lib/features/people';
import {
  Col,
  Icon,
  Row,
  Text,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';

import { ExamAttendanceStatus, ExamStudent } from '../types/exams';
import { getStudentFullName } from '../utils/students';
import { ExamStudentPhoto } from './ExamStudentPhoto';

type Props = {
  student: ExamStudent;
  status?: ExamAttendanceStatus;
  highlight: string;
  index: number;
  total: number;
  onChange: (studentId: string, status: ExamAttendanceStatus) => void;
};

export const ExamAttendanceCard = ({
  student,
  status,
  highlight,
  index,
  total,
  onChange,
}: Props) => {
  const { t } = useTranslation();
  const { palettes } = useTheme();
  const styles = useStylesheet(createStyles);
  const fullName = getStudentFullName(student);

  const options: ExamAttendanceStatus[] = ['present', 'absent', 'withdrawn'];
  const selectedStyles = {
    present: styles.presentSelected,
    absent: styles.absentSelected,
    withdrawn: styles.withdrawnSelected,
  };

  return (
    <Row style={styles.container} gap={3}>
      <ExamStudentPhoto studentId={student.id} />
      <Col flex={1} gap={1}>
        <Row
          align="flex-start"
          gap={2}
          accessible
          accessibilityLabel={[
            fullName,
            `${t('examAttendanceScreen.studentId')} ${student.id}`,
            student.hasSpecialNeeds
              ? t('examStudentsList.filters.specialNeeds')
              : undefined,
            t('common.elementCount', { count: index + 1, total }),
          ]
            .filter(Boolean)
            .join(', ')}
        >
          <Col flex={1} gap={1}>
            <HighlightedText
              text={fullName}
              highlight={highlight}
              highlightColor={palettes.primary[500]}
            />
            <Text variant="secondaryText">
              {t('examAttendanceScreen.studentId')}{' '}
              <Text weight="semibold">{student.id}</Text>
            </Text>
          </Col>
          {student.hasSpecialNeeds && (
            <View style={styles.specialNeeds}>
              <Icon
                icon={faHandHoldingHeart}
                size={14}
                color={styles.specialNeedsIcon.color}
              />
            </View>
          )}
        </Row>
        <View
          style={styles.segmented}
          accessibilityRole="radiogroup"
          accessibilityLabel={t('examAttendanceScreen.attendanceOf', {
            name: fullName,
          })}
        >
          {options.map(option => {
            const selected = option === status;
            const label = t(`examAttendanceScreen.${option}`);
            return (
              <Pressable
                key={option}
                onPress={() => onChange(student.id, option)}
                style={[styles.segment, selected && selectedStyles[option]]}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${label}, ${fullName}`}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  weight={selected ? 'semibold' : 'normal'}
                  style={selected ? styles.selectedText : styles.segmentText}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Col>
    </Row>
  );
};

const createStyles = ({ colors, dark, palettes, spacing, shapes }: Theme) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: spacing[2],
      paddingVertical: spacing[3],
    },
    specialNeeds: {
      width: 26,
      height: 26,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? palettes.purple[800] : palettes.purple[100],
    },
    specialNeedsIcon: {
      color: dark ? palettes.purple[200] : palettes.purple[600],
    },
    segmented: {
      flexDirection: 'row',
      marginTop: spacing[1],
      padding: spacing[0.5],
      borderRadius: shapes.sm,
      backgroundColor: dark ? palettes.gray[700] : palettes.gray[200],
    },
    segment: {
      // why: content-based widths so "Presente" gets the room the shorter labels don't need
      flexGrow: 1,
      flexShrink: 1,
      minHeight: 32,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing[1],
      borderRadius: shapes.sm,
    },
    presentSelected: {
      backgroundColor: palettes.success[700],
    },
    absentSelected: {
      backgroundColor: palettes.danger[700],
    },
    withdrawnSelected: {
      backgroundColor: palettes.orange[700],
    },
    selectedText: {
      color: colors.white,
    },
    segmentText: {
      color: colors.secondaryText,
    },
  });
