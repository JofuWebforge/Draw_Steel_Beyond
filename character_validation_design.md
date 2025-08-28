# Draw Steel Character Creation Validation System

## 🎯 Core Design Principles

1. **Fail Fast** - Catch errors as early as possible in the creation process
2. **Clear Feedback** - Always tell the user why something isn't allowed
3. **Progressive Guidance** - Only show valid options at each step
4. **Flexible Editing** - Allow changes but maintain rule compliance
5. **Rule Enforcement** - Never allow invalid characters to be saved

## 📋 Character Creation Rules (Draw Steel)

### **Required Selections (Must Have Exactly One)**
- ✅ **Ancestry** - One ancestry (Elf, Human, etc.)
- ✅ **Culture** - One cultural background  
- ✅ **Career** - One professional background
- ✅ **Class** - One of the 9 core classes
- ✅ **Kit** - One starting equipment/ability kit
- ⚠️ **Complication** - One character flaw/backstory

### **Optional Selections (0 or More)**
- 🔧 **Additional Languages** - Based on ancestry/culture
- 🎭 **Additional Skills** - Based on career/class
- ⭐ **Starting Abilities** - Class-based starting powers

### **Derived/Calculated Values**
- 🏃 **Speed** - Based on ancestry
- ❤️ **Stamina** - Class base + ancestry bonus
- 🔄 **Recoveries** - Class-based
- 🎲 **Characteristics** - Distributed points with class bonuses

## 🗄️ Database Validation Layer

### Enhanced Character Table Schema
```sql
-- Add validation constraints to existing character table
ALTER TABLE characters ADD CONSTRAINT check_single_ancestry 
  CHECK (array_length(ancestry_ids, 1) = 1);

ALTER TABLE characters ADD CONSTRAINT check_single_class
  CHECK (class_id IS NOT NULL);

ALTER TABLE characters ADD CONSTRAINT check_single_kit
  CHECK (kit_id IS NOT NULL);

-- Character state tracking
ALTER TABLE characters ADD COLUMN creation_step INTEGER DEFAULT 1;
ALTER TABLE characters ADD COLUMN is_complete BOOLEAN DEFAULT FALSE;
ALTER TABLE characters ADD COLUMN validation_errors JSONB;
```

### Character Validation Rules Table
```sql
CREATE TABLE character_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rule_type TEXT NOT NULL, -- 'required', 'max_count', 'prerequisite'
  target_type TEXT NOT NULL, -- 'ancestry', 'class', 'ability', etc.
  max_selections INTEGER,
  min_selections INTEGER DEFAULT 0,
  prerequisite_rules JSONB,
  error_message TEXT NOT NULL
);
```

## 🔧 API Validation Layer

### Character Validation Service
```typescript
interface CharacterValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  nextSteps: string[];
}

interface ValidationError {
  field: string;
  code: string;
  message: string;
  severity: 'error' | 'warning';
}

class CharacterValidator {
  // Real-time validation during creation
  validateStep(character: Partial<Character>, step: number): Promise<ValidationResult>
  
  // Final validation before saving
  validateComplete(character: Character): Promise<ValidationResult>
  
  // Check if a selection is valid
  canAddSelection(character: Character, type: string, itemId: string): Promise<boolean>
  
  // Get available options for current character state
  getValidOptions(character: Character, optionType: string): Promise<Option[]>
}
```

### Validation Rules Examples
```typescript
const validationRules = {
  ancestry: {
    required: true,
    maxSelections: 1,
    errorMessage: "You must select exactly one ancestry"
  },
  
  abilities: {
    maxSelections: (character: Character) => {
      // Calculate max based on class and level
      return character.class.startingAbilities + character.level;
    },
    prerequisiteCheck: (ability: Ability, character: Character) => {
      // Check if character meets ability prerequisites
      return ability.prerequisites.every(req => 
        character.meetsRequirement(req)
      );
    }
  },
  
  characteristics: {
    totalPoints: (character: Character) => {
      // Ensure characteristic points are properly distributed
      const total = Object.values(character.characteristics).reduce((a, b) => a + b);
      return total === 54; // Draw Steel standard
    }
  }
};
```

