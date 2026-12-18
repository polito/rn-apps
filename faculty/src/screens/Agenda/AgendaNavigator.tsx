import { useTranslation } from 'react-i18next';
import { Platform, TouchableOpacity, View } from 'react-native';

import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import {
  PlacesNavigator,
  type PlacesStackParamList,
} from '@polito/lib/features/places';
import { Text, useTheme, useTitlesStyles } from '@polito/lib/ui';
import { NavigatorScreenParams, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { Logo } from '../../core/components/Logo';
import { AgendaScreen } from './AgendaScreen';
import { AgendaWeekScreen } from './AgendaWeekScreen';
import { LectureScreen } from './LectureScreen';
import { NoteForm } from './NoteForm';
import { SingleElementScreen } from './SingleElementScreen';

export type AgendaStackParamList = {
  Agenda2: undefined;
  Lecture: undefined;
  AgendaWeek: undefined;
  Form: undefined;
  SingleElement: undefined;
  PlacesAgendaStack: NavigatorScreenParams<PlacesStackParamList>;
};

const CustomBackButton2 = () => {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={() => {
        navigation.goBack(); // Altrimenti torna alla schermata "Courses"
      }}
      style={{ paddingHorizontal: 10 }}
      accessibilityRole="button"
      accessibilityLabel={t('common.back')}
    >
      <FontAwesomeIcon icon={faArrowLeft} size={22} color={colors.prose} />
    </TouchableOpacity>
  );
};

const Stack = createNativeStackNavigator<AgendaStackParamList>();

export const AgendaNavigator = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { colors } = theme;
  const tabBarStyle: any = {
    position: Platform.select({ ios: 'absolute' }),
  };
  if (Platform.OS === 'ios') {
    tabBarStyle.height = 84;
  }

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
      <Stack.Screen
        name="Agenda2"
        component={AgendaScreen}
        options={{
          headerLargeTitle: false,
          headerLeft: () => <Logo />,
          headerTitle: t('Agenda'),
          headerTransparent: false,
          headerShadowVisible: false,
        }}
      />

      <Stack.Screen
        name="AgendaWeek"
        component={AgendaWeekScreen}
        options={{
          headerLargeTitle: false,
          headerLeft: () => <Logo />,
          headerTitle: t('Agenda'),
          headerTransparent: false,
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="Lecture"
        component={LectureScreen}
        options={{
          headerTitle: 'Lezione',
        }}
      />

      <Stack.Screen name="Form" component={NoteForm} />

      <Stack.Screen
        name="PlacesAgendaStack"
        options={{
          title: t('other.places'),
          headerShown: false,
        }}
      >
        {() => <PlacesNavigator unreadMessagesModal={View} />}
      </Stack.Screen>
      <Stack.Screen
        name="SingleElement"
        component={SingleElementScreen}
        options={{
          headerLeft: () => <CustomBackButton2 />,
          headerTitle: () => (
            <Text
              variant="heading"
              style={{ textAlign: 'center', width: '100%', marginLeft: -20 }}
            >
              Lezione
            </Text>
          ),
          headerShown: true,
        }}
      />
    </Stack.Navigator>
  );
};
