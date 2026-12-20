export type Scope = 'midterm' | 'final';
export interface SourceRef { file: string; locator: string; kind: 'adapted' | 'original' | 'authored'; }
export interface LessonSection { id: string; title: string; text: string; analogy: string; example: string; formula?: string; terms?: {term: string; meaning: string}[]; steps?: string[]; pitfall: string; check: string; interaction?: 'process' | 'cpu' | 'paging' | 'deadlock' | 'disk' | 'race'; }
export interface Chapter { id: string; number: number; title: string; summary: string; scopes: Scope[]; objectives: string[]; prerequisites: string[]; sections: LessonSection[]; sources: SourceRef[]; review: string; }
export interface Choice { id: string; text: string; feedback: string; }
export interface Question { id: string; chapterId: string; sectionId: string; scopes: Scope[]; priority: 0|1|2|3|4; type: 'choice' | 'short'; prompt: string; choices?: Choice[]; answer: string; prerequisites: string[]; formula: string; steps: string[]; explanation: string; example: string; pitfall: string; check: string; sources: SourceRef[]; review: string; }
export interface ContentPack { chapters: Chapter[]; questions: Question[]; }
export interface Session { id: string; mode: 'practice'|'exam'; title: string; questionIds: string[]; choiceOrder: Record<string,string[]>; answers: Record<string,string>; checked: string[]; position: number; deadline: number|null; submittedAt: number|null; contentVersion: string; }
export interface Attempt { id: string; title: string; mode: 'practice'|'exam'; endedAt: number; correct: number; answered: number; total: number; answers: Record<string,string>; questionIds: string[]; }
export interface Settings { theme: 'system'|'light'|'dark'|'gray'; font: 'system'|'serif'|'humanist'|'mono'; background: 'plain'|'mist'|'grid'; fontSize: number; reducedMotion: boolean; analytics: boolean; ownerDevice: boolean; shuffleQuestions: boolean; shuffleChoices: boolean; }
export interface StudyState { schemaVersion: 1; settings: Settings; completed: string[]; bookmarks: string[]; notes: Record<string,string>; session: Session|null; history: Attempt[]; updatedAt: number; }
