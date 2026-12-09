const fs = require('fs');
const path = require('path');
const connectDB = require('../config/db');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const RecruiterProfile = require('../models/RecruiterProfile');
const Company = require('../models/Company');
const Internship = require('../models/Internship');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const SavedInternship = require('../models/SavedInternship');

const createSamplePdf = () => {
  const dir = path.resolve(__dirname, '..', 'uploads', 'resumes');
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, 'sample-student-resume.pdf');
  if (!fs.existsSync(filePath)) {
    const minimalPdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 92 >> stream
BT /F1 18 Tf 72 720 Td (CampusConnect Sample Resume - Aarav Sharma) Tj 0 -28 Td /F1 12 Tf (B.Tech Computer Science | MERN Stack Developer) Tj ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000383 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
451
%%EOF`;
    fs.writeFileSync(filePath, minimalPdf, 'utf8');
  }
  return '/uploads/resumes/sample-student-resume.pdf';
};

const seedDatabase = async () => {
  await connectDB();

  console.log('Clearing existing CampusConnect collections...');
  await Promise.all([
    User.deleteMany({}),
    StudentProfile.deleteMany({}),
    RecruiterProfile.deleteMany({}),
    Company.deleteMany({}),
    Internship.deleteMany({}),
    Application.deleteMany({}),
    Notification.deleteMany({}),
    SavedInternship.deleteMany({}),
  ]);

  const sampleResumeUrl = createSamplePdf();

  // 1. Create Users (Admin, Recruiters, Students)
  const [adminUser, recruiter1, recruiter2, student1, student2, student3] = await User.create([
    {
      name: 'Kavi Admin',
      email: 'admin@campusconnect.edu',
      password: 'Password@123',
      role: 'admin',
      isActive: true,
    },
    {
      name: 'Priya Nair',
      email: 'recruiter@novatech.io',
      password: 'Password@123',
      role: 'recruiter',
      isActive: true,
    },
    {
      name: 'Rohan Mehta',
      email: 'talent@cloudpulse.ai',
      password: 'Password@123',
      role: 'recruiter',
      isActive: true,
    },
    {
      name: 'Aarav Sharma',
      email: 'student@campusconnect.edu',
      password: 'Password@123',
      role: 'student',
      isActive: true,
    },
    {
      name: 'Ananya Verma',
      email: 'ananya@campusconnect.edu',
      password: 'Password@123',
      role: 'student',
      isActive: true,
    },
    {
      name: 'Siddharth Rao',
      email: 'siddharth@campusconnect.edu',
      password: 'Password@123',
      role: 'student',
      isActive: true,
    },
  ]);

  // 2. Create Companies
  const [novaTech, cloudPulse, finBridge, pixelCraft, greenGrid] = await Company.create([
    {
      name: 'NovaTech Systems',
      industry: 'SaaS & Developer Tools',
      size: '201-1000',
      location: 'Bengaluru, India',
      website: 'https://novatech.example.com',
      foundedYear: 2019,
      description:
        'NovaTech builds next-generation cloud developer platforms and collaborative engineering workflows for modern product teams.',
      isVerified: true,
      createdBy: recruiter1._id,
    },
    {
      name: 'CloudPulse AI',
      industry: 'Artificial Intelligence',
      size: '51-200',
      location: 'Hyderabad, India',
      website: 'https://cloudpulse.example.com',
      foundedYear: 2021,
      description:
        'Applied AI research and observability startup helping enterprises monitor real-time ML pipelines.',
      isVerified: true,
      createdBy: recruiter2._id,
    },
    {
      name: 'FinBridge Labs',
      industry: 'FinTech',
      size: '51-200',
      location: 'Mumbai, India',
      website: 'https://finbridge.example.com',
      foundedYear: 2020,
      description: 'Digital banking infrastructure and instant payment APIs built for emerging markets.',
      isVerified: true,
      createdBy: adminUser._id,
    },
    {
      name: 'PixelCraft Studio',
      industry: 'Design & Product Engineering',
      size: '11-50',
      location: 'Pune, India',
      website: 'https://pixelcraft.example.com',
      foundedYear: 2022,
      description: 'Design-driven digital product studio crafting interactive SaaS interfaces.',
      isVerified: true,
      createdBy: adminUser._id,
    },
    {
      name: 'GreenGrid Energy',
      industry: 'CleanTech & IoT',
      size: '201-1000',
      location: 'Chennai, India',
      website: 'https://greengrid.example.com',
      foundedYear: 2018,
      description: 'Smart micro-grid analytics and EV charging telemetry software.',
      isVerified: true,
      createdBy: adminUser._id,
    },
  ]);

  // 3. Create Recruiter Profiles
  await RecruiterProfile.create([
    {
      user: recruiter1._id,
      company: novaTech._id,
      designation: 'Lead Campus Recruiter',
      department: 'University Relations',
      phone: '+91 98765 43210',
      bio: 'Hiring passionate engineering interns across Full-Stack, Cloud, and Product teams.',
    },
    {
      user: recruiter2._id,
      company: cloudPulse._id,
      designation: 'Head of Engineering Talent',
      department: 'Engineering Hiring',
      phone: '+91 98111 22334',
      bio: 'Connecting top CS/IT students with high-impact AI & Data Engineering internships.',
    },
  ]);

  // 4. Create Student Profiles
  const [studentProfile1, studentProfile2, studentProfile3] = await StudentProfile.create([
    {
      user: student1._id,
      headline: 'Final Year B.Tech CSE | Full-Stack MERN & Cloud Enthusiast',
      bio: 'Passionate software engineering student experienced in React, Node.js, MongoDB, and REST APIs. Looking for challenging SDE internships.',
      phone: '+91 99001 11223',
      location: 'Bengaluru, India',
      college: 'National Institute of Technology',
      degree: 'B.Tech in Computer Science',
      graduationYear: 2027,
      cgpa: 8.9,
      education: [
        {
          institution: 'National Institute of Technology',
          degree: 'B.Tech',
          fieldOfStudy: 'Computer Science & Engineering',
          startYear: 2023,
          endYear: 2027,
          grade: '8.9 CGPA',
        },
      ],
      skills: ['React', 'Node.js', 'Express', 'MongoDB', 'JavaScript', 'Tailwind CSS', 'Git', 'Docker'],
      projects: [
        {
          title: 'CampusConnect Career Portal',
          description: 'Full-stack MERN application for campus placements with JWT RBAC and analytics.',
          techStack: ['React', 'Node.js', 'MongoDB', 'Tailwind CSS'],
          repoUrl: 'https://github.com/example/campusconnect',
        },
        {
          title: 'Real-Time Code Collab',
          description: 'Collaborative browser code editor with WebSocket room sync.',
          techStack: ['React', 'Socket.IO', 'Express'],
          repoUrl: 'https://github.com/example/collab',
        },
      ],
      certifications: [
        {
          name: 'Meta Front-End Developer Certificate',
          issuer: 'Coursera',
          issueDate: '2026-03',
        },
      ],
      resume: {
        url: sampleResumeUrl,
        originalName: 'Aarav_Sharma_Resume.pdf',
        publicId: 'sample-student-resume.pdf',
        storageDriver: 'local',
        size: 18420,
        uploadedAt: new Date(),
      },
      socialLinks: {
        github: 'https://github.com/aarav-dev',
        linkedin: 'https://linkedin.com/in/aarav-sharma',
        portfolio: 'https://aarav.dev',
      },
    },
    {
      user: student2._id,
      headline: 'B.Tech Data Science | Python, ML & UI/UX Designer',
      bio: 'Building intelligent data products and clean React dashboards.',
      phone: '+91 98220 44556',
      location: 'Hyderabad, India',
      college: 'IIIT Hyderabad',
      degree: 'B.Tech in Artificial Intelligence',
      graduationYear: 2027,
      cgpa: 9.2,
      skills: ['Python', 'Machine Learning', 'React', 'SQL', 'Figma', 'FastAPI'],
      resume: {
        url: sampleResumeUrl,
        originalName: 'Ananya_Verma_Resume.pdf',
        publicId: 'sample-student-resume.pdf',
        storageDriver: 'local',
        size: 18420,
        uploadedAt: new Date(),
      },
    },
    {
      user: student3._id,
      headline: 'MCA Student | Backend & DevOps Developer',
      bio: 'Focused on scalable Node.js microservices, MongoDB, and Kubernetes.',
      location: 'Pune, India',
      college: 'Pune Institute of Computer Technology',
      degree: 'MCA',
      graduationYear: 2027,
      cgpa: 8.5,
      skills: ['Node.js', 'MongoDB', 'TypeScript', 'AWS', 'Redis', 'Docker'],
      resume: {
        url: sampleResumeUrl,
        originalName: 'Siddharth_Rao_Resume.pdf',
        publicId: 'sample-student-resume.pdf',
        storageDriver: 'local',
        size: 18420,
        uploadedAt: new Date(),
      },
    },
  ]);

  const futureDate = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  // 5. Create Internships & Jobs
  const internships = await Internship.create([
    {
      title: 'Full-Stack MERN Developer Intern',
      company: novaTech._id,
      postedBy: recruiter1._id,
      description:
        'Join NovaTech Systems product engineering team to build scalable React dashboards and Express/MongoDB microservices used by thousands of developers.',
      responsibilities: [
        'Build modular React components with Tailwind CSS and Framer Motion',
        'Design RESTful Express APIs backed by MongoDB and Mongoose schemas',
        'Collaborate in agile sprints and participate in code reviews',
      ],
      requirements: [
        'Strong foundation in JavaScript (ES6+), React.js, and Node.js',
        'Experience with MongoDB or relational databases',
        'Currently pursuing B.Tech/B.E./MCA in CS or related field',
      ],
      skillsRequired: ['React', 'Node.js', 'MongoDB', 'Express', 'Tailwind CSS', 'JavaScript'],
      type: 'Internship',
      workMode: 'Hybrid',
      location: 'Bengaluru, India',
      stipend: { min: 25000, max: 35000, currency: 'INR', period: 'month' },
      duration: '6 Months',
      experienceLevel: 'Fresher',
      openings: 4,
      deadline: futureDate(45),
      status: 'active',
      isFeatured: true,
      applicantsCount: 2,
    },
    {
      title: 'Frontend Product Engineering Intern',
      company: pixelCraft._id,
      postedBy: adminUser._id,
      description:
        'Craft responsive SaaS interfaces, interactive data visualizations, and smooth micro-interactions for high-growth startup clients.',
      responsibilities: [
        'Translate Figma wireframes into pixel-perfect React applications',
        'Implement accessible UI components and dark/light theme support',
      ],
      requirements: ['Proficiency in React, Tailwind CSS, and modern CSS layouts'],
      skillsRequired: ['React', 'JavaScript', 'Tailwind CSS', 'Figma', 'Git'],
      type: 'Internship',
      workMode: 'Remote',
      location: 'Remote (India)',
      stipend: { min: 20000, max: 28000, currency: 'INR', period: 'month' },
      duration: '3 Months',
      experienceLevel: 'Fresher',
      openings: 3,
      deadline: futureDate(30),
      status: 'active',
      isFeatured: true,
      applicantsCount: 1,
    },
    {
      title: 'AI & Machine Learning Intern',
      company: cloudPulse._id,
      postedBy: recruiter2._id,
      description:
        'Work alongside ML engineers to develop anomaly detection models, LLM evaluation harnesses, and telemetry pipelines.',
      responsibilities: [
        'Train and benchmark Python ML pipelines on time-series telemetry',
        'Build FastAPI inference endpoints integrated with React dashboards',
      ],
      requirements: ['Strong Python skills, SQL, and foundational ML knowledge'],
      skillsRequired: ['Python', 'Machine Learning', 'SQL', 'FastAPI', 'Docker'],
      type: 'Internship',
      workMode: 'On-site',
      location: 'Hyderabad, India',
      stipend: { min: 30000, max: 45000, currency: 'INR', period: 'month' },
      duration: '6 Months',
      experienceLevel: 'Fresher',
      openings: 2,
      deadline: futureDate(60),
      status: 'active',
      isFeatured: true,
      applicantsCount: 1,
    },
    {
      title: 'Junior Backend Engineer (Graduate Role)',
      company: finBridge._id,
      postedBy: adminUser._id,
      description:
        'Full-time entry-level backend engineering role focused on payment ledger APIs, security, and high-throughput MongoDB/Node.js services.',
      responsibilities: [
        'Develop secure payment webhook processors and reconciliation APIs',
        'Write unit and integration tests for mission-critical endpoints',
      ],
      requirements: ['0-1 years or strong internship background in Node.js and databases'],
      skillsRequired: ['Node.js', 'Express', 'MongoDB', 'Redis', 'Docker', 'AWS'],
      type: 'Full-Time',
      workMode: 'Hybrid',
      location: 'Mumbai, India',
      stipend: { min: 800000, max: 1100000, currency: 'INR', period: 'year' },
      duration: 'Full-Time',
      experienceLevel: '0-1 Years',
      openings: 5,
      deadline: futureDate(50),
      status: 'active',
      isFeatured: true,
      applicantsCount: 1,
    },
    {
      title: 'Cloud & DevOps Intern',
      company: novaTech._id,
      postedBy: recruiter1._id,
      description:
        'Automate CI/CD workflows, containerize MERN applications, and monitor production health metrics.',
      responsibilities: [
        'Maintain Dockerfiles and GitHub Actions deployment pipelines',
        'Support observability dashboards and cloud resource optimization',
      ],
      requirements: ['Familiarity with Linux, Docker, Git, and Node.js'],
      skillsRequired: ['Docker', 'AWS', 'Git', 'Node.js', 'Linux'],
      type: 'Internship',
      workMode: 'Remote',
      location: 'Remote (India)',
      stipend: { min: 22000, max: 30000, currency: 'INR', period: 'month' },
      duration: '4 Months',
      experienceLevel: 'Fresher',
      openings: 2,
      deadline: futureDate(40),
      status: 'active',
      isFeatured: true,
      applicantsCount: 0,
    },
    {
      title: 'IoT Data & Analytics Intern',
      company: greenGrid._id,
      postedBy: adminUser._id,
      description:
        'Analyze smart-grid energy metrics and build interactive Recharts reporting tools for sustainability teams.',
      responsibilities: ['Build telemetry aggregation pipelines and clean analytics charts'],
      requirements: ['Experience with JavaScript, React, or Python data tools'],
      skillsRequired: ['React', 'Python', 'SQL', 'JavaScript'],
      type: 'Part-Time',
      workMode: 'Hybrid',
      location: 'Chennai, India',
      stipend: { min: 15000, max: 20000, currency: 'INR', period: 'month' },
      duration: '3 Months',
      experienceLevel: 'Fresher',
      openings: 2,
      deadline: futureDate(35),
      status: 'active',
      isFeatured: true,
      applicantsCount: 0,
    },
  ]);

  // 6. Create realistic Applications with statusHistory
  const now = new Date();
  const daysAgo = (d) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

  await Application.create([
    {
      internship: internships[0]._id,
      student: student1._id,
      studentProfile: studentProfile1._id,
      coverLetter:
        'I have built multiple full-stack MERN projects including a campus placement portal and would love to contribute to NovaTech Systems.',
      resumeUrl: sampleResumeUrl,
      resumeName: 'Aarav_Sharma_Resume.pdf',
      status: 'Interview',
      matchScore: 100,
      recruiterNotes: 'Strong MERN portfolio and clean GitHub projects.',
      interviewDetails: {
        scheduledAt: futureDate(3),
        mode: 'Video Call',
        meetingLink: 'https://meet.google.com/campus-connect-demo',
        notes: 'Technical round covering React state management and MongoDB indexing.',
      },
      statusHistory: [
        { status: 'Applied', note: 'Application submitted.', updatedBy: student1._id, updatedAt: daysAgo(7) },
        { status: 'Under Review', note: 'Recruiter reviewed resume.', updatedBy: recruiter1._id, updatedAt: daysAgo(5) },
        { status: 'Shortlisted', note: 'Shortlisted for technical evaluation.', updatedBy: recruiter1._id, updatedAt: daysAgo(3) },
        { status: 'Interview', note: 'Video interview scheduled.', updatedBy: recruiter1._id, updatedAt: daysAgo(1) },
      ],
      createdAt: daysAgo(7),
    },
    {
      internship: internships[1]._id,
      student: student1._id,
      studentProfile: studentProfile1._id,
      coverLetter: 'Excited about PixelCraft Studio UI engineering role!',
      resumeUrl: sampleResumeUrl,
      resumeName: 'Aarav_Sharma_Resume.pdf',
      status: 'Shortlisted',
      matchScore: 80,
      statusHistory: [
        { status: 'Applied', note: 'Application submitted.', updatedBy: student1._id, updatedAt: daysAgo(10) },
        { status: 'Under Review', note: 'Portfolio under review.', updatedBy: adminUser._id, updatedAt: daysAgo(6) },
        { status: 'Shortlisted', note: 'Moved to design review round.', updatedBy: adminUser._id, updatedAt: daysAgo(2) },
      ],
      createdAt: daysAgo(10),
    },
    {
      internship: internships[3]._id,
      student: student1._id,
      studentProfile: studentProfile1._id,
      coverLetter: 'Interested in the Junior Backend Engineer position at FinBridge Labs.',
      resumeUrl: sampleResumeUrl,
      resumeName: 'Aarav_Sharma_Resume.pdf',
      status: 'Under Review',
      matchScore: 67,
      statusHistory: [
        { status: 'Applied', note: 'Application submitted.', updatedBy: student1._id, updatedAt: daysAgo(4) },
        { status: 'Under Review', note: 'Screened by hiring team.', updatedBy: adminUser._id, updatedAt: daysAgo(2) },
      ],
      createdAt: daysAgo(4),
    },
    {
      internship: internships[0]._id,
      student: student3._id,
      studentProfile: studentProfile3._id,
      coverLetter: 'Experienced in Node.js and MongoDB microservices.',
      resumeUrl: sampleResumeUrl,
      resumeName: 'Siddharth_Rao_Resume.pdf',
      status: 'Applied',
      matchScore: 50,
      statusHistory: [
        { status: 'Applied', note: 'Application submitted.', updatedBy: student3._id, updatedAt: daysAgo(2) },
      ],
      createdAt: daysAgo(2),
    },
    {
      internship: internships[2]._id,
      student: student2._id,
      studentProfile: studentProfile2._id,
      coverLetter: 'Passionate about ML systems and FastAPI telemetry.',
      resumeUrl: sampleResumeUrl,
      resumeName: 'Ananya_Verma_Resume.pdf',
      status: 'Selected',
      matchScore: 80,
      statusHistory: [
        { status: 'Applied', note: 'Application submitted.', updatedBy: student2._id, updatedAt: daysAgo(14) },
        { status: 'Under Review', note: 'Reviewed by AI team.', updatedBy: recruiter2._id, updatedAt: daysAgo(11) },
        { status: 'Shortlisted', note: 'Shortlisted.', updatedBy: recruiter2._id, updatedAt: daysAgo(8) },
        { status: 'Interview', note: 'Completed ML interview.', updatedBy: recruiter2._id, updatedAt: daysAgo(5) },
        { status: 'Selected', note: 'Offer extended!', updatedBy: recruiter2._id, updatedAt: daysAgo(1) },
      ],
      createdAt: daysAgo(14),
    },
  ]);

  // 7. Create Saved Internships
  await SavedInternship.create([
    { student: student1._id, internship: internships[4]._id },
    { student: student1._id, internship: internships[5]._id },
  ]);

  // 8. Create Notifications
  await Notification.create([
    {
      recipient: student1._id,
      sender: recruiter1._id,
      type: 'interview',
      title: 'Interview Scheduled!',
      message: 'NovaTech Systems scheduled your Video Call interview for Full-Stack MERN Developer Intern.',
      link: '/student/applications',
      isRead: false,
    },
    {
      recipient: student1._id,
      sender: adminUser._id,
      type: 'application_status',
      title: 'Application Update: Shortlisted',
      message: 'Your application for Frontend Product Engineering Intern at PixelCraft Studio moved to "Shortlisted".',
      link: '/student/applications',
      isRead: false,
    },
    {
      recipient: recruiter1._id,
      sender: student3._id,
      type: 'new_application',
      title: 'New Application Received',
      message: 'Siddharth Rao applied for Full-Stack MERN Developer Intern (50% skill match).',
      link: `/recruiter/internships/${internships[0]._id}/applicants`,
      isRead: false,
    },
  ]);

  console.log('Seed completed successfully!');
  console.log('Demo Accounts (Password: Password@123):');
  console.log('  Student:   student@campusconnect.edu');
  console.log('  Recruiter: recruiter@novatech.io');
  console.log('  Admin:     admin@campusconnect.edu');

  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
