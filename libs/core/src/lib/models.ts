export type Level = 'beginner' | 'intermediate' | 'advanced';

export interface Track {
  id: string;
  name: string;
}

export interface Session {
  id: string;
  title: string;
  abstract: string;
  track: string;
  room: string;
  startTime: string;
  durationMin: number;
  level: Level;
  speakerId: string;
  tags: string[];
  status: 'confirmed' | 'draft';
}

/** Speaker as returned by the list endpoint (no bio). */
export interface SpeakerSummary {
  id: string;
  name: string;
  company: string;
  avatarUrl: string;
  sessionIds: string[];
}

/** Speaker as returned by the detail endpoint (includes bio). */
export interface Speaker extends SpeakerSummary {
  bio: string;
}

export interface SessionFilters {
  search: string;
  track: string; // '' = all
  level: Level | ''; // '' = all
}

export interface CoSpeaker {
  name: string;
  email: string;
}

export interface Submission {
  title: string;
  abstract: string;
  track: string;
  level: Level;
  durationMin: number | null;
  preferredDate: string; // ISO yyyy-mm-dd
  coSpeakers: CoSpeaker[];
  agreeCoC: boolean;
}
