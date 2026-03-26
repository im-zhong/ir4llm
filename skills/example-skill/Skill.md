---
name: example-skill
description: A sample skill demonstrating proper format and structure
version: 1.0.0
author: IR4LLM Team
---

# Example Skill

This is a sample skill that demonstrates the proper format and structure for IR4LLM skills. Use this as a template when creating your own skills.

## When to Use

Use this skill when you need to:
- Understand the skill format
- Create a new skill from scratch
- Reference best practices for skill development

## Instructions

When executing this skill:

1. **Read the parameters** provided to understand the task context
2. **Process the input** according to the specific requirements
3. **Generate output** in the requested format
4. **Handle edge cases** gracefully with appropriate error messages
5. **Return results** that are clear, actionable, and properly formatted

## Examples

### Example 1: Basic Usage

**Input:**
```json
{
  "task": "greet",
  "name": "World"
}
```

**Output:**
```
Hello, World! Welcome to IR4LLM.
```

### Example 2: With Parameters

**Input:**
```json
{
  "task": "analyze",
  "data": [1, 2, 3, 4, 5],
  "operation": "sum"
}
```

**Output:**
```
Sum of [1, 2, 3, 4, 5] = 15
```

### Example 3: Error Handling

**Input:**
```json
{
  "task": "divide",
  "numerator": 10,
  "denominator": 0
}
```

**Output:**
```
Error: Cannot divide by zero. Please provide a non-zero denominator.
```

## Best Practices

- **Be Clear**: Provide unambiguous instructions for what the skill should do
- **Include Examples**: Show 2-3 examples of typical usage
- **Handle Errors**: Describe how to handle common error cases
- **Stay Focused**: Focus on a single, well-defined capability
- **Be Concise**: Keep instructions brief but comprehensive

## Edge Cases

When executing this skill, be prepared to handle:

1. **Missing Parameters**: If required parameters are missing, ask for clarification
2. **Invalid Input**: Validate input data before processing
3. **Empty Results**: Return a meaningful message when no results are found
4. **Rate Limits**: If calling external services, respect rate limits
5. **Timeouts**: Handle operation timeouts gracefully with helpful messages

## Tips for Getting Best Results

- Provide clear, specific task descriptions when calling this skill
- Include all relevant parameters and context
- Specify the desired output format if you have preferences
- Review the results and ask follow-up questions if needed
- Use this skill as part of a larger workflow when appropriate
