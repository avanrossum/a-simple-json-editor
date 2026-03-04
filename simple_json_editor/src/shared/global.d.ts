import type { ElectronAPI, SettingsAPI } from './types';

declare global {
  interface Window {
    electronAPI: ElectronAPI;
    settingsAPI: SettingsAPI;
  }
}

export {};
