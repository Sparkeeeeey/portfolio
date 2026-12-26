export const person = {
  first: 'Yoobin',
  last: 'Park',
  email: 'yoobspark@gmail.com',
  linkedin: 'https://www.linkedin.com/in/yoobspark',
  github: 'https://github.com/Sparkeeeeey',
}

export const nav = [
  { label: 'Work', href: '#work' },
  { label: 'Experience', href: '#experience' },
  { label: 'Contact', href: '#contact' },
]

export const socials = [
  { label: 'LinkedIn', href: person.linkedin },
  { label: 'GitHub', href: person.github },
  { label: 'Email', href: `mailto:${person.email}` },
]

export type Media = { src: string; alt: string; caption?: string; video?: boolean; poster?: string }

export type Project = {
  id: string
  title: string
  context: string
  date: string
  team: string
  summary: string
  problem?: string
  did: string[]
  result?: string
  skills: string[]
  cover?: Media
  /** Shown in the featured tile at the top of the home page (first project only); falls back to cover, then thumb */
  feature?: Media
  gallery: Media[]
  /** The one picture used on the home page */
  thumb: Media
  /** One line under the title on the home page */
  blurb: string
  status?: string
  logos?: { src: string; alt: string }[]
}

export const projects: Project[] = [
  {
    id: 'actuators',
    thumb: { src: '/img/act-hero.webp', alt: 'CAD models of the planetary, cycloidal and capstan actuators' },
    blurb: 'Three robot joints built around one motor, to find the best gearbox',
    status: 'In progress',
    title: 'Actuators',
    context: 'Robot joint design and comparison',
    date: 'Dec 2026 – present',
    team: 'Solo project',
    summary:
      'Three robot joints that share one motor, one controller and one base: planetary, cycloidal and capstan. Only the gearbox changes, so the tests will show which one works best in a 3D-printed robot arm.',
    feature: {
      src: '/img/act-featured.mp4',
      alt: 'Animation of the planetary actuator: the parts slide together, the gears turn, and it comes apart again',
      video: true,
      poster: '/img/act-featured.webp',
    },
    did: [],
    skills: ['Onshape', 'Gear design', 'Tolerancing', 'Bearing fits', 'Design for 3D printing', 'Brushless motors'],
    gallery: [],
  },
  {
    id: 'testing-rig',
    thumb: { src: '/img/rig-hero.webp', alt: 'Completed pneumatic testing rig' },
    blurb: 'Pneumatic rig that ran 1 million test cycles in two weeks',
    title: 'Product Testing Rig',
    context: 'Rifton Equipment · Mechanical Design Intern',
    date: 'May – Aug 2026',
    team: 'Solo project',
    summary:
      'A pneumatic test rig with an integrated load cell that puts medical products through repeatable, controlled loading cycles against industry standards.',
    problem: "Rifton's design lab needed more in-house capability to validate medical products against industry testing standards.",
    did: [
      'Modeled the full rig in SolidWorks, adjustable across multiple axes so it can be set up for different products, then took it through design review with the lead engineer.',
      'Fabricated it with CNC machining, laser cutting and shop tools.',
      'Wired all electronics and pneumatics: an 80 mm bore cylinder on a 100 psi supply (about 780 lbf theoretical push force) driving through a load cell that measures force during testing.',
      'Set the controls up for 24/7 running, with automatic email alerts when a test faults.',
      'Documented every circuit in TinyCAD wiring diagrams so other engineers can maintain and modify the rig.',
    ],
    result: 'Ran 1 million test cycles on a new product component in two weeks. As the second rig in the lab it doubled testing capacity, and it is still in service today.',
    skills: ['SolidWorks', 'Design review', 'CNC machining', 'Laser cutting', 'Pneumatics', 'Control wiring', 'Load cell', 'TinyCAD'],
    cover: { src: '/img/rig-hero.webp', alt: 'Completed pneumatic testing rig installed in its frame', caption: 'The finished rig, wired and installed.' },
    gallery: [
      { src: '/img/rig-cad.webp', alt: 'SolidWorks model of the testing rig', caption: 'SolidWorks model, used as the reference and parts list.' },
      { src: '/img/rig-start.webp', alt: 'Early assembly of the rig', caption: 'Early assembly.' },
      { src: '/img/rig-frame.webp', alt: 'Rig mounted in its frame', caption: 'Mounted in the frame.' },
      { src: '/img/rig-wiring.webp', alt: 'TinyCAD pneumatic wiring diagram', caption: 'Pneumatic wiring diagram in TinyCAD.' },
    ],
  },
  {
    id: 'barn',
    thumb: { src: '/img/barn-exterior.webp', alt: 'Finished timber frame barn' },
    blurb: '100 by 40 foot barn with a hand-cut frame',
    title: 'Timber Frame Barn',
    context: 'Farm build',
    date: '2018 – 2023',
    team: 'Crew of about 10',
    summary: 'A timber frame barn, about 100 by 40 feet, with a hand-cut frame made from lumber the crew harvested.',
    did: [
      'Helped set the rebar for the concrete footings, piers and slab.',
      'Cut and fitted many of the frame’s joints by hand with chisels and hand drills, including pegged scarf and post-and-beam joints.',
      'Worked across most of the build with a crew of around 10; roofing, electrical and plumbing were done by others.',
    ],
    skills: ['Timber framing', 'Joinery', 'Rebar', 'Concrete prep', 'Hand tools', 'Crew work'],
    cover: { src: '/img/barn-exterior.webp', alt: 'Finished timber frame barn with dark board-and-batten siding', caption: 'The finished barn.' },
    gallery: [
      { src: '/img/barn-scarf.webp', alt: 'Wedged and pegged scarf joint in a timber beam, with a diagonal brace', caption: 'Wedged and pegged scarf joint joining two beam timbers, with a diagonal brace below.' },
      { src: '/img/barn-post.webp', alt: 'Pegged post-and-beam joint', caption: 'Pegged post-and-beam joint.' },
      { src: '/img/barn-aisle.webp', alt: 'Inside the finished barn, with timber posts and horse stalls', caption: 'Inside the barn.' },
    ],
  },
  {
    id: 'door-closer',
    thumb: { src: '/img/door-final.webp', alt: 'Installed door closer' },
    blurb: 'Pneumatic closer that shuts and locks a door by itself',
    title: 'Self-Closing Door',
    context: 'Access-control mechanism',
    date: 'Jun – Aug 2026',
    team: 'Solo project',
    summary: 'A piston-actuated closer with a timing relay and limit switch that automatically closes and locks a restricted-access door.',
    problem: 'A restricted room was at risk of being left open and accessible whenever the door was not closed properly.',
    did: [
      'Modeled the mechanism and its mounting in SolidWorks.',
      'Checked fit and motion with a 3D-printed proof of concept before making final parts.',
      'Built a welded mounting bracket and installed a piston-actuated closer with latches.',
      'Used a limit switch and an adjustable timing relay (1 second to 10 hours, set to 30 minutes) so the door closes and locks by itself.',
    ],
    result: 'The room can no longer be left accessible by accident.',
    skills: ['SolidWorks', 'Rapid prototyping', '3D printing', 'Fabrication', 'Pneumatics', 'Relay logic'],
    cover: { src: '/img/door-closing.mp4', alt: 'Video of the door closing automatically', caption: 'The closer in action.', video: true, poster: '/img/door-final.webp' },
    gallery: [
      { src: '/img/door-cad2.webp', alt: 'SolidWorks assembly of the door closer', caption: 'SolidWorks assembly.' },
      { src: '/img/door-proto.webp', alt: '3D-printed proof of concept', caption: '3D-printed proof of concept.' },
      { src: '/img/door-bracket.webp', alt: 'Welded mounting bracket', caption: 'Welded mounting bracket.' },
      { src: '/img/door-final.webp', alt: 'Installed door closer', caption: 'Installed.' },
    ],
  },
  {
    id: 'air-motor',
    thumb: { src: '/img/motor-quarter.webp', alt: 'Assembled pneumatic motor' },
    blurb: 'Two-stroke motor machined on a mill and lathe',
    title: 'Air-Powered Motor',
    context: 'Machining project',
    date: '',
    team: 'Solo project',
    summary: 'A two-stroke pneumatic motor with every part machined on a Bridgeport manual mill and a lathe.',
    problem: 'The parts needed tight tolerances to seal and run smoothly on compressed air.',
    did: [
      'Machined every component on a Bridgeport manual mill and a lathe.',
      'Held tight tolerances through careful setup, measurement and fitting.',
      'Assembled and tuned the motor until it ran.',
    ],
    skills: ['Manual milling', 'Lathe', 'Precision measurement', 'Tolerancing', 'Assembly'],
    cover: { src: '/img/motor-quarter.webp', alt: 'Assembled pneumatic motor', caption: 'The assembled motor.' },
    gallery: [
      { src: '/img/motor-parts.webp', alt: 'Machined motor parts before assembly', caption: 'All machined parts, before assembly.' },
      { src: '/img/motor-front.webp', alt: 'Front view of the motor', caption: 'Front view.' },
      { src: '/img/motor-back.webp', alt: 'Back view of the motor', caption: 'Back view.' },
      { src: '/img/motor-side.webp', alt: 'Side view of the motor', caption: 'Side view.' },
    ],
  },
  {
    id: 'vex',
    thumb: { src: '/img/vex-worlds-robot.webp', alt: 'Team 78792E competition robot' },
    blurb: 'State champions, 2nd in the world in driver skills',
    logos: [
      { src: '/img/logos/vex.png', alt: 'VEX Robotics' },
      { src: '/img/logos/mount-academy.png', alt: 'The Mount Academy' },
    ],
    title: 'VEX Robotics, Team 78792E',
    context: 'Mount Academy MARS · Captain, design lead & programmer',
    date: '',
    team: 'Team captain',
    summary:
      'Competition robots our team designed, built and programmed. We won the 2024 Southern New York State Championship and competed at the VEX World Championship.',
    problem: 'Each season brings a new game: design a robot that scores reliably under match pressure and can run a fully autonomous skills routine.',
    did: [
      'Led the team as captain and design lead, taking each robot from concept and CAD through build, testing and iteration.',
      'Programmed the robot in C++, including the autonomous skills routines.',
      'Won Tournament Champion and Robot Skills Challenge Champion at the 2024 Southern New York State Championship.',
      'Ranked 2nd in the world in driver skills and #7 of 6,383 teams in combined skills in the final 2023–24 standings, and competed at the VEX World Championship.',
    ],
    result: '2024 Southern New York State Champions, 2nd in the world in driver skills, #7 in combined skills.',
    skills: ['Mechanical design', 'CAD', 'C++', 'Autonomous programming', 'Prototyping', 'Leadership'],
    cover: {
      src: '/img/vex-worlds-match.mp4',
      alt: 'Round of 16 match at the 2024 VEX World Championship',
      caption: 'Round of 16 match, 2024 VEX World Championship (Arts Division), with 78792E on the red alliance. Unmute for sound.',
      video: true,
      poster: '/img/vex-worlds-match-poster.webp',
    },
    gallery: [
      { src: '/img/vex-state.webp', alt: 'Robot with the 2024 state championship banners', caption: '2024 Southern NY State Championship: Tournament Champion + Robot Skills Champion.' },
      { src: '/img/vex-worlds.webp', alt: 'Team at the VEX World Championship', caption: 'At the VEX World Championship.' },
      { src: '/img/vex-robot.webp', alt: 'Side view of the competition robot', caption: 'Competition robot, side view.' },
      { src: '/img/vex-worlds-robot.webp', alt: 'Robot at the World Championship pit', caption: 'Team 78792E at Worlds.' },
      { src: '/img/vex-drive.webp', alt: 'Drivetrain gearing detail', caption: 'Drivetrain gearing.' },
      { src: '/img/vex-awards.webp', alt: 'Shelf of VEX trophies', caption: 'The trophy shelf.' },
    ],
  },
]

