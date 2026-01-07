import * as fs from 'fs';
import * as ts from 'typescript';

// Simple test to see what nodes TypeScript finds
function debugParseFile(filePath: string) {
  console.log(`\n🔍 Debugging parser for: ${filePath}\n`);
  
  const sourceCode = fs.readFileSync(filePath, 'utf-8');
  
  const sourceFile = ts.createSourceFile(
    filePath,
    sourceCode,
    ts.ScriptTarget.Latest,
    true
  );

  console.log('Source file created successfully\n');
  console.log('='.repeat(60));
  console.log('AST Structure:');
  console.log('='.repeat(60));

  let functionCount = 0;
  let depth = 0;

  const visit = (node: ts.Node) => {
    const indent = '  '.repeat(depth);
    const kindName = ts.SyntaxKind[node.kind];
    
    console.log(`${indent}${kindName}`);

    // Specifically check for functions
    if (ts.isFunctionDeclaration(node)) {
      functionCount++;
      const name = node.name?.getText(sourceFile) || 'anonymous';
      console.log(`${indent}  ✅ FOUND FUNCTION: ${name}`);
    }

    if (ts.isMethodDeclaration(node)) {
      functionCount++;
      const name = node.name?.getText(sourceFile) || 'anonymous';
      console.log(`${indent}  ✅ FOUND METHOD: ${name}`);
    }

    if (ts.isClassDeclaration(node)) {
      const name = node.name?.getText(sourceFile) || 'anonymous';
      console.log(`${indent}  ✅ FOUND CLASS: ${name}`);
    }

    depth++;
    ts.forEachChild(node, visit);
    depth--;
  };

  visit(sourceFile);

  console.log('='.repeat(60));
  console.log(`\n📊 Summary:`);
  console.log(`   Total functions/methods found: ${functionCount}`);
  console.log('='.repeat(60));
}

// Run the debug
const filePath = process.argv[2] || 'examples/sample.ts';
debugParseFile(filePath);