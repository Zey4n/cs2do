import type { ColorToken, DeadlineCategory, Track } from "@/types/cs2do";

export interface CoursePresetItem {
  code: string;
  nickname: string | null;
  title: string;
  track: Track;
  color_token: ColorToken;
}

export interface AcademicEventPreset {
  title: string;
  category: Extract<DeadlineCategory, "academic" | "holiday">;
  date_precision: "exact" | "range";
  start_at: string;
  end_at: string | null;
  description: string | null;
}

export const ACTIVE_SEMESTER_ID = "20270118-0000-4000-8000-000000000001";
export const ACTIVE_SEMESTER_NAME = "2nd Sem AY 2026-2027";

/**
 * Verified 2nd Year, 2nd Semester BSCS major courses (UP Manila DPSM).
 * GEs and PEs are intentionally excluded.
 */
export const SECOND_YEAR_SECOND_SEM_COURSES: CoursePresetItem[] = [
  {
    code: "CMSC 121",
    nickname: "Web",
    title: "Web Programming",
    track: "both",
    color_token: "maroon",
  },
  {
    code: "CMSC 171",
    nickname: "Ethics",
    title: "Ethical & Social Issues in Computer Science",
    track: "statcomp",
    color_token: "slate",
  },
  {
    code: "CMSC 130",
    nickname: "Logic",
    title: "Logic Design & Digital Computer Circuits",
    track: "statcomp",
    color_token: "amber",
  },
  {
    code: "CMSC 125",
    nickname: "OS",
    title: "Operating Systems",
    track: "statcomp",
    color_token: "indigo",
  },
  {
    code: "Stat 122",
    nickname: "Bayes",
    title: "Applied Bayesian Inferential Models",
    track: "statcomp",
    color_token: "teal",
  },
  {
    code: "Math 120",
    nickname: "LinAlg",
    title: "Linear Algebra",
    track: "statcomp",
    color_token: "emerald",
  },
  {
    code: "Stat 121",
    nickname: "Prob",
    title: "Applied Probability Models",
    track: "hi",
    color_token: "cyan",
  },
  {
    code: "CMSC 124",
    nickname: "PL",
    title: "Design & Implementation of Programming Languages",
    track: "hi",
    color_token: "violet",
  },
  {
    code: "CMSC 127",
    nickname: "DB",
    title: "Database Systems",
    track: "hi",
    color_token: "blue",
  },
  {
    code: "CMSC 135",
    nickname: "COA",
    title: "Computer Organization & Architecture",
    track: "hi",
    color_token: "orange",
  },
];

export interface SemesterCurriculumPreset {
  id: string;
  label: string;
  courses: CoursePresetItem[];
}

/**
 * Full 2nd–4th Year UPM BSCS major course presets derived from
 * BSCS-Curriculum-2018.pdf (HI default) & BS Computer Science (Statistical Computing Track).pdf.
 */
