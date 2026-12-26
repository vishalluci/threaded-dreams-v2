import { Settings } from 'lucide-react';
import { missingEnvVars } from '../config.js';

interface SetupBannerProps {
  compact?: boolean;
}

export function SetupBanner({ compact = false }: SetupBannerProps) {
  if (missingEnvVars.length === 0) return null;

  return (
    <div
      role="status"
      className={`rounded-2xl border border-[#d1588f]/25 bg-white/85 backdrop-blur-sm text-[#3d2c4d] shadow-sm ${
        compact ? 'p-4 text-sm' : 'mx-auto max-w-4xl p-5 sm:p-6'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0 rounded-full bg-[#d1588f]/12 p-2 text-[#d1588f]">
          <Settings className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 space-y-2">
          <p className="font-semibold text-[#3d2c4d]">
            Connect Firebase and Cloudinary to go live
          </p>
          <p className="text-sm leading-relaxed text-[#3d2c4d]/80">
            Copy <code className="rounded bg-[#b99be0]/20 px-1.5 py-0.5 font-mono text-xs">.env.example</code> to{' '}
            <code className="rounded bg-[#b99be0]/20 px-1.5 py-0.5 font-mono text-xs">.env</code> locally (or add these names as GitHub repository secrets) to enable the live gallery, order saving, photo uploads, and admin login.
          </p>
          <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs font-mono text-[#3d2c4d]/75">
            {missingEnvVars.map((name) => (
              <span key={name} className="whitespace-nowrap">
                {name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
