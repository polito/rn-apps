import { useTranslation } from 'react-i18next';
import { Platform, TouchableOpacity } from 'react-native';

import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import {
  BookingSeatScreen,
  BookingSeatSelectionScreen,
  BookingSlotScreen,
  BookingSlotsLegendScreen,
  BookingTopicScreen,
  BookingsScreen,
  BookingsStackParamList,
} from '@polito/lib/features/bookings';
import {
  EmergencyDetails,
  EmergencyScreen,
} from '@polito/lib/features/emergencies';
import {
  NewsItemScreen,
  NewsScreen,
  NewsStackParamList,
} from '@polito/lib/features/news';
import {
  ContactsScreen as LibContactsScreen,
  PersonScreen,
  UsefulContactScreen,
  defaultUsefulContactsList,
} from '@polito/lib/features/people';
import {
  createHeaderCloseButton,
  useTheme,
  useTitlesStyles,
} from '@polito/lib/ui';
import { useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { BookEventsForm } from './BookEventsForm';
import { BookEventsRoomScreen } from './BookEventsRoomScreen';
import { BookRoomForm } from './BookRoomForm';
import { BookRoomScreen } from './BookRoomScreen';
import { BookStructureForm } from './BookStructureForm';
import { BookStructureRoomScreen } from './BookStructureRoomScreen';
import { BookingDetailScreen } from './BookingDetailScreen';
import { BookingScreen } from './BookingScreen';
import { ContactScreen } from './ContactScreen';
import { DigitalSignatureScreen } from './DigitalSignatureScreen';
import { IssueDetails } from './IssueDetails';
import { IssueReport } from './IssueReport';
import { IssueReportForm } from './IssueReportForm';
import { ServiceScreen } from './ServiceScreen';
import { SignatureScreen } from './SignatureScreen';
import { SingleBooking0 } from './SingleBooking0';
import { SingleBooking1 } from './SingleBooking1';
import { SingleBooking2 } from './SingleBooking2';
import { SupportScreen } from './SupportScreen';

export type ProfileStackParamList = NewsStackParamList &
  BookingsStackParamList & {
    Servizi: undefined;
    Contatto: undefined;
    Contacts: undefined;
    Person: { id: number };
    UsefulContact: { id: string };
    Supporto: undefined;
    Prenotazione: undefined;
    PrenotaSpaziStrutture: undefined;
    PrenotaAula: undefined;
    PrenotaSpaziEventi: undefined;
    PrenotaAulaForm: undefined;
    PrenotaEventiForm: undefined;
    PrenotaStruttureForm: undefined;
    DigitalSignature: undefined;
    Booking0: undefined;
    Booking1: undefined;
    Booking2: undefined;
    SignatureScreen: undefined;
    Emergency: undefined;
    EmergencyDetails: { id: string };
    IssueReport: undefined;
    IssueDetails: undefined;
    IssueReportForm: undefined;
  };

const CustomBackButton2 = () => {
  const navigation = useNavigation();

  return (
    <TouchableOpacity
      onPress={() => {
        navigation.goBack(); // Altrimenti torna alla schermata "Courses"
      }}
      style={{ paddingHorizontal: 10 }}
    >
      <FontAwesomeIcon icon={faArrowLeft} size={22} color="black" />
    </TouchableOpacity>
  );
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export const ServiceNavigator = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { colors } = theme;
  const ContactsScreen = () => (
    <LibContactsScreen
      usefulContacts={defaultUsefulContactsList}
      usefulContactsVisibility="onSearchFocus"
    />
  );

  return (
    <Stack.Navigator
      screenOptions={{
        headerLargeTitle: false,
        headerTransparent: Platform.select({ ios: false }),
        headerLargeStyle: {
          backgroundColor: colors.background,
        },
        ...useTitlesStyles(theme),
      }}
    >
      <Stack.Screen name="Servizi" component={ServiceScreen} />
      <Stack.Screen
        name="Contacts"
        component={ContactsScreen}
        options={{
          headerTitle: t('contactsScreen.title'),
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="Person"
        component={PersonScreen}
        getId={({ params: { id } }) => id.toString()}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="UsefulContact"
        component={UsefulContactScreen}
        getId={({ params: { id } }) => id}
        options={{
          headerTitle: '',
          headerBackTitle: t('contactsScreen.title'),
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="Contatto"
        component={ContactScreen}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="News"
        component={NewsScreen}
        options={{
          headerTitle: t('newsScreen.title'),
          headerShown: true,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />

      <Stack.Screen
        name="NewsItem"
        component={NewsItemScreen}
        getId={({ params: { id } }) => id.toString()}
        options={{
          headerTitle: t('newsScreen.title'),
          headerShown: true,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />

      <Stack.Screen
        name="Supporto"
        component={SupportScreen}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="Bookings"
        component={BookingsScreen}
        options={{
          headerTitle: t('other.bookActivities'),
          headerShown: true,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />

      <Stack.Screen
        name="Booking"
        component={BookingDetailScreen}
        getId={({ params: { id } }) => id.toString()}
        options={{
          headerTitle: t('common.booking'),
          headerShown: true,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />

      <Stack.Screen
        name="BookingTopic"
        component={BookingTopicScreen}
        options={{
          headerTitle: t('bookingsScreen.newBooking'),
          headerShown: true,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />

      <Stack.Screen
        name="BookingSlot"
        component={BookingSlotScreen}
        options={({ route }) => ({
          headerTitle: route.params.topicName,
          headerShown: true,
          headerBackButtonDisplayMode: 'minimal',
          headerShadowVisible: false,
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
          headerShown: true,
          headerShadowVisible: false,
          headerRight: createHeaderCloseButton(navigation),
        })}
      />

      <Stack.Screen
        name="BookingSeatSelection"
        component={BookingSeatSelectionScreen}
        options={{
          headerTitle: t('bookingSeatScreen.title'),
          headerShown: true,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />

      <Stack.Screen
        name="BookingSeat"
        component={BookingSeatScreen}
        options={{
          headerTitle: t('common.seat'),
          headerShown: true,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />

      <Stack.Screen
        name="Prenotazione"
        component={BookingScreen}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="PrenotaAula"
        component={BookRoomScreen}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="PrenotaSpaziEventi"
        component={BookEventsRoomScreen}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="PrenotaSpaziStrutture"
        component={BookStructureRoomScreen}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="PrenotaAulaForm"
        component={BookRoomForm}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="PrenotaEventiForm"
        component={BookEventsForm}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="PrenotaStruttureForm"
        component={BookStructureForm}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="DigitalSignature"
        component={DigitalSignatureScreen}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="Booking0"
        component={SingleBooking0}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="Booking1"
        component={SingleBooking1}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="Booking2"
        component={SingleBooking2}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="SignatureScreen"
        component={SignatureScreen}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="Emergency"
        component={EmergencyScreen}
        options={{
          headerTitle: t('emergenciesScreen.title'),
          headerTitleAlign: 'center',
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="EmergencyDetails"
        component={EmergencyDetails}
        options={{
          headerTitleAlign: 'center',
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="IssueReport"
        component={IssueReport}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="IssueDetails"
        component={IssueDetails}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="IssueReportForm"
        component={IssueReportForm}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerShown: true,
        }}
      />
    </Stack.Navigator>
  );
};
