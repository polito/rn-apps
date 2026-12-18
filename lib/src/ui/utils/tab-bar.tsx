import { createContext } from 'react';
import { StyleProp, ViewStyle } from 'react-native';

import { NavigationProp } from '@react-navigation/native';

export const tabBarStyle: ViewStyle = {
  position: 'absolute',
  display: 'flex',
};

export const TabBarStyleContext =
  createContext<StyleProp<ViewStyle>>(tabBarStyle);

export const hideTabBar = (navigation: NavigationProp<any>) => {
  navigation.setOptions({
    tabBarStyle: {
      display: 'none',
    },
  });
};

export const displayTabBar = (navigation: NavigationProp<any>) => {
  navigation.setOptions({
    tabBarStyle,
  });
};
