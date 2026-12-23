import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { faUser } from '@fortawesome/free-solid-svg-icons';
import { useGetPerson } from '@polito/lib/features/people';
import {
  Icon,
  ListItem,
  OverviewList,
  Section,
  SectionHeader,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';

import { LimitedTextArea } from './LimitedTextArea';

const REQUESTER_FIELD_MAX_LENGTH = 30;

interface Props {
  /** Existing event: shows who it was booked for, read-only. */
  requester?: { name: string; id?: string };
  surname: string;
  onSurnameChange: (value: string) => void;
  username: string;
  onUsernameChange: (value: string) => void;
  email: string;
  onEmailChange: (value: string) => void;
}

/**
 * Who an existing event is booked for, read-only: name and email. Events only
 * carry the ID, so the email comes from the people API; the ID is the fallback.
 */
export const RequesterInfoSection = ({
  requester,
  separator = false,
}: {
  requester: { name: string; id?: string };
  /** Line above the section title. */
  separator?: boolean;
}) => {
  const { t } = useTranslation();
  const { colors, fontSizes } = useTheme();
  // The people API uses the same ID as a number, e.g. 002154 → 2154.
  const { data: person, isLoading } = useGetPerson(
    Number(requester.id) || undefined,
  );
  const subtitle = person?.email ?? (isLoading ? undefined : requester.id);
  const styles = useStylesheet(createStyles);

  return (
    <Section style={styles.section}>
      <SectionHeader
        title={t('bookingsScreen.requester')}
        titleStyle={styles.sectionTitle}
        ellipsizeTitle={false}
        separator={separator}
      />
      <OverviewList indented style={styles.list}>
        <ListItem
          leadingItem={
            <Icon
              icon={faUser}
              size={fontSizes['2xl']}
              color={colors.secondaryText}
            />
          }
          title={requester.name}
          titleStyle={styles.listTitle}
          subtitle={subtitle}
          subtitleStyle={styles.requesterSubtitle}
          containerStyle={styles.listItem}
        />
      </OverviewList>
    </Section>
  );
};

/** Requester of a booking: read-only when editing, editable fields when new. */
export const RequesterSection = ({
  requester,
  surname,
  onSurnameChange,
  username,
  onUsernameChange,
  email,
  onEmailChange,
}: Props) => {
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);

  if (requester) {
    return <RequesterInfoSection requester={requester} />;
  }

  return (
    <Section style={styles.section}>
      <SectionHeader
        title={t('bookingsScreen.requesterDetails')}
        titleStyle={styles.sectionTitle}
        ellipsizeTitle={false}
        separator={false}
      />
      <View style={styles.fields}>
        <LimitedTextArea
          label={t('bookingsScreen.surname')}
          value={surname}
          onChange={onSurnameChange}
          maxLength={REQUESTER_FIELD_MAX_LENGTH}
          placeholder={t('other.writeSomething')}
          multiline={false}
          autoCapitalize="words"
          autoComplete="family-name"
        />
        <LimitedTextArea
          label={t('common.username')}
          value={username}
          onChange={onUsernameChange}
          maxLength={REQUESTER_FIELD_MAX_LENGTH}
          placeholder={t('other.writeSomething')}
          multiline={false}
          autoCapitalize="none"
        />
        <LimitedTextArea
          label={t('common.email')}
          value={email}
          onChange={onEmailChange}
          maxLength={REQUESTER_FIELD_MAX_LENGTH}
          placeholder={t('other.writeSomething')}
          multiline={false}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
      </View>
    </Section>
  );
};

const createStyles = ({
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
}: Theme) =>
  StyleSheet.create({
    section: {
      marginBottom: 0,
    },
    sectionTitle: {
      fontFamily: fontFamilies.heading,
      fontSize: fontSizes.md,
      fontWeight: fontWeights.bold,
      lineHeight: 20,
      color: colors.heading,
    },
    list: {
      elevation: 0,
    },
    listItem: {
      minHeight: 52,
      paddingVertical: spacing[1],
    },
    listTitle: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.sm,
      fontWeight: fontWeights.semibold,
      lineHeight: 20,
      color: colors.title,
    },
    requesterSubtitle: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.xs,
      fontWeight: fontWeights.medium,
      lineHeight: 16,
      color: colors.prose,
    },
    fields: {
      marginTop: spacing[2],
      gap: spacing[2],
    },
  });
