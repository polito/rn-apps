import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { faTrash } from '@fortawesome/free-solid-svg-icons';
import { FacultyCourseAssignmentOverview } from '@polito/faculty-api-client';
import {
  DisclosureIndicator,
  IconButton,
  ListItem,
  useTheme,
} from '@polito/lib/ui';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useDeleteCourseAssignment } from '../../core/queries/facultyCourseHooks';
import { TeachingStackParamList } from '../../screens/Teaching/TeachingNavigator';

interface Props {
  courseId: number;
  assignment: FacultyCourseAssignmentOverview;
}

export const AssignmentListItem = ({ courseId, assignment }: Props) => {
  const { fontSizes, palettes } = useTheme();
  const { mutate: deleteAssignment } = useDeleteCourseAssignment(courseId);
  const { t } = useTranslation();
  const navigation =
    useNavigation<NativeStackNavigationProp<TeachingStackParamList>>();

  const fileName = assignment.filename;
  const removalRequested = assignment.isRemovalRequested;
  const unread = assignment.status === 'new';
  const dangerColor = palettes.danger[600];
  const subtitle = removalRequested
    ? t('assignmentListItem.removalRequested')
    : `s${assignment.student.id} - ${assignment.student.lastName} ${assignment.student.firstName}`;

  const confirmDelete = () => {
    Alert.alert(t('other.confirm'), t('other.alertAssignment'), [
      { text: t('common.no'), style: 'cancel' },
      {
        text: t('common.yes'),
        style: 'destructive',
        onPress: () => deleteAssignment(assignment.id),
      },
    ]);
  };

  const accessibilityLabel = [
    unread ? t('assignmentListItem.unread') : undefined,
    fileName,
    subtitle,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <ListItem
      title={fileName}
      unread={unread}
      subtitle={subtitle}
      subtitleStyle={removalRequested ? { color: dangerColor } : undefined}
      trailingItem={
        removalRequested ? (
          <IconButton
            icon={faTrash}
            color={dangerColor}
            size={fontSizes.xl}
            adjustSpacing="right"
            accessibilityLabel={t('other.delete')}
            onPress={confirmDelete}
          />
        ) : (
          <DisclosureIndicator />
        )
      }
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={t('assignmentListItem.openHint')}
      accessibilityActions={
        removalRequested
          ? [{ name: 'delete', label: t('other.delete') }]
          : undefined
      }
      onAccessibilityAction={event => {
        if (event.nativeEvent.actionName === 'delete') confirmDelete();
      }}
      onPress={() =>
        navigation.navigate('Assignment', {
          courseId,
          assignmentId: assignment.id,
        })
      }
    />
  );
};
