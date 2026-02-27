# Supported Coding Agents

This project supports three coding agents with minimal overlap to avoid duplicated instructions.

## Supported Agents

### 1. **Claude Code** (VS Code)
**Instructions file:** [`CLAUDE.md`](CLAUDE.md)

Claude-specific instruction file that points to the shared `.instructions.md` context.

**How to use:**
- Open a file in the project
- Summon Claude Code assistant
- Ask questions or request modifications
- Claude references this file automatically

### 2. **GitHub Copilot** (VS Code, JetBrains, Visual Studio, etc.)
**Instructions file:** [`.instructions.md`](.instructions.md)

GitHub Copilot uses the standard `.instructions.md` format. This file provides project context accessible to Copilot whenever it assists with code in this workspace.

**How to use:**
- Install GitHub Copilot extension in your IDE
- Open any file in the project
- Use Copilot chat (`Ctrl+Shift+I` / `Cmd+Shift+I`) or inline completions
- Copilot automatically references the `.instructions.md` file

### 3. **Codex**
**Instructions file:** [`.instructions.md`](.instructions.md)

Codex uses the same standard instructions file as Copilot to avoid duplication.

## Which File Does Your Agent Use?

| Agent | File | Type | Format |
|-------|------|------|--------|
| Claude Code | `CLAUDE.md` | Custom | Markdown |
| GitHub Copilot | `.instructions.md` | Standard | Markdown |
| Codex | `.instructions.md` | Standard | Markdown |

## Updating Instructions

To avoid duplicated content:

1. **Update `.instructions.md`** for Copilot/Codex changes
2. **Update `CLAUDE.md`** only when Claude-specific detail is needed
3. Keep AGENTS.md as a short routing guide
