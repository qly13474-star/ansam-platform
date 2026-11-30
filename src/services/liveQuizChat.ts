import {
  AssignmentAudience,
  LiveQuizLeaderboardEntry,
  LiveQuizParticipant,
  LiveQuizRoomSession,
  UserProfile,
} from '../types';
import { getLevelLabel } from '../utils/quizRanking';
import { formatCurrentTimeHHMM } from './livekit';
import { getTrackForAudience } from './platformData';

const LIVE_QUIZ_ROOM_KEY = 'ansam_academy_live_quiz_room_v1';

export interface PresetQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  durationSeconds: number;
}

export const DEMO_LIVE_QUIZ_QUESTIONS: Record<AssignmentAudience, PresetQuizQuestion[]> = {
  nutrition: [
    {
      question: 'أي مجموعة من الفيتامينات التالية تذوب في الدهون وتُخزّن في الجسم؟',
      options: ['فيتامينات B و C', 'فيتامينات A, D, E, K', 'فيتامين C و B12 فقط', 'فيتامين B6 فقط'],
      correctIndex: 1,
      durationSeconds: 15,
    },
    {
      question: 'ما العنصر الغذائي الأساسي المسؤول عن بناء الأنسجة وتجديد الخلايا في الجسم؟',
      options: ['الكربوهيدرات البسيطة', 'البروتينات', 'الأملاح الصفراوية', 'الألياف غير الذائبة'],
      correctIndex: 1,
      durationSeconds: 15,
    },
    {
      question: 'يؤدي نقص فيتامين (C) الحاد إلى الإصابة بمرض:',
      options: ['الكساح', 'الإسقربوط', 'العشى الليلي', 'فقر الدم الخبيث'],
      correctIndex: 1,
      durationSeconds: 12,
    },
  ],
  sewing: [
    {
      question: 'ما أهمية وضع قطع الباترون بموازاة خط النسيج الطولي (البرسل) عند القص؟',
      options: [
        'لتقليل كمية الخيط فقط',
        'لضمان استقامة القطعة وعدم التفافها أو تمددها بعد الخياطة',
        'لتغيير لون القماش',
        'لتسريع كي القماش فقط',
      ],
      correctIndex: 1,
      durationSeconds: 15,
    },
    {
      question: 'ما نوع الغرزة المستخدمة لتثبيت طبقات القماش مؤقتاً قبل الخياطة بالماكنة؟',
      options: ['غرزة السراجة', 'غرزة السلسلة', 'غرزة الحشو', 'غرزة البطانية'],
      correctIndex: 0,
      durationSeconds: 15,
    },
    {
      question: 'عند قياس محيط الخصر لأخذ قياسات الباترون الأساسي، يجب أن يكون شريط القياس:',
      options: ['مشدوداً جداً', 'مرتخياً بشكل مبالغ فيه', 'مضبوطاً وموازياً للأرض حول أضيق منطقة في الخصر'],
      correctIndex: 2,
      durationSeconds: 12,
    },
  ],
  elegance: [
    {
      question: 'ما الأثر البصري الذي تعطيه الخطوط الطولية في تصميم الملابس؟',
      options: [
        'تُظهر القوام أكثر طولاً ورشاقة',
        'تُظهر القوام أعرض وأقصر',
        'لا تؤثر في المظهر العام',
        'تزيد من حجم الأكتاف فقط',
      ],
      correctIndex: 0,
      durationSeconds: 15,
    },
    {
      question: 'الألوان الأساسية التي لا يمكن الحصول عليها بمزج ألوان أخرى هي:',
      options: [
        'الأخضر والبرتقالي والبنفسجي',
        'الأحمر والأصفر والأزرق',
        'الأبيض والأسود والرمادي',
        'الوردي والسماوي والذهبي',
      ],
      correctIndex: 1,
      durationSeconds: 15,
    },
    {
      question: 'أي من الألوان التالية يُصنّف ضمن الألوان المحايدة التي يسهل تنسيقها مع معظم الأزياء؟',
      options: ['الأحمر القاني والأصفر', 'الأبيض والأسود والرمادي والبيج', 'الأخضر الفسفوري والبرتقالي'],
      correctIndex: 1,
      durationSeconds: 12,
    },
  ],
  childcare: [
    {
      question: 'لماذا يُعد حليب الأم الغذاء الأمثل للطفل في الأشهر الستة الأولى من عمره؟',
      options: [
        'لاحتوائه على العناصر الغذائية المتوازنة والأجسام المضادة الطبيعية',
        'لأنه غني بالسكريات المصنّعة فقط',
        'لأنه يمنع نمو الأسنان المبكر',
        'لأنه يحتوي على الحديد فقط',
      ],
      correctIndex: 0,
      durationSeconds: 15,
    },
    {
      question: 'أي أسلوب تربوي يسهم في بناء ثقة الطفل بنفسه وتنمية شخصيته السليمة؟',
      options: [
        'العقاب المستمر والنقد القاسي',
        'الحوار الهادئ والتشجيع الإيجابي والقدوة الحسنة',
        'الإهمال وعدم المتابعة',
        'المقارنة الدائمة بالآخرين',
      ],
      correctIndex: 1,
      durationSeconds: 15,
    },
    {
      question: 'يُعد اللعب في مرحلة الطفولة المبكرة وسيلة أساسية لـ:',
      options: ['إضاعة الوقت فقط', 'تنمية المهارات الحركية والعقلية والاجتماعية للطفل', 'إرهاق الطفل جسدياً فقط'],
      correctIndex: 1,
      durationSeconds: 12,
    },
  ],
};

