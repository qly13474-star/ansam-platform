import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Radio,
  Users,
  Hand,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  CheckCircle2,
  MonitorPlay,
  Presentation,
  PenTool,
  CalendarClock,
  Wifi,
  AlertTriangle,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { firebaseAuth } from '../../lib/firebase';
import { LIVE_LECTURE_SLIDES } from '../../services/livekit';
import { ZegoLiveRoom } from '../common/ZegoLiveRoom';
import { DynamicWatermark } from '../security/DynamicWatermark';
import { PrivacyGuard } from '../security/PrivacyGuard';
import { BackButton } from '../common/BackButton';

interface LiveClassroomProps {
  onLeave: () => void;
  onOpenSchedule?: () => void;
}

export const LiveClassroom: React.FC<LiveClassroomProps> = memo(({ onLeave, onOpenSchedule }) => {
  const {
    currentUser,
    liveSession,
    getTrackName,
    joinLiveBroadcast,
    leaveLiveBroadcast,
    toggleMyRaiseHand,
    sendLiveChatMessage,
    recordStudentAttendance,
  } = usePlatform();

  const [chatText, setChatText] = useState('');
  const [handBusy, setHandBusy] = useState(false);
  const [participantError, setParticipantError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const activeUid = firebaseAuth.currentUser?.uid || currentUser?.id || '';

  const myParticipant = useMemo(
    () =>
      currentUser
        ? liveSession.participants.find(
            (p) =>
              p.id === activeUid ||
              p.id === currentUser.id ||
              (Boolean(currentUser.phone) && p.phone === currentUser.phone)
          )
        : undefined,
    [currentUser, activeUid, liveSession.participants]
  );

  const handRaised = Boolean(myParticipant?.handRaised);
  const micAllowed = Boolean(myParticipant?.micAllowed);
  // Real-time teacher mic control: open if student is individually allowed OR teacher opened mics for everyone
  const canSpeak = micAllowed || !liveSession.allMuted;

  // Register student automatically in Firestore `live_participants/{uid}` on join & clean up on leave
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'student' || !liveSession.isLive) return;
    let active = true;
    void joinLiveBroadcast().then((res) => {
      if (active && !res.ok && res.error) {
        setParticipantError(res.error);
      } else if (active && res.ok) {
        setParticipantError(null);
      }
    });
    return () => {
      active = false;
      leaveLiveBroadcast();
    };
    // Intentionally scoped to active broadcast session ID and auth UID so presence joins once per session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUid, currentUser?.role, liveSession.isLive, liveSession.id]);

  // Smooth scroll chat to latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [liveSession.chatMessages.length]);

  // Automatic Attendance Logging when student joins an active Live Broadcast
  useEffect(() => {
    if (currentUser?.role === 'student' && liveSession.isLive) {
      recordStudentAttendance({
        studentId: currentUser.id,
        source: 'live_broadcast',
        sessionKey: liveSession.id,
        title: `بث مباشر: ${liveSession.title}`,
      });
    }
  }, [
    currentUser?.id,
    currentUser?.role,
    liveSession.isLive,
    liveSession.id,
    liveSession.title,
    recordStudentAttendance,
  ]);

  const handleLeave = useCallback(() => {
    leaveLiveBroadcast();
    onLeave();
  }, [leaveLiveBroadcast, onLeave]);

  const handleToggleRaiseHand = useCallback(async () => {
    if (handBusy) return;
    setHandBusy(true);
    setParticipantError(null);
    try {
      const res = await toggleMyRaiseHand();
      if (!res.ok) {
        setParticipantError(
          res.error || 'تعذر تحديث حالة رفع اليد في قاعدة البيانات. يرجى المحاولة مجدداً.'
        );
      }
    } finally {
      setHandBusy(false);
    }
  }, [handBusy, toggleMyRaiseHand]);

  const handleSend = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!chatText.trim()) return;
      sendLiveChatMessage(chatText);
      setChatText('');
    },
    [chatText, sendLiveChatMessage]
  );

  if (!currentUser) return null;

  const activeSlide =
    LIVE_LECTURE_SLIDES[liveSession.activeSlideIndex] ?? LIVE_LECTURE_SLIDES[0];

  if (!liveSession.isLive) {
    return (
      <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-8 sm:p-12 text-center max-w-2xl mx-auto">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0d1f22] border border-[#d4a373]/25 text-[#d4a373]">
          <Radio className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-extrabold text-white">
          لا يوجد بث مباشر جاري في هذه اللحظة
        </h2>
        <p className="mt-2 text-sm text-slate-300 leading-relaxed font-reading">
          فور بدء الأستاذة أنسام الشريفي للبث المباشر، سيظهر إشعار فوري وبانر الدخول المباشر في الصفحة الرئيسية.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onOpenSchedule && (
            <button
              type="button"
              onClick={onOpenSchedule}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-5 text-xs sm:text-sm font-extrabold text-white hover:brightness-105 whitespace-nowrap"
            >
              <CalendarClock className="h-4 w-4" />
              <span>عرض جدول البث الأسبوعي</span>
            </button>
          )}
          <BackButton onClick={onLeave} label="رجوع" variant="light" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-6 lg:pb-0">
      {/* Live Session Top Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 px-4 sm:px-6 py-3.5 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <BackButton
            onClick={handleLeave}
            label="رجوع"
            variant="dark"
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-red-400">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              <span>بث مباشر الآن</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-300 truncate">{getTrackName(liveSession.track)}</span>
            </div>
            <h1 className="text-sm sm:text-base font-extrabold text-white truncate mt-0.5">
              {liveSession.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs">
          <div className="flex items-center gap-1.5 text-[#d4a373] font-semibold tabular-nums">
            <Users className="h-4 w-4" />
            <span>
              {liveSession.connectedCount} / {liveSession.maxCapacity} طالب
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
            <Wifi className="h-3.5 w-3.5" />
            <span>قاعة البث المباشر (ZEGOCLOUD v2)</span>
          </span>

          {currentUser.role === 'student' && (
            <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>تم تسجيل حضورك</span>
            </span>
          )}
          <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-300">
            <ShieldCheck className="h-4 w-4 text-[#d4a373]" />
            <span>حماية الشاشة مفعّلة</span>
          </span>
        </div>
      </div>

      {/* Main Split: Embedded ZEGOCLOUD Stage + Firestore Slides + Live Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Stage Column */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* Embedded Real Audio/Video Broadcast Room (ZEGOCLOUD Audience + Co-Host Request) */}
          <div className="rounded-2xl overflow-hidden bg-[#0d1f22] border border-[#d4a373]/25">
            <PrivacyGuard active={true} className="relative w-full h-[380px] sm:h-[480px]">
              <DynamicWatermark
                studentName={currentUser.fullName}
                studentPhone={currentUser.phone}
                variant="dark"
              />
              <ZegoLiveRoom
                sessionId={liveSession.id}
                role="student"
                userId={activeUid}
                userName={currentUser.fullName}
              />
            </PrivacyGuard>
          </div>

          {/* Firestore Error Alert Banner (if presence or raise-hand permission fails) */}
          {participantError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 flex items-start gap-2.5 text-xs font-bold text-rose-200"
            >
              <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{participantError}</span>
            </div>
          )}

          {/* Student Controls Bar (Live Mic Status Badge + Raise Hand Toggle) */}
          <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl shrink-0 border ${
                  canSpeak
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-[#0d1f22] border-[#d4a373]/20 text-slate-400'
                }`}
              >
                {canSpeak ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-white">
                    {canSpeak
                      ? 'المايك مفتوح لك الآن — يمكنك التحدث'
                      : 'المايك والكاميرا مكتومان تلقائياً (وضع الاستماع والمشاهدة)'}
                  </p>
                  {canSpeak && (
                    <span className="inline-flex items-center rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[11px] font-extrabold text-emerald-300">
                      مفتوح الآن
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {canSpeak
                    ? 'سمحت الأستاذة أنسام بالمشاركة الصوتية الآن؛ يمكنك استخدام زر طلب المداخلة داخل قاعة البث للتحدث فوراً.'
                    : 'اضغطي على زر طلب المداخلة الصوتية داخل شاشة البث أو «رفع اليد» ليظهر طلبك فوراً لدى الأستاذة أنسام.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={handBusy}
              onClick={() => void handleToggleRaiseHand()}
              className={`w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-5 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 border ${
                handRaised
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/30'
                  : 'bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] border-[#d4a373]/30 text-white hover:brightness-110'
              }`}
            >
              <Hand className="h-4 w-4" />
              <span>
                {handRaised ? 'تم رفع اليد — بانتظار إذن الأستاذة' : 'رفع اليد لطلب التحدث'}
              </span>
            </button>
          </div>

          {/* Synchronized Firestore Lecture Slide / Whiteboard Reference Panel */}
          <div className="rounded-2xl overflow-hidden bg-[#132a2e] border border-[#d4a373]/20 p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-300 pb-2 border-b border-[#d4a373]/15">
              <div className="flex items-center gap-2">
                {liveSession.shareMode === 'slides' && (
                  <Presentation className="h-4 w-4 text-[#d4a373]" />
                )}
                {liveSession.shareMode === 'whiteboard' && (
                  <PenTool className="h-4 w-4 text-[#d4a373]" />
                )}
                {liveSession.shareMode === 'screen' && (
                  <MonitorPlay className="h-4 w-4 text-[#d4a373]" />
                )}
                <span className="font-bold text-white">الشريحة المعروضة حالياً</span>
                <span className="text-slate-400 hidden sm:inline">
                  ·{' '}
                  {liveSession.shareMode === 'slides'
                    ? 'الملزمة التفاعلية المتزامنة'
                    : liveSession.shareMode === 'whiteboard'
                      ? 'السبورة التفاعلية المباشرة'
                      : 'مشاركة شاشة الأستاذة'}
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#d4a373] tabular-nums" dir="ltr">
                LIVE · {liveSession.startedAt}
              </span>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#d4a373]">{activeSlide.label}</p>
              <h2 className="text-base sm:text-xl font-extrabold text-white leading-snug">
                {activeSlide.heading}
              </h2>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200 font-reading leading-relaxed">
                {activeSlide.bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-[#d4a373] font-bold tabular-nums">
                      0{i + 1}.
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div
                dir="ltr"
                className="inline-block rounded-xl bg-[#0d1f22] border border-[#d4a373]/30 px-3.5 py-2 font-mono text-xs font-semibold text-[#d4a373] tabular-nums"
              >
                {activeSlide.formula}
              </div>
            </div>
          </div>
        </div>

        {/* Live Chat Column (Cloud Firestore Real-Time) */}
        <div className="lg:col-span-4 rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 flex flex-col min-h-[420px] max-h-[540px] lg:max-h-[700px] overflow-hidden mb-2 lg:mb-0">
          <div className="px-4 py-3.5 border-b border-[#d4a373]/15 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-white">الدردشة المباشرة مع الأستاذة</h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {liveSession.chatMessages.length} رسالة
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#0d1f22]">
            {liveSession.chatMessages.map((msg) => {
              const isAdmin = msg.senderRole === 'admin';
              return (
                <div
                  key={msg.id}
                  className={`rounded-xl p-3 text-sm ${
                    isAdmin
                      ? 'bg-[#1f5c59]/35 border border-[#d4a373]/30 text-white'
                      : 'bg-[#132a2e] border border-[#d4a373]/20 text-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`text-xs font-bold ${
                        isAdmin ? 'text-[#d4a373]' : 'text-white'
                      }`}
                    >
                      {msg.senderName}
                    </span>
                    <span
                      className="font-mono text-[10px] tabular-nums text-slate-400"
                      dir="ltr"
                    >
                      {msg.timestamp}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed font-reading">{msg.text}</p>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleSend} className="p-3 bg-[#132a2e] border-t border-[#d4a373]/20 flex gap-2">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="اكتب سؤالك للأستاذة أنسام..."
              className="flex-1 min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="إرسال الرسالة"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] text-white hover:brightness-110 shrink-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
});

LiveClassroom.displayName = 'LiveClassroom';
