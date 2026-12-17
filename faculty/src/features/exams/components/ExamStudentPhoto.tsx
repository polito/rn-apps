import { StyleSheet, View, ViewStyle } from 'react-native';

import { faUser } from '@fortawesome/free-solid-svg-icons';
import { ApiImage, Icon, Theme, useStylesheet } from '@polito/lib/ui';

import { FacultyExamsApi } from '../queries/examHooks';

type Props = {
  studentId: string;
  size?: number;
  round?: boolean;
};

export const ExamStudentPhoto = ({
  studentId,
  size = 100,
  round = false,
}: Props) => {
  const styles = useStylesheet(createStyles);
  const shape: ViewStyle = round
    ? { width: size, height: size, borderRadius: size / 2 }
    : { width: size, height: size * 1.05 };

  return (
    <View
      style={[styles.photo, shape]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <ApiImage
        api={FacultyExamsApi}
        request={(client, id) => client.getStudentPicture(id)}
        params={studentId}
        fileName={`student-picture-${studentId}.jpg`}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        fallback={
          <Icon icon={faUser} size={size * 0.4} color={styles.icon.color} />
        }
      />
    </View>
  );
};

const createStyles = ({ dark, palettes, shapes }: Theme) =>
  StyleSheet.create({
    photo: {
      borderRadius: shapes.md,
      backgroundColor: dark ? palettes.gray[700] : palettes.gray[200],
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    icon: {
      color: dark ? palettes.gray[400] : palettes.gray[500],
    },
  });
