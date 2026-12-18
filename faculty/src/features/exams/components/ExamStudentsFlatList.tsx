import { ReactElement } from 'react';
import {
  FlatList,
  Platform,
  RefreshControlProps,
  StyleSheet,
  View,
} from 'react-native';

import {
  BottomBarSpacer,
  Divider,
  OverviewList,
  Theme,
  useStylesheet,
} from '@polito/lib/ui';

type Props<T extends { id: string | number }> = {
  students: T[];
  renderStudent: (student: T, index: number) => ReactElement;
  emptyStateText: string;
  loading?: boolean;
  header?: ReactElement | false;
  bottomBarSpacer?: boolean;
  footer?: ReactElement;
  refreshControl?: ReactElement<RefreshControlProps>;
};

export const ExamStudentsFlatList = <T extends { id: string | number }>({
  students,
  renderStudent,
  emptyStateText,
  loading = false,
  header,
  bottomBarSpacer = false,
  footer,
  refreshControl,
}: Props<T>) => {
  const styles = useStylesheet(createStyles);
  const lastIndex = students.length - 1;

  return (
    <FlatList
      data={loading ? [] : students}
      keyExtractor={student => String(student.id)}
      accessibilityRole="list"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={refreshControl}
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
      ListFooterComponent={
        footer ?? (bottomBarSpacer ? <BottomBarSpacer /> : null)
      }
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
