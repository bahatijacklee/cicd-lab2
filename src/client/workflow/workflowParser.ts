import { LineCounter, parseDocument } from 'yaml';
import type { ValidationIssue } from './types';

export type WorkflowData = Record<string, unknown>;

export const isWorkflowMap = (value: unknown): value is WorkflowData =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const asWorkflowString = (value: unknown): string | undefined =>
  typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
    ? String(value)
    : undefined;

export const asWorkflowStringMap = (value: unknown): Record<string, string> => {
  if (!isWorkflowMap(value)) return {};
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, item]) => {
      const stringValue = asWorkflowString(item);
      return stringValue === undefined ? [] : [[key, stringValue]];
    }),
  );
};

export const asWorkflowStringList = (value: unknown): string[] => {
  const values = Array.isArray(value) ? value : value === undefined ? [] : [value];
  return values.flatMap((item) => {
    const stringValue = asWorkflowString(item);
    return stringValue === undefined ? [] : [stringValue];
  });
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const workflowKeyLine = (source: string, key: string): number | undefined => {
  const match = new RegExp(`^\\s*${escapeRegex(key)}\\s*:`, 'm').exec(source);
  return match ? source.slice(0, match.index).split('\n').length : undefined;
};

export const validationIssue = (
  category: ValidationIssue['category'],
  severity: ValidationIssue['severity'],
  message: string,
  line?: number,
): ValidationIssue => ({ category, severity, message, ...(line ? { line } : {}) });

export function parseWorkflowYaml(source: string): {
  value?: WorkflowData;
  issues: ValidationIssue[];
} {
  const lineCounter = new LineCounter();
  const document = parseDocument(source, {
    lineCounter,
    prettyErrors: true,
    uniqueKeys: true,
  });
  const issues = [
    ...document.errors.map((error) =>
      validationIssue('syntax', 'error', error.message, error.linePos?.[0]?.line),
    ),
    ...document.warnings.map((warning) =>
      validationIssue('syntax', 'warning', warning.message, warning.linePos?.[0]?.line),
    ),
  ];
  if (issues.some((item) => item.category === 'syntax' && item.severity === 'error')) return { issues };

  let value: unknown;
  try {
    value = document.toJS({ maxAliasCount: 50 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to convert YAML to workflow data.';
    return { issues: [...issues, validationIssue('syntax', 'error', message)] };
  }
  if (!isWorkflowMap(value)) {
    return {
      issues: [...issues, validationIssue('configuration', 'error', 'A workflow must be a YAML mapping.')],
    };
  }
  return { value, issues };
}
