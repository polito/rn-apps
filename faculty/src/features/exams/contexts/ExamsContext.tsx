import {
  PropsWithChildren,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

import { usePreferencesContext } from '@polito/lib/core';

import { useGetCourses } from '~/core/queries/courseHooks';
import { AppPreferences } from '~/core/types/preferences';

import { mockCourseStudents, mockExams } from '../data/mockExams';
import {
  ApiExam,
  ApiExamStudent,
  useGetExamStudents,
  useGetExams,
} from '../queries/examHooks';
import {
  Exam,
  ExamAggregatedCourse,
  ExamAttendanceStatus,
  ExamStudent,
  ExamStudentsSummary,
} from '../types/exams';

type ExamsContextProps = {
  exams: Exam[];
  isLoading: boolean;
  getCourseStudents: (courseId: number) => ExamStudent[];
  saveAttendance: (
    examId: number,
    attendance: Record<string, ExamAttendanceStatus>,
  ) => void;
  addBookedStudents: (examId: number, studentIds: string[]) => void;
};

const ExamsContext = createContext<ExamsContextProps | undefined>(undefined);

const DEFAULT_COURSE_COLOR = '#6B7280';

const fromApiExam = (
  exam: ApiExam,
  teachingPeriod: number,
  coursePreferences?: { color: string; icon?: string },
): Exam => ({
  id: exam.id,
  courseId: exam.courseId,
  courseName: exam.courseName,
  courseCode: exam.courseShortcode,
  courseColor: coursePreferences?.color ?? DEFAULT_COURSE_COLOR,
  courseIcon: coursePreferences?.icon ?? '',
  teachingPeriod,
  type: exam.type,
  examStartsAt: new Date(exam.examStartsAt ?? exam.bookingEndsAt),
  examEndsAt: new Date(
    exam.examEndsAt ?? exam.examStartsAt ?? exam.bookingEndsAt,
  ),
  bookingEndsAt: new Date(exam.bookingEndsAt),
  bookingStatus:
    new Date(exam.bookingEndsAt) > new Date() ? 'bookable' : 'closed',
  places: (exam.places ?? []).map(place => ({
    id: place.roomId,
    name: place.name,
  })),
  bookedStudentIds: [],
  attendance: {},
  fromApi: true,
  capacity:
    exam.availableCount === null
      ? undefined
      : exam.bookedCount + exam.availableCount,
  courseInstanceId: exam.courseInstanceId,
  aggregatedCourses: exam.aggregatedCourses?.reduce<ExamAggregatedCourse[]>(
    (courses, course) => {
      const existing = courses.find(
        c => c.courseInstanceId === course.courseInstanceId,
      );
      if (existing) {
        existing.surnameRange += `, ${course.surnameRange}`;
      } else {
        courses.push({
          courseInstanceId: course.courseInstanceId,
          teacherName: course.teacher.name,
          surnameRange: course.surnameRange,
        });
      }
      return courses;
    },
    [],
  ),
});

const fromApiStudent = (student: ApiExamStudent): ExamStudent => ({
  id: student.studentId,
  firstName: student.name,
  lastName: student.surname,
  attendanceYear: student.attendanceYear,
  hasSpecialNeeds: !!(student.hasSpecialNeeds ?? student.needsExtraTime),
  isGraduating: student.isGraduating,
  hasExtraTime: !!(student.needsExtraTime ?? student.hasSpecialNeeds),
  hasAttendanceDebt: false,
  isFirstAttendance: false,
});

const toAttendanceStatus = (
  student: ApiExamStudent,
  isAttendanceTaken: boolean,
): ExamAttendanceStatus | undefined => {
  if (student.isWithdrawn) return 'withdrawn';
  if (student.isPresent === true) return 'present';
  return student.isPresent === false && isAttendanceTaken
    ? 'absent'
    : undefined;
};

export const ExamsProvider = ({ children }: PropsWithChildren) => {
  const [mocks, setMocks] = useState<Exam[]>(mockExams);
  const [savedAttendance, setSavedAttendance] = useState<
    Record<number, Record<string, ExamAttendanceStatus>>
  >({});
  const examsQuery = useGetExams();
  const coursesQuery = useGetCourses();
  const { courses: coursesPreferences } =
    usePreferencesContext<AppPreferences>();

  const exams = useMemo(() => {
    const source = examsQuery.data
      ? examsQuery.data.map(exam => {
          const course = coursesQuery.data?.find(
            item => item.id === exam.courseId,
          );
          const period = course?.teachingPeriod?.split('-')[0];
          const preferenceKey =
            course &&
            (course.modules && course.modules.length > 0
              ? course.shortcode
              : `${course.shortcode}1`);
          return fromApiExam(
            exam,
            Number(period) || 1,
            preferenceKey ? coursesPreferences[preferenceKey] : undefined,
          );
        })
      : __DEV__ && examsQuery.isError
        ? mocks
        : [];
    return source.map(exam =>
      savedAttendance[exam.id]
        ? { ...exam, attendance: savedAttendance[exam.id] }
        : exam,
    );
  }, [
    coursesPreferences,
    coursesQuery.data,
    examsQuery.data,
    examsQuery.isError,
    mocks,
    savedAttendance,
  ]);

  const getCourseStudents = useCallback(
    (courseId: number) => mockCourseStudents[courseId] ?? [],
    [],
  );

  const saveAttendance = useCallback(
    (examId: number, attendance: Record<string, ExamAttendanceStatus>) =>
      setSavedAttendance(prev => ({ ...prev, [examId]: attendance })),
    [],
  );

  const addBookedStudents = useCallback(
    (examId: number, studentIds: string[]) =>
      setMocks(prev =>
        prev.map(exam =>
          exam.id === examId
            ? {
                ...exam,
                bookedStudentIds: [
                  ...exam.bookedStudentIds,
                  ...studentIds.filter(
                    id => !exam.bookedStudentIds.includes(id),
                  ),
                ],
              }
            : exam,
        ),
      ),
    [],
  );

  const value = useMemo(
    () => ({
      exams,
      isLoading: examsQuery.isLoading,
      getCourseStudents,
      saveAttendance,
      addBookedStudents,
    }),
    [
      exams,
      examsQuery.isLoading,
      getCourseStudents,
      saveAttendance,
      addBookedStudents,
    ],
  );

  return (
    <ExamsContext.Provider value={value}>{children}</ExamsContext.Provider>
  );
};

export const useExams = () => {
  const context = useContext(ExamsContext);
  if (!context) {
    throw new Error('useExams must be used within an ExamsProvider');
  }
  return context;
};

export const useExam = (examId: number) => {
  const { exams, getCourseStudents } = useExams();
  const baseExam = exams.find(item => item.id === examId);
  const fromApi = !!baseExam?.fromApi;
  const studentsQuery = useGetExamStudents(examId, fromApi);

  const courseStudents = useMemo(() => {
    if (!baseExam) return [];
    if (fromApi)
      return (studentsQuery.data?.students ?? []).map(student => ({
        ...fromApiStudent(student),
        courseCode: baseExam.courseCode,
      }));
    return getCourseStudents(baseExam.courseId);
  }, [baseExam, fromApi, getCourseStudents, studentsQuery.data]);

  const bookedStudents = useMemo(
    () =>
      fromApi
        ? courseStudents
        : courseStudents.filter(student =>
            baseExam?.bookedStudentIds.includes(student.id),
          ),
    [baseExam, courseStudents, fromApi],
  );

  const exam = useMemo(() => {
    if (!baseExam || !fromApi) return baseExam;
    const apiStudents = studentsQuery.data?.students ?? [];
    const isAttendanceTaken = apiStudents.some(
      student => student.isPresent === true || student.isWithdrawn,
    );
    const apiAttendance = Object.fromEntries(
      apiStudents.flatMap(student => {
        const status = toAttendanceStatus(student, isAttendanceTaken);
        return status ? [[student.studentId, status] as const] : [];
      }),
    );
    return {
      ...baseExam,
      bookedStudentIds: bookedStudents.map(student => student.id),
      attendance: { ...apiAttendance, ...baseExam.attendance },
    };
  }, [baseExam, bookedStudents, fromApi, studentsQuery.data]);

  const summary = useMemo((): ExamStudentsSummary => {
    const apiSummary = studentsQuery.data?.summary;
    if (fromApi && apiSummary) {
      return {
        firstAttendance: apiSummary.firstAttendanceCount,
        specialNeeds: apiSummary.extraTimeCount,
        attendanceDebt: apiSummary.attendanceDebtCount,
        graduating: apiSummary.graduatingCount,
      };
    }
    const count = (predicate: (student: ExamStudent) => boolean) =>
      bookedStudents.filter(predicate).length;
    return {
      firstAttendance: count(student => student.isFirstAttendance),
      specialNeeds: count(student => student.hasSpecialNeeds),
      attendanceDebt: count(student => student.hasAttendanceDebt),
      graduating: count(student => student.isGraduating),
    };
  }, [bookedStudents, fromApi, studentsQuery.data]);

  const totalCount = exam?.capacity ?? bookedStudents.length;

  return {
    exam,
    courseStudents,
    bookedStudents,
    summary,
    totalCount,
    isLoadingStudents: studentsQuery.isLoading && fromApi,
  };
};
