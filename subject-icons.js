import {
  createElement, DraftingCompass, Globe, Laptop, BrainCircuit, Database, Network,
  Code, Cpu, ShieldCheck, Car, Sprout, Shirt, Palette, Music, Mic, Drum, HeartPulse,
  Dumbbell, Landmark, ChartColumn, Calculator, Briefcase, Megaphone, ShoppingBag,
  Plane, Sparkles, CookingPot, ConciergeBell, Film, PencilRuler, Wrench, House,
  Dna, Atom, FlaskConical, BookOpen, Languages, ScrollText, Scale, Leaf, Zap,
  Cog, Building, Brain, Users, Shield, BookMarked, Microscope,
} from "lucide";

// Match compound subjects before broad terms such as science and technology.
const rules = [
  [/social (science|studies)|geograph/i, Globe],
  [/home science/i, House],
  [/artificial intelligence|machine learning|deep learning/i, BrainCircuit],
  [/data structures|database/i, Database],
  [/data science|statistics|analytics|economics|financial markets/i, ChartColumn],
  [/security/i, ShieldCheck],
  [/network|information technology/i, Network],
  [/programming|software|web development|algorithm/i, Code],
  [/computer|informatics/i, Laptop],
  [/electronic|hardware|microprocessor/i, Cpu],
  [/electrical/i, Zap],
  [/mechanical/i, Cog],
  [/civil engineering|construction/i, Building],
  [/math|algebra|geometry|calculus/i, DraftingCompass],
  [/agricultur|horticultur/i, Sprout],
  [/environment|ecology/i, Leaf],
  [/biotechnology|biology|genetics/i, Dna],
  [/physics/i, Atom],
  [/chemistry/i, FlaskConical],
  [/health and physical|physical (education|activity)|sports|yoga/i, Dumbbell],
  [/health|medical|nursing/i, HeartPulse],
  [/history/i, ScrollText],
  [/political|civics|\blaw\b/i, Scale],
  [/psychology/i, Brain],
  [/sociology/i, Users],
  [/^science$|natural science/i, FlaskConical],
  [/science/i, Microscope],
  [/vocal/i, Mic],
  [/percussion/i, Drum],
  [/music/i, Music],
  [/painting|\bart\b/i, Palette],
  [/apparel|fashion|textile/i, Shirt],
  [/automotive|automobile/i, Car],
  [/banking|insurance/i, Landmark],
  [/account|book keeping/i, Calculator],
  [/marketing|sales/i, Megaphone],
  [/retail/i, ShoppingBag],
  [/business|commerce|entrepreneur|management|work experience/i, Briefcase],
  [/tourism|travel/i, Plane],
  [/beauty|wellness/i, Sparkles],
  [/food|nutrition/i, CookingPot],
  [/front office|hospitality/i, ConciergeBell],
  [/media|film/i, Film],
  [/design|drawing/i, PencilRuler],
  [/skill|workshop/i, Wrench],
  [/cadet corps/i, Shield],
  [/literature|english/i, BookOpen],
  [/language|hindi|telugu|sanskrit|tamil|urdu/i, Languages],
];

const markup = new Map();
export function subjectIcon({ subject, group }) {
  const shape = rules.find(([pattern]) => pattern.test(subject))?.[1]
    ?? (/language/i.test(group) ? Languages : BookMarked);
  if (!markup.has(shape)) {
    const svg = createElement(shape);
    svg.setAttribute("aria-hidden", "true");
    markup.set(shape, svg.outerHTML);
  }
  return markup.get(shape);
}
