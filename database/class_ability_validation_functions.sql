-- Class-Specific Ability Validation Functions
-- Functions to ensure characters can only select abilities appropriate to their class

-- Function to check if a character can select a specific ability
CREATE OR REPLACE FUNCTION can_character_select_ability(
  char_id UUID,
  ability_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
  character_class TEXT;
  ability_folder TEXT;
  has_access BOOLEAN := FALSE;
BEGIN
  -- Get the character's class
  SELECT c.name INTO character_class
  FROM characters ch
  JOIN classes c ON ch.class_id = c.id
  WHERE ch.id = char_id;
  
  IF character_class IS NULL THEN
    RETURN FALSE; -- Character has no class
  END IF;
  
  -- Get the ability's folder
  SELECT folder INTO ability_folder
  FROM game_content 
  WHERE id = ability_id::TEXT AND type = 'ability';
  
  IF ability_folder IS NULL THEN
    RETURN FALSE; -- Ability not found
  END IF;
  
  -- Check if the character's class has access to this ability folder
  SELECT EXISTS(
    SELECT 1 FROM class_ability_access 
    WHERE class_name = character_class 
      AND folder_id = ability_folder
  ) INTO has_access;
  
  RETURN has_access;
END;
$$ LANGUAGE plpgsql;

-- Function to get valid abilities for a character's class
CREATE OR REPLACE FUNCTION get_valid_abilities_for_character(
  char_id UUID,
  filter_ability_type TEXT DEFAULT NULL
)
RETURNS TABLE(
  ability_id TEXT,
  ability_name TEXT,
  ability_type TEXT,
  folder_id TEXT,
  access_type TEXT
) AS $$
DECLARE
  character_class TEXT;
BEGIN
  -- Get the character's class
  SELECT c.name INTO character_class
  FROM characters ch
  JOIN classes c ON ch.class_id = c.id
  WHERE ch.id = char_id;
  
  IF character_class IS NULL THEN
    RETURN; -- No class, no abilities
  END IF;
  
  -- Return abilities that this character can access
  RETURN QUERY
  SELECT 
    gc.id,
    gc.name,
    gc.system_data->>'type',
    gc.folder,
    caa.access_type
  FROM game_content gc
  JOIN class_ability_access caa ON gc.folder = caa.folder_id
  WHERE gc.type = 'ability'
    AND caa.class_name = character_class
    AND (filter_ability_type IS NULL OR gc.system_data->>'type' = filter_ability_type)
  ORDER BY gc.name;
END;
$$ LANGUAGE plpgsql;

-- Function to validate a character's current ability selections
CREATE OR REPLACE FUNCTION validate_character_abilities(char_id UUID)
RETURNS JSONB AS $$
DECLARE
  validation_result JSONB := '{"isValid": true, "errors": [], "warnings": []}';
  error_array JSONB := '[]';
  warning_array JSONB := '[]';
  ability_record RECORD;
  character_class TEXT;
  invalid_count INTEGER := 0;
BEGIN
  -- Get the character's class
  SELECT c.name INTO character_class
  FROM characters ch
  JOIN classes c ON ch.class_id = c.id
  WHERE ch.id = char_id;
  
  IF character_class IS NULL THEN
    RETURN jsonb_build_object(
      'isValid', false,
      'errors', jsonb_build_array(
        jsonb_build_object(
          'code', 'NO_CLASS',
          'message', 'Character must have a class selected'
        )
      ),
      'warnings', '[]'::jsonb
    );
  END IF;
  
  -- Check each ability selection
  FOR ability_record IN 
    SELECT 
      cs.selected_id,
      cs.selected_name,
      gc.folder,
      CASE 
        WHEN EXISTS(
          SELECT 1 FROM class_ability_access 
          WHERE class_name = character_class AND folder_id = gc.folder
        ) THEN true
        ELSE false
      END as is_valid
    FROM character_selections cs
    LEFT JOIN game_content gc ON cs.selected_id::TEXT = gc.id
    WHERE cs.character_id = char_id 
      AND cs.selection_type = 'ability'
  LOOP
    
    IF NOT ability_record.is_valid THEN
      invalid_count := invalid_count + 1;
      error_array := error_array || jsonb_build_object(
        'code', 'INVALID_CLASS_ABILITY',
        'field', 'abilities',
        'message', format('%s is not available to %s characters', 
                         ability_record.selected_name, character_class),
        'severity', 'error',
        'abilityId', ability_record.selected_id,
        'abilityName', ability_record.selected_name
      );
    END IF;
    
  END LOOP;
  
  -- Build final result
  validation_result := jsonb_build_object(
    'isValid', invalid_count = 0,
    'errors', error_array,
    'warnings', warning_array,
    'characterClass', character_class,
    'invalidAbilityCount', invalid_count
  );
  
  RETURN validation_result;
END;
$$ LANGUAGE plpgsql;

-- Function to get ability restrictions summary for a class
DROP FUNCTION IF EXISTS get_class_ability_summary(TEXT);
CREATE FUNCTION get_class_ability_summary(input_class_name TEXT)
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'className', input_class_name,
    'allowedFolders', jsonb_agg(
      jsonb_build_object(
        'folderId', folder_id,
        'accessType', access_type,
        'abilityCount', (
          SELECT COUNT(*) FROM game_content 
          WHERE type = 'ability' AND folder = folder_id
        )
      )
    ),
    'totalAllowedAbilities', COALESCE(SUM(
      (SELECT COUNT(*) FROM game_content 
       WHERE type = 'ability' AND folder = folder_id)
    ), 0)
  ) INTO result
  FROM class_ability_access caa
  WHERE caa.class_name = input_class_name;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Enhanced character selection function with class validation
