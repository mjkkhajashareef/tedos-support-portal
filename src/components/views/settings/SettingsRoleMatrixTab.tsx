/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ModuleId, UserRole } from '../../../types';
import {
  ALL_CONFIGURABLE_MODULES,
  DEFAULT_ROLE_MODULE_ACCESS,
  getRoleModulePermissions,
  saveRoleModulePermissions
} from '../../../utils/rbac';
import { Check, CheckCircle2, CheckSquare, Info, RotateCcw, Search, Square } from 'lucide-react';

interface SettingsRoleMatrixTabProps {
  isUrdu: boolean;
}

const ROLE_OPTIONS: UserRole[] = [
  UserRole.SUPPORT_EXECUTIVE,
  UserRole.SUPPORT_MANAGER,
  UserRole.OPERATION_MANAGER,
  UserRole.TECHNICAL_TEAM,
  UserRole.MARKETING_EXECUTIVE,
  UserRole.FRANCHISE_COORDINATOR,
  UserRole.FINANCE,
  UserRole.COO,
  UserRole.DIRECTOR
];

export const SettingsRoleMatrixTab: React.FC<SettingsRoleMatrixTabProps> = ({ isUrdu }) => {
  const [rulesConfig, setRulesConfig] = useState<Record<UserRole, ModuleId[]>>(() => getRoleModulePermissions());
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.SUPPORT_EXECUTIVE);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  useEffect(() => {
    setRulesConfig(getRoleModulePermissions());
  }, []);

  const isDirectorOrCoo =
    selectedRole === UserRole.DIRECTOR ||
    selectedRole === UserRole.COO ||
    selectedRole === UserRole.AI_ADMINISTRATOR;

  const handleToggleModuleCheckbox = (role: UserRole, moduleId: ModuleId) => {
    if (isDirectorOrCoo) return;
    setRulesConfig(prev => {
      const current = prev[role] || [];
      const updated = current.includes(moduleId)
        ? current.filter(id => id !== moduleId)
        : [...current, moduleId];
      return { ...prev, [role]: updated };
    });
  };

  const handleSelectAll = (role: UserRole) => {
    if (isDirectorOrCoo) return;
    setRulesConfig(prev => ({ ...prev, [role]: ALL_CONFIGURABLE_MODULES.map(m => m.id) }));
  };

  const handleDeselectAll = (role: UserRole) => {
    if (isDirectorOrCoo) return;
    setRulesConfig(prev => ({ ...prev, [role]: [ModuleId.DASHBOARD] }));
  };

  const handleResetDefaults = (role: UserRole) => {
    if (isDirectorOrCoo) return;
    setRulesConfig(prev => ({
      ...prev,
      [role]: DEFAULT_ROLE_MODULE_ACCESS[role] || [ModuleId.DASHBOARD]
    }));
  };

  const handleSaveRules = () => {
    saveRoleModulePermissions(rulesConfig);
    setSaveSuccessNotice(true);
    setTimeout(() => setSaveSuccessNotice(false), 3500);
  };

  const categories = ['ALL', ...Array.from(new Set(ALL_CONFIGURABLE_MODULES.map(m => m.category)))];
  const currentRoleAllowed = rulesConfig[selectedRole] || [];
  const filteredModules = ALL_CONFIGURABLE_MODULES.filter(mod => {
    const q = searchFilter.toLowerCase().trim();
    const matchesSearch =
      !q ||
      mod.labelEn.toLowerCase().includes(q) ||
      mod.labelUr.includes(q) ||
      mod.id.toLowerCase().includes(q) ||
      mod.category.toLowerCase().includes(q);
    return matchesSearch && (categoryFilter === 'ALL' || mod.category === categoryFilter);
  });

  return (
    <div className="space-y-5">
      <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 flex items-start gap-3 text-xs text-blue-900 dark:text-blue-200">
        <Info size={16} className="text-blue-600 shrink-0 mt-0.5" />
        <p>
          {isUrdu
            ? 'چیک باکسز (✓) منتخب کر کے رول کے ماڈیول اختیارات متعین کریں اور "Save Access Rules" دبائیں۔'
            : 'Check the box next to each module to authorize access for the selected role, then click Save Access Rules.'}
        </p>
      </div>

      {saveSuccessNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200 font-semibold text-xs flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-600" />
          <span>Access rules saved and synchronized immediately.</span>
        </div>
      )}

      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="flex flex-wrap gap-2">
          {ROLE_OPTIONS.map(role => {
            const isSelected = selectedRole === role;
            const count =
              role === UserRole.DIRECTOR || role === UserRole.COO
                ? ALL_CONFIGURABLE_MODULES.length
                : (rulesConfig[role] || []).length;
            return (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span>{role}</span>
                <span className="font-mono text-[10px] opacity-80">({count})</span>
              </button>
            );
          })}
        </div>

        {!isDirectorOrCoo && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => handleSelectAll(selectedRole)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer">
              <CheckSquare size={13} className="text-blue-600" /> Check All
            </button>
            <button type="button" onClick={() => handleDeselectAll(selectedRole)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer">
              <Square size={13} /> Uncheck All
            </button>
            <button type="button" onClick={() => handleResetDefaults(selectedRole)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer">
              <RotateCcw size={13} /> Defaults
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          {categories.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {cat === 'ALL' ? 'All Categories' : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-60">
          <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            value={searchFilter}
            onChange={e => setSearchFilter(e.target.value)}
            placeholder="Search modules..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredModules.map(mod => {
          const isChecked = isDirectorOrCoo ? true : currentRoleAllowed.includes(mod.id);
          return (
            <div
              key={mod.id}
              onClick={() => !isDirectorOrCoo && handleToggleModuleCheckbox(selectedRole, mod.id)}
              className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                isDirectorOrCoo
                  ? 'border-purple-500/30 bg-purple-500/5'
                  : isChecked
                  ? 'border-blue-500/50 bg-blue-500/5 cursor-pointer'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 opacity-70 cursor-pointer'
              }`}
            >
              <div className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 mt-0.5 ${isChecked ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-400'}`}>
                {isChecked && <Check size={13} />}
              </div>
              <div className="min-w-0 flex-1 text-xs">
                <div className="font-semibold text-slate-900 dark:text-slate-100">{isUrdu ? mod.labelUr : mod.labelEn}</div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">{mod.category} · {mod.id}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          id="save-settings-rules-btn"
          onClick={handleSaveRules}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
        >
          <Check size={15} />
          <span>{isUrdu ? 'اصول محفوظ کریں' : 'Save Access Rules'}</span>
        </button>
      </div>
    </div>
  );
};
