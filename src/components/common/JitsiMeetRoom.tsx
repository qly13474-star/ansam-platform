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

function loadJitsiExternalApi(): Promise<JitsiExternalAPIConstructor> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.JitsiMeetExternalAPI) {
    return Promise.resolve(window.JitsiMeetExternalAPI);
  }
  if (jitsiScriptPromise) {
    return jitsiScriptPromise;
  }

  jitsiScriptPromise = new Promise<JitsiExternalAPIConstructor>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="https://${JITSI_DOMAIN}/external_api.js"]`
    );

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
      reject(new Error('Failed to load Jitsi Meet External API script'));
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
    script.src = `https://${JITSI_DOMAIN}/external_api.js`;
    script.async = true;
    script.onload = onReady;
    script.onerror = onError;
    document.head.appendChild(script);
  });

  return jitsiScriptPromise;
}

export interface JitsiMeetRoomProps {
  roomName: string;
  displayName: string;
  role: 'admin' | 'student';
  /** For students: teacher's Cloud Firestore mic permission */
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

    const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
    const [reloadKey, setReloadKey] = useState(0);

    const isTeacher = role === 'admin';

    const directIframeUrl = useMemo(() => {
      const encodedName = encodeURIComponent(displayName || (isTeacher ? 'الأستاذة أنسام الشريفي' : 'طالبة'));
      const toolbar = isTeacher
        ? '["microphone","camera","desktop","fullscreen","tileview","settings","videoquality","hangup"]'
        : micAllowed
          ? '["microphone","fullscreen","tileview","videoquality"]'
          : '["fullscreen","tileview","videoquality"]';

      const hashParams = [
        `userInfo.displayName="${encodedName}"`,
        'config.prejoinPageEnabled=false',
        'config.prejoinConfig.enabled=false',
        'config.disableDeepLinking=true',
        'config.enableWelcomePage=false',
        'config.enableClosePage=false',
        'config.defaultLanguage="ar"',
        `config.startWithAudioMuted=${isTeacher ? 'false' : 'true'}`,
        `config.startWithVideoMuted=${isTeacher ? 'false' : 'true'}`,
        'config.disableInviteFunctions=true',
        `config.toolbarButtons=${encodeURIComponent(toolbar)}`,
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

        // Clean any prior Jitsi DOM nodes before mounting
        parentNode.replaceChildren();

        try {
          const JitsiAPI = await loadJitsiExternalApi();
          if (cancelled || !containerRef.current) return;

          const teacherToolbar = [
            'microphone',
            'camera',
            'desktop',
            'fullscreen',
            'tileview',
            'settings',
            'videoquality',
            'hangup',
          ];

          const studentToolbar = micAllowed
            ? ['microphone', 'fullscreen', 'tileview', 'videoquality']
            : ['fullscreen', 'tileview', 'videoquality'];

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
              defaultLanguage: 'ar',
              startWithAudioMuted: !isTeacher,
              startWithVideoMuted: !isTeacher,
              disableInviteFunctions: true,
              disableThirdPartyRequests: true,
              enableNoisyMicDetection: false,
              requireDisplayName: false,
              readOnlyName: !isTeacher,
              disableRemoteMute: !isTeacher,
              toolbarButtons: isTeacher ? teacherToolbar : studentToolbar,
            },
            interfaceConfigOverwrite: {
              SHOW_JITSI_WATERMARK: false,
              SHOW_WATERMARK_FOR_GUESTS: false,
              SHOW_BRAND_WATERMARK: false,
              SHOW_POWERED_BY: false,
              MOBILE_APP_PROMO: false,
              DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
              HIDE_INVITE_MORE_HEADER: true,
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
              // Double-enforce muted mic and camera for students upon joining
              void api.isAudioMuted().then((muted) => {
                if (!muted) api.executeCommand('toggleAudio');
              }).catch(() => {});
              void api.isVideoMuted().then((muted) => {
                if (!muted) api.executeCommand('toggleVideo');
              }).catch(() => {});
            }
          });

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
      // Keep micAllowed out of mount dependencies so toggling student mic never drops the room!
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [roomName, displayName, isTeacher, reloadKey]);

    // Dynamically update student toolbar & enforce mute when teacher toggles micAllowed via Firestore
    useEffect(() => {
      if (isTeacher || !apiRef.current) return;
      const api = apiRef.current;

      try {
        api.executeCommand(
          'overwriteConfig',
          {
            toolbarButtons: micAllowed
              ? ['microphone', 'fullscreen', 'tileview', 'videoquality']
              : ['fullscreen', 'tileview', 'videoquality'],
          }
        );
      } catch {
        // Ignore if Jitsi build does not expose overwriteConfig
      }

      if (!micAllowed) {
        void api
          .isAudioMuted()
          .then((muted) => {
            if (!muted) {
              api.executeCommand('toggleAudio');
            }
          })
          .catch(() => {});
      }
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
            key={`fallback-${roomName}-${reloadKey}`}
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
              <span>جاري الدخول إلى قاعة البث المباشر (Jitsi Meet)...</span>
            </div>
            <p className="text-xs text-slate-400 max-w-sm">
              {isTeacher
                ? 'يرجى السماح للمتصفح بالوصول إلى الكاميرا والميكروفون لبدء البث المباشر مع طالباتك.'
                : 'سيتم دخولك بصوت وكاميرا مكتومين تلقائياً لمشاهدة وسماع الأستاذة أنسام مباشرة.'}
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
