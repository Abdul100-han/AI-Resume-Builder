/* eslint-env node */
// Demo data for the Kano State Polytechnic case study (Supabase).
//
//   npm run seed            insert anything that is missing (safe to run repeatedly)
//   npm run seed -- --reset also restore demo records that were edited during testing
//
// Only records owned by this script are touched: vacancies are matched by title + company,
// students by their demo email, and CVs by a fixed resumeId. Nothing else is deleted.
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import connectDB, { getSupabase } from './config/db.js'
import { ensureAdmin } from './controllers/authController.js'
import { jobToRow, resumeToRow, unwrap, userToRow } from './lib/mappers.js'

dotenv.config()

const RESET = process.argv.includes('--reset')
const INSTITUTION = 'Kano State Polytechnic'
// Sign-in password for every demo student. Must match DEMO_PASSWORD in src/profile/DemoAccounts.jsx.
const DEMO_STUDENT_PASSWORD = 'Student123!'

// Company names are fictional.
const JOBS = [
  {
    jobTitle: 'Junior Software Developer',
    company: 'Gidan Tech Solutions Ltd',
    description:
      'Kano-based software house building school management and payment platforms for clients across Northern Nigeria. '
      + 'You will build React front-ends and Node.js REST APIs backed by MongoDB, write clean code with Git, '
      + 'and work with senior developers in an agile team. Open to ND/HND Computer Science or Software Engineering graduates.',
    requiredSkills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Git'],
  },
  {
    jobTitle: 'IT Support & Network Technician',
    company: 'Bompai Logistics Ltd',
    description:
      'Support 60+ staff at our Bompai Industrial Estate office in Kano. Install and maintain computers, printers, '
      + 'LAN/Wi-Fi networks and CCTV, troubleshoot hardware and Windows issues, and set up user accounts. '
      + 'ND/HND in Computer Science, Computer Engineering or Electrical Engineering preferred.',
    requiredSkills: ['Computer Networking', 'Troubleshooting', 'Windows', 'Hardware Maintenance', 'Microsoft Office'],
  },
  {
    jobTitle: 'Web Developer',
    company: 'Arewa Creative Studio',
    description:
      'Digital agency in Kano designing websites for SMEs, schools and NGOs. Build responsive websites with HTML, CSS '
      + 'and JavaScript, customise WordPress themes, and maintain PHP/MySQL back-ends. Portfolio of personal or SIWES projects required.',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'PHP', 'MySQL', 'WordPress'],
  },
  {
    jobTitle: 'Data & Operations Analyst',
    company: 'Kurmi Agro-Allied Ltd',
    description:
      'Agro-processing company in Kano and Jigawa. Clean and analyse sales, procurement and warehouse data, '
      + 'build weekly dashboards for management, and write SQL queries against our inventory database. '
      + 'HND in Statistics, Computer Science, Accountancy or Business Administration.',
    requiredSkills: ['Excel', 'SQL', 'Data Analysis', 'Power BI', 'Communication'],
  },
  {
    jobTitle: 'Electrical & Systems Trainee',
    company: 'Dala Power Engineering Ltd',
    description:
      'Graduate trainee programme in Kano. Assist engineers with building wiring, solar PV and inverter installations, '
      + 'panel maintenance and fault finding. Read electrical drawings and follow HSE safety procedures. '
      + 'ND/HND in Electrical/Electronic Engineering.',
    requiredSkills: ['Electrical Installation', 'Solar PV Installation', 'AutoCAD', 'Troubleshooting', 'Safety Procedures'],
  },
  {
    jobTitle: 'Digital Marketing & Content Officer',
    company: 'Sahel Media Services',
    description:
      'Media and advertising firm in Kano serving brands across the North. Plan social media campaigns, write and edit '
      + 'English and Hausa content, design graphics in Canva, and report on engagement. '
      + 'ND/HND in Mass Communication or Business Administration.',
    requiredSkills: ['Social Media Marketing', 'Content Writing', 'Canva', 'SEO', 'Communication'],
  },
]

