import { isValidElement, type ReactElement } from 'react';

export interface FoundElement {
  type: unknown;
  props: Record<string, unknown>;
}

export function elementsOf(node: unknown): FoundElement[] {
  if (Array.isArray(node)) return node.flatMap(elementsOf);
  if (!isValidElement(node)) return [];
  const element = node as ReactElement<Record<string, unknown>>;
  return [{ type: element.type, props: element.props }, ...elementsOf(element.props.children)];
}
