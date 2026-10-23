export const TOPICS = {
  fundamentos: "Classes e objetos",
  encapsulamento: "Encapsulamento",
  construtores: "Construtores",
  relacoes: "Agregação e composição",
  heranca: "Herança e polimorfismo",
} as const;
export type Topic = keyof typeof TOPICS;
export const MASCOTS = ["Astro", "Pulsar", "Zênite", "Byte", "Terra"] as const;
export const ROUTES = ["Órbita Cristal", "Vale Lunar", "Rota Aurora"];
export type ChallengeKind = "quiz" | "order" | "match" | "debug";
export type QuestionTranslation = {title:string;prompt:string;options:string[];labels?:string[];explanation:string};
export type Challenge = {
  id: string;
  topic: Topic;
  subjects?: string[];
  kind: ChallengeKind;
  title: string;
  prompt: string;
  code?: string;
  options: string[];
  labels?: string[];
  answer: number[];
  explanation: string;
  enabled?: boolean;
  language?:'pt'|'en'|'es'|'it';
  translations?:Partial<Record<'pt'|'en'|'es'|'it',QuestionTranslation>>;
};
export type PublicChallenge = Omit<Challenge, "answer" | "explanation" | 'translations'> & {contentLocale?:'pt'|'en'|'es'|'it'};
export type Settings = {
  topics: Topic[];
  questionSubjects?: string[];
  roundSeconds: number;
  maxRounds: number;
  winMin: number;
  winMax: number;
  loseMin: number;
  loseMax: number;
  capacity: number;
};
export type AnswerMovement = {
  from: number;
  to: number;
  fromRoute: number;
  toRoute: number;
  kind: "advance" | "retreat" | "stay" | "station-return" | "route-change";
};
export type Assignment = {
  challenge: Challenge;
  answered: boolean;
  correct?: boolean;
  delta?: number;
  response?: number[];
  reward?: Topic;
  badgeEarned?: Topic;
  movement?: AnswerMovement;
  timedOut?: boolean;
};
export type PendingMove = {
  position: number;
  route: number;
  reason: string;
  after: "land" | "deck" | "done";
  shortcut?: boolean;
};
export type Player = {
  id: string;
  arenaId: number;
  tokenHash: string;
  name: string;
  mascot: number;
  route: number;
  initialRoute?: number;
  blockedStation?: Topic;
  position: number;
  badges: Topic[];
  correct: number;
  attempts: number;
  seen: string[];
  phase: "wait" | "roll" | "move" | "deck" | "challenge" | "done";
  pendingMove?: PendingMove;
  assignment?: Assignment;
  lastRoll?: number;
  lastEffect?: string;
  lastSeen: number;
  muted: boolean;
  kicked: boolean;
  lastChat: number;
  stats: Partial<Record<Topic, { correct: number; attempts: number }>>;
};
export type Chat = {
  id: string;
  playerId: string;
  name: string;
  text: string;
  at: number;
  system?: boolean;
  arenaId?: number;
};
export type Curriculum = {
  subject: string;
  topics: Record<Topic,{name:string;station:string;badge:string}>;
};
export type Arena = {
  id:number;
  phase:"lobby"|"playing"|"review"|"finished";
  round:number;
  deadline:number;
  order:string[];
  cursor:number;
  turnSerial:number;
  winnerIds:string[];
  finishReason?:string;
};
export type Room = {
  pooExpansionVersion?: number;
  teacherId?:string;
  sourceSubjectId?:string;
  code: string;
  name: string;
  hostHash: string;
  settings: Settings;
  arenas: Arena[];
  questions: Challenge[];
  curriculum: Curriculum;
  phase: "lobby" | "playing" | "review" | "finished";
  round: number;
  deadline: number;
  created: number;
  expires: number;
  players: Player[];
  messages: Chat[];
  winnerIds: string[];
  finishReason?: string;
  version: number;
};
export type PublicPlayer = Pick<
  Player,
  | "id"
  | "arenaId"
  | "name"
  | "mascot"
  | "route"
  | "initialRoute"
  | "blockedStation"
  | "position"
  | "badges"
  | "correct"
  | "attempts"
  | "phase"
  | "lastRoll"
  | "lastEffect"
  | "muted"
> & { online: boolean };
export type ArenaSummary = Arena & {players:PublicPlayer[]};
export type GameView = {
  teacherAccount?:boolean;
  code: string;
  name: string;
  settings: Settings;
  phase: Room["phase"];
  round: number;
  deadline: number;
  serverTime: number;
  expires: number;
  players: PublicPlayer[];
  messages: Chat[];
  winnerIds: string[];
  finishReason?: string;
  isHost: boolean;
  classroomPhase: Room["phase"];
  arenaId:number;
  arenaCount:number;
  totalPlayers:number;
  arenas?:ArenaSummary[];
  turn:{playerId?:string;serial:number;order:string[];position:number};
  curriculum:Curriculum;
  questionCount:number;
  questions?:Challenge[];
  me?: PublicPlayer & { pendingMove?: PendingMove };
  challenge?: PublicChallenge;
  stationReward?: Topic;
  feedback?: {
    challengeId?: string;
    correct: boolean;
    delta: number;
    movement?: AnswerMovement;
    timedOut?: boolean;
    explanation: string;
    answer: string[];
    badgeEarned?: Topic;
  };
  report?: {
    name: string;
    arenaId: number;
    stats: Player["stats"];
    correct: number;
    attempts: number;
  }[];
};
