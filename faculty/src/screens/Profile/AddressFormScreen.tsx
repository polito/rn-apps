import { useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { faCalendar, faLocationDot } from '@fortawesome/free-solid-svg-icons';
import {
  CtaButton,
  Text,
  Theme,
  useHideTabs,
  useStylesheet,
} from '@polito/lib/ui';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { DateTime } from 'luxon';

import {
  useGetCountries,
  useGetItalianMunicipalities,
  useGetMunicipalityPostalCodes,
  useUpdateFacultyProfile,
} from '../../core/queries/profileHooks';
import {
  CheckboxRow,
  FormNote,
  ProfileFieldDate,
  ProfileFieldInput,
  ProfileFieldRow,
  ProfileFieldSelect,
  confirmAlert,
} from './ProfileFormFields';
import { ProfileStackParamList } from './ProfileNavigator';

const ITALY = 'IT';

export type AddressTarget = 'residence' | 'mailing' | 'tax';

const targetTitleKeys: Record<AddressTarget, string> = {
  residence: 'personalInfoScreen.residence',
  mailing: 'personalInfoScreen.mailingAddress',
  tax: 'personalInfoScreen.taxDomicile',
};

type Props = NativeStackScreenProps<ProfileStackParamList, 'AddressForm'>;

export const AddressFormScreen = ({ navigation, route }: Props) => {
  const { target } = route.params;
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);
  const { bottom } = useSafeAreaInsets();
  const { mutateAsync: updateProfile, isPending } = useUpdateFacultyProfile();
  const [countryId, setCountryId] = useState(ITALY);
  const [validFrom, setValidFrom] = useState<Date>();
  const [street, setStreet] = useState('');
  const [municipalityId, setMunicipalityId] = useState<string>();
  const [district, setDistrict] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [city, setCity] = useState('');
  const [useForMailing, setUseForMailing] = useState(false);
  const [useForTax, setUseForTax] = useState(false);
  const [declared, setDeclared] = useState(false);

  useHideTabs();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: t('personalInfoScreen.edit', {
        field: t(targetTitleKeys[target]).toLowerCase(),
      }),
    });
  }, [navigation, t, target]);

  const isResidence = target === 'residence';
  const isItaly = countryId === ITALY;
  const countries = useGetCountries().data ?? [];
  const municipalities = useGetItalianMunicipalities(isItaly).data ?? [];
  const postalCodes = useGetMunicipalityPostalCodes(municipalityId).data ?? [];
  const country = countries.find(c => c.id === countryId);
  const municipality = municipalities.find(m => m.id === municipalityId);
  const select = t('personalInfoForm.select');

  const isValid =
    !!street.trim() &&
    !!postalCode.trim() &&
    (isItaly ? !!municipality : !!city.trim()) &&
    !!validFrom &&
    declared;

  const save = () => {
    const address = {
      countryId,
      address: street.trim(),
      postalCode: postalCode.trim(),
      ...(isItaly
        ? { municipalityId, district: district.trim() || undefined }
        : { city: city.trim() }),
      validFrom: new Date(DateTime.fromJSDate(validFrom!).toISODate()!),
      hasConfirmedAddressTruthfulness: declared,
    };
    updateProfile(
      target === 'residence'
        ? {
            personalData: {
              residenceAddress: {
                ...address,
                copyToContactAddress: useForMailing,
                copyToTaxDomicileAddress: useForTax,
              },
            },
          }
        : target === 'mailing'
          ? { personalContacts: { contactAddress: address } }
          : { taxData: { taxDomicileAddress: address } },
    )
      .then(() => navigation.goBack())
      .catch(() => Alert.alert(t('common.error')));
  };

  const confirmSave = () =>
    confirmAlert(t, t('personalInfoScreen.requestAlert'), save);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.container}
      >
        <ProfileFieldRow>
          <ProfileFieldSelect
            label={t('personalInfoForm.country')}
            required
            icon={faLocationDot}
            value={country?.name}
            selectedId={countryId}
            options={countries.map(c => ({ id: c.id, title: c.name }))}
            onSelect={id => {
              setCountryId(id);
              setMunicipalityId(undefined);
              setPostalCode('');
            }}
          />
          <ProfileFieldDate
            label={t('personalInfoForm.validityDate')}
            required
            icon={faCalendar}
            value={validFrom}
            onChange={setValidFrom}
          />
        </ProfileFieldRow>
        <ProfileFieldInput
          label={t('personalInfoForm.address')}
          required
          placeholder={t('personalInfoForm.addressPlaceholder')}
          value={street}
          onChangeText={setStreet}
          autoFocus
        />
        {isItaly ? (
          <>
            <ProfileFieldRow>
              <ProfileFieldSelect
                label={t('personalInfoForm.municipality')}
                required
                placeholder={select}
                value={municipality?.name}
                selectedId={municipalityId}
                options={municipalities.map(m => ({ id: m.id, title: m.name }))}
                onSelect={id => {
                  setMunicipalityId(id);
                  setPostalCode('');
                }}
              />
              <ProfileFieldInput
                label={t('personalInfoForm.district')}
                placeholder="-"
                value={district}
                onChangeText={setDistrict}
              />
            </ProfileFieldRow>
            <ProfileFieldRow>
              <ProfileFieldSelect
                label={t('personalInfoForm.province')}
                required
                value={municipality?.province.name}
              />
              <ProfileFieldSelect
                label={t('personalInfoForm.postalCode')}
                required
                placeholder={municipality ? select : undefined}
                value={postalCode}
                selectedId={postalCode}
                options={postalCodes.map(code => ({
                  id: code,
                  title: code,
                }))}
                onSelect={setPostalCode}
              />
            </ProfileFieldRow>
          </>
        ) : (
          <ProfileFieldRow>
            <ProfileFieldInput
              label={t('personalInfoForm.city')}
              required
              placeholder="-"
              value={city}
              onChangeText={setCity}
            />
            <ProfileFieldInput
              label={t('personalInfoForm.postalCode')}
              required
              placeholder="-"
              value={postalCode}
              onChangeText={setPostalCode}
              autoCapitalize="characters"
            />
          </ProfileFieldRow>
        )}

        {isResidence && (
          <>
            <Text style={styles.alsoUse}>
              {t('personalInfoForm.alsoUseFor')}
            </Text>
            <View style={styles.checkboxes}>
              <CheckboxRow
                label={t('personalInfoScreen.mailingAddress')}
                checked={useForMailing}
                onToggle={() => setUseForMailing(prev => !prev)}
              />
              <CheckboxRow
                label={t('personalInfoForm.useForTax')}
                checked={useForTax}
                onToggle={() => setUseForTax(prev => !prev)}
              />
            </View>
            <FormNote>{t('personalInfoForm.alsoUseNote')}</FormNote>
          </>
        )}
        {target !== 'mailing' && (
          <>
            <FormNote>{t('personalInfoForm.taxNote')}</FormNote>
            {!isItaly && (
              <FormNote>{t('personalInfoForm.taxNoteAbroad')}</FormNote>
            )}
          </>
        )}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: bottom }]}>
        <View style={styles.declaration}>
          <CheckboxRow
            i18nKey="personalInfoForm.declaration"
            checked={declared}
            onToggle={() => setDeclared(prev => !prev)}
          />
        </View>
        <CtaButton
          title={t('other.saveAndExit')}
          action={confirmSave}
          absolute={false}
          loading={isPending}
          disabled={!isValid || isPending}
        />
      </View>
    </View>
  );
};

const createStyles = ({ colors, spacing, shapes, fontSizes }: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    container: {
      padding: spacing[4],
      gap: spacing[2.5],
    },
    alsoUse: {
      marginTop: spacing[2],
      fontSize: fontSizes.md,
    },
    checkboxes: {
      paddingHorizontal: spacing[3],
    },
    footer: {
      backgroundColor: colors.background,
    },
    declaration: {
      marginHorizontal: spacing[4],
      marginTop: spacing[2],
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[1],
      borderRadius: shapes.lg,
      backgroundColor: colors.surface,
    },
  });
