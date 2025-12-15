export interface NewsItem {
  id: string;
  category: NewsCategory;
  title: string;
  content: string;
  timestamp: number;
  sources?: { title: string; uri: string }[];
}

export enum NewsCategory {
  GAMES = 'Latest Games',
  PPSSPP = 'PPSSPP Emulation',
  MOVIES = 'Movies & TV',
  TECH = 'Tech & Gadgets',
  ANIME = 'Anime News'
}

export interface UserState {
  points: number;
  redeemedCodes: string[];
  newsHistory: NewsItem[];
}

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}
