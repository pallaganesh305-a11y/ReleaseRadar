import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { Badge } from '../components/ui/Badge';
import { VALID_DEPLOYMENT_TRANSITIONS } from '../utils/constants';

describe('ReleaseRadar Frontend Components & Rules', () => {
  it('renders LoginPage with demo fill buttons and validation', () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Sign in to ReleaseRadar/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();
    expect(screen.getByText(/Admin Demo/i)).toBeInTheDocument();
    expect(screen.getByText(/Developer Demo/i)).toBeInTheDocument();
  });

  it('renders RegisterPage fields accurately', () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <RegisterPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Create Developer Account/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Work Email/i)).toBeInTheDocument();
  });

  it('renders status badges and enforces expected transition map', () => {
    render(<Badge label="Failed" showDot />);
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(VALID_DEPLOYMENT_TRANSITIONS.Pending).toContain('In Progress');
    expect(VALID_DEPLOYMENT_TRANSITIONS['In Progress']).toContain('Failed');
    expect(VALID_DEPLOYMENT_TRANSITIONS.Failed).toHaveLength(0);
  });
});