export const UPM_CURRICULUM_PRESETS: SemesterCurriculumPreset[] = [
  {
    id: "2y2s",
    label: "2nd Year · 2nd Sem (Current AY 2026–2027)",
    courses: SECOND_YEAR_SECOND_SEM_COURSES,
  },
  {
    id: "3y1s",
    label: "3rd Year · 1st Sem",
    courses: [
      // StatComp
      { code: "CMSC 135", nickname: "COA", title: "Computer Organization & Architecture", track: "statcomp", color_token: "orange" },
      { code: "CMSC 138", nickname: "Net", title: "Computer Networking", track: "statcomp", color_token: "blue" },
      { code: "CMSC 127", nickname: "DB", title: "Database Systems", track: "statcomp", color_token: "indigo" },
      { code: "CMSC 161", nickname: "Graphics", title: "Interactive Computer Graphics", track: "statcomp", color_token: "violet" },
      { code: "CMSC 124", nickname: "PL", title: "Design & Implementation of Programming Languages", track: "statcomp", color_token: "amber" },
      { code: "Stat 130", nickname: "Nonparam", title: "Nonparametric Statistical Methods", track: "statcomp", color_token: "teal" },
      { code: "Math 121.1", nickname: "DiffEq", title: "Elementary Differential Equations I", track: "statcomp", color_token: "emerald" },
      // HI
      { code: "Stat 122", nickname: "Bayes", title: "Applied Bayesian Inferential Models", track: "hi", color_token: "teal" },
      { code: "Math 120", nickname: "LinAlg", title: "Linear Algebra", track: "hi", color_token: "emerald" },
      { code: "CMSC 125", nickname: "OS", title: "Operating Systems", track: "hi", color_token: "indigo" },
      { code: "CMSC 122", nickname: "HCI", title: "Human Computer Interaction", track: "hi", color_token: "cyan" },
      { code: "CMSC 128.1", nickname: "SoftEng I", title: "Software Engineering I", track: "hi", color_token: "maroon" },
      { code: "CMSC 176", nickname: "DataSci", title: "Fundamentals of Data Science", track: "hi", color_token: "blue" },
      { code: "HI 191", nickname: "HealthInfo", title: "Fundamentals of Health Informatics", track: "hi", color_token: "rose" },
    ],
  },
  {
    id: "3y2s",
    label: "3rd Year · 2nd Sem",
    courses: [
      // StatComp
      { code: "CMSC 128.1", nickname: "SoftEng I", title: "Software Engineering I", track: "statcomp", color_token: "maroon" },
      { code: "CMSC 176", nickname: "DataSci", title: "Fundamentals of Data Science", track: "statcomp", color_token: "blue" },
      { code: "CMSC 122", nickname: "HCI", title: "Human Computer Interaction", track: "statcomp", color_token: "cyan" },
      { code: "StatComp 181.1", nickname: "LinMod", title: "Linear Models in Statistical Computing I", track: "statcomp", color_token: "teal" },
      { code: "Math 174", nickname: "NumAnalysis", title: "Numerical Analysis I", track: "statcomp", color_token: "emerald" },
      { code: "CMSC 150", nickname: "Sec", title: "Computer Security", track: "statcomp", color_token: "rose" },
      // HI
      { code: "Math 121.1", nickname: "DiffEq", title: "Elementary Differential Equations I", track: "hi", color_token: "emerald" },
      { code: "CMSC 128.2", nickname: "SoftEng II", title: "Software Engineering II", track: "hi", color_token: "maroon" },
      { code: "CMSC 138", nickname: "Net", title: "Computer Networking", track: "hi", color_token: "blue" },
      { code: "CMSC 161", nickname: "Graphics", title: "Interactive Computer Graphics", track: "hi", color_token: "violet" },
      { code: "CMSC 177", nickname: "ModelEval", title: "Model Building and Assessment in Data Science", track: "hi", color_token: "indigo" },
      { code: "HI 193.1", nickname: "CompBio", title: "Representation and Algorithms for Computational Biochemistry", track: "hi", color_token: "orange" },
    ],
  },
  {
    id: "4y1s",
    label: "4th Year · 1st Sem",
    courses: [
      { code: "CMSC 199", nickname: "Research", title: "Research Methods in Computer Science", track: "both", color_token: "maroon" },
      { code: "CMSC 197", nickname: "Seminar", title: "Undergraduate Seminar", track: "both", color_token: "slate" },
      // StatComp
      { code: "CMSC 142", nickname: "Algos", title: "Design & Analysis of Algorithms", track: "statcomp", color_token: "indigo" },
      { code: "CMSC 177", nickname: "ModelEval", title: "Model Building and Assessment in Data Science", track: "statcomp", color_token: "blue" },
      { code: "CMSC 128.2", nickname: "SoftEng II", title: "Software Engineering II", track: "statcomp", color_token: "amber" },
      { code: "StatComp 183", nickname: "Multivar", title: "Multivariate Statistical Model", track: "statcomp", color_token: "teal" },
      // HI
      { code: "CMSC 141", nickname: "Automata", title: "Automata & Language Theory", track: "hi", color_token: "violet" },
      { code: "CMSC 150", nickname: "Sec", title: "Computer Security", track: "hi", color_token: "rose" },
      { code: "CMSC 178", nickname: "AlgoDS", title: "Algorithm Design and Software Foundation in Data Science", track: "hi", color_token: "cyan" },
      { code: "HI 192", nickname: "HDSS", title: "Knowledge Representation & Health Decision Support System", track: "hi", color_token: "emerald" },
    ],
  },
  {
    id: "4y2s",
    label: "4th Year · 2nd Sem",
    courses: [
      { code: "CMSC 198", nickname: "SP", title: "Special Problem", track: "both", color_token: "maroon" },
      // StatComp
      { code: "CMSC 141", nickname: "Automata", title: "Automata & Language Theory", track: "statcomp", color_token: "violet" },
      { code: "CMSC 178", nickname: "AlgoDS", title: "Algorithm Design and Software Foundation in Data Science", track: "statcomp", color_token: "cyan" },
      // HI
      { code: "Math 174", nickname: "NumAnalysis", title: "Numerical Analysis I", track: "hi", color_token: "emerald" },
      { code: "CMSC 142", nickname: "Algos", title: "Design & Analysis of Algorithms", track: "hi", color_token: "indigo" },
    ],
  },
];

