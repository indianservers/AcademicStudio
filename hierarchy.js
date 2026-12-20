export const segments = [
  "All Institutions",
  "School",
  "Higher Secondary",
  "Engineering",
  "Degree",
];
export const typesOfInstitution = [
  "Pre-primary school",
  "School",
  "Higher secondary school",
  "Intermediate college",
  "Junior college",
  "Engineering college",
  "Degree college",
  "Autonomous college",
  "University",
  "Professional institute",
  "Vocational institute",
  "Independent",
];
export const boards = [
  "CBSE",
  "ICSE",
  "ISC",
  "Cambridge",
  "IB",
  "State board",
  "Intermediate board",
  "University",
  "Autonomous",
  "Other",
];
export const stages = [
  "Early years",
  "School",
  "Intermediate",
  "Undergraduate",
  "Postgraduate",
  "Professional",
  "Vocational",
  "Diploma",
  "Research",
];
export const grades = [
  "Nursery",
  "LKG",
  "UKG",
  ...Array.from({ length: 12 }, (_, i) => String(i + 1)),
];
export function hierarchy(course) {
  const stage =
    course.stage ||
    { School: "School", "Higher Secondary": "Intermediate" }[course.segment] ||
    "Undergraduate";
  if (stage === "Early years")
    return [
      "Theme",
      "Teacher",
      "Learning area",
      "Level",
      "Term",
      "Section",
      "Development goals",
    ];
  if (stage === "School" || stage === "Intermediate")
    return [
      "Chapter",
      "Teacher",
      "Subject",
      "Class",
      "Term",
      "Section",
      "Learning outcomes",
    ];
  if (stage === "Vocational" || stage === "Professional")
    return [
      "Module",
      "Instructor",
      "Course",
      "Qualification",
      "Training period",
      "Cohort",
      "Competencies",
    ];
  return [
    "Unit",
    "Faculty",
    "Course",
    "Programme",
    "Semester",
    "Batch",
    "COs / POs",
  ];
}
export function profile(x) {
  return [
    x.institution,
    x.institutionType,
    x.board,
    x.authority,
    x.stage,
    x.grade,
    x.section,
    x.term,
    x.subject,
  ]
    .filter(Boolean)
    .join(" · ");
}
