export type ExamStudent = {
  id: string;
  firstName: string;
  lastName: string;
  courseCode?: string;
  degreeName?: string;
  degreeCode?: string;
  attendanceYear?: string;
  citizenship?: string;
  email?: string;
  hasSpecialNeeds: boolean;
  isGraduating: boolean;
  hasAttendanceDebt: boolean;
  isFirstAttendance: boolean;
  hasExtraTime: boolean;
  lastResult?: { date: Date; grade: string };
};

export type ExamAttendanceStatus = 'present' | 'absent' | 'withdrawn';

export type ExamStudentFilter =
  | 'all'
  | 'specialNeeds'
  | 'graduating'
  | 'attendanceDebt'
  | 'firstAttendance'
  | ExamAttendanceStatus;

export type ExamBookingStatus = 'bookable' | 'closed';

export type ExamPlace = {
  id: string;
  name: string;
};

export type Exam = {
  id: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  cfu?: number;
  courseColor: string;
  courseIcon: string;
  teachingPeriod: number;
  type: string;
  examStartsAt: Date;
  examEndsAt: Date;
  bookingEndsAt: Date;
  bookingStatus: ExamBookingStatus;
  places: ExamPlace[];
  bookedStudentIds: string[];
  attendance: Record<string, ExamAttendanceStatus>;
  fromApi?: boolean;
  capacity?: number;
  courseInstanceId?: number;
  aggregatedCourses?: ExamAggregatedCourse[];
};

export type ExamAggregatedCourse = {
  courseInstanceId: number;
  teacherName: string;
  surnameRange: string;
};

export type ExamStudentsSummary = {
  firstAttendance: number | null;
  specialNeeds: number | null;
  attendanceDebt: number | null;
  graduating: number | null;
};