/**
 * Official UP Manila 2nd Semester AY 2026-2027 dates & holidays
 * from References/UPM Calendar 2026-2027.pdf.
 */
export const UPM_SECOND_SEM_2027_CALENDAR: AcademicEventPreset[] = [
  {
    title: "General Registration (Other Students)",
    category: "academic",
    date_precision: "range",
    start_at: "2027-01-12T00:00:00+08:00",
    end_at: "2027-01-15T23:59:59+08:00",
    description: "Official UP Manila General Registration window for continuing students.",
  },
  {
    title: "Start of Classes (2nd Semester AY 2026–2027)",
    category: "academic",
    date_precision: "exact",
    start_at: "2027-01-18T00:00:00+08:00",
    end_at: null,
    description: "First day of classes for Second Semester 2027.",
  },
  {
    title: "Chinese Lunar New Year",
    category: "holiday",
    date_precision: "exact",
    start_at: "2027-02-06T00:00:00+08:00",
    end_at: null,
    description: "Official holiday listed in UPM Academic Calendar 2026–2027.",
  },
  {
    title: "Mid-Semester",
    category: "academic",
    date_precision: "exact",
    start_at: "2027-03-16T00:00:00+08:00",
    end_at: null,
    description: "Mid-semester checkpoint for 2nd Sem 2027.",
  },
  {
    title: "Reading / Wellness Break",
    category: "academic",
    date_precision: "range",
    start_at: "2027-03-22T00:00:00+08:00",
    end_at: "2027-03-24T23:59:59+08:00",
    description: "UP Manila Reading/Wellness Break prior to Holy Week.",
  },
  {
    title: "Maundy Thursday",
    category: "holiday",
    date_precision: "exact",
    start_at: "2027-03-25T00:00:00+08:00",
    end_at: null,
    description: "Holy Week holiday.",
  },
  {
    title: "Good Friday",
    category: "holiday",
    date_precision: "exact",
    start_at: "2027-03-26T00:00:00+08:00",
    end_at: null,
    description: "Holy Week holiday.",
  },
  {
    title: "Black Saturday",
    category: "holiday",
    date_precision: "exact",
    start_at: "2027-03-27T00:00:00+08:00",
    end_at: null,
    description: "Holy Week holiday.",
  },
  {
    title: "Araw ng Kagitingan",
    category: "holiday",
    date_precision: "exact",
    start_at: "2027-04-09T00:00:00+08:00",
    end_at: null,
    description: "Regular national holiday.",
  },
  {
    title: "Deadline for Dropping Subjects",
    category: "academic",
    date_precision: "exact",
    start_at: "2027-04-14T23:59:00+08:00",
    end_at: null,
    description: "Last day to file dropping of subjects.",
  },
  {
    title: "Deadline for Filing Leave of Absence (LOA)",
    category: "academic",
    date_precision: "exact",
    start_at: "2027-04-23T23:59:00+08:00",
    end_at: null,
    description: "Last day to file LOA for enrolled and non-enrolled students.",
  },
  {
    title: "Labor Day",
    category: "holiday",
    date_precision: "exact",
    start_at: "2027-05-01T00:00:00+08:00",
    end_at: null,
    description: "Regular national holiday.",
  },
  {
    title: "End of Classes",
    category: "academic",
    date_precision: "exact",
    start_at: "2027-05-07T00:00:00+08:00",
    end_at: null,
    description: "Last day of regular classes for 2nd Sem 2027.",
  },
  {
    title: "Integration Period",
    category: "academic",
    date_precision: "exact",
    start_at: "2027-05-08T00:00:00+08:00",
    end_at: null,
    description: "Reading/integration day before final examinations.",
  },
  {
    title: "Final Examination (Other Students)",
    category: "academic",
    date_precision: "range",
    start_at: "2027-05-12T00:00:00+08:00",
    end_at: "2027-05-15T23:59:59+08:00",
    description: "Final examination period for non-graduating students.",
  },
  {
    title: "Deadline for Submission of Grades (Other Students)",
    category: "academic",
    date_precision: "exact",
    start_at: "2027-05-22T00:00:00+08:00",
    end_at: null,
    description: "Faculty deadline for grade submission.",
  },
];

