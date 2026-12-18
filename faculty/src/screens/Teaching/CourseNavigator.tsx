import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, StyleSheet } from 'react-native';

import { faClock, faCog } from '@fortawesome/free-solid-svg-icons';
import {
  EmptyState,
  IconButton,
  Text,
  TopTabBar,
  useTheme,
  useTitlesStyles,
} from '@polito/lib/ui';
import {
  MaterialTopTabBarProps,
  createMaterialTopTabNavigator,
} from '@react-navigation/material-top-tabs';
import {
  ParamListBase,
  getFocusedRouteNameFromRoute,
} from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useCourses } from '../../core/contexts/CoursesContext';
import { FileNavigator } from '../../features/files/navigation/FileNavigator';
import { StudentsNavigator } from '../../features/students';
import { CourseContext } from './CourseContext';
import { CourseInfoScreen } from './CourseInfoScreen';
// why: register and staff tabs hidden until they are developed
// import { CourseLecturesTab } from './CourseLecturesTab';
import { CourseNoticesTab } from './CourseNoticesTab';
import { CourseSharedScreensParamList } from './CourseSharedScreens';
// import { StaffScreen } from './CourseStaffScreen';
import { TeachingStackParamList } from './TeachingNavigator';

export interface CourseTabsParamList
  extends ParamListBase, TeachingStackParamList {
  CourseInfoScreen: { courseId?: number; uniqueShortcode?: string } | undefined;
  CourseStaffScreen: undefined;
  CourseNoticesScreen: undefined;
  CourseFilesScreen: undefined;
  CourseRegisterScreen: undefined;
  CourseStudentsScreen: undefined;
  CourseAssignmentsScreen: undefined;
}

const TopTabs = createMaterialTopTabNavigator<CourseTabsParamList>();

const CourseTopTabBar = (props: MaterialTopTabBarProps) => {
  const focusedRoute = props.state.routes[props.state.index];
  const tabBarStyle = StyleSheet.flatten(
    props.descriptors[focusedRoute.key].options.tabBarStyle,
  );

  const focusedNestedRoute = getFocusedRouteNameFromRoute(
    focusedRoute as never,
  );
  const hideTabsOnAndroid =
    Platform.OS === 'android' &&
    focusedRoute?.name === 'CourseFilesScreen' &&
    focusedNestedRoute != null &&
    focusedNestedRoute !== 'CourseFilesScreen';

  if (tabBarStyle?.display === 'none' || hideTabsOnAndroid) {
    return null;
  }

  return <TopTabBar {...props} disabledRoutes={['CourseAssignmentsScreen']} />;
};

const ComingSoonTab = () => {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={faClock}
      message={t('bookingsScreen.bookEventComingSoon')}
    />
  );
};

type Props = NativeStackScreenProps<CourseSharedScreensParamList, 'Course'>;

export const CourseNavigator = ({ navigation, route }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { palettes, fontSizes } = theme;
  const titleStyles = useTitlesStyles(theme);
  const { selectedCourse } = useCourses();
  const courseId = route.params?.id ?? selectedCourse?.id;
  const uniqueShortcode =
    route.params?.uniqueShortcode ?? selectedCourse?.code ?? '';
  const showAssignmentsComingSoon = () =>
    Alert.alert(
      t('common.comingSoon'),
      t('bookingsScreen.bookEventComingSoon'),
    );

  useEffect(() => {
    navigation.setOptions({
      headerTitleAlign: 'center',
      headerTitle: () => (
        <Text
          variant="title"
          style={[titleStyles.headerTitleStyle, { fontSize: 17 }]}
          numberOfLines={1}
        >
          {t('common.course')}
        </Text>
      ),
      headerRight: () => (
        <IconButton
          icon={faCog}
          color={palettes.primary[400]}
          size={fontSizes.lg}
          accessibilityRole="button"
          accessibilityLabel={t('common.preferences')}
          adjustSpacing="right"
          onPress={() => {
            if (courseId == null) return;
            navigation.navigate('CoursePreferences', {
              courseId,
              uniqueShortcode,
            });
          }}
        />
      ),
    });
  }, [
    courseId,
    fontSizes.lg,
    navigation,
    palettes.primary,
    t,
    titleStyles.headerTitleStyle,
    uniqueShortcode,
  ]);

  return (
    <CourseContext.Provider value={courseId}>
      <TopTabs.Navigator tabBar={props => <CourseTopTabBar {...props} />}>
        <TopTabs.Screen
          name="CourseInfoScreen"
          component={CourseInfoScreen}
          initialParams={{ courseId: route.params?.id, uniqueShortcode }}
          options={{ title: t('courseInfoTab.title') }}
        />
        {/* why: staff tab hidden until it is developed
        <TopTabs.Screen
          name="CourseStaffScreen"
          component={StaffScreen}
          options={{ title: t('courseStaffTab.title') }}
        />
        */}
        <TopTabs.Screen
          name="CourseNoticesScreen"
          component={CourseNoticesTab}
          options={{ title: t('courseNoticesTab.title') }}
        />
        <TopTabs.Screen
          name="CourseFilesScreen"
          component={FileNavigator}
          options={{ title: t('courseFilesTab.title') }}
        />
        {/* why: register tab hidden until it is developed
        <TopTabs.Screen
          name="CourseRegisterScreen"
          component={CourseLecturesTab}
          options={{ title: t('courseLecturesScreen.title') }}
        />
        */}
        <TopTabs.Screen
          name="CourseStudentsScreen"
          component={StudentsNavigator}
          options={{ title: t('other.students') }}
        />
        <TopTabs.Screen
          name="CourseAssignmentsScreen"
          component={ComingSoonTab}
          options={{ title: t('courseAssignmentsTab.title') }}
          listeners={({ navigation: tabNavigation }) => ({
            tabPress: event => {
              event.preventDefault();
              showAssignmentsComingSoon();
            },
            focus: () => {
              tabNavigation.navigate('CourseStudentsScreen');
            },
          })}
        />
      </TopTabs.Navigator>
    </CourseContext.Provider>
  );
};
