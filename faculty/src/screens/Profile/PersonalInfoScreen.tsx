import { ReactElement, useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faAddressCard,
  faCircleQuestion,
  faCreditCard,
  faEnvelope,
  faFile,
} from '@fortawesome/free-regular-svg-icons';
import {
  faBuildingColumns,
  faHouse,
  faMobileScreen,
  faPaperclip,
  faPen,
  faPhone,
  faPlus,
} from '@fortawesome/free-solid-svg-icons';
import { ProfileAddress } from '@polito/faculty-api-client';
import { RTFTrans } from '@polito/lib/features/auth';
import {
  Badge,
  BottomModal,
  Icon,
  IconButton,
  ListItem,
  LoadingContainer,
  OverviewList,
  RefreshControl,
  Row,
  Section,
  SectionHeader,
  StatefulMenuView,
  Text,
  Theme,
  useBottomBarAwareStyles,
  useBottomModal,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { types } from '@react-native-documents/picker';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { DateTime } from 'luxon';

import {
  useGetFacultyProfile,
  useSavePersonalContact,
  useUpdateFacultyProfile,
  useUploadFacultyCurriculum,
} from '../../core/queries/profileHooks';
import { ContactKind, ContactSheet, InfoSheet } from './ContactSheet';
import { confirmAlert, pickFile } from './ProfileFormFields';
import { ProfileStackParamList } from './ProfileNavigator';

type Props = NativeStackScreenProps<ProfileStackParamList, 'PersonalInfo'>;

type ContactSlot = {
  type: string;
  labelKey: string;
  kind: ContactKind;
  icon: IconDefinition;
};

const fixedContacts: ContactSlot[] = [
  {
    type: 'email',
    labelKey: 'personalInfoScreen.privateMail',
    kind: 'email',
    icon: faEnvelope,
  },
  {
    type: 'mobile',
    labelKey: 'personalInfoScreen.mobile',
    kind: 'phone',
    icon: faMobileScreen,
  },
];

const optionalContacts: ContactSlot[] = [
  {
    type: 'pec',
    labelKey: 'personalInfoScreen.pec',
    kind: 'email',
    icon: faEnvelope,
  },
  {
    type: 'phone',
    labelKey: 'personalInfoScreen.homePhone',
    kind: 'phone',
    icon: faPhone,
  },
  {
    type: 'residencePhone',
    labelKey: 'personalInfoScreen.residencePhone',
    kind: 'phone',
    icon: faPhone,
  },
];

const isType = (type: string, expected: string) =>
  type.toLowerCase() === expected;

const formatDate = (date: Date) =>
  DateTime.fromJSDate(date).toFormat('dd/MM/yyyy');

const formatAddress = (address?: ProfileAddress | null) =>
  address
    ? [
        address.address,
        address.district,
        address.postalCode,
        address.municipality
          ? `${address.municipality.name} (${address.municipality.province.id})`
          : address.city,
        address.country.id !== 'IT' && address.country.name,
      ]
        .filter(Boolean)
        .join(', ')
    : undefined;

export const PersonalInfoScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const { colors, palettes, fontSizes } = useTheme();
  const styles = useStylesheet(createStyles);
  const bottomBarAwareStyles = useBottomBarAwareStyles();
  const profileQuery = useGetFacultyProfile();
  const profile = profileQuery.data;
  const { mutateAsync: updateProfile } = useUpdateFacultyProfile();
  const { mutateAsync: saveContact } = useSavePersonalContact();
  const { mutateAsync: uploadCurriculum } = useUploadFacultyCurriculum();
  const { open, close, modal } = useBottomModal();

  useLayoutEffect(() => {
    navigation.setOptions({ headerTitle: t('other.personalInfo') });
  }, [navigation, t]);

  const onError = () => Alert.alert(t('common.error'));

  const personalData = profile?.personalData;
  const contacts = profile?.personalContacts.contacts ?? [];
  const findContact = (type: string) =>
    contacts.find(c => isType(c.type, type));
  const contactValue = (type: string) => findContact(type)?.value;
  const knownTypes = [...fixedContacts, ...optionalContacts].map(c => c.type);
  const otherContacts = contacts.filter(
    c => !knownTypes.some(type => isType(c.type, type)),
  );

  const leading = (icon: IconDefinition) => (
    <Icon icon={icon} size={fontSizes.xl} color={colors.title} />
  );

  const trailing = (icon: IconDefinition) => (
    <Icon icon={icon} size={fontSizes.md} color={colors.secondaryText} />
  );

  const editableItem = ({
    title,
    subtitle,
    icon,
    onPress,
    trailingIcon = faPen,
    comingSoon,
  }: {
    title: string;
    subtitle?: string;
    icon: IconDefinition;
    onPress?: () => void;
    trailingIcon?: IconDefinition;
    comingSoon?: boolean;
  }): ReactElement => (
    <ListItem
      key={title}
      title={title}
      subtitle={subtitle || '-'}
      subtitleProps={{ numberOfLines: 2 }}
      leadingItem={leading(icon)}
      trailingItem={
        onPress ? (
          trailing(trailingIcon)
        ) : comingSoon ? (
          // why: "Coming soon" badge next to the pencil hidden for now, may come back
          <Icon icon={faPen} size={fontSizes.md} color={colors.disableTitle} />
        ) : undefined
      }
      onPress={
        onPress ??
        (comingSoon
          ? () =>
              Alert.alert(
                t('common.comingSoon'),
                t('bookingsScreen.bookEventComingSoon'),
              )
          : undefined)
      }
      accessibilityRole={onPress || comingSoon ? 'button' : undefined}
      accessibilityLabel={[
        title,
        subtitle || t('common.noValue'),
        comingSoon ? t('common.comingSoon') : undefined,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint={
        onPress
          ? t(
              trailingIcon === faPen
                ? 'personalInfoScreen.edit'
                : 'personalInfoScreen.upload',
              { field: title },
            )
          : undefined
      }
    />
  );

  const openContactSheet = ({
    title,
    label,
    kind,
    value,
    confirmMessage,
    onConfirm,
  }: {
    title: string;
    label: string;
    kind: ContactKind;
    value?: string;
    confirmMessage?: string;
    onConfirm: (value: string) => void;
  }) =>
    open(
      <ContactSheet
        title={title}
        label={label}
        kind={kind}
        initialValue={value}
        confirmMessage={confirmMessage}
        onConfirm={onConfirm}
        close={close}
      />,
    );

  const editWebsite = () =>
    openContactSheet({
      title: t('personalInfoScreen.website'),
      label: t('personalInfoScreen.websiteUrl'),
      kind: 'url',
      value: profile?.publicData.personalWebsiteUrl,
      confirmMessage: t('personalInfoScreen.websiteAlert'),
      onConfirm: personalWebsiteUrl =>
        updateProfile({ publicData: { personalWebsiteUrl } }).catch(onError),
    });

  const editContact = ({ type, labelKey, kind }: ContactSlot) => {
    const contact = findContact(type);
    const value = contact?.value;
    const isNew = !value;
    openContactSheet({
      title: t(
        isNew
          ? 'personalInfoScreen.addContact'
          : 'personalInfoScreen.updateContact',
      ),
      label: t(labelKey),
      kind,
      value,
      onConfirm: newValue =>
        saveContact({
          type: contact?.type ?? type,
          value: newValue,
          isNew,
        }).catch(onError),
    });
  };

  const uploadCv = async (language: 'it' | 'en') => {
    const file = await pickFile([types.pdf]);
    if (!file) return;
    confirmAlert(t, t('personalInfoScreen.cvAlert'), () =>
      uploadCurriculum({
        language,
        file: {
          uri: file.uri,
          name: file.name,
          type: file.type,
        } as unknown as Blob,
      }).catch(onError),
    );
  };

  const infoButton = (section: string, content: ReactElement) => (
    <IconButton
      icon={faCircleQuestion}
      size={fontSizes.md}
      color={colors.link}
      accessibilityLabel={t('personalInfoScreen.sectionInfo', { section })}
      onPress={() =>
        open(
          <InfoSheet title={section} close={close}>
            {content}
          </InfoSheet>,
        )
      }
      adjustSpacing="right"
    />
  );

  const registryTitle = t('personalInfoScreen.registry');
  const institutionalTitle = t('personalInfoScreen.institutionalContacts');
  const missingOptionalContacts = optionalContacts.filter(
    c => !contactValue(c.type),
  );
  const birthPlace = personalData?.birthPlace;

  const registryRows = [
    { label: t('personalInfoScreen.serialNumber'), value: personalData?.id },
    {
      label: t('personalInfoScreen.fiscalCode'),
      value: personalData?.fiscalCode,
    },
    {
      label: t('personalInfoScreen.birth'),
      value:
        personalData &&
        t('personalInfoScreen.birthValue', {
          date: formatDate(personalData.birthDate),
          place: birthPlace!.province
            ? `${birthPlace!.city} (${birthPlace!.province.id})`
            : `${birthPlace!.city}, ${birthPlace!.country.name}`,
          interpolation: { escapeValue: false },
        }),
    },
    {
      label: t('personalInfoScreen.civilStatus'),
      value: personalData?.maritalStatus,
    },
  ];

  return (
    <>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[bottomBarAwareStyles, styles.container]}
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={<RefreshControl manual queries={[profileQuery]} />}
      >
        <LoadingContainer loading={profileQuery.isLoading}>
          <Section>
            <SectionHeader
              title={registryTitle}
              trailingItem={infoButton(
                registryTitle,
                <RTFTrans
                  i18nKey="personalInfoScreen.registryInfo"
                  style={styles.infoText}
                />,
              )}
            />
            <OverviewList indented dividers={false}>
              {registryRows.map(row => (
                <Row
                  key={row.label}
                  justify="space-between"
                  gap={4}
                  style={styles.registryRow}
                  accessible
                  accessibilityLabel={`${row.label}: ${row.value || t('common.noValue')}`}
                >
                  <Text style={styles.registryLabel}>{row.label}</Text>
                  <Text weight="semibold" style={styles.registryValue}>
                    {row.value || '-'}
                  </Text>
                </Row>
              ))}
            </OverviewList>
            <View style={styles.residence}>
              <OverviewList indented>
                {editableItem({
                  title: t('personalInfoScreen.residence'),
                  subtitle: formatAddress(personalData?.residenceAddress),
                  icon: faHouse,
                  comingSoon: true,
                })}
              </OverviewList>
            </View>
          </Section>

          <Section>
            <SectionHeader title={t('personalInfoScreen.websiteAndCv')} />
            <OverviewList indented>
              {editableItem({
                title: t('personalInfoScreen.website'),
                subtitle: profile?.publicData.personalWebsiteUrl,
                icon: faEnvelope,
                onPress: editWebsite,
              })}
              {(['it', 'en'] as const).map(language => {
                const cv = profile?.publicData.curricula.find(
                  c => c.language === language,
                );
                return editableItem({
                  title: t(
                    `personalInfoScreen.cv${language === 'it' ? 'It' : 'En'}`,
                  ),
                  subtitle: cv
                    ? t('personalInfoScreen.uploadedOn', {
                        date: formatDate(cv.uploadedAt),
                        interpolation: { escapeValue: false },
                      })
                    : t('personalInfoScreen.notUploaded'),
                  icon: faFile,
                  trailingIcon: faPaperclip,
                  onPress: () => uploadCv(language),
                });
              })}
            </OverviewList>
          </Section>

          <Section>
            <SectionHeader
              title={institutionalTitle}
              trailingItem={infoButton(
                institutionalTitle,
                <>
                  <Text style={styles.infoText}>
                    {t('personalInfoScreen.institutionalInfo')}
                  </Text>
                  {(['Mobile', 'Phone', 'Email'] as const).map(kind => (
                    <Text key={kind} style={styles.infoText}>
                      {'• '}
                      <RTFTrans
                        i18nKey={`personalInfoScreen.institutionalInfo${kind}`}
                        style={styles.infoText}
                      />
                    </Text>
                  ))}
                </>,
              )}
            />
            <OverviewList indented>
              {profile?.institutionalContacts.map(contact => {
                const title = t(
                  isType(contact.type, 'email')
                    ? 'personalInfoScreen.institutionalEmail'
                    : 'personalInfoScreen.institutionalPhone',
                );
                const visibility = t(
                  contact.isVisibleInDirectory
                    ? 'personalInfoScreen.public'
                    : 'personalInfoScreen.hidden',
                );
                return (
                  <ListItem
                    key={`${contact.type}-${contact.value}`}
                    title={title}
                    subtitle={contact.value || '-'}
                    leadingItem={leading(
                      isType(contact.type, 'email') ? faEnvelope : faPhone,
                    )}
                    accessibilityLabel={`${title}, ${contact.value || t('common.noValue')}, ${visibility}`}
                    trailingItem={
                      <Badge
                        text={visibility}
                        backgroundColor={
                          contact.isVisibleInDirectory
                            ? palettes.success[100]
                            : palettes.danger[100]
                        }
                        foregroundColor={
                          contact.isVisibleInDirectory
                            ? palettes.success[700]
                            : palettes.danger[700]
                        }
                      />
                    }
                  />
                );
              })}
            </OverviewList>
          </Section>

          <Section>
            <SectionHeader
              title={t('personalInfoScreen.personalContacts')}
              trailingItem={
                missingOptionalContacts.length > 0 ? (
                  <StatefulMenuView
                    actions={missingOptionalContacts.map(c => ({
                      id: c.type,
                      title: t(c.labelKey),
                    }))}
                    onPressAction={({ nativeEvent: { event } }) => {
                      const contact = optionalContacts.find(
                        c => c.type === event,
                      );
                      if (contact) editContact(contact);
                    }}
                  >
                    <Row
                      align="center"
                      gap={1}
                      accessible
                      accessibilityRole="button"
                      accessibilityLabel={t('personalInfoScreen.add')}
                      accessibilityHint={t('personalInfoScreen.addContactHint')}
                    >
                      <Text variant="link">{t('personalInfoScreen.add')}</Text>
                      <Icon
                        icon={faPlus}
                        size={fontSizes.sm}
                        color={colors.link}
                      />
                    </Row>
                  </StatefulMenuView>
                ) : undefined
              }
            />
            <OverviewList indented>
              {fixedContacts.map(c =>
                editableItem({
                  title: t(c.labelKey),
                  subtitle: contactValue(c.type),
                  icon: c.icon,
                  onPress: () => editContact(c),
                }),
              )}
              {editableItem({
                title: t('personalInfoScreen.mailingAddress'),
                subtitle: formatAddress(
                  profile?.personalContacts.contactAddress,
                ),
                icon: faAddressCard,
                onPress: () =>
                  navigation.navigate('AddressForm', { target: 'mailing' }),
              })}
              {optionalContacts
                .filter(c => !!contactValue(c.type))
                .map(c =>
                  editableItem({
                    title: t(c.labelKey),
                    subtitle: contactValue(c.type),
                    icon: c.icon,
                    onPress: () => editContact(c),
                  }),
                )}
              {otherContacts.map(c =>
                editableItem({
                  title: c.label,
                  subtitle: c.value,
                  icon: isType(c.type, 'email') ? faEnvelope : faPhone,
                }),
              )}
            </OverviewList>
          </Section>

          <Section>
            <SectionHeader title={t('personalInfoScreen.taxData')} />
            <OverviewList indented>
              {editableItem({
                title: t('personalInfoScreen.iban'),
                subtitle: profile?.taxData.iban,
                icon: faCreditCard,
                comingSoon: true,
              })}
              {editableItem({
                title: t('personalInfoScreen.taxDomicile'),
                subtitle: formatAddress(profile?.taxData.taxDomicileAddress),
                icon: faBuildingColumns,
                comingSoon: true,
              })}
            </OverviewList>
          </Section>
        </LoadingContainer>
      </ScrollView>
      <BottomModal dismissable {...modal} />
    </>
  );
};

const createStyles = ({ colors, spacing, fontSizes, fontFamilies }: Theme) =>
  StyleSheet.create({
    flex: {
      flex: 1,
    },
    container: {
      paddingTop: spacing[3],
    },
    registryRow: {
      paddingHorizontal: spacing[4],
      paddingVertical: spacing[1.5],
    },
    registryLabel: {
      color: colors.secondaryText,
      fontSize: fontSizes.sm,
    },
    registryValue: {
      flex: 1,
      textAlign: 'right',
      fontSize: fontSizes.sm,
    },
    residence: {
      marginTop: spacing[4],
    },
    infoText: {
      color: colors.prose,
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.sm,
    },
  });
