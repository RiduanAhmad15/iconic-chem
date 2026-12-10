# Hand-written MCQs aligned to Singapore-Cambridge O-Level Chemistry (6092).
# Format: (question, correct, [wrong, wrong, wrong], explanation)
# The FIRST option is always the correct one; build.py shuffles them.

ATOM = [  # World 2: Atom Anatomy
("What does the atomic (proton) number tell you?", "The number of protons in an atom", ["The number of neutrons", "The number of protons plus neutrons", "The number of electron shells"], "Atomic number = number of protons. It is the element's ID."),
("What is the mass (nucleon) number?", "Protons + neutrons", ["Protons + electrons", "Neutrons only", "Electrons + neutrons"], "Nucleons are the particles in the nucleus: protons and neutrons."),
("Which particle has a relative charge of -1?", "Electron", ["Proton", "Neutron", "Nucleus"], "Electrons are negative, protons positive, neutrons neutral."),
("Which particle has (almost) no mass compared to the others?", "Electron", ["Proton", "Neutron", "They all have the same mass"], "An electron's mass is about 1/1840 of a proton's."),
("Where are protons and neutrons found?", "In the nucleus", ["In the electron shells", "Spread evenly through the atom", "Only in the outer shell"], "The tiny nucleus holds the protons and neutrons; electrons orbit in shells."),
("Why is an atom electrically neutral?", "It has equal numbers of protons and electrons", ["It has equal protons and neutrons", "Neutrons cancel the charge", "Electrons have no charge"], "+ charges of protons exactly balance - charges of electrons."),
("Isotopes of an element have the same number of ___ but different numbers of ___.", "protons; neutrons", ["neutrons; protons", "electrons; protons", "protons; electrons"], "Same element = same protons. Isotopes differ only in neutrons."),
("Carbon-12 and carbon-14 are isotopes. How many more neutrons does C-14 have?", "2", ["14", "1", "6"], "Mass numbers differ by 2, protons are the same, so neutrons differ by 2."),
("Why do isotopes of the same element have the same chemical properties?", "They have the same electron arrangement", ["They have the same mass", "They have the same number of neutrons", "They are all radioactive"], "Chemistry is decided by electrons, and isotopes have identical electron arrangements."),
("What is the relative charge of a neutron?", "0", ["+1", "-1", "+2"], "Neutron = neutral."),
("An atom has 11 protons and 12 neutrons. What is its mass number?", "23", ["11", "12", "34"], "Mass number = 11 + 12 = 23. It is sodium-23."),
("An ion X²⁺ has 10 electrons. How many protons does X have?", "12", ["10", "8", "2"], "It lost 2 electrons to become 2+, so the atom had 12 electrons and 12 protons (magnesium)."),
("An ion Y⁻ has 18 electrons. Which element is Y?", "Chlorine", ["Argon", "Sulfur", "Potassium"], "Y gained 1 electron, so it has 17 protons: chlorine."),
("Chlorine's relative atomic mass is 35.5, not a whole number. Why?", "It is an average of its isotopes (Cl-35 and Cl-37)", ["Chlorine atoms are broken", "Electrons add 0.5", "It is measured wrongly"], "Ar is a weighted average of the masses of all naturally occurring isotopes."),
("Which statement about the nucleus is TRUE?", "It contains almost all the mass of the atom", ["It takes up most of the atom's volume", "It is negatively charged", "It contains electrons"], "The nucleus is tiny but holds nearly all the mass. The atom is mostly empty space!"),
]

