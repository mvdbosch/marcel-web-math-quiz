import { MentalType, ProblemType } from '../types'

export const BASIC_MENTAL_TYPES: MentalType[] = [
  MentalType.Add,
  MentalType.Subtract,
  MentalType.Multiply,
  MentalType.Divide,
]

export const ADVANCED_MENTAL_TYPES: MentalType[] = [
  MentalType.Power,
  MentalType.Root,
]

export const FRACTIONS_PERCENTAGE_TYPES: ProblemType[] = [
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
]
