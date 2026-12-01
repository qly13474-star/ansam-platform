/**
 * Platform Local Cache & Seed Repository — منصة الأستاذة أنسام الشريفي (الفنون التطبيقية)
 *
 * Provides default seed data for the 4 Applied Arts intensive review & predictions tracks
 * (مادة التغذية، مادة الخياطة، مادة الأناقة، مادة تربية الطفل), plus offline-first
 * localStorage caching paired with real-time Cloud Firestore sync in `src/lib/firebase.ts`.
 */

import {
  ActivationCode,
  AssignmentAudience,
  AttendanceRecord,
  BreakingAnnouncement,
  Course,
  DailyAssignment,
  DrawingVideo,
  ExternalBroadcastSettings,
  Lesson,
  MinisterialQuestion,
  PaymentSettings,
  PdfNote,
  QuizAttempt,
  RecordedLecture,
  RenewalRequest,
  StoreDeliverySettings,
  StoreItem,
  StoreOrder,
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
import { getCurrentDeviceId } from './deviceLock';

import heroBannerImg from '../assets/images/ansam_hero_banner_1796072993791.jpg';
import nutritionCoverImg from '../assets/images/course_nutrition_cover_1796072994282.jpg';
import sewingCoverImg from '../assets/images/course_sewing_cover_1796072995692.jpg';
import eleganceCoverImg from '../assets/images/course_elegance_cover_1796072997078.jpg';
import childcareCoverImg from '../assets/images/course_childcare_cover_1796072997257.jpg';

export const HERO_BANNER_IMAGE = heroBannerImg;

export const TRACK_OPTIONS: TrackOption[] = [
  {
    id: 'nutrition',
    label: 'مادة التغذية',
    shortLabel: 'مادة التغذية',
    description:
      'دورة المراجعة المركزة وحل أهم المرشحات الوزارية لمادة التغذية — العناصر الغذائية، الفيتامينات، وتخطيط الوجبات الصحية.',
    subStages: ['السادس فنون تطبيقية (وزاري)', 'دورة المراجعة المركزة', 'حل أهم المرشحات الوزارية'],
    subjects: [
      'العناصر الغذائية الأساسية',
      'الفيتامينات والمعادن',
      'تخطيط الوجبات المتوازنة',
      'التغذية العلاجية والمرشحات',
    ],
    coverImage: nutritionCoverImg,
  },
  {
    id: 'sewing',
    label: 'مادة الخياطة',
    shortLabel: 'مادة الخياطة',
    description:
      'دورة المراجعة المركزة وحل أهم المرشحات لمادة الخياطة — أخذ القياسات، رسم الباترون الأساسي، التفصيل، والغرز الوزارية.',
    subStages: ['السادس فنون تطبيقية (وزاري)', 'دورة المراجعة المركزة', 'حل أهم المرشحات الوزارية'],
    subjects: [
      'أخذ القياسات والباترون الأساسي',
      'التفصيل وتشكيل الأكمام والياقات',
      'ماكنة الخياطة والغرز الأساسية',
      'مرشحات الخياطة الوزارية',
    ],
    coverImage: sewingCoverImg,
  },
  {
    id: 'elegance',
    label: 'مادة الأناقة',
    shortLabel: 'مادة الأناقة',
    description:
      'دورة المراجعة المركزة وحل أهم المرشحات لمادة الأناقة — نظرية الألوان، خطوط التصميم، تنسيق الأزياء، والمظهر المتكامل.',
    subStages: ['السادس فنون تطبيقية (وزاري)', 'دورة المراجعة المركزة', 'حل أهم المرشحات الوزارية'],
    subjects: [
      'نظرية الألوان وتنسيق الملابس',
      'خطوط التصميم وشكل القوام',
      'اختيار الأقمشة والإكسسوارات',
      'مرشحات الأناقة الوزارية',
    ],
    coverImage: eleganceCoverImg,
  },
  {
    id: 'childcare',
    label: 'مادة تربية الطفل',
    shortLabel: 'مادة تربية الطفل',
    description:
      'دورة المراجعة المركزة وحل أهم المرشحات لمادة تربية الطفل — مراحل النمو، التغذية والرعاية الصحية، والأساليب التربوية السليمة.',
    subStages: ['السادس فنون تطبيقية (وزاري)', 'دورة المراجعة المركزة', 'حل أهم المرشحات الوزارية'],
    subjects: [
      'مراحل نمو الطفل المبكر',
      'الرعاية الصحية وتغذية الرضيع',
      'التوجيه التربوي وبناء الشخصية',
      'مرشحات تربية الطفل الوزارية',
    ],
    coverImage: childcareCoverImg,
  },
];

export function cloneDefaultTracks(): TrackOption[] {
  return TRACK_OPTIONS.map((t) => ({
    ...t,
    subStages: [...t.subStages],
    branches: t.branches ? [...t.branches] : undefined,
    departments: t.departments ? [...t.departments] : undefined,
    subjects: t.subjects ? [...t.subjects] : [],
  }));
}

export function getTrackLabel(track: TrackId, tracks?: TrackOption[]): string {
  const source = tracks && tracks.length > 0 ? tracks : TRACK_OPTIONS;
  return source.find((item) => item.id === track)?.label ?? track;
}

export function getTrackCover(track: TrackId, tracks?: TrackOption[]): string {
  const source = tracks && tracks.length > 0 ? tracks : TRACK_OPTIONS;
  return source.find((item) => item.id === track)?.coverImage ?? 'auto';
}

export function getAudienceLabel(audience: AssignmentAudience, tracks?: TrackOption[]): string {
  const source = tracks && tracks.length > 0 ? tracks : TRACK_OPTIONS;
  const found = source.find((t) => t.id === audience);
  if (found) return found.label;
  if (audience === 'nutrition') return 'مادة التغذية';
  if (audience === 'sewing') return 'مادة الخياطة';
  if (audience === 'elegance') return 'مادة الأناقة';
  if (audience === 'childcare') return 'مادة تربية الطفل';
  return audience;
}

export function getTrackForAudience(audience: AssignmentAudience, tracks?: TrackOption[]): TrackId {
  const source = tracks && tracks.length > 0 ? tracks : TRACK_OPTIONS;
  const found = source.find((t) => t.id === audience);
  if (found) return found.id;
  return audience;
}

export function isAssignmentForStudent(
  assignment: DailyAssignment,
  student: UserProfile
): boolean {
  const targetTrack = assignment.track || getTrackForAudience(assignment.audience);
  if (student.track !== targetTrack) {
    return false;
  }

  if (
    assignment.subStage &&
    assignment.subStage !== 'جميع الصفوف' &&
    assignment.subStage !== 'الكل' &&
    student.subStage !== assignment.subStage
  ) {
    return false;
  }

  const studentSpec = student.branch || student.department;
  if (
    assignment.branch &&
    assignment.branch !== 'جميع الفروع' &&
    assignment.branch !== 'الجميع' &&
    assignment.branch !== 'الكل' &&
    studentSpec &&
    studentSpec !== assignment.branch
  ) {
    return false;
  }

  return true;
}

export function getRelativeDateISO(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const STORAGE_KEY = 'ansam_academy_db_v1';

export const DEFAULT_TEACHER_CV: TeacherCV = {
  fullName: 'أنسام الشريفي',
  academicTitle: 'أستاذة متخصصة في الفنون التطبيقية ودورات المراجعة المركزة والمرشحات الوزارية',
  specialization: 'الفنون التطبيقية — التغذية، الخياطة، الأناقة، وتربية الطفل',
  subjectsTaught: [
    'مادة التغذية — السادس فنون تطبيقية (المراجعة المركزة والمرشحات)',
    'مادة الخياطة — السادس فنون تطبيقية (الباترون والتفصيل الوزاري)',
    'مادة الأناقة — السادس فنون تطبيقية (الألوان وتنسيق الأزياء)',
    'مادة تربية الطفل — السادس فنون تطبيقية (الرعاية والنمو التربوي)',
  ],
  degree: 'بكالوريوس الفنون التطبيقية والاقتصاد المنزلي — تخصص تصميم الأزياء والعلوم الأسرية',
  qualifications:
    'اختصاص متقدم في مناهج الفنون التطبيقية الوزارية · إعداد الملازم والمرشحات الذهبية المركّزة · خبرة متميزة في التدريس الحضوري والإلكتروني التفاعلي وتبسيط الأسئلة الوزارية.',
  age: '35 سنة',
  yearsExperience: 'أكثر من 10 سنوات في تدريس الفنون التطبيقية والمراجعة المركزة',
  governorate: 'بغداد',
  area: 'بغداد — التدريس الإلكتروني والحضوري',
  instituteAddress: 'بغداد — دورات المراجعة المركزة الإلكترونية والحضورية لجميع محافظات العراق',
  bio: 'طريقكِ نحو النجاح والتفوق يبدأ بخطوة واثقة. أعمل على مرافقة طالبات الفنون التطبيقية بأسلوب واضح ومنظّم يجمع بين الشرح المبسط، المراجعة المركّزة، وحل أهم المرشحات والأسئلة الوزارية المتكررة في مواد التغذية والخياطة والأناقة وتربية الطفل لضمان أعلى الدرجات.',
  achievements: [
    'تأهيل مئات الطالبات لتحقيق الدرجات الكاملة والمعدلات العالية في الامتحانات الوزارية لقسم الفنون التطبيقية.',
    'إعداد سلسلة ملازم ومرشحات «الأستاذة أنسام الشريفي» المركّزة والشاملة لأهم الأسئلة الوزارية المتوقعة.',
    'تنظيم دورات مراجعة مركّزة مكثّفة مع اختبارات مؤقّتة وبثوث مباشرة أسبوعية للمتابعة المستمرة.',
    'تحقيق نسب نجاح متفوقة في مواد التغذية، الخياطة، الأناقة، وتربية الطفل في بغداد والمحافظات.',
  ],
  phone: '07819881629',
  whatsapp: '07819881629',
  telegram: 'https://t.me/ansam_applied_arts',
  instagram: 'https://instagram.com/ansam.appliedarts',
  facebook: 'https://facebook.com/ansam.appliedarts',
  updatedAt: '2026-11-30',
};

export const DEFAULT_STORE_DELIVERY_SETTINGS: StoreDeliverySettings = {
  baghdadFeeIqd: 5000,
  provincesFeeIqd: 8000,
  estimatedDeliveryText: 'التوصيل السريع خلال 24 – 48 ساعة لجميع محافظات العراق',
};

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  cardNumber: '5399 4810 2274 8891',
  cardType: 'ماستر كارد الرافدين / سوبر كي (QiCard)',
  cardHolderName: 'أنسام الشريفي',
  whatsappNumber: '07819881629',
  monthlyFeeIqd: 50000,
  gracePeriodDays: 5,
};

const DEMO_RECEIPT_SVG_DATA_URL =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="280" viewBox="0 0 440 280">
      <rect width="440" height="280" rx="16" fill="#0d1f22"/>
      <rect x="16" y="16" width="408" height="248" rx="12" fill="#FFFFFF"/>
      <rect x="16" y="16" width="408" height="54" rx="12" fill="#132a2e"/>
      <text x="404" y="49" text-anchor="end" font-family="sans-serif" font-size="16" font-weight="bold" fill="#d4a373">إيصال تحويل ماستر كارد / سوبر كي</text>
      <text x="404" y="102" text-anchor="end" font-family="sans-serif" font-size="13" fill="#475569">تمت عملية التحويل بنجاح</text>
      <text x="404" y="134" text-anchor="end" font-family="sans-serif" font-size="22" font-weight="bold" fill="#0d1f22">50,000 د.ع</text>
      <line x1="36" y1="154" x2="404" y2="154" stroke="#E2E8F0" stroke-width="1"/>
      <text x="404" y="182" text-anchor="end" font-family="sans-serif" font-size="12" fill="#334155">المرسلة: مريم كاظم الموسوي (مادة التغذية)</text>
      <text x="404" y="208" text-anchor="end" font-family="sans-serif" font-size="12" fill="#334155">إلى بطاقة: أنسام الشريفي (**** 8891)</text>
      <text x="404" y="236" text-anchor="end" font-family="monospace" font-size="11" fill="#1f5c59">REF #QI-98421077 · VERIFIED</text>
    </svg>`
  );

export const DEFAULT_BREAKING_ANNOUNCEMENT: BreakingAnnouncement = {
  id: 'ann-demo-1',
  message:
    'تنبيه من الأستاذة أنسام الشريفي: تم تفعيل قسم المحاضرات المسجلة وبنك الأسئلة الوزارية للمواد الأربع — تابعي محاضراتكِ أولاً بأول لضمان الدرجة الكاملة.',
  isActive: true,
  targetTrack: 'all',
  updatedAt: '2026-11-30 14:30',
};

export const DEFAULT_EXTERNAL_BROADCAST: ExternalBroadcastSettings = {
  isActive: false,
  title: 'بث مباشر لمراجعة المرشحات الوزارية مع الأستاذة أنسام الشريفي',
  url: '',
  platformName: 'تلكرام / Google Meet',
  updatedAt: '2026-12-01',
};

export const DEFAULT_EXAM_TARGET_DATE = '2027-06-15T07:00:00';
export const DEFAULT_EXAM_COUNTDOWN_TITLE = 'الامتحانات الوزارية — السادس فنون تطبيقية';
export const DEFAULT_DAILY_TIP_TEXT =
  'ابدئي يومكِ بمراجعة فصل واحد مع حل ٣ أسئلة وزارية بتركيز عالٍ؛ الاستمرارية اليومية الهادئة هي سرّ الدرجة الكاملة في الفنون التطبيقية.';

export const DEFAULT_MINISTERIAL_QUESTIONS: MinisterialQuestion[] = [
  {
    id: 'mq-nut-1',
    subjectId: 'nutrition',
    subjectLabel: 'مادة التغذية',
    yearTerm: '2024 الدور الأول',
    questionText: 'عدّدي أهم وظائف البروتينات في جسم الإنسان مع ذكر مصدرين نباتي وحيواني.',
    modelAnswer:
      '1) بناء الخلايا والأنسجة وتعويض التالف منها.\n2) تكوين الإنزيمات والهرمونات والأجسام المضادة للمناعة.\n3) إمداد الجسم بالطاقة عند نقص الكربوهيدرات والدهون.\n• مصدر حيواني: البيض، اللحوم، الحليب ومشتقاته.\n• مصدر نباتي: العدس، الباقلاء، الحمص، والمكسرات.',
    isCandidate: true,
    createdAt: '2026-11-30',
  },
  {
    id: 'mq-sew-1',
    subjectId: 'sewing',
    subjectLabel: 'مادة الخياطة',
    yearTerm: '2024 الدور الثاني',
    questionText: 'ما الشروط الواجب مراعاتها عند أخذ القياسات الصحيحة لرسم الباترون الأساسي؟',
    modelAnswer:
      '1) ارتداء ملابس خفيفة ومضبوطة على الجسم دون زيادة.\n2) الوقوف باعتدال واستقامة دون شد البطن أو انحناء الظهر.\n3) ربط شريط رفيع حول خط الخصر الطبيعي لتحديد الطول بدقة.\n4) استخدام شريط قياس غير مطاطي وبشدّ معتدل غير ضيق ولا مرتخٍ.',
    isCandidate: true,
    createdAt: '2026-11-30',
  },
  {
    id: 'mq-elg-1',
    subjectId: 'elegance',
    subjectLabel: 'مادة الأناقة',
    yearTerm: '2023 الدور الأول',
    questionText: 'ما تأثير الخطوط العمودية والخطوط الأفقية في تصميم الأزياء على مظهر القوام؟',
    modelAnswer:
      '• الخطوط العمودية: تمنح إحساساً بالطول والرشاقة لأنها توجه نظر العين للأعلى والأسفل، وتناسب صاحبات القامة القصيرة أو الممتلئة.\n• الخطوط الأفقية: تمنح إحساساً بالعرض والامتلاء وتقلل من إيحاء الطول، لذا تناسب القامة الطويلة والنحيفة.',
    isCandidate: true,
    createdAt: '2026-11-30',
  },
  {
    id: 'mq-chd-1',
    subjectId: 'childcare',
    subjectLabel: 'مادة تربية الطفل',
    yearTerm: '2024 الدور التمهيدي',
    questionText: 'ما أهمية اللعب في تنمية شخصية الطفل في مرحلة الطفولة المبكرة؟',
    modelAnswer:
      '1) تنمية العضلات الكبرى والدقيقة والتآزر الحركي.\n2) تطوير القدرات العقلية والخيال والانتباه وحل المشكلات.\n3) تعليم التعاون والمشاركة واحترام القواعد الاجتماعية.\n4) التفريغ الانفعالي وبناء الثقة بالنفس.',
    isCandidate: true,
    createdAt: '2026-11-30',
  },
];

export interface PlatformDatabase {
  tracks: TrackOption[];
  users: UserProfile[];
  courses: Course[];
  recordedLectures: RecordedLecture[];
  drawingVideos: DrawingVideo[];
  voiceNotes: VoiceNote[];
  ministerialQuestions: MinisterialQuestion[];
  activationCodes: ActivationCode[];
  quizAttempts: QuizAttempt[];
  watchedLessons: Record<string, string[]>;
  assignments: DailyAssignment[];
  completedAssignments: Record<string, string[]>;
  readAssignmentNotifications: Record<string, string[]>;
  liveQuizResults: StudentLiveQuizResult[];
  paymentSettings: PaymentSettings;
  renewalRequests: RenewalRequest[];
  storeItems: StoreItem[];
  storeDeliverySettings: StoreDeliverySettings;
  storeOrders: StoreOrder[];
  teacherCV: TeacherCV;
  complaints: StudentComplaint[];
  inquiries: StudentInquiry[];
  objections: StudentObjection[];
  weeklySchedule: WeeklyLiveSlot[];
  attendanceRecords: AttendanceRecord[];
  breakingAnnouncement: BreakingAnnouncement;
  externalBroadcast: ExternalBroadcastSettings;
  examTargetDate: string;
  examCountdownTitle: string;
  dailyTipText: string;
  dailyTipUpdatedAt: string;
  supportWhatsappNumber: string;
}

function buildInitialDatabase(): PlatformDatabase {
  const currentDevice = getCurrentDeviceId();

  const users: UserProfile[] = [
    {
      id: 'admin-ansam',
      fullName: 'الأستاذة أنسام الشريفي',
      phone: '07819881629',
      username: 'ansam',
      password: '',
      role: 'admin',
      isSuperAdmin: true,
      adminRoleTitle: 'السوبر أدمن — صاحبة المنصة',
      track: 'nutrition',
      subStage: 'الإدارة الأكاديمية',
      deviceId: null,
      isActive: true,
      enrolledCourseIds: [],
      createdAt: '2025-09-01',
      lastLoginAt: '2026-11-30 14:10',
    },
    {
      id: 'mod-demo-store-support',
      fullName: 'نور كريم الدليمي',
      phone: '07719998877',
      username: 'mod1',
      password: 'mod123',
      role: 'admin',
      isSuperAdmin: false,
      adminRoleTitle: 'مسؤولة الملازم والشكاوى',
      permissions: ['store_delivery', 'complaints_inquiries'],
      track: 'nutrition',
      subStage: 'فريق الإدارة والإشراف',
      deviceId: null,
      isActive: true,
      enrolledCourseIds: [],
      createdAt: '2026-11-20',
      lastLoginAt: '2026-11-30 10:15',
    },
    {
      id: 'stu-zainab',
      fullName: 'زينب حيدر الموسوي',
      phone: '07712345678',
      parentPhone: '07704561234',
      password: '123456',
      role: 'student',
      track: 'nutrition',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      deviceId: currentDevice,
      isActive: true,
      enrolledCourseIds: ['crs-nut-review'],
      subscriptionDueDate: getRelativeDateISO(18),
      createdAt: '2026-09-14',
      lastLoginAt: '2026-11-30 13:45',
    },
    {
      id: 'stu-fatima',
      fullName: 'فاطمة محمد الخفاجي',
      phone: '07809876543',
      parentPhone: '07708823451',
      password: '123456',
      role: 'student',
      track: 'sewing',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      deviceId: currentDevice,
      isActive: true,
      enrolledCourseIds: ['crs-sew-review'],
      subscriptionDueDate: getRelativeDateISO(2),
      createdAt: '2026-09-20',
      lastLoginAt: '2026-11-30 12:20',
    },
    {
      id: 'stu-grace-demo',
      fullName: 'مريم كاظم الموسوي',
      phone: '07751234567',
      parentPhone: '07814492011',
      password: '123456',
      role: 'student',
      track: 'elegance',
      subStage: 'دورة المراجعة المركزة',
      deviceId: currentDevice,
      isActive: true,
      enrolledCourseIds: ['crs-elg-review'],
      subscriptionDueDate: getRelativeDateISO(-2),
      createdAt: '2026-09-25',
      lastLoginAt: '2026-11-30 11:40',
    },
    {
      id: 'stu-noor',
      fullName: 'نور الهدى كريم الساعدي',
      phone: '07723456789',
      parentPhone: '07713329800',
      password: '123456',
      role: 'student',
      track: 'childcare',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      deviceId: currentDevice,
      isActive: true,
      enrolledCourseIds: ['crs-chd-review'],
      subscriptionDueDate: getRelativeDateISO(12),
      createdAt: '2026-10-02',
      lastLoginAt: '2026-11-30 11:05',
    },
    {
      id: 'stu-locked-sub',
      fullName: 'سارة أحمد الدليمي',
      phone: '07839876543',
      parentPhone: '07709912400',
      password: '123456',
      role: 'student',
      track: 'nutrition',
      subStage: 'حل أهم المرشحات الوزارية',
      deviceId: currentDevice,
      isActive: true,
      enrolledCourseIds: ['crs-nut-review'],
      subscriptionDueDate: getRelativeDateISO(-7),
      createdAt: '2026-09-10',
      lastLoginAt: '2026-11-29 20:05',
    },
    {
      id: 'stu-zahraa-locked',
      fullName: 'زهراء قاسم الزبيدي',
      phone: '07827766554',
      parentPhone: '07725519088',
      password: '123456',
      role: 'student',
      track: 'sewing',
      subStage: 'دورة المراجعة المركزة',
      deviceId: 'AND-M82R-3190',
      isActive: true,
      enrolledCourseIds: ['crs-sew-review'],
      subscriptionDueDate: getRelativeDateISO(15),
      createdAt: '2026-10-17',
      lastLoginAt: '2026-11-30 10:05',
    },
  ];

  const courses: Course[] = [
    {
      id: 'crs-nut-review',
      title: 'المراجعة المركزة وحل المرشحات — مادة التغذية',
      subtitle: 'شرح شامل ومنظّم لأهم فصول التغذية مع حلول المرشحات الوزارية المتوقعة',
      track: 'nutrition',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      subject: 'مادة التغذية',
      instructor: 'الأستاذة أنسام الشريفي',
      coverImage: nutritionCoverImg,
      description:
        'دورة مراجعة مركّزة تغطي جميع المحاور الوزارية لمادة التغذية بأسلوب مبسّط وسلس، مع التركيز على التعاريف، المقارنات، الفيتامينات والمعادن، وحل أهم الأسئلة المرشحة للامتحان الوزاري.',
      totalHours: '24 ساعة مسجلة',
      priceIqd: 50000,
      lessons: [
        {
          id: 'les-nut-1',
          title: 'المحاضرة 1: العناصر الغذائية الكبرى (الكربوهيدرات، البروتينات، الدهون)',
          duration: '36:20',
          durationSeconds: 2180,
          videoUrl: 'protected://stream/ansam-nut-01',
          description: 'مراجعة مركّزة لوظائف العناصر الغذائية الكبرى ومصادرها وأهم الأسئلة الوزارية الواردة عنها.',
          order: 1,
          priceIqd: 0,
          topics: ['الكربوهيدرات ومصادر الطاقة', 'البروتينات وبناء الأنسجة', 'الدهون والأحماض الدهنية الأساسية'],
          slides: [
            {
              timeSec: 0,
              title: 'العناصر الغذائية الكبرى',
              body: 'تصنف العناصر الغذائية الكبرى إلى كربوهيدرات وبروتينات ودهون، ولكل منها دور حيوي أساسي في جسم الإنسان.',
              formula: 'الطاقة + البناء + الوقاية = غذاء متوازن',
            },
            {
              timeSec: 18,
              title: 'أهم المقارنات الوزارية',
              body: 'المقارنة بين البروتينات الكاملة وغير الكاملة، والدهون المشبعة وغير المشبعة من أكثر الأسئلة تكراراً في الوزاري.',
            },
          ],
        },
        {
          id: 'les-nut-2',
          title: 'المحاضرة 2: الفيتامينات الذائبة في الدهون والماء + أمراض النقص',
          duration: '41:10',
          durationSeconds: 2470,
          videoUrl: 'protected://stream/ansam-nut-02',
          description: 'ملخص ذهبي للفيتامينات (A, D, E, K و B, C) مع جدول مقارن لأعراض النقص وأهم المرشحات.',
          order: 2,
          priceIqd: 15000,
          topics: ['الفيتامينات الذائبة في الدهون', 'الفيتامينات الذائبة في الماء', 'الأمراض الناتجة عن نقص الفيتامينات'],
          slides: [
            {
              timeSec: 0,
              title: 'مقارنة الفيتامينات الوزارية',
              body: 'تُخزّن فيتامينات A, D, E, K في الأنسجة الدهنية والكبد، بينما تُطرح الزيادة من فيتامينات B و C يومياً.',
              formula: 'A, D, E, K (دهون) | B-Complex, C (ماء)',
            },
          ],
        },
        {
          id: 'les-nut-3',
          title: 'المحاضرة 3: حل أهم المرشحات الوزارية وتخطيط الوجبات الصحية',
          duration: '38:45',
          durationSeconds: 2325,
          videoUrl: 'protected://stream/ansam-nut-03',
          description: 'تطبيق عملي لحل نماذج أسئلة وزارية شاملة في تخطيط الوجبات والتغذية العلاجية.',
          order: 3,
          priceIqd: 15000,
          topics: ['تخطيط الوجبات حسب الفئة العمرية', 'حل مرشحات الدور الأول والثاني', 'نصائح الإجابة النموذجية'],
          slides: [
            {
              timeSec: 0,
              title: 'أسس تخطيط الوجبة الغذائية',
              body: 'مراعاة العمر، الجنس، النشاط البدني، والحالة الصحية مع التنوع والاعتدال.',
            },
          ],
        },
      ],
      notes: [
        {
          id: 'pdf-nut-1',
          title: 'ملزمة المراجعة المركزة ومرشحات مادة التغذية — الأستاذة أنسام الشريفي',
          fileUrl: 'protected://pdf/ansam-nutrition-review.pdf',
          pageCount: 3,
          updatedAt: '2026-11-28',
          pages: [
            {
              pageNumber: 1,
              sectionTitle: 'الفصل الأول · العناصر الغذائية',
              heading: 'ملخص العناصر الغذائية الستة والمرشحات الذهبية',
              paragraphs: [
                'تُعد مادة التغذية من أهم مواد الفنون التطبيقية، ويركّز الامتحان الوزاري فيها على التصنيف الدقيق للعناصر الغذائية ووظائفها ومصادرها.',
                'احرصي على حفظ المقارنات بجدول منظم لأنها تضمن الدرجة الكاملة بوضوح وترتيب.',
              ],
              keyPoints: [
                'البروتينات: المسؤولة عن بناء وتجديد الأنسجة ونمو الجسم.',
                'الكربوهيدرات: المصدر الأسرع والأهم لإنتاج الطاقة اليومية.',
                'الفيتامينات والمعادن: عناصر وقائية تنظّم العمليات الحيوية داخل الجسم.',
              ],
            },
            {
              pageNumber: 2,
              sectionTitle: 'الفصل الثاني · الفيتامينات والمعادن',
              heading: 'أهم التعاليل وأمراض النقص المتكررة وزارياً',
              paragraphs: [
                'نقص فيتامين (D) يسبب الكساح عند الأطفال ولين العظام عند الكبار، بينما يسبب نقص فيتامين (C) مرض الإسقربوط.',
                'نقص عنصر الحديد يؤدي إلى فقر الدم، ونقص اليود يسبب تضخم الغدة الدرقية.',
              ],
              keyPoints: [
                'فيتامين A ضروري لسلامة الإبصار ونقصه يسبب العشى الليلي.',
                'الكالسيوم والفوسفور أساسيان لبناء العظام والأسنان.',
              ],
            },
          ],
        },
      ],
      quizzes: [
        {
          id: 'quiz-nut-1',
          title: 'كوز مرشحات مادة التغذية الشامل',
          timeLimitMinutes: 15,
          questions: [
            {
              id: 'q-nut-1',
              question: 'أي من الفيتامينات التالية يذوب في الدهون ويُخزّن في الكبد؟',
              options: ['فيتامين C', 'فيتامين B1', 'فيتامين D', 'فيتامين B12'],
              correctIndex: 2,
              explanation: 'فيتامين D ضمن مجموعة الفيتامينات الذائبة في الدهون (A, D, E, K).',
            },
            {
              id: 'q-nut-2',
              question: 'ما المرض الناتج عن نقص عنصر الحديد في الغذاء؟',
              options: ['فقر الدم', 'العشى الليلي', 'تضخم الغدة الدرقية', 'الكساح'],
              correctIndex: 0,
              explanation: 'الحديد يدخل في تركيب الهيموغلوبين ونقصه يسبب فقر الدم.',
            },
            {
              id: 'q-nut-3',
              question: 'العنصر الغذائي المسؤول بشكل رئيسي عن بناء الأنسجة وترميم الخلايا هو:',
              options: ['الألياف', 'البروتينات', 'الماء فقط', 'الأملاح فقط'],
              correctIndex: 1,
              explanation: 'البروتينات تتكون من أحماض أمينية أساسية لبناء ونمو الأنسجة.',
            },
          ],
        },
      ],
    },
    {
      id: 'crs-sew-review',
      title: 'المراجعة المركزة وحل المرشحات — مادة الخياطة',
      subtitle: 'الباترون الأساسي، أخذ القياسات، التفصيل، والغرز الوزارية بأسلوب تطبيقي واضح',
      track: 'sewing',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      subject: 'مادة الخياطة',
      instructor: 'الأستاذة أنسام الشريفي',
      coverImage: sewingCoverImg,
      description:
        'دورة مركزة شاملة لمادة الخياطة تشرح خطوات رسم الباترون الأساسي وقواعد أخذ القياسات والقص الصحيح ومعالجة أعطال ماكنة الخياطة مع حل أهم الأسئلة والمرشحات الوزارية.',
      totalHours: '26 ساعة مسجلة',
      priceIqd: 50000,
      lessons: [
        {
          id: 'les-sew-1',
          title: 'المحاضرة 1: قواعد أخذ القياسات ورسم الباترون الأساسي',
          duration: '40:15',
          durationSeconds: 2415,
          videoUrl: 'protected://stream/ansam-sew-01',
          description: 'شرح دقيق لأخذ قياسات الجسم الأساسية وتحويلها إلى خطوط الباترون بدون أخطاء.',
          order: 1,
          priceIqd: 0,
          topics: ['محيط الصدر والخصر والأرداف', 'أطوال الباترون الأساسية', 'إضافة مقدار الراحة والخياطة'],
          slides: [
            {
              timeSec: 0,
              title: 'شروط أخذ القياسات الدقيقة',
              body: 'استعمال شريط قياس غير متمدد، الوقوف بوضعية مستقيمة، وتحديد خط الخصر بدقة قبل القياس.',
            },
          ],
        },
        {
          id: 'les-sew-2',
          title: 'المحاضرة 2: الغرز اليدوية وأعطال ماكنة الخياطة (مرشحات وزارية)',
          duration: '35:30',
          durationSeconds: 2130,
          videoUrl: 'protected://stream/ansam-sew-02',
          description: 'أنواع الغرز اليدوية المؤقتة والدائمة وأسباب انقطاع الخيط وتجمعه وطرق المعالجة الوزارية.',
          order: 2,
          priceIqd: 15000,
          topics: ['غرزة السراجة واللقطة والبطانية', 'تنظيم شد الخيط', 'اختيار الإبرة المناسبة لنوع القماش'],
          slides: [
            {
              timeSec: 0,
              title: 'تشخيص أعطال الماكنة وزارياً',
              body: 'تحديد السبب والعلاج لكل عطل (انقطاع الخيط العلوي، تفويت الغرز، تجميع الخيط أسفل القماش).',
            },
          ],
        },
      ],
      notes: [
        {
          id: 'pdf-sew-1',
          title: 'ملزمة مرشحات مادة الخياطة والتفصيل — الأستاذة أنسام الشريفي',
          fileUrl: 'protected://pdf/ansam-sewing-review.pdf',
          pageCount: 2,
          updatedAt: '2026-11-28',
          pages: [
            {
              pageNumber: 1,
              sectionTitle: 'أساسيات الباترون والتفصيل',
              heading: 'قواعد القص ووضع الباترون على القماش',
              paragraphs: [
                'يُراعى كي القماش قبل القص ووضعه على سطح مستوٍ مع مطابقة خط النسيج الطولي.',
                'ترك مسافات الخياطة المناسبة (1.5 إلى 2 سم) وتثبيت قطع الباترون بالدبابيس بشكل عمودي.',
              ],
              keyPoints: [
                'غرزة السراجة تُستخدم للتثبيت المؤقت قبل الخياطة بالماكنة.',
                'البنسات تُستخدم لإعطاء القطعة الشكل المجسّم والملائم للقوام.',
              ],
            },
          ],
        },
      ],
      quizzes: [
        {
          id: 'quiz-sew-1',
          title: 'كوز مرشحات مادة الخياطة الوزاري',
          timeLimitMinutes: 15,
          questions: [
            {
              id: 'q-sew-1',
              question: 'ما الغرزة اليدوية المستخدمة لتثبيت قطعتي قماش مؤقتاً قبل الخياطة بالماكنة؟',
              options: ['غرزة السراجة', 'غرزة السلسلة', 'غرزة العروة', 'غرزة الحشو'],
              correctIndex: 0,
              explanation: 'تُستخدم غرزة السراجة لتثبيت الأجزاء مؤقتاً وضبط القياس قبل الخياطة النهائية.',
            },
            {
              id: 'q-sew-2',
              question: 'من أسباب تفويت الغرز أثناء الخياطة بالماكنة:',
              options: [
                'اعوجاج الإبرة أو تركيبها بصورة خاطئة',
                'كي القماش قبل القص',
                'استخدام مقص حاد',
                'رسم الباترون بالقلم الرصاص',
              ],
              correctIndex: 0,
              explanation: 'اعوجاج الإبرة أو عدم ملاءمتها لسمك القماش يؤدي مباشرة إلى تفويت الغرز.',
            },
          ],
        },
      ],
    },
    {
      id: 'crs-elg-review',
      title: 'المراجعة المركزة وحل المرشحات — مادة الأناقة',
      subtitle: 'أسس تصميم الأزياء، دائرة الألوان، وتنسيق المظهر بما يناسب القوام والمناسبة',
      track: 'elegance',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      subject: 'مادة الأناقة',
      instructor: 'الأستاذة أنسام الشريفي',
      coverImage: eleganceCoverImg,
      description:
        'مراجعة مركّزة وشاملة لمادة الأناقة وتصميم الأزياء تغطي عناصر ومبادئ التصميم، نظرية الألوان، اختيار الملابس حسب شكل الجسم والفصول والمناسبات مع حل المرشحات الوزارية.',
      totalHours: '20 ساعة مسجلة',
      priceIqd: 45000,
      lessons: [
        {
          id: 'les-elg-1',
          title: 'المحاضرة 1: عناصر التصميم (الخط، الشكل، الملمس) ودائرة الألوان',
          duration: '34:40',
          durationSeconds: 2080,
          videoUrl: 'protected://stream/ansam-elg-01',
          description: 'فهم تأثير الخطوط الطولية والعرضية والمائلة وتصنيف الألوان الأساسية والثانوية والمحايدة.',
          order: 1,
          priceIqd: 0,
          topics: ['الخطوط وتأثيرها البصري على القوام', 'الألوان الدافئة والباردة والمحايدة', 'التوافق اللوني في الأزياء'],
          slides: [
            {
              timeSec: 0,
              title: 'تأثير الخطوط في الأناقة',
              body: 'الخطوط الطولية تمنح إيحاءً بالطول والرشاقة، بينما الخطوط العرضية تمنح إيحاءً بالاتساع والامتلاء.',
            },
          ],
        },
        {
          id: 'les-elg-2',
          title: 'المحاضرة 2: اختيار الأزياء حسب القوام والمناسبات + حل المرشحات',
          duration: '37:15',
          durationSeconds: 2235,
          videoUrl: 'protected://stream/ansam-elg-02',
          description: 'تطبيقات وزارية في اختيار القصة واللون والخامة المناسبة لكل قوام ومناسبة.',
          order: 2,
          priceIqd: 15000,
          topics: ['أنماط القوام وما يناسبها', 'الأقمشة الصيفية والشتوية', 'حل أهم الأسئلة المرشحة'],
          slides: [
            {
              timeSec: 0,
              title: 'مبادئ الأناقة المتوازنة',
              body: 'التوازن، التناسب، الإيقاع، والتأكيد هي الركائز الأربع لنجاح أي تصميم أنيق.',
            },
          ],
        },
      ],
      notes: [
        {
          id: 'pdf-elg-1',
          title: 'ملزمة المراجعة المركزة ومرشحات مادة الأناقة — الأستاذة أنسام الشريفي',
          fileUrl: 'protected://pdf/ansam-elegance-review.pdf',
          pageCount: 2,
          updatedAt: '2026-11-28',
          pages: [
            {
              pageNumber: 1,
              sectionTitle: 'عناصر ومبادئ الأناقة',
              heading: 'ملخص الألوان وخطوط التصميم الوزارية',
              paragraphs: [
                'الألوان الأساسية هي الأحمر والأصفر والأزرق، ومن مزجها تنتج الألوان الثانوية (البرتقالي، الأخضر، البنفسجي).',
                'الألوان المحايدة مثل الأبيض والأسود والرمادي والبيج تمنح مرونة عالية في تنسيق الملابس.',
              ],
              keyPoints: [
                'الألوان الداكنة والخطوط الطولية تُبرز الرشاقة وتقلل من إيحاء الامتلاء.',
                'البساطة وملاءمة الزي للمناسبة هما عنوان الأناقة الحقيقية.',
              ],
            },
          ],
        },
      ],
      quizzes: [
        {
          id: 'quiz-elg-1',
          title: 'كوز مرشحات مادة الأناقة السريع',
          timeLimitMinutes: 12,
          questions: [
            {
              id: 'q-elg-1',
              question: 'ما الإيحاء البصري الذي تعطيه الخطوط الطولية في تصميم الزي؟',
              options: ['إظهار القوام أكثر طولاً ورشاقة', 'إظهار القوام أقصر وأعرض', 'إخفاء لون القماش', 'لا تأثير لها'],
              correctIndex: 0,
              explanation: 'الخطوط الطولية توجه النظر عمودياً فتُعطي انطباعاً بالطول والنحافة.',
            },
            {
              id: 'q-elg-2',
              question: 'أي من الألوان التالية يُعد من الألوان الدافئة؟',
              options: ['الأزرق والأخضر', 'الأحمر والبرتقالي والأصفر', 'الرمادي والأبيض', 'الأزرق السماوي فقط'],
              correctIndex: 1,
              explanation: 'الألوان الدافئة ترتبط بألوان الشمس والنار مثل الأحمر والبرتقالي والأصفر.',
            },
          ],
        },
      ],
    },
    {
      id: 'crs-chd-review',
      title: 'المراجعة المركزة وحل المرشحات — مادة تربية الطفل',
      subtitle: 'مراحل النمو، الرعاية الصحية، تغذية الطفل، وأسس التوجيه التربوي السليم',
      track: 'childcare',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      subject: 'مادة تربية الطفل',
      instructor: 'الأستاذة أنسام الشريفي',
      coverImage: childcareCoverImg,
      description:
        'دورة مراجعة مركّزة لمادة تربية الطفل تغطي رعاية الأم والطفل، مراحل النمو الجسمي والعقلي والانفعالي، وأسس التربية الإيجابية وحل أهم المرشحات الوزارية.',
      totalHours: '22 ساعة مسجلة',
      priceIqd: 45000,
      lessons: [
        {
          id: 'les-chd-1',
          title: 'المحاضرة 1: مراحل نمو الطفل والرعاية الصحية في الطفولة المبكرة',
          duration: '36:50',
          durationSeconds: 2210,
          videoUrl: 'protected://stream/ansam-chd-01',
          description: 'شرح مركّز لخصائص النمو في مرحلة الرضاعة والطفولة المبكرة وأهمية الرضاعة الطبيعية واللقاحات.',
          order: 1,
          priceIqd: 0,
          topics: ['مظاهر النمو الجسمي والحركي', 'فوائد الرضاعة الطبيعية', 'الوقاية واللقاحات الأساسية'],
          slides: [
            {
              timeSec: 0,
              title: 'أهمية السنوات الأولى في حياة الطفل',
              body: 'تمثل مرحلة الطفولة المبكرة الأساس لتكوين الشخصية وتطور القدرات اللغوية والحركية والاجتماعية.',
            },
          ],
        },
        {
          id: 'les-chd-2',
          title: 'المحاضرة 2: الأساليب التربوية السليمة وحل مرشحات تربية الطفل',
          duration: '33:20',
          durationSeconds: 2000,
          videoUrl: 'protected://stream/ansam-chd-02',
          description: 'مقارنة بين أساليب التنشئة السليمة والخاطئة، ودور اللعب والقدوة الحسنة في تربية الطفل.',
          order: 2,
          priceIqd: 15000,
          topics: ['التشجيع والقدوة الحسنة', 'معالجة المشكلات السلوكية', 'حل نماذج وزارية مرشحة'],
          slides: [
            {
              timeSec: 0,
              title: 'القدوة والحوار في التربية',
              body: 'يتعلم الطفل بالمحاكاة والتقليد أكثر من التلقين؛ لذا تُعد القدوة الحسنة والاحتواء أساس التربية الناجحة.',
            },
          ],
        },
      ],
      notes: [
        {
          id: 'pdf-chd-1',
          title: 'ملزمة المراجعة المركزة ومرشحات تربية الطفل — الأستاذة أنسام الشريفي',
          fileUrl: 'protected://pdf/ansam-childcare-review.pdf',
          pageCount: 2,
          updatedAt: '2026-11-28',
          pages: [
            {
              pageNumber: 1,
              sectionTitle: 'النمو والرعاية التربوية',
              heading: 'ملخص الرضاعة الطبيعية وأسس التنشئة السليمة',
              paragraphs: [
                'يمنح حليب الأم الطفل غذاءً متكاملاً ومناعة طبيعية، كما يعزّز الرابطة العاطفية والأمان النفسي بين الأم وطفلها.',
                'يُعد اللعب الهادف وسيلة تعليمية أساسية لتنمية الإدراك والتفاعل الاجتماعي لدى الطفل.',
              ],
              keyPoints: [
                'التوازن بين الحزم الهادئ والعطف يبني شخصية متزنة وواثقة.',
                'الابتعاد عن المقارنة والسخرية يحفظ ثقة الطفل بنفسه.',
              ],
            },
          ],
        },
      ],
      quizzes: [
        {
          id: 'quiz-chd-1',
          title: 'كوز مرشحات مادة تربية الطفل الشامل',
          timeLimitMinutes: 12,
          questions: [
            {
              id: 'q-chd-1',
              question: 'ما الفائدة الأبرز للرضاعة الطبيعية في الأشهر الستة الأولى للطفل؟',
              options: [
                'توفير غذاء متكامل ومناعة طبيعية وأمان نفسي',
                'تقليل ساعات نوم الطفل فقط',
                'تأخير النطق',
                'لا تختلف عن الغذاء المصنّع',
              ],
              correctIndex: 0,
              explanation: 'حليب الأم يحتوي على جميع العناصر الغذائية المتوازنة والأجسام المضادة اللازمة لمناعة الرضيع.',
            },
            {
              id: 'q-chd-2',
              question: 'أي من الممارسات التالية يُعد أسلوباً تربوياً سليماً في توجيه الطفل؟',
              options: ['القدوة الحسنة والتشجيع الإيجابي', 'النقد القاسي المستمر', 'المقارنة الدائمة بأقرانه', 'التجاهل التام'],
              correctIndex: 0,
              explanation: 'التشجيع الإيجابي والقدوة الحسنة يعززان السلوك القويم وثقة الطفل بنفسه.',
            },
          ],
        },
      ],
    },
  ];

  const activationCodes: ActivationCode[] = [
    {
      id: 'code-1',
      code: 'ANS-NUT-2026-A1',
      courseId: 'crs-nut-review',
      track: 'nutrition',
      isUsed: false,
      createdAt: '2026-11-20',
    },
    {
      id: 'code-2',
      code: 'ANS-SEW-2026-B2',
      courseId: 'crs-sew-review',
      track: 'sewing',
      isUsed: false,
      createdAt: '2026-11-22',
    },
    {
      id: 'code-3',
      code: 'ANS-ELG-2026-C3',
      courseId: 'crs-elg-review',
      track: 'elegance',
      isUsed: false,
      createdAt: '2026-11-24',
    },
    {
      id: 'code-4',
      code: 'ANS-CHD-2026-D4',
      courseId: 'crs-chd-review',
      track: 'childcare',
      isUsed: false,
      createdAt: '2026-11-26',
    },
  ];

  const quizAttempts: QuizAttempt[] = [
    {
      id: 'att-nut-1',
      quizId: 'quiz-nut-1',
      courseId: 'crs-nut-review',
      studentId: 'stu-zainab',
      studentName: 'زينب حيدر الموسوي',
      studentPhone: '07712345678',
      track: 'nutrition',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      score: 3,
      total: 3,
      percentage: 100,
      timeSpentSeconds: 95,
      completedAt: '2026-11-28 19:20',
    },
    {
      id: 'att-sew-1',
      quizId: 'quiz-sew-1',
      courseId: 'crs-sew-review',
      studentId: 'stu-fatima',
      studentName: 'فاطمة محمد الخفاجي',
      studentPhone: '07809876543',
      track: 'sewing',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      score: 2,
      total: 2,
      percentage: 100,
      timeSpentSeconds: 82,
      completedAt: '2026-11-29 20:10',
    },
  ];

  const todayStr = getRelativeDateISO(0);
  const tomorrowStr = getRelativeDateISO(1);

  const assignments: DailyAssignment[] = [
    {
      id: 'asg-nut-1',
      title: 'تحضير مراجعة الفيتامينات وأمراض النقص — مادة التغذية',
      details:
        'مراجعة جدول الفيتامينات الذائبة في الدهون والماء وحل الأسئلة الخمسة الأولى من مرشحات الفصل الثاني قبل البث المباشر.',
      audience: 'nutrition',
      track: 'nutrition',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      subject: 'مادة التغذية',
      dueDate: todayStr,
      priority: 'urgent',
      createdAt: `${todayStr} 10:00`,
    },
    {
      id: 'asg-sew-1',
      title: 'تحضير الباترون الأساسي والغرز اليدوية — مادة الخياطة',
      details:
        'كتابة خطوات أخذ القياسات الخمسة الأساسية ومراجعة أسباب وعلاج أعطال ماكنة الخياطة المتكررة وزارياً.',
      audience: 'sewing',
      track: 'sewing',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      subject: 'مادة الخياطة',
      dueDate: tomorrowStr,
      priority: 'urgent',
      createdAt: `${todayStr} 11:30`,
    },
    {
      id: 'asg-elg-1',
      title: 'تحضير دائرة الألوان وتنسيق القوام — مادة الأناقة',
      details:
        'تلخيص الفرق بين الألوان الأساسية والثانوية والمحايدة وتطبيقات الخطوط الطولية والعرضية في الأزياء.',
      audience: 'elegance',
      track: 'elegance',
      subStage: 'جميع الصفوف',
      subject: 'مادة الأناقة',
      dueDate: tomorrowStr,
      priority: 'normal',
      createdAt: `${todayStr} 12:15`,
    },
    {
      id: 'asg-chd-1',
      title: 'تحضير مراحل النمو والرضاعة الطبيعية — مادة تربية الطفل',
      details:
        'مراجعة فوائد الرضاعة الطبيعية ومبادئ التربية الإيجابية والقدوة الحسنة استعداداً للكوز الأسبوعي.',
      audience: 'childcare',
      track: 'childcare',
      subStage: 'جميع الصفوف',
      subject: 'مادة تربية الطفل',
      dueDate: tomorrowStr,
      priority: 'normal',
      createdAt: `${todayStr} 13:00`,
    },
  ];

  const storeItems: StoreItem[] = [
    {
      id: 'store-nut-1',
      title: 'ملزمة المرشحات الذهبية المركّزة — مادة التغذية',
      subject: 'مادة التغذية',
      track: 'nutrition',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      category: 'predictions',
      description:
        'طباعة ليزرية ملونة فاخرة تضم ملخص المنهج بالكامل مع جداول الفيتامينات والمقارنات وأهم المرشحات الوزارية المحلولة.',
      priceIqd: 12000,
      coverImage: nutritionCoverImg,
      pagesInfo: '68 صفحة · طباعة ملونة فاخرة',
      inStock: true,
      createdAt: '2026-11-15',
    },
    {
      id: 'store-sew-1',
      title: 'ملزمة المراجعة المركزة ومرشحات مادة الخياطة',
      subject: 'مادة الخياطة',
      track: 'sewing',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      category: 'booklet',
      description:
        'شرح مصوّر لخطوات رسم الباترون وأخذ القياسات والغرز الأساسية مع حلول جميع الأسئلة الوزارية والمرشحات.',
      priceIqd: 12000,
      coverImage: sewingCoverImg,
      pagesInfo: '74 صفحة · رسوم توضيحية دقيقة',
      inStock: true,
      createdAt: '2026-11-16',
    },
    {
      id: 'store-elg-1',
      title: 'ملزمة المرشحات الوزارية — مادة الأناقة وتصميم الأزياء',
      subject: 'مادة الأناقة',
      track: 'elegance',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      category: 'predictions',
      description:
        'تشمل دائرة الألوان الملونة، خطوط التصميم، اختيار الأزياء حسب القوام، وأهم الأسئلة الوزارية المتوقعة.',
      priceIqd: 10000,
      coverImage: eleganceCoverImg,
      pagesInfo: '56 صفحة · ألوان توضيحية كاملة',
      inStock: true,
      createdAt: '2026-11-18',
    },
    {
      id: 'store-chd-1',
      title: 'ملزمة المراجعة المركزة — مادة تربية الطفل',
      subject: 'مادة تربية الطفل',
      track: 'childcare',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      category: 'booklet',
      description:
        'تلخيص شامل ومرتّب بنقاط واضحة لجميع فصول تربية الطفل مع حلول الأسئلة الوزارية للسنوات السابقة.',
      priceIqd: 10000,
      coverImage: childcareCoverImg,
      pagesInfo: '60 صفحة · طباعة فاخرة',
      inStock: true,
      createdAt: '2026-11-20',
    },
  ];

  const storeOrders: StoreOrder[] = [
    {
      id: 'ord-demo-1',
      receiptNumber: 'ANS-2026-1041',
      itemId: 'store-nut-1',
      itemTitle: 'ملزمة المرشحات الذهبية المركّزة — مادة التغذية',
      subject: 'مادة التغذية',
      trackLabel: 'مادة التغذية',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      studentId: 'stu-zainab',
      studentName: 'زينب حيدر الموسوي',
      phone: '07712345678',
      governorate: 'بغداد',
      address: 'المنصور — قرب شارع 14 رمضان',
      quantity: 1,
      unitPriceIqd: 12000,
      deliveryFeeIqd: 5000,
      totalIqd: 17000,
      status: 'shipped',
      createdAt: '2026-11-28 15:20',
      updatedAt: '2026-11-29 10:00',
    },
  ];

  const renewalRequests: RenewalRequest[] = [
    {
      id: 'ren-demo-1',
      studentId: 'stu-grace-demo',
      studentName: 'مريم كاظم الموسوي',
      studentPhone: '07751234567',
      trackLabel: 'مادة الأناقة',
      subStage: 'دورة المراجعة المركزة',
      amountIqd: 50000,
      receiptImageDataUrl: DEMO_RECEIPT_SVG_DATA_URL,
      receiptFileName: 'ansam-receipt-demo.svg',
      note: 'تم التحويل عبر ماستر كارد الرافدين لتجديد دورة المراجعة المركزة',
      status: 'pending',
      submittedAt: `${todayStr} 11:20`,
    },
  ];

  const complaints: StudentComplaint[] = [
    {
      id: 'cmp-demo-1',
      studentId: 'stu-fatima',
      studentName: 'فاطمة محمد الخفاجي',
      studentPhone: '07809876543',
      trackLabel: 'مادة الخياطة',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      category: 'lecture',
      details: 'مرحباً ست أنسام، نرجو إضافة فيديو قصير إضافي لتثبيت قياسات حردة الكم في المراجعة المركزة.',
      isPrivateToAdmin: true,
      status: 'pending',
      createdAt: `${todayStr} 09:40`,
    },
  ];

  const inquiries: StudentInquiry[] = [
    {
      id: 'inq-demo-1',
      studentId: 'stu-zainab',
      studentName: 'زينب حيدر الموسوي',
      studentPhone: '07712345678',
      trackLabel: 'مادة التغذية',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      title: 'سؤال عن الفيتامينات الذائبة في الدهون',
      details: 'ست أنسام هل نحفظ جميع أعراض نقص فيتامين (A) و (D) أم النقاط الرئيسية في الملزمة المركّزة؟',
      status: 'answered',
      adminReply:
        'أهلاً عزيزتي زينب، النقاط المحددة في جدول الملزمة المركّزة كافية وشاملة للدرجة الكاملة في الامتحان الوزاري، وركّزي على العشى الليلي والكساح.',
      repliedAt: '2026-11-28 19:05',
      isReplyReadByStudent: false,
      createdAt: '2026-11-28 18:15',
    },
  ];

  const weeklySchedule: WeeklyLiveSlot[] = [
    {
      id: 'slot-nut-sat',
      dayOfWeek: 'السبت',
      timeLabel: '08:00 مساءً',
      track: 'nutrition',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      subject: 'مادة التغذية',
      note: 'بث المراجعة المركزة — العناصر الغذائية والفيتامينات',
      createdAt: todayStr,
    },
    {
      id: 'slot-sew-sun',
      dayOfWeek: 'الأحد',
      timeLabel: '08:00 مساءً',
      track: 'sewing',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      subject: 'مادة الخياطة',
      note: 'بث حل أهم مرشحات الباترون وأعطال الماكنة',
      createdAt: todayStr,
    },
    {
      id: 'slot-elg-tue',
      dayOfWeek: 'الثلاثاء',
      timeLabel: '08:00 مساءً',
      track: 'elegance',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      subject: 'مادة الأناقة',
      note: 'بث نظرية الألوان وتنسيق الأزياء الوزاري',
      createdAt: todayStr,
    },
    {
      id: 'slot-chd-thu',
      dayOfWeek: 'الخميس',
      timeLabel: '08:00 مساءً',
      track: 'childcare',
      subStage: 'السادس فنون تطبيقية (وزاري)',
      subject: 'مادة تربية الطفل',
      note: 'بث مراجعة مراحل النمو وحل المرشحات الشاملة',
      createdAt: todayStr,
    },
  ];

  const attendanceRecords: AttendanceRecord[] = [
    {
      id: 'att-z-1',
      studentId: 'stu-zainab',
      source: 'live_broadcast',
      sessionKey: 'live-nut-1',
      title: 'بث مباشر: مراجعة مادة التغذية',
      dateISO: getRelativeDateISO(-4),
      timestamp: '20:05',
    },
    {
      id: 'att-z-2',
      studentId: 'stu-zainab',
      source: 'course_quiz',
      sessionKey: 'quiz-nut-1',
      title: 'كوز مرشحات مادة التغذية الشامل',
      dateISO: getRelativeDateISO(-2),
      timestamp: '19:20',
    },
    {
      id: 'att-f-1',
      studentId: 'stu-fatima',
      source: 'live_broadcast',
      sessionKey: 'live-sew-1',
      title: 'بث مباشر: مرشحات مادة الخياطة',
      dateISO: getRelativeDateISO(-3),
      timestamp: '20:02',
    },
    {
      id: 'att-n-1',
      studentId: 'stu-noor',
      source: 'live_broadcast',
      sessionKey: 'live-chd-1',
      title: 'بث مباشر: مراجعة مادة تربية الطفل',
      dateISO: getRelativeDateISO(-2),
      timestamp: '20:10',
    },
  ];

  const liveQuizResults: StudentLiveQuizResult[] = [
    {
      id: 'lqr-res-1',
      sessionId: 'lqr-demo-1',
      sessionTitle: 'مسابقة مرشحات التغذية المباشرة',
      audience: 'nutrition',
      courseTitle: 'المراجعة المركزة وحل المرشحات — مادة التغذية',
      studentId: 'stu-zainab',
      studentName: 'زينب حيدر الموسوي',
      totalQuestions: 3,
      correctCount: 3,
      percentage: 100,
      rank: 1,
      totalParticipants: 18,
      levelLabel: 'المستوى الأول (ذهبي)',
      medal: '🥇',
      avgResponseMs: 4200,
      completedAt: `${todayStr} 20:30`,
      isRead: false,
    },
  ];

  return {
    tracks: cloneDefaultTracks(),
    users,
    courses,
    recordedLectures: [],
    drawingVideos: [],
    voiceNotes: [],
    ministerialQuestions: DEFAULT_MINISTERIAL_QUESTIONS.map((q) => ({ ...q })),
    activationCodes,
    quizAttempts,
    watchedLessons: {
      'stu-zainab': ['les-nut-1'],
      'stu-fatima': ['les-sew-1'],
    },
    assignments,
    completedAssignments: {
      'stu-zainab': [],
    },
    readAssignmentNotifications: {},
    liveQuizResults,
    paymentSettings: { ...DEFAULT_PAYMENT_SETTINGS },
    renewalRequests,
    storeItems,
    storeDeliverySettings: { ...DEFAULT_STORE_DELIVERY_SETTINGS },
    storeOrders,
    teacherCV: {
      ...DEFAULT_TEACHER_CV,
      subjectsTaught: [...DEFAULT_TEACHER_CV.subjectsTaught],
      achievements: [...DEFAULT_TEACHER_CV.achievements],
    },
    complaints,
    inquiries,
    objections: [],
    weeklySchedule,
    attendanceRecords,
    breakingAnnouncement: {
      ...DEFAULT_BREAKING_ANNOUNCEMENT,
      updatedAt: `${todayStr} 14:30`,
    },
    externalBroadcast: { ...DEFAULT_EXTERNAL_BROADCAST },
    examTargetDate: DEFAULT_EXAM_TARGET_DATE,
    examCountdownTitle: DEFAULT_EXAM_COUNTDOWN_TITLE,
    dailyTipText: DEFAULT_DAILY_TIP_TEXT,
    dailyTipUpdatedAt: todayStr,
    supportWhatsappNumber: DEFAULT_PAYMENT_SETTINGS.whatsappNumber || '07819881629',
  };
}

export function loadDatabase(): PlatformDatabase {
  if (typeof window === 'undefined') {
    return buildInitialDatabase();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = buildInitialDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as PlatformDatabase;
    const defaults = buildInitialDatabase();
    const migratedUsers = (parsed.users ?? defaults.users).map((u) =>
      u.id === 'admin-ansam' || u.id === 'admin-tabarak'
        ? {
            ...u,
            id: 'admin-ansam',
            fullName: 'الأستاذة أنسام الشريفي',
            phone: '07819881629',
            username: 'ansam',
            password: '',
            role: 'admin' as const,
            isSuperAdmin: true,
            isActive: true,
            adminRoleTitle: u.adminRoleTitle || 'السوبر أدمن — صاحبة المنصة',
          }
        : u
    );
    return {
      ...parsed,
      users: migratedUsers,
      tracks: parsed.tracks && parsed.tracks.length > 0 ? parsed.tracks : cloneDefaultTracks(),
      liveQuizResults: parsed.liveQuizResults ?? [],
      paymentSettings: parsed.paymentSettings ?? { ...DEFAULT_PAYMENT_SETTINGS },
      renewalRequests: parsed.renewalRequests ?? [],
      storeItems: parsed.storeItems ?? [],
      storeDeliverySettings: parsed.storeDeliverySettings ?? {
        ...DEFAULT_STORE_DELIVERY_SETTINGS,
      },
      storeOrders: parsed.storeOrders ?? [],
      teacherCV: parsed.teacherCV ?? {
        ...DEFAULT_TEACHER_CV,
        subjectsTaught: [...DEFAULT_TEACHER_CV.subjectsTaught],
        achievements: [...DEFAULT_TEACHER_CV.achievements],
      },
      complaints: parsed.complaints ?? [],
      inquiries: parsed.inquiries ?? [],
      objections: parsed.objections ?? [],
      weeklySchedule: parsed.weeklySchedule ?? defaults.weeklySchedule,
      attendanceRecords: parsed.attendanceRecords ?? defaults.attendanceRecords,
      breakingAnnouncement: parsed.breakingAnnouncement ?? defaults.breakingAnnouncement,
      recordedLectures: parsed.recordedLectures ?? [],
      drawingVideos: parsed.drawingVideos ?? [],
      voiceNotes: parsed.voiceNotes ?? [],
      ministerialQuestions:
        parsed.ministerialQuestions && parsed.ministerialQuestions.length > 0
          ? parsed.ministerialQuestions
          : defaults.ministerialQuestions,
      externalBroadcast: parsed.externalBroadcast ?? { ...DEFAULT_EXTERNAL_BROADCAST },
      examTargetDate: parsed.examTargetDate ?? DEFAULT_EXAM_TARGET_DATE,
      examCountdownTitle: parsed.examCountdownTitle ?? DEFAULT_EXAM_COUNTDOWN_TITLE,
      dailyTipText: parsed.dailyTipText ?? DEFAULT_DAILY_TIP_TEXT,
      dailyTipUpdatedAt: parsed.dailyTipUpdatedAt ?? defaults.dailyTipUpdatedAt,
      supportWhatsappNumber:
        parsed.supportWhatsappNumber ??
        parsed.paymentSettings?.whatsappNumber ??
        defaults.supportWhatsappNumber,
    };
  } catch {
    return buildInitialDatabase();
  }
}

export function saveDatabase(db: PlatformDatabase): void {
  if (typeof window === 'undefined') return;
  try {
    // Keep localStorage fast & within 5MB quota by omitting heavy Base64 voice blobs (persisted in Cloud Firestore)
    const lightweightDb: PlatformDatabase =
      db.voiceNotes.length > 0 ? { ...db, voiceNotes: [] } : db;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lightweightDb));
  } catch {
    // Storage full or unavailable
  }
}

export function resetDatabase(): PlatformDatabase {
  const initial = buildInitialDatabase();
  saveDatabase(initial);
  return initial;
}

export function createRandomActivationCode(_track?: TrackId, _isLesson = false): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const block = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `ANSAM-${block()}-${block()}`;
}

export function createDefaultLesson(input: {
  title: string;
  duration: string;
  videoUrl: string;
  description: string;
  order: number;
  priceIqd?: number;
}): Lesson {
  return {
    id: `les-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: input.title,
    duration: input.duration || '30:00',
    durationSeconds: 1800,
    videoUrl: input.videoUrl || 'protected://stream/new-lesson',
    description: input.description || 'محاضرة مسجلة ومحمية ضمن دورة المراجعة المركزة.',
    order: input.order,
    priceIqd: Math.max(0, Number(input.priceIqd ?? 0)),
    topics: ['الشرح الأساسي للدرس', 'أهم الأسئلة والمرشحات المحلولة', 'ملخص النقاط الامتحانية'],
    slides: [
      {
        timeSec: 0,
        title: input.title,
        body: input.description || 'شرح تفصيلي لمحاور المحاضرة مع حل أهم المرشحات الوزارية.',
      },
    ],
  };
}

