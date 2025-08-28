// Core game content types for Draw Steel Beyond

export interface BaseGameContent {
  id: string
  name: string
  slug: string
  description?: string
  image_url?: string
  source_book?: string
  source_page?: number
  source_license?: string
  source_revision?: number
  system_data?: Record<string, any>
  created_at?: string
  updated_at?: string
}

export interface Ancestry extends BaseGameContent {
  traits?: AncestryTrait[]
}

export interface AncestryTrait {
  id: string
  ancestry_id: string
  name: string
  description?: string
  cost?: number
  system_data?: Record<string, any>
  created_at?: string
}

export interface Class extends BaseGameContent {
  heroic_resource_name?: string
  base_stamina?: number
  stamina_per_level?: number
  base_recoveries?: number
  subclasses?: Subclass[]
  advancements?: ClassAdvancement[]
}

export interface Subclass extends BaseGameContent {
  class_id: string
}

export interface Ability extends BaseGameContent {
  ability_type?: string
  resource_cost?: number
}

export interface Kit extends BaseGameContent {}

export interface ClassAdvancement {
  id: string
  class_id: string
  level_requirement: number
  advancement_type: string
  name: string
  description?: string
  item_uuid?: string
  system_data?: Record<string, any>
  created_at?: string
}

export interface Character {
  id: string
  user_id?: string
  name: string
  level?: number
  experience_points?: number
  ancestry_id?: string
  class_id?: string
  subclass_id?: string
  kit_id?: string
  current_stamina?: number
  current_recoveries?: number
  current_heroic_resource?: number
  backstory?: string
  system_data?: Record<string, any>
  created_at?: string
  updated_at?: string
  
  // Populated relations
  ancestry?: Ancestry
  class?: Class
  subclass?: Subclass
  kit?: Kit
  selected_traits?: AncestryTrait[]
  selected_abilities?: Ability[]
}

export interface Campaign {
  id: string
  director_id: string
  name: string
  description?: string
  settings?: Record<string, any>
  created_at?: string
  updated_at?: string
  characters?: Character[]
}

// Database table names for type safety
export type TableName = 
  | 'ancestries'
  | 'ancestry_traits'
  | 'classes'
  | 'subclasses'
  | 'abilities'
  | 'kits'
  | 'class_advancements'
  | 'characters'
  | 'character_ancestry_traits'
  | 'character_abilities'
  | 'campaigns'
  | 'campaign_characters'

// API response types
export interface ApiResponse<T> {
  data: T | null
  error?: string
  count?: number
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  page?: number
  per_page?: number
  total_pages?: number
}

// Search and filter types
export interface SearchFilters {
  query?: string
  type?: 'ancestry' | 'class' | 'ability' | 'kit'
  source_book?: string
  level_range?: [number, number]
}

// Character creation wizard steps
export type CharacterWizardStep = 
  | 'ancestry'
  | 'traits'
  | 'class'
  | 'subclass'
  | 'kit'
  | 'characteristics'
  | 'abilities'
  | 'backstory'
  | 'review'
  | 'complete'

export interface CharacterWizardState {
  current_step: CharacterWizardStep
  character_data: Partial<Character>
  validation_errors?: Record<string, string[]>
}