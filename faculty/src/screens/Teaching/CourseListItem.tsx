import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { usePreferencesContext } from '@polito/lib/core';
import {
  DisclosureIndicator,
  ListItem,
  Row,
  Text,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Tag } from '~/core/components/Tag';

import { useCourses } from '../../core/contexts/CoursesContext';
import { CourseIndicator } from '../../screens/Teaching/CourseIndicator';
import { TeachingStackParamList } from './TeachingNavigator';
import { COURSE_ROLE_TAG_COLOR, CourseRole, getCourseRole } from './courseRole';

interface Props {
  course: any;
  accessible?: boolean;
  accessibilityLabel?: string;
  badge?: number;
  showAllModules?: boolean;
  disabled?: boolean;
  role?: CourseRole;
  onPress?: () => void;
}

/**
 * A list item with support for a title, subtitle, leading and trailing
 * elements. If a linkTo is provided, a forward icon is automatically
 * displayed as a trailing element on iOS.
 */
export const CourseListItem = ({
  course,
  accessible,
  disabled,
  role: roleProp,
  onPress,
}: Props) => {
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);
  const { colors } = useTheme();
  const { setSelectedCourse } = useCourses();
  const { courses: coursesPrefs } = usePreferencesContext();
  const uniqueShortcode = course.uniqueShortcode ?? course.code;
  const title = coursesPrefs[uniqueShortcode]?.shortName || course.title;
  const navigation =
    useNavigation<NativeStackNavigationProp<TeachingStackParamList>>();

  const courseRole: CourseRole = roleProp ?? getCourseRole(course) ?? 'owner';
  const role = t(`teachingScreen.${courseRole}`);

  const subtitle = useMemo(() => {
    return (
      <Row style={styles.subtitle} pt={1}>
        <Tag text={role} color={COURSE_ROLE_TAG_COLOR[courseRole]} />
        <Text
          style={[styles.subtitleText, { color: colors.secondaryText }]}
          numberOfLines={1}
        >
          {course.code}
        </Text>
      </Row>
    );
  }, [styles, course.code, role, courseRole, colors.secondaryText]);

  return (
    <ListItem
      /*

        ***** THIS SHOULD BE THE WAY TO NAVIGATE INSTEAD OF USING onPress AS DONE FOR STUDENTS APP ******
        ** maintain onPress for now to keep existing behavior **
        
        linkTo={{
          screen: 'Course',
          params: {
            id: course.id,
          },
        }}
        */

      accessible={accessible}
      accessibilityRole="button"
      accessibilityLabel={[title, role, course.code].filter(Boolean).join(', ')}
      accessibilityHint={t('teachingScreen.courseHint')}
      accessibilityState={{ disabled: !!disabled }}
      title={title}
      subtitle={subtitle}
      leadingItem={<CourseIndicator uniqueShortcode={uniqueShortcode} />}
      trailingItem={<DisclosureIndicator />}
      disabled={disabled}
      onPress={
        onPress ??
        (() => {
          setSelectedCourse(course);
          navigation.navigate('Course', { from: 'MyCourses' });
        })
      }
    />
  );
};

const createStyles = ({ spacing, fontSizes }: Theme) =>
  StyleSheet.create({
    subtitle: {
      display: 'flex',
      alignItems: 'center',
      gap: spacing[2],
      alignSelf: 'stretch',
    },
    subtitleText: {
      fontSize: fontSizes.sm,
    },
  });
