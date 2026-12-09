const Notification = require('../models/Notification');

/**
 * Normalizes a skill string for deterministic matching.
 */
const normalizeSkill = (s) => String(s || '').trim().toLowerCase();

/**
 * Computes deterministic skill match score (0-100) between student skills and internship requirements.
 * Ready to be augmented by AI semantic embeddings in future releases.
 */
const calculateMatchScore = (studentSkills = [], requiredSkills = []) => {
  if (!Array.isArray(requiredSkills) || requiredSkills.length === 0) return 75;
  if (!Array.isArray(studentSkills) || studentSkills.length === 0) return 20;

  const studentSet = new Set(studentSkills.map(normalizeSkill).filter(Boolean));
  const requiredNormalized = requiredSkills.map(normalizeSkill).filter(Boolean);

  if (requiredNormalized.length === 0) return 75;

  let matchedCount = 0;
  for (const reqSkill of requiredNormalized) {
    if (
      studentSet.has(reqSkill) ||
      [...studentSet].some((s) => s.includes(reqSkill) || reqSkill.includes(s))
    ) {
      matchedCount += 1;
    }
  }

  return Math.round((matchedCount / requiredNormalized.length) * 100);
};

/**
 * Creates a persistent notification in MongoDB and provides a hook for future
 * real-time Socket.IO / email delivery.
 */
const dispatchNotification = async ({
  recipient,
  sender = null,
  type = 'system',
  title,
  message,
  link = '',
  metadata = {},
}) => {
  const notification = await Notification.create({
    recipient,
    sender,
    type,
    title,
    message,
    link,
    metadata,
  });

  // FUTURE_INTEGRATION: Emit real-time event via Socket.IO & trigger SMTP email queue
  return notification;
};

/**
 * Future-ready AI Resume & Career Assistant service.
 * Currently provides deterministic heuristic analysis based on MongoDB student profile data
 * and exposes a clean adapter boundary for LLM API integration (OpenAI / Gemini).
 */
const analyzeStudentResumeProfile = (studentProfile) => {
  const tips = [];
  let score = 35;

  const skillsCount = studentProfile?.skills?.length || 0;
  const projectsCount = studentProfile?.projects?.length || 0;
  const certsCount = studentProfile?.certifications?.length || 0;
  const hasResume = Boolean(studentProfile?.resume?.url);
  const hasBio = Boolean(studentProfile?.bio && studentProfile.bio.length >= 40);

  if (hasResume) {
    score += 20;
  } else {
    tips.push('Upload an up-to-date PDF resume to unlock recruiter downloads and ATS parsing.');
  }

  if (skillsCount >= 5) {
    score += 15;
  } else {
    tips.push('Add at least 5 core technical skills to improve internship recommendation matching.');
  }

  if (projectsCount >= 2) {
    score += 15;
  } else {
    tips.push('Showcase at least 2 hands-on projects with tech stack tags and GitHub links.');
  }

  if (certsCount >= 1) {
    score += 5;
  } else {
    tips.push('Add verified certifications or coursework to stand out in shortlisting.');
  }

  if (hasBio) {
    score += 10;
  } else {
    tips.push('Write a concise 2-3 sentence career summary highlighting your target roles.');
  }

  return {
    overallScore: Math.min(100, score),
    readinessTier: score >= 80 ? 'Interview Ready' : score >= 60 ? 'Competitive' : 'Needs Polish',
    strengths: [
      skillsCount > 0 ? `${skillsCount} technical skills indexed` : null,
      projectsCount > 0 ? `${projectsCount} portfolio projects listed` : null,
      hasResume ? 'PDF resume attached and recruiter-ready' : null,
    ].filter(Boolean),
    actionableTips: tips,
    futureIntegration: {
      mode: 'heuristic-baseline',
      plannedCapabilities: [
        'LLM-powered PDF resume text extraction & ATS keyword scoring',
        'Semantic embedding match against live internship descriptions',
        'Automated cover letter tailoring',
      ],
    },
  };
};

module.exports = {
  calculateMatchScore,
  dispatchNotification,
  analyzeStudentResumeProfile,
};
