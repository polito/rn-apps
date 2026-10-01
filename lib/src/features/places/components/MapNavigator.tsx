import { GestureHandlerRootView } from 'react-native-gesture-handler';

import {
  ComponentProps,
  ComponentType,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform, SafeAreaView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import {
  Header,
  HeaderBackButton,
  HeaderBackContext,
  Screen,
  getDefaultHeaderHeight,
  getHeaderTitle,
  useFrameSize,
  useHeaderHeight,
} from '@react-navigation/elements';
import { StackActions } from '@react-navigation/native';
import {
  DefaultRouterOptions,
  NavigationProp,
  ParamListBase,
  RouteProp,
  StackActionHelpers,
  StackNavigationState,
  StackRouter,
  createNavigatorFactory,
  useNavigationBuilder,
} from '@react-navigation/native';
import {
  NativeStackNavigationEventMap,
  NativeStackNavigationOptions,
  NativeStackNavigatorProps,
} from '@react-navigation/native-stack';
import { BackgroundLayer, Camera, MapView } from '@rnmapbox/maps';

import { IS_ANDROID, IS_IOS } from '../../../core/constants';
import { usePreferencesContext } from '../../../core/contexts/PreferencesContext';
import { useDeviceOrientation } from '../../../core/hooks/useDeviceOrientation';
import { useKeyboardVisibile } from '../../../core/hooks/useKeyboardVisibile';
import { ActivityIndicator } from '../../../ui/components/ActivityIndicator';
import { GlobalStyles } from '../../../ui/styles/GlobalStyles';
import { MapNavigatorContext } from '../contexts/MapNavigatorContext';

interface Insets {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

interface RouteProps {
  renderRoute: (...args: unknown[]) => ReactNode;
}

const Route = ({ renderRoute }: RouteProps) => {
  const headerHeight = useHeaderHeight();
  const keyboardVisible = useKeyboardVisibile();
  const tabBarHeight = useBottomTabBarHeight();
  return (
    <SafeAreaView
      style={{
        position: 'absolute',
        top: headerHeight,
        bottom: IS_ANDROID && keyboardVisible ? 0 : tabBarHeight,
        left: 0,
        right: 0,
      }}
      pointerEvents="box-none"
    >
      {renderRoute()}
    </SafeAreaView>
  );
};

const IOSBackChevron = ({ tintColor }: { tintColor: string | undefined }) => (
  <View
    style={{
      marginLeft: 8,
      marginRight: 6,
      marginTop: 3,
      justifyContent: 'center',
      alignItems: 'center',
    }}
  >
    <Svg width="12" height="19" viewBox="0 0 11 21" fill="none">
      <Path
        d="M10.5 1.5L1.5 10.5L10.5 19.5"
        stroke={tintColor ?? '#007AFF'}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  </View>
);

const MapNavigator = ({
  initialRouteName,
  children,
  screenOptions,
}: NativeStackNavigatorProps) => {
  const { state, navigation, descriptors, NavigationContent } =
    useNavigationBuilder<
      StackNavigationState<ParamListBase>,
      DefaultRouterOptions,
      StackActionHelpers<any>,
      MapNavigationOptions,
      NativeStackNavigationEventMap
    >(StackRouter, {
      children,
      screenOptions,
      initialRouteName,
    });
  const mapRef = useRef<MapView>(null);
  const cameraRef = useRef<Camera>(null);
  const currentRoute = descriptors[state.routes[state.index].key];
  const mapDefaultOptions = currentRoute.options?.mapDefaultOptions ?? {};
  const mapOptions = currentRoute.options?.mapOptions ?? {};
  const cameraOptions = useMemo(
    () => ({
      ...(mapDefaultOptions?.camera ?? {}),
      ...(mapOptions?.camera ?? {}),
    }),
    [mapDefaultOptions?.camera, mapOptions?.camera],
  );
  const previousKey = state.routes[state.index - 1]?.key;
  const previousDescriptor = previousKey ? descriptors[previousKey] : undefined;
  const parentHeaderBack = useContext(HeaderBackContext);
  const { accessibility } = usePreferencesContext();

  const headerBack = previousDescriptor
    ? {
        title: getHeaderTitle(
          previousDescriptor.options,
          previousDescriptor.route.name,
        ),
      }
    : parentHeaderBack;
  const canGoBack = headerBack !== undefined;
  const title = getHeaderTitle(
    currentRoute.options,
    state.routes[state.index].name,
  );
  const orientation = useDeviceOrientation();
  const [rotating, setRotating] = useState(IS_IOS);
  const MapDefaultContent = currentRoute.options?.mapDefaultContent;
  const MapContent = currentRoute.options?.mapContent;
  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    if (IS_IOS) {
      setRotating(true);
      setTimeout(() => {
        setRotating(false);
      }, 1500);
    }
  }, [orientation]);

  useEffect(() => {
    if (
      !IS_IOS ||
      !cameraRef.current ||
      Object.keys(cameraOptions).length === 0
    ) {
      return;
    }

    const frame = requestAnimationFrame(() =>
      cameraRef.current?.setCamera(cameraOptions),
    );

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [cameraOptions]);

  useEffect(() =>
    // reaped from @react-navigation/native-stack/src/navigators/createNativeStackNavigator
    // @ts-expect-error: there may not be a tab navigator in parent
    navigation?.addListener?.('tabPress', e => {
      const isFocused = navigation.isFocused();
      requestAnimationFrame(() => {
        if (state.index > 0 && isFocused && !e.defaultPrevented) {
          navigation.dispatch({
            ...StackActions.popToTop(),
            target: state.key,
          });
        }
      });
    }),
  );

  const {
    header,
    headerShown,
    headerTintColor,
    headerLeft,
    headerRight,
    headerTitle,
    headerTitleAlign,
    headerTitleStyle,
    headerStyle,
    headerShadowVisible,
    headerTransparent,
    headerBackground,
    headerBackTitle,
    headerBackTitleStyle,
    headerBackVisible,
  } = currentRoute.options;

  const frame = useFrameSize(s => s, true);
  const insets = useSafeAreaInsets();
  const hdrHeight = getDefaultHeaderHeight(frame, false, insets.top);
  const headerStyleFixtures = Platform.select({
    ios: {
      transform: [{ translateY: -3 }],
    },
    android: {
      height: hdrHeight - 8,
    },
  });

  return (
    <NavigationContent>
      <GestureHandlerRootView style={GlobalStyles.grow}>
        <BottomSheetModalProvider>
          <Screen
            focused={true}
            navigation={currentRoute.navigation}
            route={currentRoute.route}
            headerShown={headerShown}
            headerTransparent={headerTransparent}
            header={
              header !== undefined ? (
                header({
                  back: headerBack
                    ? 'href' in headerBack
                      ? headerBack
                      : { ...headerBack, href: '' }
                    : undefined,
                  options: currentRoute.options,
                  route: currentRoute.route,
                  navigation: currentRoute.navigation,
                })
              ) : (
                <Header
                  title={title}
                  headerTintColor={headerTintColor}
                  headerLeft={
                    headerBackVisible !== false
                      ? typeof headerLeft === 'function'
                        ? ({ tintColor }) =>
                            headerLeft({
                              tintColor,
                              canGoBack,
                              label: headerBackTitle,
                            })
                        : headerLeft === undefined && canGoBack
                          ? ({ tintColor }) =>
                              IS_IOS ? (
                                <HeaderBackButton
                                  tintColor={tintColor}
                                  backImage={() => (
                                    <IOSBackChevron tintColor={tintColor} />
                                  )}
                                  onPress={navigation.goBack}
                                  label={
                                    headerBackTitle ??
                                    previousDescriptor?.options.title
                                  }
                                  displayMode={
                                    IS_IOS && headerBackVisible
                                      ? 'default'
                                      : 'minimal'
                                  }
                                  labelStyle={headerBackTitleStyle}
                                />
                              ) : (
                                <HeaderBackButton
                                  tintColor={tintColor}
                                  onPress={navigation.goBack}
                                  label={
                                    headerBackTitle ??
                                    previousDescriptor?.options.title
                                  }
                                  displayMode={
                                    IS_IOS && headerBackVisible
                                      ? 'default'
                                      : 'minimal'
                                  }
                                  labelStyle={headerBackTitleStyle}
                                />
                              )
                          : headerLeft
                      : undefined
                  }
                  headerRight={
                    typeof headerRight === 'function'
                      ? ({ tintColor }) => headerRight({ tintColor, canGoBack })
                      : headerRight
                  }
                  headerTitle={
                    typeof headerTitle === 'function'
                      ? ({ children: titleChildren, tintColor }) =>
                          headerTitle({ children: titleChildren, tintColor })
                      : headerTitle
                  }
                  headerTitleAlign={headerTitleAlign}
                  headerTitleStyle={headerTitleStyle}
                  headerTransparent={headerTransparent}
                  headerShadowVisible={headerShadowVisible}
                  headerBackground={headerBackground}
                  headerStyle={[headerStyle, headerStyleFixtures]}
                  headerBackgroundContainerStyle={Platform.select({
                    android: {
                      boxShadow: '0 0 8px 3px #0003',
                    },
                  })}
                />
              )
            }
          >
            <HeaderBackContext.Provider
              value={
                headerBack
                  ? 'href' in headerBack
                    ? headerBack
                    : { ...headerBack, href: '' }
                  : undefined
              }
            >
              <View
                style={[GlobalStyles.grow, rotating && { opacity: 0 }]}
                accessibilityElementsHidden={true}
                importantForAccessibility="no-hide-descendants"
              >
                <MapView
                  onPress={() => {
                    if (
                      accessibility?.fontSize &&
                      accessibility.fontSize >= 150
                    ) {
                      setSelectedId('');
                    }
                  }}
                  ref={mapRef}
                  style={GlobalStyles.grow}
                  {...mapDefaultOptions}
                  {...mapOptions}
                >
                  <BackgroundLayer id="background" />
                  <Camera ref={cameraRef} {...cameraOptions} />
                  {MapDefaultContent && <MapDefaultContent />}
                  {MapContent && <MapContent />}
                </MapView>
              </View>

              <MapNavigatorContext.Provider
                value={{ mapRef, cameraRef, selectedId, setSelectedId }}
              >
                {!rotating ? (
                  <Route renderRoute={currentRoute.render} />
                ) : (
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      { alignItems: 'center', justifyContent: 'center' },
                    ]}
                  >
                    <ActivityIndicator />
                  </View>
                )}
              </MapNavigatorContext.Provider>
            </HeaderBackContext.Provider>
          </Screen>
        </BottomSheetModalProvider>
      </GestureHandlerRootView>
    </NavigationContent>
  );
};

type MapViewProps = ComponentProps<typeof MapView>;

type MapOptions = Partial<
  Omit<MapViewProps, 'children'> & {
    camera: Partial<Parameters<typeof Camera>[0]>;
    insets?: Insets;
  }
>;
export type MapNavigationOptions = NativeStackNavigationOptions & {
  mapOptions?: MapOptions;
  mapDefaultOptions?: MapOptions;
  mapContent?: ComponentType;
  mapDefaultContent?: ComponentType;
};

export const createMapNavigator = createNavigatorFactory(MapNavigator);

export type MapNavigationProp<
  ParamList extends ParamListBase,
  RouteName extends keyof ParamList = string,
  NavigatorID extends string | undefined = undefined,
> = NavigationProp<
  ParamList,
  RouteName,
  NavigatorID,
  StackNavigationState<ParamList>,
  MapNavigationOptions,
  NativeStackNavigationEventMap
> &
  StackActionHelpers<ParamList>;

export type MapScreenProps<
  ParamList extends ParamListBase,
  RouteName extends keyof ParamList = string,
  NavigatorID extends string | undefined = undefined,
> = {
  navigation: MapNavigationProp<ParamList, RouteName, NavigatorID>;
  route: RouteProp<ParamList, RouteName>;
};
