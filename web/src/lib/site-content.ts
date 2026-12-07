/** Public website content. Images are art-directed crops from Unsplash (free licence), stored in /public/images/site. */

export const IMG = {
  hero: "/images/site/hero-students.jpg",
  portraitGirl: "/images/site/portrait-girl.jpg",
  portraitBoy: "/images/site/portrait-boy.jpg",
  studentSenior: "/images/site/student-senior.jpg",
  studentWriting: "/images/site/student-writing.jpg",
  studentsDesk: "/images/site/students-desk.jpg",
  studentsGroup: "/images/site/students-group.jpg",
  studentGirlUniform: "/images/site/student-girl-uniform.jpg",
  teacher: "/images/site/teacher-whiteboard.jpg",
  teacherBooks: "/images/site/teacher-books.jpg",
  teacherGuiding: "/images/site/teacher-guiding.jpg",
  teacherClass: "/images/site/teacher-class.jpg",
  principal: "/images/site/principal.jpg",
  classroom: "/images/site/classroom.jpg",
  classroomEmpty: "/images/site/classroom-empty.jpg",
  computerLab: "/images/site/computer-lab.jpg",
  scienceLab: "/images/site/science-lab.jpg",
  scienceKids: "/images/site/science-kids.jpg",
  library: "/images/site/library.jpg",
  libraryReading: "/images/site/library-reading.jpg",
  campus: "/images/site/campus.jpg",
  campusLawn: "/images/site/campus-lawn.jpg",
  football: "/images/site/sports-football.jpg",
  indoor: "/images/site/sports-indoor.jpg",
  playground: "/images/site/playground.jpg",
  tug: "/images/site/activity-tug.jpg",
  art: "/images/site/art-class.jpg",
  common: "/images/site/common-area.jpg",
  washroom: "/images/site/washroom.jpg",
  accessible: "/images/site/accessible.jpg",
  hallway: "/images/site/hallway.jpg",
  gate: "/images/site/gate.jpg",
  assembly: "/images/site/event-assembly.jpg",
  flag: "/images/site/event-flag.jpg",
  studentFlag: "/images/site/student-flag.jpg",
  studentHijab: "/images/site/student-hijab.jpg",
  teacherHijab: "/images/site/teacher-hijab.jpg",
  teacherEarly: "/images/site/teacher-early.jpg",
  clinic: "/images/site/clinic.jpg",
  robotics: "/images/site/robotics.jpg",
  robotKids: "/images/site/robot-kids.jpg",
  graduation: "/images/site/graduation.jpg",
  cafeteria: "/images/site/cafeteria.jpg",
  music: "/images/site/music-sarangi.jpg",
  violin: "/images/site/music-violin.jpg",
  cricket: "/images/site/cricket-match.jpg",
  cricketKid: "/images/site/cricket-kid.jpg",
  transport: "/images/site/transport.jpg",
  readingClub: "/images/site/reading-club.jpg",
};

export interface Facility {
  key: string;
  title: string;
  caption: string;
  detail: string;
  image: string;
  group: "Learning" | "Sports & play" | "Care & safety";
  stat?: string;
}

