# TypeScript Best Practices Guide

This guide outlines modern TypeScript best practices for writing clean, maintainable, and type-safe code. Following these patterns helps prevent bugs, improves code quality, and makes development more efficient.

---

## 1. Configuration

### Enable Strict Mode

Always enable strict mode to catch type errors at compile time:

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,              // Catches undefined/null errors
    "strictNullChecks": true,      // Prevents null issues
    "noImplicitAny": true,       // Prevents implicit 'any' types
    "noUnusedLocals": true,       // Catches unused variables
    "noUnusedParameters": true,      // Catches unused parameters
    "noImplicitReturns": true,     // Catches missing return statements
  }
}
```

**Benefits:**
- Catches bugs early instead of at runtime
- Better IDE support with autocomplete
- Prevents accidental use of undefined
- Forces intentional design decisions
- Prevents unintended modifications

---

## 2. Type Safety

### Prefer Explicit Types

```typescript
// ❌ Avoid implicit any
function processData(data: unknown) {
  return data.filter(item => item.active);
}

 // ✅ Use explicit types
interface DataItem {
  id: string;
  active: boolean;
  value: any;
}

function processData(data: DataItem[]) {
  return data.filter((item: DataItem) => item.active);
}
```

**Best Practice:** Always define types for function parameters, return values, and data structures.

### Avoid Type Assertions

```typescript
// ❌ Runtime type assertion
const value: unknown = getInput();
const num = (value as number).toFixed(2); // Trusting runtime type

 // ✅ Type guard
function isNumber(value: unknown): value is number {
  return typeof value === "number";
}

function process(value: unknown): string {
  if (isNumber(value)) {
    return value.toFixed(2);
  }
  throw new Error("Expected number");
}

const num = process(value).toFixed(2);
```

---

## 3. Variable Declarations

### Prefer `const` Over `let`

```typescript
// ✅ Use const for constants
const DEFAULT_TIMEOUT = 30000;
const MAX_RETRIES = 3;
const API_KEY = "your-api-key";
```

**When to use `const`:**
- Configuration values that don't change
- Function return values that are fixed
- Enum-like constants
- Maximum/minimum limits

### Use `let` for Mutable State

```typescript
// ✅ Use let for state that changes
let currentIndex = 0;
let totalItems = 0;

function process(items: Item[]) {
  for (const item of items) {
    if (item.isValid) {
      currentIndex++;
      totalItems++;
    }
  }
  return { index: currentIndex, total: totalItems };
}
```

**When to use `let`:**
- Variables that are reassigned
- Loop counters
- Accumulator values
- Temporary transformation results

### Avoid `var` in Modern TypeScript

```typescript
// ❌ Avoid var - legacy behavior
var counter = 0; // Function-scoped, can be confusing

// ✅ Use let or const instead
let counter = 0; // Clear scoping
const MAX_VALUE = 100; // Clear it's a constant
```

**Why `var` is discouraged:**
- Hoisting behavior can be confusing
- No block-scoping
- Weakens type inference
- Modern TypeScript prefers `let` or `const`

---

## 4. Type Guards and Predicates

### Use Type Guards for Runtime Safety

```typescript
// ✅ Type guard for narrowing
function isString(value: unknown): value is string {
  return typeof value === "string";
}

function processValue(value: string | number) {
  if (isString(value)) {
    return value.toUpperCase();
  }
  return value.toString();
}
```

**Benefits:**
- Runtime type checking
- Better autocomplete in IDEs
- Self-documenting code

### Use Discriminated Unions

```typescript
// ✅ Discriminated union for type safety
type Result =
  | { type: "success"; data: T }
  | { type: "failure"; error: string };

function handleResult<T>(result: Result<T>): T | never {
  if (result.type === "success") {
    return result.data;
  }
  throw new Error(result.error);
}
```

### Use Type Predicates

```typescript
// ✅ Type predicate for filtering
function hasActiveItems(items: Item[]): items is { hasActive: boolean } {
  return items.some((item): item is { hasActive } => item.hasActive === true);
}
```

---

## 5. Interface Design

### Use Readonly for Immutability

```typescript
// ✅ Readonly interface prevents mutation
interface SkillMetadata {
  readonly name: string;
  readonly description: string;
  readonly dependencies?: string[];
}

// TypeScript enforces immutability after creation
```

**Benefits:**
- Prevents accidental modification
- Clear intent (this is a contract)
- Enables better optimization
- Thread-safe (shared references can't be modified)

### Define Clear Contracts

```typescript
// ✅ Interface as a contract
interface Processor<TInput, TOutput> {
  process(input: TInput): Promise<TOutput>;
}

