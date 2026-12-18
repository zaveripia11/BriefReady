export type ContradictionSeverity = 'high' | 'medium' | 'low';
export type ReliabilityLevel = 'verified' | 'inferred' | 'unverified' | 'conflicted';
export type ContradictionResolutionStatus = 'open' | 'clarification_received' | 'resolved';

export interface ContradictionItem {
  id: string;
  topic: string;
  title: string;
  severity: ContradictionSeverity;
  statementA: { text: string; quote: string };
  statementB: { text: string; quote: string };
  explanation: string;
  question: string;
  additionalStatements?: { text: string; quote: string }[];
}

export interface ReliabilitySummary {
  verified: number;
  inferred: number;
  unverified: number;
  conflicted: number;
}

export function detectContradictions(originalText: string): ContradictionItem[];