export const FACILITIES: Facility[] = [
  { key: "classrooms", title: "Bright, modern classrooms", caption: "Forty-eight rooms, never more than 32 to a class", detail: "Every classroom has natural light, ergonomic desks, a smart board and a reading corner. Pre-primary rooms are carpeted with low shelves so little hands can reach.", image: IMG.classroom, group: "Learning", stat: "48 rooms" },
  { key: "science", title: "Science laboratories", caption: "Separate physics, chemistry and biology labs", detail: "Hands-on practicals from Grade 6, with a lab assistant in every session, fume extraction and a strict safety routine. Younger classes visit for weekly discovery periods.", image: IMG.scienceLab, group: "Learning", stat: "3 labs" },
  { key: "computer", title: "Computer labs", caption: "66 workstations on fibre internet", detail: "Typing, Scratch and Python, digital citizenship and safe internet use — with content filtering and one machine per student.", image: IMG.computerLab, group: "Learning", stat: "66 PCs" },
  { key: "library", title: "A well-stocked library", caption: "11,000 books in English and Urdu", detail: "Weekly library periods, a reading club, story hours for the little ones and QR-based issue and return with every student ID card.", image: IMG.library, group: "Learning", stat: "11k books" },
  { key: "art", title: "Art & activity studios", caption: "Painting, craft, calligraphy and drama", detail: "Studios for art, music and drama with exhibition walls in the corridors. Every child's work is displayed at least once a term.", image: IMG.art, group: "Learning" },
  { key: "sports", title: "Outdoor sports ground", caption: "Football, cricket nets and a 200 m track", detail: "Coached sessions after school, inter-house competitions and an annual sports gala that the whole school looks forward to.", image: IMG.football, group: "Sports & play", stat: "2.5 acres" },
  { key: "indoor", title: "Indoor sports hall", caption: "Badminton, volleyball, table tennis", detail: "A covered hall keeps PE going through Lahore's summers and smog season, with sprung flooring and changing rooms.", image: IMG.indoor, group: "Sports & play" },
  { key: "play", title: "Play & recreation areas", caption: "A soft-floor playground for the early years", detail: "A shaded, fenced playground with rubber flooring for Playgroup to Prep, and separate break-time courts for older students.", image: IMG.playground, group: "Sports & play" },
  { key: "common", title: "Student common areas", caption: "Cafeteria and quiet study corners", detail: "A clean cafeteria serving fresh, nutritionist-planned meals and a quiet study lounge for senior students during free periods.", image: IMG.cafeteria, group: "Care & safety" },
  { key: "music", title: "Music & performing arts", caption: "Instruments, a stage and a recording corner", detail: "Harmonium, tabla, violin and keyboard lessons, a qawwali and choir group, and an auditorium stage that every class performs on at least once a year.", image: IMG.violin, group: "Learning" },
  { key: "stem", title: "STEM & robotics studio", caption: "3D printers, Arduino kits and LEGO robotics", detail: "Students from Grade 4 design, build and code their own projects, and our Olympiad teams train here three afternoons a week.", image: IMG.robotics, group: "Learning", stat: "2 printers" },
  { key: "clinic", title: "Health room & nurse", caption: "A qualified nurse on campus all day", detail: "First aid, medication by parent consent, allergy alerts on every record, vaccination drives with the district health team, and parents called straight away.", image: IMG.clinic, group: "Care & safety" },
  { key: "transport", title: "Safe school transport", caption: "Eight routes, a female attendant on every bus", detail: "GPS-tracked buses and vans, drivers with verified licences and police character certificates, and pickup and drop alerts sent to parents.", image: IMG.transport, group: "Care & safety", stat: "8 routes" },
  { key: "secure", title: "Safe, secure premises", caption: "Gated entry, CCTV and verified pickup", detail: "Guards at every gate, visitor registration, ID-card scanning, and authorized-pickup checks with photo verification before any child leaves.", image: IMG.gate, group: "Care & safety", stat: "24/7 guard" },
  { key: "accessible", title: "Accessible for everyone", caption: "Ramps, rails and a ground-floor resource room", detail: "Step-free access to all ground-floor rooms, handrails on every staircase, an accessible washroom on each floor, and support for children who need it.", image: IMG.accessible, group: "Care & safety" },
  { key: "washrooms", title: "Clean, hygienic washrooms", caption: "Cleaned every two hours, separate for juniors", detail: "Child-height fittings in the junior block, staff-supervised for the early years, soap and water always stocked, and a published cleaning log.", image: IMG.washroom, group: "Care & safety" },
];

export const STAGES = [
  { key: "early", title: "Early Years", range: "Playgroup · Nursery · Prep", age: "Ages 3–5", body: "Play-based learning with phonics, early numeracy, Nazra and lots of hands-on discovery. No marks, no positions — just warm, descriptive feedback.", image: IMG.teacherEarly, points: ["Max 26 children per class", "Two adults in every room", "Descriptive progress reports"] },
  { key: "primary", title: "Primary", range: "Grade 1 – Grade 5", age: "Ages 6–10", body: "Strong foundations in English, Urdu and Mathematics, with science through experiments and a daily reading habit built in.", image: IMG.teacherGuiding, points: ["Weekly library and computer periods", "Daily diary for parents", "Monthly tests with feedback"] },
  { key: "secondary", title: "Middle & Secondary", range: "Grade 6 – Grade 10", age: "Ages 11–16", body: "Subject specialists, practical labs and careful board preparation, with clubs, debating and leadership roles for every student.", image: IMG.studentsDesk, points: ["Separate physics, chemistry, biology labs", "Board exam preparation", "Student portal from Grade 6"] },
];

export const TESTIMONIALS = [
  { quote: "Hamza was shy in his first week. By the end of term he was reading aloud in assembly. The teachers notice every child.", name: "Saima Imran", meta: "Mother of Hamza, Grade 3" },
  { quote: "I get the diary on my phone every afternoon, I pay the fee from the app, and if Ayesha is absent I know before 9 o'clock. It simply works.", name: "Muhammad Imran Qureshi", meta: "Father of Ayesha (7-B) and Hamza (3-A)" },
  { quote: "The science labs are why we chose this school. My daughter now wants to be a doctor — and she has the grades for it.", name: "Dr. Rabia Farooq", meta: "Mother of Zainab, Grade 9" },
];