// Implementation knows exactly what to expect
class DataProcessor implements Processor<string, string[]> {
  async process(input: string): Promise<string[]> {
    return input.split("\n");
  }
}
```

---

## 6. Function Design

### Use Explicit Parameter Types

```typescript
// ✅ Explicit types make intent clear
function calculate(
  a: number,
  b: number
): number {
  return a + b;
}

// ❌ Avoid implicit any
function calculate(a: any, b: any) {
  return a + b;
}
```

### Use Default Parameters

```typescript
// ✅ Default parameters provide sensible defaults
function connect(
  host: string,
  port: number = 8080,
  timeout: number = 5000
): Promise<Connection> {
  // ...
}
```

### Function Overloads for Flexibility

```typescript
// ✅ Multiple signatures for different use cases
function parse(content: string): Skill;
function parse(content: string, options: ParseOptions): Skill;
function parse(content: string, options: ParseOptions, encoding: string): Skill;
```

---

## 7. Error Handling

### Never Throw `any` or `unknown`

```typescript
// ❌ Bad - throwing untyped error
throw error; // Error type is unknown

// ✅ Good - throwing typed error
class SkillExecutionError extends Error {
  constructor(skillName: string, message: string) {
    super(`[${skillName}] ${message}`);
    this.name = "SkillExecutionError";
  }
}

throw new SkillExecutionError("data-analysis", "Timeout exceeded");
```

### Use Type Guards with Errors

```typescript
// ✅ Type guard for error handling
try {
  await operation();
} catch (error: unknown) {
  if (error instanceof Error) {
    console.error(`Operation failed: ${error.message}`);
  } else {
    console.error(`Unknown error: ${String(error)}`);
  }
}
```

---

## 8. Code Organization

### Separation of Concerns

```
lib/
├── schemas/              # Type definitions and interfaces
├── models/              # IR models (Plan, Graph)
├── operations/           # Operation implementations
├── services/           # External services
├── security/            # Security and validation
├── config/              # Configuration
└── skills/              # Domain-specific logic (Skills module)
```

**Benefits:**
- Clear module boundaries
- Easier navigation
- Better testability
- Prevents circular dependencies

### Naming Conventions

| Type | Convention | Example |
|------|-----------|---------|
| Interfaces | PascalCase | `SkillMetadata`, `SkillValidationResult` |
| Types | PascalCase | `OperationType`, `NodeType`, `SkillSecurityConfig` |
| Variables | camelCase | `skillName`, `executionTime`, `cacheTTL` |
| Constants | UPPER_SNAKE_CASE | `DEFAULT_TIMEOUT`, `MAX_FILE_SIZE`, `API_KEY` |
| Functions | camelCase | `validateSkillName()`, `parseYAML()`, `sanitizeSkillContent()` |

---

## 9. Security Best Practices

### Validate All Inputs

```typescript
// ✅ Validate before processing
function executeSkill(name: string, params: any): Promise<SkillResult> {
  const validation = validateSkillName(name);
  if (!validation.isValid) {
    return {
      success: false,
      error: validation.errors.join(", "),
    };
  }
  // ... safe execution
}
```

### Use Readonly for Sensitive Data

```typescript
// ✅ Readonly prevents modification
interface SecureConfig {
  readonly apiKey: string;
  readonly allowedHosts: string[];
}

