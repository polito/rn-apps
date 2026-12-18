import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { faSquare } from '@fortawesome/free-regular-svg-icons';
import {
  faChevronDown,
  faInbox,
  faPaperPlane,
  faSquareCheck,
} from '@fortawesome/free-solid-svg-icons';
import { formatDateTime, useFeedbackContext } from '@polito/lib/core';
import {
  CtaButton,
  EmptyState,
  Icon,
  ListItem,
  OverviewList,
  Section,
  SectionHeader,
  StatefulMenuView,
  Text,
  TextField,
  Theme,
  useHideTabs,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { SelectableRadioRow } from '../../files/components/SelectableRadioRow';
import { useExam } from '../contexts/ExamsContext';
import { ExamsStackParamList } from '../navigation/ExamsScreens';
import { useNotifyExamSubscribers } from '../queries/examHooks';
import { toggleId } from '../utils/students';

type Props = NativeStackScreenProps<ExamsStackParamList, 'ExamMessage'>;

type RecipientType = 'all' | 'graduating' | 'specialNeeds' | 'courses';
type Channel = 'email' | 'notification';

const recipientTypes: RecipientType[] = [
  'all',
  'graduating',
  'specialNeeds',
  'courses',
];
const channels: Channel[] = ['email', 'notification'];

export const ExamMessageScreen = ({ navigation, route }: Props) => {
  useHideTabs();
  const { id } = route.params;
  const { t } = useTranslation();
  const { colors, palettes } = useTheme();
  const styles = useStylesheet(createStyles);
  const { setFeedback } = useFeedbackContext();
  const { exam } = useExam(id);
  const { mutateAsync: notify, isPending } = useNotifyExamSubscribers(id);
  const [recipientType, setRecipientType] = useState<RecipientType>();
  const [selectedCourses, setSelectedCourses] = useState<Set<string>>(
    new Set(),
  );
  const [channel, setChannel] = useState<Channel>('email');
  const [subject, setSubject] = useState(() =>
    exam
      ? t('examMessageScreen.defaultSubject', {
          date: formatDateTime(exam.examStartsAt),
          interpolation: { escapeValue: false },
        })
      : '',
  );
  const [text, setText] = useState('');

  if (!exam) {
    return <EmptyState icon={faInbox} message={t('examScreen.notFound')} />;
  }

  const courseOptions = [
    ...(exam.courseInstanceId === undefined
      ? []
      : [{ id: exam.courseInstanceId, label: exam.courseName }]),
    ...(exam.aggregatedCourses ?? []).map(course => ({
      id: course.courseInstanceId,
      label: `${course.teacherName} - (${course.surnameRange}) - ${course.courseInstanceId}`,
    })),
  ];
  const isRecipientAvailable = (type: RecipientType) =>
    (type !== 'all' && type !== 'courses') || courseOptions.length > 0;

  const courseInstanceIds =
    recipientType === 'all'
      ? courseOptions.map(course => course.id)
      : courseOptions
          .filter(course => selectedCourses.has(String(course.id)))
          .map(course => course.id);
  const isEmail = channel === 'email';
  const canSend =
    !!recipientType &&
    text.trim().length > 0 &&
    (!isEmail || subject.trim().length > 0) &&
    (recipientType === 'graduating' ||
      recipientType === 'specialNeeds' ||
      courseInstanceIds.length > 0);

  const send = () => {
    if (!canSend) return;
    notify({
      subject: isEmail ? subject.trim() : null,
      message: text.trim(),
      channel,
      recipients:
        recipientType === 'graduating' || recipientType === 'specialNeeds'
          ? { type: recipientType }
          : { type: 'courses', courseInstanceIds },
    })
      .then(() => {
        setFeedback({ text: t('other.messageSent') });
        navigation.goBack();
      })
      .catch(() => setFeedback({ text: t('common.error'), isError: true }));
  };

  const counter = (value: string) => (
    <Text
      variant="secondaryText"
      accessibilityLabel={t('examMessageScreen.characterCount', {
        count: value.length,
      })}
    >
      {value.length}
    </Text>
  );

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Section>
            <SectionHeader title={t('examMessageScreen.recipients')} />
            <OverviewList indented>
              {recipientTypes.map(type => {
                const available = isRecipientAvailable(type);
                return (
                  <View key={type}>
                    <SelectableRadioRow
                      label={t(`examMessageScreen.recipientTypes.${type}`)}
                      selected={recipientType === type}
                      disabled={!available}
                      onPress={() => setRecipientType(type)}
                      trailingColor={
                        available ? palettes.primary[500] : colors.secondaryText
                      }
                      labelStyle={!available && styles.disabled}
                    />
                    {type === 'courses' && recipientType === 'courses' && (
                      <View accessibilityRole="list">
                        <Text style={styles.chooseCourses}>
                          {t('examMessageScreen.chooseCourses')}
                        </Text>
                        {courseOptions.map(course => {
                          const checked = selectedCourses.has(
                            String(course.id),
                          );
                          return (
                            <ListItem
                              key={course.id}
                              title={course.label}
                              onPress={() =>
                                setSelectedCourses(prev =>
                                  toggleId(prev, String(course.id)),
                                )
                              }
                              accessibilityRole="checkbox"
                              accessibilityState={{ checked }}
                              accessibilityLabel={course.label}
                              trailingItem={
                                <Icon
                                  icon={checked ? faSquareCheck : faSquare}
                                  color={palettes.primary[500]}
                                />
                              }
                            />
                          );
                        })}
                      </View>
                    )}
                  </View>
                );
              })}
            </OverviewList>
            {!courseOptions.length && (
              <Text variant="secondaryText" style={styles.note}>
                {`${t('examMessageScreen.recipientTypes.all')}, ${t('examMessageScreen.recipientTypes.courses')}: ${t('examMessageScreen.unavailableHint')}`}
              </Text>
            )}
          </Section>

          <StatefulMenuView
            actions={channels.map(item => ({
              id: item,
              title: t(`examMessageScreen.channels.${item}`),
              state: item === channel ? 'on' : 'off',
            }))}
            onPressAction={({ nativeEvent }) =>
              setChannel(nativeEvent.event as Channel)
            }
          >
            <OverviewList style={styles.card}>
              <ListItem
                title={t('examMessageScreen.channel')}
                subtitle={t(`examMessageScreen.channels.${channel}`)}
                trailingItem={
                  <Icon icon={faChevronDown} color={colors.secondaryText} />
                }
                accessibilityRole="button"
                accessibilityLabel={`${t('examMessageScreen.channel')}, ${t(`examMessageScreen.channels.${channel}`)}`}
              />
            </OverviewList>
          </StatefulMenuView>

          {isEmail && (
            <OverviewList style={styles.card} dividers={false}>
              <View style={styles.labelRow}>
                <Text weight="semibold" style={styles.label}>
                  {t('examMessageScreen.subject')}
                </Text>
                {counter(subject)}
              </View>
              <TextField
                label={t('examMessageScreen.subject')}
                accessibilityLabel={t('examMessageScreen.subject')}
                value={subject}
                onChangeText={setSubject}
                autoCapitalize="sentences"
                style={styles.field}
                inputStyle={styles.input}
              />
            </OverviewList>
          )}

          <OverviewList style={styles.card} dividers={false}>
            <View style={styles.labelRow}>
              <Text weight="semibold" style={styles.label}>
                {t('examMessageScreen.text')}
              </Text>
              {counter(text)}
            </View>
            <TextField
              label={t('examMessageScreen.textPlaceholder')}
              accessibilityLabel={t('examMessageScreen.text')}
              value={text}
              onChangeText={setText}
              autoCapitalize="sentences"
              multiline
              numberOfLines={8}
              style={styles.field}
              inputStyle={[styles.input, styles.messageInput]}
            />
          </OverviewList>
        </ScrollView>

        <View style={styles.ctaRow}>
          <CtaButton
            title={t('other.send')}
            icon={faPaperPlane}
            action={send}
            disabled={!canSend || isPending}
            loading={isPending}
            absolute={false}
            containerStyle={styles.cta}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const createStyles = ({ colors, fontSizes, palettes, spacing }: Theme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
    flex: {
      flex: 1,
    },
    content: {
      paddingVertical: spacing[4],
      gap: spacing[3],
    },
    disabled: {
      color: colors.secondaryText,
    },
    chooseCourses: {
      paddingHorizontal: spacing[5],
      color: palettes.primary[500],
      fontSize: fontSizes.sm,
    },
    note: {
      paddingHorizontal: spacing[5],
      paddingTop: spacing[2],
    },
    card: {
      marginHorizontal: spacing[4],
    },
    labelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: spacing[5],
      paddingTop: spacing[2],
    },
    label: {
      fontSize: fontSizes.md,
      color: colors.heading,
    },
    field: {
      paddingTop: 0,
      paddingBottom: spacing[1],
    },
    input: {
      borderBottomWidth: 0,
      paddingTop: spacing[0.5],
    },
    messageInput: {
      minHeight: 180,
      textAlignVertical: 'top',
    },
    ctaRow: {
      paddingHorizontal: spacing[4],
      paddingTop: spacing[2],
      paddingBottom: spacing[4],
    },
    cta: {
      padding: 0,
    },
  });
