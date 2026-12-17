/** End year of a "2024/2025" period, stored like `firstEnrollmentYear`. */
export const enrollmentYearFromPeriod = (period?: string | null) => {
  const endYear = period?.split('/')[1]?.trim();
  return endYear && Number.isFinite(Number(endYear)) ? endYear : '';
};
