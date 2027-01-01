import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog, EmptyState, ErrorState, LoadingState, Sheet, Tabs, TextField, Toast } from './DesignSystem.jsx';

function ModalExample({ Component = Dialog }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" onClick={() => setOpen(true)}>Open panel</button>
    <Component open={open} title="Confirm action" onClose={() => setOpen(false)} footer={<button type="button">Confirm</button>}>
      <p>Check this action.</p>
    </Component>
  </>;
}

describe('shared design system', () => {
  it('connects a visible input label, hint and field error accessibly', () => {
    render(<TextField id="email" label="Email" hint="Use your account email." error="Enter a valid email." type="email" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.getAttribute('aria-describedby')).toContain('email-hint');
    expect(input.getAttribute('aria-describedby')).toContain('email-error');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email.');
  });

  it('supports keyboard navigation between tabs', () => {
    const onChange = vi.fn();
    render(<Tabs label="Account access" items={[{ id: 'login', label: 'Sign in' }, { id: 'register', label: 'Create account' }]} value="login" onChange={onChange} />);
    const login = screen.getByRole('tab', { name: 'Sign in' });
    const register = screen.getByRole('tab', { name: 'Create account' });
    expect(login).toHaveAttribute('aria-selected', 'true');
    login.focus();
    fireEvent.keyDown(login, { key: 'ArrowRight' });
    expect(register).toHaveFocus();
    expect(onChange).toHaveBeenCalledWith('register');
  });

  it('traps dialog focus, closes on Escape and restores focus to its trigger', async () => {
    render(<ModalExample />);
    const trigger = screen.getByRole('button', { name: 'Open panel' });
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Confirm action' })).toBeInTheDocument();
    const close = screen.getByRole('button', { name: 'Close Confirm action' });
    const confirm = screen.getByRole('button', { name: 'Confirm' });
    expect(close).toHaveFocus();
    confirm.focus();
    fireEvent.keyDown(confirm, { key: 'Tab' });
    expect(close).toHaveFocus();
    fireEvent.keyDown(close, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it('renders the shared sheet as a modal dialog', () => {
    render(<ModalExample Component={Sheet} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open panel' }));
    expect(screen.getByRole('dialog', { name: 'Confirm action' })).toHaveClass('sheet-panel');
  });

  it('provides dismissible status and error toasts', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<Toast message="Saved" onDismiss={onDismiss} />);
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss message' }));
    expect(onDismiss).toHaveBeenCalledOnce();
    rerender(<Toast message="Could not save" kind="error" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save');
  });

  it('provides shared loading, empty and error states', () => {
    const onRetry = vi.fn();
    render(<><LoadingState label="Loading dishes" /><EmptyState title="No dishes" description="Try another search." /><ErrorState error="Network error" onRetry={onRetry} /></>);
    expect(screen.getByRole('status')).toHaveTextContent('Loading dishes');
    expect(screen.getByRole('heading', { name: 'No dishes' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
