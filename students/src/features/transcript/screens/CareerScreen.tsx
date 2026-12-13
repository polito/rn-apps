import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';

import { faQuestionCircle } from '@fortawesome/free-regular-svg-icons';
import {
  BottomBarSpacer,
  BottomModal,
  Card,
  Col,
  GlobalStyles,
  Metric,
  RefreshControl,
  Row,
  Section,
  SectionHeader,
  Text,
  type Theme,
  useBottomModal,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';

import { isNil } from 'lodash';

import {
  useGetGrades,
  useGetStudent,
} from '../../../core/queries/studentHooks';
import {
  formatExamOnTime,
  formatFinalGrade,
  formatThirtiethsGrade,
} from '../../../utils/grades';
import { ProgressChart } from '../../teaching/components/ProgressChart';
import { CareerScreenModal } from '../components/CareerScreenModal';

export const CareerScreen = () => {
  const { t } = useTranslation();
  const { palettes, colors, dark } = useTheme();
  const styles = useStylesheet(createStyles);
  const studentQuery = useGetStudent();
  const gradesQuery = useGetGrades();
  const {
    enrollmentCredits,
    enrollmentAttendedCredits,
    enrollmentAcquiredCredits,
    totalAttendedCredits,
    totalAcquiredCredits,
    totalCredits,
    mastersAdmissionAverageGrade,
    excludedCreditsNumber,
    isFinalGradePurged,
    totalOnTimeExamPoints,
    maxOnTimeExamPoints,
  } = studentQuery.data ?? {};

  const {
    open: showBottomModal,
    modal: bottomModal,
    close: closeBottomModal,
  } = useBottomModal();

  const [scrollOffset, setScrollOffset] = useState<number>(0);
  const scrollViewRef = useRef<ScrollView | null>(null);
  const onPressAverageEvent = () => {
    showBottomModal(
      <CareerScreenModal
        title={t('transcriptMetricsScreen.averages')}
        itemList={[
          {
            title: t('transcriptMetricsScreen.weightedAverage'),
            content: {
              description: t(
                'transcriptMetricsScreen.weightedAverageDescription.description',
              ),
              formula: t(
                'transcriptMetricsScreen.weightedAverageDescription.formula',
              ),
            },
            dot: true,
          },
          isFinalGradePurged
            ? {
                title: t('transcriptMetricsScreen.averageLabel'),
                content: {
                  description: t(
                    'transcriptMetricsScreen.finalAverageLabelDescription.description',
                    {
                      excludedCreditsNumber: excludedCreditsNumber,
                    },
                  ),
                  formula: t(
                    'transcriptMetricsScreen.finalAverageLabelDescription.formula',
                    {
                      excludedCreditsNumber: excludedCreditsNumber,
                    },
                  ),
                },
                dot: true,
              }
            : {
                title: t('transcriptMetricsScreen.averageLabel'),
                content: {
                  description: t(
                    'transcriptMetricsScreen.weightedAverageLabelDescription.description',
                  ),
                  formula: t(
                    'transcriptMetricsScreen.weightedAverageLabelDescription.formula',
                  ),
                },
                dot: true,
              },
          mastersAdmissionAverageGrade
            ? {
                title: t('transcriptMetricsScreen.masterAdmissionAverage'),
                content: {
                  description: t(
                    'transcriptMetricsScreen.masterAdmissionAverageLabelDescription.description',
                  ),
                  formula: t(
                    'transcriptMetricsScreen.masterAdmissionAverageLabelDescription.formula',
                  ),
                },
                dot: true,
              }
            : { title: '', content: { description: '' }, dot: false },
          {
            content: {
              description: t('transcriptMetricsScreen.laude'),
            },
            dot: false,
          },
          {
            title: t('transcriptMetricsScreen.NB'),
            content: {
              description: t('transcriptMetricsScreen.NBDescription'),
            },
            dot: false,
          },
        ]}
        onDismiss={closeBottomModal}
        scrollViewRef={scrollViewRef}
        setScrollOffset={setScrollOffset}
      />,
    );
  };

  const onPressPointEvent = () => {
    showBottomModal(
      <CareerScreenModal
        title={t('transcriptMetricsScreen.pointTitle')}
        itemList={[
          {
            title: t('transcriptMetricsScreen.onTimeScores'),
            content: {
              description: t('transcriptMetricsScreen.pointModal'),
            },
            dot: false,
          },
        ]}
        onDismiss={closeBottomModal}
      />,
    );
  };

  return (
    <>
      <BottomModal
        dismissable
        {...bottomModal}
        scrollOffset={scrollOffset}
        scrollViewRef={scrollViewRef}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl queries={[studentQuery, gradesQuery]} manual />
        }
      >
        <SafeAreaView>
          <Section>
            <SectionHeader title={t('transcriptMetricsScreen.yourCareer')} />
            <Card style={styles.chartCard}>
              <View style={GlobalStyles.grow}>
                <Metric
                  title={t('transcriptMetricsScreen.acquiredCreditsLabel')}
                  value={`${totalAcquiredCredits ?? '--'}/${
                    totalCredits ?? '--'
                  } CFU`}
                  style={styles.spaceBottom}
                  accessible
                  accessibilityLabel={`${t(
                    'transcriptMetricsScreen.acquiredCreditsLabelTotal',
                  )}: ${totalAcquiredCredits ?? ''} ${t(
                    'common.of',
                  )} ${totalCredits ?? ''}`}
                />
                <Metric
                  title={t('transcriptMetricsScreen.attendedCreditsLabel')}
                  value={`${totalAttendedCredits ?? '--'}/${
                    totalCredits ?? '--'
                  } CFU`}
                  color={palettes.primary[400]}
                  accessible
                  accessibilityLabel={`${t(
                    'transcriptMetricsScreen.attendedCreditsLabelTot',
                  )}: ${totalAttendedCredits ?? ''} ${t(
                    'common.of',
                  )} ${totalCredits ?? ''}`}
                />
              </View>
              <ProgressChart
                data={
                  totalCredits
                    ? [
                        (totalAttendedCredits ?? 0) / totalCredits,
                        (totalAcquiredCredits ?? 0) / totalCredits,
                      ]
                    : []
                }
                colors={[palettes.primary[400], palettes.secondary[500]]}
              />
            </Card>
          </Section>

          <Section>
            <SectionHeader title={t('transcriptMetricsScreen.thisYear')} />
            <Card style={styles.chartCard}>
              <View style={GlobalStyles.grow}>
                <Metric
                  title={t('transcriptMetricsScreen.acquiredCreditsLabel')}
                  value={`${enrollmentAcquiredCredits ?? '--'}/${
                    enrollmentCredits ?? '--'
                  } CFU`}
                  accessible
                  accessibilityLabel={`${t(
                    'transcriptMetricsScreen.acquiredCreditsLabelTotal',
                  )}: ${enrollmentAcquiredCredits ?? ''} ${t(
                    'common.of',
                  )} ${enrollmentCredits ?? ''}`}
                  style={styles.spaceBottom}
                />
                <Metric
                  title={t('transcriptMetricsScreen.attendedCreditsLabel')}
                  value={`${enrollmentAttendedCredits ?? '--'}/${
                    enrollmentCredits ?? '--'
                  } CFU`}
                  accessible
                  accessibilityLabel={`${t(
                    'transcriptMetricsScreen.attendedCreditsLabelTot',
                  )}: ${enrollmentAttendedCredits ?? ''} ${t(
                    'common.of',
                  )} ${enrollmentCredits ?? ''}`}
                  color={palettes.primary[400]}
                />
              </View>
              <ProgressChart
                data={
                  enrollmentCredits
                    ? [
                        (enrollmentAttendedCredits ?? 0) / enrollmentCredits,
                        (enrollmentAcquiredCredits ?? 0) / enrollmentCredits,
                      ]
                    : []
                }
                colors={[palettes.primary[400], palettes.secondary[500]]}
              />
            </Card>
          </Section>

          <Section>
            <SectionHeader
              title={t('transcriptMetricsScreen.averages')}
              trailingIcon={{
                onPress: onPressAverageEvent,
                icon: faQuestionCircle,
                color: colors.link,
              }}
            />
            <Card style={styles.metricsCard}>
              <Col>
                <>
                  <Row>
                    <Text style={styles.title}>
                      {t('transcriptMetricsScreen.weightedAverage')}
                    </Text>
                  </Row>
                  <Row style={styles.spaceBottom}>
                    <Metric
                      value={formatThirtiethsGrade(
                        studentQuery.data?.averageGrade,
                      )}
                      style={GlobalStyles.grow}
                      accessible
                      accessibilityLabel={[
                        t('transcriptMetricsScreen.weightedAverageLabel'),
                        studentQuery.data?.averageGrade ||
                          t('common.notAvailable'),
                      ].join(', ')}
                    />
                  </Row>
                </>

                <Row>
                  <Text style={styles.title}>
                    {t('transcriptMetricsScreen.averageLabel')}
                  </Text>
                </Row>
                <Row>
                  <Metric
                    value={formatFinalGrade(
                      studentQuery.data?.estimatedFinalGrade,
                    )}
                    color={palettes.primary[400]}
                    style={GlobalStyles.grow}
                    accessible
                    accessibilityLabel={[
                      t('transcriptMetricsScreen.estimatedFinalGrade'),
                      studentQuery.data?.estimatedFinalGrade
                        ? formatFinalGrade(
                            studentQuery.data?.estimatedFinalGrade,
                          )
                        : t('common.notAvailable'),
                    ].join(', ')}
                  />
                </Row>

                {studentQuery.data?.mastersAdmissionAverageGrade && (
                  <>
                    <Row style={styles.additionalMetric}>
                      <Text style={styles.title}>
                        {t('transcriptMetricsScreen.masterAdmissionAverage')}
                      </Text>
                    </Row>
                    <Row>
                      <Metric
                        value={formatThirtiethsGrade(
                          studentQuery.data?.mastersAdmissionAverageGrade,
                        )}
                        style={GlobalStyles.grow}
                        accessible
                        accessibilityLabel={[
                          t('transcriptMetricsScreen.finalAverageLabel'),
                          studentQuery.data?.mastersAdmissionAverageGrade ||
                            t('common.notAvailable'),
                        ].join(', ')}
                      />
                    </Row>
                  </>
                )}
              </Col>
            </Card>
          </Section>
          {!isNil(totalOnTimeExamPoints) && !isNil(maxOnTimeExamPoints) && (
            <Section>
              <SectionHeader
                title={t('transcriptMetricsScreen.pointTitle')}
                trailingIcon={{
                  onPress: onPressPointEvent,
                  icon: faQuestionCircle,
                  color: colors.link,
                }}
              />
              <Card style={styles.metricsCard}>
                <Metric
                  title={t('transcriptMetricsScreen.onTimeScores')}
                  value={formatExamOnTime(
                    totalOnTimeExamPoints,
                    maxOnTimeExamPoints,
                  )}
                  style={GlobalStyles.grow}
                  color={palettes.success[dark ? 400 : 700]}
                  accessible
                  accessibilityLabel={[
                    t('transcriptMetricsScreen.onTimeScores'),
                    formatExamOnTime(
                      totalOnTimeExamPoints,
                      maxOnTimeExamPoints,
                    ),
                  ]
                    .filter(Boolean)
                    .join(', ')}
                />
              </Card>
            </Section>
          )}
          <BottomBarSpacer />
        </SafeAreaView>
      </ScrollView>
    </>
  );
};

const createStyles = ({ spacing, fontSizes, fontWeights }: Theme) =>
  StyleSheet.create({
    container: {
      paddingVertical: spacing[5],
    },
    chartCard: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      padding: spacing[4],
      marginTop: spacing[2],
      marginBottom: spacing[3],
    },
    metricsCard: {
      padding: spacing[4],
      marginTop: spacing[2],
    },
    spaceBottom: {
      marginBottom: spacing[2],
    },
    additionalMetric: {
      marginTop: spacing[4],
    },
    grade: {
      marginLeft: spacing[2],
    },
    title: {
      fontSize: fontSizes.md,
      fontWeight: fontWeights.normal,
    },
  });