export const NEWS = [
  { title: "Grade 9 team wins the Lahore Inter-School Science Olympiad", date: "2026-11-21", tag: "Achievement", image: IMG.scienceKids, excerpt: "Our team of four took first place with a low-cost water purification project built in the chemistry lab." },
  { title: "Iqbal Day: students recite 'Lab Pe Aati Hai Dua'", date: "2026-11-09", tag: "Event", image: IMG.assembly, excerpt: "The junior school's choir opened a morning of poetry, speeches and a calligraphy exhibition." },
  { title: "New reading corner opens in the junior library", date: "2026-10-30", tag: "Campus", image: IMG.libraryReading, excerpt: "Eight hundred new picture books in English and Urdu, donated in part by our parent community." },
  { title: "Under-14 cricket team reaches the Lahore schools final", date: "2026-10-18", tag: "Sport", image: IMG.cricket, excerpt: "An unbeaten run through six group matches, led by a century from Grade 8's Ahmed Raza." },
  { title: "Independence Day celebrations", date: "2026-08-14", tag: "Event", image: IMG.studentFlag, excerpt: "Flag hoisting, tableaux by Grade 5 and a cricket match between staff and the senior team." },
];

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Full article bodies for /news/[slug]. Keyed by slugified title so NEWS stays the single list. */
export const NEWS_BODY: Record<string, { author: string; read: string; body: string[]; gallery: string[] }> = {
  [slugify(NEWS[0].title)]: {
    author: "Science Department",
    read: "3 min read",
    gallery: [IMG.scienceLab, IMG.scienceKids, IMG.studentWriting],
    body: [
      "Four Grade 9 students — Zainab Farooq, Hassan Raza, Mahnoor Tariq and Usman Ali — took first place at the Lahore Inter-School Science Olympiad on 21 November, competing against 46 schools from across the city.",
      "Their project, a low-cost water purification unit built from clay, sand, charcoal and a recycled bottle, brought the turbidity of canal water down to drinking-standard levels in under an hour. The judges praised the team's careful measurements and their plan to test the design in two nearby government schools.",
      "The project grew out of a chemistry practical in September. Over eight weeks the team stayed back twice a week in the lab with their teacher, Mr. Nadeem Ashraf, rebuilding the filter eleven times before they were happy with the results.",
      "“The best part was being allowed to fail,” said Zainab. “Every version taught us something.” The team will represent Lahore at the provincial round in February.",
    ],
  },
  [slugify(NEWS[1].title)]: {
    author: "Junior School",
    read: "2 min read",
    gallery: [IMG.assembly, IMG.studentsGroup, IMG.art],
    body: [
      "The junior school marked Iqbal Day with a morning of poetry, speeches and art. The Grade 3 and 4 choir opened the assembly with “Lab Pe Aati Hai Dua”, followed by recitations of Iqbal's poems for children in Urdu and English.",
      "Grade 5 students presented short speeches on Iqbal's message of self-belief (khudi), and the art department displayed more than sixty pieces of calligraphy prepared over the previous fortnight.",
      "Parents were invited to the exhibition in the afternoon. Thank you to everyone who came — the corridor walls will keep the calligraphy up until the winter break.",
    ],
  },
  [slugify(NEWS[2].title)]: {
    author: "Library",
    read: "2 min read",
    gallery: [IMG.libraryReading, IMG.library, IMG.classroom],
    body: [
      "Our junior library now has a reading corner made for small readers: low shelves, floor cushions, and eight hundred new picture books in English and Urdu.",
      "Around a third of the new books were donated by parents during October's book drive. Each one carries a bookplate with the family's name. The rest were bought with this year's library budget, chosen by our Early Years and Primary teachers.",
      "Story hour runs every Wednesday and Friday during the first break, and children can borrow two books a week with their student ID card.",
    ],
  },
  [slugify(NEWS[3].title)]: {
    author: "Sports Department",
    read: "2 min read",
    gallery: [IMG.cricketKid, IMG.cricket, IMG.football],
    body: [
      "Our Under-14 cricket team has reached the final of the Lahore Inter-Schools Cricket Cup after winning all six of its group matches.",
      "The highlight was a 104 not out from Grade 8's Ahmed Raza against a strong Model Town side, followed by four wickets for left-arm spinner Hamid Iqbal in the semi-final.",
      "The team trains three afternoons a week with coach Mr. Tariq Mahmood in the nets on our sports ground. The final is on 12 December at the Gaddafi Stadium practice ground — families are welcome.",
    ],
  },
  [slugify(NEWS[4].title)]: {
    author: "Events Committee",
    read: "2 min read",
    gallery: [IMG.studentFlag, IMG.flag, IMG.tug],
    body: [
      "We celebrated Independence Day with flag hoisting on the front lawn, the national anthem sung by the whole school, and tableaux by Grade 5 on the story of 1947.",
      "The morning ended with the traditional cricket match between staff and the senior team. The students won by four wickets — for the third year running.",
      "Thank you to the parents who helped decorate the campus in green and white, and to our support staff who made the day run smoothly.",
    ],
  },
};

