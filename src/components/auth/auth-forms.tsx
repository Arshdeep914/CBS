import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInLeft, FadeInRight } from 'react-native-reanimated';

import { ApiError, errorMessage } from '@/api/client';
import { MOBILE_SIGN_IN_CODE } from '@/api/types';
import { OtpInput } from '@/components/auth/otp-input';
import { gradient, Luxe } from '@/components/auth/luxe';
import { LuxeButton } from '@/components/auth/luxe-button';
import { formatMobile, PhoneField } from '@/components/auth/phone-field';
import { Icon, Icons } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { toast } from '@/components/ui/toast';
import { Env } from '@/config/env';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptic } from '@/lib/haptics';
import { shop } from '@/services';
import type { OtpSent } from '@/services/types';
import { celebrate } from '@/store/celebration';
import { useSession } from '@/store/session';

/**
 * Sign in or sign up with a mobile number and an OTP — one component shared by
 * the phone's login screen and the website's sign-in pop-up.
 *
 *   mobile number → RequestOtp ─┬─ OTP sent ───────────────────────┐
 *                               └─ no account → name (+ email) → Register → OTP → VerifyOtp → signed in
 *
 * Signing in updates the session; whoever shows this reacts to that.
 */
type Step = 'mobile' | 'details' | 'otp';
const STEP_ORDER: Step[] = ['mobile', 'details', 'otp'];

const OTP_LENGTH = 6;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME = 100;
const MAX_EMAIL = 150;