const STUDENTS = [
  {
    email: 'aisha.bello@demo.local',
    resumeId: 'demo-aisha-bello-cv',
    template: 'modern',
    themeColor: '#0f6b5e',
    profile: {
      fullName: 'Aisha Musa Bello',
      department: 'Computer Science',
      academicStatus: 'Final-Year Student',
      graduationYear: '2026',
      targetRoles: 'Junior Software Developer, Web Developer',
      skillsSummary: 'JavaScript, React, Node.js, MongoDB, HTML, CSS, Git, MySQL',
    },
    resume: {
      jobTitle: 'Junior Software Developer',
      phone: '+234 803 000 0001',
      address: 'Kano, Nigeria',
      summery:
        'Final-year HND Computer Science student at Kano State Polytechnic with hands-on experience building web '
        + 'applications in React and Node.js. Built a student result portal for my final-year project and completed '
        + 'SIWES as a junior web developer. Looking for a junior developer role in Kano.',
      experience: [
        {
          title: 'SIWES Trainee – Web Development',
          companyName: 'Gidan Tech Solutions Ltd',
          city: 'Kano',
          state: 'Kano State',
          startDate: '2024-06',
          endDate: '2024-11',
          currentlyWorking: false,
          workSummery:
            '<ul><li>Built React components for a school fees payment dashboard</li>'
            + '<li>Wrote Node.js/Express REST endpoints and MongoDB queries</li>'
            + '<li>Used Git and GitHub for code reviews with the team</li></ul>',
        },
      ],
      education: [
        {
          universityName: INSTITUTION,
          degree: 'HND',
          major: 'Computer Science',
          startDate: '2024',
          endDate: '2026',
          description: 'Final-year project: AI-assisted CV builder with NLP job matching.',
        },
        {
          universityName: INSTITUTION,
          degree: 'ND',
          major: 'Computer Science',
          startDate: '2021',
          endDate: '2023',
          description: 'Upper Credit.',
        },
      ],
      skills: [
        { name: 'JavaScript', rating: 4 },
        { name: 'React', rating: 4 },
        { name: 'Node.js', rating: 3 },
        { name: 'MongoDB', rating: 3 },
        { name: 'HTML', rating: 5 },
        { name: 'CSS', rating: 4 },
        { name: 'Git', rating: 3 },
        { name: 'MySQL', rating: 3 },
      ],
      certifications: [
        {
          name: 'Google IT Support Certificate',
          issuer: 'Coursera',
          date: '2024-07',
          credentialId: '',
        },
      ],
      projects: [
        {
          name: 'Student Result Portal',
          role: 'Full-stack developer',
          startDate: '2025-01',
          endDate: '2025-06',
          url: '',
          description: 'React and Node.js portal for lecturers to enter scores and students to view results.',
        },
      ],
    },
  },
  {
    email: 'ibrahim.yakubu@demo.local',
    resumeId: 'demo-ibrahim-yakubu-cv',
    template: 'classic',
    themeColor: '#1d4ed8',
    profile: {
      fullName: 'Ibrahim Sani Yakubu',
      department: 'Electrical Engineering',
      academicStatus: 'Recent Graduate',
      graduationYear: '2025',
      targetRoles: 'Electrical Technician, IT Support Technician',
      skillsSummary: 'Electrical Installation, Solar PV Installation, AutoCAD, Troubleshooting, Networking, Microsoft Office',
    },
    resume: {
      jobTitle: 'Electrical Technician',
      phone: '+234 806 000 0002',
      address: 'Kano, Nigeria',
      summery:
        'HND Electrical Engineering graduate from Kano State Polytechnic. Experienced in building wiring, solar PV '
        + 'installation and fault finding from SIWES and NYSC placements. Comfortable with basic computer networking '
        + 'and office IT support.',
      experience: [
        {
          title: 'Installation Assistant (NYSC)',
          companyName: 'Dala Power Engineering Ltd',
          city: 'Kano',
          state: 'Kano State',
          startDate: '2025-01',
          endDate: '',
          currentlyWorking: true,
          workSummery:
            '<ul><li>Installed 5 kVA solar PV and inverter systems for homes and clinics</li>'
            + '<li>Traced and repaired wiring faults following safety procedures</li></ul>',
        },
        {
          title: 'SIWES Trainee – Electrical Maintenance',
          companyName: 'Bompai Logistics Ltd',
          city: 'Kano',
          state: 'Kano State',
          startDate: '2023-06',
          endDate: '2023-11',
          currentlyWorking: false,
          workSummery: '<ul><li>Maintained distribution boards and helped set up the office LAN</li></ul>',
        },
      ],
      education: [
        {
          universityName: INSTITUTION,
          degree: 'HND',
          major: 'Electrical Engineering',
          startDate: '2022',
          endDate: '2024',
          description: 'Project: Solar-powered irrigation pump controller.',
        },
      ],
      skills: [
        { name: 'Electrical Installation', rating: 5 },
        { name: 'Solar PV Installation', rating: 4 },
        { name: 'AutoCAD', rating: 3 },
        { name: 'Troubleshooting', rating: 4 },
        { name: 'Networking', rating: 3 },
        { name: 'Microsoft Office', rating: 4 },
      ],
      certifications: [
        {
          name: 'Health and Safety (HSE) Awareness',
          issuer: 'NYSC CDS',
          date: '2025-03',
          credentialId: '',
        },
      ],
      projects: [
        {
          name: 'Solar-powered irrigation pump controller',
          role: 'HND project lead',
          startDate: '2024-01',
          endDate: '2024-09',
          url: '',
          description: 'Low-cost controller for a solar irrigation pump used in a Kano farm demonstration.',
        },
      ],
    },
  },
]
// How to apply, per vacancy. Domains use the reserved .example TLD, so no real company is
// contacted. Closing dates are counted from the day the seed runs, so demos never show
// every vacancy as closed.
const inDays = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10)
const APPLY = {
  'Junior Software Developer': {
    location: 'Nassarawa GRA, Kano',
    applicationUrl: 'https://gidantech.example/careers/junior-software-developer',
    applicationEmail: 'careers@gidantech.example',
    applicationContact: 'HR Desk, Gidan Tech Solutions · +234 803 555 0101 (Mon–Fri, 9am–4pm)',
    closingDate: inDays(30),
  },
  'IT Support & Network Technician': {
    location: 'Bompai Industrial Estate, Kano',
    applicationEmail: 'recruitment@bompailogistics.example',
    applicationContact: 'Submit a printed CV at the Admin Office, Plot 12 Bompai Road, Kano.',
    closingDate: inDays(21),
  },
  'Web Developer': {
    location: 'Zoo Road, Kano (hybrid)',
    applicationUrl: 'https://arewacreative.example/jobs/web-developer',
    closingDate: inDays(45),
  },
  'Data & Operations Analyst': {
    location: 'Kano and Dutse, Jigawa',
    applicationUrl: 'https://kurmiagro.example/careers',
    applicationEmail: 'hr@kurmiagro.example',
    closingDate: inDays(14),
  },
  'Electrical & Systems Trainee': {
    location: 'Sharada Industrial Area, Kano',
    applicationEmail: 'graduate.trainees@dalapower.example',
    applicationContact: 'Graduate Programme Coordinator · +234 809 555 0144',
    closingDate: inDays(28),
  },
  'Digital Marketing & Content Officer': {
    location: 'Kano (on-site)',
    applicationContact: 'Call or WhatsApp the Content Lead on +234 812 555 0177 with your portfolio link.',
    closingDate: inDays(35),
  },
}

