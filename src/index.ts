import * as fs from 'fs/promises';
import * as path from 'path';
import { TypeScriptParser } from './parser';
import { DocumentationGenerator } from './generator';

async function generateDocumentation(filePath: string, outputPath?: string, model: string = 'qwen2.5-coder') {
  console.log(`📖 Generating documentation for: ${filePath}\n`);

  // Test Ollama connection
  const generator = new DocumentationGenerator(model);
  const isConnected = await generator.testConnection();
  
  if (!isConnected) {
    console.error('❌ Cannot connect to Ollama. Make sure Ollama is running.');
    console.error('   Start it with: ollama serve');
    console.error(`   Pull model with: ollama pull ${model}`);
    process.exit(1);
  }

  console.log('✓ Connected to Ollama\n');

  // Read source file
  const sourceCode = await fs.readFile(filePath, 'utf-8');

  // Parse TypeScript file
  const parser = new TypeScriptParser();
  const functions = parser.parseFile(filePath, sourceCode);

  if (functions.length === 0) {
    console.log('⚠️  No functions found in the file.');
    return;
  }

  console.log(`Found ${functions.length} function(s):\n`);

  // Generate documentation for each function
  let documentedCode = sourceCode;
  const insertions: { pos: number; text: string }[] = [];

  for (const func of functions) {
    console.log(`  Documenting: ${func.name}...`);
    
    try {
      const jsdoc = await generator.generateJSDoc(func);
      
      // Check if function already has JSDoc
      const hasExistingDoc = func.leadingComments.some((comment: string) => 
        comment.trim().startsWith('/**')
      );

      if (!hasExistingDoc) {
        insertions.push({
          pos: func.startPos,
          text: jsdoc + '\n'
        });
      }

      console.log(`    ✓ Generated documentation`);
    } catch (error) {
      console.error(`    ✗ Error: ${error}`);
    }
  }

  // Apply insertions in reverse order to maintain positions
  insertions.sort((a, b) => b.pos - a.pos);
  
  for (const insertion of insertions) {
    documentedCode = 
      documentedCode.slice(0, insertion.pos) +
      insertion.text +
      documentedCode.slice(insertion.pos);
  }

  // Write output
  const output = outputPath || filePath.replace(/\.ts$/, '.documented.ts');
  await fs.writeFile(output, documentedCode);

  console.log(`\n✅ Documentation generated successfully!`);
  console.log(`📄 Output saved to: ${output}`);
}

// CLI
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
AI Documentation Generator using Ollama

Usage:
  npm run doc <file> [output] [model]

Arguments:
  file     Path to TypeScript file to document (required)
  output   Output file path (optional, defaults to <file>.documented.ts)
  model    Ollama model to use (optional, defaults to llama3.2)

Examples:
  npm run doc src/app.ts
  npm run doc src/app.ts src/app.ts llama3.2
  npm run doc src/utils.ts src/utils.documented.ts codellama

Available models (must be pulled first):
  - llama3.2 (recommended, fast and accurate)
  - codellama (specialized for code)
  - mistral
  - phi3

Setup:
  1. Install Ollama: https://ollama.ai
  2. Start Ollama: ollama serve
  3. Pull a model: ollama pull llama3.2
    `);
    process.exit(0);
  }

  const filePath = args[0];
  const outputPath = args[1];
  const model = args[2] || 'qwen2.5-coder';

  // Check if file exists
  try {
    await fs.access(filePath);
  } catch {
    console.error(`❌ File not found: ${filePath}`);
    process.exit(1);
  }

  await generateDocumentation(filePath, outputPath, model);
}

if (require.main === module) {
  main().catch(console.error);
}

export { generateDocumentation };