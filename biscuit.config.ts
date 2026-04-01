export default {
  tasks: {
    default: {
      include: ["src/**/*.ts"],
      exclude: ["**/*.test.ts"],
      instructions: "This is the biscuit codebase itself. Focus on the src/ directory.",
    },
    "fix-bug": {
      include: ["src/**/*.ts", "test/**/*.ts"],
      instructions: "Look at both source and test files to understand the bug.",
    },
  },
};
