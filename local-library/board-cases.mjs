// Short board problems. All quantities are hypothetical, not operating instructions.
export function boardCase(c, h, n) {
  const s = c.subject.toLowerCase(),
    t = h.topics
      .toLowerCase()
      .split(",")
      .map((v) => v.trim());
  const has = (re) => t.some((v) => re.test(v));
  const a = 3 + (n % 26),
    b = 2 + ((n >> 5) % 14),
    d = 1 + ((n >> 10) % 9),
    k = 2 + ((n >> 14) % 5);
  const list = [a, a + b, a + b + d, a + 2 * b + d, a + 2 * b + d + k],
    mid = list[2];
  if (/security|cryptogr|pathogen|microbiology|pharma|clinical|nursing/.test(s))
    return;
  if (has(/^binary search$/))
    return [
      "Search the ordered list " +
        list.join(", ") +
        " for " +
        list[4] +
        ". Which positions can be discarded after checking the middle?",
      "The middle is " +
        mid +
        ". It is smaller than " +
        list[4] +
        ", so discard the first three positions including the midpoint. The argument depends on ascending order.",
    ];
  if (
    has(
      /^(median|quartiles|dispersion|standard deviation|descriptive statistics)$/,
    )
  )
    return [
      "In the sample " +
        list.join(", ") +
        ", replace the maximum with " +
        (list[4] + a) +
        ". Compare the median and range.",
      "The third observation stays " +
        mid +
        ". The range rises from " +
        (list[4] - a) +
        " to " +
        list[4] +
        ". The middle rank ignores the size of a change confined to the upper extreme.",
    ];
  if (
    has(/^(stacks?|queues?|circular queue|fifo|lifo)$/) &&
    /data struct|program|algorithm|comput|python|java/i.test(s)
  )
    return [
      "Items " +
        a +
        ", " +
        (a + b) +
        " and " +
        mid +
        " arrive in that order. Remove one item, insert " +
        list[4] +
        " and remove another. Compare FIFO and LIFO.",
      "FIFO removes " +
        a +
        " then " +
        (a + b) +
        " because earlier arrivals leave first. LIFO removes " +
        mid +
        " then " +
        list[4] +
        " because the most recent insertion is on top.",
    ];
  if (has(/linked list/))
    return [
      "Draw nodes " +
        a +
        " → " +
        (a + b) +
        " → " +
        mid +
        ". Insert " +
        list[4] +
        " immediately after the head. Which forward links change?",
      "The new node points to " +
        (a + b) +
        " and the head points to " +
        list[4] +
        ". The link from " +
        (a + b) +
        " to " +
        mid +
        " survives. Preserve the old successor before replacing the head link.",
    ];
  if (has(/^sort(ing)?$|bubble sort|insertion sort|selection sort/))
    return [
      "Two entries have key " +
        a +
        " with tags P then Q. Insert key " +
        (a - d + 10) +
        " between them and prepend key " +
        (a - 1) +
        ". Give a stable ascending order.",
      "The order is " +
        (a - 1) +
        ", " +
        a +
        "P, " +
        a +
        "Q, " +
        (a - d + 10) +
        ". Swapping P and Q would still order the numbers but would lose stability.",
    ];
  if (
    !/antenna|radar|wave propagation|signal processing/.test(s) &&
    has(/^(arrays?|one dimensional arrays?|array operations)$/)
  )
    return [
      "For zero-based A = [" +
        list.join(", ") +
        "], set A[3] to A[1] + A[2]. Which item changes?",
      "The fourth item changes from " +
        list[3] +
        " to " +
        (a + b + mid) +
        ". The two values read are " +
        (a + b) +
        " and " +
        mid +
        ". Reading them does not change either slot.",
    ];
  if (
    has(/^(strings?|string operations|vowels and consonants)$/) &&
    /program|python|java|computer|structures|^c /.test(s)
  )
    return [
      "Treat “" +
        a +
        "0" +
        b +
        "” as text. What is lost if you convert “0" +
        b +
        "” to a decimal integer before joining it to “" +
        a +
        "”?",
      "The integer is " +
        b +
        ". Joining its ordinary decimal form gives “" +
        a +
        b +
        "” with one fewer character. A leading zero can carry formatting information.",
    ];
  if (
    has(
      /^(python|java|loops|control structures|iteration|for loop|while loop)$/,
    ) &&
    /program|python|java|computer|^c /.test(s)
  )
    return [
      "Trace a counter starting at " +
        a +
        ". While it is below " +
        (a + b * k + 1) +
        ", add " +
        b +
        ". How many updates run and what value remains?",
      "After " +
        k +
        " updates the value is " +
        (a + b * k) +
        ", still below the guard. One more gives " +
        (a + b * (k + 1)) +
        ", so the loop stops after " +
        (k + 1) +
        " updates. The guard is checked before each update.",
    ];
  if (
    has(
      /^(sql|tables|constraints|relational model|primary key|joins|group by|aggregate functions|insert|delete)$/,
    ) &&
    /database|sql|dbms|data base/.test(s)
  )
    return [
      "A table has order lines (" +
        a +
        ", 1), (" +
        a +
        ", 2), (" +
        (a + b) +
        ", 1) as (order, line). Could order alone identify each row?",
      "Order " +
        a +
        " occurs twice and line 1 repeats. Each pair is distinct. A composite key works if the business rule also forbids a repeated line number within one order.",
    ];
  if (
    !(c.segment === "School" && +c.grade <= 5) &&
    has(/^probability$|conditional probability|sample space/)
  )
    return [
      "A bag holds " +
        a +
        " blue and " +
        b +
        " yellow counters. A blue counter is drawn and kept aside. What is the chance of yellow on the next uniform draw?",
      "There are " +
        b +
        " yellow counters among " +
        (a + b - 1) +
        " remaining. The probability is " +
        b +
        "/" +
        (a + b - 1) +
        ". Only the total and the blue count fell.",
    ];
  if (has(/^matrices$|matrix multiplication|matrix operations/))
    return [
      "A matrix has " +
        a +
        " rows and " +
        b +
        " columns. A second has " +
        b +
        " rows and " +
        (a + d) +
        " columns. Which product exists?",
      "In the given order the inner dimensions are both " +
        b +
        " and the result is " +
        a +
        " by " +
        (a + d) +
        ". Reversing fails because " +
        (a + d) +
        " differs from " +
        a +
        ".",
    ];
  if (
    has(/^(linear equations|simultaneous equations|pair of linear equations)$/)
  )
    return [
      "A stall sells " +
        (a + b) +
        " passes at either ₹" +
        k * 10 +
        " or ₹" +
        (k + 1) * 10 +
        ". Receipts total ₹" +
        ((a + b) * k * 10 + 10 * b) +
        ". How many cost more?",
      "At the lower price all passes would yield ₹" +
        (a + b) * k * 10 +
        ". The excess of ₹" +
        b * 10 +
        " represents " +
        b +
        " upgrades of ₹10 each, leaving " +
        a +
        " cheaper passes.",
    ];
  if (
    has(
      /^(differential equations|ordinary differential equations|first order differential equations)$/,
    )
  )
    return [
      "Check whether y = " +
        a +
        "x² + " +
        b +
        " satisfies dy/dx = " +
        2 * a +
        "x with y(0) = " +
        d +
        ".",
      "Differentiation gives " +
        2 * a +
        "x as required. At zero the value is " +
        b +
        ", so the initial condition " +
        (b === d
          ? "also holds."
          : "fails. Replace the constant with " + d + " to meet it."),
    ];
  if (
    /electric|physics|science|circuit/.test(s) &&
    has(
      /^(ohm.s law|resistance|resistors|series circuits|current electricity|electric current)$/,
    )
  )
    return [
      "On paper, compare " +
        a +
        " Ω and " +
        b +
        " Ω in series at " +
        (a + b) * d +
        " V. Find both voltage drops.",
      "Total resistance is " +
        (a + b) +
        " Ω, so the common current is " +
        d +
        " A. The drops " +
        a * d +
        " V and " +
        b * d +
        " V add to " +
        (a + b) * d +
        " V. Equal current does not imply equal drops.",
    ];
  if (has(/^power factor$/))
    return [
      "A load draws " +
        a * 10 +
        " kVA at a power factor of 0." +
        k +
        ". Find real power. Would a second load drawing the same kVA at 0.9 use more?",
      "Real power equals apparent power times power factor. Compare " +
        a * k +
        " kW with " +
        a * 9 +
        " kW. The second is higher by " +
        a * (9 - k) +
        " kW.",
    ];
  if (has(/^(newton.s rings|wave optics)$/) && /physics|optics/.test(s))
    return [
      "In a Newton’s rings diagram, dark ring numbers " +
        a +
        " and " +
        (a + b) +
        " have squared diameters " +
        a * d +
        " and " +
        (a + b) * d +
        " in the same square units. Find the slope of squared diameter against order.",
      "The difference is " +
        b * d +
        " over " +
        b +
        " order intervals, giving " +
        d +
        " square units per order. Dividing a difference of ordinary diameters by " +
        b +
        " would measure something else.",
    ];
  if (
    has(
      /^(measurement|measuring instruments|voltmeters|multimeter|vernier calipers|least count|error analysis)$/,
    ) &&
    /physics|electr|instrument|engineering|workshop/.test(s)
  )
    return [
      "A scale shows " +
        a +
        " at the lower mark and " +
        (a + b) +
        " at the upper, with " +
        b * 2 +
        " equal intervals. Read the mark " +
        Math.min(k, b * 2) +
        " intervals above the lower mark.",
      "Each interval represents " +
        b +
        " ÷ " +
        b * 2 +
        " = 0.5 units. Move " +
        Math.min(k, b * 2) +
        " intervals from " +
        a +
        " to reach " +
        (a + Math.min(k, b * 2) / 2) +
        ". Count gaps, not tick marks.",
    ];
  if (
    has(
      /^(scales|engineering graphics|engineering drawing|dimensioning|drawing conventions|orthographic projections|carpentry|dovetail joint|mortise)$/,
    )
  )
    return [
      "A drawing at 1:" +
        k +
        " shows a " +
        (a + b) +
        " mm edge with a " +
        b +
        " mm segment marked off. What actual length remains?",
      "Subtract on the drawing first: " +
        (a + b) +
        " − " +
        b +
        " = " +
        a +
        " mm. Multiplying by " +
        k +
        " gives " +
        a * k +
        " mm. Check that the two actual segments add to " +
        (a + b) * k +
        " mm.",
    ];
  if (
    has(/^(peripherals|cpu|block diagrams|input and output|input output)$/) &&
    /workshop|computer|programming/.test(s)
  )
    return [
      "A scanner sends " +
        a +
        " pages of " +
        b +
        " MB each to a computer. The display shows " +
        Math.min(a, d) +
        " thumbnails. Separate the input size from the displayed count.",
      "The input totals " +
        a * b +
        " MB. The display count of " +
        Math.min(a, d) +
        " describes output, not storage. A thumbnail count alone cannot determine the file size.",
    ];
  if (
    has(
      /^(transmission delay|bandwidth|transport layer|network performance|computer networks|internet|tcp\/ip)$/,
    ) &&
    /network|workshop|internet/.test(s)
  )
    return [
      "How long does it take to put a " +
        a * b +
        " MB file on an ideal " +
        8 * b +
        " Mb/s link? Ignore headers and propagation.",
      "The file contains " +
        8 * a * b +
        " megabits. Dividing by " +
        8 * b +
        " megabits per second gives " +
        a +
        " seconds. This measures transmission time only.",
    ];
  if (
    has(/^(scheduling|cpu scheduling|process scheduling|fcfs)$/) &&
    /operating system/.test(s)
  )
    return [
      "Jobs with bursts " +
        a +
        ", " +
        b +
        " and " +
        d +
        " ms enter an empty FIFO ready queue together in that order. Find their waiting times with no overhead.",
      "The first starts at 0, the second after " +
        a +
        " ms and the third after " +
        (a + b) +
        " ms. Its own " +
        d +
        " ms affects completion, not its wait.",
    ];
  if (
    !/communication|signal|wave|electronic/.test(s) &&
    has(/^(correlation|regression|linear regression|scatter plot)$/)
  )
    return [
      "A fitted line predicts y = " +
        a +
        " + " +
        b +
        "x. At x = " +
        k +
        " the observed value is " +
        (a + b * k + d) +
        ". Find the signed residual.",
      "The prediction is " +
        (a + b * k) +
        ". Observed minus predicted gives +" +
        d +
        ". The observation lies above the fitted line. This difference alone cannot establish a cause.",
    ];
  if (
    has(
      /^(machine learning|clustering|classification|confusion matrix|accuracy|supervised learning)$/,
    ) &&
    !has(/^clustering$/) &&
    /learning|data|intelligence|classification|pattern|vision|analytics|image/.test(
      s,
    )
  )
    return [
      "A test set contains " +
        a * 10 +
        " common cases and " +
        b +
        " rare cases. A classifier always predicts the common label. How many predictions are correct and how many rare cases does it catch?",
      "It gets " +
        a * 10 +
        " of " +
        (a * 10 + b) +
        " right but catches zero of " +
        b +
        " rare cases. Overall accuracy conceals the complete failure on the smaller class.",
    ];
  if (has(/^clustering$|k.means/))
    return [
      "Two centres on a number line are " +
        a +
        " and " +
        (a + 2 * b) +
        ". Where does " +
        (a + b + 1) +
        " go under nearest-centre assignment?",
      "The distances are " +
        (b + 1) +
        " and " +
        (b - 1) +
        ". Choose " +
        (a + 2 * b) +
        ". The boundary is " +
        (a + b) +
        ", where a tie rule would be needed.",
    ];
  if (has(/^shortest path|dijkstra/))
    return [
      "A direct route from P to R costs " +
        (a + b + d) +
        ". Going through Q costs " +
        a +
        " then " +
        b +
        ". With only these routes, what is the saving?",
      "The two edges cost " +
        (a + b) +
        " together. They save " +
        d +
        " cost units despite the extra stop. The fewest edges need not mean the lowest cost.",
    ];
  if (
    has(
      /^(listening|communication|letter writing|written expression|sentence structure|email writing|formal letter|communication skills|notice writing|comprehension|reading comprehension)$/,
    ) &&
    /english|communication skills|business|employability/.test(s)
  )
    return [
      "“Move the meeting from Room " +
        a +
        " to Room " +
        (a + b) +
        " on " +
        d +
        " June. Keep the " +
        (5 + k) +
        " am start.” A listener reports a new time. Correct the message and name the clue.",
      "The venue changes to Room " +
        (a + b) +
        " on " +
        d +
        " June. The time remains " +
        (5 + k) +
        " am. The verb “keep” applies to the start, while “move” applies to the room.",
    ];
}
