import { useTranslation } from 'react-i18next';

import { TopTabBar, screenErrorLayout } from '@polito/lib/ui';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { ParamListBase } from '@react-navigation/native';

import { Offerings } from '../screens/Offerings';

interface OfferingTabsParamList extends ParamListBase {
  OfferingBachelorScreen: undefined;
  OfferingMasterScreen: undefined;
}

const TopTabs = createMaterialTopTabNavigator<OfferingTabsParamList>();

const OfferingBachelorScreen = () => <Offerings type="bachelor" />;
const OfferingMasterScreen = () => <Offerings type="master" />;

export const OfferingTopTabsNavigator = () => {
  const { t } = useTranslation();

  return (
    <TopTabs.Navigator
      screenLayout={screenErrorLayout}
      tabBar={props => <TopTabBar {...props} />}
    >
      <TopTabs.Screen
        name="OfferingBachelorScreen"
        component={OfferingBachelorScreen}
        options={{ title: t('offeringBachelorScreen.title') }}
      />
      <TopTabs.Screen
        name="OfferingMasterScreen"
        component={OfferingMasterScreen}
        options={{ title: t('offeringMasterScreen.title') }}
      />
    </TopTabs.Navigator>
  );
};
