export interface OllamaResponse {
  model: string;
  response: string;
  done: boolean;
}

export class OllamaClient {
  private baseUrl: string;
  private model: string;

  constructor(model: string = 'qwen2.5-coder', baseUrl: string = 'http://localhost:11434') {
    this.baseUrl = baseUrl;
    this.model = model;
  }

 async generate(prompt: string): Promise<string> {
    const url = `${this.baseUrl}/api/generate`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        prompt,
        stream: false,
        options: { temperature: 0.2, top_p: 0.9 }
      })
    });

    // Read body for debugging even on errors
    const bodyText = await response.text();

    if (!response.ok) {
      throw new Error(
        `Ollama API error ${response.status} ${response.statusText} @ ${url}\n` +
        `Response body: ${bodyText}`
      );
    }

    // Parse after ok-check
    const data = JSON.parse(bodyText) as OllamaResponse;
    return data.response;
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      return response.ok;
    } catch (error) {
      return false;
    }
  }
}