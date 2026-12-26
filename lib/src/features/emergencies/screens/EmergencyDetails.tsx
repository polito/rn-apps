import { useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import {
  faArrowUpRightFromSquare,
  faCircleExclamation,
  faPhone,
} from '@fortawesome/free-solid-svg-icons';
import {
  EmergencyContent,
  EmergencyCta,
  EmergencyCtaType,
} from '@polito/student-api-client';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getHtmlTextContent } from '../../../core/utils/html';
import { ActivityIndicator } from '../../../ui/components/ActivityIndicator';
import { BottomModal } from '../../../ui/components/BottomModal';
import { CtaButton, CtaButtonSpacer } from '../../../ui/components/CtaButton';
import { CtaButtonContainer } from '../../../ui/components/CtaButtonContainer';
import { DecorativeIcon } from '../../../ui/components/DecorativeIcon';
import { EmptyState } from '../../../ui/components/EmptyState';
import { HtmlView } from '../../../ui/components/HtmlView';
import { Text } from '../../../ui/components/Text';
import { useBottomBarAwareStyles } from '../../../ui/hooks/useBottomBarAwareStyles';
import { useStylesheet } from '../../../ui/hooks/useStylesheet';
import { useTheme } from '../../../ui/hooks/useTheme';
import { Theme } from '../../../ui/types/Theme';
import { useEmergencyCta } from '../hooks/useEmergencyCta';
import { useGetEmergencies } from '../queries/emergenciesHooks';
import { EmergenciesStackParamList } from '../types';

const groupCards = (cards: EmergencyContent[]) =>
  cards.reduce<{ card: EmergencyContent; notes: EmergencyContent[] }[]>(
    (groups, card) => {
      const last = groups[groups.length - 1];
      if (!card.title && last) last.notes.push(card);
      else groups.push({ card, notes: [] });
      return groups;
    },
    [],
  );

// Links inside the HTML must stay reachable, so only link-free content is
// collapsed into a single label for screen readers
const hasLinks = (html: string) => /<a[\s>]/i.test(html);

// Expands the CTA text row to the minimum touch target
const CTA_HIT_SLOP = { top: 12, bottom: 12 };

const CardBody = ({
  card,
  onCtaPress,
  getCtaHint,
  isNote = false,
}: {
  card: EmergencyContent;
  onCtaPress: (cta: EmergencyCta) => void;
  getCtaHint: (cta: EmergencyCta) => string;
  isNote?: boolean;
}) => {
  const { palettes, colors } = useTheme();
  const styles = useStylesheet(createStyles);
  const ctaColor = isNote ? colors.link : palettes.danger[600];
  const html = (
    <HtmlView
      variant="compact"
      props={{
        source: { html: card.htmlContent },
        baseStyle: styles.html,
        tagsStyles: {
          ul: styles.list,
          li: styles.listItem,
          a: styles.link,
          strong: styles.bold,
        },
      }}
    />
  );
  return (
    <>
      {hasLinks(card.htmlContent) ? (
        html
      ) : (
        <View
          accessible={true}
          accessibilityLabel={getHtmlTextContent(card.htmlContent)}
          importantForAccessibility="no-hide-descendants"
        >
          {html}
        </View>
      )}
      {card.cta.map(cta => (
        <TouchableOpacity
          key={cta.text}
          accessibilityRole={
            cta.type === EmergencyCtaType.Link ? 'link' : 'button'
          }
          accessibilityLabel={cta.text}
          accessibilityHint={getCtaHint(cta)}
          hitSlop={CTA_HIT_SLOP}
          style={[styles.cardCta, isNote && styles.noteCta]}
          onPress={() => onCtaPress(cta)}
        >
          <Text style={[styles.cardCtaText, { color: ctaColor }]}>
            {cta.text}
          </Text>
          <DecorativeIcon
            icon={
              cta.type === EmergencyCtaType.Link
                ? faArrowUpRightFromSquare
                : faPhone
            }
            color={ctaColor}
          />
        </TouchableOpacity>
      ))}
    </>
  );
};

