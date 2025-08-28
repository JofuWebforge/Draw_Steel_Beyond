-- Character Validation Schema Updates
-- Add constraints and rules tables to enforce Draw Steel character creation rules

-- First, let's add validation fields to the existing characters table
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'characters' AND column_name = 'creation_step') THEN
    ALTER TABLE characters ADD COLUMN creation_step INTEGER DEFAULT 1;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'characters' AND column_name = 'is_complete') THEN
    ALTER TABLE characters ADD COLUMN is_complete BOOLEAN DEFAULT FALSE;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'characters' AND column_name = 'validation_errors') THEN
    ALTER TABLE characters ADD COLUMN validation_errors JSONB DEFAULT '[]'::jsonb;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'characters' AND column_name = 'last_validated') THEN
    ALTER TABLE characters ADD COLUMN last_validated TIMESTAMP WITH TIME ZONE DEFAULT NOW();
  END IF;
END $$;

-- Add constraints to prevent invalid character states
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'check_valid_level') THEN
    ALTER TABLE characters ADD CONSTRAINT check_valid_level CHECK (level >= 1 AND level <= 20);
  END IF;
END $$;

-- Character Rules Definition Table
CREATE TABLE IF NOT EXISTS character_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rule_name TEXT NOT NULL UNIQUE,
  rule_type TEXT NOT NULL, -- 'required', 'max_count', 'prerequisite', 'calculation'
  target_type TEXT NOT NULL, -- 'ancestry', 'class', 'ability', 'kit', 'culture', etc.
  max_selections INTEGER,
  min_selections INTEGER DEFAULT 0,
  level_requirement INTEGER DEFAULT 1,
  prerequisite_rules JSONB DEFAULT '{}'::jsonb,
  calculation_formula TEXT, -- For derived values like stamina
  error_message TEXT NOT NULL,
  warning_message TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Character Selection Tracking Table
CREATE TABLE IF NOT EXISTS character_selections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  character_id UUID REFERENCES characters(id) ON DELETE CASCADE,
  selection_type TEXT NOT NULL, -- 'ancestry', 'culture', 'career', 'class', 'kit', 'ability', etc.
  selected_id UUID NOT NULL, -- References the specific item selected
  selected_name TEXT NOT NULL, -- Cache the name for quick access
  selection_order INTEGER DEFAULT 1, -- For ordered selections like abilities
  source_type TEXT, -- Where this selection came from: 'ancestry', 'class', 'advancement', etc.
  is_automatic BOOLEAN DEFAULT FALSE, -- True for automatic selections (like ancestry languages)
  can_be_changed BOOLEAN DEFAULT TRUE, -- False for locked selections
  selected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(character_id, selection_type, selected_id)
);

-- Character Prerequisites Table
CREATE TABLE IF NOT EXISTS character_prerequisites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  character_id UUID REFERENCES characters(id) ON DELETE CASCADE,
  prereq_type TEXT NOT NULL, -- 'ability', 'advancement', 'feat', etc.
  prereq_target_id UUID NOT NULL,
  requirement_type TEXT NOT NULL, -- 'level', 'characteristic', 'ancestry', 'class', etc.
  requirement_value TEXT NOT NULL, -- The specific requirement
  is_met BOOLEAN DEFAULT FALSE,
  checked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert standard Draw Steel character creation rules
INSERT INTO character_rules (rule_name, rule_type, target_type, min_selections, max_selections, error_message) VALUES
  ('single_ancestry', 'required', 'ancestry', 1, 1, 'You must select exactly one ancestry'),
  ('single_culture', 'required', 'culture', 1, 1, 'You must select exactly one culture'),
  ('single_career', 'required', 'career', 1, 1, 'You must select exactly one career/background'),
  ('single_class', 'required', 'class', 1, 1, 'You must select exactly one class'),
  ('single_kit', 'required', 'kit', 1, 1, 'You must select exactly one starting kit'),
  ('single_complication', 'required', 'complication', 1, 1, 'You must select exactly one complication'),
  ('characteristic_points', 'calculation', 'characteristics', 54, 54, 'Characteristic points must total exactly 54'),
  ('starting_abilities', 'max_count', 'ability', 0, 3, 'You can select up to 3 starting abilities'),
  ('languages', 'max_count', 'language', 1, 5, 'You can know 1-5 languages')
ON CONFLICT (rule_name) DO NOTHING;

