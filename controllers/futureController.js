const StudentProfile = require('../models/StudentProfile');
const Internship = require('../models/Internship');
const asyncHandler = require('../utils/asyncHandler');
const { analyzeStudentResumeProfile, calculateMatchScore } = require('../utils/matchingService');

/**
 * POST /api/future/ai-resume-check
 * Analyzes the logged-in student's profile & resume readiness and returns
 * persistent performance metrics + future-ready AI architecture status.
 */
const analyzeResume = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ user: req.user._id });
  const analysis = analyzeStudentResumeProfile(profile);

  if (profile) {
    profile.performanceMetrics = {
      resumeScore: analysis.overallScore,
      interviewReadiness: Math.min(100, analysis.overallScore + 5),
      lastAnalyzedAt: new Date(),
    };
    await profile.save();
  }

  res.json({
    success: true,
    analysis,
  });
});

/**
 * POST /api/future/career-assistant
 * Future-ready AI Career Assistant endpoint backed by live MongoDB internship & skill data.
 */
const careerAssistant = asyncHandler(async (req, res) => {
  const { prompt = '' } = req.body;
  const profile = await StudentProfile.findOne({ user: req.user._id });
  const activeInternships = await Internship.find({ status: 'active' })
    .limit(10)
    .populate('company', 'name');

  const topMatches = activeInternships
    .map((item) => ({
      id: item._id,
      title: item.title,
      company: item.company?.name || 'Partner Company',
      matchScore: calculateMatchScore(profile?.skills || [], item.skillsRequired),
    }))
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 3);

  const responseText =
    `Based on your ${profile?.skills?.length || 0} saved skills (${
      (profile?.skills || []).slice(0, 5).join(', ') || 'none yet'
    }), your top live matches on CampusConnect are: ` +
    topMatches.map((m) => `${m.title} at ${m.company} (${m.matchScore}% match)`).join('; ') +
    `. Query noted: "${prompt || 'Career guidance'}". (Architecture ready for OpenAI/Gemini LLM key in backend/.env)`;

  res.json({
    success: true,
    reply: responseText,
    topMatches,
    futureIntegrationStatus: 'READY_FOR_LLM_PROVIDER',
  });
});

module.exports = {
  analyzeResume,
  careerAssistant,
};
