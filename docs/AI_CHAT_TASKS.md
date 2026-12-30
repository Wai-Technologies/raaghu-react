# AI chat: task plan

Design and props: [AI_CHAT_DESIGN.md](AI_CHAT_DESIGN.md).

## How we work

- Base branch: `user/sagar/task-assistant-ui-feature-ai-chat-30-12-2026`.
- One component, one branch from the base branch, one pull request back into it.
- Merge `development` into the base branch regularly.
- Finish and demo a phase before starting the next.
- MUI only, no new libraries.
- Related elements may share one component.

## Done, for every component

- `rds-x.tsx`, `rds-x.scss`, `rds-x.stories.tsx` and `rds-x.test.tsx`.
- Exported with its props type from `ai-shared/index.ts`. Raise the `ai` size limit in `package.json` when needed.
- `--rds-*` tokens only, checked in light and dark.
- Keyboard usable, icon buttons labelled, built-in text overridable.
- `npm run lint`, `npm run type-check:all` and the component's tests pass.
- Reviewed before merge.

## Phase 1

### Replies

- [ ] Markdown text
- [ ] Streaming text
- [ ] Code block
- [ ] Message
- [ ] Typing indicator
- [ ] Message actions

### Tools and agents

- [ ] Reasoning
- [ ] Tool call
- [ ] Tool fallback
- [ ] Tool failure
- [ ] Tool group

### Input

- [ ] Composer with send and stop
- [ ] Follow-up suggestions
- [ ] Slash commands
- [ ] Mentions
- [ ] Composer trigger popover
- [ ] Directive text

### Thread and knowledge

- [ ] Thread
- [ ] Scroll anchor
- [ ] Connection state
- [ ] Thread list
- [ ] Thread list sidebar
- [ ] Thread search

## Phase 2

### Replies

- [ ] Message branches
- [ ] Message queue
- [ ] Edit a sent message
- [ ] Feedback dialog
- [ ] Stopped run
- [ ] Regenerate with
- [ ] Confidence
- [ ] Guardrail notice
- [ ] Message timing
- [ ] Quote

### Tools and agents

- [ ] Run activity
- [ ] Tool timeline
- [ ] Elicitation form
- [ ] Permission grant
- [ ] Approval card
- [ ] Agent plan
- [ ] Todo list
- [ ] Option list
- [ ] Question flow
- [ ] Task card
- [ ] Subagent list
- [ ] Agent status

### Input

- [ ] Reasoning effort
- [ ] Context
- [ ] Context display
- [ ] Context breakdown
- [ ] Cost meter
- [ ] Quota banner
- [ ] Draft restore
- [ ] Prompt library
- [ ] Command palette

### Thread and knowledge

- [ ] Sources
- [ ] Inline citation
- [ ] Web search
- [ ] Link preview
- [ ] Retrieval chunks
- [ ] Document reference
- [ ] Memory
- [ ] Research report
- [ ] Search in conversation
- [ ] Conversation map
- [ ] Shared conversation
- [ ] Settings
- [ ] Assistant modal
- [ ] Assistant sidebar
- [ ] Canvas

## Phase 3

### Replies

- [ ] Number ticker
- [ ] Spec sheet
- [ ] Comparison
- [ ] Score breakdown
- [ ] Diagram (simple SVG)
- [ ] Flow graph (simple SVG)

### Tools and agents

- [ ] Terminal block
- [ ] Code diff
- [ ] Reviewable diff
- [ ] File tree
- [ ] Computer use
- [ ] Web preview
- [ ] Trace waterfall
- [ ] Server panel
- [ ] MCP config dialog

### Input

- [ ] Dictation (browser speech)
- [ ] Read aloud (browser speech)
- [ ] Voice conversation
- [ ] Orb
- [ ] Image generation
- [ ] Generative UI
- [ ] Model logos (check brand rules first)

### Thread and knowledge

- [ ] Recommendation card
- [ ] Artifact card
- [ ] Agent card
- [ ] Handoff
- [ ] Background runs
- [ ] Checkpoints
- [ ] Schedule

## Needs a decision

Math and Mermaid diagram are not realistic without a library. They are left out unless the MUI-only rule changes for them.