// Runtime cannot modify
const config: SecureConfig = {
  apiKey: process.env.API_KEY!,
};
```

### Sanitize External Inputs

```typescript
// ✅ Sanitization prevents injection
function sanitizeCommand(cmd: string): string {
  return cmd.replace(/[;&|`$()]/g, "[REDACTED]");
}

const safe = sanitizeCommand(userInput);
exec(safe);
```

### Use Environment Variables for Secrets

```typescript
// ✅ Secrets in env, not in code
const API_KEY = process.env.API_KEY || "";
const DB_URL = process.env.DATABASE_URL || "http://localhost:5432";
```

---

## 10. Performance Best Practices

### Use `const` for Compiled Constants

```typescript
// ✅ Compiled constants are optimized
const DEFAULT_TIMEOUT_MS = 30000;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_RETRIES = 3;

// Runtime access is direct - no lookup overhead
```

### Use `flat` and `flatMap` Instead of Nested Loops

```typescript
// ❌ Bad - nested loops with push
function collectTags(items: Item[]): string[] {
  const tags: string[] = [];
  for (const item of items) {
    for (const tag of item.tags) {  // Nested loop - O(n*m)
      tags.push(tag);
    }
  }
  return tags;
}

// ✅ Good - flatMap - O(n*m) with n arrays
function collectTags(items: Item[]): string[] {
  return items.flatMap(item => item.tags); // Much faster
}
```

### Use Readonly for Large Data Structures

```typescript
// ✅ Readonly prevents re-renders
interface LargeData {
  readonly items: Item[];
  readonly index: number;
}

// Pass by reference - no copy needed
function process(data: LargeData): void {
  for (const item of data.items) {
    process(item);
  }
}
```

---

## 11. Documentation Best Practices

### Use JSDoc for Public APIs

```typescript
/**
 * Validates a skill name according to security rules.
 *
 * @param name - Skill name to validate
 * @returns Validation result
 * @throws Error if name is invalid
 *
 * @example
 * ```typescript
 * const result = validateSkillName("my-skill");
 * if (!result.isValid) {
 *   throw new Error(result.errors.join(", "));
 * }
 * ```
 */
static validateSkillName(name: string): SkillValidationResult {
  // ...
}
```

### Use TypeScript Comments for Implementation Details

```typescript
/**
 * Load skills from filesystem.
 * Note: Uses caching for performance.
 * TODO: Add file watching support.
 */
async loadAllSkills(): Promise<Record<string, Skill>> {
  const allSkills = await this.loader.loadAllSkills();
  // ...
}
```

### Use README.md for Module Documentation

```markdown
# Skills Module

This module provides reusable skill functionality for IR4LLM.

## Features

- Auto-creation of skills via LLM
- Skill registry with caching
- Security validation and sanitization
- Progressive disclosure API

## Usage

```typescript
import { skillRegistry } from './skill-registry';

// Load all skills
await skillRegistry.initialize();

// Get a specific skill
const skill = await skillRegistry.get('data-analysis');

// List all skills
const allSkills = skillRegistry.listNames();
```

---

## 12. Testing Best Practices

### Use Type Guards in Tests

```typescript
// ✅ Type guards for safety
describe('validateSkillName', () => {
  expect(validateSkillName('valid-name').isValid).toBe(true);
  expect(validateSkillName('')).isValid).toBe(false);
  expect(validateSkillName('invalid name').errors).toContainEqual([
    'Skill name must be a non-empty string'
  ]);
});
```

### Test Error Paths

```typescript
// ✅ Testing error handling
describe('error handling', () => {
  expect(() => validateSkillName('')).toThrow();

  expect(() => {
    validateSkillName('valid-name');
    // Should not throw
  }).not.toThrow();
});
```

---

## 13. Common Patterns

### Singleton Pattern

```typescript
// ✅ Singleton ensures single instance
class SkillRegistry {
  private static instance: SkillRegistry;

  static getInstance(): SkillRegistry {
    if (!SkillRegistry.instance) {
      SkillRegistry.instance = new SkillRegistry();
    }
    return SkillRegistry.instance;
  }
}
```

### Registry Pattern

```typescript
// ✅ Centralized resource management
class SkillRegistry {
  private skills: Map<string, RegistryEntry>;

  register(name: string, skill: Skill): void {
    this.skills.set(name, { skill, registeredAt: new Date() });
  }

  get(name: string): Skill | null {
    return this.skills.get(name) ?? null;
  }
}
```

---

## 14. Quick Reference

### Essential Type System Features

```typescript
// Primitive types
let name: string = "Alice";
let age: number = 30;
let active: boolean = true;

// Arrays
let numbers: number[] = [1, 2, 3];

// Objects
interface User {
  id: string;
  name: string;
}

// Union types
type Status = "loading" | "ready" | "error";

// Optional properties
interface Config {
  timeout?: number;
  retries?: number;
}
```

### Common Type Mistakes to Avoid

```typescript
// ❌ Don't do this
const data = response.data; // What type is data?

// ✅ Do this
interface Data {
  items: Item[];
}

const result: Data = response.data; // Clear type definition
```

---

## Summary

Following TypeScript best practices results in:

- ✅ **Fewer bugs** caught at compile time
- ✅ **Better code quality** with clear intent
- ✅ **Improved maintainability** with self-documenting types
- ✅ **Better IDE support** with autocomplete
- ✅ **More performant code** with optimization
- ✅ **More secure code** with validation
- ✅ **Better developer experience** with clear errors

**Key Takeaways:**

1. Always enable `strict: true` in tsconfig
2. Use `const` for constants and immutable data
3. Use `let` for mutable state that changes
4. Define explicit types for all parameters and returns
5. Use type guards for runtime safety
6. Use readonly interfaces for contracts
7. Validate all inputs before processing
8. Never throw `any` or `unknown` - use typed errors
9. Follow naming conventions consistently
10. Document public APIs with JSDoc

---

**For your IR4LLM project:**

Your Skills Module implementation already follows these best practices:
- ✅ Uses strict mode with explicit types
- ✅ Uses `const` for configuration constants
- ✅ Uses `let` for mutable state
- ✅ Uses type guards for validation
- ✅ Uses readonly interfaces for immutability
- ✅ Never throws untyped errors
- ✅ Follows naming conventions
- ✅ Validates all inputs

**Keep writing modern TypeScript!** 🚀
