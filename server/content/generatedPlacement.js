const gcd=(a,b)=>b?gcd(b,a%b):a;
const fraction=(a,b)=>{const g=gcd(a,b);return b/g===1?String(a/g):`${a/g}/${b/g}`;};
const weekdays=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
function numeric(n,unit=""){return [String(n)+unit,[n+1,n+3,n+7].map(v=>String(v)+unit).join("|")];}
function row(type,category,title,answer,wrong,explanation,formula){return [type,category,title,answer,wrong,explanation,formula];}
function makeExpansion(){
 const rows=[];
 const add=(...args)=>rows.push(row(...args));
 for(let i=1;i<=50;i++){
  let p=100+i*20, rate=5+i%11, years=2+i%4, a=12+i*2, b=4+i, count=5+i%8;
  let q=(cat,title,n,unit,why,formula)=>{const [ans,wrong]=numeric(n,unit);add("Aptitude",cat,title,ans,wrong,why,formula);};
  q("Percentage",`A device costs ₹${p*20}. Its price rises by ${rate*5}%. What is the new price in rupees?`,p*20+p*rate,"",`The increase is ${p*rate}; add it to ${p*20}.`,"New price = original × (1 + rate/100).");
  q("Discount",`A jacket marked ₹${p*20} is discounted by ${rate*5}%. What is the sale price in rupees?`,p*20-p*rate,"",`Subtract the discount of ${p*rate} from the marked price.`,"Sale price = marked price × (1 − rate/100).");
  q("Simple interest",`What is the simple interest on ₹${p*10} at ${rate}% per year for ${years} years, in rupees?`,p*rate*years/10,"",`Multiply ${p*10} × ${rate}/100 × ${years}.`,"I = principal × rate × time.");
  q("Average",`A group of ${count} scores has mean ${a}. A new score of ${a+count+1} is added. What is the new mean?`,a+1,"",`The old sum is ${count*a}. The new sum is ${count*a+a+count+1}, divided by ${count+1}.`,"Mean = total / count.");
  q("Ratio",`Two amounts are in the ratio ${b}:${b+2} and their difference is ${2*a}. What is the smaller amount?`,b*a,"",`The difference represents two parts, so each part is ${a}.`,"Find one ratio part from the difference.");
  q("Speed",`A car travels ${a*b} km in ${b} hours at constant speed. What is its speed in km/h?`,a,"",`Divide ${a*b} by ${b}.`,"Speed = distance / time.");
  q("Geometry",`A rectangle is ${a} cm long and ${b} cm wide. What is its perimeter in cm?`,2*(a+b),"",`Add length and width, then double: 2 × ${a+b}.`,"Perimeter = 2(l + w).");
  q("Progressions",`An arithmetic sequence starts at ${a} and increases by ${b} each term. What is term ${count}?`,a+(count-1)*b,"",`Add ${count-1} increments of ${b} to ${a}.`,"aₙ = a₁ + (n − 1)d.");
  q("Profit and loss",`A shop buys an item for ₹${p} and sells it for ₹${p*2}. What is the profit percentage?`,100,"%",`Profit is ${p}, equal to the cost price.`,"Profit percentage = profit / cost × 100.");
  q("Work and wages",`A worker earns ₹${a*30} for ${a} days. At the same daily rate, what do they earn in ${b} days?`,30*b,"",`The daily rate is 30 rupees; multiply by ${b}.`,"Wages = daily rate × days.");
  q("Number system",`What is the remainder when ${a*b+2} is divided by ${b}?`,2,"",`${a*b+2} = ${a} × ${b} + 2.`,"Dividend = quotient × divisor + remainder.");
  q("Mensuration",`A box is ${a} cm long, ${b} cm wide and 3 cm high. What is its volume in cm³?`,a*b*3,"",`Multiply ${a} × ${b} × 3.`,"Volume = length × width × height.");
  const total=b+6, red=3;
  add("Aptitude","Probability",`A bag contains 3 red balls and ${total-3} blue balls. What is the probability of drawing red once?`,fraction(red,total),
   [...new Set([fraction(total-red,total),fraction(1,total),fraction(red+1,total)])].join("|"),
   `There are ${total} equally likely balls, of which 3 are red.`,"Probability = favourable outcomes / total outcomes.");
  q("Data interpretation",`A team resolves ${a*10} tickets in week one and ${a*12} in week two. How many more tickets were resolved in week two?`,a*2,"",`Subtract ${a*10} from ${a*12}.`,"Change = new value − old value.");
  q("Trains",`A train travels at ${a} m/s. How many metres does it travel in ${b} seconds?`,a*b,"",`Multiply speed ${a} by time ${b}.`,"Distance = speed × time.");
  q("Boats",`A boat moves at ${a+b} km/h in still water. The current is ${b} km/h. What is the upstream speed in km/h?`,a,"",`Subtract ${b} from ${a+b}.`,"Upstream speed = boat speed − current.");
  q("Mixtures",`A mixture contains ${a} litres of juice and ${b} litres of water. How many litres are in the mixture?`,a+b,"",`Add the two volumes, ${a} + ${b}.`,"Total volume is the sum of components.");
  q("Combinations",`How many distinct pairs can be chosen from ${a} people?`,a*(a-1)/2,"",`There are ${a} × ${a-1} ordered pairs, and each pair is counted twice.`,"nC2 = n(n−1)/2.");
  q("Ages",`A parent is ${3*a} years old and a child is ${a}. How many years until the parent is twice the child's age?`,a,"",`Solve ${3*a} + x = 2(${a} + x), giving x = ${a}.`,"Add the same elapsed time to both ages.");
  q("Time and work",`A machine produces ${a} parts per hour. How many parts does it make in ${b} hours at a constant rate?`,a*b,"",`Multiply hourly output ${a} by ${b} hours.`,"Output = rate × time.");
  const start=i%7,offset=i+8;
  add("Reasoning","Calendar",`If today is ${weekdays[start]}, what day will it be in ${offset} days?`,weekdays[(start+offset)%7],
   weekdays.filter((_,j)=>j!==((start+offset)%7)).slice(0,3).join("|"),`Reduce ${offset} modulo 7 and advance that many days from ${weekdays[start]}.`,"Use the remainder after division by 7.");
  const reason=(cat,title,n,why,formula)=>{const [ans,wrong]=numeric(n);add("Reasoning",cat,title,ans,wrong,why,formula);};
  reason("Ranking",`In a line of ${a+b} people, Neha is ${b}th from the left. What is her rank from the right?`,a+1,`${a+b} − ${b} + 1 = ${a+1}.`,"Right rank = total − left rank + 1.");
  reason("Number series",`Find the next term of the arithmetic sequence ${a}, ${a+b}, ${a+2*b}, ${a+3*b}, …`,a+4*b,`The common difference is ${b}; add it to ${a+3*b}.`,"Add the common difference.");
  reason("Number series",`Find the next term of the sequence ${i}, ${i+3}, ${i+8}, ${i+15}, … whose successive differences increase by 2.`,i+24,`The differences are 3, 5, 7 and then 9.`,"Add the next odd difference.");
  reason("Direction sense",`A person walks ${3*a} m east and then ${4*a} m north. How far are they from the start in metres?`,5*a,`The perpendicular legs are 3 and 4 times ${a}; the hypotenuse is 5 times ${a}.`,"Use the Pythagorean theorem.");
  reason("Ranking",`A candidate is ${b}th from the top and ${a}th from the bottom. How many candidates are there?`,a+b-1,`Add the ranks and subtract one to avoid counting the candidate twice.`,"Total = top + bottom − 1.");
  reason("Clock",`A clock reads ${i%11+1}:${String(i).padStart(2,"0")}. How many degrees does the minute hand turn from 12?`,6*i,`The minute hand moves 6 degrees per minute. Multiply by ${i}.`,"Minute-hand angle = minutes × 6°.");
  reason("Ordering",`In a queue of ${a+b} people, ${b-1} people stand ahead of Leena. How many stand behind her?`,a,`Remove the ${b-1} ahead and Leena herself from the total.`,"Behind = total − ahead − 1.");
  reason("Number series",`A sequence begins at ${a} and doubles each step. What is its fourth term?`,8*a,`Multiply ${a} by 2 three times.`,"Fourth term = first × 2³.");
  reason("Direction sense",`A walker moves ${a} m north, then ${b} m south. How many metres north of the start are they?`,a-b,`Subtract the southward distance ${b} from ${a}.`,"Opposite directions subtract.");
  reason("Ranking",`A runner moves from rank ${a+b} to rank ${a} after overtaking others. How many runners did they pass?`,b,`The rank improves by ${b} places.`,"Places gained = old rank − new rank.");
  reason("Number series",`Find the fifth term of a sequence starting at ${a} where each term is the previous term plus ${b}.`,a+4*b,`Four additions of ${b} give ${a+4*b}.`,"aₙ = a₁ + (n−1)d.");
  reason("Ordering",`A row has ${a+b} seats numbered from the left. What is the seat number from the right for seat ${b} from the left?`,a+1,`Subtract ${b} from the total and add one.`,"Right position = total − left position + 1.");
  reason("Number series",`A counter starts at ${a} and decreases by ${b} each minute. What is its value after three minutes?`,a-3*b,`Subtract three lots of ${b} from ${a}.`,"Final value = initial − change × time.");
  reason("Direction sense",`A cyclist travels ${a} km west, then ${b} km east. How far west of the start are they?`,a-b,`The eastward leg cancels ${b} km of the westward leg.`,"Net displacement = west − east.");
  reason("Number series",`The first three terms are ${a}, ${2*a}, ${4*a}. If the same doubling rule continues, what is the fifth term?`,16*a,`Double twice more to get ${16*a}.`,"Multiply by the common ratio.");
  reason("Number series",`A sequence starts at ${a} and multiplies by ${b} each step. What is the third term?`,a*b*b,`Multiply ${a} by ${b} twice.`,"Third term = first × ratio².");
  reason("Number series",`A sequence has first term ${a} and second term ${a+b}. If the difference stays constant, what is the sixth term?`,a+5*b,`Add five increments of ${b} to the first term.`,"a₆ = a₁ + 5d.");
  reason("Ranking",`A group has ${a+b} members. A student is ${a}th from the bottom. What is their rank from the top?`,b+1,`Subtract the bottom rank from the group size and add one.`,"Top rank = total − bottom rank + 1.");
  reason("Ordering",`A shelf has ${a+b} books. A book is ${a}th from the left. How many books are to its right?`,b,`Subtract the left position from the total.`,"Right-side count = total − position.");
  reason("Direction sense",`A walker moves ${a} m east, then ${b} m west. What is their net displacement east in metres?`,a-b,`Subtract the westward distance from the eastward distance.`,"Net eastward displacement = east − west.");

 }
 return rows;
}
module.exports={makeExpansion};


