import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

describe('App', () => {
  it('renders three initial rows, can add a new row, and remove a row', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getAllByRole('button', { name: /Remove row/i })).toHaveLength(3);
    expect(screen.getByRole('button', { name: '+' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Calculate' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+' }));

    expect(screen.getAllByRole('button', { name: /Remove row/i })).toHaveLength(4);

    await user.click(screen.getAllByRole('button', { name: /Remove row/i })[0]);

    expect(screen.getAllByRole('button', { name: /Remove row/i })).toHaveLength(3);
  });
});