SHELLS = [  # World 3: Shell Shock
("What is the maximum number of electrons in the FIRST shell?", "2", ["8", "18", "1"], "First shell: 2. Second and third (for O-Level): 8."),
("How many valence (outer-shell) electrons does an element in Group 2 have?", "2", ["1", "8", "6"], "For Groups 1 to 2 and 13 to 17, the group tells you the outer electrons (Group 13 → 3, ... Group 17 → 7)."),
("An element has electronic configuration 2,8,7. Which group is it in?", "Group 17", ["Group 7", "Group 3", "Group 8"], "7 outer electrons → Group 17 (the halogens). Three shells → Period 3. It is chlorine."),
("The number of occupied electron shells tells you an element's ___.", "Period", ["Group", "Mass number", "Number of neutrons"], "Shells = period. Outer electrons = group."),
("Why are noble gases so unreactive?", "They have a full outer shell (stable configuration)", ["They have no electrons", "They are too heavy", "They are gases"], "A full outer shell (duplet for He, octet for the rest) means no need to gain, lose or share."),
("Which configuration is that of a noble gas?", "2,8,8", ["2,8,7", "2,8,1", "2,8,8,1"], "2,8,8 is argon, a full outer shell."),
("Atoms react to achieve the electronic configuration of which group?", "Noble gases (Group 18)", ["Alkali metals", "Halogens", "Transition metals"], "Losing, gaining or sharing electrons gives atoms a stable noble-gas configuration."),
("What is the electronic configuration of the sodium ion Na⁺?", "2,8", ["2,8,1", "2,8,2", "2,7"], "Na (2,8,1) loses its 1 outer electron, giving 2,8, the same as neon."),
("What is the electronic configuration of the oxide ion O²⁻?", "2,8", ["2,6", "2,4", "2,8,2"], "O (2,6) gains 2 electrons, giving 2,8, the same as neon."),
("Element Q has 3 shells and 2 valence electrons. What is Q?", "Magnesium", ["Calcium", "Beryllium", "Aluminium"], "Period 3, Group 2 → 2,8,2 = magnesium (12 protons)."),
]

TRENDS = [  # World 4: Table Trends
("The modern periodic table arranges elements in order of increasing ___.", "Proton (atomic) number", ["Relative atomic mass", "Date discovered", "Melting point"], "Mendeleev used mass; today we use proton number, which fixes a few swaps (like Ar and K)."),
("The vertical columns of the periodic table are called ___.", "Groups", ["Periods", "Blocks", "Series"], "Columns = groups (similar properties). Rows = periods."),
("Elements in the same group have similar chemical properties because they have the same ___.", "Number of valence electrons", ["Number of shells", "Mass number", "Number of neutrons"], "Same outer electrons → react in similar ways."),
("Going ACROSS a period from left to right, elements change from ___.", "Metals to non-metals", ["Non-metals to metals", "Gases to solids", "Unreactive to reactive"], "Left side: metals (Na, Mg, Al). Right side: non-metals (S, Cl, Ar)."),
("Where are the metals found on the periodic table?", "Left side and centre", ["Right side only", "Top row only", "Bottom row only"], "Over 75% of elements are metals, on the left and in the middle block."),
("Which element is a metalloid (has properties of both metals and non-metals)?", "Silicon", ["Sodium", "Sulfur", "Argon"], "Silicon conducts a little: perfect for computer chips."),
("Going DOWN a group of metals, metallic character ___.", "Increases", ["Decreases", "Stays the same", "Disappears"], "Outer electrons are further from the nucleus, so they are lost more easily."),
("Metals usually form ___ ions.", "Positive", ["Negative", "Neutral", "No"], "Metals lose electrons → positive ions (cations)."),
("Non-metals (except noble gases) usually form ___ ions.", "Negative", ["Positive", "No", "Neutral"], "Non-metals gain electrons → negative ions (anions)."),
("Oxides of metals are usually ___.", "Basic", ["Acidic", "Neutral", "Explosive"], "e.g. MgO, Na₂O are basic. Non-metal oxides like CO₂ and SO₂ are acidic."),
("Oxides of non-metals such as SO₂ and CO₂ are usually ___.", "Acidic", ["Basic", "Amphoteric", "Metallic"], "They dissolve in water to form acidic solutions."),
("Which of these is an amphoteric oxide (reacts with both acids and bases)?", "Aluminium oxide", ["Sodium oxide", "Carbon dioxide", "Magnesium oxide"], "Al₂O₃ and ZnO are amphoteric."),
("Which pair is in the SAME group?", "Lithium and potassium", ["Lithium and beryllium", "Sodium and magnesium", "Carbon and nitrogen"], "Li and K are both Group 1 alkali metals."),
("Which pair is in the SAME period?", "Sodium and chlorine", ["Sodium and potassium", "Fluorine and chlorine", "Helium and neon"], "Na and Cl are both in Period 3."),
("Who is known as the 'father' of the periodic table?", "Dmitri Mendeleev", ["Albert Einstein", "Marie Curie", "Isaac Newton"], "Mendeleev left gaps for undiscovered elements and predicted their properties. Iconic."),
]