/** "+91 98765-43210", "098765 43210" → "9876543210" (the backend accepts the same forms). */
function normaliseMobile(input: string) {
  let digits = input.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length > 10 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

const isValidMobile = (mobile: string) => /^[6-9]\d{9}$/.test(mobile);

/** Seconds the backend asks us to wait before another OTP (code 165), if it said. */
function resendWait(err: unknown) {
  if (!(err instanceof ApiError) || err.messageCode !== MOBILE_SIGN_IN_CODE.TOO_MANY_REQUESTS) return null;
  const seconds = (err.data as { resendAfterSeconds?: number } | null)?.resendAfterSeconds;
  return typeof seconds === 'number' && seconds > 0 ? seconds : null;
}

/** 75 → "01:15". */
function clock(total: number) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

type AuthFormsProps = {
  /** Only changes the wording: both start from the mobile number. */
  initialMode?: 'signin' | 'register';
  /** Why sign-in is being asked for, e.g. "Sign in to add items to your cart". */
  reason?: string | null;
  /** Called before navigating away (e.g. to the Terms page), so a pop-up can close. */
  onLeave?: () => void;
  /** Focus the mobile number straight away (the phone's landing screen leaves the keyboard closed). */
  autoFocus?: boolean;
  /** The "safe & secure" line under the first step's button. */
  showReassurance?: boolean;
};

export function AuthForms({ initialMode = 'signin', reason, onLeave, autoFocus = true, showReassurance = true }: AuthFormsProps) {
  const theme = useTheme();
  const { signIn } = useSession();
  const emailRef = useRef<TextInput>(null);

  const [step, setStep] = useState<Step>('mobile');
  /** Which way the last step change went, for the slide direction. */
  const [forward, setForward] = useState(true);
  /** Digits only, as typed. */
  const [mobileInput, setMobileInput] = useState('');
  /** The normalised number every step sends (the OTP is tied to it). */
  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState<OtpSent | null>(null);
  /** Resend: same endpoint again — RequestOtp, or Register for a new customer. */
  const [isSignUp, setIsSignUp] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const mobileValid = isValidMobile(mobileInput);
  const mobileHint =
    mobileInput.length === 10 && !mobileValid ? 'Indian mobile numbers start with 6, 7, 8 or 9.' : null;

  // tick once a second while a countdown is running
  useEffect(() => {
    if (resendAt <= Date.now()) return;
    const timer = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= resendAt) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendAt]);

  function waitFor(seconds: number) {
    const t = Date.now();
    setNow(t);
    setResendAt(t + seconds * 1000);
  }

  function go(next: Step) {
    setError(null);
    setOtp('');
    setForward(STEP_ORDER.indexOf(next) >= STEP_ORDER.indexOf(step));
    setStep(next);
  }

  function otpSent(result: OtpSent, signUp: boolean) {
    setSent(result);
    setIsSignUp(signUp && result.isNewCustomer);
    waitFor(result.resendAfterSeconds);
    toast.show(`OTP sent to ${result.maskedMobile || `+91 ${formatMobile(mobile)}`}`, 'success');
    go('otp');
  }

  async function attempt(action: () => Promise<void>, fallback: string) {
    setSubmitting(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      const wait = resendWait(err);
      if (wait) waitFor(wait);
      setError(errorMessage(err, fallback));
    } finally {
      setSubmitting(false);
    }
  }

  /* --------------------------- step 1: mobile --------------------------- */

  function changeMobile(raw: string) {
    setMobileInput(normaliseMobile(raw).slice(0, 10));
    if (error) setError(null);
  }

  function handleMobile() {
    if (!mobileValid) return setError('Enter a valid 10-digit mobile number.');
    const number = mobileInput;
    void attempt(async () => {
      setMobile(number);
      const result = await shop.auth.requestOtp(number);
      if ('notFound' in result) {
        setMobile(result.mobile);
        go('details');
        return;
      }
      otpSent(result, false);
    }, 'The OTP could not be sent. Please try again.');
  }

  /* ------------------------- step 2: new customer ------------------------- */

  function handleDetails() {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const cleanEmail = email.trim();
    if (!cleanName) return setError('Please enter your name.');
    if (cleanName.length > MAX_NAME) return setError(`Name cannot be more than ${MAX_NAME} characters.`);
    if (cleanEmail && (!EMAIL.test(cleanEmail) || cleanEmail.length > MAX_EMAIL)) return setError('Please enter a valid email address.');
    void attempt(async () => {
      const result = await shop.auth.register({ mobile, name: cleanName, email: cleanEmail || undefined });
      otpSent(result, true);
    }, 'The OTP could not be sent. Please try again.');
  }

  /* ----------------------------- step 3: OTP ----------------------------- */

  function handleResend() {
    if (resendIn > 0 || submitting) return;
    void attempt(async () => {
      const result = isSignUp
        ? await shop.auth.register({ mobile, name: name.trim().replace(/\s+/g, ' '), email: email.trim() || undefined })
        : await shop.auth.requestOtp(mobile);
      if ('notFound' in result) {
        // the account disappeared in the meantime: ask for the details again
        go('details');
        return;
      }
      otpSent(result, isSignUp);
    }, 'The OTP could not be sent. Please try again.');
  }

  function handleVerify(code = otp) {
    if (code.length !== OTP_LENGTH) {
      setShakeKey((k) => k + 1);
      return setError('Enter the 6-digit OTP we sent you.');
    }
    if (!sent) return go('mobile');
    setSubmitting(true);
    setError(null);
    shop.auth
      .verifyOtp({ mobile, token: sent.token, otp: code })
      .then(async (result) => {
        // the session change sends the customer on (closes the pop-up / opens the app)
        await signIn(result);
        celebrate();
        const first = result.user.name.split(/\s+/)[0];
        toast.show(
          result.isNewCustomer ? 'Account created — welcome to TheBartanwala!' : `Welcome back${first ? `, ${first}` : ''}!`,
          'success',
        );
      })
      .catch((err) => {
        const code = err instanceof ApiError ? err.messageCode : 0;
        // 105: details changed / lost, 126: email taken since Register — start over
        if (code === MOBILE_SIGN_IN_CODE.RESTART || code === 126) {
          setOtp('');
          setSent(null);
          setForward(false);
          setStep('mobile');
        } else {
          setOtp('');
          setShakeKey((k) => k + 1);
          haptic.error();
        }
        setError(errorMessage(err, 'That OTP didn’t work. Please try again.'));
      })
      .finally(() => setSubmitting(false));
  }

  function changeOtp(code: string) {
    setOtp(code);
    if (error) setError(null);
    // all digits in (typed, pasted or autofilled) → verify straight away
    if (code.length === OTP_LENGTH && code !== otp && !submitting) handleVerify(code);
  }

  function changeNumber() {
    setSent(null);
    setResendAt(0);
    go('mobile');
  }

  function openLegal(tab?: 'privacy') {
    onLeave?.();
    router.push(tab ? { pathname: '/legal', params: { tab } } : '/legal');
  }

  const sentTo = sent?.maskedMobile ? `+91 ${sent.maskedMobile}` : `+91 ${formatMobile(mobile)}`;
  const retryLabel = resendIn > 0 && error ? `Try Again in ${clock(resendIn)}` : null;

  return (
    <Animated.View
      key={step}
      entering={(forward ? FadeInRight : FadeInLeft).duration(260)}
      style={styles.body}>
      {/* --------------------------------- header --------------------------------- */}
      <View style={styles.header}>
        {step !== 'mobile' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={8}
            onPress={changeNumber}
            style={({ pressed }) => [
              styles.backButton,
              { borderColor: theme.border, backgroundColor: pressed ? theme.surfaceMuted : theme.surface },
            ]}>
            <Icon name={Icons.back} color={theme.text} size={18} weight="semibold" />
          </Pressable>
        )}

        {!!reason && step === 'mobile' && (
          <View style={[styles.reason, { backgroundColor: theme.primarySoft }]}>
            <Icon name={Icons.lock} color={theme.primary} size={13} />
            <AppText variant="captionStrong" color="primary">
              {reason}
            </AppText>
          </View>
        )}

        {step === 'mobile' && (
          <>
            <AppText style={[styles.title, { color: theme.text }]}>
              {initialMode === 'register' ? 'Create Your Account' : 'Sign In / Sign Up'}
            </AppText>
            <TitleRule />
            <AppText color="textSecondary" style={styles.subtitle}>
              Enter your mobile number and we’ll send you a one-time password (OTP).
            </AppText>
          </>
        )}

        {step === 'details' && (
          <>
            <AppText style={[styles.title, { color: theme.text }]}>Create Your Account</AppText>
            <TitleRule />
            <AppText color="textSecondary" style={styles.subtitle}>
              You’re new here! Signing up with{' '}
              <AppText variant="bodyStrong" style={styles.subtitle}>
                +91 {formatMobile(mobile)}
              </AppText>
            </AppText>
          </>
        )}

        {step === 'otp' && (
          <>
            <AppText style={[styles.title, { color: theme.text }]}>
              {sent?.customerName ? `Welcome Back, ${sent.customerName.split(/\s+/)[0]}` : 'Verify Your Number'}
            </AppText>
            <TitleRule />
            <AppText color="textSecondary" style={styles.subtitle}>
              Enter the 6-digit OTP sent to{' '}
              <AppText variant="bodyStrong" style={styles.subtitle}>
                {sentTo}
              </AppText>
              {'  '}
              <AppText variant="bodyStrong" color="primary" style={styles.subtitle} onPress={changeNumber}>
                Change
              </AppText>
            </AppText>
          </>
        )}
      </View>

      {Env.offline && step === 'mobile' && (
        <View style={[styles.notice, { backgroundColor: theme.warningSoft }]}>
          <Icon name={Icons.info} color={theme.warning} size={16} />
          <AppText variant="caption" color="warning" style={styles.flex}>
            Offline demo — any number and any 6-digit code will sign you in.
          </AppText>
        </View>
      )}

      {/* ---------------------------------- form ---------------------------------- */}
      {step === 'mobile' && (
        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <PhoneField
              value={mobileInput}
              onChangeText={changeMobile}
              onSubmitEditing={handleMobile}
              valid={mobileValid}
              invalid={!!error || !!mobileHint}
              autoFocus={autoFocus}
            />
            <ErrorLine error={error ?? mobileHint} />
            <Terms onOpen={openLegal} />
          </View>
          <LuxeButton
            title={retryLabel ?? 'Get OTP'}
            onPress={handleMobile}
            loading={submitting}
            disabled={!mobileValid || !!retryLabel}
          />
          {showReassurance && <Reassurance />}
        </View>
      )}

      {step === 'details' && (
        <View style={styles.form}>
          <TextField
            luxe
            label="Full Name"
            labelIcon={Icons.person}
            placeholder="Enter your full name"
            value={name}
            onChangeText={(v) => {
              setName(v);
              if (error) setError(null);
            }}
            maxLength={MAX_NAME}
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
            autoFocus
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
          />
          <View style={styles.fieldGroup}>
            <TextField
              luxe
              ref={emailRef}
              label="Email Address (Optional)"
              labelIcon={Icons.mail}
              placeholder="you@example.com"
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                if (error) setError(null);
              }}
              maxLength={MAX_EMAIL}
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              returnKeyType="go"
              onSubmitEditing={handleDetails}
            />
            <ErrorLine error={error} />
            <Terms onOpen={openLegal} />
          </View>
          <LuxeButton
            title={retryLabel ?? 'Get OTP'}
            onPress={handleDetails}
            loading={submitting}
            disabled={!name.trim() || !!retryLabel}
          />
        </View>
      )}

      {step === 'otp' && sent && (
        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <OtpInput
              value={otp}
              onChange={changeOtp}
              onSubmit={() => handleVerify()}
              length={OTP_LENGTH}
              invalid={!!error}
              shakeKey={shakeKey}
            />
            <ErrorLine error={error} center />
          </View>
          <LuxeButton
            title={isSignUp ? 'Verify & Create Account' : 'Verify & Continue'}
            onPress={() => handleVerify()}
            loading={submitting}
            disabled={otp.length !== OTP_LENGTH}
          />
          <View style={styles.resend}>
            {resendIn > 0 ? (
              <AppText color="textSecondary">
                Didn’t receive the OTP? Resend in{' '}
                <AppText variant="bodyStrong" style={styles.tabular}>
                  {clock(resendIn)}
                </AppText>
              </AppText>
            ) : (
              <AppText color="textSecondary">
                Didn’t receive the OTP?{' '}
                <AppText
                  variant="bodyStrong"
                  color={submitting ? 'textMuted' : 'primary'}
                  accessibilityRole="button"
                  onPress={submitting ? undefined : handleResend}>
                  Resend OTP
                </AppText>
              </AppText>
            )}
            <AppText variant="caption" color="textMuted">
              The OTP is valid for {Math.max(1, Math.round(sent.expiresInSeconds / 60))} minutes.
            </AppText>
          </View>
        </View>
      )}
    </Animated.View>
  );
}

