import { MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { useEffect } from 'react';

interface InstallModalProps {
  isOpen: boolean;
  platform: 'android' | 'ios' | 'desktop';
  onClose: () => void;
}

export function InstallModal({ isOpen, platform, onClose }: InstallModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl bg-white p-5 pb-safe-modal shadow-2xl dark:bg-[#1C1C1E] sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 text-[#007AFF] dark:text-[#0A84FF]" aria-hidden="true" />
            <h2
              id="install-guide-title"
              className="text-[18px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]"
            >
              Install for offline use
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install guide"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#636366] hover:bg-[#F2F2F7] dark:text-[#AEAEB2] dark:hover:bg-[#2C2C2E]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mb-4 text-[14px] leading-relaxed text-[#636366] dark:text-[#AEAEB2]">
          Cadence saves all your habits and check-ins privately on your phone. Once added to your home screen, it opens full-screen and works completely without internet.
        </p>

        {platform === 'ios' ? (
          <ol className="space-y-3 text-[14px] text-[#1C1C1E] dark:text-[#F5F5F7]">
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F2F2F7] text-[12px] font-bold dark:bg-[#2C2C2E]">
                1
              </span>
              <span>
                Tap the <Share className="inline h-4 w-4 mx-0.5 align-text-bottom text-[#007AFF]" aria-hidden="true" /> <strong>Share</strong> button in Safari.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F2F2F7] text-[12px] font-bold dark:bg-[#2C2C2E]">
                2
              </span>
              <span>
                Scroll down and tap <strong>Add to Home Screen</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F2F2F7] text-[12px] font-bold dark:bg-[#2C2C2E]">
                3
              </span>
              <span>
                Tap <strong>Add</strong>. You can now open Cadence offline anytime.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="space-y-3 text-[14px] text-[#1C1C1E] dark:text-[#F5F5F7]">
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F2F2F7] text-[12px] font-bold dark:bg-[#2C2C2E]">
                1
              </span>
              <span>
                Open this page in <strong>Google Chrome</strong> on your Android phone.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F2F2F7] text-[12px] font-bold dark:bg-[#2C2C2E]">
                2
              </span>
              <span>
                Tap the <MoreVertical className="inline h-4 w-4 align-text-bottom text-[#636366]" aria-hidden="true" /> <strong>menu</strong> button in the top-right corner.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F2F2F7] text-[12px] font-bold dark:bg-[#2C2C2E]">
                3
              </span>
              <span>
                Tap <strong>Add to Home screen</strong> (or <strong>Install app</strong>) and confirm.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-6 min-h-[46px] w-full rounded-xl bg-[#007AFF] text-[15px] font-semibold text-white hover:bg-[#0066D6] dark:bg-[#0A84FF]"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
