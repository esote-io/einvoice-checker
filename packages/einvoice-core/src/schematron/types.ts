export type MessagePart = { text: string } | { select: string };

export interface CompiledLet {
  name: string;
  value: string;
}

export interface CompiledCheck {
  kind: 'assert' | 'report';
  id: string;
  /** "fatal" | "error" | "warning" | "information" (as written in the rules) */
  flag: string;
  test: string;
  message: MessagePart[];
}

export interface CompiledRule {
  context: string;
  lets: CompiledLet[];
  checks: CompiledCheck[];
}

export interface CompiledRuleSet {
  id: string;
  namespaces: Record<string, string>;
  globalLets: CompiledLet[];
  /** XQuery function declarations translated from xsl:function */
  functions: { name: string; declaration: string }[];
  patterns: { id: string; rules: CompiledRule[] }[];
  /** External XML documents referenced with document(), keyed by variable name. */
  resources: Record<string, string>;
}

export interface Finding {
  ruleSet: string;
  id: string;
  flag: string;
  /** XPath location of the node the rule fired on */
  location: string;
  message: string;
  test: string;
}