const SIMULATED_CLASSMATES_BY_AUDIENCE: Record<
  AssignmentAudience,
  { id: string; name: string; phone: string }[]
> = {
  nutrition: [
    { id: 'sim-nut-1', name: 'فاطمة محمد الخفاجي', phone: '07815544332' },
    { id: 'sim-nut-2', name: 'زهراء قاسم الزبيدي', phone: '07827766554' },
    { id: 'sim-nut-3', name: 'مريم صادق الحسيني', phone: '07708812654' },
    { id: 'sim-nut-4', name: 'نرجس مهدي الشمري', phone: '07812239876' },
    { id: 'sim-nut-5', name: 'تقى حيدر السعدي', phone: '07713389012' },
  ],
  sewing: [
    { id: 'sim-sew-1', name: 'زينب حيدر الموسوي', phone: '07712345678' },
    { id: 'sim-sew-2', name: 'رقية فلاح العامري', phone: '07823451120' },
    { id: 'sim-sew-3', name: 'سارة علي الطائي', phone: '07706678214' },
    { id: 'sim-sew-4', name: 'شهد محمود العاني', phone: '07705412890' },
  ],
  elegance: [
    { id: 'sim-elg-1', name: 'نور الهدى كريم الساعدي', phone: '07723456789' },
    { id: 'sim-elg-2', name: 'دانية ستار العبودي', phone: '07741122334' },
    { id: 'sim-elg-3', name: 'آية علاء الدليمي', phone: '07719920341' },
    { id: 'sim-elg-4', name: 'هدى باسم الكناني', phone: '07825561090' },
  ],
  childcare: [
    { id: 'sim-chd-1', name: 'سارة أحمد الدليمي', phone: '07839876543' },
    { id: 'sim-chd-2', name: 'حنين كاظم الربيعي', phone: '07709988776' },
    { id: 'sim-chd-3', name: 'بنين عباس الجبوري', phone: '07709123487' },
    { id: 'sim-chd-4', name: 'ملاك جاسم البصري', phone: '07817762345' },
  ],
};

export function createIdleLiveQuizRoom(): LiveQuizRoomSession {
  return {
    id: 'lq-idle',
    status: 'idle',
    title: '',
    audience: 'nutrition',
    track: 'nutrition',
    durationMinutes: 15,
    defaultQuestionSeconds: 15,
    startedAt: 0,
    endsAt: 0,
    participants: [],
    questions: [],
    finalLeaderboard: [],
    systemMessages: [],
  };
}

