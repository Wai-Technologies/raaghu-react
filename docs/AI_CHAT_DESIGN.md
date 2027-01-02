# AI chat components: design

## Rules

- Built on MUI, SCSS and `--rds-*` tokens, like the rest of Raaghu. No new third-party libraries.
- Props and callbacks only. No network calls, no AI SDK, no chat state library.
- Published as `@waiin/raaghu-react/ai`.
- The existing AI components (`RdsCompAiChatBot`, `RdsCompAiMessageBox`, `RdsCompAiTypingSection`) stay as they are. Their message is a single text string, so the new set is built beside them.

## Message format

Defined in `raaghu-components/ai-shared/types.ts`.

- `parts` are shown in array order.
- `status` defaults to `complete`.
- `submitted` means sent, with no content yet. The typing indicator shows.
- A `text` or `reasoning` part is streaming when the message is `streaming` and the part is last.
- `stopped` keeps the partial parts.
- `error` keeps the partial parts and shows `errorText` with a retry button.
- `custom` renders nothing unless `renderPart` handles it. Later features use it until they get their own part types.
- The app owns the array and replaces objects as text arrives. Components never mutate it.

## Phase 1 components

| Component | Covers |
|---|---|
| `RdsCompAiThread` | Message list, scroll anchor, connection state, empty state, footer |
| `RdsCompAiMessage` | Parts, typing indicator, message actions, error |
| `RdsCompAiMarkdown` | Markdown text, code block |
| `RdsCompAiMessageActions` | Copy, like, dislike, regenerate, more |
| `RdsCompAiStreamingText` | Streaming text |
| `RdsCompAiTypingIndicator` | Typing indicator |
| `RdsCompAiReasoning` | Reasoning, thinking steps |
| `RdsCompAiSources`, `RdsCompAiInlineCitation` | Sources, inline citation |
| `RdsCompAiLinkPreview` | Link preview |
| `RdsCompAiWebSearch` | Web search |
| `RdsCompAiDocumentReference` | Document reference |
| `RdsCompAiImageGeneration` | Image generation |
| `RdsCompAiMemoryChips` | Memory chips |
| `RdsCompAiOptionList` | Answer choices for a question: single or multiple, then a receipt of the answer |
| `RdsCompAiRetrievalChunks` | Retrieval chunks |
| `RdsCompAiResearchReport` | Research report |
| `RdsCompAiWebPreview` | Web preview |
| `RdsCompAiArtifactCard` | Artifact card |
| `RdsCompAiNumberTicker` | Number ticker |
| `RdsCompAiFlowGraph` | Flow graph |
| `RdsCompAiApprovalCard` | Approval card |
| `RdsCompAiFollowUpSuggestions` | Follow-up suggestions |
| `RdsCompAiGuardrailNotice` | Guardrail notice |
| `RdsCompAiMessageQueue` | Message queue |
| `RdsCompAiEditMessage` | Edit message |
| `RdsCompAiFeedbackDialog` | Feedback dialog |
| `RdsCompAiStoppedRun` | Stopped run |
| `RdsCompAiRegenerateMenu` | Regenerate with |
| `RdsCompAiConfidenceMarker` | Confidence marker |
| `RdsCompAiRunActivity` | Run activity |
| `RdsCompAiToolTimeline` | Tool timeline |
| `RdsCompAiTerminalBlock` | Terminal block |
| `RdsCompAiCodeDiff` | Code diff |
| `RdsCompAiReviewableDiff` | Reviewable diff |
| `RdsCompAiFileTree` | File tree |
| `RdsCompAiElicitationForm` | Elicitation form |
| `RdsCompAiMcpServerPanel` | MCP server panel |
| `RdsCompAiToolFailure` | Tool failure |
| `RdsCompAiPermissionGrant` | Permission grant |
| `RdsCompAiComputerUse` | Computer use |
| `RdsCompAiMessageBranches` | Message branches |
| `RdsCompAiReasoningEffort` | Reasoning effort |
| `RdsCompAiReasoning` | Reasoning |
| `RdsCompAiToolCall` | Tool call, tool fallback, tool failure |
| `RdsCompAiTaskCard` | Task card (delegated task, timing, result, transcript) |
| `RdsCompAiQuestionFlow` | Multi-step question flow (single/multiple choice, receipt) |
| `RdsCompAiToolGroup` | Tool group |
| `RdsCompAiComposer` | Input, attachments, send and stop |
| `RdsCompAiDictation` | Voice dictation composer: text, record, transcribe, attach, send |
| `RdsCompAiPromptLibrary` | Saved prompts: search, list, preview, variable placeholders, insert |
| `RdsCompAiContextBreakdown` | Context window usage: stacked bar, legend, derived free space |
| `RdsCompAiDraftRestore` | Unsent draft banner: truncated preview, saved-at time, restore and discard |
| `RdsCompAiComposerTrigger` | Slash commands, mentions, trigger popover, directive text |
| `RdsCompAiSuggestions` | Follow-up suggestions |
| `RdsCompAiThreadList` | Thread list, thread list sidebar, thread search |

