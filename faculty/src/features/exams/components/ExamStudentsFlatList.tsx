import { ReactElement } from 'react';
import { FlatList, Platform, StyleSheet, View } from 'react-native';

import {
  BottomBarSpacer,
  Divider,
  OverviewList,
  Theme,
  useStylesheet,
} from '@polito/lib/ui';

import { ExamStudent } from '../types/exams';

type Props = {
  students: ExamStudent[];
  renderStudent: (student: ExamStudent, index: number) => ReactElement;
  emptyStateText: string;
  loading?: boolean;
  header?: ReactElement | false;
  bottomBarSpacer?: boolean;
};

export const ExamStudentsFlatList = ({
  students,
  renderStudent,
  emptyStateText,
  loading = false,
  header,
  bottomBarSpacer = false,
}: Props) => {
  const styles = useStylesheet(createStyles);
  const lastIndex = students.length - 1;

  return (
    <FlatList
      data={loading ? [] : students}
      keyExtractor={student => student.id}
      accessibilityRole="list"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={styles.content}
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      windowSize={5}
      ListHeaderComponent={
        header ? <View style={styles.header}>{header}</View> : null
      }
      ListEmptyComponent={
        <OverviewList
          indented
          loading={loading}
          emptyStateText={emptyStateText}
        />
      }
      ListFooterComponent={bottomBarSpacer ? <BottomBarSpacer /> : null}
      ItemSeparatorComponent={
        Platform.OS === 'ios'
          ? () => (
              <View style={styles.row}>
                <Divider />
              </View>
            )
          : null
      }
      renderItem={({ item, index }) => (
        <View
          style={[
            styles.row,
            index === 0 && styles.first,
            index === lastIndex && styles.last,
          ]}
        >
          {renderStudent(item, index)}
        </View>
      )}
    />
  );
};

const createStyles = ({ colors, shapes, spacing }: Theme) =>
  StyleSheet.create({
    content: {
      paddingVertical: spacing[4],
    },
    header: {
      gap: spacing[4],
      paddingBottom: spacing[4],
    },
    row: {
      marginHorizontal: spacing[4],
      backgroundColor: colors.surface,
      overflow: 'hidden',
    },
    first: {
      borderTopLeftRadius: shapes.lg,
      borderTopRightRadius: shapes.lg,
    },
    last: {
      borderBottomLeftRadius: shapes.lg,
      borderBottomRightRadius: shapes.lg,
    },
  });
