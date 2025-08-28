import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

// Draw Steel specific utilities
export function calculateMaxStamina(baseStamina: number, level: number, staminaPerLevel: number): number {
  return baseStamina + (level - 1) * staminaPerLevel
}

export function calculateCharacteristicBonus(score: number): number {
  return Math.floor((score - 10) / 2)
}

// Validation helpers
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function isValidCharacterName(name: string): boolean {
  return name.length >= 2 && name.length <= 50 && /^[a-zA-Z\s'-]+$/.test(name)
}