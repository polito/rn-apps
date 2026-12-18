import {
  CourseNotice,
  CourseNoticeRequest,
  CoursesApi,
  CreateCourseNoticeRequest,
  MessageChannel,
} from '@polito/faculty-api-client';
import { getHtmlTextContent, pluckData } from '@polito/lib/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Notice } from '../contexts/CoursesContext';

const useFacultyCoursesClient = () => new CoursesApi();

const noticesKey = (courseId: number) => ['facultyCourseNotices', courseId];
const filesKey = (courseId: number) => ['facultyCourseFiles', courseId];
const studentsKey = (courseId: number) => ['facultyCourseStudents', courseId];
const assignmentsKey = (courseId: number) => [
  'facultyCourseAssignments',
  courseId,
];

const toNotice = (notice: CourseNotice): Notice => ({
  id: notice.id,
  title: '',
  content: getHtmlTextContent(
    notice.content
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '$&\n'),
  )
    .replace(/\n{3,}/g, '\n\n')
    .trim(),
  startDate: notice.publishedAt.toISOString(),
  endDate: notice.visibleUntil?.toISOString(),
  alwaysVisible: !notice.visibleUntil,
  visible: notice.status !== 'draft',
});

export const useGetFacultyCourseNotices = (courseId: number | undefined) => {
  const client = useFacultyCoursesClient();
  return useQuery({
    queryKey: noticesKey(courseId!),
    queryFn: () =>
      client.getCourseNotices({ courseId: courseId! }).then(pluckData),
    select: notices => notices.map(toNotice),
    enabled: courseId !== undefined,
  });
};

export const useCreateCourseNotice = (courseId: number) => {
  const client = useFacultyCoursesClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (createCourseNoticeRequest: CreateCourseNoticeRequest) =>
      client.createCourseNotice({ courseId, createCourseNoticeRequest }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: noticesKey(courseId) }),
  });
};

export const useUpdateCourseNotice = (courseId: number) => {
  const client = useFacultyCoursesClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      noticeId,
      ...courseNoticeRequest
    }: CourseNoticeRequest & { noticeId: number }) =>
      client.updateCourseNotice({ courseId, noticeId, courseNoticeRequest }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: noticesKey(courseId) }),
  });
};

export const useDeleteCourseNotice = (courseId: number) => {
  const client = useFacultyCoursesClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (noticeId: number) =>
      client.deleteCourseNotice({ courseId, noticeId }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: noticesKey(courseId) }),
  });
};

export const useGetFacultyCourseFiles = (courseId: number | undefined) => {
  const client = useFacultyCoursesClient();
  return useQuery({
    queryKey: filesKey(courseId!),
    queryFn: () =>
      client.getCourseFiles({ courseId: courseId! }).then(pluckData),
    enabled: courseId !== undefined,
  });
};

const useInvalidateFiles = (courseId: number) => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: filesKey(courseId) });
};

export const useCreateCourseFolder = (courseId: number) => {
  const client = useFacultyCoursesClient();
  const onSuccess = useInvalidateFiles(courseId);
  return useMutation({
    mutationFn: ({
      name,
      parentId,
    }: {
      name: string;
      parentId: string | null;
    }) =>
      client.createCourseFolder({
        courseId,
        createCourseFolderRequest: { name, parentId },
      }),
    onSuccess,
  });
};

type UploadableFile = { uri: string; name: string; type: string };

export const useUploadCourseFiles = (courseId: number) => {
  const client = useFacultyCoursesClient();
  const onSuccess = useInvalidateFiles(courseId);
  return useMutation({
    mutationFn: ({
      files,
      parentId,
    }: {
      files: UploadableFile[];
      parentId?: string;
    }) =>
      client.uploadCourseFiles({
        courseId,
        files: files as unknown as Blob[],
        parentId,
      }),
    onSuccess,
  });
};

export const useMoveCourseItems = (courseId: number) => {
  const client = useFacultyCoursesClient();
  const onSuccess = useInvalidateFiles(courseId);
  return useMutation({
    mutationFn: ({
      itemIds,
      destinationFolderId,
    }: {
      itemIds: string[];
      destinationFolderId: string | null;
    }) =>
      client.moveCourseItems({
        courseId,
        moveCourseItemsRequest: { itemIds, destinationFolderId },
      }),
    onSuccess,
  });
};

export const useRenameCourseFile = (courseId: number) => {
  const client = useFacultyCoursesClient();
  const onSuccess = useInvalidateFiles(courseId);
  return useMutation({
    mutationFn: ({ fileId, name }: { fileId: string; name: string }) =>
      client.updateCourseFile({
        courseId,
        fileId,
        updateCourseFileRequest: { name },
      }),
    onSuccess,
  });
};