GROUP1 = [  # World 5: Alkali Hype
("Group 1 elements are called the ___.", "Alkali metals", ["Halogens", "Noble gases", "Alkaline earth metals"], "They react with water to form alkaline solutions."),
("Going down Group 1, reactivity ___.", "Increases", ["Decreases", "Stays the same", "First increases then decreases"], "The outer electron is further from the nucleus and is lost more easily."),
("Going down Group 1, melting point ___.", "Decreases", ["Increases", "Stays the same", "Doubles"], "Li melts at 181 °C, Cs at only 28 °C."),
("Sodium reacts with water to give ___.", "Sodium hydroxide and hydrogen", ["Sodium oxide and oxygen", "Sodium chloride and water", "Sodium hydroxide and oxygen"], "2Na + 2H₂O → 2NaOH + H₂"),
("Why are alkali metals stored in oil?", "To stop them reacting with air and water", ["To keep them shiny for display", "To make them softer", "Oil makes them less dense"], "They react so readily that oil is used as a protective barrier."),
("Which word best describes the physical nature of Group 1 metals?", "Soft (can be cut with a knife)", ["Very hard", "Brittle", "Liquid"], "Unlike most metals, they are soft and have low densities."),
("What do you observe when potassium is added to water?", "It fizzes, moves around and burns with a lilac flame", ["It sinks and does nothing", "It glows red and sinks", "It forms a white solid and stops"], "K is more reactive than Na. The hydrogen produced ignites."),
("Universal indicator added to water after sodium reacts will turn ___.", "Purple / blue (alkaline)", ["Red (acidic)", "Green (neutral)", "Colourless"], "NaOH is a strong alkali."),
("How many electrons does a Group 1 atom lose when it reacts?", "1", ["2", "7", "0"], "Lose 1 → stable noble gas configuration, forming a 1+ ion."),
("What is the formula of the ion formed by lithium?", "Li⁺", ["Li²⁺", "Li⁻", "Li₂⁺"], "Group 1 → 1+ charge."),
("Which Group 1 metal is the LEAST reactive?", "Lithium", ["Sodium", "Potassium", "Caesium"], "Top of the group = least reactive."),
("Which product forms when sodium burns in oxygen?", "Sodium oxide", ["Sodium hydroxide", "Sodium chloride", "Sodium hydride"], "4Na + O₂ → 2Na₂O"),
("Rubidium is below potassium in Group 1. Predict its reaction with water.", "Even more violent than potassium", ["Slower than lithium", "No reaction", "The same as sodium"], "Trend: reactivity increases down the group."),
("Freshly cut sodium is shiny but quickly turns dull. Why?", "It reacts with oxygen in air to form an oxide layer", ["It melts", "It absorbs light", "It evaporates"], "Tarnishing = the surface forms an oxide."),
("Alkali metals are good conductors of electricity because ___.", "They have delocalised (free-moving) electrons", ["They are soft", "They react with water", "They are stored in oil"], "Metallic bonding gives a 'sea' of mobile electrons."),
("What is the formula of potassium chloride?", "KCl", ["K₂Cl", "KCl₂", "PCl"], "K⁺ and Cl⁻ combine 1:1."),
("Group 1 metals compared to transition metals have ___.", "Lower density and melting points", ["Higher density", "Higher melting points", "More coloured compounds"], "Na floats on water. Iron definitely doesn't!"),
("Which gas 'pops' with a lighted splint when Group 1 metals react with water?", "Hydrogen", ["Oxygen", "Carbon dioxide", "Chlorine"], "The squeaky pop test is for hydrogen."),
("Caesium is so reactive because its outer electron is ___.", "Very far from the nucleus and weakly attracted", ["Very close to the nucleus", "Shared with other atoms", "Paired up"], "More shells → more shielding → the electron is lost easily."),
("Which salt is commonly called 'table salt'?", "Sodium chloride", ["Potassium chloride", "Sodium carbonate", "Lithium chloride"], "NaCl: seasoning since ancient times."),
]

