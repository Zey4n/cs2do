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
    pillOnTint: string;
  }
> = {
  maroon: {
    badge: "bg-[#FBECEB] text-[#6E1D1E] border-[#E8CDCC]",
    dot: "bg-[#A63A3B]",
    border: "border-l-[#7B1113]",
    softBg: "bg-[#FDF1F1]",
    rowBg: "bg-[#FCE8E8] hover:bg-[#F9DADA]",
    pillOnTint: "bg-[#FFFFFF] text-[#7B1113] border-[#E0B7B8]",
  },
  slate: {
    badge: "bg-[#ECEFF3] text-[#283442] border-[#D3D9E2]",
    dot: "bg-[#5A6778]",
    border: "border-l-[#5A6778]",
    softBg: "bg-[#F4F6F9]",
    rowBg: "bg-[#EAEFF4] hover:bg-[#DFE6EE]",
    pillOnTint: "bg-[#FFFFFF] text-[#283442] border-[#C2CCD8]",
  },
  amber: {
    badge: "bg-[#F7EFE0] text-[#5C3D0E] border-[#E4D5B8]",
    dot: "bg-[#9C6E24]",
    border: "border-l-[#9C6E24]",
    softBg: "bg-[#FAF4E8]",
    rowBg: "bg-[#FBF0DA] hover:bg-[#F6E4C2]",
    pillOnTint: "bg-[#FFFFFF] text-[#6B470C] border-[#DFC79A]",
  },
  indigo: {
    badge: "bg-[#EAF0F6] text-[#1D3B58] border-[#CDD9E6]",
    dot: "bg-[#3E6891]",
    border: "border-l-[#3E6891]",
    softBg: "bg-[#F2F6FA]",
    rowBg: "bg-[#E6EFF8] hover:bg-[#D8E6F4]",
    pillOnTint: "bg-[#FFFFFF] text-[#1D3B58] border-[#B8CBE0]",
  },
  teal: {
    badge: "bg-[#E6F2F2] text-[#16484A] border-[#C8DFDF]",
    dot: "bg-[#2E7478]",
    border: "border-l-[#2E7478]",
    softBg: "bg-[#EFF7F7]",
    rowBg: "bg-[#E1F3F2] hover:bg-[#D2EAE8]",
    pillOnTint: "bg-[#FFFFFF] text-[#144B4D] border-[#AED4D3]",
  },
  emerald: {
    badge: "bg-[#E8F2EC] text-[#174A31] border-[#C8DFD1]",
    dot: "bg-[#2D7350]",
    border: "border-l-[#2D7350]",
    softBg: "bg-[#F0F7F3]",
    rowBg: "bg-[#E4F4EA] hover:bg-[#D5ECDF]",
    pillOnTint: "bg-[#FFFFFF] text-[#154D31] border-[#B2D6C0]",
  },
  cyan: {
    badge: "bg-[#EFF2E4] text-[#3B4A18] border-[#D7DEC2]",
    dot: "bg-[#657A32]",
    border: "border-l-[#657A32]",
    softBg: "bg-[#F5F8EE]",
    rowBg: "bg-[#EEF4DF] hover:bg-[#E4ECCE]",
    pillOnTint: "bg-[#FFFFFF] text-[#3B4A18] border-[#C7D3A9]",
  },
  violet: {
    badge: "bg-[#F2ECF6] text-[#472B5E] border-[#DDD0E8]",
    dot: "bg-[#755094]",
    border: "border-l-[#755094]",
    softBg: "bg-[#F7F3FA]",
    rowBg: "bg-[#F2E9F9] hover:bg-[#E7D9F4]",
    pillOnTint: "bg-[#FFFFFF] text-[#4C2A6A] border-[#D0BBE2]",
  },
  blue: {
    badge: "bg-[#ECEEF8] text-[#28326B] border-[#D0D5EB]",
    dot: "bg-[#4B589E]",
    border: "border-l-[#4B589E]",
    softBg: "bg-[#F3F4FB]",
    rowBg: "bg-[#E8ECFA] hover:bg-[#DAE0F6]",
    pillOnTint: "bg-[#FFFFFF] text-[#28326B] border-[#BDC4E6]",
  },
  orange: {
    badge: "bg-[#F5ECE6] text-[#5E2E18] border-[#E3CFC3]",
    dot: "bg-[#965436]",
    border: "border-l-[#965436]",
    softBg: "bg-[#FAF4F0]",
    rowBg: "bg-[#F9EAE1] hover:bg-[#F3DCD0]",
    pillOnTint: "bg-[#FFFFFF] text-[#662F16] border-[#DFBFA9]",
  },
  rose: {
    badge: "bg-[#F9EBF0] text-[#6B1F3A] border-[#E6CCD6]",
    dot: "bg-[#9E3D5F]",
    border: "border-l-[#9E3D5F]",
    softBg: "bg-[#FCF3F6]",
    rowBg: "bg-[#FBE8F0] hover:bg-[#F6D8E5]",
    pillOnTint: "bg-[#FFFFFF] text-[#6E1F3D] border-[#E0B9C8]",
  },
};
