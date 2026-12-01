import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Video } from 'lucide-react';
import { JITSI_DOMAIN } from '../../services/livekit';

interface JitsiExternalAPIInstance {
  dispose: () => void;
  executeCommand: (command: string, ...args: unknown[]) => void;
  addListener: (event: string, listener: (...args: unknown[]) => void) => void;
  isAudioMuted: () => Promise<boolean>;
  isVideoMuted: () => Promise<boolean>;
}

interface JitsiExternalAPIConstructor {
  new (
    domain: string,
    options: {
      roomName: string;
      parentNode: HTMLElement;
      width: string | number;
      height: string | number;
      lang?: string;
      userInfo?: { displayName?: string };
      configOverwrite?: Record<string, unknown>;
      interfaceConfigOverwrite?: Record<string, unknown>;
    }
  ): JitsiExternalAPIInstance;
}

declare global {
  interface Window {
    JitsiMeetExternalAPI?: JitsiExternalAPIConstructor;
  }
}

let jitsiScriptPromise: Promise<JitsiExternalAPIConstructor> | null = null;
let loadedJitsiDomain: string | null = null;

function loadJitsiExternalApi(domain: string): Promise<JitsiExternalAPIConstructor> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.JitsiMeetExternalAPI && loadedJitsiDomain === domain) {
    return Promise.resolve(window.JitsiMeetExternalAPI);
  }
  if (jitsiScriptPromise && loadedJitsiDomain === domain) {
    return jitsiScriptPromise;
  }

  loadedJitsiDomain = domain;
  const scriptSrc = `https://${domain}/external_api.js`;

  jitsiScriptPromise = new Promise<JitsiExternalAPIConstructor>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${scriptSrc}"]`);

    const onReady = () => {
      if (window.JitsiMeetExternalAPI) {
        resolve(window.JitsiMeetExternalAPI);
      } else {
        jitsiScriptPromise = null;
        reject(new Error('JitsiMeetExternalAPI not available after script load'));
      }
    };

    const onError = () => {
      jitsiScriptPromise = null;
      reject(new Error(`Failed to load Jitsi Meet External API script from ${domain}`));
    };

    if (existing) {
      if (window.JitsiMeetExternalAPI) {
        resolve(window.JitsiMeetExternalAPI);
        return;
      }
      existing.addEventListener('load', onReady, { once: true });
      existing.addEventListener('error', onError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = scriptSrc;
    script.async = true;
    script.onload = onReady;
    script.onerror = onError;
    document.head.appendChild(script);
  });

  return jitsiScriptPromise;
}

const TEACHER_TOOLBAR_BUTTONS = [
  'microphone',
  'camera',
  'desktop',
  'fullscreen',
  'tileview',
  'settings',
  'videoquality',
  'hangup',
];

// Hide microphone, camera, and screen-share buttons completely for students;
// student microphone state is controlled exclusively by the teacher via Firestore `micAllowed`.
const STUDENT_TOOLBAR_BUTTONS = ['fullscreen', 'tileview', 'videoquality'];

export interface JitsiMeetRoomProps {
  roomName: string;
  displayName: string;
  role: 'admin' | 'student';
  /** Real-time Cloud Firestore `live_participants/{uid}.micAllowed` flag for students */
  micAllowed?: boolean;
  /** Called when host clicks hangup inside Jitsi */
  onEndCall?: () => void;
  /** Optional className for the wrapper container */
  className?: string;
}