// Referees, professional memberships and hobbies for each demo CV. People and contact
// details are fictional; the professional bodies are real Nigerian associations.
const CV_EXTRAS = {
  'aisha.bello@demo.local': {
    referees: [
      {
        name: 'Dr. Halima Sani Abubakar',
        position: 'Head of Department, Computer Science',
        organization: 'Kano State Polytechnic',
        phone: '+234 803 555 0201',
        email: 'h.abubakar@kanopoly.example',
      },
      {
        name: 'Engr. Usman Garba Kofar-Mata',
        position: 'Lead Developer (SIWES supervisor)',
        organization: 'Gidan Tech Solutions Ltd',
        phone: '+234 806 555 0202',
        email: 'u.garba@gidantech.example',
      },
    ],
    memberships: [
      { organization: 'Nigeria Computer Society (NCS)', membershipType: 'Student Member', since: '2023', memberId: 'NCS/STU/23/0412' },
      { organization: 'Google Developer Student Club, Kano State Polytechnic', membershipType: 'Core Team Member', since: '2024', memberId: '' },
    ],
    hobbies: [{ name: 'Coding challenges' }, { name: 'Mentoring junior students' }, { name: 'Reading tech blogs' }, { name: 'Football' }],
  },
  'ibrahim.yakubu@demo.local': {
    // Shows the "References available on request" option.
    referees: [{ availableOnRequest: true }],
    memberships: [
      { organization: 'Nigerian Society of Engineers (NSE)', membershipType: 'Student Member', since: '2022', memberId: 'NSE/S/22/1187' },
      { organization: 'Nigerian Institution of Electrical and Electronic Engineers (NIEEE)', membershipType: 'Student Member', since: '2023', memberId: '' },
    ],
    hobbies: [{ name: 'Building small solar projects' }, { name: 'Chess' }, { name: 'Community volunteering' }],
  },
}

// Without --reset, demo rows that already exist are left alone; this only fills the
// listed fields that are still empty there (e.g. a database seeded before they existed).
async function fillEmpty(table, id, values) {
  const columns = Object.keys(values)
  const row = unwrap(await getSupabase().from(table).select(columns.join(', ')).eq('id', id).single())
  const blank = (v) => v === null || v === '' || (Array.isArray(v) && v.length === 0)
  const patch = Object.fromEntries(columns.filter((c) => blank(row[c])).map((c) => [c, values[c]]))
  if (Object.keys(patch).length) unwrap(await getSupabase().from(table).update(patch).eq('id', id))
  return Object.keys(patch).length
}

