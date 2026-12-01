import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Radio,
  Square,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Hand,
  Presentation,
  PenTool,
  MonitorPlay,
  Send,
  Users,
  ChevronRight,
  ChevronLeft,
  Eraser,
  BellRing,
  Video,
  Wifi,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { firebaseAuth } from '../../lib/firebase';
import {
  buildZegoRoomId,
  LIVE_LECTURE_SLIDES,
} from '../../services/livekit';
import { ZegoLiveRoom } from '../common/ZegoLiveRoom';
import { TrackId } from '../../types';

export const TeacherLiveStudio: React.FC = memo(() => {
  const {
    currentUser,
    db,
    liveSession,
    getTrackName,
    startLiveBroadcast,
    endLiveBroadcast,
    setLiveShareMode,
    setLiveSlideIndex,
    toggleParticipantMic,
    muteAllParticipants,
    unmuteAllParticipants,
    sendLiveChatMessage,
  } = usePlatform();

  const [selectedTrack, setSelectedTrack] = useState<TrackId>(liveSession.track);
  const selectedTrackObj = useMemo(
    () => db.tracks.find((t) => t.id === selectedTrack) ?? db.tracks[0],
    [db.tracks, selectedTrack]
  );
  const availableSpecs = useMemo(
    () => selectedTrackObj?.branches ?? selectedTrackObj?.departments ?? [],
    [selectedTrackObj]
  );
  const availableSubjects = useMemo(
    () => selectedTrackObj?.subjects ?? [],
    [selectedTrackObj]
  );

  const [selectedSubStage, setSelectedSubStage] = useState<string>(
    selectedTrackObj?.subStages[0] ?? 'عام'
  );
  const [selectedBranch, setSelectedBranch] = useState<string>('الجميع');
  const [selectedSubject, setSelectedSubject] = useState<string>('');

  const trackCourses = useMemo(
    () => db.courses.filter((c) => c.track === selectedTrack),
    [db.courses, selectedTrack]
  );
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    trackCourses[0]?.id ?? db.courses[0]?.id ?? ''
  );
  const [broadcastTitle, setBroadcastTitle] = useState(
    'مراجعة شاملة وحل أسئلة وزارية مباشرة'
  );
  const [chatInput, setChatInput] = useState('');
  const [notificationSentText, setNotificationSentText] = useState<string | null>(null);
  const [participantTab, setParticipantTab] = useState<'raised' | 'all'>('raised');

  // Interactive HTML5 Whiteboard Canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [penColor, setPenColor] = useState<'#F59E0B' | '#FFFFFF' | '#38BDF8'>('#F59E0B');

  useEffect(() => {
    if (trackCourses.length > 0 && !trackCourses.some((c) => c.id === selectedCourseId)) {
      setSelectedCourseId(trackCourses[0].id);
    }
  }, [trackCourses, selectedCourseId]);

  const handleEndBroadcast = useCallback(() => {
    endLiveBroadcast();
  }, [endLiveBroadcast]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    isDrawingRef.current = true;
    const { x, y } = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
  };

  const clearWhiteboard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const handleStartLive = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const course = db.courses.find((c) => c.id === selectedCourseId);
      const resolvedBranch =
        availableSpecs.length > 0 && selectedBranch !== 'الجميع'
          ? selectedBranch
          : course?.branch;
      const baseSubStage =
        selectedSubStage || course?.subStage || selectedTrackObj?.subStages[0] || 'عام';
      const subStageDisplay = resolvedBranch ? `${baseSubStage} — ${resolvedBranch}` : baseSubStage;

      startLiveBroadcast({
        title: broadcastTitle,
        track: selectedTrack,
        subStage: subStageDisplay,
        branch: resolvedBranch,
        subject: selectedSubject.trim() || course?.subject || undefined,
        courseId: selectedCourseId,
      });
      setNotificationSentText(
        `تم بدء البث المباشر وفتح قاعة ZEGOCLOUD وإرسال إشعار فوري لجميع طلبة ${getTrackName(selectedTrack)} (${subStageDisplay}).`
      );
      window.setTimeout(() => setNotificationSentText(null), 5000);
    },
    [
      db.courses,
      selectedCourseId,
      availableSpecs.length,
      selectedBranch,
      selectedSubStage,
      selectedTrackObj,
      startLiveBroadcast,
      broadcastTitle,
      selectedTrack,
      selectedSubject,
      getTrackName,
    ]
  );

  const handleSendChat = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!chatInput.trim()) return;
      sendLiveChatMessage(chatInput);
      setChatInput('');
    },
    [chatInput, sendLiveChatMessage]
  );

  // Real-time Firestore `live_participants` with `handRaised === true` (sorted with active speakers first)
  const raisedHandParticipants = useMemo(
    () =>
      liveSession.participants
        .filter((p) => p.handRaised)
        .sort((a, b) => Number(b.micAllowed) - Number(a.micAllowed)),
    [liveSession.participants]
  );

  const displayedParticipants =
    participantTab === 'raised' ? raisedHandParticipants : liveSession.participants;

  const activeSlide =
    LIVE_LECTURE_SLIDES[liveSession.activeSlideIndex] ?? LIVE_LECTURE_SLIDES[0];
  const zegoRoomId = useMemo(
    () => buildZegoRoomId(liveSession.id),
    [liveSession.id]
  );
  const hostUserId = firebaseAuth.currentUser?.uid || currentUser?.id || 'teacher_ansam_host';
  const hostUserName = currentUser?.fullName || 'الأستاذة أنسام الشريفي';

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">
            استوديو البث المباشر التفاعلي
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            بث مباشر مستقر وعالي الجودة عبر ZEGOCLOUD بالصوت والكاميرا (أمامية/خلفية) ومشاركة الشاشة وقبول مداخلات الطلبة الصوتية مع مزامنة لحظية للشرائح والدردشة عبر Cloud Firestore.
          </p>
        </div>

        {liveSession.isLive && (
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-xl bg-rose-500/15 border border-rose-400/35 px-3 min-h-[42px] text-xs font-bold text-rose-300 tabular-nums">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              <span>مباشر · {liveSession.connectedCount}/{liveSession.maxCapacity}</span>
            </span>

            <span
              dir="ltr"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#132a2e] border border-[#d4a373]/30 px-3 min-h-[42px] font-mono text-[11px] font-bold text-[#d4a373]"
            >
              <Wifi className="h-3.5 w-3.5 text-emerald-400" />
              <span>{zegoRoomId}</span>
            </span>

            <button
              type="button"
              onClick={handleEndBroadcast}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 text-xs font-bold text-white hover:bg-red-700 whitespace-nowrap cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-white" />
              <span>إنهاء البث</span>
            </button>
          </div>
        )}
      </div>

      {notificationSentText && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-3 text-sm font-semibold text-emerald-200"
        >
          <BellRing className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{notificationSentText}</span>
        </div>
      )}

      {/* Start New Broadcast Setup Panel (when offline) */}
      {!liveSession.isLive ? (
        <form
          onSubmit={handleStartLive}
          className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/25 p-6 sm:p-8 max-w-2xl space-y-5"
        >
          <div>
            <h2 className="text-lg font-extrabold text-white">بدء بث مباشر جديد</h2>
            <p className="text-xs text-slate-400 mt-1">
              اختاري المرحلة والدورة ثم اضغطي بدء لفتح قاعة البث المباشر (ZEGOCLOUD) بالصوت والكاميرا ومشاركة الشاشة والتحكم بمداخلات الطلبة فوراً، مع إرسال إشعار للطلبة.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="live-track" className="block text-xs font-bold text-slate-200 mb-1.5">
                المسار / المرحلة الدراسية
              </label>
              <select
                id="live-track"
                value={selectedTrack}
                onChange={(e) => {
                  const next = e.target.value as TrackId;
                  setSelectedTrack(next);
                  const trk = db.tracks.find((t) => t.id === next);
                  setSelectedSubStage(trk?.subStages[0] ?? 'عام');
                  setSelectedBranch('الجميع');
                  setSelectedSubject('');
                }}
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3 text-sm font-medium text-white"
              >
                {db.tracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="live-substage" className="block text-xs font-bold text-slate-200 mb-1.5">
                الصف / المرحلة الفرعية
              </label>
              <select
                id="live-substage"
                value={selectedSubStage}
                onChange={(e) => setSelectedSubStage(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3 text-sm font-medium text-white"
              >
                <option value="جميع الصفوف">جميع صفوف المرحلة</option>
                {(selectedTrackObj?.subStages ?? []).map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            {availableSpecs.length > 0 && (
              <div>
                <label htmlFor="live-branch" className="block text-xs font-bold text-slate-200 mb-1.5">
                  {selectedTrackObj?.specializationLabel || 'الفرع / القسم'}
                </label>
                <select
                  id="live-branch"
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3 text-sm font-medium text-white"
                >
                  <option value="الجميع">جميع الفروع والأقسام</option>
                  {availableSpecs.map((br) => (
                    <option key={br} value={br}>
                      {br}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="live-subject" className="block text-xs font-bold text-slate-200 mb-1.5">
                المادة الدراسية (اختياري)
              </label>
              <input
                id="live-subject"
                type="text"
                list="live-studio-subjects-list"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                placeholder="اختاري من مواد المرحلة أو اكتبيها..."
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3 text-sm font-medium text-white"
              />
              <datalist id="live-studio-subjects-list">
                {availableSubjects.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div className={availableSpecs.length > 0 ? 'sm:col-span-2' : ''}>
              <label htmlFor="live-course" className="block text-xs font-bold text-slate-200 mb-1.5">
                الدورة المرتبطة (اختياري)
              </label>
              <select
                id="live-course"
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3 text-sm font-medium text-white"
              >
                <option value="">بث مباشر عام للمرحلة</option>
                {trackCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="live-title" className="block text-xs font-bold text-slate-200 mb-1.5">
              عنوان جلسة البث المباشر
            </label>
            <input
              id="live-title"
              type="text"
              value={broadcastTitle}
              onChange={(e) => setBroadcastTitle(e.target.value)}
              placeholder="مثال: مراجعة الفصل الأول وحل الوزاريات"
              className="w-full min-h-[46px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-4 text-sm text-white focus:border-[#d4a373] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-6 py-3 text-sm font-bold text-white hover:brightness-110 transition-colors cursor-pointer"
          >
            <Radio className="h-4 w-4 text-[#d4a373]" />
            <span>بدء البث المباشر وإرسال إشعار فوري للطلاب</span>
          </button>
        </form>
      ) : (
        /* Active Live Studio Workspace */
        <div className="space-y-5">
          {/* 1. Real Embedded ZEGOCLOUD Live Streaming Room (Host Controls + Co-Host Approvals + Screen Share) */}
          <div className="rounded-2xl overflow-hidden bg-[#0d1f22] border border-[#d4a373]/25 text-white">
            <div className="px-4 sm:px-5 py-3 bg-[#132a2e] border-b border-[#d4a373]/20 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-600/20 border border-red-500/40 px-2.5 py-1 font-extrabold text-red-300">
                  <Video className="h-3.5 w-3.5" />
                  <span>قاعة البث المباشر (صوت · كاميرا · مشاركة شاشة)</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 font-bold text-emerald-300">
                  <Wifi className="h-3.5 w-3.5" />
                  <span>بث مستقر عبر ZEGOCLOUD (v2)</span>
                </span>
              </div>
              <span className="text-[11px] text-slate-300">
                يمكنك قلب الكاميرا ومشاركة الشاشة وقبول أو كتم مداخلات الطلبة مباشرة من أدوات القاعة أدناه
              </span>
            </div>

            <div className="w-full h-[460px] sm:h-[540px] lg:h-[580px] bg-[#0d1f22]">
              <ZegoLiveRoom
                sessionId={liveSession.id}
                role="admin"
                userId={hostUserId}
                userName={hostUserName}
              />
            </div>
          </div>

          {/* 2. Slides / Whiteboard Stage + Global Mic Controls + Raised Hands & Participants Queue */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Broadcast Stage & Presentation Controls */}
            <div className="xl:col-span-8 space-y-4">
              {/* Share Mode & Global Microphone Controls Toolbar */}
              <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLiveShareMode('slides')}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      liveSession.shareMode === 'slides'
                        ? 'bg-[#1f5c59] text-white border border-[#d4a373]/40'
                        : 'bg-[#0d1f22] text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Presentation className="h-4 w-4 text-[#d4a373]" />
                    <span>مشاركة الملزمة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLiveShareMode('whiteboard')}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      liveSession.shareMode === 'whiteboard'
                        ? 'bg-[#1f5c59] text-white border border-[#d4a373]/40'
                        : 'bg-[#0d1f22] text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <PenTool className="h-4 w-4 text-[#d4a373]" />
                    <span>السبورة التفاعلية</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLiveShareMode('screen')}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      liveSession.shareMode === 'screen'
                        ? 'bg-[#1f5c59] text-white border border-[#d4a373]/40'
                        : 'bg-[#0d1f22] text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <MonitorPlay className="h-4 w-4 text-[#d4a373]" />
                    <span>مشاركة الشاشة</span>
                  </button>
                </div>

                {/* Global Room Mic Controls: Unmute All vs Mute All */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={unmuteAllParticipants}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors border ${
                      !liveSession.allMuted
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/25'
                    }`}
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>فتح المايك للجميع</span>
                  </button>

                  <button
                    type="button"
                    onClick={muteAllParticipants}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors border ${
                      liveSession.allMuted
                        ? 'bg-rose-600 border-rose-400 text-white'
                        : 'bg-rose-500/15 border-rose-400/35 text-rose-300 hover:bg-rose-500/25'
                    }`}
                  >
                    <VolumeX className="h-4 w-4" />
                    <span>كتم المايك على الجميع</span>
                  </button>
                </div>
              </div>

              {/* Live Stage Monitor */}
              <div className="rounded-2xl overflow-hidden bg-[#132a2e] border border-[#d4a373]/20 text-white">
                <div className="px-5 py-3 border-b border-[#d4a373]/20 flex items-center justify-between text-xs">
                  <span className="font-bold text-white truncate">
                    {liveSession.title} · {getTrackName(liveSession.track)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#d4a373] font-mono tabular-nums shrink-0">
                    <Users className="h-3.5 w-3.5" />
                    {liveSession.connectedCount}/{liveSession.maxCapacity}
                  </span>
                </div>

                {liveSession.shareMode === 'whiteboard' ? (
                  <div className="p-4 space-y-3 bg-[#0d1f22]">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400">لون القلم:</span>
                        {(
                          [
                            { color: '#F59E0B', label: 'ذهبي' },
                            { color: '#FFFFFF', label: 'أبيض' },
                            { color: '#38BDF8', label: 'سماوي' },
                          ] as const
                        ).map((p) => (
                          <button
                            key={p.color}
                            type="button"
                            onClick={() => setPenColor(p.color)}
                            className={`min-h-[34px] rounded-lg px-2.5 text-xs font-bold border ${
                              penColor === p.color
                                ? 'border-amber-400 bg-[#132a2e] text-white'
                                : 'border-[#d4a373]/25 text-slate-400'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={clearWhiteboard}
                        className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-[#132a2e] px-3 text-xs font-semibold text-slate-200 hover:bg-[#1f5c59]/35"
                      >
                        <Eraser className="h-3.5 w-3.5" />
                        <span>مسح السبورة</span>
                      </button>
                    </div>
                    <canvas
                      ref={canvasRef}
                      width={900}
                      height={420}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerLeave={handlePointerUp}
                      className="w-full h-[260px] sm:h-[320px] rounded-xl bg-[#0d1f22] border border-[#d4a373]/25 cursor-crosshair touch-none"
                    />
                    <p className="text-[11px] text-slate-400">
                      ارسمي أو اكتبي الملاحظات مباشرة على السبورة أعلاه — يمكن مشاركتها أيضاً عبر زر مشاركة الشاشة في قاعة البث.
                    </p>
                  </div>
                ) : (
                  <div className="p-6 sm:p-8 min-h-[280px] flex flex-col justify-between bg-[#132a2e]">
                    <div className="space-y-3">
                      <p className="text-xs font-semibold text-[#d4a373]">{activeSlide.label}</p>
                      <h3 className="text-lg sm:text-2xl font-extrabold leading-snug">
                        {activeSlide.heading}
                      </h3>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-200 font-reading">
                        {activeSlide.bullets.map((b, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-mono text-[#d4a373] font-bold tabular-nums">
                              0{idx + 1}.
                            </span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                      <div
                        dir="ltr"
                        className="inline-block rounded-xl bg-[#0d1f22] border border-[#d4a373]/35 px-4 py-2 font-mono text-xs sm:text-sm font-semibold text-[#d4a373] tabular-nums"
                      >
                        {activeSlide.formula}
                      </div>
                    </div>

                    {/* Slide Switcher Controls */}
                    <div className="mt-6 pt-4 border-t border-[#d4a373]/20 flex items-center justify-between">
                      <button
                        type="button"
                        disabled={liveSession.activeSlideIndex === 0}
                        onClick={() =>
                          setLiveSlideIndex(Math.max(0, liveSession.activeSlideIndex - 1))
                        }
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#0d1f22] border border-[#d4a373]/25 px-3.5 text-xs font-bold text-white hover:bg-[#1f5c59]/35 disabled:opacity-40"
                      >
                        <ChevronRight className="h-4 w-4" />
                        <span>الشريحة السابقة</span>
                      </button>

                      <span className="font-mono text-xs text-slate-300 tabular-nums">
                        {liveSession.activeSlideIndex + 1} / {LIVE_LECTURE_SLIDES.length}
                      </span>

                      <button
                        type="button"
                        disabled={liveSession.activeSlideIndex >= LIVE_LECTURE_SLIDES.length - 1}
                        onClick={() =>
                          setLiveSlideIndex(
                            Math.min(
                              LIVE_LECTURE_SLIDES.length - 1,
                              liveSession.activeSlideIndex + 1
                            )
                          )
                        }
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-3.5 text-xs font-bold text-white hover:brightness-110 disabled:opacity-40"
                      >
                        <span>الشريحة التالية</span>
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Live Chat Reply Panel (Cloud Firestore Real-Time) */}
              <div className="rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#d4a373]/15 flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-white">دردشة القاعة المباشرة</h3>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {liveSession.chatMessages.length} رسالة
                  </span>
                </div>
                <div className="max-h-56 overflow-y-auto p-4 space-y-2.5 bg-[#0d1f22]">
                  {liveSession.chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl px-3.5 py-2.5 text-xs sm:text-sm ${
                        msg.senderRole === 'admin'
                          ? 'bg-[#1f5c59]/35 border border-[#d4a373]/30 text-white'
                          : 'bg-[#132a2e] border border-[#d4a373]/20 text-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span
                          className={`font-bold text-xs ${
                            msg.senderRole === 'admin' ? 'text-[#d4a373]' : 'text-white'
                          }`}
                        >
                          {msg.senderName}
                        </span>
                        <span className="font-mono text-[10px] opacity-60 tabular-nums" dir="ltr">
                          {msg.timestamp}
                        </span>
                      </div>
                      <p className="font-reading">{msg.text}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendChat} className="p-3 border-t border-[#d4a373]/20 flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="أرسلي رداً أو توجيهاً للطلاب في الدردشة..."
                    className="flex-1 min-h-[42px] rounded-xl border border-[#d4a373]/25 bg-[#0d1f22] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#d4a373] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] px-4 text-xs font-bold text-white hover:brightness-110"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>إرسال</span>
                  </button>
                </form>
              </div>
            </div>

            {/* Raised Hands Queue & Connected Participants Mic Control Column */}
            <div className="xl:col-span-4 rounded-2xl bg-[#132a2e] border border-[#d4a373]/20 overflow-hidden">
              <div className="px-4 py-3.5 border-b border-[#d4a373]/15 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Hand className="h-4 w-4 text-[#d4a373]" />
                    <h2 className="text-sm font-extrabold text-white">
                      التحكم بالمايكات ورفع اليد
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 whitespace-nowrap">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <span>متزامن لحظياً</span>
                  </span>
                </div>

                {/* Switch between Raised Hands and All Connected Participants */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setParticipantTab('raised')}
                    className={`min-h-[36px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      participantTab === 'raised'
                        ? 'bg-[#1f5c59] text-white border border-[#d4a373]/40'
                        : 'bg-[#0d1f22] text-slate-300 border border-[#d4a373]/15'
                    }`}
                  >
                    الطلاب رافعو اليد ({raisedHandParticipants.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setParticipantTab('all')}
                    className={`min-h-[36px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      participantTab === 'all'
                        ? 'bg-[#1f5c59] text-white border border-[#d4a373]/40'
                        : 'bg-[#0d1f22] text-slate-300 border border-[#d4a373]/15'
                    }`}
                  >
                    المتصلون ({liveSession.participants.length})
                  </button>
                </div>
              </div>

              {displayedParticipants.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  {participantTab === 'raised'
                    ? 'لا يوجد طلاب رافعو اليد حالياً.'
                    : 'لا يوجد طلاب متصلون في القاعة حالياً.'}
                </div>
              ) : (
                <div className="divide-y divide-[#d4a373]/15 max-h-[520px] overflow-y-auto">
                  {displayedParticipants.map((student) => (
                    <div
                      key={student.id}
                      className="p-4 flex items-center justify-between gap-3 hover:bg-white/[0.04]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-bold text-white truncate">{student.name}</p>
                          {student.handRaised && (
                            <span className="inline-flex items-center rounded-md bg-amber-500/20 border border-amber-400/35 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 shrink-0">
                              رافع اليد
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5" dir="ltr">
                          {student.phone || '—'} ·{' '}
                          {student.micAllowed || !liveSession.allMuted
                            ? 'المايك مفتوح'
                            : 'مكتوم'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleParticipantMic(student.id)}
                        className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          student.micAllowed
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-400/35 hover:bg-rose-500/25'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {student.micAllowed ? (
                          <>
                            <MicOff className="h-3.5 w-3.5" />
                            <span>كتم المايك</span>
                          </>
                        ) : (
                          <>
                            <Mic className="h-3.5 w-3.5" />
                            <span>فتح المايك</span>
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

TeacherLiveStudio.displayName = 'TeacherLiveStudio';