HALOGENS = [  # World 6: Halogen Drama + Noble Gas Chill
("Group 17 elements are called the ___.", "Halogens", ["Noble gases", "Alkali metals", "Chalcogens"], "'Halogen' means 'salt-former'."),
("Halogens exist as ___.", "Diatomic molecules (e.g. Cl₂)", ["Single atoms", "Giant metallic lattices", "Ions in air"], "Two atoms share a pair of electrons: a covalent bond."),
("Going down Group 17, the colour of halogens gets ___.", "Darker", ["Lighter", "No colour change", "Rainbow"], "F₂ pale yellow → Cl₂ greenish-yellow → Br₂ reddish-brown → I₂ purple-black."),
("Going down Group 17, reactivity ___.", "Decreases", ["Increases", "Stays the same", "Increases then decreases"], "It's harder to gain an electron when the outer shell is further from the nucleus."),
("What is the state of bromine at room temperature?", "Liquid", ["Solid", "Gas", "Plasma"], "Bromine is a reddish-brown liquid that gives off a brown vapour."),
("What is the colour of chlorine gas?", "Greenish-yellow", ["Purple", "Colourless", "Reddish-brown"], "'Chloros' is Greek for pale green."),
("What is the state of iodine at room temperature?", "Solid", ["Liquid", "Gas", "It doesn't exist"], "Iodine is a grey-black solid that sublimes into a purple vapour."),
("Chlorine water is added to potassium bromide solution. What happens?", "The solution turns orange-brown as bromine is displaced", ["No reaction", "Chlorine is displaced", "A white precipitate forms"], "A more reactive halogen displaces a less reactive one: Cl₂ + 2KBr → 2KCl + Br₂."),
("Which mixture shows NO reaction?", "Iodine + potassium chloride solution", ["Chlorine + potassium iodide", "Bromine + potassium iodide", "Chlorine + potassium bromide"], "Iodine is less reactive than chlorine, so it cannot displace it."),
("How many electrons does a halogen atom gain when it forms an ion?", "1", ["2", "7", "0"], "7 outer electrons + 1 = full octet → X⁻ ion."),
("The ion formed from chlorine is called ___.", "Chloride, Cl⁻", ["Chlorine, Cl⁺", "Chlorate, Cl²⁻", "Chloride, Cl⁺"], "Non-metal ions end in '-ide'."),
("Going down Group 17, melting and boiling points ___.", "Increase", ["Decrease", "Stay the same", "Fluctuate randomly"], "Bigger molecules → stronger forces between molecules → gas → liquid → solid."),
("Predict the appearance of astatine (below iodine).", "A dark solid", ["A pale yellow gas", "A colourless liquid", "A green gas"], "Following the trend: darker and more solid down the group."),
("Group 18 elements are called the ___.", "Noble gases", ["Halogens", "Inert metals", "Rare earths"], "Noble = they don't mix with the 'commoners'."),
("Noble gases exist as ___.", "Single atoms (monatomic)", ["Diatomic molecules", "Giant lattices", "Ions"], "A full outer shell means they don't need to bond, even with each other."),
("Why is argon used in light bulbs instead of air?", "It is unreactive, so the hot filament won't burn", ["It glows brightly", "It is cheaper than air", "It conducts electricity"], "Oxygen would react with the hot tungsten filament."),
("Why is helium used in balloons instead of hydrogen?", "Helium is unreactive and won't explode", ["Helium is lighter than hydrogen", "Helium is coloured", "Hydrogen is too heavy"], "Hydrogen is lighter but flammable. Look up the Hindenburg disaster."),
("Going down Group 18, boiling point ___.", "Increases", ["Decreases", "Stays the same", "They have no boiling point"], "Helium boils at about -269 °C, radon at about -62 °C."),
("Which halogen is used to kill bacteria in swimming pools?", "Chlorine", ["Iodine", "Fluorine", "Bromine only"], "Chlorine compounds disinfect pool and drinking water."),
("Which statement about fluorine is correct?", "It is the most reactive halogen", ["It is the least reactive halogen", "It is a liquid", "It is a noble gas"], "Top of Group 17 = most reactive."),
]