function Terms({ onOpen }: { onOpen: (tab?: 'privacy') => void }) {
  return (
    <AppText variant="caption" color="textSecondary" style={styles.terms}>
      By continuing, you agree to our{' '}
      <AppText variant="captionStrong" color="primary" accessibilityRole="link" onPress={() => onOpen()}>
        Terms of Use
      </AppText>{' '}
      and{' '}
      <AppText variant="captionStrong" color="primary" accessibilityRole="link" onPress={() => onOpen('privacy')}>
        Privacy Policy
      </AppText>
      .
    </AppText>
  );
}

/** Quiet reassurance under the first step's button. */
function Reassurance() {
  const theme = useTheme();
  return (
    <View style={styles.reassurance}>
      <View style={[styles.rule, { backgroundColor: theme.border }]} />
      <View style={styles.reassuranceRow}>
        <Icon name={Icons.shield} color={theme.success} size={15} />
        <AppText variant="caption" color="textSecondary">
          Safe & secure sign-in. We never share your number.
        </AppText>
      </View>
    </View>
  );
}

function ErrorLine({ error, center }: { error: string | null; center?: boolean }) {
  const theme = useTheme();
  if (!error) return null;
  return (
    <Animated.View entering={FadeIn.duration(150)} style={[styles.error, center && styles.errorCenter]}>
      <Icon name={Icons.alert} color={theme.danger} size={15} />
      <AppText variant="captionStrong" color="danger" style={!center && styles.flex}>
        {error}
      </AppText>
    </Animated.View>
  );
}

/** A short brass line under the step title. */
function TitleRule() {
  return <View style={[styles.titleRule, gradient(Luxe.ruleGradient)]} />;
}

const styles = StyleSheet.create({
  titleRule: {
    width: 44,
    height: 3,
    borderRadius: 2,
    marginTop: -2,
    marginBottom: 2,
  },
  flex: {
    flex: 1,
  },
  body: {
    gap: Spacing.four,
  },
  header: {
    gap: Spacing.two,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: Spacing.three - 4,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    marginBottom: Spacing.one,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three - 4,
    borderRadius: Radius.sm,
  },
  form: {
    gap: Spacing.four,
  },
  fieldGroup: {
    gap: Spacing.three - 4,
  },
  terms: {
    lineHeight: 18,
  },
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  errorCenter: {
    justifyContent: 'center',
  },
  resend: {
    alignItems: 'center',
    gap: Spacing.one + 2,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  reassurance: {
    gap: Spacing.three,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
  },
  reassuranceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
