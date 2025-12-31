export enum Gender {
  MALE = "남성",
  FEMALE = "여성"
}

export enum CalendarType {
  SOLAR = "양력",
  LUNAR = "음력"
}

export enum RelationType {
  COUPLE = "연인",
  MARRIED = "부부",
  FRIEND = "친구",
  COLLEAGUE = "동료",
  OTHER = "기타"
}

export interface UserProfile {
  name: string;
  gender: Gender;
  birthDate: string; // YYYY-MM-DD
  calendarType: CalendarType;
  birthTime: string; // HH:mm or 'unknown'
  birthCity: string;
  job?: string;
}

export interface MatchProfile {
  relationType: RelationType;
  personA: UserProfile;
  personB: UserProfile;
}

export interface SectionContent {
  title: string;
  conclusion: string; // Max 42 chars
  reasons: string[];
  tips: string[];
  warning?: string;
}

export interface FiveElementsData {
  wood: number;
  fire: number;
  earth: number;
  metal: number;
  water: number;
}

export interface SajuPillar {
  stem: string;
  branch: string;
}

export interface SajuPillars {
  year: SajuPillar;
  month: SajuPillar;
  day: SajuPillar;
  hour: SajuPillar;
}

export interface SajuResult {
  id: string;
  userName: string;
  type: 'saju' | 'match';
  createdAt: string;
  summary: string; // 3 lines
  isBirthTimeUnknown: boolean;
  sections: {
    personality: SectionContent;
    careerWealth: SectionContent;
    relationship: SectionContent;
    health: SectionContent;
    yearly: SectionContent;
    advice: SectionContent;
  };
  fiveElements: FiveElementsData;
  pillars: SajuPillars;
}

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: any;
}