All props interfaces also forward `className`, `sx`, `ref` and DOM props to the root. Where a prop name below is also a DOM prop (`onChange`, `onSubmit`, `title`), the listed type wins.

### Thread and message

```ts
export interface RdsCompAiThreadProps {
  messages: RdsAiMessage[];
  connection?: 'online' | 'reconnecting' | 'offline';
  emptyState?: ReactNode;
  footer?: ReactNode;
  participants?: Partial<Record<RdsAiRole, { name: string; avatar?: string }>>;
  onRetry?: (messageId: string) => void;
  onRegenerate?: (messageId: string) => void;
  onFeedback?: (messageId: string, feedback: 'up' | 'down' | null) => void;
  renderPart?: (part: RdsAiPart, message: RdsAiMessage) => ReactNode | undefined;
  labels?: Partial<RdsCompAiThreadLabels>;
}

export interface RdsCompAiMessageProps {
  message: RdsAiMessage;
  name?: string;
  avatar?: string;
  onRetry?: () => void;
  onRegenerate?: () => void;
  onFeedback?: (feedback: 'up' | 'down' | null) => void;
  renderPart?: (part: RdsAiPart, message: RdsAiMessage) => ReactNode | undefined;
  labels?: Partial<RdsCompAiMessageLabels>;
}
```

- The thread follows new content while near the bottom, stops when the user scrolls up and shows "Jump to latest".
- A new user message always scrolls into view.
- Copy is always available on assistant messages. Regenerate and rating appear only when their callback is passed.
- Actions are hidden while the message is `submitted` or `streaming`.
- User text is plain text, not Markdown.
- Returning `undefined` from `renderPart` keeps the default rendering.
- Errors use `RdsAlert`. The empty state uses `RdsCompEmptyState` with `RdsCompAiSuggestions`.

### Message actions

```ts
export interface RdsCompAiMessageActionsProps {
  actions?: ('copy' | 'like' | 'dislike' | 'regenerate' | 'more')[];
  copyText?: string;
  onCopy?: () => void;
  reaction?: 'like' | 'dislike' | null;
  onReactionChange?: (reaction: 'like' | 'dislike' | null) => void;
  regenerating?: boolean;
  onRegenerate?: () => void;
  menuItems?: RdsMenuItem[];
}
```

- Like and dislike use `aria-pressed`; only one is active.
- "Copied" and "Regenerating" are announced through a status region.
- More shows only when `menuItems` has entries.

### Markdown

```ts
export interface RdsCompAiMarkdownProps {
  children: string;
  streaming?: boolean;
  allowedImageOrigins?: string[];
  labels?: Partial<RdsCompAiMarkdownLabels>;
}
```

Raaghu uses its own parser. It returns React elements built on MUI, and never sets inner HTML.

- Supported: headings, paragraphs, bold, italic, strikethrough, inline code, fenced code, links, ordered, unordered and task lists, blockquotes, tables, rules.
- Not supported: raw HTML, footnotes, reference links, indented code blocks, headings underlined with `=` or `-`. These show as plain text.
- Only `http`, `https` and `mailto` links are linked. They open in a new tab with `rel="noopener noreferrer"`.
- Images from another origin load only after a click, unless the origin is in `allowedImageOrigins`.
- An unclosed code fence renders as code. A half-finished table or link stays plain text until it completes.
- Code blocks show the language and a copy button, without syntax colours. The code block is part of this component.

### Streaming text

```ts
export interface RdsCompAiStreamingTextProps {
  children: string;
  streaming?: boolean;
}
```

- Plain text with inline code; no other markdown.
- Words that arrive while streaming start in the primary colour and fade to the text colour.
- A caret shows while streaming and is hidden from screen readers. The text is not a live region.
- Reduced motion turns off the fade and the blinking.

### Typing indicator

