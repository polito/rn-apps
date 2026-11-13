import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import {
  type EmergenciesStackParamList,
  EmergencyDetails,
  EmergencyScreen,
} from '@polito/lib/features/emergencies';
import {
  NewsScreen as LibNewsScreen,
  NewsItemScreen,
  NewsStackParamList,
} from '@polito/lib/features/news';
import {
  ContactsScreen as LibContactsScreen,
  studentsUsefulContactsList,
} from '@polito/lib/features/people';
import {
  PlacesNavigator,
  type PlacesStackParamList,
} from '@polito/lib/features/places';
import {
  HeaderLogo,
  createHeaderCloseButton,
  useTheme,
  useTitlesStyles,
} from '@polito/lib/ui';
import { TicketFAQ } from '@polito/student-api-client';
import { NavigatorScreenParams } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useNotifications } from '~/core/hooks/useNotifications';
import { UnreadMessagesModal } from '~/features/user/screens/UnreadMessagesModal';

import {
  SharedScreens,
  SharedScreensParamList,
} from '../../../shared/navigation/SharedScreens';
import { BookingScreen } from '../../agenda/screens/BookingScreen';
import { BookingSeatScreen } from '../../bookings/screens/BookingSeatScreen';
import { BookingSeatSelectionScreen } from '../../bookings/screens/BookingSeatSelectionScreen';
import { BookingSlotScreen } from '../../bookings/screens/BookingSlotScreen';
import { BookingSlotsLegendScreen } from '../../bookings/screens/BookingSlotsLegendScreen';
import { BookingTopicScreen } from '../../bookings/screens/BookingTopicScreen';
import { GuideScreen } from '../../guides/screens/GuideScreen';
import { GuidesScreen } from '../../guides/screens/GuidesScreen';
import { DegreeTopTabsNavigator } from '../../offering/navigation/DegreeTopTabsNavigator';
import { OfferingTopTabsNavigator } from '../../offering/navigation/OfferingTopTabsNavigator';
import { SurveyListScreen } from '../../surveys/screens/SurveyListScreen';
import { SurveysScreen } from '../../surveys/screens/SurveysScreen';
import { CreateTicketScreen } from '../../tickets/screens/CreateTicketScreen';
import { TicketAutoResolvedScreen } from '../../tickets/screens/TicketAutoResolvedScreen';
import { TicketFaqScreen } from '../../tickets/screens/TicketFaqScreen';
import { TicketFaqsScreen } from '../../tickets/screens/TicketFaqsScreen';
import { TicketInfoScreen } from '../../tickets/screens/TicketInfoScreen';
import { TicketResolvedScreen } from '../../tickets/screens/TicketResolvedScreen';
import { TicketScreen } from '../../tickets/screens/TicketScreen';
import { TicketsScreen } from '../../tickets/screens/TicketsScreen';
import { BookingsScreen } from '../screens/BookingsScreen';
import { JobOfferScreen } from '../screens/JobOfferScreen';
import { JobOffersScreen } from '../screens/JobOffersScreen';
import { ServicesScreen } from '../screens/ServicesScreen';

export type OfferingStackParamList = SharedScreensParamList & {
  Offering: undefined;
  Degree: { id: string; year?: string };
};

export type ServiceStackParamList = OfferingStackParamList &
  NewsStackParamList &
  EmergenciesStackParamList & {
    Services: undefined;
    Tickets: undefined;
    Ticket: { id: number };
    TicketInfo: { id: number };
    TicketResolved: { ticketId: number; markAsResolved?: boolean };
    TicketAutoResolved: { ticketId: number };
    CreateTicket: {
      topicId?: number;
      subtopicId?: number;
    };
    TicketFaqs: undefined;
    TicketFaq: { faq: TicketFAQ };
    JobOffers: undefined;
    JobOffer: {
      id: number;
    };
    Contacts: undefined;
    Bookings: undefined;
    Booking: { id: number };
    BookingTopic: undefined;
    BookingSlot: { topicId: string; topicName: string };
    BookingSlotsLegend: undefined;
    BookingSeatSelection: {
      slotId: string;
      topicId: string;
      startHour: string;
      endHour: string;
      day: string;
      hasSeatSelection: boolean | undefined;
    };
    BookingSeat: {
      bookingId: number;
      topicId: string;
      slotId: string;
      seatId: number;
    };
    Guides: undefined;
    Guide: { id: string };
    Surveys: undefined;
    SurveyList: { isCompiled: boolean };
    PlacesAgendaStack: NavigatorScreenParams<PlacesStackParamList>;
  };

