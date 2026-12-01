import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivationCode,
  ActivationCodeScope,
  AdminPermissionKey,
  ArabicWeekday,
  AssignmentAudience,
  AssignmentPriority,
  AttendanceRecord,
  AttendanceSource,
  BreakingAnnouncement,
  ComplaintCategory,
  ComplaintStatus,
  Course,
  DailyAssignment,
  DrawingVideo,
  ExternalBroadcastSettings,
  LiveQuizQuestionCard,
  LiveQuizRoomSession,
  MinisterialQuestion,
  ObjectionCategory,
  ObjectionStatus,
  PaymentSettings,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  RecordedLecture,
  RenewalRequest,
  StoreDeliverySettings,
  StoreItem,
  StoreItemCategory,
  StoreOrder,
  StoreOrderStatus,
  StudentComplaint,
  StudentInquiry,
  StudentLiveQuizResult,
  StudentObjection,
  TeacherCV,
  TrackId,
  TrackOption,
  UserProfile,
  VoiceNote,
  WeeklyLiveSlot,
} from '../types';
import {
  createDefaultLesson,
  createDefaultPdfNote,
  createRandomActivationCode,
  getAudienceLabel,
  getRelativeDateISO,
  getTrackCover,
  getTrackForAudience,
  getTrackLabel,
  loadDatabase,
  PlatformDatabase,
  resetDatabase,
  saveDatabase,
} from '../services/platformData';
import { computeNextMonthDueDate } from '../utils/subscription';
import { getDeliveryFeeForGovernorate } from '../utils/store';
import { formatCurrentTimeHHMM } from '../utils/time';
import {
  computeLiveQuizLeaderboard,
  createIdleLiveQuizRoom,
  isLiveQuizRoomForStudent,
} from '../services/liveQuizChat';
import { getCurrentDeviceId, simulateNewDeviceId, validateIraqiPhone } from '../services/deviceLock';
import {
  ActiveAppMode,
  IS_PREVIEW_MODE,
  IS_STRICT_STUDENT_BUILD,
  USE_BACKEND_API,
  USE_FIREBASE_CLIENT_DIRECT,
  resolveActiveAppModeFromLocation,
} from '../config/appMode';
import {
  canAdminDelete,
  hasAdminPermission,
  isSuperAdminUser,
} from '../utils/adminPermissions';
import {
  clearDeviceLockInFirestore,
  deleteActivationCodeFromFirestore,
  deleteAssignmentFromFirestore,
  deleteComplaintFromFirestore,
  deleteCourseFromFirestore,
  deleteDrawingVideoFromFirestore,
  deleteInquiryFromFirestore,
  deleteMinisterialQuestionFromFirestore,
  deleteObjectionFromFirestore,
  deleteRecordedLectureFromFirestore,
  deleteStoreItemFromFirestore,
  deleteStoreOrderFromFirestore,
  deleteTrackFromFirestore,
  deleteUserFromFirestore,
  deleteVoiceNoteFromFirestore,
  deleteWeeklySlotFromFirestore,
  fetchPlatformSnapshotFromFirestore,
  firebaseAuth,
  isFirebaseLiveConfigured,
  redeemActivationCodeInFirestore,
  registerStudentInFirebase,
  signInSuperAdminViaServer,
  signInWithPhonePassword,
  signOutFromFirebase,
  subscribeToDrawingVideosRealtime,
  subscribeToFirebaseAuth,
  subscribeToPlatformRealtime,
  subscribeToVoiceNotesRealtime,
  syncActivationCodeToFirestore,
  syncAssignmentToFirestore,
  syncAttendanceToFirestore,
  syncComplaintToFirestore,
  syncCourseToFirestore,
  syncDrawingVideoToFirestore,
  syncInquiryToFirestore,
  syncLiveQuizRoomToFirestore,
  syncMinisterialQuestionToFirestore,
  syncObjectionToFirestore,
  syncPlatformSettingsToFirestore,
  syncQuizAttemptToFirestore,
  syncRecordedLectureToFirestore,
  syncStoreItemToFirestore,
  syncStoreOrderToFirestore,
  syncStudentWatchedLecturesToFirestore,
  syncSupportWhatsappNumberToFirestore,
  syncTrackToFirestore,
  syncUserProfileToFirestore,
  syncVoiceNoteToFirestore,
  syncWeeklySlotToFirestore,
  updateStoreOrderStatusInFirestore,
  verifySuperAdminPinOnServer,
} from '../lib/firebase';

export interface DeviceLockViolation {
  studentId: string;
  studentName: string;
  phone: string;
  registeredDeviceId: string;
  attemptedDeviceId: string;
}

export interface AuthResult {
  success: boolean;
  error?: string;
  deviceLockViolation?: DeviceLockViolation;
}

interface RegisterInput {
  fullName: string;
  phone: string;
  parentPhone?: string;
  password: string;
  track: TrackId;
  subStage: string;
  branch?: string;
  department?: string;
}

interface PlatformContextValue {
  db: PlatformDatabase;
  currentUser: UserProfile | null;
  activeAppMode: ActiveAppMode;
  isPreviewMode: boolean;
  isFirebaseLive: boolean;
  authAccessToken: string | null;
  refreshFromFirestore: () => Promise<void>;
  currentDeviceId: string;
  deviceLockViolation: DeviceLockViolation | null;
  clearDeviceLockViolation: () => void;
  rotateSimulatedDeviceId: () => string;

  // Auth
  login: (phone: string, password: string, overrideDeviceId?: string) => Promise<AuthResult>;
  registerStudent: (input: RegisterInput) => Promise<AuthResult>;
  logout: () => void;
  updateMyParentPhone: (parentPhone: string) => { success: boolean; error?: string };
  updateStudentParentPhone: (studentId: string, parentPhone: string) => { success: boolean; error?: string };

  // Student Actions
  redeemCode: (codeInput: string) => Promise<{ success: boolean; message: string; courseTitle?: string }>;
  markLessonWatched: (lessonId: string) => void;
  toggleRecordedLectureWatched: (lectureId: string) => void;
  saveQuizAttempt: (attempt: QuizAttempt) => void;
  recordStudentAttendance: (input: {
    studentId?: string;
    source: AttendanceSource;
    sessionKey: string;
    title: string;
  }) => void;

  // Recorded Lectures, External Live Link, Ministerial Bank & Highlights (Firestore Synced)
  addRecordedLecture: (input: {
    subjectId: TrackId;
    chapter: string;
    title: string;
    description: string;
    videoUrl: string;
    durationLabel?: string;
    isFreePreview?: boolean;
  }) => RecordedLecture;
  deleteRecordedLecture: (lectureId: string) => void;
  addDrawingVideo: (input: {
    title: string;
    subjectId: 'general' | TrackId;
    notes: string;
    videoUrl: string;
    durationLabel?: string;
  }) => DrawingVideo;
  updateDrawingVideo: (
    videoId: string,
    updates: {
      title: string;
      subjectId: 'general' | TrackId;
      notes: string;
      videoUrl: string;
      durationLabel?: string;
    }
  ) => void;
  deleteDrawingVideo: (videoId: string) => void;
  addVoiceNote: (input: {
    title?: string;
    subjectId: 'general' | TrackId;
    isPublicForAll: boolean;
    audioDataUrl: string;
    mimeType: string;
    durationSeconds: number;
    sizeBytes: number;
  }) => Promise<{ success: boolean; voiceNote?: VoiceNote; error?: string }>;
  deleteVoiceNote: (noteId: string) => void;
  updateExternalBroadcast: (
    updates: Partial<Omit<ExternalBroadcastSettings, 'updatedAt'>>
  ) => Promise<boolean>;
  updateExamAndDailyTip: (updates: {
    examTargetDate?: string;
    examCountdownTitle?: string;
    dailyTipText?: string;
  }) => Promise<boolean>;
  addMinisterialQuestion: (input: {
    subjectId: TrackId;
    yearTerm: string;
    questionText: string;
    modelAnswer: string;
    isCandidate?: boolean;
  }) => MinisterialQuestion;
  deleteMinisterialQuestion: (questionId: string) => void;

  // Admin Management & Sub-Admins (Moderators) Actions
  isSuperAdmin: boolean;
  canDelete: boolean;
  hasPermission: (permission: AdminPermissionKey) => boolean;
  verifyTeacherPin: (pin: string, requireSuperAdmin?: boolean) => Promise<boolean>;
  getTrackName: (trackId: TrackId) => string;
  addModerator: (input: {
    fullName: string;
    adminRoleTitle: string;
    loginIdentifier: string;
    password: string;
    permissions: AdminPermissionKey[];
  }) => { success: boolean; error?: string; moderator?: UserProfile };
  updateModerator: (
    moderatorId: string,
    updates: {
      fullName?: string;
      adminRoleTitle?: string;
      loginIdentifier?: string;
      password?: string;
      permissions?: AdminPermissionKey[];
    }
  ) => { success: boolean; error?: string };
  toggleModeratorActive: (moderatorId: string) => void;
  deleteModerator: (moderatorId: string) => void;

  // Dynamic Stages, Classes, Branches & Subjects Management
  addTrack: (input: {
    label: string;
    shortLabel?: string;
    description?: string;
    subStages: string[];
    branches?: string[];
    departments?: string[];
    subjects?: string[];
    specializationLabel?: string;
  }) => TrackOption;
  updateTrack: (trackId: TrackId, updates: Partial<Omit<TrackOption, 'id'>>) => void;
  deleteTrack: (trackId: TrackId) => void;

  generateCodes: (input: {
    scope?: ActivationCodeScope;
    subjectId?: TrackId;
    courseId?: string;
    lessonId?: string;
    count: number;
    priceIqd: number;
  }) => ActivationCode[];
  deleteActivationCode: (codeId: string) => void;

  toggleStudentActive: (studentId: string) => void;
  resetStudentDevice: (studentId: string) => void;
  updateStudentProfile: (
    studentId: string,
    updates: {
      fullName?: string;
      phone?: string;
      track?: TrackId;
      subStage?: string;
      branch?: string;
      department?: string;
    }
  ) => { success: boolean; error?: string };
  deleteStudent: (studentId: string) => void;

  addNewCourse: (input: {
    title: string;
    subtitle: string;
    track: TrackId;
    subStage: string;
    branch?: string;
    subject?: string;
    description: string;
    totalHours: string;
    priceIqd: number;
    coverImage?: string;
  }) => Course;
  updateCourse: (
    courseId: string,
    updates: Partial<
      Pick<
        Course,
        'title' | 'subtitle' | 'track' | 'subStage' | 'branch' | 'subject' | 'description' | 'totalHours' | 'priceIqd'
      >
    >
  ) => void;
  deleteCourse: (courseId: string) => void;

  addLessonToCourse: (
    courseId: string,
    input: { title: string; duration: string; videoUrl: string; description: string; priceIqd: number }
  ) => void;
  updateLessonInCourse: (
    courseId: string,
    lessonId: string,
    updates: {
      title?: string;
      duration?: string;
      videoUrl?: string;
      description?: string;
      priceIqd?: number;
    }
  ) => void;
  deleteLessonFromCourse: (courseId: string, lessonId: string) => void;

  addPdfToCourse: (
    courseId: string,
    input: { title: string; fileUrl: string; pageCount: number }
  ) => void;
  updatePdfInCourse: (
    courseId: string,
    noteId: string,
    updates: { title?: string; fileUrl?: string; pageCount?: number }
  ) => void;
  deletePdfFromCourse: (courseId: string, noteId: string) => void;
  addQuizToCourse: (
    courseId: string,
    input: {
      title: string;
      timeLimitMinutes: number;
      questions: Omit<QuizQuestion, 'id'>[];
    }
  ) => Quiz;
  updateQuizInCourse: (
    courseId: string,
    quizId: string,
    updates: {
      title?: string;
      timeLimitMinutes?: number;
      questions?: Omit<QuizQuestion, 'id'>[];
    }
  ) => void;
  deleteQuizFromCourse: (courseId: string, quizId: string) => void;

  createAssignment: (input: {
    title: string;
    details: string;
    audience: AssignmentAudience;
    track?: TrackId;
    subStage?: string;
    branch?: string;
    subject?: string;
    courseId?: string;
    dueDate: string;
    priority: AssignmentPriority;
  }) => DailyAssignment;
  updateAssignment: (
    assignmentId: string,
    input: {
      title: string;
      details: string;
      audience: AssignmentAudience;
      track?: TrackId;
      subStage?: string;
      branch?: string;
      subject?: string;
      courseId?: string;
      dueDate: string;
      priority: AssignmentPriority;
    }
  ) => void;
  deleteAssignment: (assignmentId: string) => void;
  toggleAssignmentCompleted: (assignmentId: string) => void;
  markAssignmentNotificationsRead: (assignmentIds: string[]) => void;

  // Live Quiz Chat Room Actions
  liveQuizRoom: LiveQuizRoomSession;
  startLiveQuizRoom: (input: {
    title: string;
    audience: AssignmentAudience;
    track?: TrackId;
    subStage?: string;
    branch?: string;
    subject?: string;
    courseId?: string;
    durationMinutes: number;
    defaultQuestionSeconds: number;
  }) => void;
  sendLiveQuizQuestion: (input: {
    question: string;
    options: string[];
    correctIndex: number;
    durationSeconds: number;
  }) => void;
  submitLiveQuizAnswer: (questionId: string, selectedIndex: number) => void;
  endLiveQuizRoom: () => void;
  resetLiveQuizRoom: () => void;
  markLiveQuizResultsRead: (resultIds: string[]) => void;

  // Weekly Live Schedule Actions
  addWeeklySlot: (input: {
    dayOfWeek: ArabicWeekday;
    timeLabel: string;
    track: TrackId;
    subStage: string;
    branch?: string;
    subject: string;
    note?: string;
  }) => WeeklyLiveSlot;
  updateWeeklySlot: (
    slotId: string,
    updates: Partial<Omit<WeeklyLiveSlot, 'id' | 'createdAt'>>
  ) => void;
  deleteWeeklySlot: (slotId: string) => void;

  // Breaking Announcement Banner Actions
  updateBreakingAnnouncement: (
    updates: Partial<Omit<BreakingAnnouncement, 'id' | 'updatedAt'>>
  ) => void;
  toggleBreakingAnnouncement: () => void;

  // Monthly Payments & Subscriptions Actions
  updatePaymentSettings: (updates: Partial<PaymentSettings>) => void;
  updateStudentDueDate: (studentId: string, newDueDate: string) => void;
  renewStudentSubscription: (studentId: string, customDueDate?: string) => string;
  submitRenewalRequest: (input: {
    receiptImageDataUrl: string;
    receiptFileName?: string;
    note?: string;
  }) => RenewalRequest | null;
  approveRenewalRequest: (requestId: string, customDueDate?: string) => void;
  rejectRenewalRequest: (requestId: string) => void;