TRANSITION = [  # World 7: Transition Glow-Up
("Where are the transition metals on the periodic table?", "In the central block between Groups 2 and 13", ["In Group 1", "In Group 18", "In the top row"], "The d-block: iron, copper, zinc and friends."),
("Which property is typical of transition metals?", "They form coloured compounds", ["They are very soft", "They have very low melting points", "They float on water"], "Copper(II) sulfate is blue, iron(II) compounds are green, and so on."),
("Transition metals often act as ___.", "Catalysts", ["Indicators", "Insulators", "Noble gases"], "They speed up reactions without being used up."),
("Which catalyst is used in the Haber process to make ammonia?", "Iron", ["Platinum", "Nickel", "Copper"], "N₂ + 3H₂ ⇌ 2NH₃, with an iron catalyst."),
("Which catalyst is used in the Contact process to make sulfuric acid?", "Vanadium(V) oxide", ["Iron", "Nickel", "Zinc oxide"], "V₂O₅ helps convert SO₂ into SO₃."),
("Nickel is used as a catalyst to ___.", "Make margarine (hydrogenating vegetable oils)", ["Make ammonia", "Crack petroleum", "Make steel"], "Hydrogen adds to C=C bonds in oils, turning them solid."),
("Compared to Group 1 metals, transition metals have ___.", "Higher melting points and densities", ["Lower melting points", "Lower densities", "Higher reactivity with water"], "Iron melts at 1538 °C; sodium melts at 98 °C."),
("Iron can form Fe²⁺ and Fe³⁺ ions. This shows transition metals have ___.", "Variable oxidation states", ["Fixed charges", "No charge", "Noble gas configurations"], "Variable oxidation states: one of their signature traits."),
("What colour is copper(II) sulfate solution?", "Blue", ["Green", "Colourless", "Yellow"], "Classic school-lab blue."),
("Which test result shows Fe³⁺ ions with aqueous sodium hydroxide?", "Red-brown precipitate", ["Green precipitate", "Blue precipitate", "White precipitate"], "Fe²⁺ → green ppt; Fe³⁺ → red-brown ppt; Cu²⁺ → light blue ppt."),
("Adding NaOH(aq) to a solution gives a light blue precipitate. Which ion is present?", "Cu²⁺", ["Fe²⁺", "Fe³⁺", "Zn²⁺"], "Copper(II) hydroxide is light blue."),
("What is rust?", "Hydrated iron(III) oxide", ["Iron chloride", "Copper oxide", "Pure iron"], "Iron + oxygen + water → rust."),
("Which TWO things are needed for iron to rust?", "Oxygen and water", ["Nitrogen and water", "Oxygen and carbon dioxide", "Salt and sunlight"], "No water or no oxygen means no rust. Salt just speeds it up."),
("Galvanising protects iron by coating it with ___.", "Zinc", ["Copper", "Tin", "Paint"], "Zinc is more reactive, so it corrodes first (sacrificial protection)."),
("Steel is an alloy of iron mainly with ___.", "Carbon", ["Copper", "Zinc", "Aluminium"], "A small amount of carbon makes iron much harder. Add chromium for stainless steel."),
]

