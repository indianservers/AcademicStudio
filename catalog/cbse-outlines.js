import { vocationalPaths } from "./skill-paths.js";
import mathTextbooks from "./math-textbooks.json" with {type:"json"};
import otherTextbooks from "./ncert-chapters.json" with {type:"json"};
import skillPages from "./skill-pages.json" with {type:"json"};
// Attach the common Part A skills to syllabi listing all five units for this class.
const employability = {
  9: ["Communication channels>Message exchange>Sender and receiver","Personal strengths>Confidence>Self-awareness","ICT basics>Computer components>Input and output","Entrepreneurs>Economic roles>Innovation","Natural resources>Responsible use>Conservation"],
  10: ["Feedback>Listening barriers>Active listening","Self-management>Working independently>Self-motivation","Digital organisation>File management>Folders","Enterprise>Business roles>Entrepreneurship","Sustainability>Resource use>Conservation"],
  11: ["Communication>Non-verbal cues>Body language","Personal development>Identifying strengths>Self-awareness","Digital documents>Formatting>Styles","Business ideas>Identifying opportunities>Customer needs","Environment>Green economy>Resource efficiency"],
  12: ["Communication>Effective speaking>Clarity","Goal setting>Prioritisation>Time management","Spreadsheets>Cell references>Formulas","Enterprise planning>Business decisions>Risk","Green jobs>Employment sectors>Sustainable development"]
};
export function skillUnits(mapping) {
  const page = skillPages[mapping.id];
  if (!page || page[0] !== Number(mapping.grade)) return [];
  const labels = ["Communication","Self-management","Information and Communication Technology","Entrepreneurial","Green"];
  const common = employability[page[0]].map((path,i)=>{
    const [title,sub,key] = path.split(">");
    return {name:"Part A · "+labels[i]+" Skills",sourceUrl:mapping.url+"#page="+page[1],
      topicDetails:[{title,subtopics:[sub],concepts:[key]}]};
  });
  const code = mapping.url.split("/").at(-1).slice(0,3);
  const paths = vocationalPaths.get(mapping.grade+"-"+code);
  return common.concat((paths||[]).map(detail=>({
    name:"Part B · "+detail.title,sourceUrl:mapping.url+"#page="+page[1],
    topicDetails:[detail]
  })));
}
// Book contents and syllabus headings with teacher-facing study paths.
// Each path describes topic > subtopic > key concept(s). No assessment weighting implied.
export const outlines = new Map();
function book(grade, subject, source, lines) {
  const key = grade + "/" + subject;
  const chapters = outlines.get(key) || [];
  const url = source === "syllabus" ? "" : source.startsWith("archive_") ? "https://cbseacademic.nic.in/web_material/CurriculumMain26/Sec/"+source.slice(8)+"_Sec_2025-26.pdf#page=2" : "https://ncert.nic.in/textbook/pdf/" + source + "ps.pdf";
  for (const row of lines.trim().split("\n")) {
    const [name,...paths] = row.split("|");
    const topicDetails = paths.map(path=>{
      const [title,sub,keys] = path.split(">");
      if (!title || !sub || !keys || title.includes(",")) throw Error(row);
      return {title,subtopics:sub.split(";"),concepts:keys.split(";")};
    });
    chapters.push({name, topicDetails, topics:topicDetails.map(t=>t.title).join(","), sourceUrl:url});
  }
  outlines.set(key,chapters);
}
const math="Mathematics", science="Science", world="The World Around Us";
book(1,math,"aejm1",`
Finding the Furry Cat!|Position>Locating objects>Above and below;Inside and outside
What is Long? What is Round?|Shapes>Sorting objects>Rolling;Sliding
Mango Treat|Numbers to 9>Counting sets>One-to-one correspondence
Making 10|Numbers to 20>Bundling objects>Tens;Ones
How Many?|Single-digit operations>Joining and taking away>Sum;Difference
Vegetable Farm|Operations to 20>Making a ten>Number bonds
Lina’s Family|Measurement>Comparing lengths>Non-standard units
Fun with Numbers|Numbers to 99>Grouping by ten>Place value
Utsav|Patterns>Continuing sequences>Repeating unit
How do I Spend my Day?|Time>Ordering activities>Before and after
How Many Times?|Equal groups>Repeated addition>Multiplication
How Much Can We Spend?|Money>Combining coins>Rupee;Total cost
So Many Toys|Data>Sorting toys>Category;Count`);
book(2,math,"bejm1",`
A Day at the Beach|Counting groups>Skip counting>Equal intervals
Shapes Around Us|Solids>Exploring surfaces>Flat and curved faces
Fun with Numbers|Numbers to 100>Comparing numbers>Tens and ones
Shadow Story (Togalu)|Plane shapes>Tracing outlines>Sides;Corners
Playing with Lines|Line orientation>Sorting strokes>Horizontal;Vertical;Slanting
Decoration for Festival|Addition and subtraction>Grouping ones>Regrouping
Rani’s Gift|Measurement>Comparing lengths>Handspan;Uniform units
Grouping and Sharing|Division>Sharing equally>Group size
Which Season is it?|Calendar>Months and seasons>Time cycles
Fun at the Fair|Money>Buying goods>Change
Data Handling|Picture charts>Comparing groups>Frequency`);
book(3,math,"cemm1",`
What’s in a Name?|Data>Comparing name lengths>Letter count
Toy Joy|Solids>Building toys>Faces;Edges;Vertices
Double Century|Numbers to 200>Number lines>Order;Intervals
Vacation with My Nani Maa|Arithmetic>Travel distances>Sum;Difference
Fun with Shapes|Plane shapes>Matching boundaries>Squares;Rectangles
House of Hundreds – I|Three-digit numbers>Bundling tens>Hundreds
Raksha Bandhan|Grouping>Repeated addition>Multiplication
Fair Share|Fractions>Dividing a whole>Halves;Quarters
House of Hundreds – II|Number sense>Ordering three-digit numbers>Place value
Fun at Class Party!|Length>Comparing distances>Metre;Centimetre
Filling and Lifting|Capacity and mass>Comparing containers>Litre;Kilogram
Give and Take|Arithmetic>Column operations>Regrouping
Time Goes On|Time>Reading clocks>Hours;Minutes
The Surajkund Fair|Patterns>Repeated designs>Symmetry`);
book(4,math,"demm1",`
Shapes Around Us|Geometry>Solid models>Faces;Nets
Hide and Seek|Spatial reasoning>Object views>Perspective
Pattern Around Us|Patterns>Number sequences>Rule
Thousands Around Us|Four-digit numbers>Expanded form>Place value
Sharing and Measuring|Fractions>Equal parts>Unit fraction
Measuring Length|Length>Unit conversions>Metres;Centimetres
The Cleanest Village|Arithmetic>Comparing totals>Difference
Weigh it, Pour it|Measures>Capacity;Mass>Millilitre;Gram
Equal Groups|Multiplication>Arrays>Rows;Columns
Elephants, Tigers, and Leopards|Number sense>Comparing populations>Magnitude
Fun with Symmetry|Reflection>Paper folding>Line of symmetry
Ticking Clocks and Turning Calendar|Time>Elapsed time>Duration
The Transport Museum|Money>Ticket costs>Total;Change
Data Handling|Graphs>Reading charts>Scale;Frequency`);
book(6,math,"fegp1",`
Patterns in Mathematics|Sequences>Figurate numbers>Triangular numbers;Square numbers|Shape patterns>Growing figures>Regular polygons|Sequence relationships>Odd numbers>Square numbers
Lines and Angles|Geometry>Measuring turns>Ray;Vertex;Degree|Points and lines>Endpoints>Ray;Line segment|Angle measurement>Reading a protractor>Degrees
Number Play|Digit patterns>Reversing numbers>Palindrome|Supercells>Neighbour comparisons>Maximum|Kaprekar routine>Rearranging digits>Subtraction|Clock patterns>Time notation>Digit reversal
Data Handling and Presentation|Data displays>Tally charts;Bar graphs>Frequency;Scale|Tally marks>Grouping observations>Frequency|Pictographs>Picture keys>Half symbols
Prime Time|Divisibility>Prime factorisation>Factors;Multiples;Coprime numbers|Prime numbers>Factor pairs>Prime;Composite|Common factors and multiples>Sharing and repeats>Factors;Multiples|Co-prime pairs>Shared factors>Relative primality
Perimeter and Area|Rectangles>Boundary and surface>Linear units;Square units|Area of a triangle>Diagonal halves>Square units
Fractions|Equivalence>Comparing shares>Numerator;Denominator|Mixed fractions>Regrouping>Whole and part|Fraction operations>Common units>Addition;Subtraction
Playing with Constructions|Compass constructions>Circles>Radius;Centre|Constructing rectangles>Perpendicular sides>Right angles
Symmetry|Transformations>Reflection;Rotation>Axis;Order|Rotational symmetry>Repeating turns>Order
The Other Side of Zero|Integers>Number line>Opposites;Negative numbers|Token model>Zero pairs>Signed counters`);
book(7,math,"gegp1",`
Large Numbers Around Us|Numeration>Estimation>Rounding;Place value
Arithmetic Expressions|Operations>Grouping terms>Brackets;Precedence
A Peek Beyond the Point|Decimals>Place value>Tenths;Hundredths
Expressions using Letter-Numbers|Algebra>Forming expressions>Variable;Coefficient
Parallel and Intersecting Lines|Transversals>Angle pairs>Corresponding angles
Number Play|Parity>Odd and even sums>Remainder
A Tale of Three Intersecting Lines|Triangles>Angle relations>Angle sum;Exterior angle
Working with Fractions|Fraction arithmetic>Common denominators>Equivalent fractions`);
book(7,math,"gegp2",`
Geometric Twins|Congruence>Matching triangles>Corresponding sides
Operations with Integers|Signed numbers>Products and quotients>Sign rules
Finding Common Ground|Common factors>Prime decomposition>HCF;LCM
Another Peek Beyond the Point|Decimal operations>Scaling by powers of ten>Place value
Connecting the Dots...|Data interpretation>Comparing distributions>Mean;Range
Constructions and Tilings|Tessellations>Fitting polygons>Angles around a point
Finding the Unknown|Equations>Balancing sides>Inverse operations`);
book(8,math,"hegp1",`
A Square and A Cube|Powers>Perfect powers>Square root;Cube root
Power Play|Exponents>Multiplying powers>Base;Index
A Story of Numbers|Numeration>Number systems>Positional notation
Quadrilaterals|Polygons>Classifying quadrilaterals>Parallel sides;Diagonals
Number Play|Divisibility>Digit tests>Remainder
We Distribute, Yet Things Multiply|Products>Expanding brackets>Distributive property
Proportional Reasoning-1|Ratios>Equivalent ratios>Unit rate`);
book(8,math,"hegp2",`
Fractions in Disguise|Rational numbers>Decimal forms>Terminating decimals
The Baudhayana-Pythagoras Theorem|Right triangles>Side lengths>Hypotenuse;Sum of squares
Proportional Reasoning-2|Proportion>Comparing rates>Direct variation;Inverse variation
Exploring Some Geometric Themes|Geometry>Fractals and views>Self-similarity;Projections
Tales by Dots and Lines|Graphs>Line graphs>Time series;Change
Algebra Play|Expressions>Calendar patterns>Variables;Equivalent sums
Area|Composite shapes>Decomposition>Area additivity`);
book(5,"Mathematics","eemm1",`We the Travellers — I|Large numbers>Comparing distances>Place value
Fractions|Fraction operations>Equal shares>Equivalent fractions
Angles as Turns|Rotation>Comparing angles>Right angle
We the Travellers — II|Journey calculations>Distance totals>Addition;Subtraction
Far and Near|Length>Converting units>Kilometre;Metre
The Dairy Farm|Milk sales>Calculating cost>Unit price
Shapes and Patterns|Geometry>Repeating designs>Polygons
Weight and Capacity|Measurement>Unit conversion>Grams;Litres
Coconut Farm|Grouping>Equal rows>Products;Quotients
Symmetrical Designs|Reflection>Matching halves>Axis of symmetry
Grandmother’s Quilt|Area>Covering surfaces>Square units
Racing Seconds|Time>Comparing durations>Seconds;Minutes
Animal Jumps|Number line>Equal steps>Multiples
Maps and Locations|Directions>Locating landmarks>Relative position
Data Through Pictures|Pictographs>Interpreting symbols>Key;Scale`);
book(3,"The World Around Us","ceev1",`Family and Friends|Relationships>Sharing work>Cooperation
Going to the Mela|Travel>Finding routes>Landmarks
Celebrating Festivals|Community>Local customs>Diversity
Getting to Know Plants|Plant parts>Comparing leaves>Shape;Veins
Plants and Animals Live Together|Habitats>Food and shelter>Interdependence
Living in Harmony|Living things>Care for animals>Coexistence
Water—A Precious Gift|Water supply>Saving water>Conservation
Food We Eat|Food sources>Farm produce>Plant foods
Staying Healthy and Happy|Healthy habits>Personal care>Hygiene
This World of Things|Materials>Sorting objects>Properties
Making Things|Craft>Tools and materials>Raw materials
Taking Charge of Waste|Waste management>Separation>Reuse;Recycling`);
book(4,"The World Around Us","deev1",`Living Together|Community>Family roles>Shared responsibility
Exploring Our Neighbourhood|Local services>Mapping places>Landmarks
Nature Trail|Habitats>Observing wildlife>Diversity
Growing up with Nature|Growth>Seed to plant>Germination
Food for Health|Nutrition>Food groups>Balanced diet
Happy and Healthy Living|Well-being>Daily routine>Exercise;Rest
How Things Work|Tools>Moving objects>Force
How Things are Made|Production>Craft processes>Materials
Different Lands, Different Lives|Landforms>Local livelihoods>Adaptation
Our Sky|Sky observation>Day and night>Sun;Moon`);
book(6,"Science","fecu1",`The Wonderful World of Science|Inquiry>Testing predictions>Evidence
Diversity in the Living World|Classification>Plant groups>Venation;Root systems|Habitats>Animal adaptations>Survival|Plant forms>Roots and stems>Taproot;Fibrous roots
Mindful Eating: A Path to a Healthy Body|Nutrition>Food components>Carbohydrates;Proteins;Fats|Diet>Deficiency diseases>Vitamins;Minerals|Food tests>Interpreting results>Starch|Millets>Grain diversity>Local crops|Food miles>Transport distance>Farm to plate
Exploring Magnets|Magnetic materials>Testing attraction>Iron|Poles>Interactions>Repulsion;Attraction|Finding directions>Compass>North and south
Measurement of Length and Motion|Length>Reading a scale>SI unit|Motion>Paths>Circular motion;Linear motion|Standard units>Length conversion>Metre;Centimetre|Curved lengths>Flexible measures>Thread
Materials Around Us|Classification>Material properties>Solubility;Transparency;Hardness|Matter>Mass and volume>Space occupied|Solubility>Mixing materials>Soluble;Insoluble
Temperature and its Measurement|Thermometers>Scale readings>Celsius;Range|Temperature and touch>Comparing readings>Measurement
A Journey through States of Water|State changes>Heating and cooling>Evaporation;Condensation|Water cycle>Cloud formation>Precipitation|Evaporative cooling>Energy transfer>Cooling
Methods of Separation in Everyday Life|Mixtures>Particle size>Sieving;Filtration|Settling>Separating liquids>Sedimentation;Decantation|Winnowing and threshing>Grain processing>Air movement|Filtration>Separating insoluble solids>Residue
Living Creatures: Exploring their Characteristics|Life processes>Plant response>Growth;Movement|Life cycles>Frog development>Metamorphosis|Seed germination>Reading evidence>Air;Water|Frog development>Metamorphosis>Tadpole
Nature’s Treasures|Resources>Conservation>Renewable resources;Fossil fuels|Air and wind>Moving air>Wind energy|Solar energy>Uses of sunlight>Heat;Electricity|Forests and soil>Conservation>Erosion|Fossil fuels>Resource renewal>Coal;Petroleum
Beyond Earth|Solar system>Orbiting bodies>Planets;Satellites|Night sky>Star patterns>Constellations|Galaxies and universe>Cosmic scale>Milky Way`);
book(7,"Science","gecu1",`The Ever-Evolving World of Science|Scientific inquiry>Revising explanations>Evidence
Exploring Substances: Acidic, Basic, and Neutral|Indicators>Litmus test>Acid;Base|Reactions>Neutralisation>Salt;Water
Electricity: Circuits and their Components|Circuits>Current path>Cell;Switch;Conductor
The World of Metals and Non-metals|Material properties>Comparing solids>Malleability;Conductivity
Changes Around Us: Physical and Chemical|Changes>Formation of new substances>Rusting;Combustion
Adolescence: A Stage of Growth and Change|Development>Adolescent changes>Puberty;Hormones
Heat Transfer in Nature|Energy transfer>Heat flow>Conduction;Convection;Radiation
Measurement of Time and Motion|Speed>Distance and time>Uniform motion;Average speed
Life Processes in Animals|Digestion>Nutrient uptake>Absorption|Respiration>Gas exchange>Oxygen
Life Processes in Plants|Nutrition>Photosynthesis>Chlorophyll;Carbon dioxide|Transport>Water loss>Transpiration
Light: Shadows and Reflections|Light paths>Opaque objects>Shadow|Mirrors>Image formation>Reflection
Earth, Moon, and the Sun|Orbital motion>Relative positions>Eclipses;Lunar phases`);
book(8,"Science","hecu1",`Exploring the Investigative World of Science|Inquiry>Fair tests>Variables;Evidence
The Invisible Living World: Beyond Our Naked Eye|Microscopy>Cell structure>Cell membrane;Nucleus|Microorganisms>Diversity>Bacteria;Fungi
Health: The Ultimate Treasure|Disease>Prevention>Immunity;Hygiene
Electricity: Magnetic and Heating Effects|Electric current>Magnetic field>Electromagnet|Heating>Electrical safety>Fuse
Exploring Forces|Interactions>Contact forces>Friction|Non-contact forces>Attraction>Gravity
Pressure, Winds, Storms, and Cyclones|Pressure>Force per area>Atmospheric pressure|Weather>Air movement>Pressure difference
Particulate Nature of Matter|Particle model>States of matter>Spacing;Motion
Nature of Matter: Elements, Compounds, and Mixtures|Classification>Pure substances>Element;Compound
The Amazing World of Solutes, Solvents, and Solutions|Solutions>Dissolving>Solubility;Saturation
Light: Mirrors and Lenses|Reflection>Curved mirrors>Focus|Refraction>Lens types>Convex;Concave
Keeping Time with the Skies|Astronomical cycles>Calendars>Day;Month;Year
How Nature Works in Harmony|Ecosystems>Feeding relationships>Food webs;Decomposers
Our Home: Earth, a Unique Life Sustaining Planet|Habitability>Conditions for life>Atmosphere;Liquid water`);
book(9,"Mathematics","syllabus",`Number System|Real numbers>Decimal expansions>Rational numbers;Irrational numbers
Introduction to Polynomials|Polynomial terms>Classification>Degree;Coefficient
Sequences and Progressions|Patterns>Arithmetic sequences>Common difference
Exploring Algebraic Identities|Products>Binomial expansion>Difference of squares
Linear Equations in Two Variables|Solution sets>Graphing>Ordered pairs
Coordinate Geometry|Cartesian plane>Plotting points>Quadrants;Origin
Introduction to Euclid’s Geometry|Deduction>Axioms and postulates>Proof
Lines and Angles|Transversals>Parallel lines>Alternate angles
Triangles|Congruence>Criteria>SSS;SAS;ASA
Quadrilaterals|Parallelograms>Diagonals>Bisection
Circles|Chords>Central angles>Equal chords
Area and Perimeter|Triangles>Side lengths>Semiperimeter;Heron’s formula
Surface Area and Volume|Solids>Comparing measures>Square units;Cubic units
Statistics|Data representation>Frequency distributions>Class interval
Introduction to Probability|Chance>Possible results>Event;Outcome`);
book(9,"Science","iesc1",`Exploration: Entering the World of Secondary Science|Scientific reasoning>Question design>Testable hypotheses;Evidence
Cell: The Building Block of Life|Cell structure>Plant and animal cells>Organelles;Membrane|Transport>Movement of water>Osmosis
Tissues in Action|Plant tissues>Growth>Meristem|Animal tissues>Movement>Muscle
Describing Motion Around Us|Kinematics>Velocity-time graphs>Acceleration;Displacement
Exploring Mixtures and their Separation|Mixtures>Solution properties>Solute;Suspension;Colloid
How Forces Affect Motion|Newton’s laws>Momentum change>Inertia;Acceleration
Work, Energy and Simple Machines|Mechanical energy>Energy transfer>Work;Power|Machines>Levers>Mechanical advantage
Journey Inside the Atom|Atomic model>Nuclear particles>Protons;Neutrons;Isotopes
Atomic Foundations of Matter|Chemical combination>Mass relations>Conservation of mass
Sound Waves: Characteristics and Applications|Waves>Propagation>Frequency;Amplitude;Speed
Reproduction: How Life Continues|Life cycles>Flowering plants>Pollination;Fertilisation
Patterns in Life: Diversity and Classification|Classification>Shared features>Species
Earth as a System: Energy, Matter & Life|Earth systems>Matter cycling>Water cycle;Energy flow`);
book(10,"Mathematics","syllabus",`Real Numbers|Prime factorisation>Factor trees>Prime powers;HCF;LCM|Fundamental theorem of arithmetic>Uniqueness of prime decomposition>Order of factors;Prime exponents|Irrational numbers>Proof by contradiction>Square roots
Polynomials|Zeroes>Graphs>Axis intercepts|Quadratic polynomials>Zeroes and coefficients>Sum of roots;Product of roots
Pair of Linear Equations in Two Variables|Graphical solution>Lines>Consistency;Intersection|Algebraic solution>Solving pairs>Substitution;Elimination
Quadratic Equations|Roots>Factorisation;Quadratic formula>Zero product|Nature of roots>Discriminant>Equal roots;Distinct roots
Arithmetic Progressions|Sequences>General term>First term;Common difference|Series>Sum of first n terms>Pairing terms
Triangles|Similarity>Criteria>AA;SSS;SAS|Proportionality>Parallel lines>Basic proportionality theorem
Coordinate Geometry|Distance>Two points>Cartesian distance|Section formula>Internal division>Ratio;Midpoint
Introduction to Trigonometry|Right triangles>Trigonometric ratios>Sine;Cosine;Tangent|Identities>Squared ratios>Pythagorean identity
Some Applications of Trigonometry|Heights and distances>Line of sight>Elevation;Depression
Circles|Tangents>Radius at point of contact>Perpendicularity|External point>Two tangents>Equal lengths
Areas Related to Circles|Sectors>Central angles>Arc length;Sector area|Segments>Area difference>Chord
Surface Areas and Volumes|Composite solids>Combining solids>Exposed area;Volume additivity
Statistics|Central tendency>Grouped data>Mean;Median;Mode
Probability|Classical probability>Equally likely outcomes>Sample space;Complement`);
book(10,"Science","syllabus",`Chemical Reactions and Equations|Equations>Balancing>Conservation of mass|Reaction types>Displacement;Decomposition>Oxidation;Reduction
Acids, Bases and Salts|Acidity>Indicators>pH;Neutralisation|Common salts>Uses>Baking soda;Washing soda
Metals and Non-metals|Reactivity>Displacement>Reactivity series|Ionic compounds>Electron transfer>Cation;Anion|Corrosion>Prevention>Protective coatings
Carbon and its Compounds|Carbon bonding>Covalent bonds>Tetravalency;Catenation|Hydrocarbons>Homologous series>Functional groups;Saturation|Soaps>Cleaning action>Micelles
Life Processes|Nutrition>Autotrophic nutrition>Photosynthesis|Respiration>Energy release>Aerobic respiration|Transport>Circulation>Heart;Blood vessels|Excretion>Kidney>Nephron
Control and Coordination|Nervous system>Reflexes>Neuron;Synapse|Plant responses>Tropisms>Auxin
How do Organisms Reproduce?|Reproduction>Modes>Sexual reproduction;Asexual reproduction|Plant reproduction>Seed formation>Pollination;Fertilisation
Heredity|Inheritance>Mendelian crosses>Dominance;Recessive traits|Sex determination>Chromosomes>X chromosome;Y chromosome
Light – Reflection and Refraction|Mirrors>Image formation>Focus;Magnification|Lenses>Ray diagrams>Refractive index;Power
The Human Eye and the Colourful World|Vision>Corrective lenses>Myopia;Hypermetropia|White light>Prisms>Dispersion;Spectrum
Electricity|Circuits>Ohm’s law>Current;Potential difference;Resistance|Resistors>Combinations>Series;Parallel|Energy>Heating effect>Power
Magnetic Effects of Electric Current|Fields>Current-carrying wire>Right-hand thumb rule|Force>Motor effect>Fleming’s left-hand rule|Domestic circuits>Protection>Earthing;Fuse
Our Environment|Ecosystems>Food chains>Trophic levels;Energy transfer|Waste>Decomposition>Biodegradability`);
book(11,"Mathematics","syllabus",`Sets|Set operations>Venn diagrams>Intersection;Union;Complement
Relations and Functions|Mapping>Cartesian product>Domain;Range
Trigonometric Functions|Unit circle>Angle measure>Radians;Periodic functions
Complex Numbers and Quadratic Equations|Complex plane>Algebra of complex numbers>Imaginary unit;Modulus
Linear Inequalities|Solution sets>Number line>Intervals
Permutations and Combinations|Counting>Ordered and unordered choices>Factorial;Selection
Binomial Theorem|Expansion>Positive integral powers>Binomial coefficients
Sequences and Series|Geometric progression>Terms and sums>Common ratio;Geometric mean
Straight Lines|Equations>Point-slope form>Gradient;Intercept
Conic Sections|Plane sections>Standard equations>Parabola;Ellipse;Hyperbola
Introduction to Three-dimensional Geometry|Space coordinates>Distance>Octants
Limits and Derivatives|Change>Difference quotient>Limit;Derivative
Statistics|Dispersion>Deviation from mean>Variance;Standard deviation
Probability|Events>Sample space>Mutual exclusion;Complement`);
book(12,"Mathematics","syllabus",`Relations and Functions|Relations>Equivalence>Reflexivity;Symmetry;Transitivity|Functions>Mapping types>Injection;Surjection
Inverse Trigonometric Functions|Inverse functions>Domain restriction>Principal value
Matrices|Matrix operations>Products>Order;Non-commutativity
Determinants|Expansion>Minors and cofactors>Adjoint;Inverse
Continuity and Differentiability|Limits>Continuity>One-sided limits|Differentiation>Composite functions>Chain rule
Applications of Derivatives|Optimisation>Stationary points>Maxima;Minima
Integrals|Antiderivatives>Methods>Substitution;Integration by parts|Definite integrals>Evaluation>Fundamental theorem of calculus
Applications of Integrals|Area>Bounded regions>Limits of integration
Differential Equations|First-order equations>Separation of variables>General solution;Particular solution
Vector Algebra|Vector products>Scalar and vector products>Projection;Orthogonality
Three Dimensional Geometry|Lines in space>Direction ratios>Direction cosines;Skew lines
Linear Programming|Graphical method>Constraints>Feasible region;Objective function
Probability|Conditional probability>Bayes’ theorem>Independence;Posterior probability`);
// Chapter PDFs and numbered textbook sections are distinct from the study paths.
// First PDF page of each chapter in the 2026–27 CBSE course tables.
for (const [grade,pages] of [
  [9,[4,5,5,6,6,7,7,7,8,9,9,10,11,12,12]],
  [10,[3,3,4,4,4,5,5,6,6,6,7,7,7,7]],
  [11,[2,2,2,3,3,3,3,3,3,4,4,4,4,4]],
  [12,[7,7,7,7,8,8,8,8,8,9,9,9,9]],
]) {
  const chapters=outlines.get(grade+"/Mathematics");
  if (chapters.length!==pages.length) throw Error("Check maths page references for "+grade);
  chapters.forEach((chapter,index)=>{chapter.page=pages[index]});
}
book(5,"The World Around Us","eeev1",`Water — The Essence of Life|Water needs>Sources>Fresh water;Conservation
Journey of a River|River course>Landforms>Tributary;Delta
The Mystery of Food|Nutrition>Digestion>Nutrients
Our School — A Happy Place|Well-being>Inclusive spaces>Respect;Cooperation
Our Vibrant Country|Cultures>Regional traditions>Diversity
Some Unique Places|Geography>Landscapes>Climate;Adaptation
Energy — How Things Work|Energy sources>Powering devices>Energy transfer
Clothes — How Things are Made|Textiles>Fibre to fabric>Spinning;Weaving
Rhythms of Nature|Natural cycles>Seasonal change>Periodicity
Earth — Our Shared Home|Environment>Sharing resources>Sustainability`);
book(1,"English","aemr1",`My Family and Me|Two Little Hands>Action words>Body parts|Greetings>Meeting people>Polite expressions
Life Around Us|Picture Time>Picture clues>Naming words|The Cap-seller and the Monkeys>Retelling>Sequence|A Farm>Animal sounds>Sound words
Food|Fun with Pictures>Sorting foods>Vocabulary|The Food we Eat>Food names>Likes and dislikes
Seasons|The Four Seasons>Weather words>Seasonal change|Anandi’s Rainbow>Describing colours>Colour words`);
book(2,"English","bemr1",`Fun with Friends|My Bicycle>Describing objects>Parts and actions|Picture Reading>Observation>Visual clues
Welcome to My World|It is Fun>Action words>Movement|Seeing without Seeing>Sense words>Touch;Sound
Going Places|Come Back Soon>Ways to travel>Transport words|Between Home and School>Retelling a journey>Sequence|This is My Town>Places>Location words
Life Around Us|A Show of Clouds>Imagery>Shape words|My Name>Naming>Identity|The Crow>Bird descriptions>Sound words|The Smart Monkey>Problem solving>Cause and effect
Harmony|Little Drops of Water>Poetic patterns>Repetition|We are all Indians>Community>Unity`);
book(3,"English","cesa1",`Fun with Friends|Colours>Describing objects>Colour adjectives|Badal and Moti>Character actions>Friendship|Best Friends>Speaking together>Dialogue
Toys and Games|Out in the Garden>Movement>Action verbs|Talking Toys>Imagined speakers>Personification|Paper Boats>Giving instructions>Sequence
Good Food|The Big Laddoo>Size words>Comparison|Thank God>Expressing feelings>Gratitude|Madhu’s Wish>Story events>Consequences
The Sky|Night>Describing the sky>Imagery|Chanda Mama Counts the Stars>Counting>Number words|Chandrayaan>Space vocabulary>Moon exploration`);
book(4,"English","desa1",`My Land|Together We Can>Shared goals>Teamwork|The Tinkling Bells>Sound imagery>Onomatopoeia|Be Smart · Be Safe>Instructions>Imperatives
My Beautiful World|One Thing at a Time>Poetic message>Focus|The Old Stag>Character choices>Inference|Braille>Reading systems>Tactile symbols
Fun with Games|Fit Body · Fit Mind · Fit Nation>Healthy routines>Parallel phrases|The Lagori Champions>Team games>Sportsmanship|Hekko>Game rules>Sequence
Up High|The Swing>Movement>Rhythm|A Journey to the Magical Mountains>Travel description>Setting|Maheshwar>Place description>Local heritage`);
book(5,"English","eesa1",`Let’s Have Fun|Papa’s Spectacles>Humorous events>Irony|Gone with the Scooter>Plot>Sequence
My Colourful World|The Rainbow>Nature imagery>Comparison|The Wise Parrot>Character traits>Inference
Water|The Frog>Poetic sounds>Rhythm|What a Tank!>Water storage>Descriptive language
Ups and Downs|Gilli Danda>Game narrative>Perspective|The Decision of the Panchayat>Conflict resolution>Fairness
Work is Worship|Vocation>Occupations>Poetic speaker|Glass Bangles>Craft vocabulary>Description`);
book(6,"English","fepr1",`Fables and Folk Tales|A Bottle of Dew>Character change>Effort|The Raven and the Fox>Fable>Flattery|Rama to the Rescue>Plot>Quick thinking
Friendship|The Unlikely Best Friends>Character contrast>Empathy|A Friend’s Prayer>Poetic voice>Loyalty|The Chair>Symbolism>Trust
Nurturing Nature|Neem Baba>Dialogue>Traditional knowledge|What a Bird Thought>Point of view>Changing perspective|Spices that Heal Us>Informational writing>Classification
Sports and Wellness|Change of Heart>Character development>Fair play|The Winner>Imagery>Personification|Yoga—A Way of Life>Expository prose>Well-being
Culture and Tradition|Hamara Bharat—Incredible India!>Cultural descriptions>Diversity|The Kites>Poetic imagery>Simile|Ila Sachani>Biography>Perseverance|National War Memorial>Commemoration>Tribute`);
book(7,"English","gepr1",`Learning Together|The Day the River Spoke>Personification>Education|Try Again>Refrain>Perseverance|Three Days to See>Sensory writing>Perspective
Wit and Humour|Animals · Birds · and Dr. Dolittle>Characterisation>Empathy|A Funny Man>Humour>Incongruity|Say the Right Thing>Conversation>Irony
Dreams and Discoveries|My Brother’s Great Invention>Imagined technology>Plot twist|Paper Boats>Symbolism>Imagination|North · South · East · West>Travel narrative>Direction
Travel and Adventure|The Tunnel>Setting>Suspense|Travel>Sound imagery>Rhythm|Conquering the Summit>Personal narrative>Resilience
Bravehearts|A Homage to Our Brave Soldiers>Tribute>Remembrance|My Dear Soldiers>Direct address>Gratitude|Rani Abbakka>Historical narrative>Resistance`);
book(8,"English","hepr1",`Wit and Wisdom|The Wit that Won Hearts>Character motivation>Wit|A Concrete Example>Wordplay>Double meaning|Wisdom Paves the Way>Decision making>Inference
Values and Dispositions|A Tale of Valour>Historical narrative>Courage|Somebody’s Mother>Poetic narrative>Empathy|Verghese Kurien>Memoir>Leadership
Mystery and Magic|The Case of the Fifth Word>Clues>Deduction|The Magic Brush of Dreams>Figurative language>Imagination|Spectacular Wonders>Descriptive prose>Visual imagery
Environment|The Cherry Tree>Narrative time>Growth|Harvest Hymn>Repetition>Gratitude|Waiting for the Rain>Setting>Anticipation
Science and Curiosity|Feathered Friend>Science fiction>Foreshadowing|Magnifying Glass>Observation>Perspective|Bibha Chowdhuri>Scientific biography>Perseverance`);
book(9,"English","iebe1",`Unit 1 · Learning and identity|How I Taught My Grandmother to Read>Personal narrative>Literacy|Bharat Our Land>Poetic voice>Belonging
Unit 2 · Occupations|The Pot Maker>Characterisation>Craft|Gifts of Grace>Vocations>Dignity of work
Unit 3 · Change|Winds of Change>Figurative language>Transformation|Canvas of Soil>Imagery>Metaphor
Unit 4 · Memories|Vitamin-M>Reading for inference>Motivation|I Cannot Remember My Mother>Sensory imagery>Memory
Unit 5 · Possibilities|The World of Limitless Possibilities>Exposition>Potential|Nine Gold Medals>Poetic narrative>Solidarity
Unit 6 · Music|Twin Melodies>Comparison>Harmony|A Friend Found in Music>Personal connections>Friendship
Unit 7 · Language|Carrier of Words>Communication>Message|Words>Poetic diction>Connotation
Unit 8 · Aspirations|Follow That Dream>Goals>Persistence|Believe in Yourself>Direct address>Confidence`);
book(11,"Physics","syllabus",`Units and Measurements|Measurement>Precision>Significant figures|Dimensional analysis>Checking equations>Dimensional homogeneity
Motion in a Straight Line|Kinematics>Motion graphs>Velocity;Acceleration
Motion in a Plane|Vectors>Components>Resolution|Projectile motion>Independent components>Range
Laws of Motion|Newton’s laws>Dynamics>Momentum;Impulse|Contact forces>Friction>Static friction;Kinetic friction
Work, Energy and Power|Work-energy theorem>Energy transfer>Kinetic energy;Potential energy
System of Particles and Rotational Motion|Centre of mass>Systems>Mass distribution|Rotation>Torque>Angular momentum;Moment of inertia
Gravitation|Universal attraction>Orbital motion>Kepler’s laws;Escape speed
Mechanical Properties of Solids|Elasticity>Stress and strain>Young’s modulus
Mechanical Properties of Fluids|Fluid dynamics>Steady flow>Continuity;Bernoulli’s principle
Thermal Properties of Matter|Heating>Phase changes>Latent heat;Heat capacity
Thermodynamics|Energy balance>First law>Heat;Work;Internal energy
Kinetic Theory|Ideal gases>Molecular motion>Mean kinetic energy
Oscillations|Simple harmonic motion>Restoring force>Frequency;Period
Waves|Wave propagation>Superposition>Standing waves;Beats`);
book(12,"Physics","syllabus",`Electric Charges and Fields|Electrostatics>Coulomb’s law>Superposition|Flux>Gauss’s law>Enclosed charge
Electrostatic Potential and Capacitance|Potential>Work per unit charge>Equipotential surfaces|Capacitors>Energy storage>Dielectric
Current Electricity|Charge flow>Drift velocity>Resistance;Resistivity|Networks>Kirchhoff’s rules>Charge conservation
Moving Charges and Magnetism|Magnetic force>Charged particles>Lorentz force|Field calculation>Current elements>Biot–Savart law
Magnetism and Matter|Magnetic materials>Classification>Diamagnetism;Paramagnetism;Ferromagnetism
Electromagnetic Induction|Changing flux>Faraday’s law>Lenz’s law
Alternating Current|LCR circuits>Frequency response>Reactance;Impedance;Resonance
Electromagnetic Waves|Spectrum>Wave properties>Wavelength;Frequency
Ray Optics and Optical Instruments|Refraction>Lenses>Focal length;Magnification|Optical devices>Image formation>Microscope;Telescope
Wave Optics|Superposition>Double slit>Interference;Fringe width|Diffraction>Single slit>Central maximum
Dual Nature of Radiation and Matter|Photoelectric effect>Energy balance>Work function;Threshold frequency|Matter waves>Momentum>De Broglie wavelength
Atoms|Atomic models>Bohr orbits>Energy levels;Line spectrum
Nuclei|Nuclear energy>Mass defect>Binding energy
Semiconductor Electronics|Materials>Energy bands>Intrinsic and extrinsic semiconductors|Junction diode>Current response>Rectification`);
book(11,"Chemistry","syllabus",`Some Basic Concepts of Chemistry|Stoichiometry>Mole calculations>Molar mass;Limiting reagent
Structure of Atom|Atomic models>Electronic configuration>Orbitals;Quantum numbers
Classification of Elements and Periodicity in Properties|Periodic trends>Group and period>Atomic radius;Ionisation enthalpy
Chemical Bonding and Molecular Structure|Bonding>Electron sharing>Lewis structures;Covalency|Geometry>Electron pairs>VSEPR;Hybridisation
Thermodynamics|Energy changes>State functions>Enthalpy;Entropy;Gibbs energy
Equilibrium|Chemical equilibrium>Equilibrium constant>Le Chatelier’s principle|Ionic equilibrium>Acids and bases>pH
Redox Reactions|Electron transfer>Oxidation states>Oxidation;Reduction
Organic Chemistry – Some Basic Principles and Techniques|Carbon skeletons>Classification>Functional groups;Isomerism
Hydrocarbons|Carbon bonds>Aliphatic series>Alkanes;Alkenes;Alkynes|Aromatic compounds>Benzene>Resonance`);
book(12,"Chemistry","syllabus",`Solutions|Concentration>Mole fraction>Raoult’s law|Colligative properties>Osmotic pressure>Van ’t Hoff factor
Electrochemistry|Galvanic cells>Electrode potential>Nernst equation|Conductance>Electrolytes>Molar conductivity
Chemical Kinetics|Rate laws>Concentration dependence>Order;Rate constant|Temperature dependence>Arrhenius equation>Activation energy
The d- and f-Block Elements|Transition elements>Periodic trends>Oxidation states;Magnetic properties
Coordination Compounds|Complex ions>Ligand arrangement>Coordination number;Isomerism
Haloalkanes and Haloarenes|Carbon-halogen bond>Polarity>Substitution
Alcohols, Phenols and Ethers|Oxygen functional groups>Intermolecular forces>Hydrogen bonding
Aldehydes, Ketones and Carboxylic Acids|Carbonyl compounds>Structure>Bond polarity;Acidity
Amines|Nitrogen compounds>Classification>Basicity;Lone pair
Biomolecules|Carbohydrates>Classification>Monosaccharides;Polysaccharides|Proteins>Structure>Amino acids;Peptide bonds`);
book(11,"Biology","syllabus",`The Living World|Taxonomy>Hierarchy>Species;Genus;Binomial nomenclature
Biological Classification|Kingdoms>Classification criteria>Cell type;Nutrition
Plant Kingdom|Plant groups>Vascular tissue>Bryophytes;Pteridophytes;Seed plants
Animal Kingdom|Body plans>Classification>Symmetry;Body cavity
Morphology of Flowering Plants|Plant organs>Vegetative structures>Roots;Stems;Leaves|Flowers>Whorls>Sepals;Petals
Anatomy of Flowering Plants|Tissue systems>Vascular bundles>Xylem;Phloem
Structural Organisation in Animals|Frog anatomy>Organ systems>Respiration;Circulation
Cell – The Unit of Life|Cell types>Internal organisation>Prokaryotes;Eukaryotes|Organelles>Structure and function>Mitochondria;Plastids
Biomolecules|Macromolecules>Building blocks>Amino acids;Nucleotides
Cell Cycle and Cell Division|Division>Chromosome number>Mitosis;Meiosis
Photosynthesis in Higher Plants|Light reactions>Energy transfer>ATP;NADPH|Carbon fixation>Calvin cycle>Carboxylation
Respiration in Plants|Energy release>Respiratory pathways>Glycolysis;Citric acid cycle
Plant Growth and Development|Development>Growth regulators>Auxin;Gibberellin
Breathing and Exchange of Gases|Respiration>Alveolar exchange>Diffusion;Partial pressure
Body Fluids and Circulation|Heart>Cardiac cycle>Systole;Diastole
Excretory Products and their Elimination|Kidneys>Nephron>Filtration;Reabsorption
Locomotion and Movement|Muscles>Contraction>Actin;Myosin
Neural Control and Coordination|Neuron>Signal transmission>Impulse;Synapse
Chemical Coordination and Integration|Endocrine glands>Feedback>Hormones;Homeostasis`);
book(12,"Biology","syllabus",`Sexual Reproduction in Flowering Plants|Flower structure>Pollination>Pollen;Stigma|Fertilisation>Seed development>Double fertilisation
Human Reproduction|Development>Stages>Fertilisation;Implantation
Reproductive Health|Public health>Health education>Awareness;Prevention
Principles of Inheritance and Variation|Mendelian genetics>Inheritance patterns>Segregation;Independent assortment
Molecular Basis of Inheritance|Genetic information>Gene expression>Transcription;Translation
Evolution|Population change>Selection>Adaptation;Genetic drift
Human Health and Diseases|Immunity>Defence systems>Innate immunity;Acquired immunity
Microbes in Human Welfare|Ecological roles>Nutrient cycling>Decomposition
Biotechnology – Principles and Processes|Biotechnology>Foundational principles>Genetic information;Bioethics
Biotechnology and its Applications|Societal applications>Governance>Biosafety;Intellectual property
Organisms and Populations|Ecology>Population interactions>Competition;Mutualism
Ecosystem|Food webs>Energy flow>Trophic levels;Ecological pyramids
Biodiversity and its Conservation|Species diversity>Conservation>In situ conservation;Ex situ conservation`);
book(1,"Hindi","ahsr1",`परिवार|मीना का परिवार>रिश्ते>संबोधन|दादा-दादी>बातचीत>आदर|रीना का दिन>दिनचर्या>क्रम|रानी भी>साथ खेलना>सहभागिता
जीव-जगत|मिठाई>कहानी>पात्र|तीन साथी>मिलकर काम>सहयोग|वाह मेरे घोड़े!>कविता>लय|खतरे में साँप>जीवों की रक्षा>संवेदना
हमारा खान-पान|आलू की सड़क>सब्ज़ियाँ>नाम|झूलम-झूली>ध्वनि>तुक|भुट्टे>अनाज>रंग|फूली रोटी>रसोई>क्रिया
त्योहार और मेले|मेला>चित्र पठन>वस्तुएँ|बरखा और मेघा>बातचीत>संवाद|होली>रंग>त्योहार|जन्मदिवस पर पेड़ लगाओ>पौधे>देखभाल
हरी-भरी दुनिया|हवा>अनुभव>स्पर्श|कितनी प्यारी है ये दुनिया>प्रकृति>वर्णन|चाँद का बच्चा>कल्पना>आकार`);
book(2,"Hindi","bhsr1",`परिवार|नीमा की दादी>परिवार>रिश्ते|घर>वर्णन>नाम शब्द|माला की चाँदी की पायल>आवाज़>ध्वनि शब्द|माँ>भाव>स्नेह|थाथू और मैं>यादें>अनुभव|चींटा>जीव>आकार|टिल्लू जी>कविता>हास्य
रंग ही रंग|तीन दोस्त>रंग मिलाना>मिश्रण|दुनिया रंग-बिरंगी>वर्णन>विशेषता|कौन>प्रश्न>पहचान|बैंगनी जोजो>रंग>कल्पना|तोसिया का सपना>कहानी>घटना क्रम
हरी-भरी धरती|तालाब>जलचर>आवास|बीज>पौधे>अंकुर|किसान>खेती>श्रम|मूली>कहानी>सहयोग|बरसात और मेंढक>वर्षा>ध्वनि
मित्रता|शेर और चूहे की दोस्ती>पात्र>सहायता|आउट>खेल>नियम|छुपन-छुपाई>स्थान>दिशा शब्द|हाथी साइकिल चला रहा था>कल्पना>हास्य
आकाश|चार दिशाएँ>स्थान>दिशा|चंदा मामा>कविता>तुक|गिरे ताल में चंदा मामा>जल>प्रतिबिंब|सबसे बड़ा छाता>तुलना>आकार|बादल>मौसम>वर्षा`);
book(3,"Hindi","chve1",`हमारा पर्यावरण|सीखो>प्रकृति>प्रेरणा|चींटी>अवलोकन>परिश्रम|कितने पैर?>जीव>गिनती|बया हमारी चिड़िया रानी!>पक्षी>घोंसला|आम का पेड़>पेड़>उपयोग
हमारे मित्र|बीरबल की खिचड़ी>तर्क>न्याय|मित्र को पत्र>पत्र लेखन>संबोधन|चतुर गीदड़>पात्र>सूझबूझ|प्रकृति पर्व — फूलदेई>लोकपर्व>परंपरा
आओ खेलें|रस्साकशी>खेल>सहयोग|एक जादुई पिटारा>कल्पना>कथानक
अपना-अपना काम|अपना-अपना काम>व्यवसाय>श्रम|पेड़ों की अम्मा तिमक्का>जीवन परिचय>संरक्षण|किसान की होशियारी>समस्या>समाधान
हमारा देश|भारत>विविधता>एकता|चंद्रयान>संवाद>प्रश्नोत्तर|बोलने वाली माँद>कहानी>चतुराई|हम अनेक किंतु एक>समाज>सद्भाव`);
book(4,"Hindi","dhve1",`चिड़िया का गीत|गीत>ध्वनि>लय
बगीचे का घोंघा|जीव वर्णन>गति>विशेषण
नीम|वृक्ष>प्रकृति>उपयोगिता
हमारा आहार|भोजन>वर्गीकरण>खाद्य शब्द
आसमान गिरा|कहानी>कारण और परिणाम>अफवाह
जयपुर से पत्र|पत्र लेखन>स्थल वर्णन>संबोधन
नकली हीरे|कहानी>पात्रों का निर्णय>विवेक
ओणम के रंग|लोकपर्व>परंपरा>सांस्कृतिक विविधता
मिठाइयों का सम्मेलन|कल्पना>संवाद>मानवीकरण
कैमरा|अवलोकन>चित्र वर्णन>दृष्टिकोण
कविता का कमाल|काव्य भाषा>शब्द चयन>तुक
शतरंज में मात|खेल>निर्णय>रणनीति
हमारा आदित्य|अंतरिक्ष>सूर्य>वैज्ञानिक शब्दावली`);
book(5,"Hindi","ehve1",`किरन|प्रकृति चित्रण>प्रकाश>बिंब
न्याय की कुर्सी|कहानी>निर्णय>निष्पक्षता
चाँद का कुरता|कविता>कल्पना>मानवीकरण
साङकेन|त्योहार>परंपरा>सामुदायिक जीवन
सुंदरिया|कथा>पात्र चित्रण>संवेदना
चतुर चित्रकार|समस्या समाधान>चित्रकला>सूझबूझ
मेरा बचपन|संस्मरण>व्यक्तिगत अनुभव>प्रथम पुरुष
काजीरंगा राष्ट्रीय उद्यान की यात्रा|यात्रा वृत्तांत>वन्य जीवन>संरक्षण
न्याय|तर्क>साक्ष्य>निर्णय
तीन मछलियाँ|नीति कथा>पात्रों की तुलना>दूरदर्शिता
हमारे ये कलामंदिर|कला>विरासत>स्थापत्य
गंगा की कहानी|नदी>यात्रा>उद्गम`);
book(6,"Hindi","fhml1",`मातृभूमि|कविता>प्राकृतिक सौंदर्य>देशप्रेम
गोल|संस्मरण>खेल भावना>टीम भावना
पहली बूँद|प्रकृति वर्णन>वर्षा>बिंब
हार की जीत|कहानी>चरित्र परिवर्तन>विश्वास
रहीम के दोहे|दोहा>नीति>लाक्षणिक अर्थ
मेरी माँ|आत्मकथा>पारिवारिक प्रभाव>संस्कार
जलाते चलो|प्रेरक कविता>दीपक>प्रतीक
सत्रिया और बिहू नृत्य|निबंध>असम>नृत्य परंपरा
मैया मैं नहिं माखन खायो|पद>बाल लीला>वात्सल्य
परीक्षा|कथा>चरित्र चित्रण>करुणा
चेतक की वीरता|वीर काव्य>प्रसंग>वीर रस
हिंद महासागर में छोटा-सा हिंदुस्तान|यात्रा वृत्तांत>मॉरीशस>सांस्कृतिक संबंध
पेड़ की बात|वैज्ञानिक निबंध>वनस्पति>अवलोकन`);
book(7,"Hindi","ghml1",`माँ कह एक कहानी|कथात्मक कविता>संवाद>करुणा
तीन बुद्धिमान|लोककथा>अवलोकन>अनुमान
फूल और काँटा|तुलना>स्वभाव>प्रतीक
पानी रे पानी|निबंध>जल संचय>संरक्षण
नहीं होना बीमार|कथा>अनुभव>हास्य
गिरिधर कविराय की कुंडलिया|काव्य>छंद>नीति
वर्षा-बहार|प्रकृति चित्रण>वर्षा>बिंब
बिरजू महाराज से साक्षात्कार|साक्षात्कार>कथक>प्रश्न शैली
चिड़िया|कविता>उड़ान>स्वतंत्रता
मीरा के पद|भक्ति काव्य>समर्पण>भाव`);
book(8,"Hindi","hhml1",`स्वदेश|काव्य>देश भावना>पहचान
दो गौरैया|कथा>सहजीवन>संवेदना
एक आशीर्वाद|कविता>प्रेरणा>आशा
हरिद्वार|यात्रा-वृत्तांत>प्रकृति चित्रण>उपमा
कबीर के दोहे|भक्ति काव्य>समाज>प्रतीक
एक टोकरी भर मिट्टी|कहानी>भूमि>न्याय
मत बाँधो|कविता>बंधन>स्वतंत्रता
नए मेहमान|एकांकी>पात्र>संवाद
आदमी का अनुपात|कविता>तुलना>व्यंग्य
तरुण के स्वप्न|उद्बोधन>युवा शक्ति>प्रेरणा`);
book(6,"Social Science","fees1",`Introduction – Why Social Science?|Social inquiry>Different perspectives>Evidence
Locating Places on the Earth|Maps>Grid references>Latitude;Longitude;Scale|Coordinates>Locating places>Latitude;Longitude|Time zones>Earth’s rotation>Local time
Oceans and Continents|World map>Land and water>Continents;Ocean basins|Continents>Atlas reading>Land masses
Landforms and Life|Relief>Settlement patterns>Mountains;Plateaus;Plains|Plateaus>Elevation>Highlands
Timeline and Sources of History|Historical evidence>Dating events>Chronology;BCE and CE|Historical timelines>Ordering dates>BCE;CE
India, That Is Bharat|Historical geography>Names of India>Texts;Inscriptions
The Beginnings of Indian Civilisation|Harappan settlements>Town planning>Drainage;Trade|Harappan trade>Material evidence>Seals;Beads
India’s Cultural Roots|Knowledge traditions>Early philosophies>Vedic traditions;Buddhism;Jainism|Buddhism>Teachings>Compassion|Jainism>Principles>Ahimsa|Vedic traditions>Transmission>Recitation
Unity in Diversity|Regional cultures>Shared traditions>Pluralism
Family and Community|Social groups>Roles>Responsibility
Grassroots Democracy – Governance|Public institutions>Levels of government>Representation|Levels of government>Public services>Local;State;Union
Grassroots Democracy – Rural Government|Panchayati Raj>Village decisions>Gram Sabha|Rural administration>Three tiers>Block;District
Grassroots Democracy – Urban Government|Municipalities>Civic services>Ward;Councillor
The Value of Work|Activities>Paid and unpaid work>Economic value|Value addition>Making goods>Production costs
Economic Activities Around Us|Sectors>Production chain>Primary;Secondary;Tertiary`);
book(7,"Social Science","gees1",`Geographical Diversity of India|Physical regions>Relief features>Himalayas;Coastal plains
Understanding the Weather|Weather observations>Instruments>Temperature;Rainfall
Climates of India|Climate controls>Seasonal winds>Monsoon
New Beginnings: Cities and States|Early states>Urbanisation>Mahajanapadas
The Rise of Empires|Imperial administration>Mauryas>Ashoka;Inscriptions
The Age of Reorganisation|Regional powers>Exchange>Trade routes
The Gupta Era|Cultural history>Intellectual life>Literature;Mathematics
How the Land Becomes Sacred|Sacred geography>Religious sites>Pilgrimage
From the Rulers to the Ruled|Forms of government>Distribution of power>Monarchy;Democracy
The Constitution of India|Constitutional values>Preamble>Justice;Liberty;Equality
From Barter to Money|Exchange>Functions of money>Medium of exchange
Understanding Markets|Trade>Market participants>Buyer;Seller;Price`);
book(7,"Social Science","gees2",`The Story of Indian Farming|Agriculture>Crop seasons>Kharif;Rabi
India and Her Neighbours|Regional geography>Boundaries>Land borders;Maritime neighbours
Empires and Kingdoms: 6th to 10th Centuries|Dynasties>Territorial change>Regional kingdoms
Turning Tides: 11th and 12th Centuries|Political history>Changing powers>Conflict;Alliances
India, a Home to Many|Cultural interaction>Migration>Diversity
The State, the Government, and You|Public authority>State institutions>Citizenship
Infrastructure: Engine of India’s Development|Public investment>Transport>Connectivity
Banks and the Magic of Finance|Banking>Saving and borrowing>Deposit;Interest;Credit`);
book(8,"Social Science","hees1",`Natural Resources and Their Use|Resources>Use and renewal>Conservation
Reshaping India’s Political Map|Political power>Territorial expansion>Dynasties
The Rise of the Marathas|Leadership>Administration>Swarajya
The Colonial Era in India|Colonial rule>Economic changes>Revenue;Trade
Universal Franchise and India’s Electoral System|Elections>Voter rights>Universal adult franchise
The Parliamentary System: Legislature and Executive|Parliament>Accountability>Legislature;Executive
Factors of Production|Production inputs>Resource allocation>Land;Labour;Capital`);
book(8,"Social Science","hees2",`World Geography: Some Glimpses|Physical geography>Regional comparisons>Climate;Relief
India’s Long Road to Independence|National movement>Mass participation>Self-rule;Civil disobedience
A Journey Through Indian Architecture|Heritage>Building styles>Design;Materials
The Role of the Judiciary in Our Society|Courts>Access to justice>Judicial independence
Citizenship: Rights and Duties|Constitution>Citizen responsibilities>Rights;Duties
Dynamics of Population|Demography>Population change>Birth rate;Migration
India’s Urban Landscape|Urbanisation>City growth>Infrastructure
Cultural Currents: 13th to 17th Centuries|Devotional traditions>Cultural exchange>Bhakti;Sufism`);
book(6,"Vocational Education","fekb1",`School Kitchen Garden|Garden design>Planning beds>Spacing
Biodiversity Register|Field observations>Recording species>Habitat
Maker Skills|Making objects>Measurement>Accuracy
Animation and Games|Animation>Frame sequence>Timing
School Museum|Collections>Exhibit labels>Classification
Cooking without Fire|Menu planning>Ingredients>Nutrition`);
book(7,"Vocational Education","gekb1",`Plant Nursery|Plant care>Growth conditions>Sunlight;Moisture
School Habitat Garden|Garden design>Local species>Biodiversity
Tie and Dye|Textile design>Patterns>Resist dyeing
AI Assistant|Digital literacy>Checking responses>Reliability
Storytime with Puppets|Performance>Script writing>Dialogue
Family Health Handbook|Communication>Organising information>Health literacy
Planning for Kaushal Mela|Exhibition planning>Presenting projects>Audience;Feedback`);
book(8,"Vocational Education","hekb1",`Hydroponics: Growing Plants without Soil|Soilless farming>Plant needs>Water;Minerals
Feeding and Caring for Farm Animals|Animal welfare>Daily needs>Shelter;Nutrition
Working with Wood and Bamboo|Design>Material selection>Strength
Home Automation|Control systems>Input and output>Sensors
Water Audit for Water Management|Water use>Measuring consumption>Conservation
Creating Advertisements|Communication>Target audience>Persuasion
Planning for Kaushal Mela|Exhibition planning>Project display>Roles;Feedback`);
book(3,"Arts","cebu1",`Visual Arts|Objects in Art>Drawing>Outline|Plants in Art>Leaves>Pattern|Animals in Art>Animal forms>Shape|People Around Us>Portraits>Expression|Celebrations>Festivals>Colour
Music|National anthem>Group singing>Unison|Rhythm>Clapping>Beat|Travel Around>Regional songs>Melody|Musical instruments>Sound sources>Timbre|Celebratory notes>Occasion songs>Mood
Movement and Dance|Let us Dance>Body movement>Balance|Dance for Joy>Facial expression>Emotion|Play and dance>Group action>Timing|Dance with Nature>Imitation>Gesture
Theatre|Explore>Movement>Space|Imagine>Character>Role play|Create>Short scenes>Dialogue|Look Around>Observation>Imitation
Integrating All Art Forms|Performance>Combining movement and sound>Coordination`);
book(4,"Arts","debu1",`Visual Arts|Arrangements of Objects>Placement>Composition|Textures in Nature>Rubbings>Surface|Aqua World>Underwater forms>Colour|People in Action>Pose>Movement
Theatre|Explore>Body language>Gesture|Imagine>Character>Motivation|Create>Scenes>Action|Look Around>Observation>Setting
Music|Sing and Play>Clapping>Pulse|Making Music>Tune>Pitch|Songs and Stories>Storytelling>Lyrics|Think Feel Create>Improvisation>Mood|Sounds and Instruments>Listening>Timbre
Dance|My Body in Dance>Posture>Balance|Dance Stories>Gestures>Sequence|Creating My Dance>Patterns>Choreography|Emotion and Expression>Facial expression>Mood|Dances Around Me>Community>Tradition`);
book(5,"Arts","eebu1",`Visual Arts|Objects on the Move>Sketching>Motion lines|Window views>Framing>Perspective|Picturing Stories>Panels>Sequence|Imaginary Beings>Combining forms>Fantasy|Spreading the Message>Posters>Visual emphasis
Theatre|Create a Scene>Setting>Action|Stitch it for a Story>Story structure>Plot|Team technique>Rehearsal>Timing|View and Review>Feedback>Reflection
Music|Sing and Play>Group music>Pitch|Music Around Me>Soundscape>Listening|Sounds and Instruments>Materials>Timbre|Building Blocks>Beat patterns>Rhythm|Ideas and Inspiration>Composition>Motif
Dance|Everyday movement>Gesture>Imitation|Rhythm and tempo>Speed>Pulse|Dances of India>Regional forms>Tradition|Storytelling>Expression>Emotion|Shared dance>Partner work>Coordination`);
book(6,"Arts","fekr1",`Visual Arts|Objects and Still Life>Arrangement>Composition|Changing the Typical Picture>Reframing>Viewpoint|Portraying People>Features>Proportion|Paper Crafts>Folding>Form|Seals to Prints>Impressions>Repetition
Music|Music and Emotions>Listening>Mood|Musical Instruments>Classification>Timbre|Tala and Raga>Indian music>Rhythmic cycle;Melody|Melodies of Diversity>Folk song>Region|Songwriting>Lyrics>Refrain|Music and Society>Community>Identity
Dance|Body in Motion>Movement>Space|Breaking Barriers>Participation>Inclusion|Harmony in Motion>Group dance>Synchronisation|Dances of Our Land>Regional traditions>Style
Theatre|Emotions>Acting>Expression|Design>Stage>Props|Theatre groups>Rehearsal>Ensemble|Puppetry>Shadows and strings>Manipulation|Finale>Performance>Integration
Integrated arts and review|Integration of All Art Forms>Collaborative production>Coordination|Assessment>Portfolio>Reflection`);
book(7,"Arts","gekr1",`Theatre|Understanding Emotions>Acting>Expression|Mime>Silent action>Gesture|Stage design>Lighting>Focus|Indian storytelling>Oral forms>Narration
Music|Making Music>Composition>Melody|Emotion and Creativity>Performance>Mood|Ragas and Talas>Structure>Rhythm|People’s music>Community>Folk traditions|Performance>Rehearsal>Ensemble
Dance and Movement|Sculpture>Posture>Stillness|Vocabulary>Step patterns>Technique|Creativity>Movement>Improvisation|Personalities>Performers>Style|Natya>Drama>Expression
Visual Arts|Icons and symbols>Representation>Meaning|Nature’s palette>Colour mixing>Hue|Feeling>Expression>Contrast|Textiles>Weaving>Traditions|Calligraphy>Lettering>Stroke
Integration of Art Forms|Production>Collaboration>Multimedia`);
book(8,"Arts","hekr1",`Theatre|Play reading>Dialogue>Intonation|Scripts>Scene structure>Conflict|Page to stage>Rehearsal>Blocking|Applause and advice>Critique>Feedback
Music|Musical elements>Sound>Pitch;Rhythm|Instruments>Sound production>Timbre|Indian classical music>Melodic structure>Raga|Inspiration>Composition>Improvisation|My world of music>Listening>Preference
Dance and Movement|Inner dynamics>Movement>Energy|Indian forms>Traditions>Style|Well-being>Body awareness>Balance|Innovation>Participation>Inclusion|Presentation>Choreography>Sequence
Visual Arts|Design principles>Composition>Contrast|Still life in colour>Shading>Value|People in places>Drawing>Perspective|Community art>Participation>Collaboration|Art awareness>Campaign design>Visual message`);
book(6,"Physical Education and Well Being","feky1",`Physical Education and Well-being|Activity>Daily habits>Fitness
Motor Fitness|Movement control>Body position>Balance;Agility
Kho-Kho|Chasing>Change of direction>Teamwork
Handball|Ball control>Passing>Coordination
Yoga|Posture>Asanas>Balance|Breath awareness>Pranayama>Attention`);
book(7,"Physical Education and Well Being","geky1",`Foundations of Physical Education|Participation>Group games>Fair play
Physical and Motor Fitness|Fitness components>Movement skills>Agility;Endurance
Badminton|Shuttle control>Strokes>Timing
Football|Ball skills>Passing>Accuracy
Kabaddi|Raiding>Footwork>Agility|Defence>Group formation>Coordination
Yoga|Daily practice>Asanas>Balance|Breath awareness>Pranayama>Concentration`);
for (const [grade,code,object] of [[3,"ceky1","Ball"],[4,"deky1","Shuttlecock"],[5,"eeky1","Object"]]) {
  book(grade,"Physical Education and Well Being",code,`Throwing and Catching|Object control>Tracking a ball>Hand-eye coordination
Kicking and Receiving|Footwork>Ball control>Direction;Force
Strike the ${object}|Striking>Contact point>Timing
Little Steps|Locomotion>Step sequences>Balance
Local and Traditional Games|Group games>Rules>Teamwork
Yoga for Daily Life|Well-being>Daily habits>Awareness
Yoga Sadhana|Postures>Body alignment>Balance`);
}
book(6,"Sanskrit","fsde1",`वयं वर्णमालां पठामः|Alphabet>Sound groups>Vowels;Consonants
संयुक्त-व्यञ्जनानि|Consonants>Combined forms>Conjuncts
एषः कः? एषा का? एतत् किम्?|Questions>Demonstratives>Grammatical gender
अहं च त्वं च|Pronouns>Speaker and listener>Person
सङ्ख्यागणना ननु सरला|Counting>Numerals>Agreement
अहं प्रातः उत्तिष्ठामि|Daily routine>Present tense>First person
शूराः वयं धीराः वयम्|Verse>Collective voice>Plural
सः एव महान् चित्रकारः|Description>Qualities>Adjectives
अतिथिदेवो भव|Conversation>Hospitality>Imperative
बुद्धिः सर्वार्थसाधिका|Narrative>Reasoning>Moral
यः जानाति सः पण्डितः|Sentence patterns>Relative clause>Correlative pronouns
त्वम् आपणं गच्छ|Dialogue>Market vocabulary>Direction
पृथिव्यां त्रीणि रत्नानि|Verse>Numerals>Neuter plural
आलस्यं हि मनुष्याणां शरीरस्थो महान् रिपुः|Maxims>Contrast>Diligence
माधवस्य प्रियम् अङ्गम्|Body vocabulary>Possession>Genitive
वृक्षाः सत्पुरुषाः इव|Comparison>Poetic imagery>Simile`);
book(7,"Sanskrit","gsde1",`वन्दे भारतमातरम्|Verse>Patriotic imagery>Address
नित्यं पिबामः सुभाषितरसम्|Maxims>Figurative meaning>Ethical values
मित्राय नमः|Greetings>Recipient>Dative
न लभ्यते चेत् आम्लं द्राक्षाफलम्|Fable>Conditional expression>Cause and effect
सेवा हि परमो धर्मः|Values>Service>Duty
क्रीडाम वयं श्लोकान्त्याक्षरीम्|Recitation>Word endings>Sound recognition
ईशावास्यम् इदं सर्वम्|Verse>Interpretation>Unity
हितं मनोहारि च दुर्लभं वचः|Speech>Contrast>Word choice
अन्नाद् भवन्ति भूतानि|Food>Origins>Ablative
दशमः कः?|Numbers>Order>Ordinal
द्वीपेषु रम्यः द्वीपोऽण्डमानः|Geography>Place expressions>Locative plural
वीराङ्गना पन्नाधाया|Biography>Character>Courage
वर्णमात्रा-परिचयः|Vowel signs>देवनागरी>Short and long vowels
शब्दरूपाणि|Noun forms>Declension>Case;Number
धातुरूपाणि|Verb forms>Conjugation>Person;Number`);
book(8,"Sanskrit","hsde1",`सङ्गच्छध्वं संवदध्वम्|Collective action>Commands>Plural imperative
अल्पानामपि वस्तूनां संहतिः कार्यसाधिका|Narrative>Shared effort>Cooperation
सुभाषितरसं पीत्वा जीवनं सफलं कुरु|Maxims>Sequential actions>Absolutive
प्रणम्यो देशभक्तोऽयं गोपबन्धुमहामनाः|Tribute>Respect>Dative plural
गीता सुगीता कर्तव्या|Verse>Obligation>Gerundive
डिजिभारतम् – युगपरिवर्तनम्|Modern vocabulary>Technology>Compound nouns
मञ्जुलमञ्जूषा सुन्दरसुरभाषा|Poetry>Sound patterns>Alliteration
पश्यत कोणमैशान्यं भारतस्य मनोहरम्|Description>Address>Imperative
कोऽरुक्? कोऽरुक्? कोऽरुक्?|Riddles>Question words>Identity
सन्निमित्ते वरं त्यागः (क-भागः)|Narrative>Duty>Character
सन्निमित्ते वरं त्यागः (ख-भागः)|Narrative>Resolution>Sacrifice
सम्यग्वर्णप्रयोगेण ब्रह्मलोके महीयते|Speech>Pronunciation>Sound accuracy
वर्णोच्चारण-शिक्षा|Phonetics>Speech sounds>Place of articulation
परिशिष्टम् १ · व्याकरणम्|Prefixes>Word formation>उपसर्ग
परिशिष्टम् २ · शब्दरूपाणि|Noun forms>Declension>Case;Number
परिशिष्टम् ३ · धातुरूपाणि|Verb forms>Conjugation>Person;Number`);
book(1,"Urdu","aush1",`School and friendship|بارش اور پراٹھے>Weather>Rain|چاند میں پریاں رہتی ہیں>Imagination>Fairies|دو دوست>Story>Friendship|آؤ پڑھیں ہم>Reading>Rhyme|چلو اسکول چلیں>School>Action words
Nature and play|باغ کی سیر>Garden>Plant names|شہزادہ سوہن>Poem>Rhythm|سردی کی دوپہر>Seasons>Winter|چاند کا بچہ>Imagination>Moon|میری بلی>Pets>Description
Letters and stories|حروف تہجی>Alphabet>Letter recognition|جاڑا آیا>Poetry>Repetition|شیر اور مچھر>Fable>Contrast|آم>Fruit>Taste words|گنتی کا گیت>Numbers>Counting
Animals and expression|پھولی روٹی>Food>Description|پیاری تتلی>Colours>Adjectives|اچھی چڑیا>Birds>Movement`);
book(2,"Urdu","bush1",`Home and community|ساری دنیا کے مالک>Prayer>Gratitude|میرا بھائی>Family>Kinship|آؤ پیڑ لگائیں>Plants>Care|ہمارا وطن>Home>Belonging|وقت کی قدر>Routine>Time
Play and seasons|کھیل کا میدان>Games>Rules|برسات>Weather>Rain|بچوں کی دیوالی>Festival>Tradition|گاندھی جی کی پنسل>Biography>Simplicity|عید کا چاند>Calendar>Moon
Stories|سمجھ داری>Decisions>Judgement|ہنستا کھیلتا خاندان>Family>Cooperation|ہوائی جہاز>Travel>Flight|ہنسوں کا جوڑا اور کچھوا>Fable>Consequences|پڑوسی>Community>Neighbours
Songs and activities|مکڑی>Animals>Description|آؤ گیت گائیں>Song>Rhythm|آؤٹ>Play>Sportsmanship|باغ بانی>Gardening>Plant care`);
book(3,"Urdu","cust1",`خاندان|حمد>Poetry>Praise|ہم تم کی تتلی>Story>Characters|عید>Festivals>Traditions
قومی یک جہتی|بھارت پیارا بھارت پیارا>Poem>Unity|ستاروں سے آگے>Reading>Aspiration|کشمیر>Travel>Landscape
ہمارا اسکول|برسات>Nature>Imagery|دوست کی پہچان>Story>Trust|میوزیم کی سیر>Visit>Observation
ہماری تہذیب|ہمدردی>Poetry>Empathy|بھلائی>Story>Kindness|فٹ بال>Games>Teamwork
صحت اور غذا|درختوں سے محبت>Environment>Care|نیم کا پیڑ>Plants>Description|تندرستی اور غذا>Health>Nutrition
Reading practice|پھول کماری>Fiction>Plot|سب کا پیارا>Poetry>Affection|رات>Imagery>Night|لومڑی اور کوا>Fable>Flattery`);
book(4,"Urdu","dust1",`Family and heritage|حمد>Verse>Praise|چھپا خزانہ>Folk tale>Inference|خاندانی شجرہ>Relationships>Generations
Nation and society|میرا پیارا وطن>Imagery>Belonging|سردار ولبھ بھائی پٹیل>Biography>Leadership|مشروم>Information>Classification
Observation and letters|دریا کنارے چاندنی>Setting>Moonlight|بہادر روپیا>Story>Personification|گول گنبد>Letter>Architecture
Nature and narrative|بادل اور تارے>Poem>Sky imagery|ہندوستانی پرندے>Birds>Observation|چاول کے دس دانے>Folk tale>Resourcefulness|روٹی کے رنگ>Food>Diversity|شام>Time>Visual imagery`);
book(5,"Urdu","eust1",`Reading and biography|خدا کی قدرت>Poem>Nature|تالاب کا بھوت>Folklore>Suspense|گرو نانک>Biography>Values
Community|راہ نما بن جاؤ>Verse>Leadership|چچا چھکن کی عینک>Humour>Irony|کبڈی>Team games>Rules
Stories and poetry|شہد کی مکھی>Poetry>Cooperation|چار دوست>Drama>Dialogue|ڈیجیٹل دادی>Technology>Generations
Informational writing|گنگا>River imagery>Landscape|ٹیولپ گارڈن>Letter>Place description|چار سکے>Story>Sequence|چلیے سنبھل سنبھل کر>Movement>Care`);
book(6,"Urdu","fuky1",`Poetry and nature|دعا>Verse>Prayer|چڑیا کا گھونسلا>Story>Shelter|فصلوں کے تہوار>Culture>Harvest
Science and society|آب رواں>Water imagery>Motion|ویر عبدالحمید>Biography>Courage|احسان کا بدلہ احسان>Story>Reciprocity|محنت کی عظمت>Drama>Dialogue
Reading for meaning|میری کوم>Sports biography>Perseverance|ایک پودا اور گھاس>Poem>Contrast|پنسل کی کہانی>Object narrative>Personification|سیر کو سوا سیر>Folk tale>Wit
Ideas and discovery|پیغام عمل>Verse>Action|میزائل مین>Biography>Science|صحت اور صفائی>Health>Hygiene`);
book(7,"Urdu","guky1",`Reading and reflection|ترانہ وحدت>Verse>Unity|ایک پرانی کہانی>Fiction>Plot|پہلی اڑان>Essay>Flight|پانی>Personal narrative>Personification
Nature and society|جگنو>Imagery>Light|بوڑھی اماں کی بات>Story>Relationships|بریگیڈیئر محمد عثمان>Biography>Courage|قدم بڑھاؤ دوستو!>Verse>Motivation
People and inventions|ڈاکٹر سری پلی رادھا کرشنن>Biography>Education|چیونٹیوں کی قطار>Observation>Cooperation|دو بیلوں کی کہانی>Fiction>Friendship
Dialogue and essays|ہمارے کھیل>Sports>Teamwork|جھلکاری بائی>Drama>Characterisation|ڈیجیٹل ٹیکنالوجی>Technology>Digital media`);
book(8,"Urdu","hukl1",`Place and culture|وادی گنگا میں ایک رات>Setting>Imagery|سورج کی گواہی>Fable>Character|نمک کی کہانی>Essay>Everyday materials|اشفاق اللہ خاں>Biography>Patriotism|مٹی>Verse>Imagery
Work and thought|کسانوں کا گیت>Verse>Labour|تین سوال>Story>Wisdom|کازیرنگا نیشنل پارک>Wildlife>Conservation|نام دیو مالی>Sketch>Character|زعفران>Essay>Uses
Poetry and prose|رات اور ریل>Imagery>Rhythm|حاضر جواب>Folklore>Wit|سیم مانک شا>Biography>Leadership|ایوریسٹ کی فتح>Adventure>Perseverance|عزم و عمل>Verse>Determination
Language and environment|اے شریف انسانو!>Verse>Address|ہاکی کا جادوگر>Sport>Skill|مصنوعی ذہانت>Technology>Intelligence|اسٹیفن ہاکنگ>Biography>Science|پیغام رسانی>Communication>Messages|نیتی شتکم>Verse>Knowledge`);
book(8,"Physical Education and Well Being","heky1",`Foundations of Physical Education and Well-being|Relay games>Horse vault race>Coordination|Group movement>Mass drill>Timing
Physical and Motor Fitness|Fitness components>Movement control>Agility;Balance
Athletics|Sprinting>Crouch start>Acceleration
Table Tennis|Racket skills>Ball control>Placement;Timing
Volleyball|Passing>Underhand and overhead pass>Trajectory|Serving>Underhand and overhead serve>Accuracy
Yoga|Postures>Body alignment>Balance|Breathing>Awareness>Concentration`);

