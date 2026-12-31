import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiPromptLibrary, {
  filterPromptsByQuery,
  type RdsAiSavedPrompt,
} from './rds-comp-ai-prompt-library';

jest.mock('./rds-comp-ai-prompt-library.scss', () => ({}));

jest.mock('../rds-comp-empty-state/rds-comp-empty-state', () => ({
  __esModule: true,
  default: ({ label }: { label?: string }) => <div>{label}</div>,
}));

const prompts: RdsAiSavedPrompt[] = [
  {
    id: 'review-pr',
    name: 'Review this PR',
    body: 'Review {branch} against the repo conventions.',
    variables: ['branch'],
  },
  {
    id: 'changeset',
    name: 'Write a changeset',
    body: 'Write a changeset for {package}.',
    variables: ['package'],
  },
  { id: 'explain', name: 'Explain this file', body: 'Explain this file in plain language.', variables: [] },
];

describe('filterPromptsByQuery', () => {
  it('filters by name case-insensitively with trimmed query', () => {
    expect(filterPromptsByQuery(prompts, '  review ')).toHaveLength(1);
    expect(filterPromptsByQuery(prompts, 'write')).toHaveLength(1);
  });
});

describe('RdsCompAiPromptLibrary', () => {
  const baseProps = {
    prompts,
    query: '',
    selectedId: 'review-pr',
    onQueryChange: jest.fn(),
    onSelect: jest.fn(),
    onInsert: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders search, list options, and preview for the selected prompt', () => {
    render(<RdsCompAiPromptLibrary {...baseProps} />);
    expect(screen.getByPlaceholderText('Search prompts')).toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: 'Saved prompts' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Review this PR/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByText('{branch}')).toHaveLength(2);
  });

  it('shows no-results copy when the query matches nothing', () => {
    render(<RdsCompAiPromptLibrary {...baseProps} query="zzz" />);
    expect(screen.getByRole('status')).toHaveTextContent('Nothing matches “zzz”');
  });

  it('shows empty state when there are no prompts', () => {
    render(<RdsCompAiPromptLibrary {...baseProps} prompts={[]} selectedId="" />);
    expect(screen.getByText('No saved prompts yet')).toBeInTheDocument();
  });

  it('calls onSelect when a row is clicked', async () => {
    const user = userEvent.setup();
    render(<RdsCompAiPromptLibrary {...baseProps} />);
    await user.click(screen.getByRole('option', { name: /Explain this file/ }));
    expect(baseProps.onSelect).toHaveBeenCalledWith('explain');
  });

  it('calls onInsert on double-click and Enter when selectable', () => {
    render(<RdsCompAiPromptLibrary {...baseProps} />);
    const list = screen.getByRole('listbox');
    fireEvent.doubleClick(screen.getByRole('option', { name: /Review this PR/ }));
    expect(baseProps.onInsert).toHaveBeenCalledWith('review-pr');
    list.focus();
    fireEvent.keyDown(list, { key: 'Enter' });
    expect(baseProps.onInsert).toHaveBeenCalledTimes(2);
  });

  it('inserts directly when onSelect is omitted', async () => {
    const onInsert = jest.fn();
    const user = userEvent.setup();
    render(
      <RdsCompAiPromptLibrary
        prompts={prompts}
        query=""
        selectedId="review-pr"
        onInsert={onInsert}
      />,
    );
    await user.click(screen.getByRole('option', { name: /Write a changeset/ }));
    expect(onInsert).toHaveBeenCalledWith('changeset');
  });

  it('highlights the first match when the selected id is filtered out', () => {
    render(<RdsCompAiPromptLibrary {...baseProps} selectedId="explain" query="review" />);
    expect(screen.getByRole('option', { name: /Review this PR/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('has no axe accessibility violations', async () => {
    const { container } = render(<RdsCompAiPromptLibrary {...baseProps} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});