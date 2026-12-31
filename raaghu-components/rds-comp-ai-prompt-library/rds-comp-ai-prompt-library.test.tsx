import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiPromptLibrary, {
  filterPromptsByQuery,
  type RdsAiSavedPrompt,
} from './rds-comp-ai-prompt-library';

jest.mock('./rds-comp-ai-prompt-library.scss', () => ({}));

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
    expect(screen.getByText('Nothing matches “zzz”')).toBeInTheDocument();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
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

  it('inserts with the button, a double click and Enter', () => {
    render(<RdsCompAiPromptLibrary {...baseProps} />);
    fireEvent.click(screen.getByRole('button', { name: 'Insert' }));
    fireEvent.doubleClick(screen.getByRole('option', { name: /Review this PR/ }));
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
    expect(baseProps.onInsert.mock.calls).toEqual([['review-pr'], ['review-pr'], ['review-pr']]);
  });

  it('moves through the list with arrow keys from the search box', () => {
    render(<RdsCompAiPromptLibrary {...baseProps} />);
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' });
    expect(baseProps.onSelect).toHaveBeenCalledWith('changeset');
  });

  it('keeps its own selection when onSelect is omitted', async () => {
    const onInsert = jest.fn();
    const user = userEvent.setup();
    render(<RdsCompAiPromptLibrary prompts={prompts} query="" onInsert={onInsert} />);
    await user.dblClick(screen.getByRole('option', { name: /Write a changeset/ }));
    expect(screen.getByRole('option', { name: /Write a changeset/ })).toHaveAttribute('aria-selected', 'true');
    expect(onInsert.mock.calls).toEqual([['changeset']]);
  });

  it('highlights single and double brace variables', () => {
    const prompt = { id: 'x', name: 'Greet', body: 'Hi {{name}} from {team}', variables: ['name', 'team'] };
    const { container } = render(<RdsCompAiPromptLibrary prompts={[prompt]} query="" />);
    expect([...container.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual(['{{name}}', '{team}']);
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