import languagePages from "./language-pages.json" with {type:"json"};
import languagePaths from "./language-paths.json" with {type:"json"};

// Language skills, not a substitute for the prescribed literature list.
export function languageUnits(mapping) {
  const pages = languagePages[mapping.id];
  if (!pages || mapping.group!=="Languages") return [];
  return Object.entries(languagePaths).flatMap(([section,paths])=>{
    const matches = Object.entries(paths).filter(([key])=>pages[key]);
    if (!matches.length) return [];
    const page = Math.min(...matches.map(([key])=>pages[key]));
    return [{
      name:"Syllabus skills · "+section,
      sourceUrl:mapping.url+"#page="+page,
      topicDetails:matches.map(([key,[title,sub,concept]])=>({
        title,subtopics:[sub],concepts:[concept],sourcePage:pages[key]
      }))
    }];
  });
}
book(11,"Accountancy","syllabus",`Theoretical Framework|Introduction to accounting>Users of information>Assets;Liabilities;Capital|Accounting principles>Recognition>Accrual;Going concern;Consistency
Accounting Process|Double entry>Recording transactions>Debit;Credit|Books of account>Posting>Journal;Ledger;Cash book|Reconciliation>Bank statements>Timing differences|Depreciation>Measurement>Straight line;Written down value|Trial balance>Error correction>Suspense account
Financial Statements of Sole Proprietorship|Income measurement>Trading account>Gross profit|Financial position>Balance sheet>Adjustments;Closing stock`);
book(12,"Accountancy","syllabus",`Accounting for Partnership Firms|Partnership fundamentals>Profit appropriation>Interest on capital|Reconstitution>Admission and retirement>Goodwill;Revaluation;Sacrificing ratio|Dissolution>Settlement>Realisation account
Accounting for Companies|Share capital>Issue of shares>Allotment;Forfeiture;Reissue|Debentures>Issue terms>Premium;Discount
Analysis of Financial Statements|Financial reporting>Statement comparison>Common size;Trends|Ratios>Performance>Liquidity;Solvency;Profitability
Cash Flow Statement|Classification>Operating activities>Indirect method|Cash movements>Investing and financing>Cash equivalents
Computerised Accounting (alternative)|Accounting software>Recording transactions>Ledger groups;Reports`);
book(11,"Business Studies","syllabus",`Evolution and Fundamentals of Business|Economic activity>Business objectives>Profit;Risk
Forms of Business Organisation|Ownership>Choosing a structure>Proprietorship;Partnership;Company;Cooperative
Public, Private and Global Enterprises|Public enterprises>Ownership and control>Statutory corporation;Government company
Business Services|Banking>Accounts>Deposits|Insurance>Risk sharing>Indemnity
Emerging Modes of Business|Electronic commerce>Transaction models>B2B;B2C
Social Responsibility and Business Ethics|Stakeholders>Accountability>Environmental responsibility
Sources of Business Finance|Capital structure>Funding>Equity;Borrowed funds
Small Business and Enterprises|Entrepreneurship>Small enterprises>Employment;Innovation
Internal Trade|Distribution>Intermediaries>Wholesaler;Retailer
International Business|Trade>Cross-border transactions>Exports;Imports`);
book(12,"Business Studies","syllabus",`Nature and Significance of Management|Management objectives>Performance>Effectiveness;Efficiency
Principles of Management|Management theory>Fayol and Taylor>Division of work;Scientific management
Business Environment|External forces>Dimensions>Economic change;Technology
Planning|Decision making>Planning process>Objectives;Strategy
Organising|Organisation design>Authority>Delegation;Decentralisation
Staffing|Human resources>Hiring>Recruitment;Selection;Training
Directing|Leadership>Influence>Motivation;Communication
Controlling|Performance review>Standards>Deviation;Corrective action
Financial Management|Financial decisions>Capital requirements>Fixed capital;Working capital
Financial Markets|Markets>Issuance and trading>Primary market;Secondary market
Marketing Management|Marketing mix>Market offering>Product;Price;Place;Promotion
Consumer Protection|Consumer interests>Redressal>Rights;Responsibilities`);
// CBSE 083, 2026–27. Unit and suggested practical starting pages.
book(11,"Computer Science","syllabus",`Computer systems and organisation|Architecture>Hardware and memory>Input and output;CPU;Primary and secondary storage;Cache;Memory units|Software types>Operating systems;Translators>Utilities;Device drivers;Assembler;Compiler;Interpreter;Applications|Boolean logic>Truth tables;Logic circuits>AND;OR;NOT;NAND;NOR;XOR;De Morgan’s laws|Number systems>Base conversion>Binary;Octal;Decimal;Hexadecimal|Character encoding>Encoding schemes>ASCII;ISCII;UTF-8;UTF-32
Computational Thinking and Programming I|Algorithms>Decomposition;Representation>Pseudocode;Flowcharts;Testing;Debugging|Python basics>Data types;Expressions>Operators;Precedence;Type conversion;Console input and output|Python errors>Error categories>Syntax errors;Logical errors;Runtime errors|Control flow>Selection;Iteration>Indentation;if-elif-else;for;while;range;break;continue|Sequences>Strings;Lists;Tuples>Indexing;Slicing;Traversal;Searching|Dictionaries>Key access;Mutability>Insertion;Updates;Traversal;Dictionary methods|Python modules>Import statements>math;random;statistics
Society, Law and Ethics|Digital citizenship>Online conduct>Digital footprints;Communication etiquette;Social media etiquette|Intellectual property>Rights;Infringement>Copyright;Patents;Trademarks;Plagiarism;Open source licensing|Online safety>Privacy;Cybercrime awareness>Confidentiality;Identity protection;IT Act|Technology and society>Accessibility;Environment>Gender and disability;E-waste disposal
Suggested Python practicals|Number problems>Iteration;Branching>Prime and composite numbers;Armstrong numbers;Fibonacci series;GCD and LCM|String exercises>Character counts;Case conversion>Vowels and consonants;Palindromes|Sequence exercises>Lists and tuples>Extrema;Swapping adjacent positions;Element search`);
book(12,"Computer Science","syllabus",`Computational Thinking and Programming II|Functions>Parameters;Return values;Scope>Positional and default arguments;Local and global variables;Flow of execution|Error handling>Exceptions>try;except;finally|Files>Paths;Text streams>Relative and absolute paths;File modes;Reading and writing;seek and tell|Binary files>Record operations>pickle;dump;load;Search;Append;Update|CSV files>Tabular data>reader;writer;writerow;writerows|Data structures>Stacks>List implementation;Push;Pop
Computer Networks|Network evolution>History>ARPANET;NSFNET;Internet|Data communication>Components;Capacity>Sender and receiver;Protocols;Bandwidth;Transfer rate;IP address;Circuit and packet switching|Transmission media>Wired;Wireless>Twisted pair;Coaxial cable;Optical fibre;Radio;Microwave;Infrared|Network devices>Connectivity>Modem;Ethernet card;Repeater;Hub;Switch;Router;Gateway|Network types>Coverage;Topology>PAN;LAN;MAN;WAN;Bus;Star;Tree|Network protocols>Communication standards>HTTP;HTTPS;FTP;PPP;SMTP;TCP/IP;POP3;TELNET;VoIP|Web services>Web resources>HTML;XML;Domain names;URLs;Browsers;Web servers;Hosting
Database management|Relational model>Relations;Keys>Attributes and tuples;Domains;Degree;Cardinality;Candidate and alternate keys;Primary and foreign keys|SQL>Definition;Manipulation>Data types;Constraints;Create and alter tables;Insert;Update;Delete|SQL queries>Filtering;Grouping;Joins>Distinct;Where;Null tests;Order by;Aggregates;Group by;Having;Cartesian product;Equi-join;Natural join|Python integration>Database connections;Cursors>execute;commit;fetchone;fetchall;rowcount
Suggested Python practicals|Text processing>Line operations>Character counts;Word separation;Line filtering|Binary records>Student files>Roll number search;Marks update|Python simulations>Random numbers;Lists>Dice simulation;Stack operations
Suggested database practicals|Student table>Table changes;Queries>Column changes;Record updates;Ordering;Deletion;Grouping;Aggregate functions|Python and SQL>Database interface>Module import;SQL integration`);
for (const [grade,pages] of [[11,[1,2,3,4]],[12,[5,6,6,7,8]]]) {
  outlines.get(grade+"/Computer Science").forEach((unit,i)=>{unit.page=pages[i]});
}
book(11,"Informatics Practices","syllabus",`Introduction to Computer Systems|Hardware>Computer components>Memory;Processor|Software>System software>Operating system
Introduction to Python|Programming>Control flow>Iteration;Selection|Collections>Data organisation>List;Dictionary
Database Concepts and SQL|Relations>Data representation>Keys;Attributes|SQL>Table queries>Filter;Order
Emerging Trends|Intelligent systems>Applications>Artificial intelligence;Internet of Things`);
book(12,"Informatics Practices","syllabus",`Data Handling using Pandas and Data Visualisation|Series>Indexing>Labels|Data frames>Rows and columns>Selection;Filtering|Plotting>Chart choice>Line chart;Histogram
Database Query using SQL|Functions>Aggregation>Count;Average|Relationships>Combining tables>Join
Introduction to Computer Networks|Networking>Transmission>Media;Devices
Societal Impacts|Digital identity>Online activity>Digital footprint;Privacy`);
book(11,"Economics","syllabus",`Statistics for Economics|Economic data>Quantitative analysis>Variables
Collection, Organisation and Presentation of Data|Collection>Sources>Primary data;Secondary data|Presentation>Frequency distributions>Class interval;Histogram
Statistical Tools and Interpretation|Central tendency>Averages>Mean;Median;Mode|Association>Correlation>Scatter plot|Index numbers>Price comparisons>Base year
Introduction to Microeconomics|Scarcity>Central problems>Opportunity cost;Production possibility frontier
Consumer’s Equilibrium and Demand|Preferences>Budget constraint>Utility;Indifference curve|Demand>Price changes>Elasticity
Producer Behaviour and Supply|Production>Variable inputs>Marginal product|Costs>Cost curves>Average cost;Marginal cost|Supply>Price response>Supply elasticity
Perfect Competition|Price determination>Market clearing>Equilibrium;Excess supply`);
book(12,"Economics","syllabus",`National Income and Related Aggregates|National accounting>Value added>GDP;Depreciation|Measurement>Income and expenditure>Final goods;Double counting
Money and Banking|Money supply>Banking system>Deposits;Credit creation|Central bank>Monetary instruments>Reserve ratio
Determination of Income and Employment|Aggregate demand>Equilibrium>Consumption;Investment;Multiplier
Government Budget and the Economy|Budget accounts>Receipts and expenditure>Revenue deficit;Fiscal deficit
Balance of Payments|External accounts>International flows>Current account;Capital account;Exchange rate
Development Experience and Economic Reforms|Indian economy>Planning>Industrialisation;Agriculture|Reforms>Policy changes>Liberalisation;Privatisation;Globalisation
Current Challenges Facing Indian Economy|Human capital>Education and health>Productivity|Rural development>Livelihoods>Credit;Employment|Environment>Resource use>Sustainability
Comparative Development Experiences|India and neighbours>Development indicators>Population;Income;Sectoral composition`);
book(11,"Psychology","syllabus",`What is Psychology?|Discipline>Scope>Behaviour;Mental processes
Methods of Enquiry in Psychology|Research>Evidence>Observation;Experiment;Correlation
Human Development|Life span>Developmental stages>Heredity;Environment
Sensory, Attentional and Perceptual Processes|Attention>Selection>Selective attention|Perception>Organisation>Figure and ground
Learning|Conditioning>Behaviour change>Association;Reinforcement
Human Memory|Memory processes>Information processing>Encoding;Storage;Retrieval
Thinking|Reasoning>Problem solving>Concepts;Creativity
Motivation and Emotion|Motives>Goal-directed behaviour>Needs;Incentives`);
book(12,"Psychology","syllabus",`Variations in Psychological Attributes|Individual differences>Assessment>Intelligence;Aptitude
Self and Personality|Personality>Trait approaches>Self-concept;Identity
Meeting Life Challenges|Stress>Coping strategies>Resilience
Psychological Disorders|Classification>Patterns of distress>Anxiety;Mood
Therapeutic Approaches|Psychological support>Therapeutic relationship>Empathy
Attitude and Social Cognition|Attitudes>Formation>Beliefs;Social influence
Social Influence and Group Processes|Groups>Group interaction>Conformity;Cooperation`);
book(11,"Sociology","syllabus",`Sociology and Society|Sociological perspective>Everyday life>Society;Social relations
Terms and Concepts in Sociology|Social structure>Stratification>Status;Role
Understanding Social Institutions|Institutions>Kinship>Family;Marriage|Social organisation>Work and education>Division of labour
Culture and Socialisation|Learning culture>Agencies of socialisation>Norms;Values
Doing Sociology|Methods>Fieldwork>Survey;Interview
Social Structure, Stratification and Social Processes|Interaction>Social processes>Competition;Cooperation
Social Change and Social Order|Settlements>Rural and urban life>Authority;Change
Environment and Society|Social ecology>Resource use>Environmental inequality
Introducing Western Sociologists|Social theory>Industrial society>Class;Bureaucracy
Indian Sociologists|Social research>Indian society>Caste;Village studies`);
book(12,"Sociology","syllabus",`Introducing Indian Society|Social perspective>Self and society>Reflexivity
Demographic Structure of Indian Society|Population>Age structure>Dependency ratio
Social Institutions: Continuity and Change|Institutions>Social organisation>Caste;Tribe;Family
Patterns of Social Inequality and Exclusion|Inequality>Social exclusion>Discrimination
Challenges of Cultural Diversity|Identity>Community>Pluralism
Structural Change|Colonialism>Settlement change>Urbanisation;Industrialisation
Cultural Change|Reform>Social transformation>Sanskritisation;Westernisation
Change and Development in Rural Society|Agrarian structure>Land relations>Land reform
Change and Development in Industrial Society|Industrial labour>Employment>Formal sector;Informal sector
Social Movements|Collective action>Types of movement>Reform;Resistance`);
book(9,"Mathematics at Advanced Level","syllabus",`Sets|Set language>Membership>Subset;Empty set
Logarithms|Inverse powers>Logarithm rules>Base;Product rule
Relations and Functions|Mappings>Ordered pairs>Domain;Range
Coordinate Geometry|Plane>Distance between points>Coordinates
Combinatorics|Counting>Successive choices>Product rule
Exploring Some More Progressions|Sequences>Geometric growth>Common ratio`);
book(9,"Science at Advanced Level","syllabus",`Measurement – Foundation of Science|Measurement quality>Reading instruments>Resolution;Uncertainty
Understanding Motion through Experience|Motion graphs>Slopes>Velocity
Newton’s Laws of Motion|Dynamics>Interaction pairs>Momentum;Force
The Geometry of Power – Advanced Simple Machines|Machines>Levers>Mechanical advantage
Work and Energy|Mechanical work>Energy transfer>Conservation
Structure of Atom|Atomic models>Subatomic particles>Charge;Mass
Chemical Bonding|Valence electrons>Bond types>Ionic bonding;Covalent bonding
Mixtures and Separation of Mixtures|Classification>Physical properties>Solubility
Microscope and Microscopy|Optics>Image quality>Magnification;Resolution
Engineering Life: Miracles in Biotechnology|Societal applications>Responsible innovation>Bioethics`);
book(9,"Social Science","iest1",`Understanding Social Science|Social enquiry>Sources>Evidence
Shaping of the Earth’s Surface|Landforms>Surface processes>Erosion;Deposition
Atmosphere and Climate|Atmospheric processes>Temperature and pressure>Wind
Early Humans and Beginning of Civilisation|Settlement>Food production>Agriculture;Urbanisation
State and Society up to 1000 CE|Political structures>Early states>Administration;Trade
Democracy|Institutions>Government by consent>Representation
Elections|Electoral process>Voting>Constituencies
Building Blocks in Economics|Choice>Resource allocation>Scarcity;Opportunity cost
The Price Puzzle|Markets>Price determination>Demand;Supply`);
book(9,"Social Science","syllabus",`Oceans and Life|Ocean geography>Seafloor relief>Continental shelf;Trench
Life on Earth|Biosphere>Ecosystems>Biodiversity
Resistance and Resilience (1000–1700 CE)|Historical change>Regional responses>Political resistance
India and the World I|Cultural exchange>Knowledge networks>Trade routes;Astronomy
Authority|Political authority>Citizens>Legitimacy
From Ideas to Startups|Entrepreneurship>Opportunity>Business model
Smart Ways to Manage Your Finances|Personal finance>Budgeting>Income;Savings|Interest>Time value>Simple interest;Compound interest`);
book(10,"Social Science","syllabus",`The Rise of Nationalism in Europe|National movements>Unification>Germany;Italy
Nationalism in India|Mass movements>Gandhian politics>Non-cooperation;Civil disobedience
The Making of a Global World|Global exchange>Trade routes>Migration;Interdependence
The Age of Industrialisation|Manufacturing>Factories>Labour;Mechanisation
Print Culture and the Modern World|Communication>Printing press>Literacy;Public debate
Resources and Development|Land use>Soils>Conservation;Erosion
Forest and Wildlife Resources|Biodiversity>Conservation>Protected areas
Water Resources|Water management>Storage>Rainwater harvesting
Agriculture|Cropping patterns>Seasons>Kharif;Rabi;Zaid
Minerals and Energy Resources|Energy sources>Classification>Renewable energy;Fossil fuels
Manufacturing Industries|Industrial location>Production inputs>Raw materials;Labour
Lifelines of National Economy|Transport>Networks>Trade;Connectivity
Power-sharing|Political arrangements>Belgium and Sri Lanka>Majoritarianism;Accommodation
Federalism|Government levels>Division of powers>Decentralisation
Gender, Religion and Caste|Representation>Social divisions>Equality;Secularism
Political Parties|Party systems>Democratic competition>Opposition;Accountability
Outcomes of Democracy|Democratic governance>Evaluation>Responsiveness;Legitimacy
Development|Development indicators>Comparing societies>Per capita income;Public facilities
Sectors of the Indian Economy|Production>Employment>Primary sector;Secondary sector;Tertiary sector
Money and Credit|Banks>Borrowing>Collateral;Formal credit
Globalisation and the Indian Economy|World economy>Integration>Trade;Technology
Consumer Rights (project)|Consumer awareness>Redressal>Right to information`);
book(9,"Computer Applications","syllabus",`Basics of Information Technology|Computer systems>Hardware>Processor;Memory|Software>Application types>Operating system
Cyber Safety|Digital citizenship>Privacy>Personal information;Digital footprint
Office Tools|Documents>Formatting>Styles|Spreadsheets>Cells>Formulas|Presentations>Slides>Layout`);
book(10,"Computer Applications","syllabus",`Networking|Internet services>Communication>Web browser;Email;Protocols
HTML|Web pages>Document structure>Tags;Attributes|Content>Navigation>Links;Tables;Images|Style>CSS>Selectors
Cyber Ethics|Digital rights>Responsible use>Privacy;Copyright`);
book(11,"History","syllabus",`Writing and City Life|Mesopotamia>Urban society>Cuneiform;Trade
An Empire Across Three Continents|Roman Empire>Administration>Provinces;Citizenship
Nomadic Empires|Mongols>Political organisation>Pastoralism
The Three Orders|Medieval Europe>Feudal relations>Clergy;Nobility;Peasantry
Changing Cultural Traditions|Renaissance>Intellectual life>Humanism
Displacing Indigenous Peoples|Settler societies>Land use>Dispossession
Paths to Modernisation|East Asia>Institutional change>Reform;Industrialisation`);
book(12,"History","syllabus",`Bricks, Beads and Bones|Harappan civilisation>Archaeology>Crafts;Urban planning
Kings, Farmers and Towns|Early states>Evidence>Coins;Inscriptions
Kinship, Caste and Class|Early society>Social relations>Kinship;Hierarchy
Thinkers, Beliefs and Buildings|Religion>Architecture>Stupa;Patronage
Through the Eyes of Travellers|Travel accounts>Comparing sources>Perspective
Bhakti-Sufi Traditions|Devotional movements>Poetry>Vernacular traditions
An Imperial Capital: Vijayanagara|Urban history>Architecture>Sacred centre;Royal centre
Peasants, Zamindars and the State|Agrarian society>Revenue>Landholding
Colonialism and the Countryside|Colonial policies>Revenue systems>Permanent Settlement
Rebels and the Raj|1857 uprising>Causes>Resistance
Mahatma Gandhi and the Nationalist Movement|Mass politics>Salt March>Satyagraha
Framing the Constitution|Constituent Assembly>Debates>Representation;Rights`);
book(11,"Political Science","syllabus",`Constitution: Why and How?|Constitution making>Political rules>Legitimacy
Rights in the Indian Constitution|Fundamental rights>Protection>Constitutional remedies
Election and Representation|Voting systems>Seat allocation>First past the post
Executive|Parliamentary government>Council of ministers>Collective responsibility
Legislature|Parliament>Law making>Bicameralism
Judiciary|Courts>Independence>Judicial review
Federalism|Centre and states>Powers>Jurisdiction
Local Governments|Decentralisation>Local bodies>Panchayats
Constitution as a Living Document|Change>Amendments>Flexibility
The Philosophy of the Constitution|Preamble>Values>Liberty;Justice
Political Theory: An Introduction|Political ideas>Reasoning>Public debate
Freedom|Liberty>Constraints>Positive liberty;Negative liberty
Equality|Equal treatment>Opportunity>Discrimination
Social Justice|Distribution>Fairness>Equity
Rights|Claims>Recognition>Duties
Citizenship|Membership>Participation>Inclusion
Nationalism|Nation>Collective identity>Self-determination
Secularism|Religion and state>Pluralism>Equal respect`);
book(12,"Political Science","syllabus",`The End of Bipolarity|Cold War>Collapse of Soviet Union>Power transition
Contemporary Centres of Power|Regional groups>Integration>EU;ASEAN
Contemporary South Asia|Regional relations>Cooperation>SAARC
International Organizations|United Nations>Governance>Security Council
Security in the Contemporary World|Human security>Global challenges>Cooperation
Environment and Natural Resources|Commons>Climate governance>Shared responsibility
Globalisation|Interdependence>Flows>Capital;Culture
Challenges of Nation-Building|Independence>Partition>Integration
Era of One-Party Dominance|Early elections>Party system>Opposition
Politics of Planned Development|Planning>Economic choices>Mixed economy
India’s External Relations|Foreign policy>Cold War>Non-alignment
Challenges to and Restoration of the Congress System|Party politics>Electoral competition>Coalitions
The Crisis of Democratic Order|Emergency>Institutions>Civil liberties
Regional Aspirations|Regional identity>Accommodation>Autonomy
Recent Developments in Indian Politics|Party competition>Alliances>Coalition governments`);
book(11,"Geography","syllabus",`Geography as a Discipline|Approaches>Spatial study>Physical and human geography
Origin and Evolution of the Earth|Planet formation>Earth history>Geological time
Interior of the Earth|Layers>Seismic evidence>Crust;Mantle;Core
Distribution of Oceans and Continents|Continental movement>Plate boundaries>Plate tectonics
Geomorphic Processes|Earth processes>Weathering>Erosion
Landforms and their Evolution|Surface change>River landforms>Deposition
Composition and Structure of Atmosphere|Atmospheric layers>Temperature profile>Troposphere;Stratosphere
Solar Radiation and Heat Balance|Energy budget>Radiation>Insolation;Albedo
Atmospheric Circulation and Weather Systems|Air movement>Pressure belts>Prevailing winds
Water in the Atmosphere|Water vapour>Condensation>Humidity;Precipitation
World Climate and Climate Change|Climate regions>Climate trends>Greenhouse effect
Water (Oceans)|Ocean properties>Distribution>Salinity
Movements of Ocean Water|Circulation>Currents>Warm and cold currents
Biodiversity and Conservation|Ecosystems>Conservation>Species richness
India – Location|Position>Coordinates>Latitudinal extent
Structure and Physiography|Relief>Major divisions>Himalayas;Peninsular plateau
Drainage System|Indian rivers>Catchments>Drainage basin
Climate of India|Monsoon>Seasonality>Rainfall distribution
Natural Vegetation|Forest types>Climate controls>Evergreen;Deciduous
Natural Hazards and Disasters|Risk>Vulnerability>Mitigation
Introduction to Maps|Cartography>Map elements>Symbols;Legend
Map Scale|Distance>Conversion>Representative fraction
Latitude Longitude and Time|Meridians>Time zones>Standard time
Map Projections|Globe to plane>Projection types>Distortion
Topographical Maps|Relief>Contours>Gradient
Introduction to Remote Sensing|Satellite images>Interpretation>Spatial resolution`);
book(12,"Geography","syllabus",`Human Geography|Approaches>People and environment>Spatial interaction
World Population|Distribution>Population growth>Density;Migration
Human Development|Indicators>Quality of life>Education;Health
Primary Activities|Resource use>Agriculture>Subsistence;Commercial farming
Secondary Activities|Manufacturing>Location>Industrial regions
Tertiary and Quaternary Activities|Services>Knowledge economy>Information services
Transport and Communication|Global networks>Connectivity>Routes;Nodes
International Trade|Exchange>Trade patterns>Balance of trade
Population of India|Demography>Composition>Age structure;Sex ratio
Human Settlements|Settlement patterns>Urban and rural forms>Urbanisation
Land Resources and Agriculture|Land use>Cropping patterns>Intensity
Water Resources|Water availability>Management>Watershed
Mineral and Energy Resources|Distribution>Energy supply>Renewable energy
Planning and Sustainable Development in India|Regional development>Planning>Target area
Transport and Communication in India|Networks>Transport modes>Railways;Highways
India’s International Trade|Ports>Trade flows>Imports;Exports
Selected Geographical Issues|Urban growth>Waste management>Pollution
Data Sources and Compilation|Data collection>Classification>Primary and secondary sources
Data Processing|Summaries>Central tendency>Mean;Median
Graphical Representation of Data|Diagrams>Graph selection>Bar chart;Line graph
Spatial Information Technology|GIS>Spatial layers>Raster;Vector`);
book(11,"Applied Mathematics","syllabus",`Numbers, Quantification and Numerical Applications|Number systems>Conversions>Binary;Decimal|Logarithms>Operations>Base
Algebra|Sets>Operations>Union;Intersection|Sequences>Progressions>Common difference;Common ratio
Calculus|Functions>Rates of change>Limits;Derivatives
Combinatorics and Probability|Counting>Selections>Permutations;Combinations|Events>Chance>Sample space
Descriptive Statistics|Summary measures>Variation>Standard deviation
Basics of Financial Mathematics|Interest>Compounding>Present value;Future value
Coordinate Geometry|Straight lines>Equations>Slope;Intercept`);
book(12,"Applied Mathematics","syllabus",`Numbers, Quantification and Numerical Applications|Modular arithmetic>Congruences>Remainders
Algebra|Matrices>Linear systems>Determinant;Inverse
Calculus|Optimisation>Derivatives>Marginal cost;Marginal revenue|Integration>Accumulation>Definite integral
Probability Distributions|Random variables>Discrete distributions>Expectation;Variance
Inferential Statistics|Samples>Testing>Null hypothesis
Time-based Data|Time series>Trend>Moving average
Financial Mathematics|Annuities>Cash flows>Discounting
Linear Programming|Optimisation>Graphical solution>Constraints;Feasible region`);
book(11,"Physical Education","syllabus",`Changing Trends and Careers in Physical Education|Careers>Sports occupations>Coaching
Olympism Value Education|Olympic movement>Ethics>Respect;Excellence
Yoga|Practice>Postures>Body awareness
Physical Education and Sports for CWSN|Inclusion>Adapted activities>Accessibility
Physical Fitness and Wellness|Fitness components>Health>Endurance;Flexibility
Test, Measurement and Evaluation|Assessment>Fitness tests>Reliability
Fundamentals of Anatomy and Physiology in Sports|Body systems>Movement>Muscles;Joints
Kinesiology and Biomechanics|Motion>Body planes>Axes
Psychology and Sports|Behaviour>Motivation>Team dynamics
Training and Doping in Sports|Sports ethics>Fair competition>Anti-doping`);
book(12,"Physical Education","syllabus",`Management of Sporting Events|Tournaments>Fixtures>League;Knockout
Children and Women in Sports|Participation>Inclusion>Equal opportunity
Yoga as Preventive Measure for Lifestyle Disease|Well-being>Daily routines>Physical activity
Physical Education and Sports for CWSN|Adaptive sport>Participation>Classification
Sports and Nutrition|Food groups>Balanced diet>Macronutrients;Micronutrients
Test and Measurement in Sports|Fitness testing>Performance indicators>Strength;Endurance
Physiology and Injuries in Sports|Adaptation>Exercise response>Cardiovascular endurance
Biomechanics and Sports|Mechanics>Balance>Centre of gravity;Equilibrium
Psychology and Sports|Motivation>Goal setting>Intrinsic and extrinsic motivation
Training in Sports|Training methods>Fitness development>Speed;Strength;Endurance`);
book(10,"English - Language and Literature","syllabus",`Reading comprehension|Discursive passage>Author’s purpose>Inference|Case-based passage>Visual data>Evidence
Writing and grammar|Formal letter>Audience>Register|Analytical paragraph>Data comparison>Trend|Sentence editing>Agreement>Tense;Determiners
First Flight · Prose|A Letter to God>Faith>Irony|Nelson Mandela – Long Walk to Freedom>Freedom>Autobiography|Stories About Flying>Overcoming fear>Courage|From the Diary of Anne Frank>Personal voice>Diary entry|Glimpses of India>Regional cultures>Travel writing|Mijbil the Otter>Human and animal bonds>Anecdote|Madam Rides the Bus>Independence>Perspective|The Sermon at Benares>Loss>Acceptance|The Proposal>Conflict>Farce
First Flight · Poems|Dust of Snow>Change of mood>Symbolism|Fire and Ice>Desire and hatred>Contrast|A Tiger in the Zoo>Captivity>Imagery|How to Tell Wild Animals>Humour>Irony|The Ball Poem>Loss>Responsibility|Amanda!>Freedom>Contrasting voices|The Trees>Renewal>Personification|Fog>Movement>Metaphor|The Tale of Custard the Dragon>Bravery>Ballad|For Anne Gregory>Appearance>Dialogue
Footprints Without Feet|A Triumph of Surgery>Care>Excess|The Thief’s Story>Trust>Transformation|The Midnight Visitor>Suspense>Misdirection|A Question of Trust>Deception>Irony|Footprints Without Feet>Science fiction>Responsibility|The Making of a Scientist>Biography>Curiosity|The Necklace>Appearance>Situational irony|Bholi>Education>Self-respect|The Book that Saved the Earth>Satire>Misinterpretation`);
book(11,"English Core","syllabus",`Reading and writing|Comprehension>Evidence>Inference|Note making>Organisation>Hierarchy|Speech and debate>Argument>Counterclaim
Hornbill · Prose|The Portrait of a Lady>Memory>Character sketch|We’re Not Afraid to Die>Survival>Resilience|Discovering Tut>Archaeology>Scientific evidence|The Adventure>Alternate history>Speculation|Silk Road>Travel>Landscape
Hornbill · Poetry|A Photograph>Loss>Memory|The Laburnum Top>Nature>Imagery|The Voice of the Rain>Water cycle>Personification|Childhood>Growing up>Self-awareness|Father to Son>Relationships>Alienation
Snapshots|The Summer of the Beautiful White Horse>Trust>Integrity|The Address>Displacement>Memory|Mother’s Day>Family roles>Satire|Birth>Professional responsibility>Perseverance|The Tale of Melon City>Authority>Irony`);
book(12,"English Core","syllabus",`Reading and writing|Comprehension>Interpretation>Textual evidence|Notices and invitations>Audience>Register|Article and report>Structure>Coherence
Flamingo · Prose|The Last Lesson>Language>Identity|Lost Spring>Childhood>Inequality|Deep Water>Fear>Resilience|The Rattrap>Compassion>Redemption|Indigo>Collective action>Justice|Poets and Pancakes>Memoir>Humour|The Interview>Media>Perspective|Going Places>Fantasy>Aspiration
Flamingo · Poetry|My Mother at Sixty-Six>Ageing>Simile|Keeping Quiet>Reflection>Silence|A Thing of Beauty>Nature>Imagery|A Roadside Stand>Rural inequality>Contrast|Aunt Jennifer’s Tigers>Freedom>Symbolism
Vistas|The Third Level>Escapism>Fantasy|The Tiger King>Power>Satire|Journey to the End of the Earth>Antarctica>Climate|The Enemy>Ethical dilemma>Humanity|On the Face of It>Isolation>Acceptance|Memories of Childhood>Discrimination>Resistance`);
book(9,"Elements of Business","syllabus",`Fundamentals of Business Activities|Business purpose>Economic activity>Profit;Risk
Operative Activities in Business|Business operations>Commerce>Trade;Services
Steps Involved in Establishing Business|Business formation>Planning>Location;Capital
Fundamental Areas of Business|Business functions>Coordination>Production;Marketing;Finance`);
book(10,"Elements of Business","syllabus",`Joint Stock Company|Company forms>Ownership>Private company;Public company
Sources of Business Finance|Funding>Capital structure>Shares;Debentures
Communication in Business Organisations|Messages>Channels>Feedback;Barriers
Selling and Distribution|Trade channels>Intermediaries>Retailer;Wholesaler
Large Scale Retail Trade|Retail formats>Store types>Departmental store;Chain store
Selling|Personal selling>Customer needs>Salesmanship`);
book(9,"Elements of Book Keeping & Accountancy","syllabus",`Introduction to Book Keeping and Accounting|Business transactions>Records>Accounting period
Accounting Equation|Transaction effects>Balance>Assets;Liabilities;Capital
Nature of Accounts|Double entry>Account classification>Debit;Credit
Journal|Entry preparation>Chronological recording>Narration
Ledger|Posting>Account balances>Debit balance;Credit balance
Cash Transactions|Cash book>Receipts and payments>Cash balance
Trial Balance|Verification>Arithmetic accuracy>Equal totals`);
book(10,"Elements of Book Keeping and Accountancy","syllabus",`Capital and Revenue|Classification>Receipts and expenditure>Accounting period
Depreciation|Asset valuation>Cost allocation>Straight line;Diminishing balance
Bank Reconciliation Statement|Bank transactions>Account comparison>Timing difference
Bills of Exchange|Credit instruments>Parties>Drawer;Drawee;Payee
Final Accounts|Financial results>Trading account>Gross profit;Net profit
Accounting from Incomplete Records|Capital comparison>Statement of affairs>Drawings;Profit`);
book(9,"Home Science","syllabus",`Concept and Scope of Home Science|Disciplines>Applications>Family well-being
Human Growth and Development I|Developmental stages>Childhood>Milestones
Family and Values|Relationships>Roles>Shared responsibility
Food Nutrition and Health|Food groups>Balanced diet>Nutrients
Fibre and Fabric|Textiles>Fibre classification>Natural fibres;Synthetic fibres
Resource Management|Household resources>Planning>Priorities
Safety and Management of Emergencies|Home environment>Risk awareness>Prevention`);
book(10,"Home Science","syllabus",`Human Growth and Development II|Life stages>Adolescent development>Emotional change
Management of Resources|Time and energy>Scheduling>Work simplification
Food and Personal Hygiene|Healthy habits>Cleanliness>Hygiene
Meal Planning|Diet>Food selection>Balanced meals
Food Safety and Consumer Education|Purchasing>Labels>Quality marks
Care and Maintenance of Fabrics and Apparel|Garments>Care labels>Fabric properties`);
book(11,"Home Science","syllabus",`Introduction to Home Science|Scope>Fields of study>Community well-being
Understanding Oneself: Adolescence|Identity>Self-concept>Development|Resources>Daily needs>Food;Clothing;Time
Understanding Family Community and Society|Relationships>Community life>Communication;Support
Childhood|Development>Early years>Play;Socialisation
Adulthood|Life span>Changing roles>Responsibilities;Ageing`);
book(12,"Home Science","syllabus",`Work Livelihood and Career|Occupations>Career choices>Skills;Livelihood
Nutrition Food Science and Technology|Nutrition>Community needs>Food quality;Food safety
Human Development and Family Studies|Services>Childhood and ageing>Care;Support
Fabric and Apparel|Clothing>Design principles>Colour;Texture
Resource Management|Consumer education>Decision making>Consumer rights
Communication and Extension|Development communication>Media>Audience;Message`);
book(11,"Entrepreneurship","syllabus",`Entrepreneurship: Concept and Functions|Enterprise>Value creation>Innovation;Risk
An Entrepreneur|Characteristics>Competencies>Initiative;Persistence
Entrepreneurial Journey|Business ideas>Feasibility>Opportunity
Innovation and Problem Solving|Design>Identifying needs>Creative thinking
Understanding the Market|Research>Customers>Segmentation;Competition
Business Finance and Arithmetic|Costs>Revenue>Profit;Break-even
Resource Mobilization|Resources>Finance>Capital`);
book(12,"Entrepreneurship","syllabus",`Entrepreneurial Opportunity|Market gaps>Idea evaluation>Feasibility
Entrepreneurial Planning|Business plan>Organisation>Ownership structure
Enterprise Marketing|Marketing strategy>Product identity>Branding;Pricing
Enterprise Growth Strategies|Expansion>Business combinations>Franchising;Merger
Business Arithmetic|Cost analysis>Break-even>Fixed cost;Contribution
Resource Mobilization|Funding sources>Capital markets>Equity;Debt`);
book(11,"Engineering Graphics","syllabus",`Introduction to Plane Geometry|Drawing conventions>Line types>Dimensioning
Lines Angles and Rectilinear Figures|Construction>Polygons>Bisectors
Circles|Construction>Inscribed and circumscribed circles>Tangency
Orthographic Projection of Points and Lines|Reference planes>Views>Elevation;Plan
Projection of Regular Plane Figures|Plane orientation>Inclination>True shape
Projection of Right Regular Solids|Solids>Views>Axis;Base
Section of Solids|Cutting planes>Cross sections>Sectional view`);
book(12,"Engineering Graphics","syllabus",`Isometric Projection of Solids|Pictorial views>Isometric axes>Isometric scale;Foreshortening
Machine Drawing|Conventions>Mechanical components>Threads;Fasteners|Assembly>Orthographic views>Sectional elevation`);
book(11,"Biotechnology","syllabus",`Biotechnology: An Overview|History>Social applications>Ethics
Biomolecules: Building Blocks|Molecular classes>Building blocks>Amino acids;Sugars
Macromolecules: Structure and Function|Biological polymers>Structural levels>Proteins;Carbohydrates
Concepts of Genetics|Inheritance>Patterns>Alleles;Dominance
Genes and Genomes|Organisation>Genetic information>Chromosome;Gene
The Basic Unit of Life|Cell organisation>Compartments>Organelles
Cell Growth and Development|Life cycle>Cell division>Growth;Differentiation`);
book(11,"Legal Studies","syllabus",`Introduction to Political Institutions|State>Elements>Sovereignty;Government
Basic Features of the Constitution of India|Constitution>Structure>Federalism;Separation of powers
Jurisprudence and Sources of Law|Sources>Classification>Custom;Legislation;Precedent
Judiciary and Court Processes|Courts>Jurisdiction>Civil proceedings;Criminal proceedings
Family Justice System|Institutions>Family courts>Dispute resolution`);
book(12,"Legal Studies","syllabus",`Judiciary|Court structure>Constitutional role>Judicial independence
Alternative Dispute Resolution in India|Disputes>Mechanisms>Mediation;Arbitration
Business Laws|Private law>Obligations>Contracts;Torts|Property>Ownership>Intellectual property
General Laws|Legal entities>Classification>Legal personality|Sustainability>Environmental principles>Responsibility
Human Rights|Protection>Institutions>Complaint mechanisms
International Law|Sources>Agreements>Treaties
Legal Profession in India|Profession>Standards>Ethics
Legal Services|Access to justice>Support>Legal aid`);
book(11,"Knowledge Tradition - Practices India","syllabus",`Astronomy in India|Sky observation>Historical methods>Calendars
Chemistry in India|Material culture>Craft history>Metallurgy
Indian Literature|Genres>Oral traditions>Epic
Indian Philosophical Systems|Schools of thought>Knowledge>Reasoning
Environmental Conservation|Traditional practices>Community resources>Stewardship
Ayurveda in Historical Context|Cultural history>Classical texts>Traditional knowledge
Medical Traditions in Ancient India|History of ideas>Transmission>Texts;Institutions
Mathematics in India|Number systems>Notation>Place value
Theatre and Drama in India|Performance>Stagecraft>Expression`);
book(12,"Knowledge Tradition - Practices India","syllabus",`Agriculture|Historical practices>Farming systems>Water management
Architecture|Built heritage>Design>Regional styles
Dance|Performing arts>Movement>Expression
Education Systems and Practices|Institutions>Learning traditions>Transmission
Individual and Social Ethics|Values>Social duties>Responsibility
Martial Arts Traditions|Cultural history>Regional traditions>Discipline
Language and Grammar|Linguistic traditions>Classification>Phonetics
Other Technologies|Craft heritage>Innovation>Materials`);
book(12,"General Studies","syllabus",`Science and Society|Nature of science>Collaboration>Evidence
Contemporary Problems of Indian Society|Public services>Access>Equity
Career Pathways|Planning>Internships>Goal setting
Social Responsibility|Group work>Participation>Accountability
Human Rights|Universal declaration>Human dignity>Equality`);
book(9,"Physical Education & Well Being","syllabus",`Movement and fitness|Physical activity>Motor skills>Balance;Coordination
Games and teamwork|Group practice>Participation>Cooperation
Well-being|Daily habits>Personal development>Reflection`);
book(9,"Kaushal Vikas","syllabus",`Work with Life Forms|Local livelihoods>Environmental awareness>Resource use
Work with Machines and Materials|Design>Materials>Tools;Properties
Work in Human Services|Service projects>Community needs>Collaboration`);
book(9,"Vocational Education (Kaushal Vikas)","syllabus",`Work with Life Forms|Local occupations>Nature>Stewardship
Work with Machines and Materials|Project work>Design>Material selection
Work in Human Services|Community>Service learning>Team roles`);
book(10,"Work Experience","syllabus",`Social Empowerment through Work Education and Action|Community project>Needs assessment>Participation|Project journal>Reflection>Learning outcomes`);
book(11,"Fine Arts","syllabus",`Early Indian Art|Art history>Archaeological sources>Rock paintings;Harappan art
Indian Sculpture and Architecture|Religious art>Style>Iconography
Studio Practice|Composition>Still life>Form;Colour;Texture`);
book(12,"Fine Arts","syllabus",`Indian Miniature Painting|Regional styles>Rajasthani and Pahari schools>Composition
Court Painting|Mughal and Deccan traditions>Patronage>Portraiture
Modern Indian Art|Bengal School>Modernism>Visual identity`);
book(11,"Dance","syllabus",`History of Indian Dance|Traditions>Narrative sources>Epics
Classical Dance Forms|Movement vocabulary>Gesture>Mudra;Expression
Practical Performance|Rhythm>Footwork>Tempo`);
book(12,"Dance","syllabus",`Repertoire|Performance structure>Sequence>Choreography
Expression|Storytelling>Abhinaya>Bhava;Rasa
Rhythmic Patterns|Musical accompaniment>Cycles>Tala;Laya`);
book(9,"Painting","syllabus",`Visual Elements|Observation>Drawing>Line;Shape;Texture
Colour|Colour wheel>Mixing>Primary colours;Secondary colours
Practical Composition|Still life>Arrangement>Proportion;Balance`);
book(10,"Painting","syllabus",`Principles of Composition|Design>Organisation>Balance;Harmony;Contrast
Indian Art|Appreciation>Style>Form;Medium
Studio Work|Painting>Light and shade>Tone;Depth`);
book(11,"NCC","syllabus",`National Cadet Corps|Organisation>Objectives>Discipline;Service
National Integration|Community>Shared values>Unity in diversity
Leadership|Group activities>Responsibility>Teamwork
Social Service|Community projects>Participation>Civic responsibility`);
book(12,"NCC","syllabus",`Leadership and Personality Development|Communication>Group decisions>Accountability
Community Development|Social responsibility>Volunteering>Public awareness
Disaster Management|Community preparedness>Coordination>Resilience
Health and Hygiene|Well-being>Personal habits>Cleanliness`);
book(9,"Art Education","syllabus",`Visual Arts|Observation>Drawing>Colour;Form
Music|Listening>Melody>Pitch
Theatre|Improvisation>Expression>Gesture
Dance and Movement|Movement patterns>Group performance>Rhythm`);
book(10,"Art Education","syllabus",`Visual Arts|Composition>Design>Contrast;Balance
Performing Arts|Music>Ensemble>Rhythm|Dance>Expression>Gesture|Theatre>Performance>Stage space`);
book(9,"National Cadet Corps (NCC)","syllabus",`The NCC|Organisation>Purpose>Service
National Integration|Civic identity>Diversity>Unity
Civil Affairs|Community>Public service>Responsibility
Adventure Training|Group participation>Team roles>Confidence`);
book(10,"National Cadet Corps (NCC)","syllabus",`National Integration|Citizenship>Community values>Social cohesion
Personality Development|Communication>Group interaction>Leadership
Social Service|Community initiatives>Participation>Volunteering`);
book(10,"Health and Physical Education","syllabus",`Physical Fitness|Movement>Fitness components>Strength;Endurance
Games and Sports|Team games>Cooperation>Fair play
Health and Well-being|Wellness>Daily choices>Physical activity;Rest`);
book(11,"Health and Physical Education","syllabus",`Physical Activity|Fitness>Personal goals>Endurance;Flexibility
Sports Participation|Group games>Teamwork>Sportsmanship
Mental Well-being|Emotional health>Reflection>Self-awareness`);
book(12,"Health and Physical Education","syllabus",`Fitness Assessment|Progress tracking>Personal goals>Consistency
Sports and Games|Team participation>Responsibilities>Leadership
Holistic Health|Wellness planning>Daily balance>Activity;Rest`);
book(11,"Work Experience","syllabus",`Community Service|Local context>Identifying needs>Participation
Project Planning|Team roles>Resources>Scheduling
Reflection|Activity record>Self-assessment>Responsibility`);
book(12,"Work Experience","syllabus",`Service Projects|Community priorities>Project design>Social responsibility
Local Arts and Culture|Cultural heritage>Community work>Preservation
Evaluation|Reporting>Learning outcomes>Reflection`);
book(11,"General Studies","syllabus",`Science and Technology|Emerging technologies>Social applications>Innovation
Socio-economic Structure|Social protection>Public initiatives>Equity
Nation Building|National integration>Education>Citizenship
Global Understanding|Conflict resolution>Cooperation>Dialogue`);
book(9,"Hindi","syllabus",`अपठित बोध|गद्यांश>अर्थ ग्रहण>मुख्य विचार|काव्यांश>भावार्थ>बिंब
व्यावहारिक व्याकरण|शब्द रचना>शब्दांश>उपसर्ग;प्रत्यय
पाठ्यपुस्तक|गद्य>कहानी>चरित्र चित्रण|काव्य>कविता>भाव
रचनात्मक लेखन|अनुच्छेद>विचार क्रम>संगति|पत्र>संबोधन>प्रारूप`);
book(10,"Hindi Course-A","syllabus",`अपठित बोध|गद्यांश>विश्लेषण>निष्कर्ष|काव्यांश>भावार्थ>प्रतीक
व्याकरण|वाक्य>रचना>वाक्य भेद|वाच्य>परिवर्तन>कर्तृवाच्य;कर्मवाच्य|अलंकार>अर्थालंकार>उपमा;रूपक;मानवीकरण
क्षितिज भाग 2|काव्य>काव्य भाषा>भाव|गद्य>कथ्य>चरित्र
कृतिका भाग 2|पूरक पाठ>प्रसंग>विचार
रचनात्मक लेखन|पत्र>औपचारिक भाषा>प्रारूप|अनुच्छेद>विषय विस्तार>क्रम`);
book(10,"Hindi Course-B","syllabus",`अपठित बोध|गद्यांश>अर्थ ग्रहण>निष्कर्ष
व्याकरण|पदबंध>वाक्य संरचना>पद समूह|समास>विग्रह>समस्त पद|मुहावरे>प्रयोग>अर्थ
स्पर्श भाग 2|गद्य>कथानक>प्रसंग|पद्य>भावार्थ>शब्द चयन
संचयन भाग 2|पूरक अध्ययन>कथा>चरित्र
लेखन|सूचना>संक्षिप्त लेखन>प्रारूप|विज्ञापन>संदेश>लक्षित पाठक`);
book(11,"Hindi Core","syllabus",`अपठित बोध|गद्यांश>व्याख्या>मुख्य विचार|काव्यांश>भाव>प्रतीक
अभिव्यक्ति और माध्यम|जनसंचार>माध्यम>समाचार|रचनात्मक लेखन>अनुभव>वर्णन
आरोह भाग 1|गद्य>कथानक>चरित्र|काव्य>शिल्प>बिंब
वितान भाग 1|पूरक पाठ>प्रसंग>सामाजिक संदर्भ`);
book(12,"Hindi Core","syllabus",`अपठित बोध|गद्य>विश्लेषण>तर्क|काव्य>अर्थ>व्यंजना
अभिव्यक्ति और माध्यम|पत्रकारिता>समाचार लेखन>संरचना|विशेष लेखन>विषय चयन>शब्दावली
आरोह भाग 2|काव्य>प्रतीक>भावार्थ|गद्य>भाषा शैली>कथ्य
वितान भाग 2|पूरक पाठ>जीवन अनुभव>दृष्टिकोण`);
book(11,"Hindi Elective","syllabus",`अपठित बोध|गद्यांश>अर्थ>निष्कर्ष|काव्यांश>भाव>शिल्प
अंतरा भाग 1|कविता>काव्य भाषा>बिंब|गद्य>विधा>कथानक
अंतराल भाग 1|पूरक पाठ>चरित्र>दृष्टिकोण
लेखन|रचनात्मक अभिव्यक्ति>विचार क्रम>संगति`);
book(12,"Hindi Elective","syllabus",`अपठित बोध|साहित्यिक पाठ>व्याख्या>प्रसंग
अंतरा भाग 2|काव्य>शिल्प>प्रतीक|गद्य>विश्लेषण>शैली
अंतराल भाग 2|पूरक साहित्य>कथ्य>संवेदना
अभिव्यक्ति और माध्यम|सृजनात्मक लेखन>विधा>संवाद`);
book(9,"Sanskrit","syllabus",`अपठितावबोधनम्|Reading>Unseen passage>Context clues
रचनात्मककार्यम्|Writing>Letter>Forms of address
अनुप्रयुक्तव्याकरणम्|Grammar>Word formation>Declension;Conjugation
पठितावबोधनम्|Literature>Prose and verse>Meaning`);
book(10,"Sanskrit","syllabus",`अपठितावबोधनम्|Comprehension>Unseen prose>Inference
रचनात्मककार्यम्|Composition>Picture description>Sentence formation
अनुप्रयुक्तव्याकरणम्|Sandhi>Sound changes>Vowels;Consonants|Samasa>Compound analysis>Constituent words
पठितावबोधनम्|Prescribed prose>Context>Vocabulary|Verse>Word order>Anvaya`);
book(10,"Sanskrit Communicative","syllabus",`अपठितावबोधनम्|Reading>Unseen passages>Meaning in context
रचनात्मककार्यम्|Communication>Dialogue>Question forms
व्याकरणम्|Applied grammar>Sentence structure>Agreement
पठितावबोधनम्|Prescribed reading>Interpretation>Sequence`);
book(11,"Sanskrit Core","syllabus",`अपठितावबोधनम्|Prose>Reading comprehension>Main idea
रचनात्मककार्यम्|Writing>Letter composition>Register
व्याकरणम्|Word forms>Declension>Case and number
साहित्य अध्ययनम्|Literature>Verse interpretation>Word order`);
book(12,"Sanskrit Core","syllabus",`अपठितावबोधनम्|Reading>Unseen text>Inference
रचनात्मककार्यम्|Composition>Connected prose>Cohesion
व्याकरणम्|Derivation>Suffixes>Pratyaya
साहित्य अध्ययनम्|Literary history>Authors>Genres`);
book(11,"Sanskrit Elective","syllabus",`अपठितावबोधनम्|Reading>Prose comprehension>Context
रचनात्मककार्यम्|Expression>Written response>Sentence structure
व्याकरणम्|Morphology>Word formation>Suffixes
साहित्यम्|Literary study>Poetry>Interpretation`);
book(12,"Sanskrit Elective","syllabus",`अपठितावबोधनम्|Comprehension>Passage analysis>Inference
रचनात्मककार्यम्|Writing>Composition>Coherence
व्याकरणम्|Derivation>Feminine suffixes>टाप्;ङीप्
साहित्यम्|Literary traditions>Genre>Prose;Drama;Verse`);
book(11,"Business Administration","syllabus",`Introduction to Business Operations|Operations>Input and output>Value creation
Business Environment|External forces>Economic conditions>Competition
Products and Services|Offerings>Comparison>Tangibility
Types of Organisation|Ownership>Business structure>Liability
Partnership and Joint Stock Company Formation|Formation>Ownership documents>Partnership deed;Incorporation
Business Correspondence|Letters>Format>Salutation;Subject line
Functional Areas of Management|Coordination>Departments>Finance;Marketing
Organisational Behaviour|People at work>Group interaction>Motivation`);
book(11,"Shorthand Hindi","syllabus",`आशुलिपि का परिचय|लिपि>संक्षिप्त लेखन>संकेत
व्यंजन रेखाएँ|रेखा मिलान>आकार>दिशा
स्वर|स्वर संकेत>ध्वनि>स्थान
वृत्त और लूप|चिह्न>रेखा संयोजन>आकार
शब्द संकेत|संक्षेप>प्रचलित शब्द>पठन
श्रुतलेख और अनुवाद|अभ्यास>लिप्यंतरण>शुद्धता`);
book(12,"Shorthand Hindi","syllabus",`उपसर्ग एवं प्रत्यय|शब्द रचना>संकेत>संक्षेप
संक्षिप्त संकेत|शब्द समूह>प्रयोग>संख्या
सामान्य पदनाम|कार्यालय>प्रशासनिक शब्दावली>पद
अनुच्छेद लेखन|श्रुतलेख>लिप्यंतरण>गति;शुद्धता
व्यावसायिक पत्र|पत्राचार>प्रारूप>संबोधन`);
book(9,"Urdu","syllabus",`مطالعہ|نثر>عبارت>مرکزی خیال|نظم>شعر>مفہوم
تحریر|اعلان>ضروری معلومات>اختصار|انٹرویو>سوالات>ترتیب
ادب|سبق>کردار>مکالمہ`);
book(10,"Urdu Course A","syllabus",`پڑھنے کی مہارت|غیر درسی عبارت>تفہیم>مرکزی خیال|درسی عبارت>سیاق>معنی
تحریری مہارت|مضمون>خیالات کی ترتیب>ربط|خط>خطاب>اسلوب
درسی ادب|نثر>سبق>کردار|شاعری>اشعار>تشریح`);
book(10,"Urdu Course B","syllabus",`مطالعہ اور تفہیم|عبارت>سوال جواب>مفہوم
تحریری مہارت|مضمون نویسی>موضوع>ترتیب|خط نویسی>مخاطب>زبان
درسی کتاب|کہانی>کردار>واقعہ|نظم>خیال>تشریح`);
book(9,"Arabic","syllabus",`القراءة|Unseen text>Sentence meaning>Vocabulary
الكتابة|Paragraph writing>Connected sentences>Word order
Grammar|Gender and number>Noun forms>Singular;Dual;Plural`);
book(10,"Arabic","syllabus",`Reading|Passage comprehension>Short responses>Context
Writing|Letters>Forms of address>Register
Grammar|Nominal sentences>المبتدأ والخبر>Subject;Predicate|Pronouns>Reference>Agreement`);
book(9,"German","syllabus",`Communication|Everyday dialogue>Asking for details>Question words
Listening|Announcements>Essential information>Time;Place
Writing|Personal messages>Sentence order>Finite verb`);
book(10,"German","syllabus",`Everyday communication|Transport and travel>Handling problems>Requests
Reading|Informational text>Identifying details>Purpose
Writing|Correspondence>Connected clauses>Conjunctions`);
book(9,"Russian","syllabus",`Reading comprehension|Unseen passage>Locating information>Key words
Composition|Short essay>Organisation>Paragraph
Grammar|Noun forms>Gender>Agreement`);
book(10,"Russian","syllabus",`Reading|Passage interpretation>Context>Meaning
Written expression|Composition>Sequence>Linking words
Grammar|Verb forms>Tense>Aspect`);
book(11,"Russian","syllabus",`Applied grammar|Inflection>Cases>Grammatical role
Reading comprehension|Prescribed lessons>Interpretation>Vocabulary
Translation|Sentence structure>Equivalence>Word order`);
book(9,"Persian","syllabus",`Reading|Short passage>Meaning>Context
Writing|Sentence formation>Structure>Word order
Translation|Vocabulary>Matching meanings>Equivalence`);
book(11,"Persian","syllabus",`Reading comprehension|Unseen prose>Interpretation>Context
Writing skills|Composition>Ideas>Coherence
Applied grammar and translation|Sentence patterns>Comparison>Word order
Literature|Poetry>Interpretation>Imagery`);
book(11,"Japanese","syllabus",`Guided writing|すきなスポーツ>Preferences>Opinion|しゅうがくりょこう>Poster design>Travel information
Conversation|Dialogue completion>Giving and receiving>あげます;もらいます;くれます
Grammar|Lessons 21–24>Reported speech>と思います;と言います|Lessons 25–28>Conditions>たら`);
book(9,"Sherpa","syllabus",`Reading|Comprehension>Passage meaning>Context
Writing|Composition>Organisation>Sequence
Grammar|Sentence structure>Word forms>Usage
Literature|Prescribed text>Interpretation>Theme`);
book(10,"Tibetan","syllabus",`Reading comprehension|Stories and biographies>Seen and unseen passages>Sequence
Writing|Composition>Connected ideas>Paragraph
Literature|Prescribed texts>Meaning>Theme`);
book(12,"Tibetan","syllabus",`Grammar|Word structure>Letter positions>Prefix;Suffix|Verbs>Time>Tense
Reading comprehension|Biographical passages>Key events>Chronology
Writing|Correspondence>Report writing>Formal register|Essay>Prose structure>Coherence
Literature|Birds and monkeys>Story interpretation>Moral`);
book(9,"Thai","syllabus",`Comprehension|Unseen passage>Vocabulary search>Context
Creative writing|Short story>Writing cues>Plot
Grammar|Sentence building>Word choice>Meaning`);
book(10,"Thai","syllabus",`Reading|Passages>Interpretation>Vocabulary
Creative writing|Letter writing>Audience>Formal and informal register|Poetry>Sound>Rhythm
Culture and literature|Literary texts>Context>Cultural references`);
book(10,"Spanish","syllabus",`Reading|Texts>Context>Vocabulary
Writing|Everyday communication>Messages>Register
Culture and literature|Spanish authors>Cervantes>Don Quixote|Poetry>García Lorca>Imagery`);
book(12,"Spanish","syllabus",`Reading comprehension|Extended text>Viewpoint>Inference
Written expression|Composition>Argument>Connectors
Hispanic culture|Spanish-speaking countries>Regional contexts>Cultural diversity`);
book(11,"Telugu Telangana","syllabus",`పద్యభాగం|మిత్రధర్మం>భావం>స్నేహం|శతకసుధ>పద్య భావం>నీతి
గద్యభాగం|బతుకమ్మ పండుగ>సంస్కృతి>సంప్రదాయం
ఉపవాచకం|గొల్ల రామవ్వ>కథ>పాత్ర చిత్రణ
వ్యాకరణం|సంధులు>సంస్కృత సంధులు>గుణసంధి|అలంకారాలు>పోలిక>ఉపమ`);
book(12,"Telugu Telangana","syllabus",`పద్యభాగం|కృష్ణరాయబారం>పద్య భావం>శాంతి|భగీరథ ప్రయత్నం>వ్యక్తిత్వం>పట్టుదల
గద్యభాగం|పాఠ్య విశ్లేషణ>రచన>శైలి
వ్యాకరణం|భాషా ప్రయోగం>పద నిర్మాణం>అర్థం`);
book(10,"Carnatic Music (Vocal)","syllabus",`Raga classification|Melakarta>Scale organisation>Parent raga
Prescribed ragas|Sriranjani and Bhairavi>Melodic identity>Characteristic phrases
Compositions|Kriti and varnam>Sections>Pallavi;Anupallavi`);
book(10,"Carnatic Music (Melodic Instruments)","syllabus",`Raga lakshana|Abhogi and Hindolam>Note patterns>Ascent;Descent
Notation|Written music>Pitch and duration>Swara;Tala
Performance|Instrumental phrasing>Melody>Intonation`);
book(10,"Carnatic Music (Percussion Instruments)","syllabus",`Instrument structure|Components>Sound production>Resonance
Sapta tala alankaras|Rhythm>Three speeds>Laya
Performance|Accompaniment>Beat placement>Cycle`);
book(10,"Hindustani Music (Vocal)","syllabus",`Melodic vocabulary|Expansion>Improvisation>Aalap;Taan
Ornamentation|Pitch movement>Grace notes>Meend;Kan
Vocal performance|Raga presentation>Expression>Intonation`);
book(10,"Hindustani Music (Melodic Instruments)","syllabus",`Melodic development|Aalap>Raga structure>Phrase
Ornamentation|Instrumental technique>Pitch movement>Meend;Kan
Practical presentation|Melody and rhythm>Improvisation>Taan`);
book(10,"Hindustani Music (Percussion Instruments)","syllabus",`Compositions|Rhythmic endings>Repetition>Chakradar;Paran
Percussion history|Instrument traditions>Classification>Tripushkar
Delhi Gharana|Playing style>Repertoire>Bol`);
book(11,"Carnatic Vocal","syllabus",`Music history|Treatises>Natya Shastra>Music theory
Composers|Contributions>Repertoire>Musical form
Vocal practice|Raga>Pitch organisation>Swara`);
book(11,"Carnatic Melodic","syllabus",`Theory of Indian Music|Treatises>Chaturdandi Prakasika>Classification
Instrumental repertoire|Melodic phrases>Raga lakshana>Swara
Practical music|Accompaniment>Tala>Pulse`);
book(11,"Carnatic Percussion","syllabus",`Rhythmic theory|Natya Shastra>Percussion>Laya
Instrument study|Components>Sound>Timbre
Practical rhythm|Cycles>Tala>Beat groupings`);
book(12,"Carnatic Vocal","syllabus",`Musicological texts|Brihaddesi>Historical context>Raga
Composers|Swati Tirunal>Compositions>Style
Practical ragas|Todi and Nata>Melodic phrases>Intonation`);
book(12,"Carnatic Melodic","syllabus",`Music theory|Musical treatises>Historical development>Notation
Composers|Annamacharya>Compositions>Repertoire
Instrumental practice|Purvikalyani>Raga identity>Characteristic phrases`);
book(12,"Carnatic Percussion","syllabus",`Historical texts|Sangita Ratnakara>Percussion>Laya
Musicians|Performance traditions>Contributions>Style
Practical composition|Rhythmic design>Cadences>Mohra;Korvai`);
book(11,"Hindustani Vocal","syllabus",`Sound and pitch|Musical sound>Nada>Shruti;Swara
Raga foundations|Classification>Scale>Thaat;Jati
Rhythm|Temporal organisation>Beat cycle>Laya;Tala`);
book(11,"Hindustani Melodic","syllabus",`Pitch organisation|Saptak>Intervals>Shruti;Swara
Raga classification|Scales>Note selection>Thaat;Jati
Playing practice|Rhythm>Timing>Laya;Tala`);
book(11,"Hindustani Percussion","syllabus",`Rhythmic vocabulary|Tala structure>Beat grouping>Matra;Vibhag
Instrument study|Sound production>Stroke>Bol
Performance|Tempo>Rhythmic variation>Layakari`);
book(12,"Hindustani Vocal","syllabus",`Ornamentation|Voice technique>Pitch movement>Gamak
Raga time theory|Historical development>Performance time>Samay
Music literature|Sangeet Ratnakar>History>Music theory`);
book(12,"Hindustani Melodic","syllabus",`Ornamentation|Playing technique>Melodic embellishment>Meend;Kan;Gamak
Raga time theory|Classification>Performance time>Samay
Improvisation|Melodic development>Raga structure>Alap;Tana`);
book(12,"Hindustani Percussion","syllabus",`Uthan|Opening composition>Rhythmic design>Bol
Comparative tala study|Chautala and Ektala>Grouping>Vibhag|Jhaptala and Sultala>Comparison>Matra
Layakari|Tempo relationships>Subdivisions>Ratio`);
book(9,"Carnatic Music (Vocal)","archive_Carnatic_Vocal",`2025–26 · Carnatic music history|Composers>Contributions>Purandara Dasa;Tyagaraja
2025–26 · Vocal theory|Pitch>Sound>Nada;Shruti|Melodic structure>Raga>Swara`);
book(9,"Carnatic Music (Melodic Instruments)","archive_Carnatic_Melodic",`2025–26 · Music history|Composers>Musical heritage>Tyagaraja;Muthuswamy Dikshitar
2025–26 · Instrumental music|Pitch>Note relationships>Swara;Shruti`);
book(9,"Carnatic Music (Percussion Instruments)","archive_Carnatic_Percussion",`2025–26 · Rhythmic vocabulary|Time cycle>Tala>Avartana|Tempo>Laya>Speed
2025–26 · Entry points|Graha>Placement>Sama;Atita;Anagata`);
book(9,"Hindustani Music (Vocal)","archive_Hindustani_Music_Vocal",`2025–26 · Foundations of sound|Dhwani>Musical sound>Nada
2025–26 · Pitch|Swar>Pitch relationships>Shruti`);
book(9,"Hindustani Music (Melodic Instruments)","archive_Hindustani_Music_Melodic",`2025–26 · Musical sound|Instrumental tone>Dhwani>Nada
2025–26 · Notes|Swar>Pitch intervals>Shruti`);
book(9,"Hindustani Music (Percussion Instruments)","archive_Hindustani_Music_Percussion",`2025–26 · Rhythmic cycles|Tala>Cycle markers>Sam;Tali;Khali|Compositions>Rhythmic patterns>Theka;Kayada;Tihai
2025–26 · Instrument structure|Percussion>Components>Sound production`);
book(9,"Marathi","syllabus",`अक्षरभारती · गद्य|भाषण>आशय>मुख्य विचार|आत्मकथा>अनुभव>निवेदन
अक्षरभारती · पद्य|संतवाणी>भावार्थ>भक्ती|कविता>काव्यभाषा>प्रतिमा
व्याकरण|शब्दांच्या जाती>वर्गीकरण>नाम;क्रियापद|वाक्य>प्रकार>प्रश्नार्थी वाक्य
लेखन|निबंध>विचार मांडणी>परिच्छेद|पत्रलेखन>मायना>औपचारिक भाषा`);
book(10,"Marathi","syllabus",`वाचन आणि आकलन|उतारा>अर्थग्रहण>मुख्य आशय
साहित्य|गद्य>व्यक्तिचित्रण>शैली|पद्य>रसग्रहण>भावार्थ
व्याकरण|भाषा वापर>वाक्यरचना>शब्दप्रकार
लेखन|पत्रलेखन>विषय>मांडणी|निबंध>विस्तार>विचारक्रम`);
book(9,"Punjabi","syllabus",`ਸਾਹਿਤ ਮਾਲਾ 9|ਕਾਵਿ ਰਚਨਾ>ਭਾਵ ਅਰਥ>ਕੇਂਦਰੀ ਭਾਵ|ਵਾਰਤਕ>ਪਾਠ ਵਿਸ਼ਲੇਸ਼ਣ>ਮੁੱਖ ਵਿਚਾਰ
ਵੰਨਗੀ 9|ਕਹਾਣੀ>ਘਟਨਾ ਕ੍ਰਮ>ਪਾਤਰ|ਇਕਾਂਗੀ>ਸੰਵਾਦ>ਮੰਚ
ਲਿਖਣ ਕਲਾ|ਚਿੱਠੀ>ਰੂਪ>ਸੰਬੋਧਨ`);
book(10,"Punjabi","syllabus",`ਪੜ੍ਹਨ ਕੌਸ਼ਲ|ਅਣਡਿੱਠਾ ਪੈਰਾ>ਸਮਝ>ਮੁੱਖ ਵਿਚਾਰ
ਵਿਆਕਰਨ|ਵਾਕ ਬਣਤਰ>ਸ਼ਬਦ ਵਰਤੋਂ>ਅਰਥ
ਸਾਹਿਤ|ਕਵਿਤਾ>ਭਾਵ ਅਰਥ>ਬਿੰਬ|ਕਹਾਣੀ>ਪਾਤਰ>ਸੁਭਾਅ
ਲਿਖਣ ਕਲਾ|ਲੇਖ>ਵਿਚਾਰਾਂ ਦੀ ਤਰਤੀਬ>ਪੈਰਾ`);
book(11,"Punjabi","syllabus",`ਲਾਜ਼ਮੀ ਪੰਜਾਬੀ 11|ਕਵਿਤਾ>ਵਿਆਖਿਆ>ਕੇਂਦਰੀ ਭਾਵ|ਵਾਰਤਕ>ਪਾਠ>ਵਿਚਾਰ
ਪੰਜਾਬੀ ਲੋਕ ਸਾਹਿਤ|ਲੋਕ ਗੀਤ>ਵਿਆਹ ਦੇ ਗੀਤ>ਸੁਹਾਗ;ਘੋੜੀਆਂ|ਲੋਕ ਕਥਾਵਾਂ>ਪਾਤਰ>ਸਿੱਖਿਆ
ਭਾਸ਼ਾ|ਸ਼ਬਦਾਵਲੀ>ਵਰਤੋਂ>ਅਰਥ`);
book(12,"Punjabi","syllabus",`ਲਾਜ਼ਮੀ ਪੰਜਾਬੀ 12|ਕਵਿਤਾ>ਭਾਵ ਅਰਥ>ਵਿਆਖਿਆ|ਕਹਾਣੀ>ਕਥਾਨਕ>ਪਾਤਰ
ਪੰਜਾਬੀ ਸੱਭਿਆਚਾਰ|ਜਾਣ ਪਛਾਣ>ਸਮਾਜ>ਪਰੰਪਰਾ
ਵਿਆਕਰਨ|ਸ਼ਬਦ ਵਰਤੋਂ>ਵਾਕ ਬਣਤਰ>ਸ਼ੁੱਧਤਾ`);
book(12,"Biotechnology","syllabus",`Protein structure and engineering|Protein structure>Levels of organisation>Primary structure;Secondary structure
Genomics and proteomics|Fields of study>Biological information>Genome;Proteome
Biotechnology applications|Responsible use>Societal implications>Ethics;Oversight`);

for (const {grade,subject="Mathematics",title,url,sections} of [...mathTextbooks,...otherTextbooks]) {
  const chapter = outlines.get(grade+"/"+subject).find(ch => ch.name === title);
  if (!chapter) throw new Error("Unmatched NCERT chapter "+title);
  chapter.sourceUrl = url;
  chapter.sections = sections;
}