## 🎨 UI Validation Layer

### Step-by-Step Character Creation
```tsx
function CharacterCreationWizard() {
  const [character, setCharacter] = useState<PartialCharacter>({});
  const [currentStep, setCurrentStep] = useState(1);
  const [validationResult, setValidationResult] = useState<ValidationResult>();

  // Real-time validation
  useEffect(() => {
    validateCharacterStep(character, currentStep)
      .then(setValidationResult);
  }, [character, currentStep]);

  const steps = [
    { name: 'Ancestry', component: AncestrySelector },
    { name: 'Culture', component: CultureSelector },
    { name: 'Career', component: CareerSelector },
    { name: 'Class', component: ClassSelector },
    { name: 'Kit', component: KitSelector },
    { name: 'Characteristics', component: CharacteristicDistribution },
    { name: 'Abilities', component: AbilitySelector },
    { name: 'Final Review', component: CharacterReview }
  ];

  return (
    <div>
      <ProgressBar currentStep={currentStep} totalSteps={steps.length} />
      <StepComponent 
        character={character}
        onUpdate={setCharacter}
        validationResult={validationResult}
        availableOptions={getValidOptionsForStep(character, currentStep)}
      />
      <NavigationButtons 
        canProceed={validationResult?.canProceed}
        onNext={() => setCurrentStep(step => step + 1)}
        onPrev={() => setCurrentStep(step => step - 1)}
      />
    </div>
  );
}
```

### Smart Option Filtering
```tsx
function AncestrySelector({ character, onSelect, validationResult }) {
  const [ancestries, setAncestries] = useState<Ancestry[]>([]);
  
  useEffect(() => {
    // Only fetch valid options for current character state
    fetchValidAncestries(character).then(setAncestries);
  }, [character]);

  return (
    <div>
      <h2>Choose Your Ancestry</h2>
      {validationResult.errors.map(error => (
        <ErrorMessage key={error.code} error={error} />
      ))}
      
      <div className="ancestry-grid">
        {ancestries.map(ancestry => (
          <AncestryCard
            key={ancestry.id}
            ancestry={ancestry}
            selected={character.ancestryId === ancestry.id}
            disabled={!canSelectAncestry(ancestry, character)}
            onClick={() => onSelect(ancestry.id)}
          />
        ))}
      </div>
      
      <RequirementsSidebar 
        requirements={getAncestryRequirements()}
        character={character}
      />
    </div>
  );
}
```

## 🔒 Guard Rails Implementation

### 1. **Prevent Invalid Selections**
```typescript
// Before allowing a selection
if (!validator.canAddSelection(character, 'ability', abilityId)) {
  showError("This ability requires prerequisites you don't have");
  return;
}
```

### 2. **Smart Defaults**
```typescript
// Auto-select compatible options when possible
if (character.ancestry === 'elf' && !character.languages.includes('elvish')) {
  character.languages.push('elvish'); // Auto-add ancestral language
}
```

### 3. **Editing Protection**
```typescript
// When editing existing character
function handleAncestryChange(newAncestryId: string) {
  const conflicts = findConflictingSelections(character, 'ancestry', newAncestryId);
  
  if (conflicts.length > 0) {
    showConfirmDialog({
      title: "This will reset some selections",
      message: `Changing ancestry will remove: ${conflicts.join(', ')}`,
      onConfirm: () => applyAncestryChange(newAncestryId, conflicts)
    });
  }
}
```

### 4. **Save Protection**
```typescript
// Final validation before save
async function saveCharacter(character: Character) {
  const validation = await validator.validateComplete(character);
  
  if (!validation.isValid) {
    showValidationSummary(validation.errors);
    return false;
  }
  
  return await characterService.save(character);
}
```

## 🎯 Key Benefits

1. **🛡️ Bulletproof** - Multiple validation layers prevent invalid characters
2. **🎨 Great UX** - Users only see valid options, clear error messages
3. **🔧 Flexible** - Can edit existing characters while maintaining validity
4. **📊 Transparent** - Always shows what's required and why
5. **⚡ Fast** - Real-time validation prevents frustrating surprises

This system ensures players can never accidentally create invalid characters while providing a smooth, guided experience!