export const JitsiMeetRoom: React.FC<JitsiMeetRoomProps> = memo(
  ({ roomName, displayName, role, micAllowed = false, onEndCall, className = '' }) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const apiRef = useRef<JitsiExternalAPIInstance | null>(null);
    const onEndCallRef = useRef(onEndCall);
    onEndCallRef.current = onEndCall;

    const micAllowedRef = useRef(micAllowed);
    micAllowedRef.current = micAllowed;

    const isSyncingAudioRef = useRef(false);

    const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
    const [reloadKey, setReloadKey] = useState(0);

    const isTeacher = role === 'admin';

    const syncStudentAudio = async (
      api: JitsiExternalAPIInstance,
      shouldUnmute: boolean
    ): Promise<void> => {
      if (isTeacher || isSyncingAudioRef.current) return;
      isSyncingAudioRef.current = true;
      try {
        const currentlyMuted = await api.isAudioMuted();
        if (shouldUnmute && currentlyMuted) {
          api.executeCommand('toggleAudio');
        } else if (!shouldUnmute && !currentlyMuted) {
          api.executeCommand('toggleAudio');
        }
      } catch {
        // Ignore transient Jitsi command errors before conference finishes joining
      } finally {
        window.setTimeout(() => {
          isSyncingAudioRef.current = false;
        }, 250);
      }
    };

    const directIframeUrl = useMemo(() => {
      const encodedName = encodeURIComponent(
        displayName || (isTeacher ? 'الأستاذة أنسام الشريفي' : 'طالبة')
      );
      const toolbarJson = JSON.stringify(
        isTeacher ? TEACHER_TOOLBAR_BUTTONS : STUDENT_TOOLBAR_BUTTONS
      );
      const startAudioMuted = isTeacher ? 'false' : micAllowed ? 'false' : 'true';

      const hashParams = [
        `userInfo.displayName="${encodedName}"`,
        'config.prejoinPageEnabled=false',
        'config.prejoinConfig.enabled=false',
        'config.disableDeepLinking=true',
        'config.enableWelcomePage=false',
        'config.enableClosePage=false',
        'config.enableLobbyChat=false',
        'config.requireDisplayName=false',
        'config.defaultLanguage="ar"',
        `config.startWithAudioMuted=${startAudioMuted}`,
        `config.startWithVideoMuted=${isTeacher ? 'false' : 'true'}`,
        `config.disableShortcuts=${isTeacher ? 'false' : 'true'}`,
        'config.disableInviteFunctions=true',
        `config.toolbarButtons=${encodeURIComponent(toolbarJson)}`,
        'interfaceConfig.SHOW_JITSI_WATERMARK=false',
        'interfaceConfig.SHOW_WATERMARK_FOR_GUESTS=false',
        'interfaceConfig.MOBILE_APP_PROMO=false',
      ];
      return `https://${JITSI_DOMAIN}/${encodeURIComponent(roomName)}#${hashParams.join('&')}`;
    }, [roomName, displayName, isTeacher, micAllowed]);

    useEffect(() => {
      let cancelled = false;
      setStatus('loading');

      const mountJitsi = async () => {
        const parentNode = containerRef.current;
        if (!parentNode) return;

        parentNode.replaceChildren();

        try {
          const JitsiAPI = await loadJitsiExternalApi(JITSI_DOMAIN);
          if (cancelled || !containerRef.current) return;

          const api = new JitsiAPI(JITSI_DOMAIN, {
            roomName,
            parentNode: containerRef.current,
            width: '100%',
            height: '100%',
            lang: 'ar',
            userInfo: {
              displayName: displayName || (isTeacher ? 'الأستاذة أنسام الشريفي' : 'طالبة'),
            },
            configOverwrite: {
              prejoinPageEnabled: false,
              prejoinConfig: { enabled: false },
              disableDeepLinking: true,
              enableWelcomePage: false,
              enableClosePage: false,
              enableLobbyChat: false,
              requireDisplayName: false,
              defaultLanguage: 'ar',
              startWithAudioMuted: !isTeacher,
              startWithVideoMuted: !isTeacher,
              disableInviteFunctions: true,
              disableThirdPartyRequests: true,
              enableNoisyMicDetection: false,
              readOnlyName: !isTeacher,
              disableRemoteMute: !isTeacher,
              disableShortcuts: !isTeacher,
              toolbarButtons: isTeacher ? TEACHER_TOOLBAR_BUTTONS : STUDENT_TOOLBAR_BUTTONS,
            },
            interfaceConfigOverwrite: {
              SHOW_JITSI_WATERMARK: false,
              SHOW_WATERMARK_FOR_GUESTS: false,
              SHOW_BRAND_WATERMARK: false,
              SHOW_POWERED_BY: false,
              MOBILE_APP_PROMO: false,
              DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
              HIDE_INVITE_MORE_HEADER: true,
              TOOLBAR_BUTTONS: isTeacher ? TEACHER_TOOLBAR_BUTTONS : STUDENT_TOOLBAR_BUTTONS,
            },
          });

          if (cancelled) {
            api.dispose();
            return;
          }

          apiRef.current = api;
          setStatus('ready');

          api.addListener('videoConferenceJoined', () => {
            if (!isTeacher) {
              // Enforce teacher-controlled Firestore `micAllowed` state immediately on join
              void syncStudentAudio(api, micAllowedRef.current);
              // Keep student camera strictly muted
              void api
                .isVideoMuted()
                .then((muted) => {
                  if (!muted) api.executeCommand('toggleVideo');
                })
                .catch(() => {});
            }
          });

          if (!isTeacher) {
            // Guard against manual unmute attempts while teacher has not granted `micAllowed`
            api.addListener('audioMuteStatusChanged', (payload: unknown) => {
              const muted = Boolean((payload as { muted?: boolean } | null)?.muted);
              if (!muted && !micAllowedRef.current && !isSyncingAudioRef.current) {
                void syncStudentAudio(api, false);
              }
            });

            // Keep student camera strictly off
            api.addListener('videoMuteStatusChanged', (payload: unknown) => {
              const muted = Boolean((payload as { muted?: boolean } | null)?.muted);
              if (!muted) {
                api.executeCommand('toggleVideo');
              }
            });
          }

          if (isTeacher) {
            api.addListener('readyToClose', () => {
              onEndCallRef.current?.();
            });
          }
        } catch {
          if (!cancelled) {
            setStatus('fallback');
          }
        }
      };

      void mountJitsi();

      return () => {
        cancelled = true;
        if (apiRef.current) {
          try {
            apiRef.current.dispose();
          } catch {
            // Ignore cleanup errors
          }
          apiRef.current = null;
        }
      };
      // Keep micAllowed out of mount dependencies so toggling student mic works live without reloading the room!
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [roomName, displayName, isTeacher, reloadKey]);

    // Real-time Firestore `micAllowed` sync for students:
    // true -> automatically unmute mic in Jitsi | false -> immediately mute mic in Jitsi
    useEffect(() => {
      if (isTeacher || !apiRef.current) return;
      void syncStudentAudio(apiRef.current, micAllowed);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isTeacher, micAllowed]);

    return (
      <div className={`relative w-full h-full bg-[#0d1f22] overflow-hidden ${className}`}>
        {/* Jitsi External API Mount Container */}
        {status !== 'fallback' && (
          <div ref={containerRef} className="w-full h-full min-h-[320px] sm:min-h-[420px]" />
        )}

        {/* Direct Iframe Fallback when External API script cannot load */}
        {status === 'fallback' && (
          <iframe
            key={`fallback-${roomName}-${isTeacher ? 'host' : micAllowed ? 'mic-on' : 'mic-off'}-${reloadKey}`}
            src={directIframeUrl}
            title={`غرفة البث المباشر ${roomName}`}
            allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
            allowFullScreen
            className="w-full h-full min-h-[320px] sm:min-h-[420px] border-0"
          />
        )}

        {/* Lightweight Initial Loading Overlay */}
        {status === 'loading' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#0d1f22] p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#132a2e] border border-[#d4a373]/30 text-[#d4a373]">
              <Video className="h-6 w-6" />
            </div>
            <div className="flex items-center gap-2 text-sm font-extrabold text-white">
              <RefreshCw className="h-4 w-4 text-[#d4a373] animate-spin" />
              <span>جاري الدخول المباشر إلى قاعة البث (Jitsi Meet)...</span>
            </div>
            <p className="text-xs text-slate-400 max-w-sm">
              {isTeacher
                ? 'يرجى السماح للمتصفح بالوصول إلى الكاميرا والميكروفون لبدء البث المباشر فوراً.'
                : 'تدخلين القاعة بصوت وكاميرا مكتومين تلقائياً، ويُفتح المايك تلقائياً فقط عند سماح الأستاذة أنسام.'}
            </p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-1 min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-[#132a2e] border border-[#d4a373]/30 px-3.5 text-xs font-bold text-slate-200 hover:border-[#d4a373]/60"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>إعادة تحميل القاعة</span>
            </button>
          </div>
        )}
      </div>
    );
  }
);

JitsiMeetRoom.displayName = 'JitsiMeetRoom';
