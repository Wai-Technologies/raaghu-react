import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiFollowUpSuggestions, {
  type RdsCompAiFollowUpSuggestionsProps,
} from './rds-comp-ai-follow-up-suggestions';

const SUGGESTIONS = [
  { id: 'a', title: 'Summarise', prompt: 'Summarise it' },
  { id: 'b', title: 'Compare', prompt: 'Compare them', label: 'Data' },
];

const setup = (props: Partial<RdsCompAiFollowUpSuggestionsProps> = {}) =>
  render(<RdsCompAiFollowUpSuggestions suggestions={SUGGESTIONS} onSuggestionClick={jest.fn()} {...props} />);

const group = () => screen.getByRole('group', { name: 'Follow-up suggestions' });

describe('RdsCompAiFollowUpSuggestions', () => {
  it('shows a named group of buttons with their extra labels', () => {
    setup();
    expect(group()).toHaveClass('rds-comp-ai-follow-up--pills');
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Summarise', 'DataCompare']);
    expect(screen.getAllByRole('button')[0]).not.toHaveAttribute('aria-pressed');
  });

  it('passes the clicked suggestion to the callback', () => {
    const onSuggestionClick = jest.fn();
    setup({ onSuggestionClick });
    fireEvent.click(screen.getByRole('button', { name: 'Summarise' }));
    expect(onSuggestionClick).toHaveBeenCalledWith(SUGGESTIONS[0]);
  });

  it('marks the selected suggestion with aria-pressed', () => {
    setup({ selectedId: 'b' });
    const [first, second] = screen.getAllByRole('button');
    expect(first).toHaveAttribute('aria-pressed', 'false');
    expect(second).toHaveAttribute('aria-pressed', 'true');
  });

  it('disables every suggestion', () => {
    setup({ disabled: true });
    screen.getAllByRole('button').forEach((button) => expect(button).toBeDisabled());
  });

  it('scrolls in one row only for pills', () => {
    setup({ scrollable: true });
    expect(group()).toHaveClass('rds-comp-ai-follow-up--scrollable');
    setup({ scrollable: true, variant: 'list', 'aria-label': 'List' });
    expect(screen.getByRole('group', { name: 'List' })).not.toHaveClass('rds-comp-ai-follow-up--scrollable');
  });

  it('forwards root props', () => {
    setup({ className: 'extra', id: 'root' });
    expect(group()).toHaveClass('extra');
    expect(group()).toHaveAttribute('id', 'root');
  });

  it('shows nothing for an empty list', () => {
    const { container } = setup({ suggestions: [] });
    expect(container).toBeEmptyDOMElement();
  });

  it('has no accessibility violations', async () => {
    const { container } = setup({ selectedId: 'a' });
    expect(await axe(container)).toHaveNoViolations();
  });
});