```ts
export interface RdsCompAiTypingIndicatorProps {
  variant?: 'bubble' | 'bare';
  size?: 'small' | 'medium' | 'large';
  label?: string;
}
```

- Three dots bouncing in turn, with `role="status"` and a changeable label.
- Reduced motion keeps the dots still.

### Sources and inline citation

```ts
export interface RdsCompAiSourcesProps {
  sources: { id: string; title: string; url?: string; description?: string; author?: string; date?: string; icon?: ReactNode }[];
  layout?: 'grid' | 'list';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface RdsCompAiInlineCitationProps {
  index: number;
  source: RdsAiSource;
}
```

- Unsafe addresses show as plain text. No site icons are fetched; pass `icon` to show one.
- The preview opens on hover, focus or tap and closes with Escape.

### Link preview

```ts
export interface RdsCompAiLinkPreviewProps {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  siteName?: string;
  loading?: boolean;
  orientation?: 'vertical' | 'horizontal';
}
```

- The whole card is one link that opens in a new tab. With only `url`, the host name is used as the title and site name.
- The image area is hidden if the image does not load. Unsafe addresses show as plain text that cannot be clicked.
### Web search

```ts
export interface RdsCompAiWebSearchProps {
  query: string;
  results?: { id: string; title: string; url: string; siteName?: string }[];
  status?: RdsAiToolStatus;
  errorText?: string;
  maxVisibleResults?: number;
  defaultExpanded?: boolean;
  skeletonCount?: number;
  onResultClick?: (result: RdsAiWebSearchResult, event: MouseEvent<HTMLAnchorElement>) => void;
}
```

- `complete` with no results shows "No results". Results can be added one by one while `status` is `running`.
- The status line announces the result count when the search ends. Links open in a new tab and say so; unsafe addresses show as plain text.

### Document reference

```ts
export interface RdsCompAiDocumentReferenceProps {
  name: string;
  totalPages?: number;
  references: { id: string; page: number; quote: string }[];
  value?: string;
  defaultValue?: string;
  onChange?: (reference: RdsAiDocumentQuote) => void;
  onOpen?: (reference: RdsAiDocumentQuote) => void;
  labels?: Partial<RdsCompAiDocumentReferenceLabels>;
}
```

- Each reference is a button named with its page number; the active one has `aria-current`. The first reference is active by default.
- Previous and next are hidden with one reference. `onOpen` adds an "Open page N" button for the active reference.
### Image generation

```ts
export interface RdsCompAiImageGenerationProps {
  status?: RdsAiToolStatus;
  src?: string;
  alt?: string;
  prompt?: string;
  aspectRatio?: string | number;
  errorText?: string;
  onRegenerate?: () => void;
  onRetry?: () => void;
  labels?: Partial<RdsCompAiImageGenerationLabels>;
}
```

- The placeholder and the finished image use the same `aspectRatio` space, so the page does not jump. The placeholder does not animate with reduced motion.
- Generating, finished and failed are announced; the error message is the visible status line. `alt` falls back to `prompt`. A finished state with no `src`, or an image that fails to load, shows the error state.

### Memory chips

```ts
export interface RdsCompAiMemoryChipsProps {
  facts?: { id: string; text: string; status?: 'new' | 'updated' | 'existing' }[];
  onForget?: (fact: RdsAiMemoryFact) => void;
  maxLength?: number;
  emptyText?: string;
  labels?: Partial<RdsCompAiMemoryChipsLabels>;
}
```

- `onForget` adds a Forget button to each chip, named "Forget: <fact>". The app removes the fact; focus then moves to the next chip, or to `emptyText` when none are left. Without `emptyText`, an empty list renders nothing.
- Facts longer than `maxLength` (default 60 characters) are shortened; the full text is in a tooltip and is read by screen readers.
### Retrieval chunks

```ts
export interface RdsCompAiRetrievalChunksProps {
  query: string;
  chunks?: { id: string; text: string; source: string; location?: string; score: number }[];
  status?: 'running' | 'complete' | 'error';
  previewLength?: number;
  labels?: Partial<RdsCompAiRetrievalChunksLabels>;
}
```

- `score` runs from 0 to 1 and is shown as a number and a bar named "Relevance score 0.92". `complete` with no chunks shows "No passages found".
- Passages longer than `previewLength` (default 220 characters) are shortened, with a Show more / Show less button that uses `aria-expanded`.

### Research report

