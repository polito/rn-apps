import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { BarChart, barDataItem } from 'react-native-gifted-charts';

import { useFeedbackContext } from '@polito/lib/core';
import { Col, Row, Text, useStylesheet, useTheme } from '@polito/lib/ui';
import type { Theme } from '@polito/lib/ui';
import type { CourseStatistics } from '@polito/student-api-client';

import { emptyChartData, kChartAnimationDuration } from '../chartConstant.ts';
import { LegendItem } from './LegendItem.tsx';
import { NoChartDataContainer } from './NoChartDataContainer.tsx';

type VisualizationMode = 'single' | 'compare';

const formatAcademicYear = (year: number) =>
  `${year - 1}/${year.toString().slice(-2)}`;

export const EnrolledExamChart = ({
  statistics,
  width,
  noOfSections,
}: {
  width: number;
  statistics: undefined | CourseStatistics;
  noOfSections?: number;
}) => {
  const { dark, palettes, colors, fontSizes, spacing } = useTheme();
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);
  const { fontWeights } = useTheme();

  const selectedSwitchColor = dark ? palettes.primary[600] : colors.surface;
  const passedBarColor = dark ? palettes.success[600] : palettes.success[400];
  const passedBarBorderColor = dark
    ? palettes.success[400]
    : palettes.success[600];
  const chartColors = [passedBarColor, palettes.red[500]];
  const topLabelSpacing = spacing['1'];
  const barRadius = spacing[1];
  const [mode, setMode] = useState<VisualizationMode>('single');

  const { setFeedback } = useFeedbackContext();
  let initialSpacing = spacing['4'];

  let graphSpacing = 14;

  let barWidth =
    (width -
      initialSpacing -
      ((statistics?.previousYearsToCompare?.length ?? 0) + 1) * 2 -
      (statistics?.previousYearsToCompare?.length ?? 0) * graphSpacing) /
    (((statistics?.previousYearsToCompare?.length ?? 0) + 1) * 2);

  let barData: barDataItem[] = [];

  if (mode === 'single') {
    initialSpacing = width / 6;
    barWidth = width / 3;
    graphSpacing = width / 10;
    barData = [
      {
        value: statistics?.totalSucceeded ?? 0,
        frontColor: passedBarColor,
        barBorderWidth: 2,
        barBorderColor: passedBarBorderColor,
        topLabelComponent: () => (
          <Text
            style={{
              fontSize: fontSizes['2xs'],
              marginBottom: topLabelSpacing,
              fontWeight: fontWeights.medium,
            }}
          >
            {statistics?.totalSucceeded ?? 0}
          </Text>
        ),
      },
      {
        value: statistics?.totalFailed ?? 0,
        frontColor: palettes.red[500],
        topLabelComponent: () => (
          <Text
            style={{
              fontSize: fontSizes['2xs'],
              marginBottom: topLabelSpacing,
              fontWeight: fontWeights.medium,
            }}
          >
            {statistics?.totalFailed ?? 0}
          </Text>
        ),
      },
    ];
  }

  if (mode === 'compare') {
    const betweenYearsSpacing = graphSpacing;
    const withinYearSpacing = 2;

    const prevYears =
      statistics?.previousYearsToCompare
        ?.sort((a, b) => a.year - b.year)
        .flatMap(prevYear => {
          return [
            {
              year: prevYear.year,
              value: prevYear.succeeded,
              label: `${prevYear.year - 1}/${prevYear.year.toString().slice(-2)}`,
              spacing: withinYearSpacing,
              labelWidth: barWidth * 2,
              labelTextStyle: {
                fontSize: fontSizes['2xs'],
                textAlign: 'center' as const,
                color: colors.title,
              },
              frontColor: `${passedBarColor}a6`,
              barBorderWidth: 2,
              barBorderColor: `${passedBarBorderColor}a6`,
              topLabelComponent: () => (
                <Text
                  style={{
                    fontSize: fontSizes['2xs'],
                    marginBottom: topLabelSpacing,
                    fontWeight: fontWeights.medium,
                  }}
                >
                  {prevYear.succeeded}
                </Text>
              ),
            },
            {
              value: prevYear.failed,
              spacing: betweenYearsSpacing,
              frontColor: `${palettes.red[500]}a6`,
              topLabelComponent: () => (
                <Text
                  style={{
                    fontSize: fontSizes['2xs'],
                    marginBottom: topLabelSpacing,
                    fontWeight: fontWeights.medium,
                  }}
                >
                  {prevYear.failed}
                </Text>
              ),
            },
          ];
        }) ?? [];

    barData = [
      ...prevYears,
      {
        value: statistics?.totalSucceeded ?? 0,
        label: `${statistics ? statistics?.year - 1 : 0}/${
          statistics?.year.toString().slice(-2) ?? 0
        }`,
        spacing: withinYearSpacing,
        labelWidth: barWidth * 2,
        labelTextStyle: {
          fontSize: fontSizes['2xs'],
          textAlign: 'center',
          color: colors.title,
        },
        frontColor: passedBarColor,
        barBorderWidth: 2,
        barBorderColor: passedBarBorderColor,
        topLabelComponent: () => (
          <Text
            style={{
              fontSize: fontSizes['2xs'],
              marginBottom: topLabelSpacing,
              fontWeight: fontWeights.medium,
            }}
          >
            {statistics?.totalSucceeded ?? 0}
          </Text>
        ),
      },
      {
        value: statistics?.totalFailed ?? 0,
        spacing: betweenYearsSpacing,
        frontColor: palettes.red[500],
        topLabelComponent: () => (
          <Text
            style={{
              fontSize: fontSizes['2xs'],
              marginBottom: topLabelSpacing,
              fontWeight: fontWeights.medium,
            }}
          >
            {statistics?.totalFailed ?? 0}
          </Text>
        ),
      },
    ];
  }

  const onChangeVisualizationMode = (nextMode: VisualizationMode) => {
    if (nextMode === mode) {
      return;
    }

    if (
      nextMode === 'compare' &&
      (statistics?.previousYearsToCompare === undefined ||
        statistics?.previousYearsToCompare?.length === 0)
    ) {
      setFeedback({
        text: t('courseStatisticsScreen.enrolledExamVisualization.error'),
      });
      return;
    }

    setMode(nextMode);
  };

  const hasData = barData.some(it => it.value !== undefined && it.value > 0);

  const passedCount = statistics?.totalSucceeded ?? 0;
  const failedCount = statistics?.totalFailed ?? 0;
  const examTotal = passedCount + failedCount;
  const passedPercent =
    examTotal === 0 ? 0 : Math.round((passedCount / examTotal) * 100);
  const failedPercent = examTotal === 0 ? 0 : 100 - passedPercent;

  const compareYears =
    mode === 'compare'
      ? [
          ...(statistics?.previousYearsToCompare ?? [])
            .slice()
            .sort((a, b) => a.year - b.year)
            .map(prevYear => ({
              label: formatAcademicYear(prevYear.year),
              succeeded: prevYear.succeeded,
              failed: prevYear.failed,
            })),
          ...(typeof statistics?.year === 'number'
            ? [
                {
                  label: formatAcademicYear(statistics.year),
                  succeeded: statistics.totalSucceeded ?? 0,
                  failed: statistics.totalFailed ?? 0,
                },
              ]
            : []),
        ]
      : [];

  const compareOutcomes = [
    {
      color: chartColors[0],
      borderColor: passedBarBorderColor,
      label: t('courseStatisticsScreen.enrolledExamChartLegend.passed'),
      valueKey: 'succeeded' as const,
    },
    {
      color: chartColors[1],
      label: t('courseStatisticsScreen.enrolledExamChartLegend.failed'),
      valueKey: 'failed' as const,
    },
  ];

  return (
    <View
      style={styles.graphCard}
      accessible={false}
      accessibilityElementsHidden={true}
      importantForAccessibility="no-hide-descendants"
    >
      <View style={{ justifyContent: 'flex-end', marginBottom: spacing[4] }}>
        <Text
          accessibilityLabel={t(
            'courseStatisticsScreen.enrolledExamVisualization.title',
          )}
          style={styles.buttonSwitchTitle}
        >
          {t('courseStatisticsScreen.enrolledExamVisualization.title')}
        </Text>
        <View style={styles.buttonSwitch}>
          <Text
            onPress={() => onChangeVisualizationMode('single')}
            accessibilityLabel={t(
              'courseStatisticsScreen.enrolledExamVisualization.single',
            )}
            style={{
              ...styles.buttonSwitchLabel,
              backgroundColor:
                mode === 'single' ? selectedSwitchColor : undefined,
              color: mode !== 'single' ? colors.secondaryText : colors.title,
            }}
          >
            {t('courseStatisticsScreen.enrolledExamVisualization.single')}
          </Text>
          <Text
            onPress={() => onChangeVisualizationMode('compare')}
            accessibilityLabel={t(
              'courseStatisticsScreen.enrolledExamVisualization.compare',
            )}
            style={{
              ...styles.buttonSwitchLabel,
              backgroundColor:
                mode === 'compare' ? selectedSwitchColor : undefined,
              color: mode !== 'compare' ? colors.secondaryText : colors.title,
            }}
          >
            {t('courseStatisticsScreen.enrolledExamVisualization.compare')}
          </Text>
        </View>
      </View>

      <NoChartDataContainer hasData={hasData}>
        <BarChart
          animationDuration={kChartAnimationDuration}
          initialSpacing={initialSpacing}
          data={hasData ? barData : emptyChartData}
          barWidth={hasData ? barWidth : 19}
          barBorderTopLeftRadius={barRadius}
          barBorderTopRightRadius={barRadius}
          spacing={hasData ? graphSpacing : 0}
          isAnimated
          yAxisTextStyle={styles.chartAxisLabel}
          rulesColor={colors.divider}
          yAxisColor="rgba(255,255,255,0)"
          xAxisColor={colors.divider}
          rulesType="solid"
          noOfSections={noOfSections}
          maxValue={Math.max(...barData.map(d => d.value || 0)) * 1.1}
        />
      </NoChartDataContainer>

      <Col gap={mode === 'compare' ? 4 : 0} style={styles.legend}>
        {mode === 'compare' ? (
          compareOutcomes.map(outcome => (
            <Col key={outcome.label} gap={2}>
              <LegendItem
                bulletColor={outcome.color}
                bulletBorderColor={outcome.borderColor}
                text={outcome.label}
              />
              <Col gap={0.5}>
                {compareYears.map(year => (
                  <Row key={year.label} align="center" style={styles.yearRow}>
                    <Text
                      variant="prose"
                      style={styles.yearLabel}
                      accessibilityLabel={year.label}
                    >
                      {year.label}
                    </Text>
                    <Text
                      variant="prose"
                      style={styles.yearCount}
                      accessibilityLabel={`${year[outcome.valueKey]}`}
                    >
                      {year[outcome.valueKey]}
                    </Text>
                  </Row>
                ))}
              </Col>
            </Col>
          ))
        ) : (
          <>
            <LegendItem
              bulletColor={chartColors[0]}
              bulletBorderColor={passedBarBorderColor}
              text={t('courseStatisticsScreen.enrolledExamChartLegend.passed')}
              trailingText={`${passedCount}`}
              trailingPercent={`(${passedPercent}%)`}
            />
            <LegendItem
              bulletColor={chartColors[1]}
              text={t('courseStatisticsScreen.enrolledExamChartLegend.failed')}
              trailingText={`${failedCount}`}
              trailingPercent={`(${failedPercent}%)`}
            />
          </>
        )}
      </Col>
    </View>
  );
};

