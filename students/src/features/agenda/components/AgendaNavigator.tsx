import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { AgendaNavigatorID, usePreferencesContext } from '@polito/lib/core';
import {
  PlacesNavigator,
  type PlacesStackParamList,
} from '@polito/lib/features/places';
import {
  HeaderLogo,
  screenErrorLayout,
  useTheme,
  useTitlesStyles,
} from '@polito/lib/ui';
import { NavigatorScreenParams } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { AppPreferences } from '~/core/types/preferences';
import { AgendaPreferencesScreen } from '~/features/agenda/screens/AgendaPreferencesScreen.tsx';
import { HiddenEventsScreen } from '~/features/agenda/screens/HiddenEventsScreen.tsx';
import { UnreadMessagesModal } from '~/features/user/screens/UnreadMessagesModal';
import {
  SharedScreens,
  SharedScreensParamList,
} from '~/shared/navigation/SharedScreens.tsx';

import { BookingSeatScreen } from '../../bookings/screens/BookingSeatScreen';
import {
  CourseSharedScreens,
  CourseSharedScreensParamList,
} from '../../courses/navigation/CourseSharedScreens';
import { ExamScreen } from '../../teaching/screens/ExamScreen';
import { AgendaScreen } from '../screens/AgendaScreen';
import { AgendaWeekScreen } from '../screens/AgendaWeekScreen';
import { BookingScreen } from '../screens/BookingScreen';
import { DeadlineScreen } from '../screens/DeadlineScreen';
import { LectureScreen } from '../screens/LectureScreen';
import { DeadlineItem, LectureItem } from '../types/AgendaItem';

export type AgendaStackParamList = CourseSharedScreensParamList &
  SharedScreensParamList & {
    Agenda: { date?: string; animated?: boolean };
    AgendaWeek: { date?: string };
    Lecture: { item: LectureItem };
    Exam: { id: number };
    Deadline: { item: DeadlineItem };
    Booking: { id: number };
    BookingSeat: {
      bookingId: number;
      topicId: string;
      slotId: string;
      seatId: number;
    };
    PlacesAgendaStack: NavigatorScreenParams<PlacesStackParamList>;
    AgendaPreferences: undefined;
    HiddenEvents: undefined;
  };

const Stack = createNativeStackNavigator<
  AgendaStackParamList,
  typeof AgendaNavigatorID
>();

export const AgendaNavigator = () => {
  const theme = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const {
    agendaScreen: { layout },
  } = usePreferencesContext<AppPreferences>();

  return (
    <Stack.Navigator
      screenLayout={screenErrorLayout}
      id={AgendaNavigatorID}
      screenOptions={{
        headerTransparent: Platform.select({ ios: true }),
        headerLargeStyle: {
          backgroundColor: colors.background,
        },
        ...useTitlesStyles(theme),
      }}
      initialRouteName={layout === 'daily' ? 'Agenda' : 'AgendaWeek'}
    >
      <Stack.Screen
        name="Agenda"
        component={AgendaScreen}
        options={({ route: { params } }) => ({
          headerLargeTitle: false,
          headerLeft: () => <HeaderLogo />,
          headerTitle: t('agendaScreen.title'),
          headerTransparent: false,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          headerLargeStyle: {
            backgroundColor: colors.headersBackground,
          },
          animation: (params?.animated ?? true) ? 'default' : 'none',
        })}
      />
      <Stack.Screen
        name="AgendaWeek"
        component={AgendaWeekScreen}
        options={{
          headerLargeTitle: false,
          headerLeft: () => <HeaderLogo />,
          headerTitle: t('agendaScreen.title'),
          headerTransparent: false,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          headerLargeStyle: {
            backgroundColor: colors.headersBackground,
          },
        }}
      />
      <Stack.Screen
        name="Lecture"
        component={LectureScreen}
        getId={({ params }) => `${params.item.courseId}${params.item.id}`}
        options={{
          headerLargeTitle: false,
          headerTitle: t('common.lecture'),
        }}
      />
      <Stack.Screen
        name="Exam"
        component={ExamScreen}
        getId={({ params }) => `${params.id}`}
        options={{
          headerLargeTitle: false,
          headerTitle: t('common.examCall'),
        }}
      />
      <Stack.Screen
        name="Booking"
        component={BookingScreen}
        getId={({ params }) => `${params.id}`}
        options={{
          headerLargeTitle: false,
          headerTitle: t('common.booking'),
        }}
      />
      <Stack.Screen
        name="BookingSeat"
        component={BookingSeatScreen}
        options={{
          headerLargeTitle: false,
          headerBackButtonDisplayMode: 'minimal',
          headerTitle: t('common.seat'),
        }}
      />
      <Stack.Screen
        name="Deadline"
        component={DeadlineScreen}
        getId={({ params }) => `${params.item.id}`}
        options={{
          headerLargeTitle: false,
          headerTitle: t('common.deadline'),
        }}
      />
      <Stack.Screen
        name="PlacesAgendaStack"
        options={{
          title: t('placeScreen.title'),
          headerShown: false,
        }}
      >
        {() => <PlacesNavigator unreadMessagesModal={UnreadMessagesModal} />}
      </Stack.Screen>
      <Stack.Screen
        name="AgendaPreferences"
        component={AgendaPreferencesScreen}
        options={{
          title: t('common.preferencesAgenda'),
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="HiddenEvents"
        component={HiddenEventsScreen}
        options={{
          title: t('common.hiddenEvents'),
          headerShown: true,
        }}
      />
      {CourseSharedScreens()}
      {SharedScreens()}
    </Stack.Navigator>
  );
};
