import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { nutritionFocus, userGoals } = await req.json();

    const systemPrompt = `You are a nutrition expert and food recommendation assistant. Provide practical, healthy food recommendations based on the user's nutritional focus. Keep recommendations realistic and accessible.

Return your response as a JSON object with this exact structure:
{
  "recommendations": [
    {
      "name": "Food name",
      "description": "Brief description of nutritional benefits",
      "category": "protein|carbs|vitamins|fiber|healthy_fats",
      "nutritionalHighlights": ["key nutrient 1", "key nutrient 2", "key nutrient 3"]
    }
  ]
}

Focus on whole foods and provide 6-8 recommendations. Be specific about nutritional benefits.`;

    const userPrompt = `I'm looking for food recommendations that are high in ${nutritionFocus}. ${userGoals ? `My fitness goals are: ${userGoals}` : ''} Please recommend healthy, accessible foods that would help me meet my nutritional needs.`;

    const fullPrompt = `${systemPrompt}\n\n${userPrompt}`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${geminiApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: fullPrompt
          }]
        }]
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Gemini API error details:', errorData);
      
      // Parse error to check for specific error types
      let errorInfo;
      try {
        errorInfo = JSON.parse(errorData);
      } catch (e) {
        errorInfo = { error: { message: errorData } };
      }
      
      if (response.status === 429) {
        throw new Error('Rate limit exceeded. Please try again in a few minutes.');
      }
      
      throw new Error(`Gemini API error: ${errorInfo.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const generatedContent = data.candidates[0].content.parts[0].text;
    
    // Parse the JSON response
    let recommendations;
    try {
      recommendations = JSON.parse(generatedContent);
    } catch (parseError) {
      console.error('Error parsing Gemini response:', parseError);
      throw new Error('Failed to parse AI response');
    }

    return new Response(JSON.stringify(recommendations), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in recommend-foods function:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});