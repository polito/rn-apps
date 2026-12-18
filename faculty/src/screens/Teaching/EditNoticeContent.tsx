import { ScrollView } from 'react-native-gesture-handler';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, SafeAreaView, StyleSheet, View } from 'react-native';
import DatePicker from 'react-native-date-picker';

import { APP_TIMEZONE, usePreferencesContext } from '@polito/lib/core';
import {
  BottomBarSpacer,
  CtaButton,
  CtaButtonContainer,
  TextArea,
  useHideTabs,
} from '@polito/lib/ui';
import { Theme, useStylesheet } from '@polito/lib/ui';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { AppPreferences } from '~/core/types/preferences';

import { DateTime } from 'luxon';

import { ModalHeader } from '../../core/components/ModalHeader';
import {
  useGetFacultyCourseNotices,
  useUpdateCourseNotice,
} from '../../core/queries/facultyCourseHooks';
import { CourseSharedScreensParamList } from './CourseSharedScreens';
import { NoticeDateCard } from './NoticeDateCard';

export const EditNoticeContent = () => {
  useHideTabs();
  const navigation = useNavigation();
  const { params } =
    useRoute<RouteProp<CourseSharedScreensParamList, 'EditNoticeContent'>>();

  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);

  const noticesQuery = useGetFacultyCourseNotices(params.courseId);
  const { mutateAsync: updateNotice } = useUpdateCourseNotice(params.courseId);
  const selectedNotice = noticesQuery.data?.find(n => n.id === params.noticeId);
  const [description, setDescription] = useState(selectedNotice?.content ?? '');
  const { language } = usePreferencesContext<AppPreferences>();
  const today = useMemo(
    () => DateTime.now().setZone(APP_TIMEZONE).toJSDate(),
    [],
  );

  const [startDate, setStartDate] = useState<Date>(
    selectedNotice?.startDate ? new Date(selectedNotice.startDate) : today,
  );
  const [endDate, setEndDate] = useState<Date | null>(
    selectedNotice?.endDate ? new Date(selectedNotice.endDate) : null,
  );
  const [activeDateField, setActiveDateField] = useState<
    'start' | 'end' | null
  >(null);

  useEffect(() => {
    if (!selectedNotice) return;

    setDescription(selectedNotice.content ?? '');
    setStartDate(
      selectedNotice.startDate ? new Date(selectedNotice.startDate) : today,
    );
    setEndDate(
      selectedNotice.endDate ? new Date(selectedNotice.endDate) : null,
    );
  }, [selectedNotice, today]);

  const handleDateChange = useCallback(
    (selectedDate: Date) => {
      if (selectedDate && activeDateField) {
        if (activeDateField === 'start') {
          setStartDate(selectedDate);
        } else {
          setEndDate(selectedDate);
        }
        setActiveDateField(null);
      }
    },
    [activeDateField],
  );

  const hasDescription = description.trim().length > 0;
  const canPublish = hasDescription;

  const handlePublishPress = () => {
    Alert.alert(t('common.confirm'), t('other.alertPublishNotice'), [
      {
        text: t('common.no'),
        style: 'cancel',
      },
      {
        text: t('common.yes'),
        onPress: () => {
          if (!selectedNotice) return;
          updateNotice({
            noticeId: selectedNotice.id,
            content: description,
            visibleFrom: startDate,
            visibleUntil: endDate,
          })
            .then(() => navigation.goBack())
            .catch(() => Alert.alert(t('common.error')));
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ModalHeader />
      <ScrollView
        style={styles.container}
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={styles.section}>
          <View style={styles.cardsContainer}>
            <NoticeDateCard
              label={t('other.startDate')}
              date={startDate}
              onPress={() => setActiveDateField('start')}
            />
            <NoticeDateCard
              label={t('other.endDate')}
              date={endDate}
              emptyLabel={t('courseNoticesTab.noEndDate')}
              onClear={() => setEndDate(null)}
              onPress={() => setActiveDateField('end')}
            />
          </View>
          <TextArea
            label={t('other.description')}
            value={description}
            onChangeText={setDescription}
            style={styles.textAreaInput}
            placeholder={t('courseNoticesTab.textPlaceholder')}
            description={t('courseNoticesTab.descriptionHelper')}
            accessibilityHint={t('courseNoticesTab.descriptionHint')}
          />
        </View>
        <BottomBarSpacer />
      </ScrollView>

      <CtaButtonContainer absolute={Platform.OS === 'android'}>
        <CtaButton
          absolute={false}
          title={t('other.saveAndExit')}
          disabled={!canPublish}
          accessibilityState={{ disabled: !canPublish }}
          accessibilityHint={
            canPublish ? undefined : t('courseNoticesTab.publishDisabledHint')
          }
          action={handlePublishPress}
          containerStyle={styles.CTAbutton}
        />
      </CtaButtonContainer>

      <DatePicker
        modal
        locale={language}
        date={activeDateField === 'start' ? startDate : endDate || startDate}
        mode="date"
        open={activeDateField !== null}
        onConfirm={handleDateChange}
        onCancel={() => setActiveDateField(null)}
        title={
          activeDateField === 'start'
            ? t('other.selectStartDate')
            : t('other.selectEndDate')
        }
        confirmText={t('common.confirm')}
        cancelText={t('common.cancel')}
      />
    </SafeAreaView>
  );
};

const createStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.background,
    },
    section: {
      paddingHorizontal: spacing[5],
      paddingTop: spacing[3],
    },
    cardsContainer: {
      flexDirection: 'row',
      gap: spacing[3],
      alignItems: 'center',
      alignSelf: 'stretch',
      marginBottom: spacing[4],
    },
    textAreaInput: {
      paddingHorizontal: 0,
      paddingVertical: 0,
      minHeight: spacing[24],
    },
    CTAbutton: {
      width: '100%',
    },
    safeArea: {
      flex: 1,
    },
  });
