import { ReactNode, createContext, useContext, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  IconDefinition,
  faBullhorn,
  faCalendarCheck,
  faCircleExclamation,
  faComments,
  faEnvelope,
  faFileSignature,
  faIdCard,
  faPersonCirclePlus,
  faVideo,
} from '@fortawesome/free-solid-svg-icons';

import { TEACHING_TYPES } from '../constants/teachingTypes';

export interface Notice {
  id: number;
  title: string;
  content: string;
  alwaysVisible?: boolean;
  startDate: string; // startDate is the date when the notice becomes visible or if the notice is always visible, it is the date when the notice was published
  endDate?: string;
  visible: boolean;
}

export interface Staff {
  id: number;
  name: string;
  role: string;
  access: string;
  idProfile: number;
  teachingType?: (typeof TEACHING_TYPES)[number]['code'];
}

// Converts a `Person` (from student API) into the local `Staff` shape.
// The function is intentionally lightweight: it prefers `firstName`/`lastName`
// when available and falls back to `name`/`surname`. `access` defaults to
// an empty string (which is normalized elsewhere to a partial access).
export const personToStaff = (
  person: any,
  role: string = 'Collaboratore',
  access: string = '',
): Staff => {
  const rawId = (person && (person.id ?? person._id)) ?? 0;
  const id = typeof rawId === 'number' ? rawId : Number(rawId) || 0;

  const firstName = person?.firstName ?? person?.name ?? '';
  const lastName = person?.lastName ?? person?.surname ?? '';
  const name = `${firstName} ${lastName}`.trim() || String(person?.name ?? '');

  return {
    id,
    name,
    role,
    access,
    idProfile: id,
  };
};

interface ExamCall {
  id: number;
  name: string;
  date: string;
  professor: string;
  idExam: number;
}

interface File {
  id: number;
  name: string;
  date: string;
  size: number;
  mimeType: string;
  dirId: number;
}

interface Assignment {
  id: number;
  name: string;
  date: string;
  size: number;
  student: string;
  mimeType: string;
  description?: string;
  studentName?: string;
  unread?: boolean;
  removalRequested?: boolean;
}

interface Directory {
  id: number;
  name: string;
  files: File[];
}

export interface Lesson {
  id: number;
  title: string;
  date: string;
  time: string;
  content?: string;
  staff?: Staff[];
  room?: string;
  placeId?: string;
  language?: string;
  status?: 'compiled' | 'to compile' | 'draft';
  team?: number;
}

type StudentExamStatus = 'yes' | 'no' | '';

type StaffInput = Omit<Staff, 'idProfile'> & { idProfile?: number };

interface Student {
  id: string;
  name: string;
  surname: string;
  year: string;
  exam: StudentExamStatus;
  gender?: string;
  cityOfBirth: string;
  countryOfBirth?: string;
  degreeCourse: string;
  passedExams: string[];
  passedExamsDate: string[];
  /** When set, overrides catalog lookup for passed-exam lesson code (same length as passedExams). */
  passedExamsLessonCode?: string[];
  passedExamsLessonCfu?: number[];
}

type StudentInput = Omit<Student, 'exam'> & {
  exam?: StudentExamStatus | string;
};

interface Team {
  id: number;
  title: string;
  students: Student[];
}

interface AgendaItem {
  id: number;
  title: string;
  description: string;
  time: string;
  date: string;
  live?: boolean;
  type: string;
  location?: string;
}

interface Service {
  id: string;
  name: string;
  icon: IconDefinition;
  linkTo: string;
  favorite: boolean;
}

interface Issue {
  id: number;
  title: string;
  date: string;
  where: string;
  details: string;
  status: string;
}
interface Course {
  id: number;
  code: string;
  managed: boolean;
  title: string;
  subtitle: string;
  period: number;
  registered: number;
  teacherId: string;
  year: string;
  cfu: number;
  notices: Notice[]; // Aggiungiamo le notifiche per ogni corso
  staff: Staff[];
  examcalls: ExamCall[];
  guide: string;
  directories: Directory[];
  lessons: Lesson[];
  assignments: Assignment[];
  students: Student[];
  teams: Team[];
}

export type CourseView = Course & { groups: Team[] };

interface Exam {
  id: number;
  subject: string;
  date: string;
  period: number;
  endDate: string;
  where: string;
  modality: string;
  booked: number;
  students: Student[];
}

