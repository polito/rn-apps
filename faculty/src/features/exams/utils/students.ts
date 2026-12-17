import {
  ExamAttendanceStatus,
  ExamStudent,
  ExamStudentFilter,
} from '../types/exams';

export const getStudentFullName = (student: ExamStudent) =>
  `${student.firstName} ${student.lastName}`;

export const toggleId = (ids: Set<string>, id: string) => {
  const next = new Set(ids);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
};

export const matchesStudentFilter = (
  student: ExamStudent,
  filter: ExamStudentFilter,
  status?: ExamAttendanceStatus,
) => {
  switch (filter) {
    case 'specialNeeds':
      return student.hasSpecialNeeds;
    case 'graduating':
      return student.isGraduating;
    case 'attendanceDebt':
      return student.hasAttendanceDebt;
    case 'firstAttendance':
      return student.isFirstAttendance;
    case 'present':
    case 'absent':
    case 'withdrawn':
      return status === filter;
    default:
      return true;
  }
};

export type StudentSortKey = 'name' | 'id';

export const sortStudents = (
  students: ExamStudent[],
  key: StudentSortKey,
  ascending: boolean,
) =>
  [...students].sort((a, b) => {
    const result =
      key === 'id'
        ? a.id.localeCompare(b.id, undefined, { numeric: true })
        : getStudentFullName(a).localeCompare(getStudentFullName(b));
    return ascending ? result : -result;
  });
