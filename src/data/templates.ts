export interface PlanTemplate {
  id: string;
  name: string;
  category: 'calorie-surplus' | 'calorie-deficit';
  type: 'workout' | 'meal' | 'supplement';
  content: string;
  description: string;
}

export const planTemplates: PlanTemplate[] = [
  // Calorie Surplus - Workout Plans
  {
    id: 'cs-workout-1',
    name: 'PPL Split ( 4 sessions )',
    category: 'calorie-surplus',
    type: 'workout',
    description: 'Push/Pull/Legs split with 4 weekly sessions, advanced techniques including drop sets and supersets',
    content: `🔰Training split.     ¬
WEEK 1                          WEEK 2 
1. Push                          1. Pull
2. Pull.                           2. Push
3. Rest.                          3. Rest.
4. Push                          4. Pull
5. Legs.                         5. Legs
6. Rest.                          6. Rest
7. Rest                           7. Rest.
                 




🔺️PUSH SESSION 
▪️ Incline barbbell  press 2 working set x8-12
▪️dumbbell flat press  2x8-12
▪️Shoulder machine press 2x8-12after 

second set we rest 20sec and we continue to failure with the same load(rest set)
▪️decline barbbell/hammer press 2sets x 8-12.we drop the weight by 20% and we do a drop set to failure.
▪️machine pec fly 2working set x8-12,after second set we do bodyweight pushups to failure without rest( superset,only after second set)
▪️Shoulder db fly seated 3setsx8-12
▪️straight bar cable pushdowns 2x10-15
▪️Dual Rope extentions 2x8-12




🔺️LEG SESSION
▪️lying Leg curl 2x8-12,after second set we drop ,30% of the load and we do a set to failure without rest ,with very slow negatives, 4 sec slow negatives( drop set)

-2 light sets leg extentions to warm up the knees.
▪️smith machine back squat , heel elevated  or hack squat🎯 2sets x10-14
▪️Leg extensions 2x10-15 reps,after second set we take 30 sec rest and we do a set to failure with the same weight.
▪️Leg press  2x10-15 
▪️adductor 3x8-12max 15, 
▪️SLDL 2x8-12, 4 sec slow negatives, 1RIR all sets. Effort spreaded into less sets= more quality reps🎯
▪️Standing calf raises 2x8-12




🔺️PULL SESSION 
▪️rope cable pullover 2x8-12
▪️wide grip pulldown 2sets x  8-12
▪️bent over barbbell row 2x8-12

▪️one arm hammer row 2x8-12
▪️wide grip hammer row (T arm pathway row) 2x8-12
▪️reverse pec fly 2x 8-12,after second set we drop the weight by 20% and we do a set to failure( dropset)
▪️scott db curl 2x8-12,help with other hand as needed, to finish 1-2reps.
▪️incline db curl 2x 8-12.
▪️hyperextentions 45°bench. 2x 10-15
(use additional weight as needed)

🔺Abs (**ednash- dva pati  nedelno posle sekoj push session)
 3 sets  crunches (**koncentracioni) or Rope crunches. 10-20 slower reps, holden contraction. 
3 sets reverse crunch 10-15  very slow negative, ili lying(hanging) leg raises 3x10- 15`
  },
  {
    id: 'cs-workout-2',
    name: 'Full Body Split',
    category: 'calorie-surplus',
    type: 'workout',
    description: 'Simple full body routine training every other day, 3-4 times per week with cardio integration',
    content: `Training every other day.
(3-4 times a week weight training )

	
❇️Full body day.
▪️Shoulder press machine 3 x 10
▪️Wide grip pulldown 3 x10
▪️Bent over db📌 row 3 x 10
▪️Squats bodyweight 3 x 10
▪️dumbbells stiff leg deadlift  3x10
▪️Leg press 3 x 10
▪️Abs crunhes  
▪️10 min cardio orbitrec or whichever cardio equipment you enjoy -walking on slightly incline treadmill or bike . 
Keep beats per minute BPM  around 130(beats per minute **puls).`
  },
  {
    id: 'cs-workout-3',
    name: 'Bro Split (Back,Shou/Tri,Chest/BI,Legs)',
    category: 'calorie-surplus',
    type: 'workout',
    description: '4-day body part split with dedicated muscle group focus, advanced techniques and cardio protocol',
    content: `↘️TRAINING SPLIT
1.Back
2.Shoulder,tri
3.rest
4.Chest,bi
5.Legs
6.rest (complete rest day, only steps)
7.rest
🔄Repeat


🚸NEAT ->📌8000- 10 000cekori dnevno.


🔰CARDIO:
📌30min cardio on one  rest day 

🔺️Chest,biceps.
▪️ Incline smith machine press 2 set x 8-12
▪️ flat db  press 2x8-12
▪️decline cable press ( mal crossover )
2x10-15.
**2sec holden stretch on each rep
▪️incline 15° bench db banded fly
2x8-14reps.
▪️dips  1x max reps rest 30sec set to failure.
**  slow tempo negatives, mini rest stretch
▪️dual arm machine curl  2x8-12
▪️hammer curl 2 sets 8-15,drop second set 
▪️one step forward dual arm curl ( dual adjustable pulley)2 set 8-12.
*1sec holden stretch each rep.
Abs

🔺️Legs . 
▪️Leg curl 2x8-12
** light weight leg ext to warm up the knees
▪️hack Squat  2x 10-14.
▪️Leg extensions 
2 sets , very slow 3sec negatives , 1 sec holden contraction *readjust weight
▪️Leg press  2 x 10-20
▪️adductor 2 x8-12 , 1 sec holden stretch on every rep.
▪️belt squat , wider feet stance 
\   /  .  2 sets x 10-15reps.
▪️standing calf raises 2x8-12
▪️seated calf raises 2setsx8-12.

🔺️Back , posterior chain.
▪️rope pullover 2x10-15
▪️wide grip pulldown cable 2x 8-12
▪️ one arm db row 2x10-15.
▪️bent over bb row 2x8-12
▪️wide grip  hammer  row 2 set 8-12
▪️seated leg curl 1set x 8-14
▪️ 1 set stiff leg deadlift 1RIR perfect reps, 3sec slow negative, control over the weight ,⚠️lowest 8 reps -12reps.
▪️hyperextentions 1x 10-20, drop set do failure bodyweight

🔺️Shoulder, triceps.
▪️Shoulder smith press 2 sets x 8-12
▪️Shoulder  lateral machine fly 2x8-12 drop second set to failure.
▪️reverse pec fly 2sets 8-12
▪️one arm Y cable  fly 1 all out setx6-12
▪️cable pushdown 2 x10-15.
▪️db or Ez bar french press 2x10-15.
4 sec slow negatives and mini rest in deep stretch.
▪️Rope extentions 2x10-15
**preferebly dual rope 
▪️shrugs 1x 8-12 
**1-2sec holden contraction and stretch.
Abs.











** two times after upper body session
🔺Abs 
 2 sets  crunches (koncentracioni) ili Rope crunches. 15-20 slower reps, holden contraction. 
2 sets reverse crunch 10-15 reps very slow negative, ili lying(hanging) leg raises 3x15 - 20.`
  },
  {
    id: 'cs-workout-4',
    name: 'Lower/Upper A/B',
    category: 'calorie-surplus',
    type: 'workout',
    description: 'Alternating lower/upper split with specialization days - glute focused vs quad focused training',
    content: `♾️TRAINING SPLIT
1. Lower A
2  Upper
3. Rest
4. Lower B
5. Upper 
6. Rest
7. Rest.  ( Sunday)
🔄Repeat.







❇️Upper body day.
▪️Shoulder press machine 3 ⚠️working sets x 8-12 rep range
▪️flat machine press 2x 8-12
▪️Wide grip pulldown 3x8-12
▪️Close grip machine row 2x 8-12
▪️side delt lateral raises 3 x8-12 
▪️triceps cable  pushdown 2 x8-12
▪️biceps preacher  curl  machine 2  x8-12
▪️Abs crunhes 3 x 10-20.
▪️abs lying leg raises 3x 8-15







❇️Lower body A (glute focused)
▪️Laying leg curl 2 working sets x8-12 
▪️smith Squats(hip dominant)  2 working setsx 8-12
▪️romanian deadlift  2 working setsx8-12
** use belt and lifting straps.
▪️abductor 2 x 10-15
▪️bul split squat(hip dominant) 2 working sets. x 8-12 max 15 
▪️hip thrust 2working sets x 10-15 
** zadrzvame vo kontrakcija (gore ) 1sekunda na sekoe povtoruvanje
kontrolirano spustanje dolu , stegnat stomak non stop.( gently sqeezed abs)








❇️Lower body B  (quad focused)
▪️ seated leg curl 2 working sets x8-12
▪️ hack sqaut  2 working sets x 8-12
▪️ horizontal leg press 2 working sets 10-15
▪️leg ext 2 x 8-15.
▪️adductor 2working sets x10-15reps
▪️ 2 working sets of walking lunges
20-35 step range mark (**odbervame tezhina prilagodena za da naprajme serija do otkaz vo rep range od 20 do 35 cekori pravilen full range of motion iscekor so malo zadrzvanje dolu kaj sho e najtesko)
▪️Standing calf raises 2 working sets. 8 - 12`
  },
  {
    id: 'cs-workout-5',
    name: 'Simple Training Split',
    category: 'calorie-surplus',
    type: 'workout',
    description: 'Advanced 6-day split with A/B variations for push and pull, plus dedicated biceps/quads day',
    content: `1.push A
2.pull A
3.biceps ,quads. 
3.Rest   
4.push B 
5.pull B
6.Rest    
🔄Repeat










🔺️push A.

▪️Chest  incline smith press 2setsx 8-12 
▪️decline machine press  2x8-12 imame spotter da pridvizime reps up, koristime double progression za da napredvame ponatamu, spotter po potreba
▪️one arm cable Y raise  2 x8-15forced so drugata raka,  vtorata serija samo, ako ima potreba da dovsime 1-2reps.
▪️dip machine 2x 10-15, 3-4 sekundi spor negativen del so deadstop vo skroz istegnat triceps
▪️15° incline banded db  fly  2 working sets  8-12 
▪️one arm overhead db extentions 2x10-15rest na vtor set 25-30sec rest, sledi set do otkaz so istiot load.
▪️Calf raises standing 
2x 8-12 ,last set  drop to failure.



🔺️Push B
▪️flat db press 2x8-12 
**1 sec holden deep stretch each rep.
▪️Shoulder  smith press 2x8-12
forced na dvete presi gradi vtora serija ako ima potreba da dovrsime plus 1 rep.
▪️Shoulder db fly seated  2 working set 8-12drop vtora serija 20% redukcija i sledi set do otkaz.
▪️dips 1 set x 10-15 rest 30sec , set to failure , rest 20sec set to failure
** chest focused, 4 sec slow negatives.
▪️straight bar pushdown 2working sets 10-15.drop na  vtora serija20-30% redukcija i sledi set do otkaz so 4sec spor negativen del.
▪️pec fly 2x 8-12.posle vtora serija sledat eksplozivni push ups do otkaz.
▪️dual Rope extentions 2working sets 

10-15





🔺️Biceps,  Quads.
▪️one arm scott db curl 2x 8-12.si pomagame so drugata raka po potreba.
▪️step forward cable (small crossover) curl   2x8 -12 ** 1sec holden stretch  on each rep.
▪️Leg ext 2x lowest 10-15.
**zadrzvame 1 sec kontrakcija sekoe povtoruvanje dopolnitelno usporen negativen del 4sec.
▪️heel elevated smith squats. 2x10-14. 
▪️adductor 2x8-12
** 1 sec holden deep stretch each rep.
▪️Leg press 2x 12-15 , usporen negativen del, i deadstop vo skroz istegnat quad.

 ▪️walking lunges  1 set  20-40steps (plus weight)ostavame load i prodolzuvame bodyweight do otkaz.




🔺️PULL A
▪️rope pullover 2 x10-15.
**1 sec holden contractions
*da osetis micropause vo kontrakcija.
Se ucime da ja pagjame scapulata dolu, taka ucime da dvizime load so lat najmnogu🎯
▪️close grip V bar pulldown ( attachment sho e vo sirina so ramenata , da imas maksimum kontrakcija, dvizime lakti vo kolk🎯🎯)
2working sets x 8-12.
forced reps vtor set ako ima potreba da se dovrsi 1-2reps, na pullover i pulldown.

▪️Bent over bb row 
1st set agressive 6-10( bez kratenje ROM)
2nd set, back off more controlled 8-12 (10% less weight)
▪️wide grip hammer row T-arm pathway movement   2 set 8-12,drop na vtor set 20% redukcija i set do otkaz.
▪️one arm hammer lat row  1 x8-12, rest20sec set to failure.
▪️reverse pec fly 2x8-12.
▪️barbbell shrugs 1 x8-12** 2 sec holden stretch and contraction. Moving weights with the traps  only





🔺️PULL B 
▪️single arm illiac lat pulldown 2x8-12.
** perfect execution.
drugata raka pomaga na vtora serija ako ima potreba da se dovrsi 1-2reps.
▪️Wide grip pulldown  2working sets x 8-12. 
▪️bench supported T arm pathway row 2x8-12drop na vtor set 20% redukcija i sledi set do otkaz . 
▪️One arm dumbbell row 1x8-12rest 20sec set to failure.
▪️hammer db curl 5/3/1 myoreps style set *gi vrzvame tegojte so lifting straps.
▪️incline db curl. 2x8-12.
▪️one leg curl 1x8-12.
▪️stiff leg deads  1x8-12, 1RIR.









〽️Stomak 📌 2 pati nedelno.

 ▪︎2 serii kratki crunches (koncentracioni) ili Rope crunches. 10-15.slower reps, holden contraction. 
Koristime soodbetno load za da imame progresija. Zadrzvame  vo istegnuvanje i kontrakcija.
▪︎2 serii reverse crunch 10-15 reps very slow negative, ili lying(hanging) leg raises 3x8-15 .
Koristime load na nozete za da imame soodvetno progresija. Zadrzvame striktno 

vo istegnuvanje samo.
▪︎3 sets elbow planks x prvata serija 1min, ostanatite 2 serii maximum duration , 20sec rest between sets.`
  },
  {
    id: 'cs-workout-6',
    name: 'Push Pull Arms Legs',
    category: 'calorie-surplus',
    type: 'workout',
    description: '4-day split with optional rest day, focusing on muscle specialization and advanced training techniques',
    content: `↘️Simple training split
1.Push
2.Pull
3.Rest 
4.Arms
5.Legs
6.Rest
📌⚠️7. Optional rest day( ako imas dva pati mma nedelno zemi extra rest day, ne vezhbaj toj den tezhinski trening.)
🔄Repeat



🔺️Chest, side delts
▪️Chest  incline smith press 2x6-10
** pokje serii zagrevanje, ti ja kontroliras tezhinata ne taja tebe🎯
▪️flat db( ili na hammer) press  2 sets x 8-12
▪️Shoulder db fly seated 2 working sets.8-12,20% redukcija na vtor set sledi drop set do otkaz.  
▪️one arm costal press 2x10-15
[[[**pokje classic style , ne tolku fokus loadreps, pokje sporo tempo, dvete pozitiven i negativen del, zadrzana kontrakcija , zadrzan stretch sekoe povtoruvanje. Progres na takva forma postepeno rep na edna serija po sesija e dovolno]]]
▪️ pec fly machine 2 working sets  8-12 posle vtora serija prodolzuvame pushups 

do otkaz
 ▪️one arm cross the body Y raise 2x 8-12.

🔺️Legs 
▪️seated curl 2x 8-12
▪️Leg ext 2x8-12rest 30sec posle vtor set i sledi set do otkaz so istiot load.
▪️belt squat( iniciras dvizhenje so kolenata napred i kolenata se vrkajat nazad vo prvobitnata pozicija kako sho dvizi tegot nagore, quad movement🎯) 2x10-15.
**spor negativen i deadstop vo skroz istegnat quads.
▪️Leg press 2x8-12max15 
▪️adductor 2x8-12
▪️hip extentions  45°angle 3x10-20
**reducirame rest period na 30-40sec izmegju serija.
▪️Calf raises standing 2x 8-12 drop na vtor set 30% redukcija i sledi set do otkaz 

kade zadrzvas 2 sec vo deep stretch na sekoe povtoruvanje.





🔺️Arms, delts.
▪️Shoulder  smith press 2 sets x 8-12,vtor set 30% redukcija i sledi drop set eo 4 sec spori negativni povtoruvanja.
▪️ dual arm preacher curl 2x8-12,drop last set to failure.
▪️straight bar  cable pushdown 2 working sets 10-15.
▪️dip machine 2x 10-15, 4 sekundi spor negativen del so deadstop vo skroz istegnat triceps.
▪️hammer curl standing alternative
 2working set x 5/3/1 myoreps style 
▪️incline db curl 2x8-12

▪️dual Rope extentions 
2working sets x10-15

 

🔺️PULL session
▪️rope pullover 2x 10-15.
▪️V bar close pulldown 2x8-12.
▪️wide grip cable Tarm pathway movement.2 working sets x 8-12
▪️one arm hammer lat row 2 x 8-12
▪️wide grip cable pulldown 2x8-12
▪️low to high row 2 working sets x 8-12
▪️Reverse pec fly 2x 8-12max15,drop na vtor set do otkaz.
▪️db shrugs 1 set x 8-12, 2sec holden stretch and contraction every rep.
▪️hyperextentions 2x10-20`
  },

  // Calorie Surplus - Meal Plans
  {
    id: 'cs-meal-1',
    name: 'Calorie Surplus - High Protein Bulking',
    category: 'calorie-surplus',
    type: 'meal',
    description: 'High-calorie, protein-rich meal plan for lean muscle growth',
    content: `🍽️ HIGH PROTEIN BULKING MEAL PLAN - CALORIE SURPLUS

🎯 DAILY TARGETS:
• Calories: 3200-3500
• Protein: 180-200g
• Carbs: 400-450g
• Fats: 100-120g
• Water: 3-4 liters

MEAL 1 - BREAKFAST (700-800 calories)
• 3 whole eggs + 2 egg whites scrambled
• 1 cup oatmeal with banana and honey
• 1 tbsp almond butter
• 1 glass milk (250ml)

MEAL 2 - MID-MORNING SNACK (400-500 calories)
• Protein smoothie:
  - 1 scoop whey protein
  - 1 banana
  - 1 cup milk
  - 1 tbsp peanut butter
  - 1 handful spinach

MEAL 3 - LUNCH (800-900 calories)
• 8oz grilled chicken breast
• 1.5 cups brown rice
• Mixed vegetables (broccoli, carrots, bell peppers)
• 1 tbsp olive oil for cooking
• Side salad with avocado

MEAL 4 - PRE-WORKOUT (300-400 calories)
• 1 large apple
• 2 tbsp almond butter
• 1 slice whole grain toast

MEAL 5 - POST-WORKOUT (500-600 calories)
• Protein shake:
  - 1.5 scoops whey protein
  - 1 banana
  - 1 cup chocolate milk
  - 1 tsp creatine

MEAL 6 - DINNER (900-1000 calories)
• 8oz salmon or lean beef
• 2 cups quinoa or sweet potato
• Steamed vegetables
• Mixed nuts (1oz)

MEAL 7 - BEFORE BED (300-400 calories)
• 1 cup Greek yogurt
• 2 tbsp honey
• 1oz mixed nuts
• Berries

💡 MEAL PREP TIPS:
- Cook proteins in bulk for the week
- Pre-cut vegetables for easy access
- Prepare overnight oats for quick breakfasts
- Keep protein powder and nuts handy for snacks

🥤 HYDRATION:
- Drink water throughout the day
- Aim for clear to light yellow urine
- Add electrolytes during intense training days`
  },

  // Calorie Deficit - Meal Plans
  {
    id: 'cd-meal-1',
    name: 'Calorie Deficit - Lean & Clean',
    category: 'calorie-deficit',
    type: 'meal',
    description: 'Nutrient-dense, lower-calorie meal plan for sustainable fat loss',
    content: `🥗 LEAN & CLEAN MEAL PLAN - CALORIE DEFICIT

🎯 DAILY TARGETS:
• Calories: 1600-1800
• Protein: 140-160g
• Carbs: 120-150g
• Fats: 60-70g
• Fiber: 30-35g
• Water: 3-4 liters

MEAL 1 - BREAKFAST (350-400 calories)
• 3 egg whites + 1 whole egg scramble
• 1 cup spinach and tomatoes
• 1 slice ezekiel bread
• 1/2 avocado
• Black coffee or green tea

MEAL 2 - MID-MORNING (200-250 calories)
• Protein smoothie:
  - 1 scoop whey protein
  - 1 cup unsweetened almond milk
  - 1/2 banana
  - Handful of spinach
  - Ice

MEAL 3 - LUNCH (400-450 calories)
• 6oz grilled chicken breast
• Large mixed salad with:
  - 2 cups leafy greens
  - Cucumber, bell peppers, tomatoes
  - 1 tbsp olive oil vinaigrette
• 1/2 cup quinoa

MEAL 4 - AFTERNOON SNACK (150-200 calories)
• 1 cup Greek yogurt (0% fat)
• 1/2 cup berries
• 1 tbsp chia seeds

MEAL 5 - DINNER (500-550 calories)
• 6oz white fish or lean turkey
• 2 cups roasted vegetables:
  - Broccoli, cauliflower, zucchini
  - Brussels sprouts, asparagus
• 1 small sweet potato
• 1 tsp olive oil for cooking

MEAL 6 - EVENING (100-150 calories)
• 1 cup herbal tea
• 1 small apple with cinnamon
OR
• 1 cup raw vegetables with hummus (2 tbsp)

🥤 BEVERAGES:
- Water: Primary hydration source
- Green tea: 2-3 cups daily
- Black coffee: 1-2 cups (no added sugar)
- Herbal teas: Unlimited

💡 FAT LOSS TIPS:
- Eat slowly and mindfully
- Fill half your plate with vegetables
- Drink water before each meal
- Avoid liquid calories
- Plan and prep meals in advance
- Include protein at every meal

🚫 FOODS TO LIMIT:
- Processed foods
- Sugary drinks and snacks
- Refined carbohydrates
- Fried foods
- Alcohol (limit to 1-2 drinks per week)

✅ APPROVED SNACKS (100-150 calories):
- Celery with almond butter (1 tbsp)
- 1 hard-boiled egg with vegetables
- 1oz mixed nuts
- Protein shake with water
- 1 cup berries with mint`
  },

  // Supplement Plans
  {
    id: 'cs-supplement-1',
    name: 'Calorie Surplus - Muscle Building Stack',
    category: 'calorie-surplus',
    type: 'supplement',
    description: 'Comprehensive supplement protocol for muscle growth and recovery',
    content: `💊 MUSCLE BUILDING SUPPLEMENT STACK - CALORIE SURPLUS

🎯 GOAL: Maximize muscle growth, strength, and recovery

TIER 1 - ESSENTIAL SUPPLEMENTS:

1. WHEY PROTEIN POWDER
• Dosage: 25-30g per serving
• Timing: Post-workout + between meals
• Benefits: Muscle protein synthesis, recovery
• Notes: Choose high-quality isolate or concentrate

2. CREATINE MONOHYDRATE
• Dosage: 5g daily
• Timing: Any time (consistent daily intake)
• Benefits: Strength, power, muscle volume
• Notes: Most researched and effective form

3. MULTIVITAMIN
• Dosage: As per label instructions
• Timing: With breakfast
• Benefits: Micronutrient insurance, general health
• Notes: Choose high-quality, third-party tested

TIER 2 - PERFORMANCE ENHANCERS:

4. BETA-ALANINE
• Dosage: 3-5g daily (split into 2-3 doses)
• Timing: With meals to reduce tingling
• Benefits: Muscular endurance, reduce fatigue
• Notes: Loading phase recommended

5. CITRULLINE MALATE
• Dosage: 6-8g
• Timing: 30 minutes pre-workout
• Benefits: Pump, endurance, blood flow
• Notes: More effective than arginine

6. CAFFEINE
• Dosage: 200-400mg
• Timing: 30-45 minutes pre-workout
• Benefits: Energy, focus, performance
• Notes: Cycle usage, avoid late in day

TIER 3 - RECOVERY & HEALTH:

7. OMEGA-3 FISH OIL
• Dosage: 2-3g EPA/DHA daily
• Timing: With meals
• Benefits: Anti-inflammatory, joint health
• Notes: Choose molecularly distilled

8. VITAMIN D3
• Dosage: 2000-4000 IU daily
• Timing: With fat-containing meal
• Benefits: Bone health, immune function, testosterone
• Notes: Test blood levels periodically

9. MAGNESIUM
• Dosage: 400-600mg
• Timing: Before bed
• Benefits: Sleep quality, muscle function, recovery
• Notes: Choose glycinate or citrate forms

10. ZINC
• Dosage: 15-20mg
• Timing: Between meals or before bed
• Benefits: Testosterone support, immune function
• Notes: Don't take with calcium or iron

ADVANCED OPTIONS:

11. HMB (β-Hydroxy β-Methylbutyrate)
• Dosage: 3g daily (1g with each meal)
• Benefits: Reduce muscle breakdown, enhance recovery

12. DIGESTIVE ENZYMES
• Dosage: As per label with large meals
• Benefits: Nutrient absorption, digestive comfort

SUPPLEMENT TIMING SCHEDULE:

MORNING:
• Multivitamin
• Vitamin D3
• Omega-3

PRE-WORKOUT (30-45 min before):
• Caffeine
• Citrulline Malate
• Beta-Alanine

POST-WORKOUT (within 30 min):
• Whey Protein
• Creatine

BEFORE BED:
• Magnesium
• Zinc

💡 IMPORTANT NOTES:
- Start with Tier 1 supplements first
- Introduce new supplements one at a time
- Consult healthcare provider before starting
- Buy from reputable, third-party tested brands
- Supplements complement, don't replace proper nutrition
- Track progress and adjust as needed`
  },
  {
    id: 'cd-supplement-1',
    name: 'Calorie Deficit - Fat Loss Support',
    category: 'calorie-deficit',
    type: 'supplement',
    description: 'Strategic supplement stack for fat loss, energy, and muscle preservation',
    content: `🔥 FAT LOSS SUPPLEMENT STACK - CALORIE DEFICIT

🎯 GOAL: Support fat loss while preserving muscle mass and energy

TIER 1 - ESSENTIAL SUPPLEMENTS:

1. WHEY PROTEIN POWDER
• Dosage: 25-30g per serving
• Timing: Between meals + post-workout
• Benefits: Muscle preservation, satiety, metabolism
• Notes: Higher protein intake crucial during calorie deficit

2. MULTIVITAMIN
• Dosage: As per label instructions
• Timing: With breakfast
• Benefits: Micronutrient support during reduced calories
• Notes: Even more important during calorie restriction

3. OMEGA-3 FISH OIL
• Dosage: 3-4g EPA/DHA daily
• Timing: With meals
• Benefits: Anti-inflammatory, fat metabolism, satiety
• Notes: Higher doses beneficial for fat loss

TIER 2 - FAT LOSS ENHANCERS:

4. CAFFEINE
• Dosage: 200-400mg daily
• Timing: Morning + pre-workout
• Benefits: Energy, fat oxidation, appetite suppression
• Notes: Reduce intake if sleep is affected

5. GREEN TEA EXTRACT (EGCG)
• Dosage: 400-600mg daily
• Timing: Between meals
• Benefits: Fat oxidation, antioxidants, metabolism
• Notes: Take without food for better absorption

6. L-CARNITINE
• Dosage: 2-3g daily
• Timing: Pre-workout or with meals
• Benefits: Fat oxidation, energy production
• Notes: More effective with exercise

TIER 3 - APPETITE & ENERGY SUPPORT:

7. FIBER SUPPLEMENT
• Dosage: 10-15g daily
• Timing: 30 minutes before meals
• Benefits: Satiety, digestive health, blood sugar control
• Notes: Increase water intake when supplementing

8. CHROMIUM PICOLINATE
• Dosage: 200-400mcg daily
• Timing: With carbohydrate-containing meals
• Benefits: Blood sugar control, carb cravings
• Notes: May help with insulin sensitivity

9. TYROSINE
• Dosage: 500-1000mg
• Timing: Morning on empty stomach
• Benefits: Mental focus, mood support during diet
• Notes: Don't take with protein

TIER 4 - RECOVERY & HEALTH:

10. MAGNESIUM
• Dosage: 400-600mg
• Timing: Before bed
• Benefits: Sleep quality, stress management, recovery
• Notes: Critical during calorie restriction stress

11. VITAMIN D3
• Dosage: 2000-4000 IU daily
• Timing: With fat-containing meal
• Benefits: Mood, immune function, fat loss support
• Notes: Deficiency common during fat loss phases

12. PROBIOTICS
• Dosage: 10-50 billion CFU daily
• Timing: With breakfast
• Benefits: Digestive health, immune support
• Notes: Gut health impacts weight management

ADVANCED FAT LOSS OPTIONS:

13. YOHIMBINE HCL (For Stubborn Fat)
• Dosage: 0.2mg/kg bodyweight
• Timing: Fasted cardio only
• Benefits: Stubborn fat mobilization
• Notes: Only use during fasted state, start with lower dose

14. CLA (Conjugated Linoleic Acid)
• Dosage: 3-6g daily with meals
• Benefits: Body composition, muscle preservation
• Notes: Effects are subtle, long-term use

SUPPLEMENT TIMING SCHEDULE:

MORNING (FASTED):
• Tyrosine
• Green Tea Extract
• Yohimbine HCL (if doing fasted cardio)

WITH BREAKFAST:
• Multivitamin
• Vitamin D3
• Probiotics

PRE-WORKOUT:
• Caffeine
• L-Carnitine

BETWEEN MEALS:
• Protein Powder
• Fiber Supplement (before meals)

BEFORE BED:
• Magnesium
• Omega-3 (if not taken earlier)

💡 IMPORTANT GUIDELINES:
- Supplements support diet and exercise, not replace them
- Stay hydrated, especially with stimulants
- Monitor sleep quality and adjust stimulant timing
- Cycle off stimulants every 6-8 weeks
- Don't rely on supplements for calorie deficit
- Focus on whole foods first
- Consult healthcare provider, especially with medical conditions

⚠️ SAFETY NOTES:
- Start with minimal effective doses
- Don't stack multiple stimulants
- Be aware of caffeine tolerance
- Monitor heart rate and blood pressure
- Discontinue if adverse effects occur`
  }
];

export const getTemplatesByCategory = (category: 'calorie-surplus' | 'calorie-deficit') => {
  return planTemplates.filter(template => template.category === category);
};

export const getTemplatesByType = (type: 'workout' | 'meal' | 'supplement') => {
  return planTemplates.filter(template => template.type === type);
};

export const getTemplatesByCategoryAndType = (
  category: 'calorie-surplus' | 'calorie-deficit',
  type: 'workout' | 'meal' | 'supplement'
) => {
  return planTemplates.filter(
    template => template.category === category && template.type === type
  );
}; 