export const EmergencyDetails = () => {
  const { t } = useTranslation();
  const navigation =
    useNavigation<NativeStackNavigationProp<EmergenciesStackParamList>>();
  const route =
    useRoute<RouteProp<EmergenciesStackParamList, 'EmergencyDetails'>>();
  const bottomBarAwareStyles = useBottomBarAwareStyles();
  const styles = useStylesheet(createStyles);
  const { data, isLoading } = useGetEmergencies();
  const { onCtaPress, getCtaHint, modal } = useEmergencyCta(data?.sites);
  const emergency = data?.emergencies.find(e => e.id === route.params.id);

  useLayoutEffect(() => {
    navigation.setOptions({ headerTitle: emergency?.name ?? '' });
  }, [emergency?.name, navigation]);

  return (
    <>
      <BottomModal dismissable {...modal} />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={bottomBarAwareStyles}
        contentInsetAdjustmentBehavior="automatic"
      >
        {isLoading && (
          <ActivityIndicator
            accessibilityLabel={t('common.loading')}
            style={styles.loader}
          />
        )}
        {!isLoading && !emergency && (
          <EmptyState
            icon={faCircleExclamation}
            message={t('common.somethingWentWrong')}
          />
        )}
        {emergency && (
          <>
            <View style={styles.accent} />
            <Text
              variant="heading"
              accessibilityRole="header"
              style={styles.heading}
            >
              {emergency.title}
            </Text>
            {groupCards(emergency.content).map(({ card, notes }, index) => (
              <View
                key={card.title ?? index}
                style={[styles.cardGroup, notes.length > 0 && styles.raised]}
              >
                <View style={styles.card}>
                  {card.title && (
                    <Text
                      variant="title"
                      accessibilityRole="header"
                      style={styles.cardTitle}
                    >
                      {card.title}
                    </Text>
                  )}
                  <CardBody
                    card={card}
                    onCtaPress={onCtaPress}
                    getCtaHint={getCtaHint}
                  />
                </View>
                {notes.map((note, i) => (
                  <View key={i} style={styles.note}>
                    <CardBody
                      card={note}
                      onCtaPress={onCtaPress}
                      getCtaHint={getCtaHint}
                      isNote
                    />
                  </View>
                ))}
              </View>
            ))}
          </>
        )}
        {emergency?.cta.map(cta => (
          <CtaButtonSpacer key={cta.text} />
        ))}
      </ScrollView>
      <CtaButtonContainer absolute>
        {emergency?.cta.map(cta => (
          <CtaButton
            key={cta.text}
            title={cta.text}
            action={() => onCtaPress(cta)}
            accessibilityHint={getCtaHint(cta)}
            absolute={false}
            variant="outlined"
            destructive
            icon={faPhone}
          />
        ))}
      </CtaButtonContainer>
    </>
  );
};

const createStyles = ({
  colors,
  dark,
  fontFamilies,
  fontSizes,
  fontWeights,
  palettes,
  shapes,
  spacing,
}: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
    },
    loader: {
      marginTop: spacing[8],
    },
    accent: {
      width: 28,
      height: 3,
      marginTop: spacing[5],
      marginLeft: spacing[4],
      backgroundColor: palettes.secondary[600],
    },
    heading: {
      fontSize: fontSizes.xl,
      marginHorizontal: spacing[4],
      marginTop: spacing[2],
    },
    cardGroup: {
      marginHorizontal: spacing[4],
      marginTop: spacing[4],
      borderRadius: shapes.lg,
      // Figma has light mode only: a shade darker than the screen in dark mode
      backgroundColor: dark ? palettes.primary[900] : palettes.gray[200],
    },
    card: {
      gap: spacing[2],
      padding: spacing[4],
      borderRadius: shapes.lg,
      backgroundColor: colors.surface,
    },
    // Figma: the card with its note is raised as one block
    raised: {
      zIndex: 1,
      elevation: 2,
      shadowColor: palettes.gray[900],
      shadowOpacity: 0.1,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
    },
    note: {
      gap: spacing[2],
      padding: spacing[4],
    },
    cardTitle: {
      fontFamily: fontFamilies.heading,
      fontSize: fontSizes.sm,
    },
    html: {
      padding: 0,
      fontSize: fontSizes.sm,
    },
    list: {
      marginTop: 0,
      marginBottom: -spacing[3],
    },
    listItem: {
      marginBottom: spacing[3],
    },
    link: {
      color: colors.link,
      textDecorationLine: 'underline',
    },
    bold: {
      fontWeight: fontWeights.semibold,
    },
    cardCta: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: spacing[2],
    },
    noteCta: {
      justifyContent: 'flex-start',
    },
    cardCtaText: {
      fontFamily: fontFamilies.title,
      fontWeight: fontWeights.medium,
      fontSize: fontSizes.sm,
      flexShrink: 1,
    },
  });