```ts
export interface RdsCompAiResearchReportProps {
  title: string;
  sections: { id: string; title: string; status: 'waiting' | 'writing' | 'done'; sources?: number }[];
  onSectionClick?: (section: RdsAiReportSection) => void;
  labels?: Partial<RdsCompAiResearchReportLabels>;
}
```

- Each section shows its status as text ("Writing") next to the icon, and its source count. Only the summary ("3 of 6 sections", from `labels.summary(done, total)`) is a live region, so screen readers do not repeat every section.
- With `onSectionClick`, each section is a button; without it, the outline is read-only.

### Web preview

```ts
export interface RdsCompAiWebPreviewProps {
  url: string;
  title?: string;
  status?: 'running' | 'complete' | 'error';
  errorText?: string;
  height?: number | string;
  onReload?: () => void;
  children?: ReactNode;
  labels?: Partial<RdsCompAiWebPreviewLabels>;
}
```

- **The component does not make content safe.** Show unknown or AI-generated HTML only inside an `<iframe sandbox>` passed as `children`, never with `dangerouslySetInnerHTML`.
- The preview area is a region named by `title`. Reload shows only with `onReload`; Open in a new tab shows only for http(s) and relative links. While `status` is `running`, the content is inert.

### Artifact card

```ts
export interface RdsCompAiArtifactCardProps {
  title: string;
  meta: string;
  generating?: boolean;
  words?: number;
  fileType?: 'document' | 'markdown' | 'code' | 'spreadsheet' | 'image';
  onClick?: MouseEventHandler;
  labels?: Partial<RdsCompAiArtifactCardLabels>;
}
```

- While `generating`, the caption reads "Writing · 64 words"; the word count is hidden from screen readers. When writing ends, `meta` is announced.
- With `onClick`, the whole card is one button named by the title, the state and `labels.open`.

### Number ticker

```ts
export interface RdsCompAiNumberTickerProps {
  value: number;
  label?: string;
  locale?: string;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  formatOptions?: Intl.NumberFormatOptions;
  size?: 'small' | 'medium' | 'large';
  animation?: boolean;
}
```

- Each digit rolls on its own to the new value; columns are matched from the right and use tabular figures, so the width stays steady. Unlike `RdsCounter`, the user does not change the value.
- Screen readers read the full formatted number, not single digits. `animation={false}` or the reduced-motion setting changes the number without rolling.

### Flow graph

```ts
export interface RdsCompAiFlowGraphProps {
  nodes: { id: string; label: string; status?: 'waiting' | 'running' | 'done' | 'failed'; detail?: string }[];
  connections?: { from: string; to: string }[];
  title?: string;
  onNodeClick?: (node: RdsAiFlowNode) => void;
  labels?: Partial<RdsCompAiFlowGraphLabels>;
}
```

- Each node goes in the column after the furthest step that leads to it, so branches split and join again; lines are curved and take the colour of the step they lead to. Unknown ids and loops are ignored. Unlike Org Chart, a step can have several parents.
- The nodes are an ordered list: each item gives the step, its state as text and the steps that come next, so screen readers get the same information. Large graphs scroll inside a focusable region; with `onNodeClick`, each node is a button.

### Approval card

```ts
export interface RdsCompAiApprovalCardProps {
  title: string;
  subtitle?: string;
  description?: ReactNode;
  icon?: ReactNode;
  command?: string;
  details?: { label: string; value: ReactNode }[];
  status?: 'request' | 'running' | 'done' | 'denied';
  variant?: 'default' | 'destructive';
  onAllowOnce: () => void | Promise<void>;
  onAlwaysAllow?: () => void | Promise<void>;
  onDeny: () => void | Promise<void>;
}
```

- "Always allow" shows only when `onAlwaysAllow` is set.
- Buttons stay disabled while a returned promise is pending.

### Follow-up suggestions

```ts
export interface RdsCompAiFollowUpSuggestionsProps {
  suggestions: { id: string; title: string; prompt: string; label?: string }[];
  onSuggestionClick: (suggestion: RdsAiSuggestion) => void;
  variant?: 'pills' | 'list';
  scrollable?: boolean;
  selectedId?: string;
  disabled?: boolean;
}
```

- Renders nothing for an empty list. `scrollable` applies to pills only.

### Message branches

```ts
export interface RdsCompAiMessageBranchesProps {
  index: number;
  total: number;
  onIndexChange: (index: number) => void;
}
```

- `index` starts at 0. Hidden when `total` is 1 or less.

### Reasoning effort

