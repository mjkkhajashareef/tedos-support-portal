/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Cloud, RefreshCw } from 'lucide-react';
import { emitSystemToast } from '../common/SystemToastStack';

interface HeaderBackupBadgeProps {
  language: 'en' | 'ur';
  triggeredBy?: string;
}

export const HeaderBackupBadge: React.FC<HeaderBackupBadgeProps> = ({ language, triggeredBy }) => {
  const isUrdu = language === 'ur';
  const [lastBackupIst, setLastBackupIst] = useState<string | null>(null);
  const [isBackingUp, setIsBackingUp] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/system/backup-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const st = data?.status || data;
        if (active && st?.lastBackupIst) setLastBackupIst(st.lastBackupIst);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleBackupNow = async () => {
    setIsBackingUp(true);
    try {
      const res = await fetch('/api/system/backup-now', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ triggeredBy: triggeredBy || 'Header' })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || 'Backup failed');
      const st = data.status || data;
      if (st.lastBackupIst) setLastBackupIst(st.lastBackupIst);
      emitSystemToast({
        title: isUrdu ? 'کلاؤڈ بیک اپ محفوظ ہو گیا' : 'Cloud & JSON Backup Saved',
        message: `${st.filename || 'Snapshot'} (${st.retainedFilesCount || 1}/14 days · ${st.lastBackupIst || 'IST'})`,
        type: 'success'
      });
    } catch (err: any) {
      emitSystemToast({
        title: isUrdu ? 'بیک اپ ناکام' : 'Backup Failed',
        message: err?.message || 'Unable to run server snapshot.',
        type: 'error'
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  const compactTime = lastBackupIst ? lastBackupIst.replace(/,\s*/, ' · ') : null;

  return (
    <button
      type="button"
      onClick={handleBackupNow}
      disabled={isBackingUp}
      className="hidden 2xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-500/35 text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50"
      title={
        lastBackupIst
          ? `Last Auto-Backup: ${lastBackupIst} (Daily 10:00 AM IST). Click to Backup Now.`
          : 'Daily 10:00 AM IST Cloud & JSON Backup. Click to Backup Now.'
      }
    >
      {isBackingUp ? <RefreshCw size={12} className="animate-spin shrink-0" /> : <Cloud size={12} className="shrink-0" />}
      <span className="font-mono">
        {isBackingUp
          ? isUrdu
            ? 'بیک اپ...'
            : 'Backing up...'
          : compactTime
          ? `${isUrdu ? 'بیک اپ:' : 'Backup:'} ${compactTime}`
          : isUrdu
          ? 'ابھی بیک اپ'
          : 'Backup Now'}
      </span>
    </button>
  );
};