export function createDefaultPdfNote(input: {
  title: string;
  fileUrl: string;
  pageCount: number;
}): PdfNote {
  const safeCount = Math.max(1, Math.min(20, input.pageCount || 2));
  return {
    id: `pdf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: input.title,
    fileUrl: input.fileUrl || 'protected://pdf/custom-note.pdf',
    pageCount: safeCount,
    updatedAt: new Date().toISOString().slice(0, 10),
    pages: Array.from({ length: Math.min(safeCount, 3) }, (_, index) => ({
      pageNumber: index + 1,
      sectionTitle: `${input.title} · صفحة ${index + 1}`,
      heading: index === 0 ? 'ملخص المفاهيم الأساسية' : `مرشحات وتمارين الصفحة ${index + 1}`,
      paragraphs: [
        'هذه الملزمة محمية للعرض الداخلي فقط داخل منصة الأستاذة أنسام الشريفي، ومُعدة بصيغة واضحة ومريحة للمراجعة المركّزة قبل الامتحان.',
        `مصدر الملف المرتبط: ${input.fileUrl || 'مخزن المنصة المحمي'}.`,
      ],
      keyPoints: [
        'راجعي التعاريف والمقارنات الأساسية في بداية كل فصل.',
        'ركّزي على المرشحات الوزارية المكررة والخطوات النموذجية للحل.',
      ],
    })),
  };
}