```ts
export interface RdsCompAiReasoningEffortProps {
  levels: { value: string; label: string; budget: number }[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  spent?: number;
  disabled?: boolean;
}
```

- Without `onChange` the levels are read-only. The bar stops at 100%.

### Guardrail notice

```ts
export interface RdsCompAiGuardrailNoticeProps {
  title: string;
  description: ReactNode;
  policy?: string;
  alternatives?: { id: string; title: string; prompt: string; label?: string }[];
  onAlternativeClick?: (alternative: RdsAiSuggestion) => void;
}
```

- "Try instead" is hidden without alternatives; they are disabled without `onAlternativeClick`.

### Message queue

```ts
export interface RdsCompAiMessageQueueProps {
  queue: { id: string; text: string }[];
  running?: { id: string; text: string };
  onRemove: (message: RdsAiQueuedMessage) => void;
  onSendNext?: (message: RdsAiQueuedMessage) => void;
}
```

- The list is hidden when `queue` is empty. "Send next" shows from the second message on.

### Edit message

```ts
export interface RdsCompAiEditMessageProps {
  value: string;
  editing: boolean;
  replyCount?: number;
  onEdit: () => void;
  onChange?: (value: string) => void;
  onSave: (value: string) => void;
  onCancel: () => void;
}
```

- The draft starts from `value` each time editing starts, so cancelling discards it. Escape cancels.

### Feedback dialog

```ts
export interface RdsCompAiFeedbackDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (feedback: { reasons: string[]; note: string }) => void;
  reasons?: string[];
  loading?: boolean;
  submitted?: boolean;
}
```

- Open it from the "dislike" reaction of Message actions. Selections reset each time it opens.

### Reasoning

```ts
export interface RdsCompAiReasoningProps {
  children?: ReactNode;
  label?: string;
  variant?: 'outline' | 'ghost' | 'muted';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  streaming?: boolean;
  duration?: number;
  steps?: { title: string; content?: ReactNode }[];
  activeStep?: number;
}
```

- While `streaming`, the section opens, the label shimmers and the text follows the newest line.
- A choice made by the user is kept after streaming ends.

### Reasoning and tools

```ts
export interface RdsCompAiReasoningProps {
  text: string;
  streaming?: boolean;
  durationMs?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<RdsCompAiReasoningLabels>;
}

export interface RdsCompAiToolCallProps {
  name: string;
  title?: string;
  status: RdsAiToolStatus;
  input?: unknown;
  output?: unknown;
  errorText?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<RdsCompAiToolCallLabels>;
}

export interface RdsCompAiTaskCardProps {
  label: string;
  meta?: string;
  state: 'working' | 'waiting' | 'done' | 'failed' | 'cancelled';
  elapsed?: string;
  actions?: ReactNode;
  result?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
  labels?: Partial<RdsCompAiTaskCardLabels>;
}

export interface RdsCompAiToolGroupProps {
  children: ReactNode;
  count: number;
  status: RdsAiToolStatus;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<RdsCompAiToolGroupLabels>;
}
```

- Reasoning opens while streaming and closes when done, unless the user has toggled it.
- Panels use MUI `Collapse`.
- `children` on a tool call replaces the default output view.
- Task card header is a `button` only when `children` (transcript) are present; otherwise it is a `div`.
- Transcript toggles with `open`, `defaultOpen` and `onOpenChange`. Controlled `open` without `onOpenChange` blocks toggling.
- `actions` render under the header while `state` is `waiting`; `result` shows below the header and transcript.

### Question flow

```ts
export interface RdsCompAiQuestionFlowOption {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RdsCompAiQuestionFlowStep {
  id: string;
  question: string;
  description?: string;
  options: RdsCompAiQuestionFlowOption[];
  selectionMode?: 'single' | 'multiple';
  minSelections?: number;
  maxSelections?: number;
}

export interface RdsCompAiQuestionFlowProps {
  steps: RdsCompAiQuestionFlowStep[];
  defaultValue?: Record<string, string[]>;
  defaultStepIndex?: number;
  onComplete?: (answers: Record<string, string[]>) => void | Promise<void>;
  completeLabel?: string;
  choice?: Record<string, string[]>;
  labels?: Partial<RdsCompAiQuestionFlowLabels>;
}
```