export function buildSimulatedParticipants(
  audience: AssignmentAudience,
  excludeUserId?: string
): LiveQuizParticipant[] {
  const joinedAt = formatCurrentTimeHHMM();
  const base =
    SIMULATED_CLASSMATES_BY_AUDIENCE[audience] ?? SIMULATED_CLASSMATES_BY_AUDIENCE.nutrition;
  return base
    .filter((p) => p.id !== excludeUserId)
    .map((p) => ({
      ...p,
      joinedAt,
      isSimulated: true,
    }));
}

export function getAudienceForStudent(student: UserProfile): AssignmentAudience {
  return student.track;
}

export function isLiveQuizRoomForStudent(
  room: LiveQuizRoomSession,
  student: UserProfile
): boolean {
  if (room.status === 'idle') return false;
  if (room.isDemoPreview) return true;

  const targetTrack = room.track || getTrackForAudience(room.audience);
  if (student.track !== targetTrack) {
    return false;
  }

  if (
    room.subStage &&
    room.subStage !== 'جميع الصفوف' &&
    room.subStage !== 'الكل' &&
    student.subStage !== room.subStage
  ) {
    return false;
  }

  const studentSpec = student.branch || student.department;
  if (
    room.branch &&
    room.branch !== 'جميع الفروع' &&
    room.branch !== 'الجميع' &&
    room.branch !== 'الكل' &&
    studentSpec &&
    studentSpec !== room.branch
  ) {
    return false;
  }

  return true;
}

export function computeLiveQuizLeaderboard(
  room: LiveQuizRoomSession
): LiveQuizLeaderboardEntry[] {
  const totalQuestions = room.questions.length;

  const rawEntries = room.participants.map((participant) => {
    let correctCount = 0;
    let totalResponseMs = 0;
    let answeredCount = 0;

    for (const q of room.questions) {
      const ans = q.answers[participant.id];
      if (ans) {
        answeredCount += 1;
        totalResponseMs += ans.responseTimeMs;
        if (ans.isCorrect) {
          correctCount += 1;
        }
      } else {
        totalResponseMs += q.durationSeconds * 1000;
      }
    }

    const percentage =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const avgResponseMs =
      answeredCount > 0
        ? Math.round(totalResponseMs / Math.max(1, totalQuestions))
        : totalQuestions > 0
          ? Math.round(totalResponseMs / totalQuestions)
          : 0;

    return {
      studentId: participant.id,
      studentName: participant.name,
      studentPhone: participant.phone,
      correctCount,
      totalQuestions,
      percentage,
      avgResponseMs,
      totalResponseMs,
    };
  });

  rawEntries.sort((a, b) => {
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    if (b.percentage !== a.percentage) return b.percentage - a.percentage;
    return a.totalResponseMs - b.totalResponseMs;
  });

  return rawEntries.map((entry, idx) => {
    const level = getLevelLabel(idx);
    return {
      ...entry,
      rank: idx + 1,
      levelLabel: level.label,
      medal: level.medal,
    };
  });
}

export function loadLiveQuizRoom(): LiveQuizRoomSession {
  if (typeof window === 'undefined') return createIdleLiveQuizRoom();
  try {
    const raw = window.localStorage.getItem(LIVE_QUIZ_ROOM_KEY);
    if (!raw) return createIdleLiveQuizRoom();
    const parsed = JSON.parse(raw) as LiveQuizRoomSession;
    if (!parsed || !parsed.status) return createIdleLiveQuizRoom();
    return parsed;
  } catch {
    return createIdleLiveQuizRoom();
  }
}

export function saveLiveQuizRoom(room: LiveQuizRoomSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LIVE_QUIZ_ROOM_KEY, JSON.stringify(room));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLiveQuizTrack(audience: AssignmentAudience) {
  return getTrackForAudience(audience);
}