  // Printed Booklets & Predictions Store Actions
  addStoreItem: (input: {
    title: string;
    subject: string;
    track: TrackId;
    subStage: string;
    branch?: string;
    category: StoreItemCategory;
    description: string;
    priceIqd: number;
    coverImage?: string;
    pagesInfo?: string;
    inStock?: boolean;
  }) => StoreItem;
  updateStoreItem: (
    itemId: string,
    updates: Partial<
      Omit<StoreItem, 'id' | 'createdAt'>
    >
  ) => void;
  deleteStoreItem: (itemId: string) => void;
  updateStoreDeliverySettings: (updates: Partial<StoreDeliverySettings>) => void;
  createStoreOrder: (input: {
    itemId: string;
    studentName: string;
    phone: string;
    governorate: string;
    address: string;
    quantity: number;
  }) => StoreOrder | null;
  updateStoreOrderStatus: (orderId: string, status: StoreOrderStatus) => void;
  deleteStoreOrder: (orderId: string) => void;

  // Platform Settings (Dynamic WhatsApp Support Number)
  updateSupportWhatsappNumber: (phone: string) => Promise<{ success: boolean; error?: string }>;

  // Teacher CV, Complaints & Inquiries Actions
  updateTeacherCV: (cv: Omit<TeacherCV, 'updatedAt'>) => void;
  submitComplaint: (input: {
    category: ComplaintCategory;
    details: string;
    isPrivateToAdmin: boolean;
  }) => StudentComplaint | null;
  replyToComplaint: (complaintId: string, replyText: string, markResolved?: boolean) => void;
  updateComplaintStatus: (complaintId: string, status: ComplaintStatus) => void;
  deleteComplaint: (complaintId: string) => void;
  markComplaintRepliesRead: (complaintIds: string[]) => void;
  submitInquiry: (input: { title: string; details: string }) => StudentInquiry | null;
  replyToInquiry: (inquiryId: string, replyText: string) => void;
  deleteInquiry: (inquiryId: string) => void;
  markInquiryRepliesRead: (inquiryIds: string[]) => void;

  // Student Objections Room Actions
  submitObjection: (input: {
    category: ObjectionCategory;
    title: string;
    details: string;
  }) => StudentObjection | null;
  reviewObjection: (
    objectionId: string,
    updates: { status: ObjectionStatus; adminReply?: string }
  ) => void;
  deleteObjection: (objectionId: string) => void;
  markObjectionRepliesRead: (objectionIds: string[]) => void;

  resetDemoPlatform: () => void;
}

const SESSION_USER_KEY = 'ansam_academy_current_user_id_v1';