- Import from `@waiin/raaghu-react/ai`. Storybook: `Components/AI Assistant/Question Flow`.
- One step at a time with `RdsProgress` and `{current} of {total}` when `onComplete` is set.
- Single and multiple steps use **Next**; the last step uses **`labels.submit`** (or `completeLabel`). Validation copy uses `labels.selectOne` and `selectAtLeast`; at `maxSelections` the other options are disabled.
- Focus moves to the new question on each step. After a successful send the card shows a summary of the answers.
- `choice` switches the card to a read-only receipt (`data-state="receipt"`).

### Composer, triggers and suggestions

```ts
export interface RdsCompAiComposerProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onSubmit: (input: { text: string; files: File[] }) => void;
  onStop?: () => void;
  status?: 'ready' | 'submitted' | 'streaming';
  placeholder?: string;
  disabled?: boolean;
  maxRows?: number;
  allowAttachments?: boolean;
  accept?: string;
  maxFileSize?: number;
  onFileReject?: (files: File[], reason: 'size' | 'type') => void;
  triggers?: RdsCompAiComposerTriggerConfig[];
  labels?: Partial<RdsCompAiComposerLabels>;
}

export interface RdsCompAiComposerTriggerConfig {
  character: string;
  items: { id: string; label: string; description?: string }[];
  onSelect?: (id: string) => void;
}

export interface RdsCompAiSuggestionsProps {
  suggestions: { id: string; label: string; prompt?: string }[];
  onSelect: (prompt: string) => void;
}
```

- Enter sends and Shift+Enter adds a line. Enter is ignored during IME composition.
- While `status` is not `ready`, the send button becomes stop.
- Text and files clear after `onSubmit`. A controlled `value` is cleared by the app.
- Typing a trigger `character` opens a popup on MUI `Popper`, usable with the arrow keys, Enter and Escape.

### Stopped run

```ts
export interface RdsCompAiStoppedRunProps {
  children?: ReactNode;
  reason?: string;
  onContinue?: () => void;
  onDiscard?: () => void;
  loading?: boolean;
}
```

- `children` is the partial answer. Each button shows only with its callback; `loading` applies to Continue and disables both.

### Regenerate with

```ts
export interface RdsCompAiRegenerateMenuProps {
  models: { id: string; name: string; detail?: string; disabled?: boolean }[];
  currentModelId?: string;
  onModelSelect?: (model: RdsAiRegenerateModel) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
}
```

- The menu closes after a choice. The model in `currentModelId` is marked "Current".

### Confidence marker

```ts
export interface RdsCompAiConfidenceMarkerProps {
  level: 'grounded' | 'inferred' | 'uncertain';
  reason?: ReactNode;
  children?: ReactNode;
}
```

- Solid, dashed and dotted underlines, so the level does not depend on colour. Hover, focus or tap shows the reason in a tooltip.

### Run activity

```ts
export interface RdsCompAiRunActivityProps {
  children?: ReactNode;
  status: 'running' | 'needs-input' | 'complete' | 'cancelled' | 'failed' | 'incomplete';
  entries?: { id: string; note?: string; tool?: Pick<RdsCompAiToolCallProps, 'name' | 'title' | 'status' | 'input' | 'output' | 'errorText'> }[];
  duration?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}
```

- `children` is the final answer and stays visible. `duration` is in seconds.

### Tool timeline

```ts
export interface RdsCompAiToolTimelineProps {
  steps: { id: string; action: string; target?: string; icon?: ReactNode }[];
  changes?: { file: string; added?: number; removed?: number }[];
  summary?: string;
  streaming?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}
```

- While `streaming`, the closed line shows the last step with a shimmer.

### Terminal block

```ts
export interface RdsCompAiTerminalBlockProps {
  command: string;
  path?: string;
  status: RdsAiToolStatus;
  output?: string;
  errorOutput?: string;
  duration?: string;
  maxLines?: number;
  variant?: 'light' | 'dark';
}
```

- Basic ANSI colours and bold are shown; other control codes are removed.
- Output longer than `maxLines` shows its last lines, except while running.

### Code diff

```ts
export interface RdsCompAiCodeDiffProps {
  fileName: string;
  lines: { type: 'added' | 'removed' | 'unchanged'; content: string }[];
  showLineNumbers?: boolean;
  startLine?: number;
}
```

- Read-only. A diff without added or removed lines shows "No changes".

### Reviewable diff

```ts
export interface RdsCompAiReviewableDiffProps {
  fileName: string;
  blocks: { id: string; lines: RdsAiDiffLine[] }[];
  value?: Record<string, 'kept' | 'discarded'>;
  defaultValue?: Record<string, 'kept' | 'discarded'>;
  onKeep?: (id: string) => void;
  onDiscard?: (id: string) => void;
  onApply?: (keptIds: string[]) => void;
  readOnly?: boolean;
}
```

