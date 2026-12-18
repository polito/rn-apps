import { CoursesApi as FacultyCoursesApi } from '@polito/faculty-api-client';
import {
  ignoreNotFound,
  isValidDate,
  notNullish,
  pluckData,
  usePreferencesContext,
} from '@polito/lib/core';
import { courseColors } from '@polito/lib/features/courses';
import {
  CourseOverview,
  CoursesApi,
  ExamsApi,
} from '@polito/student-api-client';
import { useQuery } from '@tanstack/react-query';

import { Exam } from '../types/api';
import { AppPreferences, CoursesPreferences } from '../types/preferences';

const COURSES_QUERY_KEY = ['courses'];

const useCoursesClient = (): CoursesApi => {
  return new CoursesApi();
};

const assignCourseColors = (
  courses: CourseOverview[],
  preferences: CoursesPreferences,
) => {
  const updated = { ...preferences };
  const keys = courses.flatMap(course =>
    course.modules && course.modules.length > 0
      ? [
          course.shortcode,
          ...course.modules.map((_, i) => `${course.shortcode}${i + 1}`),
        ]
      : [`${course.shortcode}1`],
  );
  let hasChanges = false;
  keys.forEach(key => {
    if (key in updated) return;
    const usedColors = Object.values(updated)
      .map(pref => pref.color)
      .filter(notNullish);
    const color =
      courseColors.find(item => !usedColors.includes(item.color))?.color ??
      courseColors[Math.floor(Math.random() * courseColors.length)].color;
    updated[key] = { color, isHidden: false, isHiddenInAgenda: false };
    hasChanges = true;
  });
  return hasChanges ? updated : undefined;
};

export const useGetCourses = () => {
  const coursesClient = useCoursesClient();
  const { courses: coursesPreferences, updatePreference } =
    usePreferencesContext<AppPreferences>();

  return useQuery({
    queryKey: COURSES_QUERY_KEY,
    queryFn: () =>
      coursesClient
        .getCourses()
        .then(pluckData)
        .then(courses => {
          const updated = assignCourseColors(courses, coursesPreferences);
          if (updated) updatePreference('courses', updated);
          return courses;
        }),
  });
};

export const getCourseKey = (courseId: number) => ['course', courseId];

export const useGetCourse = (courseId: number | undefined) => {
  const coursesClient = new FacultyCoursesApi();

  return useQuery({
    queryKey: getCourseKey(courseId!),
    queryFn: () =>
      coursesClient
        .getCourse({ courseId: courseId! })
        .then(pluckData)
        .then(course => {
          const period = course.teachingPeriod?.split('-');
          if (period && period.length > 1 && period[0] === period[1]) {
            course.teachingPeriod = period[0];
          }
          return course;
        }),
    enabled: courseId !== undefined,
    staleTime: Infinity,
  });
};

export const useGetNextLecture = (courseId: number) =>
  useQuery({
    queryKey: [...getCourseKey(courseId), 'nextLecture'],
    queryFn: () =>
      new FacultyCoursesApi()
        .getNextLecture({ courseId })
        .then(pluckData)
        .catch(ignoreNotFound),
  });

export const useGetCourseGuide = (courseId: number) =>
  useQuery({
    queryKey: [...getCourseKey(courseId), 'guide'],
    queryFn: () =>
      new FacultyCoursesApi().getCourseGuide({ courseId }).then(pluckData),
  });

export const useGetCourseExams = (courseId: number | undefined) =>
  useQuery({
    queryKey: [...getCourseKey(courseId!), 'exams'],
    queryFn: () => new ExamsApi().getExams().then(pluckData),
    select: (exams): Exam[] =>
      exams
        .filter(exam => exam.courseId === courseId)
        .map(exam => ({
          ...exam,
          isTimeToBeDefined:
            exam.examStartsAt !== null && exam.examStartsAt.getHours() === 0,
          uniqueShortcode: exam.courseShortcode + exam.moduleNumber,
        }))
        .sort((a, b) =>
          !a.examStartsAt || !isValidDate(a.examStartsAt)
            ? 1
            : !b.examStartsAt || !isValidDate(b.examStartsAt)
              ? -1
              : a.examStartsAt.valueOf() - b.examStartsAt.valueOf(),
        ),
    enabled: courseId !== undefined,
  });