BONDING = [  # World 8: Bonding Era
("Ionic bonding occurs between ___.", "A metal and a non-metal", ["Two non-metals", "Two noble gases", "Two metals"], "Metal gives electrons, non-metal takes them, and the opposite charges attract."),
("Covalent bonding involves ___.", "Sharing pairs of electrons", ["Transferring electrons", "Sharing protons", "Free-moving electrons"], "Usually between non-metal atoms."),
("What is the formula of magnesium oxide?", "MgO", ["Mg₂O", "MgO₂", "Mg₂O₃"], "Mg²⁺ and O²⁻ balance 1:1."),
("What is the formula of calcium chloride?", "CaCl₂", ["CaCl", "Ca₂Cl", "Ca₂Cl₃"], "Ca²⁺ needs two Cl⁻ to balance."),
("What is the formula of aluminium oxide?", "Al₂O₃", ["AlO", "Al₃O₂", "AlO₃"], "2 × (+3) = +6 balances 3 × (-2) = -6."),
("Why do ionic compounds have high melting points?", "Strong electrostatic attraction between oppositely charged ions", ["Weak forces between molecules", "They contain metals", "Shared electrons"], "Lots of energy is needed to break the giant ionic lattice."),
("When can ionic compounds conduct electricity?", "When molten or dissolved in water", ["Only when solid", "Never", "Only when cold"], "Ions must be free to move."),
("How many covalent bonds are in a nitrogen molecule (N₂)?", "A triple bond (3 shared pairs)", ["A single bond", "A double bond", "No bonds"], "Each N needs 3 more electrons, so they share 3 pairs."),
("Water (H₂O) has which type of bonding?", "Covalent", ["Ionic", "Metallic", "No bonding"], "H and O are both non-metals, so they share electrons."),
("Simple covalent molecules like CO₂ usually have ___.", "Low melting and boiling points", ["Very high melting points", "Good electrical conductivity", "Metallic lustre"], "Only weak intermolecular forces need to be overcome."),
("Diamond has a very high melting point because it is a ___.", "Giant covalent structure", ["Simple molecule", "Ionic lattice", "Metal"], "Every carbon atom is strongly bonded to 4 others."),
("Why can graphite conduct electricity?", "It has delocalised electrons between layers", ["It contains ions", "It is a metal", "It is wet"], "Each C uses only 3 electrons in bonds; the 4th is free to move."),
("What is the charge on a sulfide ion?", "2-", ["2+", "1-", "6-"], "S is in Group 16 and gains 2 electrons."),
("What is the charge on an aluminium ion?", "3+", ["3-", "2+", "13+"], "Al is in Group 13 and loses 3 electrons."),
("Metallic bonding is the attraction between ___.", "Positive ions and a sea of delocalised electrons", ["Positive and negative ions", "Shared electron pairs", "Neutrons and electrons"], "This is why metals conduct and can be bent into shape."),
("Why are metals malleable (can be hammered into shape)?", "Layers of ions can slide over each other", ["They contain water", "Electrons are fixed", "They are soft like sodium"], "The electron sea keeps them bonded as the layers slide."),
("What is the formula of sodium oxide?", "Na₂O", ["NaO", "NaO₂", "Na₂O₂"], "Two Na⁺ balance one O²⁻."),
("Which compound is covalent?", "Methane, CH₄", ["Sodium chloride, NaCl", "Magnesium oxide, MgO", "Potassium bromide, KBr"], "C and H are both non-metals."),
("In a dot-and-cross diagram of NaCl, how many electrons move from Na to Cl?", "1", ["2", "7", "8"], "One electron transfers: Na⁺ and Cl⁻."),
("Which has the HIGHEST melting point?", "Sodium chloride", ["Water", "Carbon dioxide", "Methane"], "Giant ionic lattice beats simple molecules."),
]