CREATE OR REPLACE FUNCTION add_character_ability_selection(
  char_id UUID,
  ability_id UUID,
  ability_name TEXT
)
RETURNS JSONB AS $$
DECLARE
  can_select BOOLEAN;
  result JSONB;
BEGIN
  -- Check if character can select this ability
  SELECT can_character_select_ability(char_id, ability_id) INTO can_select;
  
  IF NOT can_select THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'INVALID_CLASS_ABILITY',
      'message', 'This ability is not available to your character''s class'
    );
  END IF;
  
  -- Check if already selected
  IF EXISTS(
    SELECT 1 FROM character_selections 
    WHERE character_id = char_id 
      AND selection_type = 'ability' 
      AND selected_id = ability_id::TEXT
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'ALREADY_SELECTED',
      'message', 'This ability is already selected'
    );
  END IF;
  
  -- Add the selection
  INSERT INTO character_selections (
    character_id, selection_type, selected_id, selected_name
  ) VALUES (
    char_id, 'ability', ability_id::TEXT, ability_name
  );
  
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Ability added successfully'
  );
END;
$$ LANGUAGE plpgsql;

-- Trigger to validate abilities when they're added
CREATE OR REPLACE FUNCTION validate_ability_selection_trigger()
RETURNS TRIGGER AS $$
BEGIN
  -- Only validate ability selections
  IF NEW.selection_type = 'ability' THEN
    -- Check if this is a valid selection
    IF NOT can_character_select_ability(NEW.character_id, NEW.selected_id::UUID) THEN
      RAISE EXCEPTION 'Character cannot select ability: %', NEW.selected_name
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
DROP TRIGGER IF EXISTS character_ability_validation_trigger ON character_selections;
CREATE TRIGGER character_ability_validation_trigger
  BEFORE INSERT OR UPDATE ON character_selections
  FOR EACH ROW
  EXECUTE FUNCTION validate_ability_selection_trigger();

-- Add additional validation rule for class-specific abilities
INSERT INTO character_rules (rule_name, rule_type, target_type, error_message, warning_message) VALUES
  ('class_specific_abilities', 'prerequisite', 'ability', 
   'Selected ability is not available to your character class', 
   'Some abilities may be restricted based on your class choice')
ON CONFLICT (rule_name) DO NOTHING;

-- Comments for documentation
COMMENT ON FUNCTION can_character_select_ability(UUID, UUID) IS 'Checks if a character can select a specific ability based on their class';
COMMENT ON FUNCTION get_valid_abilities_for_character(UUID, TEXT) IS 'Returns all abilities that a character can select based on their class';
COMMENT ON FUNCTION validate_character_abilities(UUID) IS 'Validates all ability selections for a character against class restrictions';
COMMENT ON FUNCTION get_class_ability_summary(TEXT) IS 'Returns a summary of allowed ability folders and counts for a given class';
COMMENT ON FUNCTION add_character_ability_selection(UUID, UUID, TEXT) IS 'Safely adds an ability selection with class validation';
COMMENT ON TABLE class_ability_access IS 'Defines which ability folders each class can access';