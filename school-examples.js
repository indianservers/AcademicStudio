// Original short teaching cases. Match the selected focus, never a different board's scope.
const cases = [
 [/family|living together/i,'Two adults and two children share a home. How can everyone help with dinner?','One person can cook, another can wash vegetables and the children can set and clear the table. Work can be shared according to ability.','Does earning money determine who can help?','No. Unpaid work also supports a household.'],
 [/plant|green world|nature trail/i,'How would you spot a leaf with parallel veins?','Look for veins running alongside one another along the blade, as in grass.','What would you draw for a leaf with net-like veins?','Show one main vein with smaller branches forming a network.'],
 [/animals|habitats/i,'What helps a duck move through water?','Its webbed feet push water back as it swims.','How are a duck’s feet different from a hen’s?','A hen has separate toes that help it scratch the ground.'],
 [/water|river/i,'Where does a puddle go on a sunny afternoon?','Water changes into vapour and mixes with the air.','Why might a shaded puddle last longer?','Less direct sunlight can slow evaporation.'],
 [/food|eating|health/i,'A plate contains only rice. What could make it more varied?','Add dal and vegetables. Dal adds protein and vegetables add fibre and vitamins.','Why compare two lunches?','Different foods provide different nutrients. Comparing them helps identify missing food groups.'],
 [/sense organ|our body/i,'How could you recognise a bell with your eyes closed?','The ear detects the sound and the brain interprets it.','What clue could help identify a flower without touching it?','A distinctive scent can be recognised using the nose.'],
 [/transport|travel|journey/i,'A village road ends at a wide river without a bridge. What transport could connect the banks?','A ferry can carry passengers across water.','How might a new bridge change the trip?','A bus could cross directly without passengers switching to a boat.'],
 [/communicat/i,'Which reaches a distant friend sooner, a posted letter or a phone call?','Usually a call, because the message travels electronically.','Why might someone still choose a letter?','It can be kept and read again without a phone.'],
 [/clothes|things are made/i,'How can cotton become a shirt?','Fibres are spun into yarn, yarn becomes fabric, and the fabric is cut and stitched.','Where would weaving fit?','It turns yarn into cloth before cutting.'],
 [/sky|earth and space|sun and moon/i,'Why does the Moon look bright?','It reflects sunlight towards us.','How does this differ from the Sun?','The Sun gives off its own light.'],
 [/waste|shared home|climate change/i,'Why reuse a bottle instead of discarding one every day?','Reusing reduces the number of bottles that become waste.','How many single-use bottles could be avoided over five school days?','Five if one disposable bottle would otherwise be used each day.'],
 [/visual arts/i,'How can a drawing show a ball in front of a box?','Draw the ball covering part of the outline of the box.','What is this technique called?','Overlap gives a clue about which object is nearer.'],
 [/music|dance|little steps/i,'Clap once per beat for two groups of four beats. How many claps?','Eight. The four-beat pattern repeats twice.','How could you mark the start of each group?','Make beats one and five louder.'],
 [/theatre|integrating all art/i,'How can an actor show surprise without words?','Widen the eyes, pause and raise the eyebrows.','Which sound could cue this reaction?','An unexpected knock can cue the change of expression.'],
 [/throwing|kicking|strike the|traditional games/i,'Two teams get five attempts each. One hits a target three times and one twice. How do you compare fairly?','Use the same target and distance. The first team has one more hit.','Why give both teams the same number of attempts?','Each team should have an equal chance to score.'],
 [/yoga/i,'How could you describe a balanced pose from a picture?','Identify the points touching the ground and the position of the body above them.','Why use two views?','A side view can show a forward lean hidden in a front view.'],
 [/polynomial/i,'Evaluate x² + 2x at x = 3.','Substitute 3 to obtain 9 + 6 = 15.','What is the degree?','Two, the highest power of x.'],
 [/quadratic equation/i,'Solve x² − 5x + 6 = 0.','Factor as (x − 2)(x − 3) = 0, giving 2 or 3.','Check the larger root.','9 − 15 + 6 = 0.'],
 [/pair of linear/i,'Solve x + y = 9 and x − y = 3.','Adding gives 2x = 12, so x = 6 and y = 3.','How can you check both answers?','6 + 3 = 9 and 6 − 3 = 3.'],
 [/symmetr|reflection/i,'How many mirror lines does a square have?','Four. Two diagonals and two lines through opposite side midpoints.','Which of these also work on a non-square rectangle?','Only the two midpoint lines.'],
 [/rotation|angles as turns/i,'How many degrees in a quarter turn?','360° divided by 4 gives 90°.','What angle is three quarter turns?','3 × 90° = 270°.'],
 [/direction|maps and locations/i,'On a map with north at the top, which way is east?','Right, a quarter turn clockwise from north.','What is opposite east?','West, shown on the left.'],
 [/motion/i,'A runner covers 120 m in 20 seconds. Find average speed.','120 divided by 20 gives 6 m/s.','Does this prove the speed stayed constant?','No. Many speed changes could give the same average.'],
 [/democrac|election/i,'Why hold elections at regular intervals?','Voters can review representatives and choose replacements.','Why is a secret ballot useful?','It helps protect voters from pressure about their choice.']
]

