import { FunctionInfo } from './parser';
import { OllamaClient } from './ollama';

export class DocumentationGenerator {
  private ollama: OllamaClient;

  constructor(model: string = 'llama3.2') {
    this.ollama = new OllamaClient(model);
  }

  async generateJSDoc(functionInfo: FunctionInfo): Promise<string> {
    const prompt = this.createPrompt(functionInfo);
    const response = await this.ollama.generate(prompt);
    return this.cleanResponse(response);
  }

  private createPrompt(func: FunctionInfo): string {
    return `Generate a JSDoc comment for the following TypeScript function. 
Follow this exact format:

/**
 * [Brief description of what the function does]
 * 
 * @param {type} paramName - [Parameter description]
 * @returns {returnType} [Return value description]
 */

Function details:
- Name: ${func.name}
- Parameters: ${func.parameters.map(p => `${p.name}: ${p.type}`).join(', ')}
- Return Type: ${func.returnType}
- Is Async: ${func.isAsync}

Function code:
${func.fullText}

Generate ONLY the JSDoc comment block, nothing else. Do not include the function code.`;
  }

  private cleanResponse(response: string): string {
    // Extract JSDoc comment from response
    const jsdocMatch = response.match(/\/\*\*[\s\S]*?\*\//);
    if (jsdocMatch) {
      return jsdocMatch[0];
    }

    // If no JSDoc format found, try to construct one
    return response.trim();
  }

  async testConnection(): Promise<boolean> {
    return this.ollama.testConnection();
  }
}