const PlatformContext = createContext<PlatformContextValue | null>(null);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<PlatformDatabase>(() => loadDatabase());
  const [liveQuizRoom, setLiveQuizRoom] = useState<LiveQuizRoomSession>(() =>
    createIdleLiveQuizRoom()
  );
  const [currentDeviceId, setCurrentDeviceId] = useState<string>(() => getCurrentDeviceId());
  const [activeAppMode, setActiveAppMode] = useState<ActiveAppMode>(() =>
    resolveActiveAppModeFromLocation()
  );
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(SESSION_USER_KEY);
  });
  // Keep Firebase ID token / Admin token strictly in JS memory (never written to localStorage)
  const [authAccessToken, setAuthAccessToken] = useState<string | null>(null);
  const [firebaseAuthUid, setFirebaseAuthUid] = useState<string | null>(null);
  const [deviceLockViolation, setDeviceLockViolation] = useState<DeviceLockViolation | null>(null);
  const isFirebaseLive = isFirebaseLiveConfigured();

  // Keep Firebase Auth state & ID token synchronized in memory
  useEffect(() => {
    if (!isFirebaseLive) return;
    const unsub = subscribeToFirebaseAuth((fbUser) => {
      if (fbUser) {
        setFirebaseAuthUid(fbUser.uid);
        void fbUser
          .getIdToken()
          .then((token) => {
            if (token) setAuthAccessToken(token);
          })
          .catch(() => {});
      } else {
        setFirebaseAuthUid(null);
      }
    });
    return () => unsub();
  }, [isFirebaseLive]);

  const refreshFromFirestore = useCallback(
    async (overrideRole?: 'admin' | 'student') => {
      const activeAuthUid = firebaseAuth.currentUser?.uid || null;
      if (!isFirebaseLiveConfigured() || !activeAuthUid) return;
      try {
        const matchedUser = db.users.find((u) => u.id === (activeAuthUid || currentUserId));
        const isMatchedAdmin = Boolean(
          matchedUser && (matchedUser.role === 'admin' || matchedUser.isSuperAdmin)
        );
        const resolvedRole: 'admin' | 'student' =
          overrideRole ?? (activeAppMode === 'admin' || isMatchedAdmin ? 'admin' : 'student');

        const snapshot = await fetchPlatformSnapshotFromFirestore({
          role: resolvedRole,
          userId: activeAuthUid,
        });
        if (!snapshot) return;
        setDb((prev) => ({
          ...prev,
          users: snapshot.users && snapshot.users.length > 0 ? snapshot.users : prev.users,
          courses: snapshot.courses && snapshot.courses.length > 0 ? snapshot.courses : prev.courses,
          recordedLectures:
            snapshot.recordedLectures !== undefined
              ? snapshot.recordedLectures
              : prev.recordedLectures,
          ministerialQuestions:
            snapshot.ministerialQuestions && snapshot.ministerialQuestions.length > 0
              ? snapshot.ministerialQuestions
              : prev.ministerialQuestions,
          quizAttempts:
            snapshot.quizAttempts && snapshot.quizAttempts.length > 0
              ? snapshot.quizAttempts
              : prev.quizAttempts,
          storeOrders: snapshot.storeOrders ?? prev.storeOrders,
          attendanceRecords: snapshot.attendanceRecords ?? prev.attendanceRecords,
          tracks: snapshot.tracks && snapshot.tracks.length > 0 ? snapshot.tracks : prev.tracks,
          storeItems:
            snapshot.storeItems && snapshot.storeItems.length > 0
              ? snapshot.storeItems
              : prev.storeItems,
          supportWhatsappNumber: snapshot.supportWhatsappNumber || prev.supportWhatsappNumber,
          externalBroadcast: snapshot.externalBroadcast ?? prev.externalBroadcast,
          examTargetDate: snapshot.examTargetDate ?? prev.examTargetDate,
          examCountdownTitle: snapshot.examCountdownTitle ?? prev.examCountdownTitle,
          dailyTipText: snapshot.dailyTipText ?? prev.dailyTipText,
          dailyTipUpdatedAt: snapshot.dailyTipUpdatedAt ?? prev.dailyTipUpdatedAt,
          weeklySchedule:
            snapshot.weeklySchedule && snapshot.weeklySchedule.length > 0
              ? snapshot.weeklySchedule
              : prev.weeklySchedule,
          assignments:
            snapshot.assignments && snapshot.assignments.length > 0
              ? snapshot.assignments
              : prev.assignments,
          activationCodes:
            snapshot.activationCodes && snapshot.activationCodes.length > 0
              ? snapshot.activationCodes
              : prev.activationCodes,
          complaints:
            snapshot.complaints && snapshot.complaints.length > 0
              ? snapshot.complaints
              : prev.complaints,
          inquiries:
            snapshot.inquiries && snapshot.inquiries.length > 0
              ? snapshot.inquiries
              : prev.inquiries,
          objections:
            snapshot.objections !== undefined ? snapshot.objections : prev.objections,
        }));
      } catch {
        // Keep cached/local state if Firestore network call fails
      }
    },
    [activeAppMode, currentUserId, db.users, firebaseAuthUid]
  );

  const activeUserRoleKey = useMemo<'admin' | 'student' | null>(() => {
    if (!currentUserId) return null;
    if (activeAppMode === 'admin') return 'admin';
    const found = db.users.find((u) => u.id === currentUserId);
    if (!found) return 'student';
    return found.role === 'admin' || Boolean(found.isSuperAdmin) ? 'admin' : 'student';
  }, [db.users, currentUserId, activeAppMode]);

  // Primitive boolean gating realtime `drawing_videos` access to admins & subscribed students
  const canReadDrawingVideos = useMemo<boolean>(() => {
    if (!currentUserId) return false;
    if (activeUserRoleKey === 'admin') return true;
    const found = db.users.find((u) => u.id === currentUserId);
    if (!found || !found.isActive) return false;
    return Boolean(
      (found.unlockedSubjectIds?.length ?? 0) > 0 ||
        found.enrolledCourseIds.length > 0 ||
        (found.unlockedLessonIds?.length ?? 0) > 0 ||
        (found.lastRedeemedCode && found.lastRedeemedCode.trim().length > 0)
    );
  }, [db.users, currentUserId, activeUserRoleKey]);

  useEffect(() => {
    if (!isFirebaseLive || !firebaseAuthUid || !canReadDrawingVideos) return;
    const unsub = subscribeToDrawingVideosRealtime((drawingVideos) => {
      setDb((prev) => ({ ...prev, drawingVideos }));
    });
    return () => {
      unsub();
    };
  }, [isFirebaseLive, firebaseAuthUid, canReadDrawingVideos]);

  // Realtime `voice_notes` listener: admins & subscribed students read all; unsubscribed students read public general notes only
  useEffect(() => {
    if (!isFirebaseLive || !firebaseAuthUid || !currentUserId) return;
    const unsub = subscribeToVoiceNotesRealtime(canReadDrawingVideos, (voiceNotes) => {
      setDb((prev) => ({ ...prev, voiceNotes }));
    });
    return () => {
      unsub();
    };
  }, [isFirebaseLive, firebaseAuthUid, currentUserId, canReadDrawingVideos]);

  // Real-time Cloud Firestore listeners (onSnapshot) — depends ONLY on primitive keys
  // (prevents tearing down & re-subscribing all listeners on every user/state mutation)
  useEffect(() => {
    if (!isFirebaseLive || !firebaseAuthUid || !currentUserId || !activeUserRoleKey) return;

    // Coalesce rapid initial onSnapshot bursts into a single React state update (40ms batch window)
    let pendingPatches: Array<(prev: PlatformDatabase) => PlatformDatabase> = [];
    let flushTimer: number | null = null;

    const enqueueDbPatch = (patcher: (prev: PlatformDatabase) => PlatformDatabase) => {
      pendingPatches.push(patcher);
      if (flushTimer !== null) return;
      flushTimer = window.setTimeout(() => {
        flushTimer = null;
        const batch = pendingPatches;
        pendingPatches = [];
        if (batch.length === 0) return;
        setDb((prev) => {
          let next = prev;
          for (let i = 0; i < batch.length; i += 1) {
            next = batch[i](next);
          }
          return next;
        });
      }, 40);
    };

    const unsubscribe = subscribeToPlatformRealtime({
      authUid: firebaseAuthUid,
      role: activeUserRoleKey,
      callbacks: {
        onTracks: (tracks) => {
          enqueueDbPatch((prev) => ({ ...prev, tracks }));
        },
        onCourses: (courses) => {
          enqueueDbPatch((prev) => ({ ...prev, courses }));
        },
        onRecordedLectures: (recordedLectures) => {
          enqueueDbPatch((prev) => ({ ...prev, recordedLectures }));
        },
        onMinisterialQuestions: (ministerialQuestions) => {
          enqueueDbPatch((prev) => ({ ...prev, ministerialQuestions }));
        },
        onQuizAttempts: (quizAttempts) => {
          enqueueDbPatch((prev) => ({ ...prev, quizAttempts }));
        },
        onStoreItems: (storeItems) => {
          enqueueDbPatch((prev) => ({ ...prev, storeItems }));
        },
        onPlatformSettings: (settings) => {
          enqueueDbPatch((prev) => ({
            ...prev,
            supportWhatsappNumber: settings.supportWhatsappNumber ?? prev.supportWhatsappNumber,
            externalBroadcast: settings.externalBroadcast ?? prev.externalBroadcast,
            examTargetDate: settings.examTargetDate ?? prev.examTargetDate,
            examCountdownTitle: settings.examCountdownTitle ?? prev.examCountdownTitle,
            dailyTipText: settings.dailyTipText ?? prev.dailyTipText,
            dailyTipUpdatedAt: settings.dailyTipUpdatedAt ?? prev.dailyTipUpdatedAt,
          }));
        },
        onSupportWhatsappNumber: (supportWhatsappNumber) => {
          enqueueDbPatch((prev) => ({ ...prev, supportWhatsappNumber }));
        },
        onWeeklySchedule: (weeklySchedule) => {
          enqueueDbPatch((prev) => ({ ...prev, weeklySchedule }));
        },
        onAssignments: (assignments) => {
          enqueueDbPatch((prev) => ({ ...prev, assignments }));
        },
        onActivationCodes: (activationCodes) => {
          enqueueDbPatch((prev) => ({ ...prev, activationCodes }));
        },
        onComplaints: (complaints) => {
          enqueueDbPatch((prev) => ({ ...prev, complaints }));
        },
        onInquiries: (inquiries) => {
          enqueueDbPatch((prev) => ({ ...prev, inquiries }));
        },
        onObjections: (objections) => {
          enqueueDbPatch((prev) => ({ ...prev, objections }));
        },
        onUsers: (users) => {
          enqueueDbPatch((prev) => ({ ...prev, users }));
        },
        onCurrentUserProfile: (profile) => {
          enqueueDbPatch((prev) => {
            const exists = prev.users.some((u) => u.id === profile.id);
            return {
              ...prev,
              users: exists
                ? prev.users.map((u) => (u.id === profile.id ? { ...u, ...profile } : u))
                : [profile, ...prev.users],
            };
          });
        },
        onStoreOrders: (storeOrders) => {
          enqueueDbPatch((prev) => ({ ...prev, storeOrders }));
        },
        onAttendanceRecords: (attendanceRecords) => {
          enqueueDbPatch((prev) => ({ ...prev, attendanceRecords }));
        },
        onLiveQuizRoom: (room) => {
          setLiveQuizRoom(room);
        },
      },
    });

    return () => {
      if (flushTimer !== null) {
        window.clearTimeout(flushTimer);
        flushTimer = null;
      }
      pendingPatches = [];
      unsubscribe();
    };
  }, [isFirebaseLive, firebaseAuthUid, currentUserId, activeUserRoleKey]);

  // Debounced localStorage persistence (prevents blocking the main thread on rapid updates)
  const latestDbRef = useRef(db);
  latestDbRef.current = db;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveDatabase(latestDbRef.current);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [db]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const flushNow = () => {
      saveDatabase(latestDbRef.current);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };
    window.addEventListener('pagehide', flushNow);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (currentUserId) {
      window.localStorage.setItem(SESSION_USER_KEY, currentUserId);
    } else {
      window.localStorage.removeItem(SESSION_USER_KEY);
    }
  }, [currentUserId]);

  const currentUser = useMemo(() => {
    const found = db.users.find((u) => u.id === currentUserId) ?? null;
    if (!found) return null;
    const isAdminAccount = found.role === 'admin' || Boolean(found.isSuperAdmin);
    // Strict student-only APK build never exposes admin accounts
    if (IS_STRICT_STUDENT_BUILD && isAdminAccount) return null;
    // Dedicated /admin portal does not show student sessions
    if (activeAppMode === 'admin' && !isAdminAccount) return null;
    if (isAdminAccount && !found.isActive) return null;
    return found;
  }, [db.users, currentUserId, activeAppMode]);

  const isSuperAdmin = useMemo(() => isSuperAdminUser(currentUser), [currentUser]);
  const canDelete = useMemo(() => canAdminDelete(currentUser), [currentUser]);
  const hasPermission = useCallback(
    (permission: AdminPermissionKey) => hasAdminPermission(currentUser, permission),
    [currentUser]
  );

  // Sync dedicated admin route (/admin or #/admin) dynamically on navigation
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncRouteMode = () => {
      const nextMode = resolveActiveAppModeFromLocation();
      setActiveAppMode(nextMode);
      setDeviceLockViolation(null);
    };
    window.addEventListener('hashchange', syncRouteMode);
    window.addEventListener('popstate', syncRouteMode);
    return () => {
      window.removeEventListener('hashchange', syncRouteMode);
      window.removeEventListener('popstate', syncRouteMode);
    };
  }, []);

  // Keep current student registered inside Live Quiz Chat Room in Firestore when active
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'student' || liveQuizRoom.status !== 'active') return;
    if (!isLiveQuizRoomForStudent(liveQuizRoom, currentUser)) return;
    setLiveQuizRoom((prev) => {
      if (prev.status !== 'active') return prev;
      if (prev.participants.some((p) => p.id === currentUser.id)) return prev;
      const nextRoom: LiveQuizRoomSession = {
        ...prev,
        participants: [
          {
            id: currentUser.id,
            name: currentUser.fullName,
            phone: currentUser.phone,
            joinedAt: formatCurrentTimeHHMM(),
            isSimulated: false,
          },
          ...prev.participants,
        ],
      };
      if (isFirebaseLiveConfigured()) {
        void syncLiveQuizRoomToFirestore(nextRoom);
      }
      return nextRoom;
    });
  }, [currentUser, liveQuizRoom.status, liveQuizRoom.id]);

  const clearDeviceLockViolation = () => setDeviceLockViolation(null);

  const rotateSimulatedDeviceId = () => {
    const next = simulateNewDeviceId();
    setCurrentDeviceId(next);
    return next;
  };

  const login = async (
    rawIdentifier: string,
    password: string,
    overrideDeviceId?: string
  ): Promise<AuthResult> => {
    const cleanInput = rawIdentifier.trim();
    if (!cleanInput) {
      return {
        success: false,
        error:
          activeAppMode === 'admin'
            ? 'يرجى إدخال رقم الهاتف أو اسم المستخدم.'
            : 'يرجى إدخال رقم الهاتف العراقي.',
      };
    }
    if (!password.trim()) {
      return { success: false, error: 'يرجى إدخال كلمة المرور.' };
    }

    const activeDevice = overrideDeviceId || currentDeviceId;

    // Helper to activate a verified admin/super-admin user and open AdminDashboardShell directly
    const activateAdminSession = (adminUser: UserProfile, token?: string | null): AuthResult => {
      if (IS_STRICT_STUDENT_BUILD) {
        return {
          success: false,
          error: 'هذا التطبيق مخصص لحسابات الطلبة فقط.',
        };
      }
      const normalizedAdmin: UserProfile = {
        ...adminUser,
        role: 'admin',
      };
      setAuthAccessToken(token ?? null);
      setDb((prev) => {
        const exists = prev.users.some((u) => u.id === normalizedAdmin.id);
        return {
          ...prev,
          users: exists
            ? prev.users.map((u) => (u.id === normalizedAdmin.id ? { ...u, ...normalizedAdmin } : u))
            : [normalizedAdmin, ...prev.users],
        };
      });
      setDeviceLockViolation(null);
      setActiveAppMode('admin');
      setCurrentUserId(normalizedAdmin.id);
      if (isFirebaseLiveConfigured()) {
        void refreshFromFirestore('admin');
      }
      return { success: true };
    };

    // 1) Optional Server-Verified Super Admin Login (only when a backend API is explicitly enabled)
    if (USE_BACKEND_API && activeAppMode === 'admin' && !IS_STRICT_STUDENT_BUILD) {
      const serverAdminRes = await signInSuperAdminViaServer({
        identifier: cleanInput,
        password: password.trim(),
      });
      if (serverAdminRes.success && serverAdminRes.user) {
        return activateAdminSession(serverAdminRes.user, serverAdminRes.accessToken);
      }
    }

    // 2) Direct Firebase Client SDK Authentication & Cloud Firestore Hydration (Primary path on GitHub Pages)
    if (USE_FIREBASE_CLIENT_DIRECT && isFirebaseLiveConfigured()) {
      let normalizedIdentifier = cleanInput;
      if (activeAppMode === 'student' && !cleanInput.includes('@')) {
        const phoneCheck = validateIraqiPhone(cleanInput);
        if (!phoneCheck.valid) {
          return { success: false, error: phoneCheck.error };
        }
        normalizedIdentifier = phoneCheck.normalized;
      }

      const fbResult = await signInWithPhonePassword({
        identifier: normalizedIdentifier,
        password: password.trim(),
        mode: activeAppMode,
        strictStudentOnly: IS_STRICT_STUDENT_BUILD,
        deviceId: activeDevice,
      });

      if (!fbResult.success || !fbResult.user) {
        if (fbResult.deviceLockViolation) {
          setDeviceLockViolation(fbResult.deviceLockViolation);
        }
        return {
          success: false,
          error: fbResult.error || 'رقم الهاتف أو كلمة المرور غير صحيحة.',
          deviceLockViolation: fbResult.deviceLockViolation,
        };
      }

      const authenticatedUser = fbResult.user;
      if (authenticatedUser.role === 'admin' || authenticatedUser.isSuperAdmin) {
        return activateAdminSession(authenticatedUser, fbResult.accessToken);
      }

      setAuthAccessToken(fbResult.accessToken ?? null);
      setDb((prev) => {
        const exists = prev.users.some((u) => u.id === authenticatedUser.id);
        return {
          ...prev,
          users: exists
            ? prev.users.map((u) => (u.id === authenticatedUser.id ? authenticatedUser : u))
            : [authenticatedUser, ...prev.users],
        };
      });
      setDeviceLockViolation(null);
      setCurrentUserId(authenticatedUser.id);
      void refreshFromFirestore();
      return { success: true };
    }

    // 3) Interactive local fallback when Firebase is disabled
    let found: UserProfile | undefined;

    if (activeAppMode === 'admin') {
      const normalizedDigits = cleanInput.replace(/\D/g, '');
      const normalizedLower = cleanInput.toLowerCase();
      found = db.users.find(
        (u) =>
          u.role === 'admin' &&
          !isSuperAdminUser(u) &&
          ((u.username && u.username.toLowerCase() === normalizedLower) ||
            u.phone === cleanInput ||
            (normalizedDigits.length >= 9 && u.phone === normalizedDigits))
      );
      if (!found || !found.password || found.password !== password.trim()) {
        return {
          success: false,
          error: 'بيانات الدخول غير صحيحة. تحققي من اسم المستخدم/الهاتف وكلمة المرور.',
        };
      }
    } else {
      const phoneCheck = validateIraqiPhone(cleanInput);
      if (!phoneCheck.valid) {
        return { success: false, error: phoneCheck.error };
      }
      found = db.users.find((u) => u.phone === phoneCheck.normalized);
      if (!found || !found.password || found.password !== password.trim()) {
        return { success: false, error: 'رقم الهاتف أو كلمة المرور غير صحيحة.' };
      }
    }

    if (IS_STRICT_STUDENT_BUILD && found.role !== 'student') {
      return {
        success: false,
        error: 'هذا التطبيق مخصص لحسابات الطلبة فقط.',
      };
    }

    if (activeAppMode === 'admin' && found.role !== 'admin') {
      return {
        success: false,
        error: 'هذه البوابة مخصصة لإدارة المنصة والمشرفين المعتمدين فقط.',
      };
    }

    if (!found.isActive) {
      return {
        success: false,
        error:
          found.role === 'admin'
            ? 'تم إيقاف حساب المشرف مؤقتاً من قبل السوبر أدمن (الأستاذة أنسام الشريفي).'
            : 'تم تعليق هذا الحساب مؤقتاً من قبل الإدارة. يرجى التواصل مع الأستاذة أنسام الشريفي.',
      };
    }

    if (found.role === 'admin' || found.isSuperAdmin) {
      return activateAdminSession(found, null);
    }

    if (found.role === 'student') {
      if (found.deviceId && found.deviceId !== activeDevice) {
        const violation: DeviceLockViolation = {
          studentId: found.id,
          studentName: found.fullName,
          phone: found.phone,
          registeredDeviceId: found.deviceId,
          attemptedDeviceId: activeDevice,
        };
        setDeviceLockViolation(violation);
        return {
          success: false,
          error: 'هذا الحساب مرتبط بجهاز آخر، يرجى التواصل مع الأستاذة لفك الارتباط',
          deviceLockViolation: violation,
        };
      }

      // Bind device on first login or after admin reset
      if (!found.deviceId) {
        setDb((prev) => ({
          ...prev,
          users: prev.users.map((u) =>
            u.id === found.id
              ? { ...u, deviceId: activeDevice, lastLoginAt: `اليوم ${formatCurrentTimeHHMM()}` }
              : u
          ),
        }));
      }
    }

    setDeviceLockViolation(null);
    setCurrentUserId(found.id);
    return { success: true };
  };

  const registerStudent = async (input: RegisterInput): Promise<AuthResult> => {
    if (input.fullName.trim().length < 4) {
      return { success: false, error: 'يرجى إدخال الاسم الثلاثي الكامل.' };
    }
    const phoneCheck = validateIraqiPhone(input.phone);
    if (!phoneCheck.valid) {
      return { success: false, error: phoneCheck.error };
    }
    if (input.password.length < 6) {
      return { success: false, error: 'يجب أن تتكون كلمة المرور من 6 أحرف أو أرقام على الأقل.' };
    }

    let normalizedParentPhone: string | undefined;
    if (input.parentPhone && input.parentPhone.trim()) {
      const parentCheck = validateIraqiPhone(input.parentPhone);
      if (!parentCheck.valid) {
        return {
          success: false,
          error: 'رقم هاتف ولي الأمر غير صحيح. يرجى إدخال رقم عراقي يبدأ بـ 07 (11 رقماً) أو تركه فارغاً.',
        };
      }
      normalizedParentPhone = parentCheck.normalized;
    }

    const newUser: UserProfile = {
      id: `stu-${Date.now()}`,
      fullName: input.fullName.trim(),
      phone: phoneCheck.normalized,
      parentPhone: normalizedParentPhone,
      password: isFirebaseLiveConfigured() ? '' : input.password,
      role: 'student',
      track: input.track,
      subStage: input.subStage,
      branch: input.branch || undefined,
      department: input.department || undefined,
      deviceId: currentDeviceId,
      isActive: true,
      enrolledCourseIds: [],
      unlockedLessonIds: [],
      subscriptionDueDate: getRelativeDateISO(30),
      createdAt: new Date().toISOString().slice(0, 10),
      lastLoginAt: `اليوم ${formatCurrentTimeHHMM()}`,
    };

    if (isFirebaseLiveConfigured()) {
      const fbReg = await registerStudentInFirebase({
        user: newUser,
        password: input.password,
      });
      if (!fbReg.success || !fbReg.user) {
        return { success: false, error: fbReg.error || 'تعذر تسجيل الطالب في Firebase.' };
      }
      setAuthAccessToken(fbReg.accessToken ?? null);
      setDb((prev) => ({
        ...prev,
        users: [fbReg.user!, ...prev.users.filter((u) => u.id !== fbReg.user!.id)],
      }));
      setDeviceLockViolation(null);
      setCurrentUserId(fbReg.user.id);
      void refreshFromFirestore(
        fbReg.user.role === 'admin' || fbReg.user.isSuperAdmin ? 'admin' : 'student'
      );
      return { success: true };
    }

    const duplicate = db.users.some((u) => u.phone === phoneCheck.normalized);
    if (duplicate) {
      return { success: false, error: 'رقم الهاتف مسجّل مسبقاً في المنصة. يمكنك تسجيل الدخول مباشرة.' };
    }

    setDb((prev) => ({
      ...prev,
      users: [newUser, ...prev.users],
    }));
    setDeviceLockViolation(null);
    setCurrentUserId(newUser.id);
    return { success: true };
  };

  const updateStudentParentPhone = (
    studentId: string,
    rawPhone: string
  ): { success: boolean; error?: string } => {
    const trimmed = rawPhone.trim();
    if (!trimmed) {
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => {
          if (u.id !== studentId) return u;
          const updated = { ...u, parentPhone: undefined };
          if (isFirebaseLiveConfigured()) {
            void syncUserProfileToFirestore(updated);
          }
          return updated;
        }),
      }));
      return { success: true };
    }
    const check = validateIraqiPhone(trimmed);
    if (!check.valid) {
      return {
        success: false,
        error: 'يرجى إدخال رقم واتساب عراقي صحيح لولي الأمر يبدأ بـ 07 ويتكون من 11 رقماً.',
      };
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== studentId) return u;
        const updated = { ...u, parentPhone: check.normalized };
        if (isFirebaseLiveConfigured()) {
          void syncUserProfileToFirestore(updated);
        }
        return updated;
      }),
    }));
    return { success: true };
  };

  const updateMyParentPhone = (rawPhone: string): { success: boolean; error?: string } => {
    if (!currentUser) return { success: false, error: 'يرجى تسجيل الدخول أولاً.' };
    return updateStudentParentPhone(currentUser.id, rawPhone);
  };

  const logout = () => {
    setAuthAccessToken(null);
    setCurrentUserId(null);
    setActiveAppMode(resolveActiveAppModeFromLocation());
    if (isFirebaseLiveConfigured()) {
      void signOutFromFirebase();
    }
  };

  const redeemCode = async (
    codeInput: string
  ): Promise<{ success: boolean; message: string; courseTitle?: string }> => {
    if (!currentUser || currentUser.role !== 'student') {
      return { success: false, message: 'يرجى تسجيل الدخول بحساب طالبة لتفعيل الكود.' };
    }
    const normalized = codeInput.trim().toUpperCase();
    if (!normalized) {
      return { success: false, message: 'يرجى إدخال كود التفعيل المطبوع على البطاقة.' };
    }

    // Primary Cloud Firestore verification & atomic redemption
    if (isFirebaseLiveConfigured() && firebaseAuth.currentUser) {
      const fbRes = await redeemActivationCodeInFirestore({
        rawCode: normalized,
        student: currentUser,
        allTracks: db.tracks,
        allCourses: db.courses,
      });

      if (!fbRes.success || !fbRes.codeRecord) {
        return {
          success: false,
          message: fbRes.error || 'كود التفعيل غير صحيح أو مستخدم مسبقاً.',
        };
      }

      const redeemed = fbRes.codeRecord;
      setDb((prev) => ({
        ...prev,
        activationCodes: prev.activationCodes.some((c) => c.code.toUpperCase() === normalized)
          ? prev.activationCodes.map((c) =>
              c.code.toUpperCase() === normalized ? redeemed : c
            )
          : [redeemed, ...prev.activationCodes],
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                unlockedSubjectIds: fbRes.unlockedSubjectIds ?? u.unlockedSubjectIds,
                enrolledCourseIds: fbRes.enrolledCourseIds ?? u.enrolledCourseIds,
                unlockedLessonIds: fbRes.unlockedLessonIds ?? u.unlockedLessonIds,
                lastRedeemedCode: normalized,
              }
            : u
        ),
      }));

      const scopeLabel =
        redeemed.scope === 'all_subjects'
          ? 'جميع مواد الفنون التطبيقية الأربع'
          : redeemed.scope === 'subject'
            ? redeemed.subjectLabel || getTrackLabel(redeemed.subjectId || redeemed.track, db.tracks)
            : redeemed.lessonTitle ||
              db.courses.find((c) => c.id === redeemed.courseId)?.title ||
              'الاشتراك المختار';

      return {
        success: true,
        message: `تم تفعيل الكود وفتح «${scopeLabel}» بنجاح! يمكنكِ البدء بالمشاهدة الآن.`,
        courseTitle: scopeLabel,
      };
    }

    // Local fallback when Firebase is disabled
    const codeEntry = db.activationCodes.find((c) => c.code.toUpperCase() === normalized);
    if (!codeEntry) {
      return { success: false, message: 'كود التفعيل غير صحيح. تأكدي من الأحرف والأرقام وحاولي مرة أخرى.' };
    }
    if (codeEntry.isUsed || codeEntry.used) {
      return { success: false, message: 'هذا الكود مستخدم مسبقاً ولا يمكن إعادة تفعيله.' };
    }

    const today = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const scope =
      codeEntry.scope ??
      (codeEntry.targetType === 'lesson' && codeEntry.lessonId ? 'lesson' : 'course');

    const nextUnlockedSubjects = new Set<string>(currentUser.unlockedSubjectIds ?? []);
    const nextEnrolledCourses = new Set<string>(currentUser.enrolledCourseIds ?? []);
    const nextUnlockedLessons = new Set<string>(currentUser.unlockedLessonIds ?? []);
    let unlockedLabel = 'الاشتراك المفعّل';

    if (scope === 'all_subjects') {
      db.tracks.forEach((t) => nextUnlockedSubjects.add(t.id));
      db.courses.forEach((c) => nextEnrolledCourses.add(c.id));
      unlockedLabel = 'جميع مواد الفنون التطبيقية الأربع';
    } else if (scope === 'subject') {
      const targetSubject = codeEntry.subjectId || codeEntry.track;
      nextUnlockedSubjects.add(targetSubject);
      db.courses
        .filter((c) => c.track === targetSubject)
        .forEach((c) => nextEnrolledCourses.add(c.id));
      unlockedLabel = codeEntry.subjectLabel || getTrackLabel(targetSubject, db.tracks);
    } else if (scope === 'lesson' && codeEntry.lessonId) {
      nextUnlockedLessons.add(codeEntry.lessonId);
      unlockedLabel = codeEntry.lessonTitle || 'المحاضرة المختارة';
    } else if (codeEntry.courseId) {
      const targetCourse = db.courses.find((c) => c.id === codeEntry.courseId);
      nextEnrolledCourses.add(codeEntry.courseId);
      if (targetCourse?.track) nextUnlockedSubjects.add(targetCourse.track);
      unlockedLabel = targetCourse?.title || 'الدورة المختارة';
    }

    setDb((prev) => ({
      ...prev,
      activationCodes: prev.activationCodes.map((c) =>
        c.id === codeEntry.id
          ? {
              ...c,
              isUsed: true,
              used: true,
              usedByStudentId: currentUser.id,
              usedByStudentName: currentUser.fullName,
              usedByPhone: currentUser.phone,
              usedAt: today,
            }
          : c
      ),
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              unlockedSubjectIds: Array.from(nextUnlockedSubjects),
              enrolledCourseIds: Array.from(nextEnrolledCourses),
              unlockedLessonIds: Array.from(nextUnlockedLessons),
              lastRedeemedCode: normalized,
            }
          : u
      ),
    }));

    return {
      success: true,
      message: `تم تفعيل الكود وفتح «${unlockedLabel}» بنجاح! يمكنكِ البدء بالمشاهدة الآن.`,
      courseTitle: unlockedLabel,
    };
  };

  const markLessonWatched = (lessonId: string) => {
    if (!currentUser) return;
    setDb((prev) => {
      const existing = prev.watchedLessons[currentUser.id] ?? [];
      if (existing.includes(lessonId)) return prev;
      return {
        ...prev,
        watchedLessons: {
          ...prev.watchedLessons,
          [currentUser.id]: [...existing, lessonId],
        },
      };
    });
  };

  const toggleRecordedLectureWatched = (lectureId: string) => {
    if (!currentUser) return;
    const currentWatched = new Set<string>([
      ...(currentUser.watchedLectureIds ?? []),
      ...(db.watchedLessons[currentUser.id] ?? []),
    ]);
    if (currentWatched.has(lectureId)) {
      currentWatched.delete(lectureId);
    } else {
      currentWatched.add(lectureId);
    }
    const nextList = Array.from(currentWatched);
    setDb((prev) => ({
      ...prev,
      watchedLessons: {
        ...prev.watchedLessons,
        [currentUser.id]: nextList,
      },
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, watchedLectureIds: nextList } : u
      ),
    }));
    if (isFirebaseLiveConfigured() && firebaseAuth.currentUser) {
      void syncStudentWatchedLecturesToFirestore(currentUser.id, nextList);
    }
  };

  const recordStudentAttendance = useCallback(
    (input: {
      studentId?: string;
      source: AttendanceSource;
      sessionKey: string;
      title: string;
    }) => {
      const targetStudentId = input.studentId || currentUser?.id;
      if (!targetStudentId) return;
      const targetUser = db.users.find((u) => u.id === targetStudentId);
      if (targetUser && targetUser.role !== 'student') return;

      const dateISO = getRelativeDateISO(0);
      const timestamp = formatCurrentTimeHHMM();

      setDb((prev) => {
        const exists = prev.attendanceRecords.some(
          (r) =>
            r.studentId === targetStudentId &&
            r.source === input.source &&
            r.sessionKey === input.sessionKey
        );
        if (exists) return prev;
        const record: AttendanceRecord = {
          id: `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          studentId: targetStudentId,
          source: input.source,
          sessionKey: input.sessionKey,
          title: input.title,
          dateISO,
          timestamp,
        };
        if (isFirebaseLiveConfigured()) {
          void syncAttendanceToFirestore(record);
        }
        return {
          ...prev,
          attendanceRecords: [record, ...prev.attendanceRecords],
        };
      });
    },
    [currentUser?.id, db.users]
  );

  const saveQuizAttempt = (attempt: QuizAttempt) => {
    const course = db.courses.find((c) => c.id === attempt.courseId);
    const quiz = course?.quizzes.find((q) => q.id === attempt.quizId);
    const dateISO = getRelativeDateISO(0);
    const timestamp = formatCurrentTimeHHMM();

    if (isFirebaseLiveConfigured() && firebaseAuth.currentUser) {
      void syncQuizAttemptToFirestore(attempt);
    }

    setDb((prev) => {
      // Keep the latest attempt per student per quiz so Honor Roll & leaderboard stay clean and up-to-date
      const filtered = prev.quizAttempts.filter(
        (a) => !(a.quizId === attempt.quizId && a.studentId === attempt.studentId)
      );
      const hasAttendance = prev.attendanceRecords.some(
        (r) =>
          r.studentId === attempt.studentId &&
          r.source === 'course_quiz' &&
          r.sessionKey === attempt.quizId
      );
      const newAttRecord: AttendanceRecord | null = hasAttendance
        ? null
        : {
            id: `att-q-${Date.now()}`,
            studentId: attempt.studentId,
            source: 'course_quiz' as AttendanceSource,
            sessionKey: attempt.quizId,
            title: quiz ? `كوز: ${quiz.title}` : 'كوز إلكتروني',
            dateISO,
            timestamp,
          };
      if (newAttRecord && isFirebaseLiveConfigured() && firebaseAuth.currentUser) {
        void syncAttendanceToFirestore(newAttRecord);
      }
      const nextAttendance = newAttRecord
        ? [newAttRecord, ...prev.attendanceRecords]
        : prev.attendanceRecords;
      return {
        ...prev,
        quizAttempts: [attempt, ...filtered],
        attendanceRecords: nextAttendance,
      };
    });
  };

  // Recorded Lectures, External Broadcast, Ministerial Bank & Exam Countdown / Daily Tip Handlers
  const addRecordedLecture: PlatformContextValue['addRecordedLecture'] = (input) => {
    const subjectLabel = getTrackLabel(input.subjectId, db.tracks);
    const newLecture: RecordedLecture = {
      id: `rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      subjectId: input.subjectId,
      subjectLabel,
      chapter: input.chapter.trim() || 'الفصل الأول',
      title: input.title.trim(),
      description: input.description.trim(),
      videoUrl: input.videoUrl.trim(),
      durationLabel: input.durationLabel?.trim() || undefined,
      isFreePreview: Boolean(input.isFreePreview),
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setDb((prev) => ({
      ...prev,
      recordedLectures: [newLecture, ...prev.recordedLectures],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncRecordedLectureToFirestore(newLecture);
    }
    return newLecture;
  };

  const deleteRecordedLecture = (lectureId: string) => {
    setDb((prev) => ({
      ...prev,
      recordedLectures: prev.recordedLectures.filter((l) => l.id !== lectureId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteRecordedLectureFromFirestore(lectureId);
    }
  };

  const addDrawingVideo: PlatformContextValue['addDrawingVideo'] = (input) => {
    const subjectLabel =
      input.subjectId === 'general' ? 'عام' : getTrackLabel(input.subjectId, db.tracks);
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const newVideo: DrawingVideo = {
      id: `draw-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: input.title.trim(),
      subjectId: input.subjectId,
      subjectLabel,
      notes: input.notes.trim(),
      videoUrl: input.videoUrl.trim(),
      durationLabel: input.durationLabel?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };
    setDb((prev) => ({
      ...prev,
      drawingVideos: [newVideo, ...prev.drawingVideos],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncDrawingVideoToFirestore(newVideo);
    }
    return newVideo;
  };

  const updateDrawingVideo: PlatformContextValue['updateDrawingVideo'] = (videoId, updates) => {
    const subjectLabel =
      updates.subjectId === 'general' ? 'عام' : getTrackLabel(updates.subjectId, db.tracks);
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    let updatedDoc: DrawingVideo | null = null;
    setDb((prev) => ({
      ...prev,
      drawingVideos: prev.drawingVideos.map((v) => {
        if (v.id !== videoId) return v;
        updatedDoc = {
          ...v,
          title: updates.title.trim(),
          subjectId: updates.subjectId,
          subjectLabel,
          notes: updates.notes.trim(),
          videoUrl: updates.videoUrl.trim(),
          durationLabel: updates.durationLabel?.trim() || undefined,
          updatedAt: now,
        };
        return updatedDoc;
      }),
    }));
    if (isFirebaseLiveConfigured() && updatedDoc) {
      void syncDrawingVideoToFirestore(updatedDoc);
    }
  };

  const deleteDrawingVideo = (videoId: string) => {
    setDb((prev) => ({
      ...prev,
      drawingVideos: prev.drawingVideos.filter((v) => v.id !== videoId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteDrawingVideoFromFirestore(videoId);
    }
  };

  const addVoiceNote: PlatformContextValue['addVoiceNote'] = async (input) => {
    const MAX_VOICE_BYTES = 750 * 1024;
    if (!input.audioDataUrl || input.audioDataUrl.length > MAX_VOICE_BYTES) {
      return {
        success: false,
        error: 'حجم الفويز الصوتي يتجاوز الحد الأقصى المسموح (750 كيلوبايت). يرجى تسجيل رسالة أقصر.',
      };
    }

    const subjectLabel =
      input.subjectId === 'general'
        ? 'عام لجميع الطالبات'
        : getTrackLabel(input.subjectId, db.tracks);
    const nowMs = Date.now();
    const nowLabel = `${new Date(nowMs).toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    const newNote: VoiceNote = {
      id: `vn-${nowMs}-${Math.floor(Math.random() * 1000)}`,
      title: input.title?.trim() || `رسالة صوتية — ${subjectLabel}`,
      subjectId: input.subjectId,
      subjectLabel,
      isPublicForAll: Boolean(input.isPublicForAll),
      audioDataUrl: input.audioDataUrl,
      mimeType: input.mimeType || 'audio/webm',
      durationSeconds: Math.max(1, Math.min(125, Math.round(input.durationSeconds))),
      sizeBytes: Math.max(0, Math.round(input.sizeBytes)),
      createdAt: nowLabel,
      createdAtMs: nowMs,
    };

    if (isFirebaseLiveConfigured()) {
      const ok = await syncVoiceNoteToFirestore(newNote);
      if (!ok) {
        return {
          success: false,
          error: 'تعذر حفظ الفويز الصوتي في Cloud Firestore. تحققي من اتصال الإنترنت وقواعد firestore.rules.',
        };
      }
    }

    setDb((prev) => ({
      ...prev,
      voiceNotes: [newNote, ...prev.voiceNotes.filter((item) => item.id !== newNote.id)],
    }));

    return { success: true, voiceNote: newNote };
  };

  const deleteVoiceNote = (noteId: string) => {
    setDb((prev) => ({
      ...prev,
      voiceNotes: prev.voiceNotes.filter((v) => v.id !== noteId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteVoiceNoteFromFirestore(noteId);
    }
  };

  const updateExternalBroadcast: PlatformContextValue['updateExternalBroadcast'] = async (
    updates
  ) => {
    const updatedAt = `${new Date().toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    const nextExternal: ExternalBroadcastSettings = {
      ...db.externalBroadcast,
      ...updates,
      title:
        updates.title !== undefined ? updates.title.trim() : db.externalBroadcast.title,
      url: updates.url !== undefined ? updates.url.trim() : db.externalBroadcast.url,
      platformName:
        updates.platformName !== undefined
          ? updates.platformName.trim()
          : db.externalBroadcast.platformName,
      updatedAt,
    };
    setDb((prev) => ({
      ...prev,
      externalBroadcast: nextExternal,
    }));
    if (isFirebaseLiveConfigured()) {
      return syncPlatformSettingsToFirestore({ externalBroadcast: nextExternal });
    }
    return true;
  };

  const updateExamAndDailyTip: PlatformContextValue['updateExamAndDailyTip'] = async (
    updates
  ) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const patch = {
      examTargetDate: updates.examTargetDate ?? db.examTargetDate,
      examCountdownTitle: updates.examCountdownTitle?.trim() || db.examCountdownTitle,
      dailyTipText: updates.dailyTipText?.trim() ?? db.dailyTipText,
      dailyTipUpdatedAt: todayStr,
    };
    setDb((prev) => ({
      ...prev,
      ...patch,
    }));
    if (isFirebaseLiveConfigured()) {
      return syncPlatformSettingsToFirestore(patch);
    }
    return true;
  };

  const addMinisterialQuestion: PlatformContextValue['addMinisterialQuestion'] = (input) => {
    const subjectLabel = getTrackLabel(input.subjectId, db.tracks);
    const newQuestion: MinisterialQuestion = {
      id: `mq-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      subjectId: input.subjectId,
      subjectLabel,
      yearTerm: input.yearTerm.trim() || 'وزاري مكرر',
      questionText: input.questionText.trim(),
      modelAnswer: input.modelAnswer.trim(),
      isCandidate: Boolean(input.isCandidate),
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setDb((prev) => ({
      ...prev,
      ministerialQuestions: [newQuestion, ...prev.ministerialQuestions],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncMinisterialQuestionToFirestore(newQuestion);
    }
    return newQuestion;
  };

  const deleteMinisterialQuestion = (questionId: string) => {
    setDb((prev) => ({
      ...prev,
      ministerialQuestions: prev.ministerialQuestions.filter((q) => q.id !== questionId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteMinisterialQuestionFromFirestore(questionId);
    }
  };

  // Admin management handlers
  const verifyTeacherPin = async (pin: string, requireSuperAdmin = false): Promise<boolean> => {
    const cleanPin = pin.trim();
    if (!cleanPin) return false;
    // Always verify Super Admin PIN on the server via constant-time scrypt check with Bearer auth
    const superAdminIdentity = currentUser?.phone || currentUser?.username || undefined;
    const isSuperPinValid = await verifySuperAdminPinOnServer(
      cleanPin,
      authAccessToken,
      superAdminIdentity
    );
    if (isSuperPinValid) {
      return true;
    }
    if (requireSuperAdmin) return false;
    // Allow sub-admins who have explicit delete permission to confirm with their own password
    if (
      currentUser &&
      currentUser.role === 'admin' &&
      !isSuperAdminUser(currentUser) &&
      canAdminDelete(currentUser) &&
      currentUser.password
    ) {
      return cleanPin === currentUser.password;
    }
    return false;
  };

  // Super Admin ONLY: Sub-Admins & Moderators CRUD
  const addModerator = (input: {
    fullName: string;
    adminRoleTitle: string;
    loginIdentifier: string;
    password: string;
    permissions: AdminPermissionKey[];
  }): { success: boolean; error?: string; moderator?: UserProfile } => {
    if (!isSuperAdminUser(currentUser)) {
      return { success: false, error: 'هذه الصلاحية محصورة بحساب السوبر أدمن (الأستاذة أنسام الشريفي) فقط.' };
    }
    const cleanName = input.fullName.trim();
    const cleanRole = input.adminRoleTitle.trim();
    const cleanLogin = input.loginIdentifier.trim();
    const cleanPassword = input.password.trim();

    if (cleanName.length < 3) {
      return { success: false, error: 'يرجى إدخال الاسم الكامل للمشرف.' };
    }
    if (!cleanRole) {
      return { success: false, error: 'يرجى كتابة المسمى الوظيفي / الدور للمشرف.' };
    }
    if (cleanLogin.length < 3) {
      return { success: false, error: 'يرجى إدخال اسم مستخدم (3 أحرف على الأقل) أو رقم هاتف صحيح.' };
    }
    if (cleanPassword.length < 4) {
      return { success: false, error: 'يجب أن تتكون كلمة المرور / رمز الدخول من 4 أحرف على الأقل.' };
    }
    if (input.permissions.length === 0) {
      return { success: false, error: 'يرجى تحديد صلاحية واحدة على الأقل للمشرف.' };
    }

    const isPhone = /^07\d{9}$/.test(cleanLogin.replace(/\D/g, '')) && /^\d+$/.test(cleanLogin.replace(/\s+/g, ''));
    const normalizedPhone = isPhone ? cleanLogin.replace(/\D/g, '') : '';
    const normalizedUsername = isPhone ? undefined : cleanLogin.toLowerCase();

    const duplicate = db.users.some(
      (u) =>
        (normalizedPhone && u.phone === normalizedPhone) ||
        (normalizedUsername && u.username?.toLowerCase() === normalizedUsername) ||
        u.phone.toLowerCase() === cleanLogin.toLowerCase()
    );
    if (duplicate) {
      return { success: false, error: 'اسم المستخدم أو رقم الهاتف مسجّل مسبقاً لحساب آخر.' };
    }

    const newModerator: UserProfile = {
      id: `mod-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      fullName: cleanName,
      phone: normalizedPhone || cleanLogin,
      username: normalizedUsername,
      password: cleanPassword,
      role: 'admin',
      isSuperAdmin: false,
      adminRoleTitle: cleanRole,
      permissions: Array.from(new Set(input.permissions)),
      track: db.tracks[0]?.id ?? 'nutrition',
      subStage: 'فريق الإدارة والإشراف',
      deviceId: null,
      isActive: true,
      enrolledCourseIds: [],
      createdAt: new Date().toISOString().slice(0, 10),
      lastLoginAt: 'لم يسجل دخول بعد',
    };

    setDb((prev) => ({
      ...prev,
      users: [newModerator, ...prev.users],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncUserProfileToFirestore(newModerator);
    }

    return { success: true, moderator: newModerator };
  };

  const updateModerator = (
    moderatorId: string,
    updates: {
      fullName?: string;
      adminRoleTitle?: string;
      loginIdentifier?: string;
      password?: string;
      permissions?: AdminPermissionKey[];
    }
  ): { success: boolean; error?: string } => {
    if (!isSuperAdminUser(currentUser)) {
      return { success: false, error: 'تعديل المشرفين محصور بحساب السوبر أدمن فقط.' };
    }
    const target = db.users.find((u) => u.id === moderatorId && u.role === 'admin' && !isSuperAdminUser(u));
    if (!target) {
      return { success: false, error: 'تعذر العثور على حساب المشرف.' };
    }

    const nextName = updates.fullName !== undefined ? updates.fullName.trim() : target.fullName;
    const nextRole = updates.adminRoleTitle !== undefined ? updates.adminRoleTitle.trim() : target.adminRoleTitle ?? '';
    const nextPassword =
      updates.password !== undefined && updates.password.trim() !== ''
        ? updates.password.trim()
        : target.password;
    const nextPerms = updates.permissions ?? target.permissions ?? [];

    if (nextName.length < 3) {
      return { success: false, error: 'يرجى إدخال اسم المشرف الكامل.' };
    }
    if (!nextRole) {
      return { success: false, error: 'يرجى كتابة المسمى الوظيفي / الدور للمشرف.' };
    }
    if (nextPassword.length < 4) {
      return { success: false, error: 'كلمة المرور يجب أن لا تقل عن 4 أحرف.' };
    }
    if (nextPerms.length === 0) {
      return { success: false, error: 'يرجى إبقاء صلاحية واحدة على الأقل للمشرف.' };
    }

    let nextPhone = target.phone;
    let nextUsername = target.username;

    if (updates.loginIdentifier !== undefined) {
      const cleanLogin = updates.loginIdentifier.trim();
      if (cleanLogin.length < 3) {
        return { success: false, error: 'يرجى إدخال اسم مستخدم أو رقم هاتف صالح.' };
      }
      const isPhone = /^07\d{9}$/.test(cleanLogin.replace(/\D/g, '')) && /^\d+$/.test(cleanLogin.replace(/\s+/g, ''));
      const normalizedPhone = isPhone ? cleanLogin.replace(/\D/g, '') : '';
      const normalizedUsername = isPhone ? undefined : cleanLogin.toLowerCase();

      const duplicate = db.users.some(
        (u) =>
          u.id !== moderatorId &&
          ((normalizedPhone && u.phone === normalizedPhone) ||
            (normalizedUsername && u.username?.toLowerCase() === normalizedUsername) ||
            u.phone.toLowerCase() === cleanLogin.toLowerCase())
      );
      if (duplicate) {
        return { success: false, error: 'اسم المستخدم أو رقم الهاتف مستخدم لحساب آخر.' };
      }

      nextPhone = normalizedPhone || cleanLogin;
      nextUsername = normalizedUsername;
    }

    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== moderatorId) return u;
        const updatedMod: UserProfile = {
          ...u,
          fullName: nextName,
          adminRoleTitle: nextRole,
          phone: nextPhone,
          username: nextUsername,
          password: nextPassword,
          permissions: Array.from(new Set(nextPerms)),
        };
        if (isFirebaseLiveConfigured()) {
          void syncUserProfileToFirestore(updatedMod);
        }
        return updatedMod;
      }),
    }));

    return { success: true };
  };

  const toggleModeratorActive = (moderatorId: string) => {
    if (!isSuperAdminUser(currentUser)) return;
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id === moderatorId && u.role === 'admin' && !isSuperAdminUser(u)) {
          const updatedMod = { ...u, isActive: !u.isActive };
          if (isFirebaseLiveConfigured()) {
            void syncUserProfileToFirestore(updatedMod);
          }
          return updatedMod;
        }
        return u;
      }),
    }));
  };

  const deleteModerator = (moderatorId: string) => {
    if (!isSuperAdminUser(currentUser)) return;
    setDb((prev) => ({
      ...prev,
      users: prev.users.filter(
        (u) => !(u.id === moderatorId && u.role === 'admin' && !isSuperAdminUser(u))
      ),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteUserFromFirestore(moderatorId);
    }
  };

  const getTrackName = useCallback(
    (trackId: TrackId): string => getTrackLabel(trackId, db.tracks),
    [db.tracks]
  );

  // Dynamic Stages, Classes, Branches & Subjects CRUD
  const addTrack = (input: {
    label: string;
    shortLabel?: string;
    description?: string;
    subStages: string[];
    branches?: string[];
    departments?: string[];
    subjects?: string[];
    specializationLabel?: string;
  }): TrackOption => {
    const cleanSubStages = input.subStages.map((s) => s.trim()).filter(Boolean);
    const cleanBranches = input.branches?.map((s) => s.trim()).filter(Boolean);
    const cleanDepts = input.departments?.map((s) => s.trim()).filter(Boolean);
    const cleanSubjects = input.subjects?.map((s) => s.trim()).filter(Boolean);
    const newTrack: TrackOption = {
      id: `trk-${Date.now()}`,
      label: input.label.trim(),
      shortLabel: (input.shortLabel || input.label).trim(),
      description:
        input.description?.trim() || 'قسم دراسي مضاف يدوياً بإشراف الأستاذة أنسام الشريفي.',
      subStages: cleanSubStages.length > 0 ? cleanSubStages : ['الصف الأول'],
      branches: cleanBranches && cleanBranches.length > 0 ? cleanBranches : undefined,
      departments: cleanDepts && cleanDepts.length > 0 ? cleanDepts : undefined,
      subjects: cleanSubjects && cleanSubjects.length > 0 ? cleanSubjects : [],
      specializationLabel: input.specializationLabel?.trim() || undefined,
      coverImage: 'auto',
    };
    setDb((prev) => ({
      ...prev,
      tracks: [...prev.tracks, newTrack],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncTrackToFirestore(newTrack);
    }
    return newTrack;
  };

  const updateTrack = (trackId: TrackId, updates: Partial<Omit<TrackOption, 'id'>>) => {
    setDb((prev) => ({
      ...prev,
      tracks: prev.tracks.map((t) => {
        if (t.id !== trackId) return t;
        const updatedTrack = { ...t, ...updates };
        if (isFirebaseLiveConfigured()) {
          void syncTrackToFirestore(updatedTrack);
        }
        return updatedTrack;
      }),
    }));
  };

  const deleteTrack = (trackId: TrackId) => {
    setDb((prev) => ({
      ...prev,
      tracks: prev.tracks.filter((t) => t.id !== trackId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteTrackFromFirestore(trackId);
    }
  };

  const generateCodes = (input: {
    scope?: ActivationCodeScope;
    subjectId?: TrackId;
    courseId?: string;
    lessonId?: string;
    count: number;
    priceIqd: number;
  }): ActivationCode[] => {
    const scope: ActivationCodeScope =
      input.scope ?? (input.lessonId ? 'lesson' : input.subjectId ? 'subject' : 'course');
    const course = input.courseId
      ? db.courses.find((c) => c.id === input.courseId)
      : undefined;
    const lesson =
      course && input.lessonId
        ? course.lessons.find((l) => l.id === input.lessonId)
        : undefined;
    const resolvedTrack: TrackId =
      scope === 'all_subjects'
        ? 'all'
        : input.subjectId || course?.track || db.tracks[0]?.id || 'nutrition';
    const subjectLabel =
      scope === 'all_subjects'
        ? 'جميع المواد الأربع'
        : getTrackLabel(resolvedTrack, db.tracks);

    const safeCount = Math.max(1, Math.min(100, input.count));
    const safePrice = Math.max(0, Number(input.priceIqd || 0));
    const today = new Date().toISOString().slice(0, 10);

    const existingSet = new Set(db.activationCodes.map((c) => c.code.toUpperCase()));
    const created: ActivationCode[] = [];
    for (let i = 0; i < safeCount; i++) {
      let nextCode = createRandomActivationCode();
      while (existingSet.has(nextCode)) {
        nextCode = createRandomActivationCode();
      }
      existingSet.add(nextCode);
      created.push({
        id: nextCode,
        code: nextCode,
        scope,
        subjectId: scope === 'all_subjects' ? 'all' : resolvedTrack,
        subjectLabel,
        courseId: course?.id || '',
        targetType: scope === 'lesson' ? 'lesson' : 'course',
        lessonId: lesson?.id,
        lessonTitle: lesson?.title,
        priceIqd: safePrice,
        track: resolvedTrack,
        createdAt: today,
        isUsed: false,
        used: false,
      });
    }

    setDb((prev) => ({
      ...prev,
      activationCodes: [...created, ...prev.activationCodes],
    }));
    if (isFirebaseLiveConfigured()) {
      created.forEach((codeObj) => {
        void syncActivationCodeToFirestore(codeObj);
      });
    }
    return created;
  };

  const deleteActivationCode = (codeId: string) => {
    setDb((prev) => ({
      ...prev,
      activationCodes: prev.activationCodes.filter((c) => c.id !== codeId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteActivationCodeFromFirestore(codeId);
    }
  };

  const toggleStudentActive = (studentId: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== studentId) return u;
        const updated = { ...u, isActive: !u.isActive };
        if (isFirebaseLiveConfigured()) {
          void syncUserProfileToFirestore(updated);
        }
        return updated;
      }),
    }));
  };

  const resetStudentDevice = (studentId: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== studentId) return u;
        const updated = { ...u, deviceId: null };
        if (isFirebaseLiveConfigured()) {
          void syncUserProfileToFirestore(updated);
          void clearDeviceLockInFirestore(studentId);
        }
        return updated;
      }),
    }));
    if (deviceLockViolation?.studentId === studentId) {
      setDeviceLockViolation(null);
    }
  };

  const updateStudentProfile: PlatformContextValue['updateStudentProfile'] = (
    studentId,
    updates
  ) => {
    const target = db.users.find((u) => u.id === studentId && u.role === 'student');
    if (!target) {
      return { success: false, error: 'تعذر العثور على حساب الطالب.' };
    }
    const nextName =
      updates.fullName !== undefined ? updates.fullName.trim() : target.fullName;
    if (nextName.length < 3) {
      return { success: false, error: 'يرجى إدخال اسم الطالب الكامل (3 أحرف على الأقل).' };
    }
    let nextPhone = target.phone;
    if (updates.phone !== undefined && updates.phone.trim() !== target.phone) {
      const check = validateIraqiPhone(updates.phone);
      if (!check.valid) {
        return { success: false, error: check.error };
      }
      const dup = db.users.some((u) => u.id !== studentId && u.phone === check.normalized);
      if (dup) {
        return { success: false, error: 'رقم الهاتف مستخدم لطالب آخر في المنصة.' };
      }
      nextPhone = check.normalized;
    }

    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== studentId) return u;
        const updated: UserProfile = {
          ...u,
          fullName: nextName,
          phone: nextPhone,
          track: updates.track ?? u.track,
          subStage: updates.subStage?.trim() || u.subStage,
          branch:
            updates.branch !== undefined ? updates.branch.trim() || undefined : u.branch,
          department:
            updates.department !== undefined
              ? updates.department.trim() || undefined
              : u.department,
        };
        if (isFirebaseLiveConfigured()) {
          void syncUserProfileToFirestore(updated);
        }
        return updated;
      }),
    }));

    return { success: true };
  };

  const deleteStudent = (studentId: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== studentId || u.role === 'admin'),
      renewalRequests: prev.renewalRequests.filter((r) => r.studentId !== studentId),
      quizAttempts: prev.quizAttempts.filter((a) => a.studentId !== studentId),
      liveQuizResults: prev.liveQuizResults.filter((r) => r.studentId !== studentId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteUserFromFirestore(studentId);
      void clearDeviceLockInFirestore(studentId);
    }
    if (deviceLockViolation?.studentId === studentId) {
      setDeviceLockViolation(null);
    }
  };

  const addNewCourse = (input: {
    title: string;
    subtitle: string;
    track: TrackId;
    subStage: string;
    branch?: string;
    subject?: string;
    description: string;
    totalHours: string;
    priceIqd: number;
    coverImage?: string;
  }): Course => {
    const trackCover = getTrackCover(input.track, db.tracks);
    const resolvedCover =
      input.coverImage !== undefined
        ? input.coverImage.trim() || 'auto'
        : trackCover || 'auto';
    const newCourse: Course = {
      id: `crs-${Date.now()}`,
      title: input.title.trim(),
      subtitle: input.subtitle.trim() || 'منهج شامل مع محاضرات مسجلة وملازم واختبارات',
      track: input.track,
      subStage: input.subStage,
      branch: input.branch || undefined,
      subject: input.subject?.trim() || undefined,
      instructor: 'الأستاذة أنسام الشريفي',
      coverImage: resolvedCover,
      description: input.description.trim() || 'دورة مراجعة مركزة متكاملة بإشراف الأستاذة أنسام الشريفي.',
      totalHours: input.totalHours.trim() || '12 ساعة مسجلة',
      priceIqd: Math.max(0, Number(input.priceIqd || 0)),
      lessons: [],
      notes: [],
      quizzes: [],
    };
    setDb((prev) => ({
      ...prev,
      courses: [newCourse, ...prev.courses],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncCourseToFirestore(newCourse);
    }
    return newCourse;
  };

  const updateCourse = (
    courseId: string,
    updates: Partial<
      Pick<
        Course,
        'title' | 'subtitle' | 'track' | 'subStage' | 'branch' | 'subject' | 'description' | 'totalHours' | 'priceIqd'
      >
    >
  ) => {
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.map((course) => {
        if (course.id !== courseId) return course;
        const nextTrack = updates.track ?? course.track;
        const updatedCourse: Course = {
          ...course,
          ...updates,
          priceIqd:
            updates.priceIqd !== undefined
              ? Math.max(0, Number(updates.priceIqd || 0))
              : course.priceIqd,
          coverImage:
            updates.track && updates.track !== course.track
              ? getTrackCover(nextTrack, prev.tracks)
              : course.coverImage,
        };
        if (isFirebaseLiveConfigured()) {
          void syncCourseToFirestore(updatedCourse);
        }
        return updatedCourse;
      }),
    }));
  };

  const deleteCourse = (courseId: string) => {
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== courseId),
      users: prev.users.map((u) => ({
        ...u,
        enrolledCourseIds: u.enrolledCourseIds.filter((id) => id !== courseId),
      })),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteCourseFromFirestore(courseId);
    }
  };

  const addLessonToCourse = (
    courseId: string,
    input: { title: string; duration: string; videoUrl: string; description: string; priceIqd: number }
  ) => {
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.map((course) => {
        if (course.id !== courseId) return course;
        const lesson = createDefaultLesson({
          ...input,
          order: course.lessons.length + 1,
        });
        const updatedCourse: Course = {
          ...course,
          lessons: [...course.lessons, lesson],
        };
        if (isFirebaseLiveConfigured()) {
          void syncCourseToFirestore(updatedCourse);
        }
        return updatedCourse;
      }),
    }));
  };

  const updateLessonInCourse = (
    courseId: string,
    lessonId: string,
    updates: {
      title?: string;
      duration?: string;
      videoUrl?: string;
      description?: string;
      priceIqd?: number;
    }
  ) => {
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.map((course) => {
        if (course.id !== courseId) return course;
        const updatedCourse: Course = {
          ...course,
          lessons: course.lessons.map((lesson) =>
            lesson.id === lessonId
              ? {
                  ...lesson,
                  ...updates,
                  priceIqd:
                    updates.priceIqd !== undefined
                      ? Math.max(0, Number(updates.priceIqd || 0))
                      : lesson.priceIqd,
                }
              : lesson
          ),
        };
        if (isFirebaseLiveConfigured()) {
          void syncCourseToFirestore(updatedCourse);
        }
        return updatedCourse;
      }),
    }));
  };

  const deleteLessonFromCourse = (courseId: string, lessonId: string) => {
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.map((course) => {
        if (course.id !== courseId) return course;
        const updatedCourse: Course = {
          ...course,
          lessons: course.lessons
            .filter((l) => l.id !== lessonId)
            .map((l, idx) => ({ ...l, order: idx + 1 })),
        };
        if (isFirebaseLiveConfigured()) {
          void syncCourseToFirestore(updatedCourse);
        }
        return updatedCourse;
      }),
      users: prev.users.map((u) => ({
        ...u,
        unlockedLessonIds: (u.unlockedLessonIds ?? []).filter((id) => id !== lessonId),
      })),
    }));
  };

  const addPdfToCourse = (
    courseId: string,
    input: { title: string; fileUrl: string; pageCount: number }
  ) => {
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.map((course) => {
        if (course.id !== courseId) return course;
        const pdf = createDefaultPdfNote(input);
        const updatedCourse: Course = {
          ...course,
          notes: [...course.notes, pdf],
        };
        if (isFirebaseLiveConfigured()) {
          void syncCourseToFirestore(updatedCourse);
        }
        return updatedCourse;
      }),
    }));
  };

  const updatePdfInCourse = (
    courseId: string,
    noteId: string,
    updates: { title?: string; fileUrl?: string; pageCount?: number }
  ) => {
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.map((course) => {
        if (course.id !== courseId) return course;
        const updatedCourse: Course = {
          ...course,
          notes: course.notes.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  title: updates.title !== undefined ? updates.title.trim() : n.title,
                  fileUrl: updates.fileUrl !== undefined ? updates.fileUrl.trim() : n.fileUrl,
                  pageCount:
                    updates.pageCount !== undefined
                      ? Math.max(1, Number(updates.pageCount) || 1)
                      : n.pageCount,
                }
              : n
          ),
        };
        if (isFirebaseLiveConfigured()) {
          void syncCourseToFirestore(updatedCourse);
        }
        return updatedCourse;
      }),
    }));
  };

  const deletePdfFromCourse = (courseId: string, noteId: string) => {
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.map((course) => {
        if (course.id !== courseId) return course;
        const updatedCourse: Course = {
          ...course,
          notes: course.notes.filter((n) => n.id !== noteId),
        };
        if (isFirebaseLiveConfigured()) {
          void syncCourseToFirestore(updatedCourse);
        }
        return updatedCourse;
      }),
    }));
  };

  const addQuizToCourse = (
    courseId: string,
    input: {
      title: string;
      timeLimitMinutes: number;
      questions: Omit<QuizQuestion, 'id'>[];
    }
  ): Quiz => {
    const newQuiz: Quiz = {
      id: `quiz-${Date.now()}`,
      title: input.title.trim(),
      timeLimitMinutes: Math.max(1, Math.min(180, input.timeLimitMinutes || 10)),
      questions: input.questions.map((q, idx) => ({
        ...q,
        id: `q-${Date.now()}-${idx}`,
      })),
    };
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.map((course) => {
        if (course.id !== courseId) return course;
        const updatedCourse: Course = { ...course, quizzes: [newQuiz, ...course.quizzes] };
        if (isFirebaseLiveConfigured()) {
          void syncCourseToFirestore(updatedCourse);
        }
        return updatedCourse;
      }),
    }));
    return newQuiz;
  };

  const updateQuizInCourse = (
    courseId: string,
    quizId: string,
    updates: {
      title?: string;
      timeLimitMinutes?: number;
      questions?: Omit<QuizQuestion, 'id'>[];
    }
  ) => {
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.map((course) => {
        if (course.id !== courseId) return course;
        const updatedCourse: Course = {
          ...course,
          quizzes: course.quizzes.map((quiz) => {
            if (quiz.id !== quizId) return quiz;
            return {
              ...quiz,
              title: updates.title !== undefined ? updates.title.trim() : quiz.title,
              timeLimitMinutes:
                updates.timeLimitMinutes !== undefined
                  ? Math.max(1, Math.min(180, updates.timeLimitMinutes || 10))
                  : quiz.timeLimitMinutes,
              questions: updates.questions
                ? updates.questions.map((q, idx) => ({
                    ...q,
                    id: `q-${Date.now()}-${idx}`,
                  }))
                : quiz.questions,
            };
          }),
        };
        if (isFirebaseLiveConfigured()) {
          void syncCourseToFirestore(updatedCourse);
        }
        return updatedCourse;
      }),
    }));
  };

  const deleteQuizFromCourse = (courseId: string, quizId: string) => {
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.map((course) => {
        if (course.id !== courseId) return course;
        const updatedCourse: Course = {
          ...course,
          quizzes: course.quizzes.filter((q) => q.id !== quizId),
        };
        if (isFirebaseLiveConfigured()) {
          void syncCourseToFirestore(updatedCourse);
        }
        return updatedCourse;
      }),
      quizAttempts: prev.quizAttempts.filter((a) => a.quizId !== quizId),
    }));
  };

  const createAssignment = (input: {
    title: string;
    details: string;
    audience: AssignmentAudience;
    track?: TrackId;
    subStage?: string;
    branch?: string;
    subject?: string;
    courseId?: string;
    dueDate: string;
    priority: AssignmentPriority;
  }): DailyAssignment => {
    const course = input.courseId ? db.courses.find((c) => c.id === input.courseId) : undefined;
    const now = new Date();
    const createdAt = `${now.toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    const resolvedTrack = input.track || getTrackForAudience(input.audience, db.tracks);
    const created: DailyAssignment = {
      id: `asg-${Date.now()}`,
      title: input.title.trim(),
      details: input.details.trim(),
      audience: input.audience,
      track: resolvedTrack,
      subStage: input.subStage && input.subStage !== 'جميع الصفوف' ? input.subStage : undefined,
      branch:
        input.branch && input.branch !== 'جميع الفروع' && input.branch !== 'الجميع'
          ? input.branch
          : undefined,
      subject: input.subject?.trim() || undefined,
      courseId: course?.id,
      courseTitle: course?.title || input.subject?.trim() || undefined,
      dueDate: input.dueDate,
      priority: input.priority,
      createdAt,
    };
    setDb((prev) => ({
      ...prev,
      assignments: [created, ...prev.assignments],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncAssignmentToFirestore(created);
    }
    return created;
  };

  const updateAssignment = (
    assignmentId: string,
    input: {
      title: string;
      details: string;
      audience: AssignmentAudience;
      track?: TrackId;
      subStage?: string;
      branch?: string;
      subject?: string;
      courseId?: string;
      dueDate: string;
      priority: AssignmentPriority;
    }
  ) => {
    const course = input.courseId ? db.courses.find((c) => c.id === input.courseId) : undefined;
    const resolvedTrack = input.track || getTrackForAudience(input.audience, db.tracks);
    setDb((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => {
        if (a.id !== assignmentId) return a;
        const updated: DailyAssignment = {
          ...a,
          title: input.title.trim(),
          details: input.details.trim(),
          audience: input.audience,
          track: resolvedTrack,
          subStage: input.subStage && input.subStage !== 'جميع الصفوف' ? input.subStage : undefined,
          branch:
            input.branch && input.branch !== 'جميع الفروع' && input.branch !== 'الجميع'
              ? input.branch
              : undefined,
          subject: input.subject?.trim() || undefined,
          courseId: course?.id,
          courseTitle: course?.title || input.subject?.trim() || undefined,
          dueDate: input.dueDate,
          priority: input.priority,
        };
        if (isFirebaseLiveConfigured()) {
          void syncAssignmentToFirestore(updated);
        }
        return updated;
      }),
    }));
  };

  const deleteAssignment = (assignmentId: string) => {
    setDb((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== assignmentId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteAssignmentFromFirestore(assignmentId);
    }
  };

  const toggleAssignmentCompleted = (assignmentId: string) => {
    if (!currentUser) return;
    setDb((prev) => {
      const existing = prev.completedAssignments[currentUser.id] ?? [];
      const next = existing.includes(assignmentId)
        ? existing.filter((id) => id !== assignmentId)
        : [...existing, assignmentId];
      return {
        ...prev,
        completedAssignments: {
          ...prev.completedAssignments,
          [currentUser.id]: next,
        },
      };
    });
  };

  const markAssignmentNotificationsRead = (assignmentIds: string[]) => {
    if (!currentUser || assignmentIds.length === 0) return;
    setDb((prev) => {
      const existing = prev.readAssignmentNotifications[currentUser.id] ?? [];
      const merged = Array.from(new Set([...existing, ...assignmentIds]));
      return {
        ...prev,
        readAssignmentNotifications: {
          ...prev.readAssignmentNotifications,
          [currentUser.id]: merged,
        },
      };
    });
  };

  // --- Live Quiz Chat Room Handlers (100% Real-Time Cloud Firestore Sync) ---
  const startLiveQuizRoom = (input: {
    title: string;
    audience: AssignmentAudience;
    track?: TrackId;
    subStage?: string;
    branch?: string;
    subject?: string;
    courseId?: string;
    durationMinutes: number;
    defaultQuestionSeconds: number;
  }) => {
    const now = Date.now();
    const safeMinutes = Math.max(1, Math.min(180, input.durationMinutes || 15));
    const safeSeconds = Math.max(5, Math.min(120, input.defaultQuestionSeconds || 15));
    const course = input.courseId ? db.courses.find((c) => c.id === input.courseId) : undefined;
    const resolvedTrack = input.track || getTrackForAudience(input.audience, db.tracks);

    const sessionId = `lq-${now}`;
    const resolvedTitle =
      input.title.trim() ||
      `محادثة كوز مباشر — ${input.subject ? `${input.subject} · ` : ''}${getAudienceLabel(input.audience, db.tracks)}`;

    const newRoom: LiveQuizRoomSession = {
      id: sessionId,
      status: 'active',
      title: resolvedTitle,
      audience: input.audience,
      track: resolvedTrack,
      subStage: input.subStage && input.subStage !== 'جميع الصفوف' ? input.subStage : undefined,
      branch:
        input.branch && input.branch !== 'جميع الفروع' && input.branch !== 'الجميع'
          ? input.branch
          : undefined,
      subject: input.subject?.trim() || undefined,
      courseId: course?.id,
      courseTitle: course?.title || input.subject?.trim() || undefined,
      durationMinutes: safeMinutes,
      defaultQuestionSeconds: safeSeconds,
      startedAt: now,
      endsAt: now + safeMinutes * 60 * 1000,
      participants: [],
      questions: [],
      finalLeaderboard: [],
      systemMessages: [
        {
          id: `sys-${now}`,
          text: `فتحت الأستاذة أنسام الشريفي غرفة «${resolvedTitle}» (${safeMinutes} دقيقة) — استعدوا للإجابة السريعة قبل انتهاء العداد!`,
          timestamp: formatCurrentTimeHHMM(),
        },
      ],
    };

    setLiveQuizRoom(newRoom);
    if (isFirebaseLiveConfigured()) {
      void syncLiveQuizRoomToFirestore(newRoom);
    }
  };

  const sendLiveQuizQuestion = useCallback(
    (input: {
      question: string;
      options: string[];
      correctIndex: number;
      durationSeconds: number;
    }) => {
      const cleanOptions = input.options.map((o) => o.trim()).filter(Boolean);
      if (!input.question.trim() || cleanOptions.length < 2) return;

      const safeDuration = Math.max(5, Math.min(120, input.durationSeconds || 15));
      const now = Date.now();
      const safeCorrect = Math.max(0, Math.min(cleanOptions.length - 1, input.correctIndex));

      setLiveQuizRoom((prev) => {
        if (prev.status !== 'active') return prev;
        const card: LiveQuizQuestionCard = {
          id: `lqq-${now}-${Math.floor(Math.random() * 1000)}`,
          order: prev.questions.length + 1,
          question: input.question.trim(),
          options: cleanOptions,
          correctIndex: safeCorrect,
          durationSeconds: safeDuration,
          sentAt: now,
          expiresAt: now + safeDuration * 1000,
          answers: {},
        };
        const nextRoom: LiveQuizRoomSession = {
          ...prev,
          questions: [...prev.questions, card],
        };
        if (isFirebaseLiveConfigured()) {
          void syncLiveQuizRoomToFirestore(nextRoom);
        }
        return nextRoom;
      });
    },
    []
  );

  const submitLiveQuizAnswer = (questionId: string, selectedIndex: number) => {
    if (!currentUser || currentUser.role !== 'student') return;
    const now = Date.now();
    // Automatically log student attendance for participating in the live quiz chat room
    recordStudentAttendance({
      studentId: currentUser.id,
      source: 'live_quiz_chat',
      sessionKey: liveQuizRoom.id,
      title: `كوز مباشر: ${liveQuizRoom.title}`,
    });
    setLiveQuizRoom((prev) => {
      if (prev.status !== 'active') return prev;
      const nextRoom: LiveQuizRoomSession = {
        ...prev,
        questions: prev.questions.map((q) => {
          if (q.id !== questionId) return q;
          // Enforce strict timeout lock & single submission
          if (now > q.expiresAt || q.answers[currentUser.id]) return q;
          return {
            ...q,
            answers: {
              ...q.answers,
              [currentUser.id]: {
                studentId: currentUser.id,
                studentName: currentUser.fullName,
                selectedIndex,
                isCorrect: selectedIndex === q.correctIndex,
                responseTimeMs: Math.max(300, now - q.sentAt),
                answeredAt: now,
              },
            },
          };
        }),
      };
      if (isFirebaseLiveConfigured()) {
        void syncLiveQuizRoomToFirestore(nextRoom);
      }
      return nextRoom;
    });
  };

  const endLiveQuizRoom = useCallback(() => {
    const now = Date.now();
    const completedAt = `${new Date(now).toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;

    setLiveQuizRoom((prev) => {
      if (prev.status !== 'active') return prev;
      const leaderboard = computeLiveQuizLeaderboard(prev);

      // Save personal result records automatically for every participant
      const createdResults: StudentLiveQuizResult[] = leaderboard.map((entry) => ({
        id: `lqr-${prev.id}-${entry.studentId}`,
        sessionId: prev.id,
        sessionTitle: prev.title,
        audience: prev.audience,
        courseTitle: prev.courseTitle,
        studentId: entry.studentId,
        studentName: entry.studentName,
        totalQuestions: entry.totalQuestions,
        correctCount: entry.correctCount,
        percentage: entry.percentage,
        rank: entry.rank,
        totalParticipants: leaderboard.length,
        levelLabel: entry.levelLabel,
        medal: entry.medal,
        avgResponseMs: entry.avgResponseMs,
        completedAt,
        isRead: false,
      }));

      setDb((dbPrev) => {
        const filtered = dbPrev.liveQuizResults.filter((r) => r.sessionId !== prev.id);
        return {
          ...dbPrev,
          liveQuizResults: [...createdResults, ...filtered],
        };
      });

      const endedRoom: LiveQuizRoomSession = {
        ...prev,
        status: 'ended',
        endedAt: now,
        finalLeaderboard: leaderboard,
        systemMessages: [
          ...prev.systemMessages,
          {
            id: `sys-end-${now}`,
            text: `انتهت جلسة الكوزات المباشرة وتم احتساب الدرجات والمستويات وإرسال الإحصائيات إلى حسابات جميع الطلاب تلقائياً.`,
            timestamp: formatCurrentTimeHHMM(),
          },
        ],
      };
      if (isFirebaseLiveConfigured()) {
        void syncLiveQuizRoomToFirestore(endedRoom);
      }
      return endedRoom;
    });
  }, []);

  // Automatically end the Live Quiz Chat Room when session duration expires
  useEffect(() => {
    if (liveQuizRoom.status !== 'active' || !liveQuizRoom.endsAt) return;
    const remainingMs = liveQuizRoom.endsAt - Date.now();
    if (remainingMs <= 0) {
      endLiveQuizRoom();
      return;
    }
    const timer = window.setTimeout(() => {
      endLiveQuizRoom();
    }, remainingMs);
    return () => window.clearTimeout(timer);
  }, [liveQuizRoom.status, liveQuizRoom.endsAt, liveQuizRoom.id, endLiveQuizRoom]);

  const resetLiveQuizRoom = () => {
    const idleRoom = createIdleLiveQuizRoom();
    setLiveQuizRoom(idleRoom);
    if (isFirebaseLiveConfigured()) {
      void syncLiveQuizRoomToFirestore(idleRoom);
    }
  };

  const markLiveQuizResultsRead = (resultIds: string[]) => {
    if (resultIds.length === 0) return;
    setDb((prev) => ({
      ...prev,
      liveQuizResults: prev.liveQuizResults.map((r) =>
        resultIds.includes(r.id) ? { ...r, isRead: true } : r
      ),
    }));
  };

  // --- Monthly Payments & Subscriptions Handlers ---
  const updatePaymentSettings = (updates: Partial<PaymentSettings>) => {
    setDb((prev) => ({
      ...prev,
      paymentSettings: {
        ...prev.paymentSettings,
        ...updates,
        gracePeriodDays: 5,
      },
    }));
  };

  const updateStudentDueDate = (studentId: string, newDueDate: string) => {
    if (!newDueDate) return;
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== studentId) return u;
        const updated = { ...u, subscriptionDueDate: newDueDate };
        if (isFirebaseLiveConfigured()) {
          void syncUserProfileToFirestore(updated);
        }
        return updated;
      }),
    }));
  };

  const renewStudentSubscription = (studentId: string, customDueDate?: string): string => {
    const target = db.users.find((u) => u.id === studentId);
    const resolvedDate =
      customDueDate?.trim() || computeNextMonthDueDate(target?.subscriptionDueDate);
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== studentId) return u;
        const updated = { ...u, subscriptionDueDate: resolvedDate, isActive: true };
        if (isFirebaseLiveConfigured()) {
          void syncUserProfileToFirestore(updated);
        }
        return updated;
      }),
    }));
    return resolvedDate;
  };

  const submitRenewalRequest = (input: {
    receiptImageDataUrl: string;
    receiptFileName?: string;
    note?: string;
  }): RenewalRequest | null => {
    if (!currentUser || currentUser.role !== 'student') return null;
    const now = new Date();
    const submittedAt = `${now.toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    const created: RenewalRequest = {
      id: `ren-${Date.now()}`,
      studentId: currentUser.id,
      studentName: currentUser.fullName,
      studentPhone: currentUser.phone,
      trackLabel: getTrackLabel(currentUser.track, db.tracks),
      subStage: `${currentUser.subStage}${
        currentUser.branch
          ? ` · ${currentUser.branch}`
          : currentUser.department
            ? ` · ${currentUser.department}`
            : ''
      }`,
      amountIqd: db.paymentSettings.monthlyFeeIqd,
      receiptImageDataUrl: input.receiptImageDataUrl,
      receiptFileName: input.receiptFileName,
      note: input.note?.trim() || undefined,
      status: 'pending',
      submittedAt,
    };
    setDb((prev) => ({
      ...prev,
      renewalRequests: [created, ...prev.renewalRequests],
    }));
    return created;
  };

  const approveRenewalRequest = (requestId: string, customDueDate?: string) => {
    const req = db.renewalRequests.find((r) => r.id === requestId);
    if (!req) return;
    const student = db.users.find((u) => u.id === req.studentId);
    const nextDue =
      customDueDate?.trim() || computeNextMonthDueDate(student?.subscriptionDueDate);
    const reviewedAt = `${new Date().toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;

    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== req.studentId) return u;
        const updated = { ...u, subscriptionDueDate: nextDue, isActive: true };
        if (isFirebaseLiveConfigured()) {
          void syncUserProfileToFirestore(updated);
        }
        return updated;
      }),
      renewalRequests: prev.renewalRequests.map((r) =>
        r.id === requestId
          ? { ...r, status: 'approved', reviewedAt, newDueDate: nextDue }
          : r
      ),
    }));
  };

  const rejectRenewalRequest = (requestId: string) => {
    const reviewedAt = `${new Date().toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    setDb((prev) => ({
      ...prev,
      renewalRequests: prev.renewalRequests.map((r) =>
        r.id === requestId ? { ...r, status: 'rejected', reviewedAt } : r
      ),
    }));
  };

  // Printed Booklets & Predictions Store Handlers
  const addStoreItem: PlatformContextValue['addStoreItem'] = (input) => {
    const newItem: StoreItem = {
      id: `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: input.title.trim(),
      subject: input.subject.trim(),
      track: input.track,
      subStage: input.subStage.trim(),
      branch: input.branch?.trim() || undefined,
      category: input.category,
      description: input.description.trim(),
      priceIqd: Math.max(0, Math.round(Number(input.priceIqd) || 0)),
      coverImage: input.coverImage?.trim() || 'auto',
      pagesInfo: input.pagesInfo?.trim() || undefined,
      inStock: input.inStock ?? true,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setDb((prev) => ({
      ...prev,
      storeItems: [newItem, ...prev.storeItems],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncStoreItemToFirestore(newItem);
    }

    return newItem;
  };

  const updateStoreItem: PlatformContextValue['updateStoreItem'] = (itemId, updates) => {
    setDb((prev) => ({
      ...prev,
      storeItems: prev.storeItems.map((item) => {
        if (item.id !== itemId) return item;
        const updatedItem: StoreItem = {
          ...item,
          ...updates,
          title: updates.title !== undefined ? updates.title.trim() : item.title,
          subject: updates.subject !== undefined ? updates.subject.trim() : item.subject,
          subStage: updates.subStage !== undefined ? updates.subStage.trim() : item.subStage,
          branch: updates.branch !== undefined ? updates.branch.trim() || undefined : item.branch,
          description:
            updates.description !== undefined ? updates.description.trim() : item.description,
          priceIqd:
            updates.priceIqd !== undefined
              ? Math.max(0, Math.round(Number(updates.priceIqd) || 0))
              : item.priceIqd,
        };
        if (isFirebaseLiveConfigured()) {
          void syncStoreItemToFirestore(updatedItem);
        }
        return updatedItem;
      }),
    }));
  };

  const deleteStoreItem = (itemId: string) => {
    setDb((prev) => ({
      ...prev,
      storeItems: prev.storeItems.filter((item) => item.id !== itemId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteStoreItemFromFirestore(itemId);
    }
  };

  const updateStoreDeliverySettings = (updates: Partial<StoreDeliverySettings>) => {
    setDb((prev) => ({
      ...prev,
      storeDeliverySettings: {
        ...prev.storeDeliverySettings,
        ...updates,
        baghdadFeeIqd:
          updates.baghdadFeeIqd !== undefined
            ? Math.max(0, Math.round(Number(updates.baghdadFeeIqd) || 0))
            : prev.storeDeliverySettings.baghdadFeeIqd,
        provincesFeeIqd:
          updates.provincesFeeIqd !== undefined
            ? Math.max(0, Math.round(Number(updates.provincesFeeIqd) || 0))
            : prev.storeDeliverySettings.provincesFeeIqd,
      },
    }));
  };

  const createStoreOrder: PlatformContextValue['createStoreOrder'] = (input) => {
    const item = db.storeItems.find((i) => i.id === input.itemId);
    if (!item) return null;

    const quantity = Math.max(1, Math.min(20, Math.round(input.quantity) || 1));
    const deliveryFeeIqd = getDeliveryFeeForGovernorate(
      input.governorate,
      db.storeDeliverySettings
    );
    const totalIqd = item.priceIqd * quantity + deliveryFeeIqd;
    const now = new Date();
    const createdAt = `${now.toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    const receiptNum = `TB-${now.getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const order: StoreOrder = {
      id: `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      receiptNumber: receiptNum,
      itemId: item.id,
      itemTitle: item.title,
      subject: item.subject,
      trackLabel: getTrackLabel(item.track, db.tracks),
      subStage: item.branch ? `${item.subStage} · ${item.branch}` : item.subStage,
      studentId: currentUser?.id,
      studentName: input.studentName.trim(),
      phone: input.phone.trim(),
      governorate: input.governorate.trim(),
      address: input.address.trim(),
      quantity,
      unitPriceIqd: item.priceIqd,
      deliveryFeeIqd,
      totalIqd,
      status: 'preparing',
      createdAt,
    };

    setDb((prev) => ({
      ...prev,
      storeOrders: [order, ...prev.storeOrders],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncStoreOrderToFirestore(order);
    }

    return order;
  };

  const updateStoreOrderStatus = (orderId: string, status: StoreOrderStatus) => {
    const updatedAt = `${new Date().toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    setDb((prev) => ({
      ...prev,
      storeOrders: prev.storeOrders.map((ord) =>
        ord.id === orderId ? { ...ord, status, updatedAt } : ord
      ),
    }));
    if (isFirebaseLiveConfigured()) {
      void updateStoreOrderStatusInFirestore(orderId, status, updatedAt);
    }
  };

  const deleteStoreOrder = (orderId: string) => {
    setDb((prev) => ({
      ...prev,
      storeOrders: prev.storeOrders.filter((ord) => ord.id !== orderId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteStoreOrderFromFirestore(orderId);
    }
  };

  // Dynamic WhatsApp Support Number (Persisted in Firestore `settings/platform`)
  const updateSupportWhatsappNumber = async (
    rawPhone: string
  ): Promise<{ success: boolean; error?: string }> => {
    const cleaned = rawPhone.trim();
    const digitsOnly = cleaned.replace(/[^\d+]/g, '');
    if (digitsOnly.replace(/\D/g, '').length < 8) {
      return {
        success: false,
        error: 'يرجى إدخال رقم واتساب صحيح (مثال: 07819881629 أو 9647819881629).',
      };
    }

    setDb((prev) => ({
      ...prev,
      supportWhatsappNumber: cleaned,
    }));

    if (isFirebaseLiveConfigured()) {
      const saved = await syncSupportWhatsappNumberToFirestore(cleaned);
      if (!saved) {
        return {
          success: true,
          error: 'تم الحفظ محلياً، وسيُزامن مع السحابة فور توفر صلاحية الكتابة.',
        };
      }
    }

    return { success: true };
  };

  // Teacher CV, Complaints & Inquiries Handlers
  const updateTeacherCV: PlatformContextValue['updateTeacherCV'] = (cv) => {
    const updatedAt = new Date().toISOString().slice(0, 10);
    setDb((prev) => ({
      ...prev,
      teacherCV: {
        ...cv,
        fullName: cv.fullName.trim(),
        academicTitle: cv.academicTitle.trim(),
        specialization: cv.specialization.trim(),
        subjectsTaught: cv.subjectsTaught.map((s) => s.trim()).filter(Boolean),
        degree: cv.degree.trim(),
        qualifications: cv.qualifications.trim(),
        age: cv.age.trim(),
        yearsExperience: cv.yearsExperience.trim(),
        governorate: cv.governorate.trim(),
        area: cv.area.trim(),
        instituteAddress: cv.instituteAddress.trim(),
        bio: cv.bio.trim(),
        achievements: cv.achievements.map((a) => a.trim()).filter(Boolean),
        phone: cv.phone.trim(),
        whatsapp: cv.whatsapp.trim(),
        telegram: cv.telegram?.trim() || undefined,
        instagram: cv.instagram?.trim() || undefined,
        facebook: cv.facebook?.trim() || undefined,
        updatedAt,
      },
    }));
  };

  const submitComplaint: PlatformContextValue['submitComplaint'] = (input) => {
    if (!currentUser || currentUser.role !== 'student') return null;
    if (!input.details.trim()) return null;
    const now = new Date();
    const createdAt = `${now.toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    const created: StudentComplaint = {
      id: `cmp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      studentId: currentUser.id,
      studentName: currentUser.fullName,
      studentPhone: currentUser.phone,
      trackLabel: getTrackLabel(currentUser.track, db.tracks),
      subStage: `${currentUser.subStage}${
        currentUser.branch
          ? ` · ${currentUser.branch}`
          : currentUser.department
            ? ` · ${currentUser.department}`
            : ''
      }`,
      category: input.category,
      details: input.details.trim(),
      isPrivateToAdmin: input.isPrivateToAdmin,
      status: 'pending',
      isReplyReadByStudent: true,
      createdAt,
    };
    setDb((prev) => ({
      ...prev,
      complaints: [created, ...prev.complaints],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncComplaintToFirestore(created);
    }
    return created;
  };

  const replyToComplaint = (complaintId: string, replyText: string, markResolved = true) => {
    if (!replyText.trim()) return;
    const repliedAt = `${new Date().toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    setDb((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        const updated: StudentComplaint = {
          ...c,
          adminReply: replyText.trim(),
          repliedAt,
          status: markResolved ? 'resolved' : c.status,
          isReplyReadByStudent: false,
        };
        if (isFirebaseLiveConfigured()) {
          void syncComplaintToFirestore(updated);
        }
        return updated;
      }),
    }));
  };

  const updateComplaintStatus = (complaintId: string, status: ComplaintStatus) => {
    setDb((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        const updated = { ...c, status };
        if (isFirebaseLiveConfigured()) {
          void syncComplaintToFirestore(updated);
        }
        return updated;
      }),
    }));
  };

  const deleteComplaint = (complaintId: string) => {
    setDb((prev) => ({
      ...prev,
      complaints: prev.complaints.filter((c) => c.id !== complaintId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteComplaintFromFirestore(complaintId);
    }
  };

  const markComplaintRepliesRead = (complaintIds: string[]) => {
    if (complaintIds.length === 0) return;
    const idSet = new Set(complaintIds);
    setDb((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) =>
        idSet.has(c.id) ? { ...c, isReplyReadByStudent: true } : c
      ),
    }));
  };

  const submitInquiry: PlatformContextValue['submitInquiry'] = (input) => {
    if (!currentUser || currentUser.role !== 'student') return null;
    if (!input.title.trim() || !input.details.trim()) return null;
    const now = new Date();
    const createdAt = `${now.toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    const created: StudentInquiry = {
      id: `inq-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      studentId: currentUser.id,
      studentName: currentUser.fullName,
      studentPhone: currentUser.phone,
      trackLabel: getTrackLabel(currentUser.track, db.tracks),
      subStage: `${currentUser.subStage}${
        currentUser.branch
          ? ` · ${currentUser.branch}`
          : currentUser.department
            ? ` · ${currentUser.department}`
            : ''
      }`,
      title: input.title.trim(),
      details: input.details.trim(),
      status: 'pending',
      isReplyReadByStudent: true,
      createdAt,
    };
    setDb((prev) => ({
      ...prev,
      inquiries: [created, ...prev.inquiries],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncInquiryToFirestore(created);
    }
    return created;
  };

  const replyToInquiry = (inquiryId: string, replyText: string) => {
    if (!replyText.trim()) return;
    const repliedAt = `${new Date().toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    setDb((prev) => ({
      ...prev,
      inquiries: prev.inquiries.map((inq) => {
        if (inq.id !== inquiryId) return inq;
        const updated: StudentInquiry = {
          ...inq,
          adminReply: replyText.trim(),
          repliedAt,
          status: 'answered',
          isReplyReadByStudent: false,
        };
        if (isFirebaseLiveConfigured()) {
          void syncInquiryToFirestore(updated);
        }
        return updated;
      }),
    }));
  };

  const deleteInquiry = (inquiryId: string) => {
    setDb((prev) => ({
      ...prev,
      inquiries: prev.inquiries.filter((inq) => inq.id !== inquiryId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteInquiryFromFirestore(inquiryId);
    }
  };

  const markInquiryRepliesRead = (inquiryIds: string[]) => {
    if (inquiryIds.length === 0) return;
    const idSet = new Set(inquiryIds);
    setDb((prev) => ({
      ...prev,
      inquiries: prev.inquiries.map((inq) =>
        idSet.has(inq.id) ? { ...inq, isReplyReadByStudent: true } : inq
      ),
    }));
  };

  // Student Objections Room Actions
  const submitObjection: PlatformContextValue['submitObjection'] = (input) => {
    if (!currentUser || currentUser.role !== 'student') return null;
    if (!input.title.trim() || !input.details.trim()) return null;
    const nowMs = Date.now();
    const createdAt = `${new Date(nowMs).toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    const created: StudentObjection = {
      id: `obj-${nowMs}-${Math.floor(Math.random() * 1000)}`,
      studentId: currentUser.id,
      studentName: currentUser.fullName,
      studentPhone: currentUser.phone,
      trackLabel: getTrackLabel(currentUser.track, db.tracks),
      subStage: `${currentUser.subStage}${
        currentUser.branch
          ? ` · ${currentUser.branch}`
          : currentUser.department
            ? ` · ${currentUser.department}`
            : ''
      }`,
      category: input.category,
      title: input.title.trim(),
      details: input.details.trim(),
      status: 'pending',
      isReplyReadByStudent: true,
      createdAt,
      createdAtMs: nowMs,
    };
    setDb((prev) => ({
      ...prev,
      objections: [created, ...prev.objections],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncObjectionToFirestore(created);
    }
    return created;
  };

  const reviewObjection: PlatformContextValue['reviewObjection'] = (objectionId, updates) => {
    const repliedAt = `${new Date().toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    setDb((prev) => ({
      ...prev,
      objections: prev.objections.map((obj) => {
        if (obj.id !== objectionId) return obj;
        const cleanReply = updates.adminReply !== undefined ? updates.adminReply.trim() : obj.adminReply;
        const updated: StudentObjection = {
          ...obj,
          status: updates.status,
          adminReply: cleanReply || undefined,
          repliedAt: cleanReply ? repliedAt : obj.repliedAt,
          isReplyReadByStudent: false,
        };
        if (isFirebaseLiveConfigured()) {
          void syncObjectionToFirestore(updated);
        }
        return updated;
      }),
    }));
  };

  const deleteObjection = (objectionId: string) => {
    setDb((prev) => ({
      ...prev,
      objections: prev.objections.filter((obj) => obj.id !== objectionId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteObjectionFromFirestore(objectionId);
    }
  };

  const markObjectionRepliesRead = (objectionIds: string[]) => {
    if (objectionIds.length === 0) return;
    const idSet = new Set(objectionIds);
    setDb((prev) => ({
      ...prev,
      objections: prev.objections.map((obj) =>
        idSet.has(obj.id) ? { ...obj, isReplyReadByStudent: true } : obj
      ),
    }));
  };

  // Weekly Live Schedule CRUD
  const addWeeklySlot: PlatformContextValue['addWeeklySlot'] = (input) => {
    const slot: WeeklyLiveSlot = {
      id: `ws-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      dayOfWeek: input.dayOfWeek,
      timeLabel: input.timeLabel.trim(),
      track: input.track,
      subStage: input.subStage.trim() || 'جميع الصفوف',
      branch:
        input.branch && input.branch !== 'جميع الفروع' && input.branch !== 'الجميع'
          ? input.branch.trim()
          : undefined,
      subject: input.subject.trim(),
      note: input.note?.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setDb((prev) => ({
      ...prev,
      weeklySchedule: [...prev.weeklySchedule, slot],
    }));
    if (isFirebaseLiveConfigured()) {
      void syncWeeklySlotToFirestore(slot);
    }
    return slot;
  };

  const updateWeeklySlot: PlatformContextValue['updateWeeklySlot'] = (slotId, updates) => {
    setDb((prev) => ({
      ...prev,
      weeklySchedule: prev.weeklySchedule.map((slot) => {
        if (slot.id !== slotId) return slot;
        const updated: WeeklyLiveSlot = {
          ...slot,
          ...updates,
          timeLabel: updates.timeLabel !== undefined ? updates.timeLabel.trim() : slot.timeLabel,
          subject: updates.subject !== undefined ? updates.subject.trim() : slot.subject,
          branch:
            updates.branch !== undefined
              ? updates.branch === 'جميع الفروع' || updates.branch === 'الجميع' || !updates.branch.trim()
                ? undefined
                : updates.branch.trim()
              : slot.branch,
          note: updates.note !== undefined ? updates.note.trim() || undefined : slot.note,
        };
        if (isFirebaseLiveConfigured()) {
          void syncWeeklySlotToFirestore(updated);
        }
        return updated;
      }),
    }));
  };

  const deleteWeeklySlot = (slotId: string) => {
    setDb((prev) => ({
      ...prev,
      weeklySchedule: prev.weeklySchedule.filter((s) => s.id !== slotId),
    }));
    if (isFirebaseLiveConfigured()) {
      void deleteWeeklySlotFromFirestore(slotId);
    }
  };

  // Breaking Announcement Banner Handlers
  const updateBreakingAnnouncement: PlatformContextValue['updateBreakingAnnouncement'] = (
    updates
  ) => {
    const updatedAt = `${new Date().toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    setDb((prev) => ({
      ...prev,
      breakingAnnouncement: {
        ...prev.breakingAnnouncement,
        ...updates,
        message:
          updates.message !== undefined
            ? updates.message.trim()
            : prev.breakingAnnouncement.message,
        updatedAt,
      },
    }));
  };

  const toggleBreakingAnnouncement = () => {
    const updatedAt = `${new Date().toISOString().slice(0, 10)} ${formatCurrentTimeHHMM()}`;
    setDb((prev) => ({
      ...prev,
      breakingAnnouncement: {
        ...prev.breakingAnnouncement,
        isActive: !prev.breakingAnnouncement.isActive,
        updatedAt,
      },
    }));
  };

  const resetDemoPlatform = () => {
    const fresh = resetDatabase();
    setDb(fresh);
    setLiveQuizRoom(createIdleLiveQuizRoom());
    setCurrentUserId(null);
    setDeviceLockViolation(null);
  };

  return (
    <PlatformContext.Provider
      value={{
        db,
        currentUser,
        activeAppMode,
        isPreviewMode: IS_PREVIEW_MODE,
        isFirebaseLive,
        authAccessToken,
        refreshFromFirestore,
        currentDeviceId,
        deviceLockViolation,
        clearDeviceLockViolation,
        rotateSimulatedDeviceId,
        login,
        registerStudent,
        logout,
        updateMyParentPhone,
        updateStudentParentPhone,
        redeemCode,
        markLessonWatched,
        toggleRecordedLectureWatched,
        saveQuizAttempt,
        recordStudentAttendance,
        addRecordedLecture,
        deleteRecordedLecture,
        addDrawingVideo,
        updateDrawingVideo,
        deleteDrawingVideo,
        addVoiceNote,
        deleteVoiceNote,
        updateExternalBroadcast,
        updateExamAndDailyTip,
        addMinisterialQuestion,
        deleteMinisterialQuestion,
        isSuperAdmin,
        canDelete,
        hasPermission,
        verifyTeacherPin,
        getTrackName,
        addModerator,
        updateModerator,
        toggleModeratorActive,
        deleteModerator,
        addTrack,
        updateTrack,
        deleteTrack,
        generateCodes,
        deleteActivationCode,
        toggleStudentActive,
        resetStudentDevice,
        updateStudentProfile,
        deleteStudent,
        addNewCourse,
        updateCourse,
        deleteCourse,
        addLessonToCourse,
        updateLessonInCourse,
        deleteLessonFromCourse,
        addPdfToCourse,
        updatePdfInCourse,
        deletePdfFromCourse,
        addQuizToCourse,
        updateQuizInCourse,
        deleteQuizFromCourse,
        createAssignment,
        updateAssignment,
        deleteAssignment,
        toggleAssignmentCompleted,
        markAssignmentNotificationsRead,
        liveQuizRoom,
        startLiveQuizRoom,
        sendLiveQuizQuestion,
        submitLiveQuizAnswer,
        endLiveQuizRoom,
        resetLiveQuizRoom,
        markLiveQuizResultsRead,
        addWeeklySlot,
        updateWeeklySlot,
        deleteWeeklySlot,
        updateBreakingAnnouncement,
        toggleBreakingAnnouncement,
        updatePaymentSettings,
        updateStudentDueDate,
        renewStudentSubscription,
        submitRenewalRequest,
        approveRenewalRequest,
        rejectRenewalRequest,
        addStoreItem,
        updateStoreItem,
        deleteStoreItem,
        updateStoreDeliverySettings,
        createStoreOrder,
        updateStoreOrderStatus,
        deleteStoreOrder,
        updateSupportWhatsappNumber,
        updateTeacherCV,
        submitComplaint,
        replyToComplaint,
        updateComplaintStatus,
        deleteComplaint,
        markComplaintRepliesRead,
        submitInquiry,
        replyToInquiry,
        deleteInquiry,
        markInquiryRepliesRead,
        submitObjection,
        reviewObjection,
        deleteObjection,
        markObjectionRepliesRead,
        resetDemoPlatform,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
};

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error('usePlatform must be used within a PlatformProvider');
  }
  return ctx;
}