const createStyles = ({
  dark,
  spacing,
  colors,
  fontSizes,
  fontWeights,
}: Theme) =>
  StyleSheet.create({
    buttonSwitchLabel: {
      fontSize: fontSizes.xs,
      paddingVertical: spacing[1],
      paddingHorizontal: spacing[2],
      borderRadius: spacing[1],
      fontWeight: fontWeights.medium,
    },
    buttonSwitchTitle: {
      alignSelf: 'flex-end',
      fontSize: fontSizes.xs,
      marginBottom: spacing[2],
    },
    buttonSwitch: {
      flexDirection: 'row',
      alignSelf: 'flex-end',
      backgroundColor: dark ? colors.surfaceDark : colors.background,
      padding: spacing[1],
      borderRadius: spacing[1.5],
      gap: spacing[1],
    },
    graphCard: {
      padding: spacing[4],
    },
    chartAxisLabel: {
      fontSize: fontSizes['2xs'],
      color: colors.title,
    },
    legend: {
      marginTop: spacing[4],
    },
    yearRow: {
      paddingLeft: spacing[6],
      justifyContent: 'space-between',
    },
    yearLabel: {
      fontSize: fontSizes.xs,
    },
    yearCount: {
      fontSize: fontSizes.sm,
      fontWeight: fontWeights.medium,
    },
  });
