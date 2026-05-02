export const generateRoundtableResponse = async (
  modelId: string,
  history: { role: string; content: string; modelId?: string }[],
  systemInstruction: string,
  onChunk: (text: string) => void
) => {
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modelId, history, systemInstruction }),
    });

    if (!response.ok) throw new Error('API Request Failed');
    
    const data = await response.json();
    onChunk(data.text);
    return data.text;
  } catch (error) {
    console.error("API Bridge Error:", error);
    throw error;
  }
};
