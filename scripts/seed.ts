// Fills the directory with starter entries so it is not empty on day one.
// These are written from general knowledge, not first-hand accounts, and the pay is a rough
// estimate. The site labels them that way. Safe to run twice: existing titles are skipped.
import { db } from "../lib/db.ts";

type Seed = [
  title: string, summary: string, description: string, collar: "white" | "blue", type: string,
  workplace: "field" | "office" | "hybrid" | "remote", degree: 0 | 1, certifications: string,
  payMin: number, payMax: number, locations: string, steps: string[],
];

const seeds: Seed[] = [
  ["Tea taster", "Sips hundreds of cups a day to grade, price and blend tea.",
    "You slurp tea from a long row of cups, judge the leaf, liquor and aroma, and decide what a batch is worth or what it should be blended with. Mornings are for tasting. Afternoons go to auctions, garden reports and blend sheets.",
    "white", "Production", "office", 1, "", 30000, 150000, "Kolkata, Siliguri, Guwahati, Coonoor",
    ["Finish a degree. Science, agriculture or food technology helps, but is not always required.", "Apply to tea companies, brokers and auction houses as a trainee or assistant.", "Pass a basic palate and smell test at the interview.", "Train beside a senior taster for a few years until your grading matches theirs."]],
  ["Foley artist", "Makes the footsteps, punches and rustling cloth you hear in films.",
    "You watch a scene on loop and perform its sounds live into a microphone, using shoes, gravel, old leather and vegetables. One film can take a week or more of long studio days.",
    "white", "Creative", "office", 0, "", 25000, 120000, "Mumbai, Chennai, Hyderabad, Kochi",
    ["Learn the basics of recording and sound editing.", "Visit post-production sound studios and ask to assist.", "Spend months handling props and watching a working artist.", "Take on small scenes, then short films, then features."]],
  ["Diamond polisher", "Cuts and polishes rough stones into finished diamonds.",
    "You hold a stone against a spinning wheel and work facet by facet, checking through a loupe. Most units pay per piece, so speed and low breakage decide what you earn.",
    "blue", "Skilled trade", "office", 0, "", 15000, 60000, "Surat, Mumbai, Bhavnagar",
    ["Join a polishing unit or a short training course as a learner.", "Start on simple facets and low-value stones.", "Move to better stones as your breakage falls.", "Learn planning or grading software for the higher-paid roles."]],
  ["Wind turbine technician", "Climbs 100-metre towers to keep turbines spinning.",
    "You climb with tools and a harness, check bolts, oil, brakes and electronics, and find out why a machine stopped. Work follows the wind season and sites are remote.",
    "blue", "Skilled trade", "field", 0, "Working-at-height safety training, such as GWO", 18000, 55000, "Tamil Nadu, Gujarat, Karnataka, Rajasthan",
    ["Complete an ITI or diploma in electrical or mechanical work.", "Pass a medical check for working at height.", "Apply to turbine makers and their maintenance contractors.", "Finish safety training, usually arranged by the employer."]],
  ["Rubber tapper", "Cuts rubber trees before dawn to collect latex.",
    "You start in the dark, when latex flows best. You shave a thin strip of bark from each tree, collect the cups later, and set the latex into sheets. The cut must be exact or the tree suffers.",
    "blue", "Production", "field", 0, "", 12000, 30000, "Kerala, Tripura, Kanyakumari",
    ["Learn the cut from a working tapper or a Rubber Board training programme.", "Practise on old trees.", "Agree a block of trees and a daily rate with an estate or smallholder."]],
  ["Loco pilot", "Drives passenger and goods trains for Indian Railways.",
    "You begin as an assistant, calling signals and watching the engine beside a senior driver. Duties come at odd hours and take you away from home, and you must know each route before you drive it.",
    "blue", "Government", "field", 0, "ITI trade certificate or engineering diploma", 40000, 120000, "All India",
    ["Complete an ITI trade or diploma accepted in the railway notice.", "Apply when the Railway Recruitment Board opens Assistant Loco Pilot posts.", "Clear the computer-based tests and aptitude test.", "Pass document checks and a strict eyesight and medical exam.", "Complete railway training, then start as an assistant."]],
  ["Medical coder", "Turns doctors' notes into billing codes for hospitals abroad.",
    "You read patient records and assign the standard code for every diagnosis and procedure. Accuracy targets are high, and many teams work from home after training.",
    "white", "Healthcare", "hybrid", 1, "CPC or a similar coding certificate, often preferred", 18000, 80000, "Chennai, Hyderabad, Bengaluru, Coimbatore",
    ["Finish a life science, nursing or pharmacy degree.", "Study anatomy, medical terms and the ICD and CPT code sets.", "Apply for fresher batches at healthcare services companies.", "Take a certification exam to move to better pay."]],
  ["Attar distiller", "Turns flowers, spices and baked earth into perfume oil.",
    "You pack petals into copper stills, seal them with clay and feed the fire for hours, judging the heat by touch and smell. Kannauj is even known for an attar that smells like first rain.",
    "blue", "Production", "field", 0, "", 12000, 40000, "Kannauj",
    ["Find work at a distillery. Many are family-run, so an introduction helps.", "Start by loading, firing and cleaning the stills.", "Learn when to cool, drain and refill from the senior distiller.", "Take charge of your own stills after several seasons."]],
  ["Indian Sign Language interpreter", "Carries conversation between deaf and hearing people.",
    "You interpret in classrooms, courts, hospitals, offices and on video calls. It is tiring, so long events use two interpreters who swap.",
    "white", "Service", "hybrid", 0, "Diploma in Indian Sign Language Interpretation", 20000, 70000, "Delhi, Mumbai, Indore, Kolkata",
    ["Learn Indian Sign Language and spend time with the deaf community.", "Complete a recognised interpreting diploma.", "Register with the Rehabilitation Council of India where the role asks for it.", "Begin with schools and NGOs, then add events and video work."]],
  ["Commercial diver", "Welds, inspects and repairs things under water.",
    "You work on ship hulls, jetties, dams and offshore platforms, often in poor visibility. The team on the surface watches your air and time. Pay jumps for offshore work.",
    "blue", "Skilled trade", "field", 0, "Commercial diving certificate and a diving medical", 40000, 200000, "Mumbai, Kochi, Visakhapatnam, Goa",
    ["Get fit and pass a diving medical.", "Train at a recognised commercial diving school. Recreational scuba is not enough.", "Join an inshore contractor as a tender or trainee.", "Log dives and add welding or inspection skills for offshore work."]],
  ["Bug bounty hunter", "Gets paid by companies for finding holes in their security.",
    "You test apps and websites that have invited researchers, then write a clear report. You are paid per valid bug, so some months bring nothing. You must stay inside each programme's rules.",
    "white", "Technology", "remote", 0, "", 10000, 300000, "All India",
    ["Learn how the web works, then the common vulnerabilities.", "Practise on legal training labs.", "Join a bounty platform and read each programme's scope.", "Send clear, reproducible reports and build a public record."]],
  ["Drone pilot", "Flies drones for farms, surveys, weddings and inspections.",
    "You plan flights, check airspace, fly, and hand over photos, maps or a sprayed field. Farm work follows the crop season. Survey work is steadier.",
    "blue", "Technology", "field", 0, "DGCA Remote Pilot Certificate", 20000, 80000, "All India",
    ["Meet the age and schooling rules for remote pilot training.", "Train at a DGCA-authorised school and get your certificate.", "Choose a line of work: farming, mapping, film or inspection.", "Join an operator to gain hours before you buy your own drone."]],
  ["Air traffic controller", "Keeps aircraft safely apart in the sky and on the runway.",
    "You give pilots short, exact instructions from a tower or radar room. Shifts cover day and night, with set breaks because the focus is intense.",
    "white", "Government", "office", 1, "ATC training, a rating and a medical certificate", 80000, 200000, "Delhi, Mumbai, Chennai, Kolkata",
    ["Get a science degree with physics and maths, or an engineering degree.", "Apply when Airports Authority of India advertises Junior Executive (ATC) posts.", "Clear the online exam, voice test and medical.", "Complete training and qualify on the job at your airport."]],
  ["Medical representative", "Meets doctors all day to explain and sell medicines.",
    "You cover a fixed territory, wait outside clinics, and get a few minutes with each doctor. Targets are monthly, and incentives can be a big part of pay.",
    "white", "Sales", "field", 1, "", 20000, 60000, "All India",
    ["Finish a degree. Pharmacy or science is preferred.", "Apply to pharma companies or walk in to their hiring days.", "Show at the interview that you can explain a product simply.", "Complete product training and take on a territory."]],
  ["Railway station manager", "Runs a station: trains, staff, safety and angry passengers.",
    "You authorise train movements, handle delays and emergencies, and lead the station staff through round-the-clock shifts.",
    "white", "Management", "field", 1, "", 45000, 130000, "All India",
    ["Finish any degree.", "Apply for Station Master posts through the Railway Recruitment Board.", "Clear the computer tests, aptitude test and medical.", "Train, then start at a smaller station and get promoted."]],
  ["Court stenographer", "Records every word spoken in court, at speaking speed.",
    "You take dictation in shorthand or on a machine and turn it into a clean typed record or order the same day.",
    "white", "Government", "office", 1, "Shorthand and typing speed certificate", 35000, 100000, "All India",
    ["Learn shorthand and practise daily until you reach the required speed.", "Watch High Court and district court recruitment notices.", "Clear the written exam and the dictation test.", "Join and learn legal vocabulary on the job."]],
  ["Subtitler", "Writes the words at the bottom of films and shows.",
    "You time each line to speech, translate the meaning rather than the words, and fit it all in two short lines. Most work is freelance and paid by the minute of video.",
    "white", "Creative", "remote", 0, "", 15000, 60000, "All India",
    ["Be excellent in at least two languages.", "Learn a free subtitle editor and the usual reading-speed limits.", "Make samples from openly licensed videos.", "Take the entry tests that localisation companies set."]],
  ["Silk reeler", "Unwinds cocoons into a single thread of raw silk.",
    "You soften cocoons in hot water, find the end of each filament and join several onto the reel without a break. Your eye for quality sets the price of the thread.",
    "blue", "Production", "office", 0, "", 10000, 25000, "Ramanagara, Sidlaghatta, Dharmavaram",
    ["Start as a helper in a reeling unit near a cocoon market.", "Learn to cook, brush and join filaments.", "Take a short course from a state sericulture department.", "Run your own basin, or set up a small unit."]],
  ["Golf caddie", "Carries the bag, reads the greens and calms the golfer.",
    "You walk the course for hours, suggest clubs, read slopes and find lost balls. You are usually paid per round, and regular players tip.",
    "blue", "Service", "field", 0, "", 10000, 40000, "Delhi, Gurugram, Bengaluru, Kolkata",
    ["Ask the caddie master at a golf club about openings.", "Shadow experienced caddies and learn the rules.", "Pass the club's caddie training or grading.", "Build regulars who ask for you by name."]],
  ["Gemmologist", "Tells real gems from fakes and says what they are worth.",
    "You examine stones under a microscope, test how they bend light, and write a grading report that buyers rely on.",
    "white", "Skilled trade", "office", 0, "Gemmology diploma or certificate", 20000, 90000, "Jaipur, Mumbai, Surat",
    ["Complete a gemmology course with plenty of practical stone testing.", "Intern at a grading lab, trader or jewellery house.", "Handle as many stones as you can.", "Specialise in diamonds, coloured stones or pearls."]],
  ["Forest guard", "Patrols the jungle on foot to protect trees and animals.",
    "You walk a beat every day, look for snares, fires and illegal cutting, record animal signs and handle conflict when wildlife enters a village.",
    "blue", "Government", "field", 0, "", 25000, 55000, "Madhya Pradesh, Uttarakhand, Assam, Karnataka",
    ["Pass Class 12, or the level your state asks for.", "Apply through the state forest department's recruitment.", "Clear the written exam and the running or walking test.", "Complete forest school training and take a beat."]],
  ["Plant head", "Answers for everything a factory makes, spends and breaks.",
    "You lead production, quality, maintenance and safety. The day starts on the shop floor and ends with cost sheets, audits and people problems.",
    "white", "Leadership", "office", 1, "", 200000, 600000, "Pune, Chennai, Ahmedabad, Jamshedpur",
    ["Start as a graduate engineer on a shop floor.", "Run a shift, then a department such as production or quality.", "Take a role with a full cost and people budget.", "Move up as deputy plant head. This often takes 15 years or more."]],
  ["Dark store manager", "Runs the hidden shop behind 10-minute deliveries.",
    "You manage pickers, stock and riders inside a small warehouse closed to the public. Every minute of delay shows on a screen, and evenings are the rush.",
    "white", "Operations", "office", 1, "", 30000, 70000, "Bengaluru, Mumbai, Delhi, Gurugram, Hyderabad",
    ["Get a year or two in retail, warehousing or delivery operations.", "Apply to quick-commerce companies as a shift lead or store manager.", "Show that you can plan rosters and control stock loss.", "Train at a running store before you take your own."]],
  ["Voice-over artist", "Lends a voice to ads, phone menus, cartoons and audiobooks.",
    "You read scripts at home or in a studio, often in several styles, and send clean audio by the deadline. Regional languages are in steady demand.",
    "white", "Creative", "remote", 0, "", 15000, 150000, "All India",
    ["Practise reading aloud and record yourself every day.", "Set up a quiet corner and a decent microphone.", "Record a one-minute demo for each style and language.", "Send demos to studios and agencies, and audition online."]],
];

db()
  .prepare("INSERT INTO users (email, name, password) VALUES ('starter@invalid', 'Starter list', ':') ON CONFLICT DO NOTHING")
  .run();
const owner = db().prepare("SELECT id FROM users WHERE email = 'starter@invalid'").get()!.id;

const exists = db().prepare("SELECT 1 FROM jobs WHERE starter = 1 AND title = ?");
const insert = db().prepare(
  `INSERT INTO jobs (title, summary, description, collar, type, workplace, degree, certifications,
     pay_min, pay_max, locations, steps, updated_at, user_id, starter, status)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'approved')`,
);

// The time offsets shuffle the order, so similar jobs do not sit together.
let added = 0;
const now = Date.now();
seeds.forEach((seed, i) => {
  if (exists.get(seed[0])) return;
  const steps = seed[11];
  const fields = seed.slice(0, 11) as (string | number)[];
  insert.run(...fields, JSON.stringify(steps), now - ((i * 7) % seeds.length) * 1000, owner);
  added++;
});
console.log(`Added ${added} starter entries.`);
