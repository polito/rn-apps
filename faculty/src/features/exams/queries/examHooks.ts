import type {
  ExamNotificationRequest,
  FacultyExamAggregatedCourse,
} from '@polito/faculty-api-client';
import { BaseAPI } from '@polito/student-api-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export type ApiExam = {
  id: number;
  courseId: number;
  courseShortcode: string;
  courseName: string;
  teacherId: number;
  type: string;
  places?: { roomId: string; name: string }[];
  bookingStartsAt: string | null;
  bookingEndsAt: string;
  examStartsAt: string | null;
  examEndsAt: string | null;
  bookedCount: number;
  availableCount: number | null;
  moduleNumber: number;
  courseInstanceId?: number;
  aggregatedCourses?: FacultyExamAggregatedCourse[];
};

export type ApiExamStudent = {
  studentId: string;
  name: string;
  surname: string;
  hasSpecialNeeds?: boolean;
  needsExtraTime?: boolean;
  isPresent: boolean | null;
  isWithdrawn?: boolean;
  isGraduating: boolean;
  notes: string[];
  attendanceYear?: string;
};

export type ApiExamStudents = {
  summary: {
    attendanceDebtCount: number | null;
    firstAttendanceCount: number | null;
    extraTimeCount: number | null;
    graduatingCount: number | null;
  };
  students: ApiExamStudent[];
};

export type ApiExamStudentAttendance = {
  studentId: string;
  isPresent: boolean | null;
  isWithdrawn: boolean;
};

export type ApiCourseStudent = {
  id: number;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  hasSpecialNeeds?: boolean;
  isGraduating?: boolean;
  hasTakenExam?: boolean;
};

// shortcut: raw GETs because no published client exposes faculty exams yet, replace with @polito/faculty-api-client ExamsApi once released
export class FacultyExamsApi extends BaseAPI {
  private async call(path: string, method: 'GET' | 'POST', body?: object) {
    const token = await this.configuration.accessToken?.('BearerAuth', []);
    return this.request({
      path,
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body,
    }).catch(async error => {
      if (__DEV__) {
        console.debug(
          `[exams] ${method} ${path} failed`,
          error?.response?.status,
          await error?.response?.text?.(),
        );
      }
      throw error;
    });
  }

  private async get<T>(path: string): Promise<T> {
    const response = await this.call(path, 'GET');
    const json = await response.json();
    return json.data;
  }

  private async post(path: string, body?: object) {
    await this.call(path, 'POST', body);
  }

  getExams = () => this.get<ApiExam[]>('/exams');

  listStudentsInExam = (examId: number) =>
    this.get<ApiExamStudents>(`/exams/${examId}/students`);

  listCourseStudents = (courseId: number) =>
    this.get<ApiCourseStudent[]>(`/faculty/courses/${courseId}/students`);

  checkAttendance = (examId: number, students: ApiExamStudentAttendance[]) =>
    this.post(`/exams/${examId}/attendance`, { students });

  enrollStudent = (examId: number, studentId: string) =>
    this.post(`/exams/${examId}/students/${studentId}`);

  notifySubscribers = (examId: number, request: ExamNotificationRequest) =>
    this.post(`/exams/${examId}/notify`, request);

  getStudentPicture = (studentId: string) =>
    this.call(`/students/${studentId.replace(/^s/i, '')}/picture`, 'GET');
}

const examsClient = new FacultyExamsApi();

export const useGetExams = () =>
  useQuery({
    queryKey: ['exams'],
    queryFn: examsClient.getExams,
    staleTime: 0,
  });

export const useGetExamStudents = (examId: number, enabled: boolean) =>
  useQuery({
    queryKey: ['exams', examId, 'students'],
    queryFn: () => examsClient.listStudentsInExam(examId),
    enabled,
    staleTime: 0,
  });

export const useGetCourseStudents = (courseId: number, enabled: boolean) =>
  useQuery({
    queryKey: ['exams', 'courseStudents', courseId],
    queryFn: () => examsClient.listCourseStudents(courseId),
    enabled,
  });

export const useCheckExamAttendance = (examId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (students: ApiExamStudentAttendance[]) =>
      examsClient.checkAttendance(examId, students),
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
          .enrollStudent(examId, studentId)
          .catch(() => failedIds.push(studentId));
      }
      return failedIds;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['exams'] }),
  });
};

export const useNotifyExamSubscribers = (examId: number) =>
  useMutation({
    mutationFn: (request: ExamNotificationRequest) =>
      examsClient.notifySubscribers(examId, request),
  });
