// Related practice only. Keep AP chapter names, URLs and publication scopes unchanged.
const related={
  6:{
    'The World of Science':'The Wonderful World of Science',
    'Mindful Eating':'Mindful Eating: A Path to a Healthy Body',
    'Temperature and Its Measurement':'Temperature and its Measurement',
    'Water and Its States':'A Journey through States of Water',
    'Methods of Separation of Substances':'Methods of Separation in Everyday Life',
    'Living Creatures and Their Characteristics':'Living Creatures: Exploring their Characteristics',
    'Introduction to Social Science':'Introduction – Why Social Science?',
    'Locating Places on Earth':'Locating Places on the Earth'
  },
  7:{
    'Expressions Using Letter-Numbers':'Expressions using Letter-Numbers',
    'The Wonderful World of Science':'The Ever-Evolving World of Science',
    'Acids, Bases and Salts':'Exploring Substances: Acidic, Basic, and Neutral',
    'Electric Circuits and Their Components':'Electricity: Circuits and their Components',
    'Metals and Non-metals':'The World of Metals and Non-metals',
    'Changes Around Us':'Changes Around Us: Physical and Chemical',
    Adolescence:'Adolescence: A Stage of Growth and Change',
    Heat:'Heat Transfer in Nature',
    'Shadows and Reflections':'Light: Shadows and Reflections',
    'Earth, Moon and the Sun':'Earth, Moon, and the Sun',
    'The State, the Government and You':'The State, the Government, and You',
    'Infrastructure and India’s Development':'Infrastructure: Engine of India’s Development'
  },
  8:{
    'Square and Cube':'A Square and A Cube',
    'We Distribute Yet Things Multiply':'We Distribute, Yet Things Multiply',
    'Proportional Reasoning I':'Proportional Reasoning-1',
    'Proportional Reasoning II':'Proportional Reasoning-2',
    'Tales of Dots and Lines':'Tales by Dots and Lines',
    'The Invisible Living World':'The Invisible Living World: Beyond Our Naked Eye',
    Health:'Health: The Ultimate Treasure',
    'Nature’s Harmony':'How Nature Works in Harmony',
    'Understanding Population Trends':'Dynamics of Population',
    'Urban Development in India':'India’s Urban Landscape',
    'Our World':'World Geography: Some Glimpses',
    'India’s Journey Towards Independence':'India’s Long Road to Independence',
    'Architectural Wonders of India':'A Journey Through Indian Architecture',
    'Cultural Currents':'Cultural Currents: 13th to 17th Centuries',
    'Exploring the World of Science':'Exploring the Investigative World of Science',
    'Types of Forces':'Exploring Forces',
    'Pressure and Its Effects':'Pressure, Winds, Storms, and Cyclones',
    Solutions:'The Amazing World of Solutes, Solvents, and Solutions',
    'Effects of Electric Current':'Electricity: Magnetic and Heating Effects',
    'Nature of Matter':'Nature of Matter: Elements, Compounds, and Mixtures',
    'Mirrors and Lenses':'Light: Mirrors and Lenses',
    'Keeping Time with the Sun and Moon':'Keeping Time with the Skies',
    'The Parliamentary System':'The Parliamentary System: Legislature and Executive',
    'Understanding the Judicial System':'The Role of the Judiciary in Our Society',
    'Rights and Duties of Citizens':'Citizenship: Rights and Duties'
  },
  9:{
    'Number Systems':'Number System',
    'Surface Areas and Volumes':'Surface Area and Volume',
    'The Fundamental Unit of Life':'Cell: The Building Block of Life',
    Tissues:'Tissues in Action',
    'Is Matter Around Us Pure?':'Exploring Mixtures and their Separation',
    'Atoms and Molecules':'Atomic Foundations of Matter',
    'Work and Energy':'Work, Energy and Simple Machines',
    'Structure of the Atom':'Journey Inside the Atom',
    Sound:'Sound Waves: Characteristics and Applications',
    'Electoral Politics':'Elections',
    Climate:'Atmosphere and Climate'
  },
  10:{
    'How Do Organisms Reproduce?':'How do Organisms Reproduce?',
    'Carbon and Its Compounds':'Carbon and its Compounds',
    Light:'Light – Reflection and Refraction'
  }
}
export function relatedName(grade,name){return related[grade]?.[name]??name}
