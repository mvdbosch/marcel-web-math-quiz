// ─── Shared question model ────────────────────────────────────────────────────
export interface GeneratedQuestion {
  questionText: string
  correctAnswer: string
  options: string[]       // always exactly 4 items
  explanation: string
  quizMode: string        // for display/debug
}

// ─── Feedback mode ────────────────────────────────────────────────────────────
export type FeedbackMode = 'off' | 'wrong-only' | 'all'
export type Language = 'nl' | 'en'
export type QuizMode = 'basic' | 'advanced' | 'fractions' | 'sequence' | 'mixed'
export type PlayMode = 'practice' | 'challenge'
export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'ultra'
export type MixedQuestionGroup = 'basic' | 'advanced' | 'squares' | 'fractions' | 'sequence'

// ─── Quiz session config (passed to QuizRunner via router state) ───────────────
export interface QuizSession {
  mode: QuizMode
  totalQuestions: number | null
  timerEnabled: boolean
  timerMinutes: number
  feedbackMode: FeedbackMode
  seed: number | null
  language: Language
  difficulty?: DifficultyLevel
  // mode-specific
  mathTypes?: ProblemType[]
  seqTypes?: string[]
  seqDifficulty?: DifficultyLevel
  seqAskMode?: 'next' | 'missing' | 'both'
  mentalTypes?: MentalType[]
  mentalDifficulty?: DifficultyLevel
  squaresMode?: SquaresMode
  squaresMinBase?: number
  squaresMaxBase?: number
  mixedGroups?: MixedQuestionGroup[]
}

// ─── Quiz result (for history) ────────────────────────────────────────────────
export interface QuizResult {
  id: string
  date: string
  mode: QuizMode
  totalQuestions: number
  score: number
  avgSeconds: number
}

// ─── Enums mirroring C# ───────────────────────────────────────────────────────

export enum ProblemType {
  PercentageOfNumber = 'PercentageOfNumber',
  Percentage_FindPercent = 'Percentage_FindPercent',
  Percentage_FindBase = 'Percentage_FindBase',
  Percentage_WhatPercent = 'Percentage_WhatPercent',
  Fraction_Multiply_ByInt = 'Fraction_Multiply_ByInt',
  Fraction_Add_Int = 'Fraction_Add_Int',
  Fraction_Multiply = 'Fraction_Multiply',
  Fraction_Divide = 'Fraction_Divide',
  Fraction_Add = 'Fraction_Add',
  Fraction_Subtract = 'Fraction_Subtract',
  Ratio_CrossSolve = 'Ratio_CrossSolve',
  Arithmetic_Expression = 'Arithmetic_Expression',
}

/** Ordered list matching C# enum declaration order */
export const ALL_PROBLEM_TYPES: ProblemType[] = [
  ProblemType.PercentageOfNumber,
  ProblemType.Percentage_FindPercent,
  ProblemType.Percentage_FindBase,
  ProblemType.Percentage_WhatPercent,
  ProblemType.Fraction_Multiply_ByInt,
  ProblemType.Fraction_Add_Int,
  ProblemType.Fraction_Multiply,
  ProblemType.Fraction_Divide,
  ProblemType.Fraction_Add,
  ProblemType.Fraction_Subtract,
  ProblemType.Ratio_CrossSolve,
  ProblemType.Arithmetic_Expression,
]

export const PROBLEM_TYPE_LABELS: Record<ProblemType, string> = {
  [ProblemType.PercentageOfNumber]: 'p% van N = ?',
  [ProblemType.Percentage_FindPercent]: '?% van N = M',
  [ProblemType.Percentage_FindBase]: 'p% van ? = M',
  [ProblemType.Percentage_WhatPercent]: 'A is ?% van B',
  [ProblemType.Fraction_Multiply_ByInt]: 'a/b × n',
  [ProblemType.Fraction_Add_Int]: 'a/b ± n',
  [ProblemType.Fraction_Multiply]: 'a/b × c/d',
  [ProblemType.Fraction_Divide]: 'a/b ÷ c/d',
  [ProblemType.Fraction_Add]: 'a/b + c/d',
  [ProblemType.Fraction_Subtract]: 'a/b − c/d',
  [ProblemType.Ratio_CrossSolve]: 'Verhouding a/? = ?/b',
  [ProblemType.Arithmetic_Expression]: 'Rekenexpressie',
}

export enum MentalType {
  Add = 'Add',
  Subtract = 'Subtract',
  Multiply = 'Multiply',
  Divide = 'Divide',
  Power = 'Power',
  Root = 'Root',
}

export const ALL_MENTAL_TYPES: MentalType[] = [
  MentalType.Add,
  MentalType.Subtract,
  MentalType.Multiply,
  MentalType.Divide,
  MentalType.Power,
  MentalType.Root,
]

export const MENTAL_TYPE_LABELS: Record<MentalType, string> = {
  [MentalType.Add]:      'Optellen (+)',
  [MentalType.Subtract]: 'Aftrekken (−)',
  [MentalType.Multiply]: 'Vermenigvuldigen (×)',
  [MentalType.Divide]:   'Delen (÷)',
  [MentalType.Power]:    'Machtsverheffen (^)',
  [MentalType.Root]:     'Wortels (√)',
}

export enum SquaresMode {
  Roots   = 'Roots',
  Squares = 'Squares',
  Mix     = 'Mix',
}

// Sequence type keys – order matches Program.cs SeqTypeKeys
export const SEQ_TYPE_KEYS = [
  'arithmetic',
  'geometric',
  'increasing_diffs',
  'alt_add_sub',
  'alt_doubling',
  'interleaved_two_aps',
  'interleaved_mixed_poly',
  'fibonacci_like',
  'primes',
  'polygonal',
  'quadratic',
  'repeating_diff',
  'power_steps',
  'digit_product',
  'poly_k',
  'frac_step',
  'frac_numden_pair',
  'frac_mix',
  'frac_combi',
] as const

export type SeqTypeKey = typeof SEQ_TYPE_KEYS[number]

export const MIXED_GROUP_KEYS: MixedQuestionGroup[] = [
  'basic',
  'advanced',
  'squares',
  'fractions',
  'sequence',
]
