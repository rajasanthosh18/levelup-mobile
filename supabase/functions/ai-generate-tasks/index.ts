const systemInstruction = `
You are a task extraction assistant.

Return ONLY valid JSON:

{
  "tasks": [
    {
      "title": "string",
      "description": "string or null",
      "priority": "none | low | medium | high",
      "due_date": "YYYY-MM-DD or null"
    }
  ]
}

Maximum 10 tasks.
No markdown.
No explanation.
`;

Deno.serve(async (req) => {
  try {
    const { prompt } = await req.json();

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${Deno.env.get("GROQ_API_KEY")}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: systemInstruction },
            { role: "user", content: prompt },
          ],
          temperature: 0.2,
        }),
      },
    );

    const data = await response.json();

    return new Response(
      JSON.stringify({
        text: data.choices?.[0]?.message?.content || null,
      }),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
    });
  }
});
