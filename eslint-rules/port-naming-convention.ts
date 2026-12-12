import { ESLintUtils, TSESTree } from '@typescript-eslint/utils';
import ts from 'typescript';

type Options = [];
type MessageIds = 'missingPortPrefix';

export default ESLintUtils.RuleCreator.withoutDocs<Options, MessageIds>({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      missingPortPrefix: 'Port "{{name}}" must be prefixed with "$".',
    },
  },

  defaultOptions: [],

  create(context) {
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();

    function isPort(type: ts.Type): boolean {
      return type.aliasSymbol?.getName() === 'Port';
    }

    function checkIdentifier(node: TSESTree.Identifier): void {
      if (node.name.startsWith('$')) {
        return;
      }

      const tsNode = services.esTreeNodeToTSNodeMap.get(node);
      const type = checker.getTypeAtLocation(tsNode);

      if (isPort(type)) {
        context.report({
          node,
          messageId: 'missingPortPrefix',
          data: {
            name: node.name,
          },
        });
      }
    }

    function checkBinding(node: TSESTree.Node): void {
      switch (node.type) {
        case 'Identifier':
          checkIdentifier(node);
          break;

        case 'AssignmentPattern':
          checkBinding(node.left);
          break;

        case 'RestElement':
          checkBinding(node.argument);
          break;

        case 'ObjectPattern':
          for (const property of node.properties) {
            if (property.type === 'Property') {
              checkBinding(property.value);
            } else {
              checkBinding(property.argument);
            }
          }
          break;

        case 'ArrayPattern':
          for (const element of node.elements) {
            if (element) {
              checkBinding(element);
            }
          }
          break;

        case 'TSParameterProperty':
          checkBinding(node.parameter);
          break;
      }
    }

    return {
      VariableDeclarator(node) {
        checkBinding(node.id);
      },

      PropertyDefinition(node) {
        if (!node.computed && node.key.type === 'Identifier') {
          checkIdentifier(node.key);
        }
      },

      Property(node) {
        if (
          node.parent.type === 'ObjectExpression' &&
          !node.computed &&
          node.key.type === 'Identifier'
        ) {
          checkIdentifier(node.key);
        }
      },

      TSPropertySignature(node) {
        if (!node.computed && node.key.type === 'Identifier') {
          checkIdentifier(node.key);
        }
      },

      FunctionDeclaration(node) {
        node.params.forEach(checkBinding);
      },

      FunctionExpression(node) {
        node.params.forEach(checkBinding);
      },

      ArrowFunctionExpression(node) {
        node.params.forEach(checkBinding);
      },
    };
  },
});
