import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  StyleSheet,
  View,
  findNodeHandle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  faChevronDown,
  faChevronUp,
  faLocationCrosshairs,
  faPhone,
} from '@fortawesome/free-solid-svg-icons';
import { EmergencySite } from '@polito/student-api-client';

import { useGeolocation } from '../../../core/hooks/useGeolocation';
import { DecorativeIcon } from '../../../ui/components/DecorativeIcon';
import { ListItem } from '../../../ui/components/ListItem';
import { ModalContent } from '../../../ui/components/ModalContent';
import { Row } from '../../../ui/components/Row';
import { Text } from '../../../ui/components/Text';
import { useStylesheet } from '../../../ui/hooks/useStylesheet';
import { useTheme } from '../../../ui/hooks/useTheme';
import { Theme } from '../../../ui/types/Theme';
import { useGetSites } from '../../places/queries/placesHooks';

type Coordinates = { latitude: number; longitude: number };

// Waits for the bottom modal to slide in before moving the focus
const FOCUS_DELAY = 300;

type Props = {
  sites: EmergencySite[];
  close: () => void;
  onCallSite: (site: EmergencySite) => void;
};

export const EmergencySitesModalContent = ({
  sites,
  close,
  onCallSite,
}: Props) => {
  const { t } = useTranslation();
  const { colors, fontSizes } = useTheme();
  const styles = useStylesheet(createStyles);
  const { bottom } = useSafeAreaInsets();
  const [showOtherSites, setShowOtherSites] = useState(false);
  const [position, setPosition] = useState<Coordinates>();
  const { getCurrentPosition, computeDistance } = useGeolocation({
    silent: true,
  });
  const { data: placesSites } = useGetSites();
  const firstSiteRef = useRef<View>(null);

  useLayoutEffect(() => {
    const timer = setTimeout(() => {
      const node = findNodeHandle(firstSiteRef.current);
      if (node) AccessibilityInfo.setAccessibilityFocus(node);
    }, FOCUS_DELAY);
    return () => clearTimeout(timer);
  }, []);

  const toggleOtherSites = useCallback(() => {
    const next = !showOtherSites;
    setShowOtherSites(next);
    AccessibilityInfo.announceForAccessibility(
      t(
        next
          ? 'emergenciesScreen.otherSitesExpanded'
          : 'emergenciesScreen.otherSitesCollapsed',
      ),
    );
  }, [showOtherSites, t]);

  useEffect(() => {
    getCurrentPosition()
      .then(setPosition)
      // Without a position the first non-backup site is shown
      .catch(() => {});
  }, [getCurrentPosition]);

  const { mainSite, isCurrentSite } = useMemo(() => {
    const fallback = sites.find(site => !site.backup) ?? sites[0];
    if (!position) return { mainSite: fallback, isCurrentSite: false };

    const nearest = sites
      .filter(site => !site.backup)
      .map(site => {
        const place = placesSites?.data?.find(s => s.id === site.siteId);
        return {
          site,
          distance: place ? computeDistance(position, place) : undefined,
        };
      })
      .filter(
        (item): item is { site: EmergencySite; distance: number } =>
          item.distance !== undefined,
      )
      .sort((a, b) => a.distance - b.distance)[0];

    if (!nearest) return { mainSite: fallback, isCurrentSite: false };
    return { mainSite: nearest.site, isCurrentSite: true };
  }, [computeDistance, placesSites?.data, position, sites]);

  const otherSites = sites.filter(site => site !== mainSite);

  const renderSite = (site: EmergencySite, isCurrent = false) => (
    <ListItem
      key={site.siteId}
      ref={site === mainSite ? firstSiteRef : undefined}
      title={site.name}
      subtitle={
        isCurrent ? (
          <Row align="center" gap={1}>
            <DecorativeIcon
              icon={faLocationCrosshairs}
              color={colors.secondaryText}
              size={fontSizes.sm}
            />
            <Text style={styles.currentLocation}>
              {t('emergenciesScreen.yourCurrentLocation')}
            </Text>
          </Row>
        ) : (
          site.phoneNumber
        )
      }
      style={styles.field}
      trailingItem={
        <DecorativeIcon icon={faPhone} color={colors.secondaryText} />
      }
      accessibilityRole="button"
      accessibilityLabel={[
        site.name,
        isCurrent ? t('emergenciesScreen.yourCurrentLocation') : undefined,
        site.phoneNumber,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint={t('emergenciesScreen.callHint')}
      onPress={() => onCallSite(site)}
    />
  );

  return (
    <ModalContent title={t('emergenciesScreen.callNearestSite')} close={close}>
      <View style={[styles.content, { paddingBottom: bottom }]}>
        {mainSite && renderSite(mainSite, isCurrentSite)}
        {otherSites.length > 0 && (
          <>
            <Text style={styles.or}>{t('emergenciesScreen.or')}</Text>
            <ListItem
              title={t(
                showOtherSites
                  ? 'emergenciesScreen.hideOtherSites'
                  : 'emergenciesScreen.viewOtherSites',
              )}
              style={styles.field}
              titleStyle={styles.otherSitesTitle}
              accessibilityRole="button"
              accessibilityState={{ expanded: showOtherSites }}
              trailingItem={
                <DecorativeIcon
                  icon={showOtherSites ? faChevronUp : faChevronDown}
                  color={colors.secondaryText}
                />
              }
              onPress={toggleOtherSites}
            />
            {showOtherSites && otherSites.map(site => renderSite(site))}
          </>
        )}
      </View>
    </ModalContent>
  );
};

const createStyles = ({ colors, shapes, spacing, fontSizes }: Theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: spacing[4],
      paddingTop: spacing[4],
      gap: spacing[2],
    },
    field: {
      backgroundColor: colors.background,
      borderRadius: shapes.md,
      overflow: 'hidden',
    },
    currentLocation: {
      fontSize: fontSizes.sm,
      color: colors.secondaryText,
    },
    otherSitesTitle: {
      fontSize: fontSizes.sm,
    },
    or: {
      textAlign: 'center',
      fontSize: fontSizes.sm,
      color: colors.secondaryText,
    },
  });
