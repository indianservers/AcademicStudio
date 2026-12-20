// Additional source references for the explorer. Each row is limited to the
// programme, cohort and semester identified in the linked curriculum.
const documents = {
  Anna: "https://cac.annauniv.edu/uddetails/udug_2023/ICE/B.E.CSE.pdf",
  AU: "https://www.andhrauniversity.edu.in/img/syllabus/CSE.pdf",
  JNTUA:
    "https://dap.jntua.ac.in/wp-content/uploads/2024/08/5.-JNTUA-B.Tech_.-CSE-R23-I-II-Year-Course-Structure-and-Syllabus.pdf",
  Mumbai:
    "https://mu.ac.in/wp-content/uploads/2025/06/6.25-N-B.E.-Computer-Science-Sem-III-IV.pdf",
  MAKAUT: "https://www.makautexam.net/aicte_details/Syllabus/CSE/AllSem23.pdf",
  IPU: "https://www.ipu.ac.in/Pubinfo2024/syllbtechcs2023aff.pdf",
  RTU: "https://rtu.ac.in/home/wp-content/uploads/2018/09/Syllabus-CS.pdf",
  OU: "https://www.osmania.ac.in/Syllabus_2019/Engineering_2020_2021/BE/BE%28CSE%29.pdf",
};
export const additions = [
  [
    "Anna",
    "Anna University",
    "2023",
    1,
    4,
    [
      "HS3151 English for Communication I",
      "MA3151 Matrices and Calculus",
      "PH3151 Engineering Physics",
      "CY3151 Engineering Chemistry",
      "EE3152 Fundamentals of Electrical and Electronics Engineering",
      "GE3153 Programming in C",
      "GE3154 Heritage of Tamils",
      "CS3101 Computational Thinking",
      "PH3161 Physics Laboratory",
      "GE3162 English Laboratory I",
    ],
  ],
  [
    "AU",
    "Andhra University",
    "2020–21",
    1,
    1,
    [
      "CS-1101 Mathematics I",
      "CS-1102 Chemistry",
      "CS-1103 English",
      "CS-1104 CPNM",
      "CS-1105 Discrete Mathematical Structures",
      "CS-1106 English Language Lab",
      "CS-1107 Chemistry Lab",
    ],
  ],
  [
    "JNTUA",
    "JNTUA",
    "R23",
    1,
    3,
    [
      "23A52201T Communicative English",
      "23A51202T Chemistry",
      "23A54101 Linear Algebra & Calculus",
      "23A01201T Basic Civil & Mechanical Engineering",
      "23A05101T Introduction to Programming",
      "23A52201P Communicative English Lab",
      "23A51202P Chemistry Lab",
      "23A03201 Engineering Workshop",
      "23A05101P Computer Programming Lab",
      "23A99201 Health and Wellness, Yoga and Sports",
    ],
  ],
  [
    "OU",
    "Osmania University",
    "2018–19",
    1,
    36,
    [
      "BS101MT Mathematics I",
      "BS103PH Physics",
      "ES101EE Basic Electrical Engineering",
    ],
  ],
  [
    "Mumbai",
    "University of Mumbai",
    "2025 syllabus",
    3,
    16,
    ["2123111 Mathematics for Computer Engineering"],
  ],
  [
    "RTU",
    "Rajasthan Technical University",
    "2018 syllabus",
    3,
    2,
    ["3CS2-01 Advanced Engineering Mathematics"],
  ],
  [
    "IPU",
    "GGSIPU",
    "2023–24",
    1,
    11,
    [
      "BS-105 Applied Physics I",
      "BS-111 Applied Mathematics I",
      "ES-119 Manufacturing Process",
      "BS-151 Physics I Lab",
      "ES-157 Engineering Graphics I",
    ],
  ],
  [
    "IPU",
    "GGSIPU",
    "2023–24",
    2,
    12,
    [
      "BS-106 Applied Physics II",
      "BS-112 Applied Mathematics II",
      "ES-114 Engineering Mechanics",
      "BS-152 Physics II Lab",
      "ES-158 Engineering Graphics II",
      "ES-164 Workshop Practice",
    ],
  ],
  ["MAKAUT", "MAKAUT", "2023–24", 1, 2, ["BS-M101 Mathematics I"]],
].flatMap(([key, authority, regulation, semester, page, rows]) =>
  rows.map((row) => {
    const [courseCode, ...title] = row.split(" ");
    const programme = ["Anna", "OU", "Mumbai"].includes(key)
      ? "B.E."
      : "B.Tech";
    return {
      segment: "Engineering",
      authority,
      regulation,
      grade: programme + " CSE",
      branch: "CSE",
      term: String(semester),
      subject: title.join(" "),
      courseCode,
      reference: documents[key] + "#page=" + page,
      group: "Selected syllabus entries",
    };
  }),
);
