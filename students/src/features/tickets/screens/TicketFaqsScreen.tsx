import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Keyboard,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Document } from 'react-native-render-html';

import { faQuestionCircle } from '@fortawesome/free-regular-svg-icons';
import { faPencil, faSearch } from '@fortawesome/free-solid-svg-icons';
import { useAccessibility } from '@polito/lib/core';
import {
  BottomBarSpacer,
  CtaButton,
  GlobalStyles,
  Icon,
  IconButton,
  ListItem,
  OverviewList,
  Row,
  ScreenTitle,
  Section,
  Text,
  TextField,
  type Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { innerText } from 'domutils';
import { parseDocument } from 'htmlparser2';

import { hideFromScreenReader } from '../../../core/accessibility/hideFromScreenReader';
import { useSearchTicketFaqs } from '../../../core/queries/ticketHooks';
import { ServiceStackParamList } from '../../services/components/ServicesNavigator';

type Props = NativeStackScreenProps<ServiceStackParamList, 'TicketFaqs'>;

export const TicketFaqsScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const { spacing, fontSizes } = useTheme();
  const styles = useStylesheet(createStyles);
  const [search, setSearch] = useState('');
  const [hasSearchedOnce, setHasSearchedOnce] = useState(false);
  const ticketFaqsQuery = useSearchTicketFaqs(search);
  const ticketFaqs = useMemo(() => {
    return (
      ticketFaqsQuery.data?.sort((a, b) =>
        a.question > b.question ? 1 : -1,
      ) ?? []
    );
  }, [ticketFaqsQuery.data]);

  const canSearch = search?.length > 2;

  const {
    buildCompositeListLabel,
    announceIfEnabled,
    getListAccessibilityProps,
  } = useAccessibility();

  useEffect(() => {
    if (!ticketFaqsQuery?.data) {
      return;
    }
    if (ticketFaqs?.length === 0 && canSearch && hasSearchedOnce) {
      announceIfEnabled(t('ticketFaqsScreen.emptyState'));
    }
  }, [
    ticketFaqs,
    canSearch,
    hasSearchedOnce,
    ticketFaqsQuery.data,
    t,
    announceIfEnabled,
  ]);

  const triggerSearch = () => {
    if (!canSearch) {
      Alert.alert(t('common.error'), t('ticketFaqsScreen.searchMinLengthHint'));
      return;
    }
    ticketFaqsQuery.refetch();
    setHasSearchedOnce(true);
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      <SafeAreaView>
        <Section>
          <View style={styles.heading}>
            <ScreenTitle
              title={t('ticketFaqsScreen.findFAQ')}
              style={styles.title}
            />
            <Text variant="secondaryText" style={styles.description}>
              {t('ticketFaqsScreen.findFAQSubtitle')}
            </Text>
          </View>
          <OverviewList>
            <Row align="center" style={styles.searchBar}>
              <TextField
                label={t('ticketFaqsScreen.search')}
                accessibilityLabel={t('ticketFaqsScreen.findFAQ')}
                accessibilityHint={t('ticketFaqsScreen.searchMinLengthHint')}
                value={search}
                onChangeText={setSearch}
                onSubmitEditing={() => {
                  Keyboard.dismiss();
                  triggerSearch();
                }}
                editable={!ticketFaqsQuery?.isFetching}
                returnKeyType="search"
                accessibilityRole="search"
                style={GlobalStyles.grow}
                inputStyle={styles.messageInput}
              />
              <IconButton
                accessibilityLabel={t('ticketFaqsScreen.searchButton')}
                iconPadding={spacing[5]}
                icon={faSearch}
                loading={ticketFaqsQuery.isFetching}
                onPress={() => {
                  triggerSearch();
                }}
                accessibilityRole="button"
                disabled={!canSearch}
                accessibilityState={{ disabled: !canSearch }}
                accessibilityHint={
                  !canSearch
                    ? t('ticketFaqsScreen.searchMinLengthHint')
                    : undefined
                }
              />
            </Row>
          </OverviewList>
          {hasSearchedOnce &&
            (ticketFaqs.length > 0 ? (
              <View
                {...getListAccessibilityProps(
                  t('ticketFaqsScreen.findFAQ'),
                  ticketFaqs.length,
                )}
              >
                <OverviewList indented>
                  {ticketFaqs.map((faq, index) => {
                    const dom = parseDocument(
                      faq.question.replace(/\\r+/g, ' ').replace(/\\"/g, '"'),
                    ) as Document;
                    const title = innerText(dom.children as any[]);
                    const accessibilityLabel = buildCompositeListLabel(
                      [title],
                      index,
                      ticketFaqs?.length || 0,
                    );
                    return (
                      <ListItem
                        accessibilityLabel={accessibilityLabel}
                        key={faq.id}
                        leadingItem={
                          <View {...hideFromScreenReader}>
                            <Icon
                              icon={faQuestionCircle}
                              size={fontSizes['2xl']}
                            />
                          </View>
                        }
                        linkTo={{
                          screen: 'TicketFaq',
                          params: { faq },
                        }}
                        title={<Text numberOfLines={3}>{title}</Text>}
                        accessibilityRole="button"
                      />
                    );
                  })}
                </OverviewList>
              </View>
            ) : (
              !ticketFaqsQuery.isFetching && (
                <OverviewList
                  indented
                  emptyStateText={t('ticketFaqsScreen.emptyState')}
                />
              )
            ))}
        </Section>

        {hasSearchedOnce && !ticketFaqsQuery.isFetching && (
          <CtaButton
            accessibilityLabel={t('ticketFaqScreen.writeTicketMessage')}
            absolute={false}
            title={t('ticketFaqsScreen.writeTicket')}
            hint={t('ticketFaqsScreen.noResultFound')}
            action={() =>
              navigation.navigate('CreateTicket', {
                subtopicId: undefined,
                topicId: undefined,
              })
            }
            icon={faPencil}
          />
        )}

        <BottomBarSpacer />
      </SafeAreaView>
    </ScrollView>
  );
};

const createStyles = ({ spacing, palettes, fontSizes }: Theme) =>
  StyleSheet.create({
    heading: {
      paddingTop: spacing[5],
      paddingHorizontal: spacing[5],
    },
    title: {
      fontSize: fontSizes['3xl'],
      marginBottom: spacing[1],
    },
    spacer: {
      height: spacing[56],
    },
    description: {
      marginBottom: spacing[4],
    },
    noResultFound: {
      textAlign: 'center',
      color: palettes.text[100],
    },
    emptyState: {
      backgroundColor: palettes.primary[700],
    },
    searchBar: {
      paddingRight: spacing[2],
    },
    messageInput: {
      borderBottomWidth: 0,
    },
  });