export function schoolExamples(c,title){
  if(/^(Telugu|English|Hindi|Urdu)$/.test(c.subject)){
    const words=title.match(/[\p{L}\p{M}]+/gu)||[]
    if(!words.length)return []
    const first=words[0]
    const frames={
      Telugu:['శీర్షికలో మొదటి పదం ఏది?','శీర్షికలో ఎన్ని పదాలు ఉన్నాయి?','ఈ శీర్షికతో ఒక ప్రశ్న రాయండి.','ఈ పాఠానికి “'+title+'” అనే పేరు ఎందుకు పెట్టారు?'],
      Hindi:['शीर्षक का पहला शब्द कौन सा है?','शीर्षक में कितने शब्द हैं?','शीर्षक को लेकर एक प्रश्न बनाइए।','इस पाठ का नाम “'+title+'” क्यों रखा गया है?'],
      Urdu:['عنوان کا پہلا لفظ کون سا ہے؟','عنوان میں کتنے الفاظ ہیں؟','عنوان کی مدد سے ایک سوال بنائیے۔','اس سبق کا نام “'+title+'” کیوں رکھا گیا؟'],
      English:['Which word opens the title?','Count the words in the title.','Turn the title into a question about the reading.','Why might the writer have chosen “'+title+'” as the title?']
    }
    const [q,count,ask,model]=frames[c.subject]
    if(+c.grade>3){
      const lessons={
        Telugu:['“'+title+'” పాఠాన్ని మీనా చదివింది. ఈ వాక్యంలో క్రియ ఏది?','చదివింది అనే పదం మీనా చేసిన పనిని తెలుపుతుంది.','“'+title+'” పాఠంలో ఒక ముఖ్యమైన వాక్యం ఎంచుకోండి. అది ఎందుకు ముఖ్యమో వివరించండి.','పాఠంలోని వాక్యానికి, ప్రధాన భావానికి మధ్య సంబంధం చూపాలి.'],
        Hindi:['मीना ने “'+title+'” पाठ पढ़ा। इस वाक्य में क्रिया पहचानिए।','पढ़ा क्रिया है। इससे मीना के काम का पता चलता है।','पाठ से एक ऐसा वाक्य चुनिए जो शीर्षक का अर्थ स्पष्ट करता हो।','चुने हुए वाक्य और शीर्षक का संबंध अपने शब्दों में बताना चाहिए।'],
        Urdu:['مریم نے ”'+title+'“ پڑھا۔ اس جملے میں فعل کون سا ہے؟','پڑھا فعل ہے کیونکہ اس سے مریم کے کام کا پتا چلتا ہے۔','سبق کا ایک جملہ چن کر بتائیے کہ اس کا عنوان سے کیا تعلق ہے۔','جملہ سبق سے لیا گیا ہو اور جواب میں عنوان سے تعلق واضح ہو۔'],
        English:['In “Meera studied the lesson called '+title+' yesterday”, identify the main verb and its tense.','Studied is the main verb. It is in the simple past and yesterday places the event in the past.','Which line from the reading best explains the title? Explain your choice.','Check the line against the text and look for a specific connection to the title.']
      }
      const [prompt,answer,task,guide]=lessons[c.subject]
      return [{q:prompt,a:answer},{q:ask,a:model,rubric:true},{q:task,a:guide,rubric:true}]
    }
    return [{q:title+' — '+q,a:first},...(words.length>1?[{q:count,a:words.length+' · '+words.join(' / ')}]:[]),{q:ask,a:model,rubric:true}]
  }
  const match=cases.find(([pattern],i)=>{
    const subject=i<11?/^(Environmental Studies|The World Around Us)$/:i<16?/^(Arts|Physical Education and Well Being)$/:i<22?/Mathematics/:i===22?/Science/:/Political Science|Social Studies/
    return subject.test(c.subject)&&pattern.test(title)
  })
  return match?[{q:match[1],a:match[2]},{q:match[3],a:match[4]}]:[]
}
