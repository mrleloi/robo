import { useEffect, useState } from 'react';

import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import {
  generateCodeChallenge,
  generateCodeVerifier,
  generateNonce,
  generateState,
  saveCodeVerifier,
} from '@/utils/pkce';
import { Alert, Button, FieldError, Form, InputGroup, Label, Link, TextField } from '@heroui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';
import { z } from 'zod';

import { getAuthorizeUrl } from '@/config/keycloak';

import Lock from '@/assets/icons/Lock';
import User from '@/assets/icons/User';
import banner1 from '@/assets/images/banner1.jpg';
import logo from '@/assets/images/logo.png';

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [ssoLoading, setSsoLoading] = useState(false);

  const { login, isLoading, error, clearError, isAuthenticated } = useAuthStore();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    if (isAuthenticated) {
      navigate(ROUTES.ACCOUNT.DASHBOARD);
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    return () => clearError();
  }, [clearError]);

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(data);
      navigate(ROUTES.ACCOUNT.DASHBOARD, { replace: true });
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  const handleSsoLogin = async () => {
    setSsoLoading(true);
    try {
      const verifier = generateCodeVerifier();
      saveCodeVerifier(verifier);
      const challenge = await generateCodeChallenge(verifier);
      const nonce = generateNonce();
      const state = generateState(location.state?.from?.pathname || '/', nonce);
      const redirectUri = `${window.location.origin}/auth/callback`;
      window.location.href = getAuthorizeUrl(challenge, state, nonce, redirectUri);
    } catch (err) {
      console.error('SSO login failed:', err);
      setSsoLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-screen overflow-x-hidden">
      {/* Left branding panel - desktop only */}
      <div
        className="hidden lg:flex lg:w-[42%] flex-col justify-between relative overflow-hidden"
        style={{
          backgroundImage: `url(${banner1})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Dark overlay for text readability */}
        <div className="absolute inset-0 bg-foreground/80" />

        <div className="relative z-10 flex flex-col justify-between h-full p-10 xl:p-14">
          <div>
            <div className="flex items-center gap-2">
              <img src={logo} alt="UTRADE ROBO" className="h-9 brightness-0 invert" />
              <span className="text-[10px] font-semibold uppercase tracking-wider bg-white/20 text-white px-1.5 py-0.5 rounded">
                Client
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <h1 className="text-3xl xl:text-4xl font-bold leading-tight text-white">
              Smart investing,
              <br />
              made simple.
            </h1>
            <p className="text-white/60 text-base xl:text-lg max-w-sm leading-relaxed">
              Build your portfolio with data-driven strategies tailored to your goals.
            </p>
          </div>

          <p className="text-white/40 text-xs">
            &copy; {new Date().getFullYear()} UOB Kay Hian Pte Ltd. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 flex-col items-center justify-center bg-surface px-6 py-12 sm:px-10">
        {/* Mobile logo */}
        <div className="mb-10 lg:hidden">
          <div className="flex items-center gap-2">
            <img src={logo} alt="UTRADE ROBO" className="h-8" />
            <span className="text-[10px] font-semibold uppercase tracking-wider bg-primary/15 text-primary px-1.5 py-0.5 rounded">
              Client
            </span>
          </div>
        </div>

        <div className="w-full max-w-[400px]">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Welcome back</h2>
            <p className="mt-2 text-sm text-muted">Sign in to your account to continue.</p>
          </div>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            isDisabled={ssoLoading || isLoading}
            onPress={handleSsoLogin}
          >
            {ssoLoading ? 'Redirecting...' : 'Login with SSO'}
          </Button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted">or</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <Form onSubmit={handleSubmit(onSubmit)} validationBehavior="aria">
            {error && (
              <Alert status="danger" className="mb-5 rounded-lg p-3 shadow-none gap-0 bg-danger/10">
                <Alert.Content>
                  <Alert.Description className="text-danger text-sm">{error}</Alert.Description>
                </Alert.Content>
              </Alert>
            )}

            {/* Username */}
            <div className="mb-4 w-full">
              <TextField
                className="w-full"
                name="username"
                isDisabled={isLoading}
                isInvalid={!!errors.username}
              >
                <Label>Username</Label>
                <InputGroup>
                  <InputGroup.Prefix>
                    <User size={18} />
                  </InputGroup.Prefix>
                  <InputGroup.Input
                    {...register('username')}
                    autoComplete="off"
                    placeholder="Enter your username"
                  />
                </InputGroup>
                {errors.username && <FieldError>{errors.username.message}</FieldError>}
              </TextField>
            </div>

            {/* Password */}
            <div className="mb-6 w-full">
              <TextField
                className="w-full"
                name="password"
                isDisabled={isLoading}
                isInvalid={!!errors.password}
              >
                <Label>Password</Label>
                <InputGroup>
                  <InputGroup.Prefix>
                    <Lock size={18} />
                  </InputGroup.Prefix>
                  <InputGroup.Input
                    {...register('password')}
                    type="password"
                    autoComplete="off"
                    placeholder="Enter your password"
                  />
                </InputGroup>
                {errors.password && <FieldError>{errors.password.message}</FieldError>}
              </TextField>
            </div>

            <div className="flex items-center justify-between mb-6 w-full">
              <Link
                href="#"
                className="text-sm text-accent no-underline hover:no-underline hover:opacity-80 transition-opacity duration-200 cursor-pointer"
              >
                Forgot Password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="outline"
              size="lg"
              isDisabled={isLoading || ssoLoading}
              fullWidth
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
            </Button>
          </Form>

          <p className="mt-8 text-center text-sm text-muted">
            Don&apos;t have an account?{' '}
            <Link
              href="open-trading-account"
              className="text-accent font-medium no-underline hover:no-underline hover:opacity-80 transition-opacity duration-200 cursor-pointer"
            >
              Open an account
            </Link>
          </p>
        </div>

        {/* Mobile footer */}
        <p className="mt-auto pt-10 text-xs text-muted lg:hidden">
          &copy; {new Date().getFullYear()} UOB Kay Hian Pte Ltd. All rights reserved.
        </p>
      </div>
    </div>
  );
}
