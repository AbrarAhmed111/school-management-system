import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { FEATURES, PRESETS } from "@/lib/features";

export interface SettingVersion {
  version: number;
  at: string;
  by: string;
  reason: string;
  changes: string[];
}

interface ConfigState {
  enabled: Record<string, boolean>;
  versions: SettingVersion[];
  rules: {
    dueDay: number;
    lateFineFlat: number;
    lateFinePerDay: number;
    lateFineCap: number;
    attendanceMode: "daily" | "twice" | "period" | "hybrid";
    editCutoff: string;
    quietStart: string;
    quietEnd: string;
    chronicPercent: number;
    passPercent: number;
    digestTime: string;
    siblingSecond: number;
    siblingThird: number;
    reminderCapPerWeek: number;
    sessionStartMonth: number;
  };
}

const initialState: ConfigState = {
  enabled: Object.fromEntries(FEATURES.map((f) => [f.key, PRESETS.complete.includes(f.key)])),
  versions: [
    { version: 14, at: "2026-11-29T16:20:00+05:00", by: "Haroon Rasheed", reason: "Board decision 2026-11", changes: ["Late fine cap 400 → 500"] },
    { version: 13, at: "2026-09-01T09:00:00+05:00", by: "Haroon Rasheed", reason: "Winter timing", changes: ["Bell schedule → Winter"] },
    { version: 12, at: "2026-04-01T08:00:00+05:00", by: "Haroon Rasheed", reason: "Session 2026-27 opened", changes: ["Current session → 2026-27", "Tuition revised +8%"] },
  ],
  rules: {
    dueDay: 10,
    lateFineFlat: 100,
    lateFinePerDay: 10,
    lateFineCap: 500,
    attendanceMode: "daily",
    editCutoff: "12:00",
    quietStart: "08:00",
    quietEnd: "20:00",
    chronicPercent: 75,
    passPercent: 33,
    digestTime: "16:00",
    siblingSecond: 10,
    siblingThird: 15,
    reminderCapPerWeek: 2,
    sessionStartMonth: 4,
  },
};

const configSlice = createSlice({
  name: "config",
  initialState,
  reducers: {
    hydrateConfig(state, action: PayloadAction<Partial<ConfigState>>) {
      Object.assign(state, action.payload);
    },
    setFeatures(state, action: PayloadAction<{ changes: Record<string, boolean>; by: string; reason: string }>) {
      const labels: string[] = [];
      for (const [k, v] of Object.entries(action.payload.changes)) {
        if (state.enabled[k] !== v) labels.push(`${FEATURES.find((f) => f.key === k)?.label ?? k} → ${v ? "on" : "off"}`);
        state.enabled[k] = v;
      }
      if (labels.length) state.versions.unshift({ version: (state.versions[0]?.version ?? 0) + 1, at: new Date().toISOString(), by: action.payload.by, reason: action.payload.reason, changes: labels });
    },
    setRules(state, action: PayloadAction<{ rules: Partial<ConfigState["rules"]>; by: string; reason: string }>) {
      const labels: string[] = [];
      for (const [k, v] of Object.entries(action.payload.rules)) {
        const prev = (state.rules as Record<string, unknown>)[k];
        if (prev !== v) labels.push(`${k}: ${prev} → ${v}`);
      }
      Object.assign(state.rules, action.payload.rules);
      if (labels.length) state.versions.unshift({ version: (state.versions[0]?.version ?? 0) + 1, at: new Date().toISOString(), by: action.payload.by, reason: action.payload.reason, changes: labels });
    },
  },
});

export const { hydrateConfig, setFeatures, setRules } = configSlice.actions;
export default configSlice.reducer;
