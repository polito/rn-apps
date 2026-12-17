import {
  ExamNotificationRequest,
  ExamStudentAttendance,
  FacultyExam,
  FacultyExamsApi,
} from '@polito/faculty-api-client';
import { pluckData } from '@polito/lib/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// shortcut: the server fills course.name and course.teacher with the placeholder "string" and course.moduleNumber with null; the real values are only in flat fields outside the spec, which the generated client drops. Exams are read as raw JSON until the backend fills the nested course, then switch to getExams().
export type ApiExam = Omit<
  FacultyExam,
  'bookingStartsAt' | 'bookingEndsAt' | 'examStartsAt' | 'examEndsAt'
> & {
  courseId: number;
  courseShortcode: string;
  courseName: string;
  moduleNumber: number;
  bookingStartsAt: string | null;
  bookingEndsAt: string;
  examStartsAt: string | null;
  examEndsAt: string | null;
  availableCount: number | null;
  courseInstanceId?: number;
};

const examsClient = new FacultyExamsApi();

export const useGetExams = () =>
  useQuery({
    queryKey: ['exams'],
    queryFn: () =>
      examsClient
        .getExamsRaw()
        .then(response => response.raw.json())
        .then((json: { data: ApiExam[] }) => json.data),
    staleTime: 0,
  });

export const useGetExamStudents = (examId: number) =>
  useQuery({
    queryKey: ['exams', examId, 'students'],
    queryFn: () => examsClient.listStudentsInExam({ examId }).then(pluckData),
    staleTime: 0,
  });

export const useCheckExamAttendance = (examId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (students: ExamStudentAttendance[]) =>
      examsClient.checkAttendance({
        examId,
        checkAttendanceRequest: { students },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['exams'] }),
  });
};

export const useEnrollExamStudents = (examId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (studentIds: string[]) => {
      const failedIds: string[] = [];
      for (const studentId of studentIds) {
        await examsClient
          .enrollStudentToExam({ examId, studentId: Number(studentId) })
          .catch(() => failedIds.push(studentId));
      }
      return failedIds;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['exams'] }),
  });
};

export const useNotifyExamSubscribers = (examId: number) =>
  useMutation({
    mutationFn: (examNotificationRequest: ExamNotificationRequest) =>
      examsClient.notifyExamSubscribers({ examId, examNotificationRequest }),
  });