- Each block is a `RdsCompAiCodeDiff`; Apply is enabled once every block has a decision.

### File tree

```ts
export interface RdsCompAiFileTreeProps {
  files: { path: string; added?: number; removed?: number }[];
  onFileClick?: (path: string) => void;
}
```

- Folders come from the file paths; a folder that only holds one folder is joined with it.

### Elicitation form

```ts
export interface RdsCompAiElicitationFormProps {
  title: string;
  message?: ReactNode;
  fields: { name: string; label: string; type: 'text' | 'choice' | 'toggle'; required?: boolean }[];
  defaultValue?: Record<string, string | boolean>;
  status?: 'request' | 'sending' | 'sent' | 'declined';
  onSend: (values: Record<string, string | boolean>) => void;
  onDecline: () => void;
}
```

- Send is disabled until every field is valid; after an answer the buttons are replaced by Sent or Declined.

### MCP server panel

```ts
export interface RdsCompAiMcpServerPanelProps {
  servers: { id: string; name: string; status: 'connected' | 'connecting' | 'needs-auth' | 'failed'; transport?: string; tools?: string[]; error?: string }[];
  defaultOpen?: string[];
  onAuthorize?: (id: string) => void;
}
```

- The panel only shows what it is given; connecting and signing in stay with the app.

### Tool failure

```ts
export interface RdsCompAiToolFailureProps {
  name: string;
  target?: string;
  error: string;
  attempt?: number;
  maxAttempts?: number;
  retrying?: boolean;
  onRetry: () => void;
  onSkip?: () => void;
}
```

- Retrying and skipping stay with the app; Retry is disabled once `attempt` reaches `maxAttempts`.
- `RdsCompAiToolCall` shows it for a failed call through its `failure` prop.

### Permission grant

```ts
export interface RdsCompAiPermissionGrantProps {
  title: string;
  requester?: string;
  grants?: string[];
  status?: 'request' | 'processing' | 'session' | 'always' | 'denied';
  onDeny: () => void | Promise<void>;
  onAllowSession: () => void | Promise<void>;
  onAllowAlways?: () => void | Promise<void>;
}
```

- Unlike the approval card it grants a capability, not one action. Both share their card styles and decision handling.

### Computer use

```ts
export interface RdsCompAiComputerUseProps {
  url: string;
  title?: string;
  steps?: { x: number; y: number; action: string; target?: string }[];
  currentStep?: number;
  children?: ReactNode;
}
```

- View only, built on the web preview. `x` and `y` are percent of the screen content.

### Dictation

```ts
export interface RdsCompAiDictationProps {
  status?: 'ready' | 'recording' | 'transcribing' | 'error' | 'blocked' | 'not-supported';
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onAttach?: () => void;
  onSend?: (text: string) => void;
  onStartRecording?: () => void;
  onStopRecording?: () => void;
  recordingSeconds?: number;
  errorMessage?: string;
  disabled?: boolean;
  placeholder?: string;
  rows?: number;
  labels?: Partial<RdsCompAiDictationLabels>;
}
```

- Props and callbacks only. No speech or transcription runtime.
- `onAttach`, `onSend`, `onStartRecording` and `onStopRecording` are optional; omit a handler to hide that control where applicable.
- During `recording` or `transcribing`, the textarea is replaced by voice visuals; send is disabled until `ready` with non-empty text.
- Enter sends when enabled; Shift+Enter adds a line. IME composition is respected.

### Prompt library

```ts
export interface RdsCompAiPromptLibraryProps {
  prompts: readonly RdsAiSavedPrompt[];
  query: string;
  selectedId?: string;
  onQueryChange?: (query: string) => void;
  onSelect?: (id: string) => void;
  onInsert?: (id: string) => void;
  labels?: Partial<RdsCompAiPromptLibraryLabels>;
}

export interface RdsAiSavedPrompt {
  id: string;
  name: string;
  body: string;
  variables: readonly string[];
}
```

- Props only: the app owns storage, filtering state, and what insert does (for example writing `body` into the composer). Variable substitution is app responsibility.
- Search filters by prompt `name` (trimmed, case-insensitive). When the selected id is filtered out, the first match is highlighted without calling `onSelect`.
- A click selects a row; arrow keys move the selection from the search box or the list. The Insert button, Enter and double-click call `onInsert`. With `onSelect` the selection is controlled by `selectedId`; without it the component keeps its own.
- Preview shows `body` with `{variable}` and `{{variable}}` tokens highlighted and optional chips from `variables`. Empty catalog and no search matches use dedicated empty copy.

