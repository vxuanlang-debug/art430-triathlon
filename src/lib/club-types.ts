export interface SportWeek {
  lastWeek: number;
  thisWeek: number;
  ytd: number;
  monthly?: Array<number | null>;
}

export interface SportDetail {
  workouts: number;
  km: number;
  time: number;
  best: string;
  points: number;
}

export interface TrainingPaces {
  target10k: string;
  interval: string;
  tempo: string;
  easy: string;
  recovery: string;
  hmRacePace: string;
  hmPrediction: string;
}

export interface Athlete {
  id: string;
  name: string;
  gender: string;
  gpRun: number;
  gpBike: number;
  gpSwim: number;
  gpTotal: number;
  pr5k: string;
  pr10k: string;
  prHm: string;
  prFm: string;
  run: SportWeek;
  ride: SportWeek;
  swim: SportWeek;
  avatar: string;
  bestSwim100: string;
  bestRide1k: string;
  runDetail: SportDetail;
  rideDetail: SportDetail;
  swimDetail: SportDetail;
  paces: TrainingPaces;
  category: string;
  advice: string;
  acwr: number;
  acwrWarning: string;
}

export interface ScheduleItem {
  day: string;
  activity: string;
  start: string;
  end: string;
  location: string;
  plan: string;
  note: string;
}

export interface Prize {
  ref: string;
  group: string;
  title: string;
  target: string;
  quantity: string;
  criteria: string;
  budget: string;
  reward: string;
}

export interface Race {
  name: string;
  date: string;
  endDate: string;
  distance: string;
  location: string;
  status: string;
  registrationUrl: string;
}

/** Fields visible to everyone; PRs, paces and coaching notes need sign-in. */
export type PublicAthlete = Omit<
  Athlete,
  | "pr5k"
  | "pr10k"
  | "prHm"
  | "prFm"
  | "bestSwim100"
  | "bestRide1k"
  | "paces"
  | "category"
  | "advice"
  | "acwr"
  | "acwrWarning"
>;

export interface FullClubData {
  athletes: Array<Athlete>;
  races: Array<Race>;
  schedule: Array<ScheduleItem>;
  prizes: Array<Prize>;
  rules: Array<Array<string>>;
  selectedYear: number;
  hasSeasonData: boolean;
  error: string | null;
}

export interface ClubData {
  athletes: Array<PublicAthlete>;
  races: Array<Race>;
  schedule: Array<ScheduleItem>;
  prizes: Array<Prize>;
  rules: Array<Array<string>>;
  selectedYear: number;
  hasSeasonData: boolean;
  error: string | null;
}