-- Character State Validation Function
CREATE OR REPLACE FUNCTION validate_character_state(char_id UUID)
RETURNS JSONB AS $$
DECLARE
  validation_result JSONB := '{"isValid": true, "errors": [], "warnings": []}';
  error_array JSONB := '[]';
  warning_array JSONB := '[]';
  rule_record RECORD;
  selection_count INTEGER;
  character_record RECORD;
BEGIN
  -- Get character record
  SELECT * INTO character_record FROM characters WHERE id = char_id;
  
  IF NOT FOUND THEN
    RETURN '{"isValid": false, "errors": [{"code": "CHARACTER_NOT_FOUND", "message": "Character not found"}]}';
  END IF;
  
  -- Check each rule
  FOR rule_record IN SELECT * FROM character_rules WHERE is_active = TRUE LOOP
    
    -- Count current selections of this type
    SELECT COUNT(*) INTO selection_count 
    FROM character_selections 
    WHERE character_id = char_id AND selection_type = rule_record.target_type;
    
    -- Check minimum requirements
    IF rule_record.min_selections > 0 AND selection_count < rule_record.min_selections THEN
      error_array := error_array || jsonb_build_object(
        'code', rule_record.rule_name,
        'field', rule_record.target_type,
        'message', rule_record.error_message,
        'severity', 'error'
      );
    END IF;
    
    -- Check maximum limits
    IF rule_record.max_selections IS NOT NULL AND selection_count > rule_record.max_selections THEN
      error_array := error_array || jsonb_build_object(
        'code', rule_record.rule_name || '_exceeded',
        'field', rule_record.target_type,
        'message', 'Too many ' || rule_record.target_type || ' selections',
        'severity', 'error'
      );
    END IF;
    
  END LOOP;
  
  -- Build final result
  validation_result := jsonb_build_object(
    'isValid', jsonb_array_length(error_array) = 0,
    'errors', error_array,
    'warnings', warning_array
  );
  
  -- Update character validation cache
  UPDATE characters 
  SET validation_errors = error_array,
      last_validated = NOW(),
      is_complete = (jsonb_array_length(error_array) = 0)
  WHERE id = char_id;
  
  RETURN validation_result;
END;
$$ LANGUAGE plpgsql;

-- Character Selection Helper Function
CREATE OR REPLACE FUNCTION add_character_selection(
  char_id UUID,
  sel_type TEXT,
  sel_id UUID,
  sel_name TEXT,
  is_auto BOOLEAN DEFAULT FALSE
)
RETURNS BOOLEAN AS $$
DECLARE
  existing_count INTEGER;
  max_allowed INTEGER;
BEGIN
  -- Check if this would violate rules
  SELECT max_selections INTO max_allowed 
  FROM character_rules 
  WHERE target_type = sel_type AND is_active = TRUE;
  
  SELECT COUNT(*) INTO existing_count 
  FROM character_selections 
  WHERE character_id = char_id AND selection_type = sel_type;
  
  IF max_allowed IS NOT NULL AND existing_count >= max_allowed THEN
    RETURN FALSE;
  END IF;
  
  -- Insert the selection
  INSERT INTO character_selections (
    character_id, selection_type, selected_id, selected_name, is_automatic
  ) VALUES (
    char_id, sel_type, sel_id, sel_name, is_auto
  ) ON CONFLICT (character_id, selection_type, selected_id) DO NOTHING;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_character_selections_char_id ON character_selections(character_id);
CREATE INDEX IF NOT EXISTS idx_character_selections_type ON character_selections(selection_type);
CREATE INDEX IF NOT EXISTS idx_character_rules_target ON character_rules(target_type);
CREATE INDEX IF NOT EXISTS idx_character_prerequisites_char_id ON character_prerequisites(character_id);

-- Comments for documentation
COMMENT ON TABLE character_rules IS 'Defines validation rules for character creation and advancement';
COMMENT ON TABLE character_selections IS 'Tracks all selections made for each character';
COMMENT ON TABLE character_prerequisites IS 'Tracks prerequisite requirements for character abilities and features';
COMMENT ON FUNCTION validate_character_state(UUID) IS 'Validates a character against all active rules and returns validation result';
COMMENT ON FUNCTION add_character_selection(UUID, TEXT, UUID, TEXT, BOOLEAN) IS 'Safely adds a selection to a character with rule validation';