export const useDeleteCourseItems = (courseId: number) => {
  const client = useFacultyCoursesClient();
  const onSuccess = useInvalidateFiles(courseId);
  return useMutation({
    mutationFn: ({
      fileIds,
      directoryIds,
    }: {
      fileIds: string[];
      directoryIds: string[];
    }) =>
      Promise.all([
        ...fileIds.map(fileId => client.deleteCourseFile({ courseId, fileId })),
        ...directoryIds.map(folderId =>
          client.deleteCourseFolder({ courseId, folderId }),
        ),
      ]),
    onSuccess,
  });
};

export const useGetFacultyCourseStudents = (courseId: number | undefined) => {
  const client = useFacultyCoursesClient();
  return useQuery({
    queryKey: studentsKey(courseId!),
    queryFn: () =>
      client.listFacultyCourseStudents({ courseId: courseId! }).then(pluckData),
    enabled: courseId !== undefined,
  });
};

export const useGetCourseStudentsStats = (courseId: number | undefined) => {
  const client = useFacultyCoursesClient();
  return useQuery({
    queryKey: [...studentsKey(courseId!), 'stats'],
    queryFn: () =>
      client.getCourseStudentsStats({ courseId: courseId! }).then(pluckData),
    enabled: courseId !== undefined,
  });
};

export const useSearchEnrollableStudents = (
  courseId: number | undefined,
  search: string,
) => {
  const client = useFacultyCoursesClient();
  return useQuery({
    queryKey: [...studentsKey(courseId!), 'search', search],
    queryFn: () =>
      client
        .searchEnrollableStudents({ courseId: courseId!, search })
        .then(pluckData),
    enabled: courseId !== undefined && search.trim().length > 0,
  });
};

export const useGetFacultyCourseStudent = (
  courseId: number | undefined,
  studentId: number | undefined,
) => {
  const client = useFacultyCoursesClient();
  return useQuery({
    queryKey: [...studentsKey(courseId!), studentId],
    queryFn: () =>
      client
        .getFacultyCourseStudent({ courseId: courseId!, studentId: studentId! })
        .then(pluckData),
    enabled: courseId !== undefined && studentId !== undefined,
  });
};

export const useGetCourseStudentSpecialNeeds = (
  courseId: number | undefined,
  studentId: number | undefined,
) => {
  const client = useFacultyCoursesClient();
  return useQuery({
    queryKey: [...studentsKey(courseId!), studentId, 'specialNeeds'],
    queryFn: () =>
      client
        .getCourseStudentSpecialNeeds({
          courseId: courseId!,
          studentId: studentId!,
        })
        .then(pluckData),
    enabled: courseId !== undefined && studentId !== undefined,
  });
};

export const useEnrollStudentsInCourse = (courseId: number) => {
  const client = useFacultyCoursesClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (studentIds: number[]) =>
      client.enrollStudentsInCourse({
        courseId,
        enrollStudentsRequest: { studentIds },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: studentsKey(courseId) }),
  });
};

export const useSendStudentsMessage = (courseId: number) => {
  const client = useFacultyCoursesClient();
  return useMutation({
    mutationFn: (studentsMessageRequest: {
      studentIds: number[];
      channel: MessageChannel;
      title?: string;
      message: string;
    }) => client.sendStudentsMessage({ courseId, studentsMessageRequest }),
  });
};

export const useGetFacultyCourseAssignments = (
  courseId: number | undefined,
) => {
  const client = useFacultyCoursesClient();
  return useQuery({
    queryKey: assignmentsKey(courseId!),
    queryFn: () =>
      client
        .listFacultyCourseAssignments({ courseId: courseId! })
        .then(pluckData),
    enabled: courseId !== undefined,
  });
};

export const useGetFacultyCourseAssignment = (
  courseId: number | undefined,
  assignmentId: number,
) => {
  const client = useFacultyCoursesClient();
  return useQuery({
    queryKey: [...assignmentsKey(courseId!), assignmentId],
    queryFn: () =>
      client
        .getFacultyCourseAssignment({ courseId: courseId!, assignmentId })
        .then(pluckData),
    enabled: courseId !== undefined,
  });
};

export const useDeleteCourseAssignment = (courseId: number) => {
  const client = useFacultyCoursesClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (assignmentId: number) =>
      client.deleteCourseAssignment({ courseId, assignmentId }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: assignmentsKey(courseId) }),
  });
};

export const useAnswerCourseAssignment = (courseId: number) => {
  const client = useFacultyCoursesClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      message,
    }: {
      assignmentId: number;
      message: string;
    }) =>
      client.answerCourseAssignment({
        courseId,
        assignmentId,
        assignmentAnswerRequest: { message },
      }),
  });
};