export const FAQ = [
  { q: "When do admissions open?", a: "Admissions for the new session open in January for Playgroup to Grade 9. Mid-year admissions are possible when seats are available — call the front office to check." },
  { q: "Is there an admission test?", a: "Playgroup to Prep have a friendly, informal meeting with the child and parents. From Grade 1 upward there is a short placement test in English, Urdu and Mathematics, set at the previous grade's level." },
  { q: "What documents do I need?", a: "The child's B-Form (or birth certificate), both parents' CNICs, two passport-size photographs, the last school's report card and a School Leaving Certificate where applicable. You can upload scans during online pre-registration." },
  { q: "Do siblings get a discount?", a: "Yes. The second child receives 10% off tuition and the third and later children 15%. Only the single highest concession applies to each fee head — concessions never stack." },
  { q: "How do I pay fees?", a: "Pay at the school counter, at any bank using the challan, through 1Bill / PSID, Easypaisa or JazzCash, or by card from the parent portal. Receipts are sent to your WhatsApp." },
  { q: "Is transport available?", a: "Yes, on eight routes across Gulberg, Model Town, Garden Town, Johar Town and DHA. Every van has a female attendant and parents receive pickup and drop alerts." },
  { q: "What are school timings?", a: "Monday to Thursday 7:50 AM to 1:10 PM, Friday 7:50 AM to 12:00 PM. Summer and winter timings are shared with parents a week before each change." },
  { q: "How will I know how my child is doing?", a: "Through the parent portal and WhatsApp: daily diary at 4 PM, same-morning absence alerts, monthly test results and full report cards after each term, plus a parent–teacher meeting every term." },
];

export const CLUBS = [
  { name: "Debating & Bazm-e-Adab", body: "English and Urdu debates, declamation and poetry — inter-school competitions every term.", image: IMG.studentSenior },
  { name: "Science & Robotics Club", body: "Olympiad training, Arduino builds and the annual science fair.", image: IMG.robotics },
  { name: "Art & Calligraphy", body: "Painting, clay, Urdu and Arabic calligraphy, with an exhibition each spring.", image: IMG.art },
  { name: "Sports academies", body: "Cricket, football, athletics and badminton with qualified coaches.", image: IMG.cricket },
  { name: "Music & Qawwali", body: "Harmonium, tabla, violin and sarangi, a school choir and the annual music evening.", image: IMG.music },
  { name: "Readers' Circle", body: "Book talks, author visits and our junior story hour twice a week.", image: IMG.readingClub },
  { name: "Community service", body: "Tree planting, a winter clothes drive and reading with children at a partner school.", image: IMG.studentsGroup },
];

export const HOUSES = [
  { name: "Iqbal", color: "#8A1D2F", motto: "Khudi — believe in yourself" },
  { name: "Jinnah", color: "#2F5DA8", motto: "Unity, faith, discipline" },
  { name: "Fatima", color: "#2E8B57", motto: "Courage in service" },
  { name: "Sir Syed", color: "#C9851F", motto: "Knowledge lights the way" },
];

export const SCHOOL_DAY = [
  { time: "7:50", title: "Gate & assembly", body: "Guards check ID cards at the gate. Assembly with recitation, the national anthem and a thought for the day." },
  { time: "8:05", title: "Morning lessons", body: "Four 40-minute periods while minds are fresh — English, Mathematics, Science and Urdu." },
  { time: "10:45", title: "Break", body: "Lunch from home or the cafeteria, then the playground and courts, supervised by duty teachers." },
  { time: "11:10", title: "Afternoon periods", body: "Computing, art, PE, library and Islamiat, with labs for the seniors." },
  { time: "1:10", title: "Home time", body: "Verified pickup, transport vans leave from the side gate. Today's diary reaches parents by 4 PM." },
  { time: "2:00", title: "Clubs & coaching", body: "Sports academies, debating and Olympiad training three afternoons a week." },
];
