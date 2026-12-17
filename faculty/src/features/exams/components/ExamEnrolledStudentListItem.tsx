import { useTranslation } from 'react-i18next';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import {
  faClipboardList,
  faEnvelope,
  faGraduationCap,
  faHandHoldingHeart,
  faNoteSticky,
} from '@fortawesome/free-solid-svg-icons';
import { HighlightedText } from '@polito/lib/features/people';
import {
  Col,
  Icon,
  IconButton,
  Row,
  Text,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';

import { ExamStudent } from '../types/exams';
import { getStudentFullName } from '../utils/students';
import { ExamStudentPhoto } from './ExamStudentPhoto';

type Props = {
  student: ExamStudent;
  highlight: string;
  index: number;
  total: number;
  onPress: () => void;
};

export const ExamEnrolledStudentListItem = ({
  student,
  highlight,
  index,
  total,
  onPress,
}: Props) => {
  const { t } = useTranslation();
  const { colors, dark, fontSizes, palettes } = useTheme();
  const styles = useStylesheet(createStyles);
  const fullName = getStudentFullName(student);
  const tags = [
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
    student.hasAttendanceDebt && {
      key: 'attendanceDebt',
      text: t('examStudentsList.filters.attendanceDebt'),
      icon: faClipboardList,
      palette: palettes.orange,
    },
    !!student.notes?.length && {
      key: 'notes',
      text: t('examEnrolledStudentsScreen.hasNotes'),
      icon: faNoteSticky,
      palette: palettes.gray,
    },
  ].filter((tag): tag is Exclude<typeof tag, false> => !!tag);
  const details = [
    { key: 'studentId', value: student.id },
    { key: 'course', value: student.courseCode },
    { key: 'attendanceYear', value: student.attendanceYear },
  ].filter(detail => !!detail.value);
  const contactLabel = t('examEnrolledStudentsScreen.contact', {
    name: fullName,
  });
  const { email } = student;
  const contact = email ? () => Linking.openURL(`mailto:${email}`) : undefined;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={[
        fullName,
        ...details.map(
          detail =>
            `${t(`examEnrolledStudentsScreen.details.${detail.key}`)} ${detail.value}`,
        ),
        ...tags.map(tag => tag.text),
        t('common.elementCount', { count: index + 1, total }),
      ].join(', ')}
      accessibilityHint={t('examEnrolledStudentsScreen.openStudentHint')}
      accessibilityActions={
        contact ? [{ name: 'contact', label: contactLabel }] : undefined
      }
      onAccessibilityAction={event => {
        if (event.nativeEvent.actionName === 'contact') {
          contact?.();
        }
      }}
    >
      <Row gap={3}>
        <ExamStudentPhoto studentId={student.id} />
        <Col flex={1} gap={1}>
          <HighlightedText
            text={fullName}
            highlight={highlight}
            highlightColor={palettes.primary[500]}
          />
          {details.map(detail => (
            <Text key={detail.key} variant="secondaryText">
              {t(`examEnrolledStudentsScreen.details.${detail.key}`)}{' '}
              <Text weight="semibold">{detail.value}</Text>
            </Text>
          ))}
        </Col>
        {tags.length > 0 && (
          <Col gap={1}>
            {tags.map(tag => (
              <View
                key={tag.key}
                style={[
                  styles.tag,
                  {
                    backgroundColor: dark ? tag.palette[800] : tag.palette[100],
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
          </Col>
        )}
        {contact && (
          <IconButton
            icon={faEnvelope}
            color={colors.secondaryText}
            size={fontSizes.lg}
            onPress={contact}
            accessibilityRole="button"
            accessibilityLabel={contactLabel}
          />
        )}
      </Row>
    </Pressable>
  );
};

const createStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: spacing[2],
      paddingVertical: spacing[3],
    },
    pressed: {
      backgroundColor: colors.touchableHighlight,
    },
    tag: {
      width: 26,
      height: 26,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
