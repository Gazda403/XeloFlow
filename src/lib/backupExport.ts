export const XELOFLOW_BACKUP_KEYS = [
  'xeloflow_planner_v1',
  'xeloflow_scenarios_v1',
  'xeloflow_active_scenario_v1',
  'xeloflow_wishlist_v1',
  'xeloflow_sub_actions_v1',
  'xeloflow_sheets_webhook_v1',
  'xeloflow_pro_v1',
  'xeloflow_pro_license_v1',
  'xeloflow_guide_unlocked_v1',
  'xeloflow_guide_license_v1',
  'xeloflow_theme_v1',
] as const;

export interface XeloFlowBackupPayload {
  app: 'XeloFlow';
  version: 1;
  exportedAt: string;
  storage: Record<string, string | null>;
}

export function buildBackupPayload(
  getItem: (key: string) => string | null
): XeloFlowBackupPayload {
  const storage: Record<string, string | null> = {};
  for (const key of XELOFLOW_BACKUP_KEYS) {
    storage[key] = getItem(key);
  }
  return {
    app: 'XeloFlow',
    version: 1,
    exportedAt: new Date().toISOString(),
    storage,
  };
}

export function exportLocalBackupJson(): string {
  const payload = buildBackupPayload((key) => window.localStorage.getItem(key));
  return JSON.stringify(payload, null, 2);
}

export function parseAndRestoreBackupJson(
  rawJson: string,
  setItem: (key: string, value: string) => void
): boolean {
  try {
    const parsed = JSON.parse(rawJson) as Partial<XeloFlowBackupPayload>;
    if (
      parsed?.app !== 'XeloFlow' ||
      !parsed.storage ||
      typeof parsed.storage !== 'object'
    ) {
      return false;
    }

    for (const key of XELOFLOW_BACKUP_KEYS) {
      const value = parsed.storage[key];
      if (typeof value === 'string') {
        setItem(key, value);
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function restoreLocalBackupJson(rawJson: string): boolean {
  return parseAndRestoreBackupJson(rawJson, (key, value) =>
    window.localStorage.setItem(key, value)
  );
}