interface Profile {
  id: number;
  name: string;
  surname: string;
  taxDomicilie: string;
  IBAN: string;
  phoneNumber: number;
  mail: string;
  privateMail: string;
  role: string;
  role2?: string;
  role3?: string;
  sector: string;
  publications: string[];
  department: string;
  heldCourses: string[];
  collaboratingCourses: string[];
  preferred: boolean;
}

export interface InstitutionalContact {
  id: string;
  type: 'email' | 'phone';
  value: string;
  isPublic: boolean;
}

export interface UploadedFile {
  name: string;
  uploadedAt: string;
}

export interface User {
  name: string;
  serialNumber: string;
  fiscalCode: string;
  birthDate: string;
  birthPlace: string;
  civilStatus?: string;
  domicilie: string;
  mailingAddress: string;
  taxDomicilie: string;
  IBAN: string;
  bankDescription?: string;
  phone: string;
  email: string;
  privateMail: string;
  pec?: string;
  homePhone?: string;
  residencePhone?: string;
  website?: string;
  cvIt?: UploadedFile;
  cvEn?: UploadedFile;
  institutionalContacts: InstitutionalContact[];
  role2?: string;
  role3?: string;
  sector: string;
  publications: string[];
}

interface Booking {
  id: number;
  type: number;
  title: string;
  powerOutput?: boolean;
  capacity?: number;
  where?: string;
  date: string;
  time: string;
  details: string;
  status: string;
  chairType?: string;
  eventType?: string;
  recurringEvent?: boolean;
  visibleToOthers?: boolean;
  ownerName?: string;
  spaceId?: string;
  eventId?: string;
}

interface TbsDoc {
  id: number;
  title: string;
  tbsDate: string;
  status: string;
  uploadedBy: string;
  numberOfSignatures: number;
}

interface CoursesContextType {
  addAgendaItem: (newItem: AgendaItem) => void;
  removeAgendaItem: (id: number) => void;
  agendaItems: AgendaItem[];
  issues: Issue[];
  services: Service[];
  updateServicePref: (id: string, status: boolean) => void;
  selectedIssue: Issue | null;
  setSelectedIssue: (is: Issue | null) => void;
  removeIssue: (id: number) => void;
  addIssue: (issue: Issue) => void;
  selectedDoc: TbsDoc | null;
  setSelectedDoc: (doc: TbsDoc | null) => void;
  selectedStudent: Student | null;
  setSelectedStudent: (stu: Student | null) => void;
  selectedBooking: Booking | null;
  removeBooking: (id: number) => void;
  setSelectedBooking: (booking: Booking | null) => void;
  tbsDocs: TbsDoc[];
  updateTbsDocStatus: (id: number, status: string) => void;
  bookings: Booking[];
  addBooking: (booking: Booking) => void;
  updateBooking: (booking: Booking) => void;
  fakeCourses: Course[];
  addStudentsToCourse: (courseId: number, newStudents: StudentInput[]) => void;
  managedCourses: Course[];
  fakeExams: Exam[];
  selectedCourse: CourseView | null;
  selectedNotice: Notice | null;
  selectedLecture: Lesson | null;
  selectedStaff: Staff | null;
  selectedFile: File | null;
  selectedExam: Exam | null;
  fakeProfiles: Profile[];
  setFakeProfiles: (profile: Profile[]) => void;
  selectedProfile: Profile | null;
  setSelectedProfile: (profile: Profile | null) => void;
  user: User;
  setUser: (user: User) => void;
  addCourse: (course: Course) => void;
  removeCourse: (courseId: number) => void;
  addManagedCourse: (course: Course) => void;
  setVisibilityOfNotice: (
    courseId: number,
    noticeId: number,
    visibility: boolean,
  ) => void;
  addMaterialToCourse: (
    courseId: number,
    directoryId: number,
    file: File,
  ) => void;
  updateCourseFile: (
    courseId: number,
    fileId: number,
    updatedFile: File,
    directoryId: number,
  ) => void;
  addStaffToCourse: (courseId: number, newStaff: StaffInput[]) => void;
  addExam: (exam: Exam) => void;
  selectedAgendaItem: AgendaItem | null;
  setSelectedAgendaItem: (item: AgendaItem | null) => void;
  selectCourseByName: (name: string) => void;
  removeExam: (examId: number) => void;
  setSelectedCourse: (course: Course | null) => void;
  setSelectedNotice: (notice: Notice | null) => void;
  setSelectedFile: (file: File | null) => void;
  setSelectedLecture: (lesson: Lesson | null) => void;
  setSelectedStaff: (lesson: Staff | null) => void;
  setSelectedExam: (exam: Exam | null) => void;
  addNoticeToCourse: (courseId: number, notice: Notice) => void; // Funzione per aggiungere una notifica
  removeNoticeFromCourse: (courseId: number, noticeId: number) => void; // Funzione per rimuovere una notifica
  addLesson: (courseId: number, lesson: Lesson) => void;
  deleteNoticeFromCourse: (courseId: number, noticeId: number) => void;
  removeFileFromCourse: (courseId: number, fileId: number) => void;
  removeAssignmentFromCourse: (courseId: number, assignmentId: number) => void;
  deleteLessonFromCourse: (courseId: number, lessonId: number) => void;
  updateCourseNotice: (
    courseId: number,
    noticeId: number,
    updatedNotice: Notice,
  ) => void;
  updateCourseLecture: (
    courseId: number,
    lectureId: number,
    updatedLecture: Lesson,
  ) => void;
  removeStaffFromCourse: (courseId: number, staffId: number) => void;
  updateStaffAccess: (
    courseId: number,
    staffId: number,
    newAccess: string,
  ) => void;
  addDirectoryToCourse: (courseId: number, directory: Directory) => void;
  removeDirectoryFromCourse: (courseId: number, directoryId: number) => void;
  addTeamToCourse: (courseId: number, newTeam: Team) => void;
  addGroupToCourse: (courseId: number, newGroup: Team) => void;
  removeTeamFromCourse: (courseId: number, teamId: number) => void;
  updateTeamInCourse: (
    courseId: number,
    teamId: number,
    updatedTeam: Team,
  ) => void;
  toggleFavoriteProfile: () => void;
  getCourseById: (id: number) => Course | undefined;
  getProfileById: (id: number) => Profile | undefined;
  getExamFromId: (idExam: number, exams: Exam[]) => Exam | undefined;
  addStudentsToExam: (examId: number, newStudents: StudentInput[]) => void;
}

