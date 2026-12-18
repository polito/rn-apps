import { useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, ScrollView, StyleSheet } from 'react-native';

import { faFile } from '@fortawesome/free-regular-svg-icons';
import {
  faArrowUpRightFromSquare,
  faCircleInfo,
} from '@fortawesome/free-solid-svg-icons';
import {
  ActivityIndicator,
  BottomBarSpacer,
  Card,
  HtmlView,
  Icon,
  ListItem,
  OverviewList,
  TextButton,
  Theme,
  useHideTabs,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useGetCourseStudentSpecialNeeds } from '../../../core/queries/facultyCourseHooks';
import type { StudentsStackParamList } from '../navigation/StudentsNavigator';

type Props = NativeStackScreenProps<StudentsStackParamList, 'SpecialNeeds'>;

export const SpecialNeedsScreen = ({ navigation, route }: Props) => {
  const { courseId, studentId } = route.params;
  useHideTabs();
  const { palettes, dark, fontSizes, colors } = useTheme();
  const styles = useStylesheet(createStyles);
  const { data: measures, isLoading } = useGetCourseStudentSpecialNeeds(
    courseId,
    studentId,
  );
  const { t } = useTranslation();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerTransparent: false,
      headerShadowVisible: false,
      ...(Platform.OS === 'ios'
        ? {
            headerBackVisible: false,
            headerLeft: () => (
              <TextButton
                color={colors.secondaryText}
                onPress={() => navigation.goBack()}
              >
                {t('common.close')}
              </TextButton>
            ),
            headerRight: () => null,
          }
        : {}),
    });
  }, [navigation, t, colors.secondaryText]);

  if (!measures) {
    return isLoading ? <ActivityIndicator style={styles.loader} /> : null;
  }

  const iconColor = dark ? palettes.gray[50] : palettes.primary[700];

  return (
    <ScrollView
      style={styles.scroll}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Card spaced={false} style={styles.infoCard}>
        <HtmlView
          props={{ source: { html: measures.content } }}
          variant="longProse"
        />
      </Card>

      <OverviewList dividers indented style={styles.list}>
        <ListItem
          title={t('other.specialNeedsMoreDetails', {
            defaultValue: 'More Details',
          })}
          subtitle={t('other.specialNeedsMoreDetailsSubtitle', {
            defaultValue:
              'Click here to view the list of requests for this course',
          })}
          onPress={() => Linking.openURL(measures.moreDetailsUrl)}
          accessibilityRole="link"
          leadingItem={
            <Icon icon={faCircleInfo} size={fontSizes.xl} color={iconColor} />
          }
          trailingItem={
            <Icon
              icon={faArrowUpRightFromSquare}
              size={16}
              color={palettes.gray[500]}
            />
          }
        />
        <ListItem
          title={measures.handbook.name}
          onPress={() => Linking.openURL(measures.handbook.url)}
          accessibilityRole="link"
          leadingItem={
            <Icon
              icon={faFile}
              size={fontSizes.xl}
              color={palettes.darkOrange[600]}
            />
          }
          isAction
        />
      </OverviewList>
      <BottomBarSpacer />
    </ScrollView>
  );
};

const createStyles = ({ spacing, palettes, colors, dark }: Theme) =>
  StyleSheet.create({
    loader: {
      marginVertical: spacing[8],
    },
    scroll: {
      flex: 1,
    },
    content: {
      paddingTop: spacing[4],
      paddingBottom: spacing[4],
    },
    infoCard: {
      marginHorizontal: spacing[5],
      marginBottom: spacing[4],
      padding: spacing[4],
      backgroundColor: dark ? colors.surface : palettes.info[100],
      borderWidth: 1,
      borderColor: palettes.primary[dark ? 400 : 500],
      elevation: 0,
    },
    list: {
      marginHorizontal: spacing[5],
    },
  });
