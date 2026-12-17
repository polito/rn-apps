import { Platform } from 'react-native';

import { useTheme, useTitlesStyles } from '@polito/lib/ui';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { FileErrorBoundary } from '../FileErrorBoundary';
import { CourseFilesScreen } from '../screens/CourseFilesScreen';

export type FileStackParamList = {
  CourseFilesScreen: { courseId: number; directoryId?: string };
  CourseFolderFilesScreen: { courseId: number; directoryId: string };
  CourseFileMultiSelectScreen: {
    courseId: number;
    directoryId?: string;
    initialSelectedIds?: string[];
  };
  CourseFilesMoveScreen: {
    courseId: number;
    fileIds: string[];
    directoryIds: string[];
  };
  ModifyFileScreen: { courseId: number; fileId: string };
};

const Stack = createNativeStackNavigator<FileStackParamList>();

const modalScreenOptions = {
  headerLargeTitle: false,
  presentation:
    Platform.OS === 'android' ? ('card' as const) : ('modal' as const),
  ...(Platform.OS === 'ios' ? { sheetGrabberVisible: true } : {}),
};

/** File feature navigator hosting all file-related screens. */
export const FileNavigator = () => {
  const theme = useTheme();
  const { colors } = theme;

  return (
    <FileErrorBoundary>
      <Stack.Navigator
        screenOptions={{
          headerLargeTitle: false,
          headerTransparent: Platform.select({ ios: true }),
          headerLargeStyle: {
            backgroundColor: colors.background,
          },
          headerBlurEffect: 'systemUltraThinMaterial',
          ...useTitlesStyles(theme),
        }}
      >
        <Stack.Screen
          name="CourseFilesScreen"
          component={CourseFilesScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="CourseFolderFilesScreen"
          component={CourseFilesScreen}
          options={{
            ...modalScreenOptions,
            animation:
              Platform.OS === 'android' ? 'slide_from_right' : 'default',
            headerShown: true,
            headerTitleAlign: 'center',
          }}
        />
      </Stack.Navigator>
    </FileErrorBoundary>
  );
};