const CoursesContext = createContext<CoursesContextType | undefined>(undefined);

interface CoursesProviderProps {
  children: ReactNode;
}

export const CoursesProvider = ({ children }: CoursesProviderProps) => {
  const { t } = useTranslation();
  // Stato per i corsi, esami e appelli d'esame
  const [fakeCourses, setFakeCourses] = useState<Course[]>([]);

  const [managedCourses, setManagedCourses] = useState<Course[]>([]);

  const [fakeExams, setFakeExams] = useState<Exam[]>([]);

  const addStudentsToExam = (examId: number, newStudents: StudentInput[]) => {
    setFakeExams(prevExams =>
      prevExams.map(exam => {
        if (exam.id !== examId) return exam;

        const existingStudentIds = new Set(
          exam.students.map(student => student.id),
        );
        const uniqueNewStudents = newStudents
          .filter(student => !existingStudentIds.has(student.id))
          .map(normalizeStudentInput);

        return {
          ...exam,
          students: [...exam.students, ...uniqueNewStudents],
        };
      }),
    );

    if (selectedExam && selectedExam.id === examId) {
      const existingStudentIds = new Set(
        selectedExam.students.map(student => student.id),
      );
      const uniqueNewStudents = newStudents
        .filter(student => !existingStudentIds.has(student.id))
        .map(normalizeStudentInput);

      setSelectedExam(prev =>
        prev
          ? { ...prev, students: [...prev.students, ...uniqueNewStudents] }
          : prev,
      );
    }
  };

  const [tbsDocs, setTbsDocs] = useState<TbsDoc[]>([]);

  const updateTbsDocStatus = (docId: number, newStatus: string) => {
    setTbsDocs(prevDocs =>
      prevDocs.map(doc =>
        doc.id === docId ? { ...doc, status: newStatus } : doc,
      ),
    );
  };

  const [services, setServices] = useState<Service[]>([
    {
      id: 'Mail',
      name: 'Mail',
      icon: faEnvelope,
      linkTo: 'Mail',
      favorite: true,
    },
    {
      id: 'People',
      name: t('contactsScreen.title'),
      icon: faIdCard,
      linkTo: 'Contacts',
      favorite: true,
    },
    {
      id: 'DigitalSignature',
      name: t('other.digitalSignature'),
      icon: faFileSignature,
      linkTo: 'DigitalSignature',
      favorite: false,
    },
    {
      id: 'Segnalations',
      name: t('other.reportsFault'),
      icon: faComments,
      linkTo: 'IssueReport',
      favorite: false,
    },
    {
      id: 'News',
      name: t('newsScreen.title'),
      icon: faBullhorn,
      linkTo: 'News',
      favorite: false,
    },
    {
      id: 'BookingPlaces',
      name: t('other.bookPlaces'),
      icon: faPersonCirclePlus,
      linkTo: 'Prenotazione',
      favorite: false,
    },
    {
      id: 'BookingsActivity',
      name: t('other.bookActivities'),
      icon: faCalendarCheck,
      linkTo: 'Bookings',
      favorite: false,
    },
    {
      id: 'Emergency',
      name: t('emergenciesScreen.title'),
      icon: faCircleExclamation,
      linkTo: 'Emergency',
      favorite: false,
    },
    {
      id: 'Support',
      name: t('other.support'),
      icon: faVideo,
      linkTo: 'Support',
      favorite: false,
    },
  ]);

  const updateServicePref = (serviceId: string, newStatus: boolean) => {
    setServices(prevServs =>
      prevServs.map(serv =>
        serv.id === serviceId ? { ...serv, favorite: newStatus } : serv,
      ),
    );
  };

  const [agendaItems, setAgendaItems] = useState<AgendaItem[]>([]);

  const addAgendaItem = (newItem: AgendaItem) => {
    setAgendaItems(prevItems => [...prevItems, newItem]);
  };

  const removeAgendaItem = (itemId: number) => {
    setAgendaItems(prevItems => prevItems.filter(item => item.id !== itemId));
  };

  const [fakeProfiles, setFakeProfiles] = useState<Profile[]>([]);

  const [user, setUser] = useState<User>({
    name: 'Marco Rossi',
    serialNumber: '000001',
    fiscalCode: 'RSSMRC80A01L219X',
    birthDate: '1980-01-01',
    birthPlace: 'Torino (TO) - ITALIA',
    domicilie: 'Corso Duca degli Abruzzi, 24, 10129, Torino (TO)',
    mailingAddress: 'Corso Duca degli Abruzzi, 24, 10129, Torino (TO)',
    taxDomicilie: 'Via Accademia Albertina 1, 10123, Torino (TO)',
    IBAN: 'IT22Z0306909402100000111122',
    bankDescription: 'Intesa Sanpaolo',
    phone: '3203203202',
    email: 'marco.rossi@polito.it',
    privateMail: 'marcorossi@gmail.com',
    website: 'https://marcorossi.it',
    cvIt: { name: 'cv_it.pdf', uploadedAt: '2025-01-19' },
    cvEn: { name: 'cv_en.pdf', uploadedAt: '2025-01-19' },
    institutionalContacts: [
      {
        id: 'email',
        type: 'email',
        value: 'marco.rossi@polito.it',
        isPublic: true,
      },
      { id: 'phone', type: 'phone', value: '011-0907198', isPublic: true },
      {
        id: 'alias',
        type: 'email',
        value: 'rossi@polito.it',
        isPublic: false,
      },
    ],
    role2: 'Vice direttore dipartimento di automatica e informatica',
    publications: [
      'Architetture efficienti per microservizi cloud-native',
      'Sicurezza nelle piattaforme containerizzate',
      'Ottimizzazione della programmazione concorrente',
      'Osservabilità e tracing distribuito nei sistemi a eventi',
      'Energy-aware scheduling per workload su cluster Kubernetes',
      'Verifica formale di protocolli di consenso in ambienti Byzantine',
      'Graph neural networks per il rilevamento di anomalie nei log applicativi',
      'Dal monolite al dominio: pattern di decomposizione in sistemi legacy',
    ],
    sector: 'INF/01 - Informatica',
  });

  const [issues, setIssues] = useState<Issue[]>([]);

  const [bookings, setBookings] = useState<Booking[]>([]);

  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);

  const [selectedAgendaItem, setSelectedAgendaItem] =
    useState<AgendaItem | null>(null);

  const [selectedDoc, setSelectedDoc] = useState<TbsDoc | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);

  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);

  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);

  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const [selectedLecture, setSelectedLecture] = useState<Lesson | null>(null);

  // Funzioni per aggiungere e rimuovere corsi, esami, appelli d'esame
  const addCourse = (course: Course) => {
    setFakeCourses(prevCourses => [...prevCourses, course]);
  };

  const removeCourse = (courseId: number) => {
    setFakeCourses(prevCourses =>
      prevCourses.filter(course => course.id !== courseId),
    );
  };

  const getExamFromId = (idExam: number, exams: Exam[]): Exam | undefined => {
    return exams.find(exam => exam.id === idExam);
  };

  const addManagedCourse = (course: Course) => {
    setManagedCourses(prevCourses => [...prevCourses, course]);
  };

  const addExam = (exam: Exam) => {
    setFakeExams(prevExams => [...prevExams, exam]);
  };

  const removeExam = (examId: number) => {
    setFakeExams(prevExams => prevExams.filter(exam => exam.id !== examId));
  };

  const addLesson = (courseId: number, lesson: Lesson) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? { ...course, lessons: [...(course.lessons || []), lesson] }
          : course,
      ),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              lessons: [...(prevSelectedCourse.lessons || []), lesson],
            }
          : prevSelectedCourse,
      );
    }
  };

  const normalizeStaffInput = (member: StaffInput): Staff => ({
    ...member,
    idProfile: member.idProfile ?? member.id,
  });

  const normalizeStudentInput = (student: StudentInput): Student => {
    const exam = student.exam;
    const normalizedExam: StudentExamStatus =
      exam === 'yes' || exam === 'no' ? exam : 'no';
    return { ...student, exam: normalizedExam };
  };

  const addStaffToCourse = (courseId: number, newStaff: StaffInput[]) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course => {
        if (course.id !== courseId) return course;

        const existingStaffIds = new Set(
          course.staff.map(member => member.idProfile ?? member.id),
        );
        const uniqueNewStaff = newStaff
          .filter(
            member => !existingStaffIds.has(member.idProfile ?? member.id),
          )
          .map(normalizeStaffInput);

        return {
          ...course,
          staff: [...course.staff, ...uniqueNewStaff],
        };
      }),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      const existingStaffIds = new Set(
        selectedCourse.staff.map(member => member.idProfile ?? member.id),
      );
      const uniqueNewStaff = newStaff
        .filter(member => !existingStaffIds.has(member.idProfile ?? member.id))
        .map(normalizeStaffInput);

      setSelectedCourse(prev =>
        prev ? { ...prev, staff: [...prev.staff, ...uniqueNewStaff] } : prev,
      );
    }
  };

  const addStudentsToCourse = (
    courseId: number,
    newStudents: StudentInput[],
  ) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course => {
        if (course.id !== courseId) return course;

        const existingStudentIds = new Set(
          course.students.map(student => student.id),
        );
        const uniqueNewStudents = newStudents
          .filter(student => !existingStudentIds.has(student.id))
          .map(normalizeStudentInput);

        return {
          ...course,
          students: [...course.students, ...uniqueNewStudents],
        };
      }),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      const existingStudentIds = new Set(
        selectedCourse.students.map(student => student.id),
      );
      const uniqueNewStudents = newStudents
        .filter(student => !existingStudentIds.has(student.id))
        .map(normalizeStudentInput);

      setSelectedCourse(prev =>
        prev
          ? { ...prev, students: [...prev.students, ...uniqueNewStudents] }
          : prev,
      );
    }
  };

  const selectCourseByName = (courseName: string) => {
    const allCourses = [...fakeCourses, ...managedCourses];
    const course = allCourses.find(
      c => c.title.toLowerCase() === courseName.toLowerCase(),
    );
    if (course) {
      setSelectedCourse(course);
    } else {
      console.warn(`Corso con nome "${courseName}" non trovato.`);
    }
  };

  const addNoticeToCourse = (courseId: number, notice: Notice) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? { ...course, notices: [...course.notices, notice] }
          : course,
      ),
    );

    if (!selectedCourse) {
      return;
    }

    setSelectedCourse(prev =>
      prev ? { ...prev, notices: [...prev.notices, notice] } : prev,
    );

    setSelectedNotice(notice); // <-- questa riga è fondamentale
  };

  const deleteNoticeFromCourse = (courseId: number, noticeId: number) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              notices: course.notices.filter(notice => notice.id !== noticeId),
            }
          : course,
      ),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              notices: prevSelectedCourse.notices.filter(
                notice => notice.id !== noticeId,
              ),
            }
          : prevSelectedCourse,
      );
    }
  };

  const removeIssue = (issueId: number) => {
    setIssues(prevIssues => prevIssues.filter(Issue => Issue.id !== issueId));
  };

  const addIssue = (newIssue: Issue) => {
    setIssues(prevIssues => [...prevIssues, newIssue]);
  };

  const removeBooking = (bookingId: number) => {
    setBookings(prevBookings =>
      prevBookings.filter(booking => booking.id !== bookingId),
    );
  };

  const addBooking = (newBooking: Booking) => {
    setBookings(prevBookings => [newBooking, ...prevBookings]);
  };

  const updateBooking = (updatedBooking: Booking) => {
    setBookings(prevBookings =>
      prevBookings.map(booking =>
        booking.id === updatedBooking.id ? updatedBooking : booking,
      ),
    );
  };

  const addMaterialToCourse = (
    courseId: number,
    directoryId: number,
    file: File,
  ) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              directories: course.directories.map(directory =>
                directory.id === directoryId
                  ? { ...directory, files: [...directory.files, file] }
                  : directory,
              ),
            }
          : course,
      ),
    );
    setManagedCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              directories: course.directories.map(directory =>
                directory.id === directoryId
                  ? { ...directory, files: [...directory.files, file] }
                  : directory,
              ),
            }
          : course,
      ),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              directories: prevSelectedCourse.directories.map(directory =>
                directory.id === directoryId
                  ? { ...directory, files: [...directory.files, file] }
                  : directory,
              ),
            }
          : prevSelectedCourse,
      );
    }
  };

  const mapCourseDirectoriesForFileUpdate = (
    directories: Directory[],
    fileId: number,
    updatedFile: File,
    directoryId: number,
  ): Directory[] =>
    directories.map(directory => {
      const filesWithoutOld = directory.files.filter(
        file => file.id !== fileId,
      );
      if (directory.id === directoryId) {
        return { ...directory, files: [...filesWithoutOld, updatedFile] };
      }
      return { ...directory, files: filesWithoutOld };
    });

  const updateCourseFile = (
    courseId: number,
    fileId: number,
    updatedFile: File,
    directoryId: number,
  ) => {
    const updateDirectories = (course: Course): Course => ({
      ...course,
      directories: mapCourseDirectoriesForFileUpdate(
        course.directories,
        fileId,
        updatedFile,
        directoryId,
      ),
    });

    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId ? updateDirectories(course) : course,
      ),
    );
    setManagedCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId ? updateDirectories(course) : course,
      ),
    );

    if (selectedCourse?.id === courseId) {
      setSelectedCourse(prev => (prev ? updateDirectories(prev) : prev));
    }
  };

  const getProfileById = (idProfile: number): Profile | undefined => {
    return fakeProfiles.find(profile => profile.id === idProfile);
  };

  const removeNoticeFromCourse = (courseId: number, noticeId: number) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              notices: course.notices.filter(notice => notice.id !== noticeId),
            }
          : course,
      ),
    );
  };

  const setVisibilityOfNotice = (
    courseId: number,
    noticeId: number,
    visibility: boolean,
  ) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              notices: course.notices.map(notice =>
                notice.id === noticeId
                  ? { ...notice, visible: visibility }
                  : notice,
              ),
            }
          : course,
      ),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              notices: prevSelectedCourse.notices.map(notice =>
                notice.id === noticeId
                  ? { ...notice, visible: visibility }
                  : notice,
              ),
            }
          : prevSelectedCourse,
      );
    }
  };

  const addTeamToCourse = (courseId: number, newTeam: Team) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? { ...course, teams: [...(course.teams || []), newTeam] }
          : course,
      ),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              teams: [...(prevSelectedCourse.teams || []), newTeam],
            }
          : prevSelectedCourse,
      );
    }
  };

  const removeTeamFromCourse = (courseId: number, teamId: number) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              teams: course.teams?.filter(team => team.id !== teamId),
            }
          : course,
      ),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              teams: prevSelectedCourse.teams?.filter(
                team => team.id !== teamId,
              ),
            }
          : prevSelectedCourse,
      );
    }
  };
  const updateTeamInCourse = (
    courseId: number,
    teamId: number,
    updatedTeam: Team,
  ) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              teams: course.teams?.map(team =>
                team.id === teamId ? { ...team, ...updatedTeam } : team,
              ),
            }
          : course,
      ),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              teams: prevSelectedCourse.teams?.map(team =>
                team.id === teamId ? { ...team, ...updatedTeam } : team,
              ),
            }
          : prevSelectedCourse,
      );
    }
  };

  const removeFileFromCourse = (courseId: number, fileId: number) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              directories: course.directories.map(directory => ({
                ...directory,
                files: directory.files.filter(file => file.id !== fileId),
              })),
            }
          : course,
      ),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              directories: prevSelectedCourse.directories.map(directory => ({
                ...directory,
                files: directory.files.filter(file => file.id !== fileId),
              })),
            }
          : prevSelectedCourse,
      );
    }
  };

  const toggleFavoriteProfile = () => {
    if (!selectedProfile) return;

    const updatedProfile = {
      ...selectedProfile,
      preferred: !selectedProfile.preferred,
    };

    // Aggiorna la lista dei profili fake
    setFakeProfiles(prevProfiles =>
      prevProfiles.map(profile =>
        profile.id === updatedProfile.id ? updatedProfile : profile,
      ),
    );

    // Aggiorna anche il selectedProfile
    setSelectedProfile(updatedProfile);
  };
  const removeAssignmentFromCourse = (
    courseId: number,
    assignmentId: number,
  ) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              assignments: course.assignments.filter(
                assignment => assignment.id !== assignmentId,
              ),
            }
          : course,
      ),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              assignments: prevSelectedCourse.assignments.filter(
                assignment => assignment.id !== assignmentId,
              ),
            }
          : prevSelectedCourse,
      );
    }
  };

  const deleteLessonFromCourse = (courseId: number, lessonId: number) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              lessons: course.lessons?.filter(lesson => lesson.id !== lessonId), // Rimuove la lezione dal corso
            }
          : course,
      ),
    );

    setSelectedCourse(prevCourse =>
      prevCourse?.id === courseId
        ? {
            ...prevCourse,
            lessons: prevCourse.lessons?.filter(
              lesson => lesson.id !== lessonId,
            ), // Rimuove la lezione dal corso selezionato
          }
        : prevCourse,
    );
  };

  const updateCourseNotice = (
    courseId: number,
    noticeId: number,
    updatedNotice: Notice,
  ) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              notices: course.notices?.map(notice =>
                notice.id === noticeId
                  ? {
                      ...notice,
                      title: updatedNotice.title,
                      content: updatedNotice.content,
                      startDate: updatedNotice.startDate,
                      endDate: updatedNotice.endDate,
                      alwaysVisible: updatedNotice.alwaysVisible,
                      visible: updatedNotice.visible,
                    }
                  : notice,
              ),
            }
          : course,
      ),
    );

    // Se stai anche gestendo la selezione del corso in `selectedCourse`, aggiorna quello
    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              notices: prevSelectedCourse.notices?.map(notice =>
                notice.id === noticeId
                  ? {
                      ...notice,
                      title: updatedNotice.title,
                      content: updatedNotice.content,
                      startDate: updatedNotice.startDate,
                      endDate: updatedNotice.endDate,
                      alwaysVisible: updatedNotice.alwaysVisible,
                      visible: updatedNotice.visible,
                    }
                  : notice,
              ),
            }
          : prevSelectedCourse,
      );
    }
  };

  const updateCourseLecture = (
    courseId: number,
    lectureId: number,
    updatedLecture: Lesson,
  ) => {
    // Aggiorna l'orario della lezione nel contesto globale (fakeCourses)à

    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              lessons: course.lessons.map(lecture =>
                lecture.id === lectureId
                  ? { ...lecture, ...updatedLecture }
                  : lecture,
              ),
            }
          : course,
      ),
    );

    // Se il corso selezionato è quello che stiamo aggiornando, aggiorna anche il selectedCourse
    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              lessons: prevSelectedCourse.lessons.map(lecture =>
                lecture.id === lectureId
                  ? { ...lecture, ...updatedLecture }
                  : lecture,
              ),
            }
          : prevSelectedCourse,
      );
    }
  };

  const removeStaffFromCourse = (courseId: number, staffId: number) => {
    setFakeCourses(prevCourses => {
      const updatedCourses = prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              staff: course.staff.filter(member => member.id !== staffId),
            }
          : course,
      );

      // Aggiorna selectedCourse se è quello attuale
      const updatedSelectedCourse =
        updatedCourses.find(c => c.id === courseId) || null;
      setSelectedCourse(updatedSelectedCourse);

      return updatedCourses;
    });
  };

  const updateStaffAccess = (
    courseId: number,
    staffId: number,
    newAccess: string,
  ) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              staff: course.staff.map(member =>
                member.id === staffId
                  ? { ...member, access: newAccess }
                  : member,
              ),
            }
          : course,
      ),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              staff: prevSelectedCourse.staff.map(member =>
                member.id === staffId
                  ? { ...member, access: newAccess }
                  : member,
              ),
            }
          : prevSelectedCourse,
      );
    }

    if (selectedStaff && selectedStaff.id === staffId) {
      setSelectedStaff(prev => (prev ? { ...prev, access: newAccess } : prev));
    }
  };

  const addDirectoryToCourse = (courseId: number, newDirectory: Directory) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              directories: [...course.directories, newDirectory],
            }
          : course,
      ),
    );
    setManagedCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              directories: [...course.directories, newDirectory],
            }
          : course,
      ),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              directories: [...prevSelectedCourse.directories, newDirectory],
            }
          : prevSelectedCourse,
      );
    }
  };

  const removeDirectoryFromCourse = (courseId: number, directoryId: number) => {
    setFakeCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === courseId
          ? {
              ...course,
              directories: course.directories.filter(
                dir => dir.id !== directoryId,
              ),
            }
          : course,
      ),
    );

    if (selectedCourse && selectedCourse.id === courseId) {
      setSelectedCourse(prevSelectedCourse =>
        prevSelectedCourse
          ? {
              ...prevSelectedCourse,
              directories: prevSelectedCourse.directories.filter(
                dir => dir.id !== directoryId,
              ),
            }
          : prevSelectedCourse,
      );
    }
  };

  const getCourseById = (courseId: number): Course | undefined => {
    return fakeCourses.find(course => course.id === courseId);
  };

  const selectedCourseView = useMemo((): CourseView | null => {
    if (!selectedCourse) return null;
    return { ...selectedCourse, groups: selectedCourse.teams ?? [] };
  }, [selectedCourse]);

  return (
    <CoursesContext.Provider
      value={{
        fakeCourses,
        managedCourses,
        fakeExams,
        user,
        setUser,
        updateCourseNotice,
        updateCourseLecture,
        selectedCourse: selectedCourseView,
        selectedNotice,
        selectedFile,
        selectedStaff,
        setSelectedStaff,
        removeAssignmentFromCourse,
        removeFileFromCourse,
        deleteLessonFromCourse,
        selectedLecture,
        deleteNoticeFromCourse,
        setVisibilityOfNotice,
        addCourse,
        removeCourse,
        addManagedCourse,
        addLesson,
        addMaterialToCourse,
        updateCourseFile,
        addExam,
        addStaffToCourse,
        removeExam,
        setSelectedCourse,
        setSelectedNotice,
        setSelectedFile,
        setSelectedLecture,
        addNoticeToCourse,
        removeNoticeFromCourse,
        removeStaffFromCourse,
        updateStaffAccess,
        selectedExam,
        setSelectedExam,
        addDirectoryToCourse,
        removeDirectoryFromCourse,
        addTeamToCourse,
        addGroupToCourse: addTeamToCourse,
        removeTeamFromCourse,
        updateTeamInCourse,
        fakeProfiles,
        setFakeProfiles,
        selectedProfile,
        setSelectedProfile,
        toggleFavoriteProfile,
        bookings,
        addBooking,
        updateBooking,
        updateTbsDocStatus,
        tbsDocs,
        selectedBooking,
        setSelectedBooking,
        removeBooking,
        selectedDoc,
        setSelectedDoc,
        issues,
        selectedIssue,
        setSelectedIssue,
        addIssue,
        removeIssue,
        updateServicePref,
        services,
        agendaItems,
        addAgendaItem,
        removeAgendaItem,
        selectCourseByName,
        selectedAgendaItem,
        setSelectedAgendaItem,
        getProfileById,
        getExamFromId,
        selectedStudent,
        setSelectedStudent,
        addStudentsToCourse,
        addStudentsToExam,
        getCourseById,
      }}
    >
      {children}
    </CoursesContext.Provider>
  );
};

export const useCourses = () => {
  const context = useContext(CoursesContext);
  if (!context) {
    throw new Error('useCourses must be used within a CoursesProvider');
  }
  return context;
};
