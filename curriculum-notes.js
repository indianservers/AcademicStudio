import { scienceLesson } from "./science-lessons.js";
import { mathLesson } from "./math-lessons.js";
// Short worked examples for the built-in Class 10 Mathematics course.
const examples = {
  "Real Numbers": {
    "Prime factors": [
      "A prime factor is a prime number that divides a whole number exactly.",
      "Divide by the smallest possible prime, then repeat with the quotient until only primes remain.",
      "60 = 2 × 30 = 2 × 2 × 15 = 2² × 3 × 5. Its distinct prime factors are 2, 3 and 5.",
      "Prime numbers",
      "Factor trees",
    ],
    HCF: [
      "The highest common factor is the largest positive integer that divides each number exactly.",
      "Write each number as a product of primes. For each shared prime, take the smaller exponent and multiply the resulting powers.",
      "12 = 2² × 3 and 18 = 2 × 3². The common powers give HCF = 2 × 3 = 6.",
      "Common factors",
      "Prime powers",
    ],
    LCM: [
      "The least common multiple is the smallest positive multiple shared by the given numbers.",
      "Take each prime that occurs in either number and use its highest exponent.",
      "12 = 2² × 3 and 18 = 2 × 3². Their LCM is 2² × 3² = 36.",
      "Multiples",
      "Prime powers",
    ],
  },
  Polynomials: {
    Degree: [
      "The degree of a nonzero polynomial in one variable is its highest exponent with a nonzero coefficient.",
      "Combine like terms before identifying the highest power.",
      "In 3x⁴ − 3x⁴ + 5x² − 1, the fourth powers cancel. The degree is 2.",
      "Coefficients",
      "Exponents",
    ],
    Zeros: [
      "A zero of a polynomial is an input that makes its value zero.",
      "On a graph, real zeros are the x-coordinates where the curve meets the x-axis.",
      "For p(x) = x² − 4, both p(2) and p(−2) equal zero.",
      "Roots",
      "Intercepts",
    ],
    Factorisation: [
      "Factorisation expresses a polynomial as a product of simpler expressions.",
      "For a monic quadratic, look for two numbers whose sum is the linear coefficient and whose product is the constant.",
      "x² + 5x + 6 = (x + 2)(x + 3), since 2 + 3 = 5 and 2 × 3 = 6.",
      "Binomials",
      "Products",
    ],
  },
  "Linear Equations": {
    Graphing: [
      "Each solution of a linear equation in two variables is a point on its line.",
      "Plot two points per line. An intersection satisfies both equations.",
      "y = x + 1 and y = 5 − x meet at (2, 3).",
      "Coordinates",
      "Intersection",
    ],
    Substitution: [
      "Substitution replaces a variable with an equivalent expression.",
      "Isolate one variable and substitute its expression into the second equation.",
      "If y = x + 1 and x + y = 7, then 2x + 1 = 7. So x = 3 and y = 4.",
      "Equivalent expressions",
    ],
    Elimination: [
      "Elimination removes a variable by adding or subtracting equations.",
      "Align the coefficients of one variable before combining the equations.",
      "Adding x + y = 8 and x − y = 2 gives 2x = 10, so x = 5 and y = 3.",
      "Coefficients",
    ],
  },
  "Quadratic Equations": {
    Roots: [
      "Roots are values that satisfy the quadratic equation.",
      "Factor the expression and set each factor equal to zero.",
      "x² − 9 = (x − 3)(x + 3) = 0 has roots 3 and −3.",
      "Zero product property",
    ],
    Discriminant: [
      "For ax² + bx + c = 0 with a ≠ 0, the discriminant is b² − 4ac.",
      "Positive, zero and negative values indicate two distinct, one repeated and no real roots respectively.",
      "For x² − 4x + 4 = 0, the discriminant is 16 − 16 = 0.",
      "Nature of roots",
    ],
    Formula: [
      "The quadratic formula gives x = (−b ± √(b² − 4ac)) / (2a).",
      "Identify a, b and c including their signs before substituting.",
      "For x² − 5x + 6 = 0, x = (5 ± 1) / 2, giving 3 and 2.",
      "Quadratic formula",
    ],
  },
  "Arithmetic Progressions": {
    Sequence: [
      "An arithmetic progression is a sequence with a constant difference between consecutive terms.",
      "Starting from a, add the common difference d at each step.",
      "3, 7, 11, 15 follows the rule aₙ = 3 + (n − 1) × 4.",
      "First term",
      "Nth term",
    ],
    "Common difference": [
      "The common difference is the fixed change from one term to the next.",
      "Subtract each term from the next to check that the change stays constant.",
      "In 12, 9, 6, 3 the common difference is −3.",
      "Consecutive terms",
    ],
    Sum: [
      "The sum of an arithmetic progression is the number of terms times the mean of the first and last terms.",
      "Pair terms from opposite ends. Each pair has the same sum.",
      "2 + 4 + 6 + 8 + 10 = 5 × (2 + 10) / 2 = 30.",
      "Series",
      "Arithmetic mean",
    ],
  },
};
const computing = {
  "Computer hardware": [
    "Hardware is the physical equipment a computer uses to accept, process, store and output data.",
    "The processor executes instructions. RAM holds data in use, while storage keeps saved files after power is switched off.",
    "When you open a slide deck, the computer reads it from storage into RAM. The processor runs the presentation software and the display shows the slides.",
    "Input and output",
    "CPU",
    "RAM",
    "Storage",
  ],
  "Operating systems": [
    "An operating system manages the computer’s hardware and provides services for applications.",
    "It schedules work, allocates memory and manages access to files and devices.",
    "When two applications send documents to one printer, the operating system can queue the jobs and print them in order.",
    "Processes",
    "Memory",
    "Devices",
  ],
  Spreadsheets: [
    "A spreadsheet organises data in cells and calculates results using formulas.",
    "A cell reference combines a column letter and a row number. A range includes all cells between two references.",
    "If B2, B3 and B4 contain 12, 18 and 15, then =AVERAGE(B2:B4) returns 15.",
    "Cell references",
    "Ranges",
    "Formulas",
  ],
  Presentations: [
    "A presentation uses a sequence of slides to communicate an idea to an audience.",
    "Give each slide one main point and use visual evidence to support it.",
    "For a rainfall report, introduce the question, show a monthly rainfall chart, then highlight the wettest month.",
    "Slide layouts",
    "Visual hierarchy",
  ],
  HTML: [
    "HTML describes the structure and meaning of web content.",
    "Elements identify the role of text, images and links on a page.",
    "<h1>School library</h1> creates a top-level heading. <p>Open daily</p> adds a paragraph.",
    "Elements",
    "Tags",
    "Attributes",
  ],
  CSS: [
    "CSS controls how a browser presents a document.",
    "A selector identifies the elements to style. Declarations set properties for those elements.",
    "p { color: navy; } sets the text colour of matching paragraphs to navy.",
    "Selectors",
    "Properties",
  ],
  Java: [
    "Java is a programming language that uses types to describe the values variables can hold.",
    "A Java compiler converts source code into bytecode that a Java virtual machine can run.",
    "int total = 12 + 8; stores the integer 20 in total.",
    "Types",
    "Variables",
    "Bytecode",
  ],
  "Object oriented programming": [
    "Object-oriented programming groups related data and behaviour into objects.",
    "A class defines the fields and methods available to its instances.",
    "A LibraryBook object can store a title and provide a borrow() method that updates its availability.",
    "Classes",
    "Objects",
    "Methods",
  ],
  "Database design": [
    "Database design organises related records into a structure that supports reliable retrieval and updates.",
    "A primary key identifies a record. A foreign key links it to a record in another table.",
    "A Loans table can store a student ID and book ID to link each loan to a student and a book.",
    "Tables",
    "Primary keys",
    "Relationships",
  ],
  "Online safety": [
    "Online safety includes protecting personal information and making deliberate choices about what to share.",
    "Consider who can see a post and what details someone could infer from it.",
    "Before sharing a class photo, check consent and look for names or addresses visible in the background.",
    "Privacy",
    "Consent",
  ],
};
export function exampleFor(course, chapter, topic) {
  if (course.board === "CBSE" && course.subject === "Science" && String(course.grade) === "10") return scienceLesson(chapter, topic);
  if (course.subject === "Computer Applications")
    return unpack(computing[topic]);
  if (course.subject !== "Mathematics" || String(course.grade) !== "10") return;
  return mathLesson(topic) || unpack(examples[chapter]?.[topic]);
}
function unpack(row) {
  if (!Array.isArray(row)) return;
  const [definition, explanation, example, ...concepts] = row;
  return { definition, explanation, example, concepts };
}