const Stack = createNativeStackNavigator<ServiceStackParamList>();

const NewsScreen = () => {
  const { getUnreadsCount } = useNotifications();
  return (
    <LibNewsScreen
      isUnread={id => !!getUnreadsCount(['services', 'news', id.toString()])}
    />
  );
};

export const ServicesNavigator = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { colors } = theme;
  const ContactsScreen = () => (
    <LibContactsScreen
      usefulContacts={studentsUsefulContactsList}
      showPreferredContacts={false}
    />
  );

  return (
    <Stack.Navigator
      screenOptions={{
        headerLargeTitle: true,
        headerTransparent: Platform.select({ ios: true }),
        headerLargeStyle: {
          backgroundColor: colors.background,
        },
        headerBlurEffect: 'systemUltraThinMaterial',
        ...useTitlesStyles(theme),
      }}
    >
      <Stack.Screen
        name="Services"
        component={ServicesScreen}
        options={{
          headerLeft: () => <HeaderLogo />,
          headerTitle: t('servicesScreen.title'),
        }}
      />
      <Stack.Screen
        name="Tickets"
        component={TicketsScreen}
        options={{
          headerTitle: t('ticketsScreen.title'),
        }}
      />
      <Stack.Screen
        name="Ticket"
        component={TicketScreen}
        getId={({ params: { id } }) => id.toString()}
        options={{
          headerLargeTitle: false,
          headerTransparent: false,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.surface },
          headerTitle: '',
          headerBackTitle: t('ticketScreen.headerBackTitle'), // TODO wrong with direct navigation
        }}
      />
      <Stack.Screen
        name="TicketInfo"
        component={TicketInfoScreen}
        getId={({ params: { id } }) => id.toString()}
        options={{
          headerLargeTitle: false,
          headerTitle: '',
          headerBackTitle: t('ticketScreen.title'),
        }}
      />
      <Stack.Screen
        name="TicketResolved"
        component={TicketResolvedScreen}
        options={({ route }) => ({
          headerLargeTitle: false,
          headerTitle: `${t('ticketScreen.title')} ${route.params.ticketId}`,
          headerBackButtonDisplayMode: 'minimal',
        })}
      />
      <Stack.Screen
        name="TicketAutoResolved"
        component={TicketAutoResolvedScreen}
        options={{
          headerLargeTitle: false,
          headerTitle: '',
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen
        name="CreateTicket"
        component={CreateTicketScreen}
        options={{
          headerLargeTitle: false,
          headerTitle: t('createTicketScreen.title'),
        }}
      />
      <Stack.Screen
        name="TicketFaqs"
        component={TicketFaqsScreen}
        options={{
          headerLargeTitle: false,
          headerTitle: t('ticketFaqsScreen.title'),
        }}
      />
      <Stack.Screen
        name="TicketFaq"
        component={TicketFaqScreen}
        options={{
          headerLargeTitle: false,
          headerTitle: t('ticketFaqScreen.title'),
        }}
      />
      <Stack.Screen
        name="JobOffers"
        component={JobOffersScreen}
        options={{
          headerTitle: t('jobOffersScreen.title'),
        }}
      />
      <Stack.Screen
        name="JobOffer"
        component={JobOfferScreen}
        getId={({ params: { id } }) => id.toString()}
        options={{
          headerLargeTitle: false,
          headerTitle: t('jobOfferScreen.title'),
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen
        name="News"
        component={NewsScreen}
        options={{
          headerTitle: t('newsScreen.title'),
        }}
      />
      <Stack.Screen
        name="NewsItem"
        component={NewsItemScreen}
        getId={({ params: { id } }) => id.toString()}
        options={{
          headerTitle: t('newsScreen.title'),
          headerLargeTitle: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen
        name="Offering"
        component={OfferingTopTabsNavigator}
        options={{
          headerTitle: t('offeringScreen.title'),
          headerLargeTitle: false,
          headerTransparent: false,
          headerShadowVisible: false,
          headerLargeStyle: {
            backgroundColor: colors.headersBackground,
          },
        }}
      />
      <Stack.Screen
        name="Degree"
        component={DegreeTopTabsNavigator}
        getId={({ params: { id, year } }) => id + (year ?? '0')}
        options={{
          headerTitle: t('degreeScreen.title'),
          headerLargeTitle: false,
          headerTransparent: false,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          headerLargeStyle: {
            backgroundColor: colors.headersBackground,
          },
        }}
      />
      <Stack.Screen
        name="Contacts"
        component={ContactsScreen}
        options={{
          headerTitle: t('contactsScreen.title'),
          headerLargeStyle: {
            backgroundColor: colors.headersBackground,
          },
          headerTransparent: false,
          headerLargeTitle: false,
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="Bookings"
        component={BookingsScreen}
        options={{
          headerTitle: t('bookingsScreen.title'),
          headerLargeTitle: false,
        }}
      />
      <Stack.Screen
        name="Booking"
        component={BookingScreen}
        getId={({ params: { id } }) => id.toString()}
        options={{
          headerTitle: t('common.booking'),
          headerLargeTitle: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen
        name="BookingTopic"
        component={BookingTopicScreen}
        options={{
          headerTitle: t('bookingsScreen.newBooking'),
          headerLargeTitle: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen
        name="BookingSlot"
        component={BookingSlotScreen}
        options={({ route }) => ({
          headerTitle: route.params.topicName,
          headerLargeTitle: false,
          headerBackButtonDisplayMode: 'minimal',
          headerTransparent: false,
          headerShadowVisible: false,
          headerLargeStyle: {
            backgroundColor: colors.headersBackground,
          },
        })}
      />
      <Stack.Screen
        name="BookingSlotsLegend"
        component={BookingSlotsLegendScreen}
        options={({ navigation }) => ({
          presentation: Platform.OS === 'ios' ? 'formSheet' : 'modal',
          ...(Platform.OS === 'ios'
            ? {
                sheetAllowedDetents: 'fitToContents',
                sheetGrabberVisible: true,
              }
            : {}),
          headerTitle: t('common.legend'),
          headerLargeTitle: false,
          headerTransparent: false,
          headerShadowVisible: false,
          headerRight: createHeaderCloseButton(navigation),
        })}
      />
      <Stack.Screen
        name="BookingSeatSelection"
        component={BookingSeatSelectionScreen}
        options={{
          headerLargeTitle: false,
          headerBackButtonDisplayMode: 'minimal',
          headerTitle: t('bookingSeatScreen.title'),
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
        name="Guides"
        component={GuidesScreen}
        options={{
          headerTitle: t('guidesScreen.title'),
          headerLargeTitle: false,
        }}
      />
      <Stack.Screen
        name="Emergency"
        component={EmergencyScreen}
        options={{
          headerTitle: t('emergenciesScreen.title'),
          headerTitleAlign: 'center',
          headerLargeTitle: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen
        name="EmergencyDetails"
        component={EmergencyDetails}
        options={{
          headerTitle: '',
          headerTitleAlign: 'center',
          headerLargeTitle: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen
        name="Guide"
        component={GuideScreen}
        options={{
          headerTitle: t('guideScreen.title'),
          headerLargeTitle: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen
        name="Surveys"
        component={SurveysScreen}
        options={{
          headerTitle: t('surveysScreen.title'),
          headerLargeTitle: false,
        }}
      />
      <Stack.Screen
        name="SurveyList"
        component={SurveyListScreen}
        options={{
          headerTitle: t('surveysScreen.compiledTitle'),
          headerLargeTitle: false,
          headerBackButtonDisplayMode: 'minimal',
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
      {SharedScreens()}
    </Stack.Navigator>
  );
};
