import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { BarChart, barDataItem } from 'react-native-gifted-charts';

import { Col, Row, Text, useStylesheet, useTheme } from '@polito/lib/ui';
import type { Theme } from '@polito/lib/ui';
import type { CourseStatistics } from '@polito/student-api-client';

import { emptyChartData, kChartAnimationDuration } from '../chartConstant.ts';
import { LegendItem } from './LegendItem';
import { NoChartDataContainer } from './NoChartDataContainer';

export const EnrolledExamDetailChart = ({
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
  const passedBarColor = dark ? palettes.success[600] : palettes.success[400];
  const passedBarBorderColor = dark
    ? palettes.success[400]
    : palettes.success[600];
  const chartColors = [passedBarColor, palettes.red[500]];
  const topLabelSpacing = spacing['3'];
  const barRadius = spacing[1];

  const initialSpacing = spacing['4'];
  const graphSpacing = 14;

  const barWidth = (width - initialSpacing - 4 - graphSpacing) / 4;

  const barData: barDataItem[] = [
    {
      value: statistics?.firstYear?.succeeded ?? 0,
      label: t('courseStatisticsScreen.enrolledExamChartLabel.firstYear'),
      spacing: 2,
      labelWidth: 100,
      labelTextStyle: {
        fontSize: fontSizes['2xs'],
        position: 'relative',
        textAlign: 'left',
        left: barWidth / 2 + (barWidth > 60 ? 10 : 0),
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
          {statistics?.firstYear?.succeeded ?? 0}
        </Text>
      ),
    },
    {
      value: statistics?.firstYear?.failed ?? 0,
      frontColor: palettes.red[500],
      topLabelComponent: () => (
        <Text
          style={{
            fontSize: fontSizes['2xs'],
            marginBottom: topLabelSpacing,
            fontWeight: fontWeights.medium,
          }}
        >
          {statistics?.firstYear?.failed ?? 0}
        </Text>
      ),
    },
    {
      value: statistics?.otherYears?.succeeded ?? 0,
      label: t('courseStatisticsScreen.enrolledExamChartLabel.otherYears'),
      spacing: 2,
      labelWidth: 100,
      labelTextStyle: {
        fontSize: fontSizes['2xs'],
        position: 'relative',
        textAlign: 'left',
        left: barWidth / 2 + (barWidth > 60 ? 10 : 0),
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
          {statistics?.otherYears?.succeeded ?? 0}
        </Text>
      ),
    },
    {
      value: statistics?.otherYears?.failed ?? 0,
      frontColor: palettes.red[500],
      topLabelComponent: () => (
        <Text
          style={{
            fontSize: fontSizes['2xs'],
            marginBottom: topLabelSpacing,
            fontWeight: fontWeights.medium,
          }}
        >
          {statistics?.otherYears?.failed ?? 0}
        </Text>
      ),
    },
  ];

  const hasData = barData.some(it => it.value !== undefined && it.value > 0);

  const yearRows = [
    {
      label: t('courseStatisticsScreen.enrolledExamChartLabel.firstYear'),
      succeeded: statistics?.firstYear?.succeeded ?? 0,
      failed: statistics?.firstYear?.failed ?? 0,
    },
    {
      label: t('courseStatisticsScreen.enrolledExamChartLabel.otherYears'),
      succeeded: statistics?.otherYears?.succeeded ?? 0,
      failed: statistics?.otherYears?.failed ?? 0,
    },
  ];

  const outcomes = [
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
      <NoChartDataContainer hasData={hasData}>
        <BarChart
          animationDuration={kChartAnimationDuration}
          initialSpacing={initialSpacing}
          data={hasData ? barData : emptyChartData}
          barWidth={barWidth}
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

      <Col gap={4} style={styles.legend}>
        {outcomes.map(outcome => (
          <Col key={outcome.label} gap={2}>
            <LegendItem
              bulletColor={outcome.color}
              bulletBorderColor={outcome.borderColor}
              text={outcome.label}
            />
            <Col gap={0.5}>
              {yearRows.map(year => (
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
        ))}
      </Col>
    </View>
  );
};

const createStyles = ({ spacing, colors, fontSizes, fontWeights }: Theme) =>
  StyleSheet.create({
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
