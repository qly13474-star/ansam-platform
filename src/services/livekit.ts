/**
 * Live Classroom Configuration & ZEGOCLOUD Room Helpers
 *
 * Uses ZEGOCLOUD UIKit Prebuilt (`@zegocloud/zego-uikit-prebuilt`) in `LiveStreaming` mode
 * for high-stability, low-latency audio/video streaming, camera flipping, screen sharing,
 * and Host-controlled Co-Host microphone permissions directly on GitHub Pages —
 * paired with Cloud Firestore (`live_sessions/active`, `live_chat_messages`, `live_participants`)
 * for synchronized lecture slides, Arabic live chat, real-time attendance, and connected counts.
 */

import { LiveSession, TrackId } from '../types';

export const ZEGO_CONFIG = {
  appID: 412291514,
  serverSecret: '70fc8eca5bc05e2ae18b03c2560e14de',
} as const;

export const LIVEKIT_CONFIG = {
  maxRoomCapacity: 200,
};

function sanitizeZegoIdentifier(rawValue?: string | null, fallback = 'main'): string {
  const cleaned = (rawValue || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return cleaned || fallback;
}

/**
 * Unified ZEGOCLOUD roomID derived from the active Firestore live session ID.
 * Format: `AnsamLive_${sessionId}`
 */
export function buildZegoRoomId(sessionId?: string | null): string {
  return `AnsamLive_${sanitizeZegoIdentifier(sessionId, 'main')}`;
}

/**
 * Generates or sanitizes a unique ZEGOCLOUD userID (non-empty string, max 64 chars).
 */
export function buildZegoUserId(rawUserId?: string | null, role: 'admin' | 'student' = 'student'): string {
  const cleaned = sanitizeZegoIdentifier(rawUserId, '');
  if (cleaned) {
    return cleaned.slice(0, 64);
  }
  const randomSuffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  return `${role === 'admin' ? 'host' : 'student'}_${randomSuffix}`.slice(0, 64);
}

// ============================================================================
// Interactive Lecture Slides & Initial Inactive Session Factory (Cloud Firestore Driven)
// ============================================================================

export interface LiveSlideDeckItem {
  id: string;
  label: string;
  heading: string;
  bullets: string[];
  formula: string;
}

export const LIVE_LECTURE_SLIDES: LiveSlideDeckItem[] = [
  {
    id: 'slide-1',
    label: 'الشريحة 1 من 4 · مراجعة مركزة — التغذية',
    heading: 'العناصر الغذائية الأساسية والفيتامينات الوزارية',
    bullets: [
      'التمييز بين الفيتامينات الذائبة في الدهون (A, D, E, K) والذائبة في الماء (B, C).',
      'أهم أعراض نقص الفيتامينات والمعادن المكررة في الأسئلة الوزارية.',
      'أسس تخطيط الوجبة الغذائية المتوازنة حسب العمر والحالة الصحية.',
    ],
    formula: 'التوازن الغذائي = كربوهيدرات + بروتينات + دهون + فيتامينات + معادن + ماء',
  },
  {
    id: 'slide-2',
    label: 'الشريحة 2 من 4 · مرشحات الخياطة والتفصيل',
    heading: 'قواعد أخذ القياسات ورسم الباترون الأساسي',
    bullets: [
      'طريقة أخذ محيط الصدر والخصر والأرداف بدقة قبل البدء بالقص.',
      'تحديد خط النسيج الطولي لضمان عدم انحراف القطعة بعد الخياطة.',
      'معالجة أبرز أخطاء غرز الماكنة وضبط شد الخيط العلوي والسفلي.',
    ],
    formula: 'دقة الباترون + اختيار القماش المناسب = تفصيل متقن',
  },
  {
    id: 'slide-3',
    label: 'الشريحة 3 من 4 · الأناقة وتربية الطفل',
    heading: 'تناغم الألوان وأسس الرعاية التربوية للطفل',
    bullets: [
      'استخدام دائرة الألوان (المتكاملة، المتجاورة، والمحايدة) في تنسيق الأزياء.',
      'مراعاة خطوط التصميم الطولية والعرضية بما يناسب قوام الجسم.',
      'أهم المراحل النمائية للطفل وأساليب التوجيه الإيجابي والتربية السليمة.',
    ],
    formula: 'الأناقة = بساطة + تناسق لوني + ملاءمة المناسبة',
  },
  {
    id: 'slide-4',
    label: 'الشريحة 4 من 4 · فقرة الأسئلة المباشرة',
    heading: 'مناقشة مرشحات الطالبات والرد على الاستفسارات',
    bullets: [
      'يمكنكنّ الضغط على زر طلب المداخلة الصوتية داخل البث لطلب فتح المايك وطرح السؤال صوتياً.',
      'يتم الإجابة على جميع أسئلة الدردشة وحل الأسئلة الوزارية المهمة قبل الختام.',
      'سيتم رفع تسجيل المراجعة والملزمة المحدّثة في قسم الدورات فور انتهاء البث.',
    ],
    formula: 'سعة القاعة التفاعلية: 200 طالبة · بث محمي بالعلامة المائية',
  },
];

export function buildInitialLiveSession(): LiveSession {
  return {
    id: 'live-room-main',
    isLive: false,
    title: '',
    track: 'nutrition',
    subStage: 'السادس فنون تطبيقية (وزاري)',
    courseId: '',
    startedAt: '',
    connectedCount: 0,
    maxCapacity: LIVEKIT_CONFIG.maxRoomCapacity,
    shareMode: 'slides',
    activeSlideIndex: 0,
    allMuted: true,
    participants: [],
    chatMessages: [],
    lastAnnouncement: undefined,
  };
}

export function formatCurrentTimeHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function isSessionVisibleToTrack(session: LiveSession, track: TrackId): boolean {
  return session.isLive && session.track === track;
}
