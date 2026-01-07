import * as ts from 'typescript';

export interface FunctionInfo {
  name: string;
  startPos: number;
  endPos: number;
  parameters: ParameterInfo[];
  returnType: string;
  isAsync: boolean;
  isExported: boolean;
  fullText: string;
  leadingComments: string[];
}

export interface ParameterInfo {
  name: string;
  type: string;
  isOptional: boolean;
}

export class TypeScriptParser {
  parseFile(filePath: string, sourceCode: string): FunctionInfo[] {
    const sourceFile = ts.createSourceFile(
      filePath,
      sourceCode,
      ts.ScriptTarget.Latest,
      true
    );

    const functions: FunctionInfo[] = [];

    const visit = (node: ts.Node) => {
      // Check for function declarations
      if (ts.isFunctionDeclaration(node)) {
        const functionInfo = this.extractFunctionInfo(node, sourceFile);
        if (functionInfo) {
          functions.push(functionInfo);
        }
      }
      
      // Check for arrow functions assigned to variables
      if (ts.isVariableStatement(node)) {
        node.declarationList.declarations.forEach(declaration => {
          if (declaration.initializer && ts.isArrowFunction(declaration.initializer)) {
            const name = declaration.name.getText(sourceFile);
            const arrowFunc = declaration.initializer;
            const functionInfo = this.extractArrowFunctionInfo(name, arrowFunc, sourceFile);
            if (functionInfo) {
              functions.push(functionInfo);
            }
          }
        });
      }

      // Check for class declarations and their methods
      if (ts.isClassDeclaration(node)) {
        node.members.forEach(member => {
          if (ts.isMethodDeclaration(member)) {
            const functionInfo = this.extractFunctionInfo(member, sourceFile);
            if (functionInfo) {
              functions.push(functionInfo);
            }
          }
        });
      }

      // Continue traversing
      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
    
    console.log(`\nDEBUG: Found ${functions.length} functions`);
    functions.forEach(f => console.log(`  - ${f.name} (${f.parameters.length} params)`));
    
    return functions;
  }

  private extractFunctionInfo(
    node: ts.FunctionDeclaration | ts.MethodDeclaration,
    sourceFile: ts.SourceFile
  ): FunctionInfo | null {
    const name = this.getFunctionName(node);
    if (!name) return null;

    const parameters = this.extractParameters(node, sourceFile);
    const returnType = this.extractReturnType(node, sourceFile);
    const isAsync = this.isAsyncFunction(node);
    const isExported = this.isExported(node);

    return {
      name,
      startPos: node.getStart(sourceFile),
      endPos: node.getEnd(),
      parameters,
      returnType,
      isAsync,
      isExported,
      fullText: node.getText(sourceFile),
      leadingComments: this.getLeadingComments(node, sourceFile)
    };
  }

  private extractArrowFunctionInfo(
    name: string,
    node: ts.ArrowFunction,
    sourceFile: ts.SourceFile
  ): FunctionInfo | null {
    const parameters = this.extractParameters(node, sourceFile);
    const returnType = this.extractReturnType(node, sourceFile);
    const isAsync = !!(node.modifiers?.some(mod => mod.kind === ts.SyntaxKind.AsyncKeyword));

    return {
      name,
      startPos: node.getStart(sourceFile),
      endPos: node.getEnd(),
      parameters,
      returnType,
      isAsync,
      isExported: false,
      fullText: node.getText(sourceFile),
      leadingComments: this.getLeadingComments(node, sourceFile)
    };
  }

  private getFunctionName(node: ts.FunctionDeclaration | ts.MethodDeclaration): string | null {
    if (node.name) {
      return node.name.getText();
    }
    return null;
  }

  private extractParameters(
    node: ts.FunctionDeclaration | ts.MethodDeclaration | ts.ArrowFunction,
    sourceFile: ts.SourceFile
  ): ParameterInfo[] {
    return node.parameters.map(param => ({
      name: param.name.getText(sourceFile),
      type: param.type ? param.type.getText(sourceFile) : 'any',
      isOptional: !!param.questionToken
    }));
  }

  private extractReturnType(
    node: ts.FunctionDeclaration | ts.MethodDeclaration | ts.ArrowFunction,
    sourceFile: ts.SourceFile
  ): string {
    if (node.type) {
      return node.type.getText(sourceFile);
    }
    return 'void';
  }

  private isAsyncFunction(node: ts.FunctionDeclaration | ts.MethodDeclaration | ts.ArrowFunction): boolean {
    return !!(node.modifiers?.some(mod => mod.kind === ts.SyntaxKind.AsyncKeyword));
  }

  private isExported(node: ts.FunctionDeclaration | ts.MethodDeclaration): boolean {
    if (ts.isFunctionDeclaration(node)) {
      return !!(node.modifiers?.some(mod => mod.kind === ts.SyntaxKind.ExportKeyword));
    }
    // Check if the parent class is exported for methods
    if (ts.isMethodDeclaration(node)) {
      const classDecl = node.parent;
      if (ts.isClassDeclaration(classDecl)) {
        return !!(classDecl.modifiers?.some(mod => mod.kind === ts.SyntaxKind.ExportKeyword));
      }
    }
    return false;
  }

  private getLeadingComments(node: ts.Node, sourceFile: ts.SourceFile): string[] {
    const fullText = sourceFile.getFullText();
    const commentRanges = ts.getLeadingCommentRanges(fullText, node.getFullStart());
    
    if (!commentRanges) return [];

    return commentRanges.map(range => 
      fullText.substring(range.pos, range.end)
    );
  }
}