/** Logo files live in public/img/logos/. If a file is missing, a monogram shows instead. */
export const experience = [
  {
    years: '2026',
    org: 'Rifton Equipment',
    logo: '/img/logos/rifton.png',
    role: 'Mechanical Design Intern',
    place: 'Rifton, NY',
    points: [
      'Designed in SolidWorks and fabricated a second modular rig to test medical equipment against industry standards, doubling testing capacity.',
      'Integrated an 80 mm bore pneumatic piston with a load cell and ran 1 million test cycles in two weeks.',
      'Wired pneumatic control electronics for repeatable test cycles and documented every circuit in TinyCAD.',
    ],
  },
  {
    years: '2025 – 2026',
    org: 'The City College of New York',
    logo: '/img/logos/ccny.png',
    role: 'Undergraduate Research Assistant (Prof. David Crismond)',
    place: 'Manhattan, NY',
    points: [
      'Explored neural-network behavior with machine-learning tools such as Google Teachable Machine, varying training cycles and subject appearance.',
      'Worked with a team to analyze training processes, model accuracy and learning patterns across AI systems.',
    ],
  },
  {
    years: '2025',
    org: 'Community Playthings',
    logo: '/img/logos/community-playthings.png',
    role: 'Manufacturing Intern',
    place: 'Esopus, NY',
    points: [
      'Redesigned the packaging and shipping method for a product, cutting packaging cost 15% after testing and validation.',
      'Worked across assembly, quality inspection and shipping/logistics.',
    ],
  },
  {
    years: '2024 – 2025',
    org: 'Play Ideas Robotics',
    logo: '/img/logos/play-ideas.png',
    role: 'Robotics Instructor',
    place: 'Manhattan, NY',
    points: [
      'Taught 4 students mechanical design, CAD, C++ and control systems in hands-on lessons.',
      'Mentored students through the full robot design cycle, from CAD to system integration.',
    ],
  },
]

export const extras = {
  education: {
    logo: '/img/logos/ccny.png',
    school: 'The City College of New York',
    sub: 'Grove School of Engineering',
    degree: 'B.E. Mechanical Engineering',
    years: '2024 – 2028',
    clubs: [
      { name: 'Baja SAE' },
      { name: 'AIAA', logo: '/img/logos/aiaa.png' },
      { name: 'Robotics' },
      { name: 'ASME' },
    ] as { name: string; logo?: string }[],
  },
  award: {
    logo: '/img/logos/vex.png',
    title: 'VEX Robotics: Southern New York State Champions',
    detail: 'Team captain, design lead and programmer. 2nd worldwide in driver skills, #7 of 6,383 teams in combined skills.',
    year: '2024',
  },
  skills: [
    { group: 'CAD & design', items: 'SolidWorks, Onshape, Fusion 360, Inventor, GD&T, DFM' },
    { group: 'Fabrication', items: 'CNC & manual milling, lathe, laser cutting, 3D printing, tube fabrication' },
    { group: 'Systems', items: 'Pneumatics, control wiring, load cells, TinyCAD' },
    { group: 'Programming', items: 'C++, Python, MATLAB, Java' },
  ],
}
