import { create } from 'zustand';

const THEMES = ['fresh-pitch', 'stadium-night', 'scoreboard', 'test-whites'];
const STORAGE_KEY = 'cricket-app-theme';

function applyThemeToDocument(theme) {
  document.documentElement.setAttribute('data-theme', theme);
}

const savedTheme =
  typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
const initialTheme = THEMES.includes(savedTheme) ? savedTheme : 'fresh-pitch';
applyThemeToDocument(initialTheme);

export const useThemeStore = create((set) => ({
  theme: initialTheme,
  themes: THEMES,
  setTheme: (theme) => {
    if (!THEMES.includes(theme)) return;
    localStorage.setItem(STORAGE_KEY, theme);
    applyThemeToDocument(theme);
    set({ theme });
  },
}));
