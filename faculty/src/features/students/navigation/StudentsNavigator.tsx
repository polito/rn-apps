import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { useTheme, useTitlesStyles } from '@polito/lib/ui';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { CourseStudentsTab } from '../screens/CourseStudentsTab';
import { SelectContactMethodScreen } from '../screens/SelectContactMethodScreen';
import { SpecialNeedsScreen } from '../screens/SpecialNeedsScreen';
import { StudentContact } from '../screens/StudentContact';

export type StudentsStackParamList = {
  CourseStudentsScreen: undefined;
  StudentContact: { courseId: number; studentId: number };
  AddStudents: { courseId: number };
  SelectStudents: { courseId: number; initialSelectAll?: boolean };
  SelectContactMethod: { courseId: number; selectedIds: number[] };
  EmailCompose: { courseId: number; selectedIds: number[] };
  NotifyCompose: { courseId: number; selectedIds: number[] };
  SpecialNeeds: { courseId: number; studentId: number };
};

const Stack = createNativeStackNavigator<StudentsStackParamList>();

const modalScreenOptions = {
  headerLargeTitle: false,
  presentation: 'modal' as const,
  ...(Platform.OS === 'ios' ? { sheetGrabberVisible: true } : {}),
};

export const StudentsNavigator = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { colors } = theme;

  return (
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
        name="CourseStudentsScreen"
        component={CourseStudentsTab}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="StudentContact"
        component={StudentContact}
        options={{
          headerTitle: t('other.student'),
          headerLargeTitle: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen
        name="SelectContactMethod"
        component={SelectContactMethodScreen}
        options={{
          headerShown: false,
          presentation: 'transparentModal',
          animation: 'fade',
          contentStyle: { backgroundColor: 'transparent' },
        }}
      />
      <Stack.Screen
        name="SpecialNeeds"
        component={SpecialNeedsScreen}
        options={{
          ...modalScreenOptions,
          headerTitle: t('other.specialNeedsTitle'),
        }}
      />
    </Stack.Navigator>
  );
};
