const { OpenAI } = require('openai');
const CompatibilityScore = require('../models/CompatibilityScore');

// Initialize OpenAI client only if a valid key is provided
let openai;
if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here') {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

/**
 * Calculates compatibility score between a tenant profile and a listing.
 * Primary: OpenAI LLM.
 * Fallback: Rule-based matching.
 * Saves result in database.
 */
const calculateCompatibility = async (tenantProfile, listing) => {
  const tenantId = tenantProfile.tenantId;
  const listingId = listing._id;

  // Check if compatibility score already exists
  const existingScore = await CompatibilityScore.findOne({ tenantId, listingId });
  if (existingScore) {
    console.log(`[AI Engine] Returning existing score for tenant ${tenantId} and listing ${listingId}: ${existingScore.score}`);
    return existingScore;
  }

  let score = 30;
  let explanation = 'System generated low match based on basic criteria';
  let useFallback = false;

  // Primary Logic (LLM API)
  if (openai) {
    try {
      const listingData = JSON.stringify({
        location: listing.location,
        rent: listing.rent,
        roomType: listing.roomType,
        furnishStatus: listing.furnishStatus,
      });

      const profileData = JSON.stringify({
        preferredLocation: tenantProfile.preferredLocation,
        budgetMin: tenantProfile.budgetMin,
        budgetMax: tenantProfile.budgetMax,
      });

      const prompt = `Given this room listing: ${listingData} and this tenant profile: ${profileData}, compute a compatibility score from 0 to 100 based on budget and location match. Return strictly JSON: { "score": number, "explanation": string }`;

      console.log(`[AI Engine] Dispatching query to OpenAI API for tenant ${tenantId} and listing ${listingId}...`);
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a room and tenant compatibility scoring bot. You output ONLY valid JSON matching the schema: { "score": number, "explanation": string }',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        response_format: { type: 'json_object' },
        timeout: 10000, // 10-second timeout
      });

      const content = response.choices[0].message.content.trim();
      const parsed = JSON.parse(content);

      if (parsed && typeof parsed.score === 'number' && parsed.explanation) {
        score = parsed.score;
        explanation = parsed.explanation;
        console.log(`[AI Engine] OpenAI returned: ${score} - ${explanation}`);
      } else {
        throw new Error('OpenAI response did not match expected JSON structure.');
      }
    } catch (error) {
      console.error(`[AI Engine] OpenAI Call failed: ${error.message}. Routing to fallback...`);
      useFallback = true;
    }
  } else {
    console.log('[AI Engine] OpenAI API key missing/placeholder. Routing to fallback...');
    useFallback = true;
  }

  // Fallback Logic
  if (useFallback) {
    const rent = listing.rent;
    const minBudget = tenantProfile.budgetMin;
    const maxBudget = tenantProfile.budgetMax;
    const tenantLoc = (tenantProfile.preferredLocation || '').toLowerCase().trim();
    const listingLoc = (listing.location || '').toLowerCase().trim();

    // Condition 1: Budget encompasses the rent
    const budgetEncompassed = rent >= minBudget && rent <= maxBudget;

    // Condition 2: Case-insensitive location strings match (either equals or contains check)
    const locationMatched = listingLoc.includes(tenantLoc) || tenantLoc.includes(listingLoc);

    if (budgetEncompassed && locationMatched) {
      score = 75;
      explanation = 'System generated match based on basic criteria';
    } else {
      score = 30;
      explanation = 'System generated low match based on basic criteria (budget range mismatch or location mismatch)';
    }
    console.log(`[AI Engine] Fallback match score: ${score} - ${explanation}`);
  }

  // Store in database
  const compatibilityScore = new CompatibilityScore({
    tenantId,
    listingId,
    score,
    explanation,
  });

  await compatibilityScore.save();
  return compatibilityScore;
};

module.exports = {
  calculateCompatibility,
};