REALLIFE = [  # World 9 hand-written
("Which element is in toothpaste to strengthen teeth?", "Fluorine (as fluoride)", ["Chlorine", "Calcium only", "Sodium"], "Fluoride makes enamel more resistant to acid."),
("Which metal is used for most electrical wiring?", "Copper", ["Iron", "Gold", "Lead"], "Great conductor, ductile and cheaper than silver."),
("Phone and EV batteries mostly rely on which element?", "Lithium", ["Lead", "Sodium", "Mercury"], "Lithium-ion: light and energy-dense."),
("Computer chips are made mainly from ___.", "Silicon", ["Carbon", "Copper", "Germanium only"], "Silicon is a semiconductor."),
("Which gas keeps chip packets fresh and puffy?", "Nitrogen", ["Oxygen", "Helium", "Chlorine"], "Unreactive nitrogen stops the chips going stale and cushions them."),
]

BOSS = [  # World 10: Boss Mode
("Element Z has configuration 2,8,8,2. Which statement is TRUE?", "It forms a Z²⁺ ion and is in Period 4", ["It forms a Z²⁻ ion", "It is a noble gas", "It is in Period 2"], "4 shells → Period 4; 2 outer electrons → Group 2, lost to form 2+. It's calcium."),
("X is in Group 2 and Y is in Group 17. What is the formula of their compound?", "XY₂", ["X₂Y", "XY", "X₂Y₇"], "X²⁺ + 2Y⁻ → XY₂"),
("An element is a shiny solid, conducts electricity and forms a basic oxide. It is most likely a ___.", "Metal", ["Non-metal", "Noble gas", "Halogen"], "All three are classic metal properties."),
("Which ion has the SAME electronic configuration as argon?", "K⁺", ["Na⁺", "F⁻", "Mg²⁺"], "K (2,8,8,1) loses 1 electron → 2,8,8 = argon."),
("Astatine is below iodine. Which reaction is predicted to happen?", "Chlorine + sodium astatide → astatine displaced", ["Astatine + sodium chloride → chlorine displaced", "Astatine reacts more vigorously than fluorine", "Astatine is a colourless gas"], "More reactive Cl displaces less reactive At."),
("Which explains why potassium is MORE reactive than sodium?", "Its outer electron is further from the nucleus", ["It has fewer shells", "It has more neutrons", "It is denser"], "Weaker attraction → electron lost more easily."),
("Why is argon placed before potassium even though argon has a higher relative atomic mass?", "The table is ordered by proton number, not mass", ["It was a mistake", "Argon is a metal", "Potassium is radioactive"], "Ar has 18 protons, K has 19. Proton number wins."),
("Which species contains 10 electrons?", "Al³⁺", ["Cl⁻", "K⁺", "Ca²⁺"], "Al has 13 electrons; losing 3 leaves 10."),
("Which oxide reacts with BOTH hydrochloric acid and sodium hydroxide?", "Zinc oxide", ["Copper(II) oxide", "Sulfur dioxide", "Calcium oxide"], "ZnO is amphoteric."),
("A metal X reacts slowly with cold water, and its compounds are white. X is most likely ___.", "Magnesium", ["Potassium", "Copper", "Iron"], "Mg reacts very slowly with cold water; Group 2 compounds are typically white."),
]

TOPIC_NAMES = {
  "ATOM": "Atomic structure", "SHELLS": "Electronic configuration", "TRENDS": "Periodic trends",
  "GROUP1": "Group 1 alkali metals", "HALOGENS": "Group 17 & 18", "TRANSITION": "Transition metals",
  "BONDING": "Chemical bonding", "REALLIFE": "Real-life applications", "BOSS": "Mixed challenge",
}