// Insert the row if no row matches `filter`; with --reset, overwrite the match instead.
// Returns { id, status } where status is 'added', 'reset' or 'exists'.
async function upsertBy(table, filter, row) {
  const supabase = getSupabase()
  let query = supabase.from(table).select('id')
  for (const [column, value] of Object.entries(filter)) query = query.eq(column, value)
  const existing = unwrap(await query.limit(1).maybeSingle())

  if (!existing) {
    const inserted = unwrap(await supabase.from(table).insert(row).select('id').single())
    return { id: inserted.id, status: 'added' }
  }
  if (RESET) {
    unwrap(await supabase.from(table).update(row).eq('id', existing.id))
    return { id: existing.id, status: 'reset' }
  }
  return { id: existing.id, status: 'exists' }
}

async function seed() {
  await connectDB()
  await ensureAdmin()
  const admin = unwrap(await getSupabase()
    .from('users')
    .select('id')
    .eq('role', 'admin')
    .order('created_at')
    .limit(1)
    .maybeSingle())

  console.log(`\nSeeding demo data into Supabase (${RESET ? 'reset mode' : 'insert missing only'})`)

  for (const job of JOBS) {
    const apply = APPLY[job.jobTitle] || {}
    const { id, status } = await upsertBy(
      'job_vacancies',
      { job_title: job.jobTitle, company: job.company },
      jobToRow({ ...job, ...apply, postedBy: admin?.id ?? null })
    )
    // Vacancies seeded before application details existed: add them now.
    const filled = status === 'exists' ? await fillEmpty('job_vacancies', id, jobToRow(apply)) : 0
    console.log(`  job     ${status.padEnd(7)} ${job.jobTitle} – ${job.company}${filled ? ` (+${filled} application fields)` : ''}`)
  }

  const demoHash = await bcrypt.hash(DEMO_STUDENT_PASSWORD, 10)
  const resumeLinks = []
  for (const student of STUDENTS) {
    const { profile, resume } = student
    const [firstName, ...rest] = profile.fullName.split(' ')
    const lastName = rest.join(' ')

    const user = await upsertBy('users', { email: student.email }, userToRow({
      name: profile.fullName,
      email: student.email,
      role: 'student',
      personalInfo: { firstName, lastName, phone: resume.phone, address: resume.address, jobTitle: resume.jobTitle },
      education: resume.education,
      experience: resume.experience,
      skills: resume.skills,
      studentProfile: { ...profile, contactEmail: student.email, institution: INSTITUTION },
    }))

    // Give the demo student a sign-in password. Without --reset, a password the
    // student already set is kept; only a missing one is filled in.
    let setPassword = getSupabase().from('users').update({ password: demoHash }).eq('id', user.id)
    if (!RESET) setPassword = setPassword.is('password', null)
    unwrap(await setPassword)

    const extras = CV_EXTRAS[student.email] || {}
    const cv = await upsertBy('resumes', { user_id: user.id, resume_id: student.resumeId }, resumeToRow({
      userId: user.id,
      resumeId: student.resumeId,
      title: `${profile.fullName} – CV`,
      template: student.template,
      themeColor: student.themeColor,
      firstName,
      lastName,
      email: student.email,
      ...resume,
      ...extras,
    }))
    if (cv.status === 'exists') await fillEmpty('resumes', cv.id, resumeToRow(extras))
    console.log(`  student ${user.status.padEnd(7)} ${profile.fullName} <${student.email}>`)
    resumeLinks.push(`  ${profile.fullName.padEnd(22)} /my-resume/${cv.id}/view`)
  }

  console.log('\nDemo CVs (open on the frontend, e.g. http://localhost:5173):')
  console.log(resumeLinks.join('\n'))
  console.log(`\nAdmin login: ${process.env.ADMIN_EMAIL || '(ADMIN_EMAIL not set)'} / password from ADMIN_PASSWORD in server/.env`)
  console.log(`Demo students: sign in as ${STUDENTS.map((s) => s.email).join(' or ')} / ${DEMO_STUDENT_PASSWORD}`)
  console.log('  (or use "Demo accounts" on the sign-in page in development / VITE_DEMO_MODE=true).\n')
}

seed().catch((error) => {
  console.error(`Seed failed: ${error.message}`)
  process.exitCode = 1
})
