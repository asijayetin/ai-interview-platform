// Original Acevia study material. Stable IDs also identify saved learner progress.
const technical = [
  ["Java","Beginner","Why is String immutable in Java?","A String cannot change after construction. This makes sharing and caching safer; transformations return another string.","Use a String as a map key without its hash changing."],
  ["Java","Intermediate","When does HashMap require equals and hashCode to agree?","Equal keys must produce the same hash code. Unequal keys may collide, and equals then distinguishes them.","A key class containing an ID should implement both methods."],
  ["Java","Advanced","What does volatile guarantee for a shared variable?","A volatile write happens-before a subsequent read of that field. It provides visibility and ordering, but an increment is still a compound operation.","Use AtomicInteger for an atomic counter."],
  ["Python","Beginner","How do lists and tuples differ?","Lists support item assignment; tuples have fixed element positions. A tuple may still contain mutable objects.","Use a tuple for a coordinate pair and a list for a changing sequence."],
  ["Python","Intermediate","Why avoid a mutable default argument?","Defaults are evaluated once when the function is defined. A list default can therefore be shared across calls.","Use None as the default and create a new list inside the function."],
  ["Python","Advanced","What does a context manager provide?","It runs entry and exit logic around a block, including when an exception occurs. Exit can release resources and may suppress an exception.","Use with open(path) to close a file reliably."],
  ["JavaScript","Beginner","What is a closure?","A function retains access to its surrounding lexical environment even after the outer function returns.","A counter function can retain a private count."],
  ["JavaScript","Intermediate","How do promise callbacks relate to the event loop?","Promise reactions run as microtasks after the current stack clears. Browsers drain microtasks before taking the next task.","A resolved promise callback normally runs before a zero-delay timer."],
  ["TypeScript","Intermediate","How does unknown differ from any?","Unknown requires narrowing before most operations. Any opts out of type checking for the value.","Check typeof before using a value received from an untrusted source."],
  ["C","Beginner","What is the difference between an array and a pointer?","An array owns a fixed number of elements. A pointer stores an address. Array expressions often decay to pointers, with exceptions such as sizeof.","sizeof on a local array measures the array, while sizeof on a pointer measures the pointer."],
  ["C++","Intermediate","What is RAII?","Resource acquisition is tied to object lifetime. A destructor releases the resource when the object leaves scope.","A lock_guard releases its mutex when the guard is destroyed."],
  ["C#","Intermediate","What does async await do in C#?","It allows an asynchronous operation to yield without blocking the calling thread. The continuation resumes when the awaited operation completes.","Await an HTTP request in a controller."],
  ["Go","Intermediate","What is the purpose of a channel?","A channel transfers values between goroutines with synchronization. An unbuffered send waits for a receiver.","Use a channel to pass completed jobs to a worker."],
  ["Rust","Intermediate","What does borrowing allow?","A reference accesses a value without taking ownership. Shared references can coexist, while mutable access must be exclusive for the borrow duration.","Pass a string slice to a function that only reads text."],
  ["OOP","Beginner","How does composition differ from inheritance?","Composition builds behaviour using other objects. Inheritance derives a type from a base type and may couple it to the base implementation.","A checkout service can receive a payment strategy."],
  ["Operating systems","Intermediate","What causes a page fault?","A memory access lacks a valid mapping or permission in the current page table. The OS may load a page, establish a mapping, or reject the access.","A first access to a demand-paged file can trigger a fault."],
  ["Networks","Beginner","What happens in a TCP handshake?","The endpoints exchange SYN, SYN-ACK and ACK to establish sequence numbers and confirm reachability.","A client starts a TCP connection before sending an HTTP request."],
  ["DBMS","Intermediate","What does isolation protect against?","Isolation controls which effects concurrent transactions can observe. Guarantees vary with the isolation level.","A transaction can prevent reading another transaction's uncommitted updates."],
  ["SQL","Beginner","How does a LEFT JOIN differ from an INNER JOIN?","A LEFT JOIN retains every left-side row and fills unmatched right-side columns with NULL. An INNER JOIN returns only matches.","List all customers, including those without orders."],
  ["SQL","Intermediate","Why can a composite index help a query?","An index on multiple columns can support predicates and ordering that align with its key order. The planner chooses based on estimated cost.","An index on customer_id and created_at can help recent orders for one customer."],
  ["React","Intermediate","Why do list items need stable keys?","Keys help React match siblings across renders. Stable IDs preserve the association between an item and its component state.","Use a database ID when rendering editable rows."],
  ["HTML","Beginner","Why associate a label with an input?","A matching for and id gives the input an accessible name and lets clicking the label focus it.","Connect a search label to its text field."],
  ["CSS","Intermediate","When does a stacking context affect z-index?","A child is ordered within its own stacking context. Its z-index cannot escape the parent context to outrank an outside sibling.","A transformed container can create a stacking context."],
  ["Node.js","Intermediate","Why avoid blocking the event loop?","Synchronous CPU or I/O work delays other callbacks on the same event loop. Move expensive work to workers or use asynchronous I/O.","Use asynchronous file reads in a request handler."],
  ["REST APIs","Intermediate","What makes a request idempotent?","Repeating the same request has the same intended effect as making it once. Responses may still differ.","A PUT that sets a resource to a specified state is typically idempotent."],
  ["Authentication","Intermediate","What is the difference between authentication and authorization?","Authentication establishes identity. Authorization checks whether that identity may perform an operation.","After sign-in, check ownership before returning a private record."],
  ["MongoDB","Intermediate","When is embedding useful in MongoDB?","Embedding groups related data in one document when it is commonly read together and remains bounded. References suit independently growing relationships.","Embed a small address within a customer document."],
  ["PostgreSQL","Advanced","What is a query execution plan?","A plan describes how the database will execute a query, including scans and joins. EXPLAIN reports estimates; EXPLAIN ANALYZE executes the query.","Compare a sequential scan with an index scan for a selective predicate."],
  ["Docker","Beginner","How does an image differ from a container?","An image is a packaged filesystem and configuration. A container is a runtime instance with its own writable layer.","Run several containers from the same application image."],
  ["Cloud","Intermediate","Why use a load balancer?","A load balancer distributes traffic across healthy backends. Health checks help avoid routing to failed instances.","Route requests across two application servers."],
  ["Machine learning","Intermediate","What is data leakage?","Leakage occurs when training uses information unavailable at prediction time or from the evaluation set. It can inflate measured performance.","Fit preprocessing on training data before transforming the test set."],
  ["System design","Advanced","How should a cache handle stale data?","Choose an acceptable freshness window and an invalidation strategy. A TTL limits staleness but does not guarantee immediate updates.","Invalidate a product cache entry after updating its price."],
  ["DSA","Beginner","When is a stack useful?","A stack returns the most recently added item first. It suits nested operations and backtracking.","Use a stack to check matching brackets."],
  ["Algorithms","Intermediate","What condition does binary search require?","The search space must be ordered by a consistent predicate so one half can be discarded at each step.","Search for a value in a sorted array in O(log n) comparisons."],
  ["Git","Beginner","What is the difference between fetch and pull?","Fetch downloads remote references and objects. Pull fetches and then integrates changes into the current branch.","Fetch first to inspect incoming changes before merging."]
];
technical.push(
  ["Next.js","Intermediate","What distinguishes a Server Component from a Client Component?","Server Components render on the server and can access server resources. Client Components support state, effects and browser APIs.","Keep database access on the server and place an interactive filter in a Client Component."],
  ["Express","Beginner","Why does middleware call next?","Calling next passes control to the next matching middleware. A handler can instead end the response or pass an error.","An authentication middleware checks a session before a route handler."],
  ["FastAPI","Intermediate","How does FastAPI validate a request body?","A declared Pydantic model describes the body and enables validation. Invalid input normally produces a validation response.","Declare a model with a required email field."],
  ["Django","Intermediate","What does a Django migration record?","A migration describes changes to the database schema or data and is tracked so environments can apply changes in order.","Create a migration when adding a model field."],
  ["Flask","Beginner","What is a Flask application context?","It provides access to application-level objects such as current_app during a request or an explicitly pushed context.","Use an application context for a command that needs app configuration."],
  ["GraphQL","Intermediate","What problem can N plus one queries cause in GraphQL?","Resolving a list of objects may trigger one extra database request per object. Batching and caching within a request can reduce this cost.","Batch author lookups for a list of posts."],
  ["WebSockets","Beginner","When is a WebSocket useful?","A WebSocket supports a persistent bidirectional connection. Both peers can send messages after the handshake.","Use it for live chat updates."],
  ["JWT","Intermediate","Does signing a JWT encrypt its claims?","A signed JWT provides integrity and authenticity when verified correctly. Its payload is normally readable, so avoid sensitive claims.","Verify the signature, issuer, audience and expiry before trusting claims."],
  ["OAuth","Intermediate","What is the purpose of PKCE?","PKCE binds an authorization code to a client-generated verifier. An intercepted code alone is insufficient for token exchange.","A public client sends a challenge and later proves possession of the verifier."],
  ["Sessions","Intermediate","What should a session cookie protect against?","Secure limits transmission to HTTPS and HttpOnly limits script access. SameSite and CSRF protections help reduce cross-site request risks.","Rotate the session identifier after sign-in."],
  ["CORS","Beginner","What does a CORS preflight check?","A browser may send an OPTIONS request to ask whether the origin, method and headers are permitted for a cross-origin request.","A request with a custom authorization header can trigger a preflight."],
  ["API security","Intermediate","Why rate-limit a public API?","Rate limits constrain request volume and help protect capacity. Choose limits and responses based on client identity and endpoint cost.","Return a retry hint when a client exceeds its quota."],
  ["MySQL","Intermediate","What does an InnoDB transaction provide?","A transaction groups statements into a unit that can commit or roll back. Isolation affects what concurrent transactions observe.","Transfer funds by updating both balances in one transaction."],
  ["Redis","Beginner","What is a Redis expiration used for?","An expiration removes a key after its time to live. It is useful for temporary data and bounded cache freshness.","Set a short TTL on a cached search result."],
  ["DBMS","Intermediate","What is a database normalization trade-off?","Normalization reduces redundant facts and update anomalies. Some reads then require joins, so query needs matter.","Store customer details separately from orders."],
  ["DBMS","Advanced","How does replication differ from sharding?","Replication maintains copies of data for availability or reads. Sharding partitions data across nodes and introduces routing concerns.","Replicate each shard to provide failover."],
  ["SQL","Intermediate","How do WHERE and HAVING differ?","WHERE filters input rows before grouping. HAVING filters groups after aggregation.","Filter paid orders with WHERE and groups with COUNT greater than five using HAVING."],
  ["AWS","Beginner","What does an IAM policy describe?","An IAM policy specifies allowed or denied actions on resources under conditions. Effective access depends on all applicable policies.","Grant a service permission to read objects in one bucket."],
  ["Azure","Beginner","What is an Azure resource group?","A resource group is a logical container for related Azure resources. Access and lifecycle management can be organized at that scope.","Group resources for a single application environment."],
  ["Google Cloud","Beginner","What is a service account used for?","A service account is an identity for workloads to access Google Cloud resources. Grant only the permissions the workload needs.","Let a job read a specific storage bucket."],
  ["Kubernetes","Intermediate","How does a Deployment manage application replicas?","A Deployment manages ReplicaSets and supports rolling updates toward a desired pod template and replica count.","Roll out a new image while replacing old pods gradually."],
  ["CI/CD","Intermediate","What should a continuous integration pipeline verify?","A CI pipeline builds and checks changes with automated tests and other project checks. Fast feedback helps identify regressions early.","Run unit tests and lint checks on a pull request."],
  ["Linux","Beginner","What do file permissions control?","Unix permissions govern read, write and execute access for the owner, group and others. Directory permissions have directory-specific meanings.","A script needs execute permission to run directly."],
  ["Microservices","Advanced","What makes a distributed transaction difficult?","Independent services can fail between steps. A saga coordinates local transactions and compensating actions where appropriate.","Cancel a reservation if a later payment step fails."],
  ["Computer architecture","Intermediate","Why do caches help a processor?","Caches keep recently or nearby used data close to the processor. Locality reduces the average time spent waiting on main memory.","Traversing contiguous array elements often improves cache locality."],
  ["Software engineering","Beginner","What is a unit test intended to isolate?","A unit test checks a small unit of behavior with controlled dependencies. Integration tests check interactions across boundaries.","Test a price calculation with known inputs."],
  ["Machine learning","Intermediate","How do precision and recall differ?","Precision is the fraction of predicted positives that are correct. Recall is the fraction of actual positives identified.","A spam filter can trade recall against incorrectly flagged messages."],
  ["Deep learning","Beginner","What is backpropagation used for?","Backpropagation computes gradients of a loss with respect to model parameters using the chain rule. An optimizer uses those gradients to update parameters.","Train a neural network by adjusting weights after each batch."],
  ["NLP","Intermediate","What does tokenization do?","Tokenization maps text into units such as subwords or words that a model can represent as IDs. The choice affects sequence length and vocabulary.","A tokenizer may split an uncommon word into several subwords."],
  ["LLMs","Intermediate","What is an embedding?","An embedding is a vector representation learned for an item. Similarity measures can compare representations, though similarity depends on training.","Compare a query embedding with document embeddings."],
  ["RAG","Intermediate","Why retrieve documents before generating an answer?","Retrieval supplies relevant external context to a model. The answer still needs grounding checks because retrieval and generation can fail.","Retrieve policy passages before answering a policy question."],
  ["AI evaluation","Advanced","Why keep a held-out evaluation set?","A held-out set estimates performance on unseen examples. Repeated tuning against it can cause overfitting to the evaluation set.","Use a separate validation set for model selection."],
  ["AI agents","Intermediate","Why constrain an agent's tool permissions?","An agent can take actions through tools. Limiting permissions and requiring approval for sensitive actions reduces the impact of mistakes.","Allow read-only search without granting account administration."],
  ["DSA","Beginner","When is a hash map useful?","A hash map associates keys with values and often offers average constant-time lookup. Collisions and resizing affect performance.","Count word frequencies with a map."],
  ["DSA","Beginner","How does a queue differ from a stack?","A queue removes the earliest enqueued item, while a stack removes the most recently added item.","Use a queue for breadth-first traversal."],
  ["DSA","Intermediate","What property makes a binary search tree searchable?","Keys in the left subtree precede the node key and keys in the right subtree follow it, subject to the duplicate policy. Balance controls height.","Compare a target with a node to choose a subtree."],
  ["DSA","Intermediate","When would you use a heap?","A heap maintains access to an extreme element, usually minimum or maximum. Insertion and removal typically take logarithmic time.","Track the largest k values with a size-k min heap."],
  ["DSA","Intermediate","How does breadth-first search visit a graph?","Breadth-first search explores vertices by distance in edges from the start using a queue. A visited set prevents repeated exploration.","Find the shortest path in an unweighted graph."],
  ["Algorithms","Intermediate","When can a sliding window help?","A sliding window maintains information about a contiguous range while its boundaries move. The update rule depends on the problem's constraints.","Find the longest substring without repeated characters."],
  ["Algorithms","Advanced","What makes a problem suited to dynamic programming?","Dynamic programming reuses solutions to overlapping subproblems. Define a state and recurrence with valid base cases.","Compute the minimum cost to reach each step."],
  ["Algorithms","Intermediate","What is a backtracking search?","Backtracking explores choices incrementally and abandons a partial candidate when it cannot lead to a valid solution.","Place queens one row at a time and undo conflicting choices."],
  ["Algorithms","Intermediate","When is a greedy choice safe?","A greedy algorithm needs a proof that a locally chosen step can be part of an optimal solution. Without that property it may fail.","Use an exchange argument when reasoning about interval scheduling."],
  ["Algorithms","Beginner","What is auxiliary space complexity?","Auxiliary space measures additional memory used by an algorithm beyond its input, under a stated accounting convention.","A loop with a few counters uses constant auxiliary space."],
  ["React","Intermediate","What causes an effect cleanup to run?","React runs cleanup before rerunning an effect with changed dependencies and when the component unmounts.","Remove an event listener in the cleanup function."],
  ["Java","Intermediate","How do checked exceptions differ from unchecked exceptions?","Checked exceptions must be caught or declared. RuntimeException subclasses and errors are unchecked.","Handle an IOException or declare it with throws."],
  ["Python","Intermediate","What is an iterator in Python?","An iterator produces values through next and signals exhaustion with StopIteration. An iterable can provide an iterator.","A generator function returns an iterator."],
  ["JavaScript","Intermediate","What does the prototype chain do?","Property lookup checks an object and then its prototypes until it finds the property or reaches null.","A method can be inherited from an object's prototype."]
);
const hr = [
  ["Self introduction","Introduce yourself for a graduate engineering role.","Connect your background, one project and your goal."],
  ["Leadership","Describe a time you helped a group make a difficult decision.","Explain the options, your contribution and the outcome."],
  ["Conflict","Tell me about a disagreement over a project approach.","Describe how you listened and reached a decision."],
  ["Failure","Describe a mistake that changed your approach to work.","Own the mistake and explain what you changed."],
  ["Time management","How did you handle two deadlines in the same week?","Describe your priorities, communication and result."],
  ["Adaptability","Tell me about learning a new tool under time pressure.","Explain your learning plan and how you checked your work."],
  ["Teamwork","Describe a contribution that helped a teammate succeed.","Separate your action from the team's result."],
  ["Motivation","Why does this role interest you?","Connect specific responsibilities to your experience and goals."],
  ["Feedback","Describe feedback you initially found difficult to hear.","Explain how you responded and what improved."],
  ["Problem solving","Describe a problem where the first solution failed.","Compare the first attempt with the approach that worked."],
  ["Career goals","What skill do you want to develop over the next year?","Name the skill, why it matters and your plan."],
  ["Negotiation","How would you discuss compensation expectations?","Research the role, state a range and ask about the full package."],
  ["Strengths","Which strength helped you deliver a project?","Name the strength and show it through a specific action and result."],
  ["Development","What weakness are you actively improving?","Describe a real growth area and the steps you take to improve."],
  ["Internship","Describe a task you owned during an internship or placement.","Explain the scope, your contribution and how you checked the result."],
  ["Project ownership","Tell me about a project where requirements changed.","Describe the change, your response and the outcome."],
  ["Prioritization","How did you decide which request to handle first?","Explain the trade-offs and how you communicated the decision."],
  ["Stakeholders","Describe a time you explained a technical risk to a stakeholder.","Show how you adapted your language and confirmed understanding."],
  ["Reliability","Tell me about a commitment you could not meet.","Explain when you raised the issue and how you recovered."],
  ["Initiative","Describe an improvement you proposed without being asked.","Explain the problem, your proposal and the response."],
  ["Ambiguity","Tell me about a task with unclear requirements.","Describe the questions you asked and how you validated the scope."],
  ["Collaboration","Describe working with someone whose style differed from yours.","Explain the adjustment you made and its effect."],
  ["Ethics","How would you respond if you noticed an error in a report you sent?","Describe how you would verify the error, notify the owner and correct it."],
  ["Learning","Describe a skill you learned through a project.","Explain your learning process and how you applied it."]
];
const communication = [
  ["Listening","Clarify a vague deadline with a teammate.","Ask for the date, deliverable and priority."],
  ["Speaking","Give a one-minute project introduction.","State the problem, your role and the outcome."],
  ["Explanation","Explain an API to a non-technical stakeholder.","Use a familiar example and check understanding."],
  ["Feedback","Write a constructive handoff message.","Describe the observation, impact and next step."],
  ["Presentation","Summarize a complex decision for a manager.","Lead with the recommendation and one trade-off."],
  ["Discussion","Disagree respectfully in a group discussion.","Acknowledge the point and support your alternative."],
  ["Writing","Draft a concise status update about a blocked task.","Include progress, blocker and the help needed."],
  ["Interview English","Explain a project setback without blaming others.","Describe the facts, your response and the lesson."],
  ["Elevator pitch","Pitch a project idea in thirty seconds.","State the audience, problem and proposed value."],
  ["STAR storytelling","Describe a time you solved a difficult problem using STAR.","Separate situation, task, action and result."],
  ["Group discussion","Invite a quieter teammate to share a view.","Make space for their view without putting them on the spot."],
  ["Professional email","Write a short email requesting a meeting reschedule.","Include the reason, alternatives and a clear request."],
  ["Project explanation","Explain a project architecture to a new teammate.","Start with the goal and follow the data through the components."],
  ["Interview English","Answer a question when you need time to think.","Ask for a moment and outline how you would approach the problem."],
  ["Presentation","Deliver a one-minute update on a delayed project.","Lead with status, the reason and the next decision needed."],
  ["Active listening","Summarize a colleague's proposal before responding.","Paraphrase the idea and check that you understood it."]
];
function makeCatalog() {
  const rows = technical.map(([topic,difficulty,title,answer,example],i)=>({
    id:"tech-"+(i+1),type:"Technical",category:topic,subcategory:topic,difficulty,title,answer,explanation:answer,example,
    followUps:["What trade-off would you consider in a real project?"],tags:[topic,difficulty]
  }));
  for (const [type,items] of [["HR",hr],["Communication",communication]]) {
    items.forEach(([topic,title,guide],i)=>rows.push({id:type.toLowerCase()+"-"+(i+1),type,category:topic,subcategory:topic,
      difficulty:"Beginner",title,answer:guide,explanation:"Use a specific example. "+guide,example:"Structure your response as context, action and result.",
      followUps:["What would you improve next time?"],tags:[topic,type]}));
  }
  const problems = [
    ["Aptitude","Percentage","A ₹800 item is discounted by 15%. What is its sale price?","₹680","₹685|₹720|₹650","15% of 800 is 120. Subtract 120 from 800.","Sale price = price × (1 − discount rate)"],
    ["Aptitude","Simple interest","What is the simple interest on ₹5,000 at 6% per year for 3 years?","₹900","₹1,000|₹300|₹1,800","Multiply 5000 × 0.06 × 3.","SI = principal × rate × time"],
    ["Aptitude","Ratios","Divide 84 in the ratio 3:4. What is the smaller share?","36","32|42|48","Seven equal parts total 84. Each is 12, so three parts equal 36.","Share = total × part / sum of parts"],
    ["Aptitude","Average","Five scores total 360. What is their mean?","72","70|75|80","Divide the total 360 by five scores.","Mean = sum / count"],
    ["Aptitude","Time and work","A worker completes a task in 12 days. What fraction is completed in 3 days at constant speed?","1/4","1/3|1/6|3/4","The worker completes 3/12 of the task.","Work = rate × time"],
    ["Aptitude","Speed","A car travels 150 km in 2.5 hours. What is its average speed?","60 km/h","50 km/h|75 km/h|65 km/h","Divide 150 km by 2.5 hours.","Speed = distance / time"],
    ["Aptitude","Probability","A fair die is rolled once. What is the probability of an even number?","1/2","1/3|1/6|2/3","Three of the six equally likely outcomes are even.","Probability = favourable / possible outcomes"],
    ["Aptitude","HCF and LCM","What is the HCF of 18 and 24?","6","3|8|12","The largest divisor shared by 18 and 24 is 6.",""],
    ["Aptitude","Compound interest","₹1,000 earns 10% annually, compounded annually. What is the balance after two years?","₹1,210","₹1,200|₹1,100|₹1,220","Multiply 1000 by 1.1 twice.","Amount = P(1 + r)^n"],
    ["Aptitude","Geometry","A rectangle has perimeter 30 cm and length 9 cm. What is its width?","6 cm","3 cm|12 cm|21 cm","Half the perimeter is 15 cm. Subtract the length 9 cm.","Perimeter = 2(length + width)"],
    ["Aptitude","Profit and loss","An item costs ₹400 and sells for ₹500. What is the profit percentage?","25%","20%|30%|10%","Profit is 100. Divide by cost 400 and multiply by 100.","Profit % = profit / cost × 100"],
    ["Aptitude","Combinations","How many ways can two people be chosen from five?","10","20|15|25","There are 5 × 4 ordered choices. Divide by 2 for each unordered pair.","nC2 = n(n−1)/2"],
    ["Reasoning","Number series","Find the next term: 3, 6, 12, 24, ?","48","36|42|52","Each term doubles.",""],
    ["Reasoning","Number series","Find the next term: 1, 4, 9, 16, ?","25","20|24|36","The terms are consecutive squares.",""],
    ["Reasoning","Direction sense","You face north, turn right, then turn right again. Which direction do you face?","South","East|West|North","The first turn faces east; the second faces south.",""],
    ["Reasoning","Syllogism","All pens are tools. All tools are objects. What must be true?","All pens are objects","All objects are pens|No pens are objects|All tools are pens","Set inclusion is transitive.",""],
    ["Reasoning","Ranking","Ria is seventh from the top and ninth from the bottom. How many people are there?","15","16|14|17","Add 7 and 9, then subtract one because Ria was counted twice.","Total = top rank + bottom rank − 1"],
    ["Reasoning","Analogy","A keyboard is used to type. A camera is used to do what?","Capture images","Print pages|Play audio|Store files","The relationship is device to primary function.",""]
  ];
  problems.push(
    ["Aptitude","Number system","What is the remainder when 437 is divided by 9?","5","4|6|8","The digit sum is 14. Reducing 14 modulo 9 gives 5.","A number and its digit sum have the same remainder modulo 9."],
    ["Aptitude","Divisibility","Which number is divisible by 11?","418","421|425|436","For 418, the alternating digit sum 4 − 1 + 8 is 11.","A multiple of 11 has alternating digit sum divisible by 11."],
    ["Aptitude","Ratio","A class has 18 students in one group and 24 in another. What is the simplest ratio?","3:4","2:3|4:3|6:7","Divide both terms by their greatest common divisor, 6.",""],
    ["Aptitude","Percentage","A value rises from 80 to 100. What is the percentage increase?","25%","20%|30%|80%","The increase is 20. Divide by the original 80 and multiply by 100.","Percentage change = change / original × 100"],
    ["Aptitude","Average","Four values have mean 12. A fifth value of 22 is added. What is the new mean?","14","15|13|16","The original total is 48. Add 22 and divide 70 by 5.","Mean = total / count"],
    ["Aptitude","Time and work","A can finish a task in 6 days and B in 12 days. How long together at constant rates?","4 days","6 days|9 days|3 days","Their combined daily rate is 1/6 + 1/12 = 1/4 of the task.","Combined time = 1 / combined rate"],
    ["Aptitude","Trains","A 120 m train passes a pole in 6 seconds. What is its speed?","20 m/s","15 m/s|30 m/s|720 m/s","The train travels its length in six seconds. Divide 120 by 6.","Speed = distance / time"],
    ["Aptitude","Boats and streams","A boat moves at 12 km/h in still water and the current is 3 km/h. What is its upstream speed?","9 km/h","15 km/h|12 km/h|6 km/h","Subtract the current speed from the still-water speed.","Upstream speed = boat speed − current speed"],
    ["Aptitude","Mixtures","A 10 litre mixture contains 3 litres of water. What percentage is water?","30%","25%|33%|70%","Divide 3 by 10 and multiply by 100.","Percentage = part / whole × 100"],
    ["Aptitude","Progressions","What is the tenth term of the arithmetic sequence 4, 7, 10, ...?","31","30|34|27","Add nine increments of 3 to the first term 4.","aₙ = a₁ + (n−1)d"],
    ["Aptitude","Probability","A bag has 3 red and 7 blue balls. What is the probability of drawing red once?","3/10","7/10|3/7|1/3","There are 3 red balls among 10 equally likely balls.","Probability = favourable / total"],
    ["Aptitude","Ages","A parent is 36 and a child is 12. In how many years will the parent be twice the child's age?","12","6|18|24","Solve 36 + x = 2(12 + x), giving x = 12.",""],
    ["Aptitude","Mensuration","A circle has radius 7 cm. Using π = 22/7, what is its area?","154 cm²","44 cm²|49 cm²|308 cm²","Multiply 22/7 by 7².","Area = πr²"],
    ["Reasoning","Alphabet series","Find the next letter: A, C, E, G, ?","I","H|J|K","Each step advances two alphabet positions.",""],
    ["Reasoning","Direction sense","You face west and turn left. Which direction do you face?","South","North|East|West","A left turn from west points south.",""],
    ["Reasoning","Classification","Which item is a database engine: PostgreSQL, HTML, CSS, or TCP?","PostgreSQL","HTML|CSS|TCP","PostgreSQL is a database system. The others are web languages or a network protocol.",""],
    ["Reasoning","Ranking","A candidate is fourth from the top and sixth from the bottom. How many candidates are there?","9","10|8|11","Add both ranks and subtract one for the candidate counted twice.","Total = top rank + bottom rank − 1"],
    ["Reasoning","Clock","At exactly 3:00, what angle separates the clock hands?","90°","60°|120°|180°","The minute hand points to 12 and the hour hand to 3, three quarter-hour positions apart.","Each hour position spans 30°."]
  );
  problems.forEach(([type,category,title,answer,wrong,explanation,formula],i)=>{
    const options=[...wrong.split("|")]; const correct=i%4; options.splice(correct,0,answer);
    rows.push({id:"problem-"+(i+1),type,category,subcategory:category,difficulty:"Beginner",title,options,correct,answer,explanation,formula,
      example:"",followUps:[],tags:[category,type],estimatedMinutes:2});
  });
  require("./placementContent").placementRows.forEach(([type,category,title,answer,wrong,explanation,formula],i)=>{
    const options=wrong.split("|"); const correct=i%4; options.splice(correct,0,answer);
    rows.push({id:"placement-"+(i+1),type,category,subcategory:category,difficulty:"Beginner",title,options,correct,answer,explanation,formula,example:"",followUps:[],tags:[category,type],estimatedMinutes:2});
  });
  require("./technicalQuestions").rows.forEach(([category,title,answer,b,c,d,explanation],i)=>{
    const options=[b,c,d];const correct=i%4;options.splice(correct,0,answer);
    rows.push({id:"tq-"+(i+1),type:"Technical",category,subcategory:category,difficulty:"Intermediate",title,answer,options,correct,explanation,example:"",formula:"",followUps:[],tags:[category],estimatedMinutes:2});
  });
  require("./placementExpansion").forEach(([type,category,title,answer,wrong,explanation,formula],i)=>{
    const options=wrong.split("|"),correct=i%4;options.splice(correct,0,answer);
    rows.push({id:"placement-extra-"+(i+1),type,category,subcategory:category,difficulty:"Intermediate",
      title,answer,options,correct,explanation,formula,example:"",followUps:[],tags:[category,type],estimatedMinutes:3});
  });
  require("./technicalExpansion").forEach(([category,title,answer],i)=>{
    rows.push({id:"technical-extra-"+(i+1),type:"Technical",category,subcategory:category,
      difficulty:"Intermediate",title,answer,explanation:answer,example:"",formula:"",followUps:[],tags:[category],estimatedMinutes:2});
  });
  require("./generatedPlacement").makeExpansion().forEach(([type,category,title,answer,wrong,explanation,formula],i)=>{
    const options=wrong.split("|"),correct=i%4;options.splice(correct,0,answer);
    rows.push({id:"generated-placement-"+(i+1),type,category,subcategory:category,difficulty:"Intermediate",
      title,answer,options,correct,explanation,formula,example:"",followUps:[],tags:[category,type],estimatedMinutes:3});
  });
  require("./verbalExpansion").makeVerbal().forEach(([type,category,title,answer,wrong,explanation,formula],i)=>{
    const options=wrong.split("|"),correct=i%4;options.splice(correct,0,answer);
    rows.push({id:"verbal-extra-"+(i+1),type,category,subcategory:category,difficulty:"Intermediate",
      title,answer,options,correct,explanation,formula,example:"",followUps:[],tags:[category,type],estimatedMinutes:1});
  });
  const technicalCards=rows.filter(r=>r.type==="Technical"&&!r.options&&r.example);
  technicalCards.forEach((r,i)=>{
    const prompts=[
      ["Apply the concept", "How would you apply this example in "+r.category+"? "+r.example, r.explanation],
      ["Explain the example", "What does this example illustrate in "+r.category+"? "+r.example, r.answer],
      ["Recall the principle", "State the key principle behind this "+r.category+" example: "+r.example, r.answer]
    ];
    prompts.forEach(([kind,title,answer],j)=>{
      if(i*3+j>=633)return;
      rows.push({id:"tech-card-"+(i*3+j+1),type:"Technical",category:r.category,subcategory:r.category,
        difficulty:r.difficulty,title:kind+" · "+title+" ["+r.title+"]",answer,explanation:r.explanation,
        example:r.example,formula:"",followUps:[],tags:[r.category,"Flashcard"],estimatedMinutes:2});
    });
  });
  return rows;
}
module.exports = { makeCatalog };