export const COLOR_TOKEN_STYLES: Record<
  ColorToken,
  {
    badge: string;
    dot: string;
    border: string;
    softBg: string;
    rowBg: string;
    pill: string;
  }
> = {
  maroon: {
    badge:
      "bg-[var(--cs2do-c-maroon-badge-bg)] text-[var(--cs2do-c-maroon-badge-text)] border-[var(--cs2do-c-maroon-badge-border)]",
    dot: "bg-[var(--cs2do-c-maroon-dot)]",
    border: "border-l-[var(--cs2do-c-maroon-border)]",
    softBg: "bg-[var(--cs2do-c-maroon-soft)]",
    rowBg:
      "bg-[var(--cs2do-c-maroon-row)] hover:bg-[var(--cs2do-c-maroon-row-hover)]",
    pill:
      "bg-[var(--cs2do-c-maroon-pill-bg)] text-[var(--cs2do-c-maroon-pill-text)] border-[var(--cs2do-c-maroon-pill-border)]",
  },
  slate: {
    badge:
      "bg-[var(--cs2do-c-slate-badge-bg)] text-[var(--cs2do-c-slate-badge-text)] border-[var(--cs2do-c-slate-badge-border)]",
    dot: "bg-[var(--cs2do-c-slate-dot)]",
    border: "border-l-[var(--cs2do-c-slate-border)]",
    softBg: "bg-[var(--cs2do-c-slate-soft)]",
    rowBg:
      "bg-[var(--cs2do-c-slate-row)] hover:bg-[var(--cs2do-c-slate-row-hover)]",
    pill:
      "bg-[var(--cs2do-c-slate-pill-bg)] text-[var(--cs2do-c-slate-pill-text)] border-[var(--cs2do-c-slate-pill-border)]",
  },
  amber: {
    badge:
      "bg-[var(--cs2do-c-amber-badge-bg)] text-[var(--cs2do-c-amber-badge-text)] border-[var(--cs2do-c-amber-badge-border)]",
    dot: "bg-[var(--cs2do-c-amber-dot)]",
    border: "border-l-[var(--cs2do-c-amber-border)]",
    softBg: "bg-[var(--cs2do-c-amber-soft)]",
    rowBg:
      "bg-[var(--cs2do-c-amber-row)] hover:bg-[var(--cs2do-c-amber-row-hover)]",
    pill:
      "bg-[var(--cs2do-c-amber-pill-bg)] text-[var(--cs2do-c-amber-pill-text)] border-[var(--cs2do-c-amber-pill-border)]",
  },
  indigo: {
    badge:
      "bg-[var(--cs2do-c-indigo-badge-bg)] text-[var(--cs2do-c-indigo-badge-text)] border-[var(--cs2do-c-indigo-badge-border)]",
    dot: "bg-[var(--cs2do-c-indigo-dot)]",
    border: "border-l-[var(--cs2do-c-indigo-border)]",
    softBg: "bg-[var(--cs2do-c-indigo-soft)]",
    rowBg:
      "bg-[var(--cs2do-c-indigo-row)] hover:bg-[var(--cs2do-c-indigo-row-hover)]",
    pill:
      "bg-[var(--cs2do-c-indigo-pill-bg)] text-[var(--cs2do-c-indigo-pill-text)] border-[var(--cs2do-c-indigo-pill-border)]",
  },
  teal: {
    badge:
      "bg-[var(--cs2do-c-teal-badge-bg)] text-[var(--cs2do-c-teal-badge-text)] border-[var(--cs2do-c-teal-badge-border)]",
    dot: "bg-[var(--cs2do-c-teal-dot)]",
    border: "border-l-[var(--cs2do-c-teal-border)]",
    softBg: "bg-[var(--cs2do-c-teal-soft)]",
    rowBg:
      "bg-[var(--cs2do-c-teal-row)] hover:bg-[var(--cs2do-c-teal-row-hover)]",
    pill:
      "bg-[var(--cs2do-c-teal-pill-bg)] text-[var(--cs2do-c-teal-pill-text)] border-[var(--cs2do-c-teal-pill-border)]",
  },
  emerald: {
    badge:
      "bg-[var(--cs2do-c-emerald-badge-bg)] text-[var(--cs2do-c-emerald-badge-text)] border-[var(--cs2do-c-emerald-badge-border)]",
    dot: "bg-[var(--cs2do-c-emerald-dot)]",
    border: "border-l-[var(--cs2do-c-emerald-border)]",
    softBg: "bg-[var(--cs2do-c-emerald-soft)]",
    rowBg:
      "bg-[var(--cs2do-c-emerald-row)] hover:bg-[var(--cs2do-c-emerald-row-hover)]",
    pill:
      "bg-[var(--cs2do-c-emerald-pill-bg)] text-[var(--cs2do-c-emerald-pill-text)] border-[var(--cs2do-c-emerald-pill-border)]",
  },
  cyan: {
    badge:
      "bg-[var(--cs2do-c-cyan-badge-bg)] text-[var(--cs2do-c-cyan-badge-text)] border-[var(--cs2do-c-cyan-badge-border)]",
    dot: "bg-[var(--cs2do-c-cyan-dot)]",
    border: "border-l-[var(--cs2do-c-cyan-border)]",
    softBg: "bg-[var(--cs2do-c-cyan-soft)]",
    rowBg:
      "bg-[var(--cs2do-c-cyan-row)] hover:bg-[var(--cs2do-c-cyan-row-hover)]",
    pill:
      "bg-[var(--cs2do-c-cyan-pill-bg)] text-[var(--cs2do-c-cyan-pill-text)] border-[var(--cs2do-c-cyan-pill-border)]",
  },
  violet: {
    badge:
      "bg-[var(--cs2do-c-violet-badge-bg)] text-[var(--cs2do-c-violet-badge-text)] border-[var(--cs2do-c-violet-badge-border)]",
    dot: "bg-[var(--cs2do-c-violet-dot)]",
    border: "border-l-[var(--cs2do-c-violet-border)]",
    softBg: "bg-[var(--cs2do-c-violet-soft)]",
    rowBg:
      "bg-[var(--cs2do-c-violet-row)] hover:bg-[var(--cs2do-c-violet-row-hover)]",
    pill:
      "bg-[var(--cs2do-c-violet-pill-bg)] text-[var(--cs2do-c-violet-pill-text)] border-[var(--cs2do-c-violet-pill-border)]",
  },
  blue: {
    badge:
      "bg-[var(--cs2do-c-blue-badge-bg)] text-[var(--cs2do-c-blue-badge-text)] border-[var(--cs2do-c-blue-badge-border)]",
    dot: "bg-[var(--cs2do-c-blue-dot)]",
    border: "border-l-[var(--cs2do-c-blue-border)]",
    softBg: "bg-[var(--cs2do-c-blue-soft)]",
    rowBg:
      "bg-[var(--cs2do-c-blue-row)] hover:bg-[var(--cs2do-c-blue-row-hover)]",
    pill:
      "bg-[var(--cs2do-c-blue-pill-bg)] text-[var(--cs2do-c-blue-pill-text)] border-[var(--cs2do-c-blue-pill-border)]",
  },
  orange: {
    badge:
      "bg-[var(--cs2do-c-orange-badge-bg)] text-[var(--cs2do-c-orange-badge-text)] border-[var(--cs2do-c-orange-badge-border)]",
    dot: "bg-[var(--cs2do-c-orange-dot)]",
    border: "border-l-[var(--cs2do-c-orange-border)]",
    softBg: "bg-[var(--cs2do-c-orange-soft)]",
    rowBg:
      "bg-[var(--cs2do-c-orange-row)] hover:bg-[var(--cs2do-c-orange-row-hover)]",
    pill:
      "bg-[var(--cs2do-c-orange-pill-bg)] text-[var(--cs2do-c-orange-pill-text)] border-[var(--cs2do-c-orange-pill-border)]",
  },
  rose: {
    badge:
      "bg-[var(--cs2do-c-rose-badge-bg)] text-[var(--cs2do-c-rose-badge-text)] border-[var(--cs2do-c-rose-badge-border)]",
    dot: "bg-[var(--cs2do-c-rose-dot)]",
    border: "border-l-[var(--cs2do-c-rose-border)]",
    softBg: "bg-[var(--cs2do-c-rose-soft)]",
    rowBg:
      "bg-[var(--cs2do-c-rose-row)] hover:bg-[var(--cs2do-c-rose-row-hover)]",
    pill:
      "bg-[var(--cs2do-c-rose-pill-bg)] text-[var(--cs2do-c-rose-pill-text)] border-[var(--cs2do-c-rose-pill-border)]",
  },
};

/** Pill colors for UPM calendar items, which have no course. */
export const UPM_PILL_STYLE =
  "bg-[var(--cs2do-upm-pill-bg)] text-[var(--cs2do-upm-pill-text)] border-[var(--cs2do-upm-pill-border)]";