### Context breakdown

```ts
export interface RdsCompAiContextBreakdownProps {
  segments: readonly RdsCompAiContextBreakdownSegment[];
  limit: number;
  labels?: Partial<RdsCompAiContextBreakdownLabels>;
  warningThreshold?: number;
}

export interface RdsCompAiContextBreakdownSegment {
  label: string;
  tokens: number;
  color?: RdsCompAiContextBreakdownSegmentColor;
}
```

- Props only: pass segment token counts and the model window `limit`; headroom is `limit` minus the sum of segments (floored at zero).
- Bar widths are `tokens / limit`, so free space stays empty; past the limit the parts shrink to fit.
- Near `warningThreshold` (default `0.85`) and past `limit`, the header turns warning or error color and shows `labels.nearLimit` or `labels.overLimit`. A `limit` of zero is treated as zero pressure (no divide-by-zero).
- Legend lists every segment plus a headroom row; colors use `--rds-*` tokens via segment `color` keys.

### Draft restore

```ts
export interface RdsCompAiDraftRestoreProps {
  draft?: string;
  savedAt: string;
  onRestore?: () => void;
  onDiscard?: () => void;
  labels?: Partial<RdsCompAiDraftRestoreLabels>;
  placement?: 'standalone' | 'embedded';
}
```

- Presentation only: the app stores drafts and decides when to mount the banner. Empty or whitespace `draft` renders nothing.
- `savedAt` is pre-formatted (for example `"2 minutes ago"`); the element does not compute relative time. `labels.savedAtSeparator` defaults to `" · "` between the prefix and `savedAt`.
- `placement="embedded"` removes the outer border and shadow for use inside a shared composer shell (see the Storybook "Inside a message box" story).
- Draft text is truncated to one line in CSS. Restore and discard are optional; omit a handler to hide that control.
- The banner is a labelled group; a hidden `role="status"` region announces the draft without moving focus. After restore or discard, the app should focus the composer.

### Thread list

```ts
export interface RdsCompAiThreadListProps {
  threads: { id: string; title?: string; updatedAt?: Date; pinned?: boolean; unread?: boolean; running?: boolean; archived?: boolean }[];
  activeId?: string;
  onSelect: (id: string) => void;
  onCreate?: () => void;
  onRename?: (id: string, title: string) => void;
  onArchive?: (id: string) => void;
  onUnarchive?: (id: string) => void;
  onDelete?: (id: string) => void;
  searchable?: boolean;
  loading?: boolean;
  labels?: Partial<RdsCompAiThreadListLabels>;
}
```

A sidebar is this list inside `RdsDrawer`, not a separate component.

### Recommendation card

```ts
export interface RdsCompAiRecommendationCardProps {
  title: string;
  description: string;
  confidence?: 'high' | 'medium' | 'low';
  status?: 'open' | 'accepting' | 'accepted';
  onAccept: () => void | Promise<void>;
  onAlternative: () => void | Promise<void>;
  labels?: Partial<RdsCompAiRecommendationCardLabels>;
}
```

- The app owns `status`; set it to `accepted` to collapse the card to one confirmation line, which is announced.
- Accept shows loading while `status` is `accepting` or the returned promise is pending, and focus moves to the card. A rejected promise only ends the loading state, so report the error in the app.

## Styling and accessibility

- BEM blocks `rds-comp-ai-*`, tokens only, light and dark.
- Animations use duration tokens and stop under `prefers-reduced-motion`.
- The message list is not a live region. A hidden status element announces "Reply ready" and errors once.
- Every icon button has a label, and actions are reachable by keyboard, not only on hover.
- All built-in English text is overridable through `labels`.

## Files

```
raaghu-components/ai-shared/index.ts          /ai exports
raaghu-components/ai-shared/types.ts          message format
raaghu-components/rds-comp-ai-{name}/         tsx, scss, stories, test
```

### Option list

- Single choice sends on one click; multiple choice sends with Confirm, within `minSelections` and `maxSelections`.
- `choice` (or a successful `onConfirm`) shows only the chosen options. Without `onConfirm` the list is display only.
- Give the list an `aria-label` or `aria-labelledby` with the question. Focus moves to the answer only after the user sends it.
