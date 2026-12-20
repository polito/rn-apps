import { useEffect, useRef } from 'react';

import { usePreferencesContext } from '@polito/lib/core';
import { courseColors } from '@polito/lib/features/courses';
import {
  CourseModuleStyle,
  CourseStylePreferencesPatch,
} from '@polito/student-api-client';

import { useGetCourses, useUpdateCourseStyle } from '../queries/courseHooks';
import { CourseOverview } from '../types/api';
import { AppPreferences, CoursePreferencesProps } from '../types/preferences';

type StyleEntry = {
  courseId: number;
  uniqueShortcode: string;
  style: CourseModuleStyle | null;
};

const getStyleEntries = (courses: CourseOverview[]): StyleEntry[] =>
  courses.flatMap(course => [
    ...(course.id !== null
      ? [
          {
            courseId: course.id,
            uniqueShortcode: course.uniqueShortcode,
            style: course.style,
          },
        ]
      : []),
    ...(course.modules ?? []).flatMap((module, index) =>
      module.id
        ? [
            {
              courseId: module.id,
              uniqueShortcode: `${course.shortcode}${index + 1}`,
              style: module.style,
            },
          ]
        : [],
    ),
  ]);

const styleKey = (color?: string, icon?: string | null, label?: string) =>
  JSON.stringify([color?.toLowerCase() ?? null, icon ?? null, label || null]);

const toCourseStyle = ({
  color,
  icon,
  shortName,
}: CoursePreferencesProps): CourseStylePreferencesPatch => ({
  color,
  icon: icon ?? undefined,
  label: shortName ?? '',
});

export const useSyncCoursesAppearance = () => {
  const { courses: coursesPreferences, updatePreference } =
    usePreferencesContext<AppPreferences>();
  const { data: courses } = useGetCourses();
  const { mutateAsync: updateCourseStyle } = useUpdateCourseStyle();
  const syncedStyles = useRef<Record<string, string>>({});
  const pendingStyles = useRef<Record<string, string>>({});
  const lastCourses = useRef<CourseOverview[] | undefined>(undefined);

  useEffect(() => {
    if (!courses) return;
    const isServerUpdate = lastCourses.current !== courses;
    lastCourses.current = courses;
    let merged: AppPreferences['courses'] | null = null;

    getStyleEntries(courses).forEach(({ courseId, uniqueShortcode, style }) => {
      const local = coursesPreferences[uniqueShortcode] as
        | CoursePreferencesProps
        | undefined;

      if (isServerUpdate && style) {
        const color = style.color ?? local?.color;
        const serverKey = styleKey(color, style.icon, style.label);
        const pending = pendingStyles.current[uniqueShortcode];
        if (pending && pending !== serverKey) return;
        delete pendingStyles.current[uniqueShortcode];
        syncedStyles.current[uniqueShortcode] = serverKey;
        if (
          local &&
          styleKey(local.color, local.icon, local.shortName) === serverKey
        )
          return;
        merged = merged ?? { ...coursesPreferences };
        merged[uniqueShortcode] = {
          ...(local ?? { isHidden: false, isHiddenInAgenda: false }),
          color: color ?? courseColors[0].color,
          icon: style.icon,
          shortName: style.label,
        };
        return;
      }

      if (!local) return;
      const localKey = styleKey(local.color, local.icon, local.shortName);
      if (syncedStyles.current[uniqueShortcode] === localKey) return;
      syncedStyles.current[uniqueShortcode] = localKey;
      pendingStyles.current[uniqueShortcode] = localKey;
      updateCourseStyle({ courseId, style: toCourseStyle(local) }).catch(() => {
        if (pendingStyles.current[uniqueShortcode] === localKey)
          delete pendingStyles.current[uniqueShortcode];
      });
    });

    if (merged) updatePreference('courses', merged);
  }, [courses, coursesPreferences, updateCourseStyle, updatePreference]);
};
