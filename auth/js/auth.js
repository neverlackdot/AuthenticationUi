/* Enterprise Auth UI interactions
 * Swap simulate* functions with real API calls when backend is ready.
 */

const validationRules = {
  email: {
    pattern: /^[\\w-.]+@([\\w-]+\\.)+[\\w-]{2,4}$/,
    message: 'Enter a valid corporate email (e.g., name@company.com).'
  },
  password: {
    minLength: 8,
    requiresUpper: true,
    requiresNumber: true,
    requiresSpecial: true,
    message: 'Use at least 8 chars with upper, number, and special character.'
  }
};

document.addEventListener('DOMContentLoaded', () => {
  bindPasswordToggles();
  bindForms();
  bindOtpInputs();
  bindResendCountdown();
  bindKeyboardShortcuts();
});

function simulateRequest(type, data = {}) {
  const latency = 900 + Math.random() * 600;
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const failingEmail = 'fail@demo.com';
      if (data.email && data.email.toLowerCase() === failingEmail) {
        reject(new Error('This account is flagged. Contact support.'));
        return;
      }
      switch (type) {
        case 'login':
          resolve({ status: 'ok', token: 'fake-jwt-token' });
          break;
        case 'signup':
          resolve({ status: 'ok', userId: 'usr_demo_123' });
          break;
        case 'forgot':
          resolve({ status: 'ok', message: 'Email sent' });
          break;
        case 'reset':
          resolve({ status: 'ok', message: 'Password reset' });
          break;
        case 'verify':
          if (data.code === '123456') {
            resolve({ status: 'ok' });
          } else {
            reject(new Error('Invalid or expired code.'));
          }
          break;
        default:
          resolve({ status: 'ok' });
      }
    }, latency);
  });
}

function bindForms() {
  const loginForm = document.querySelector('#loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleLogin(loginForm);
    });
  }

  const signupForm = document.querySelector('#signupForm');
  if (signupForm) {
    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleSignup(signupForm);
    });
  }

  const forgotForm = document.querySelector('#forgotForm');
  if (forgotForm) {
    forgotForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleForgot(forgotForm);
    });
  }

  const resetForm = document.querySelector('#resetForm');
  if (resetForm) {
    resetForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleReset(resetForm);
    });
  }

  const verifyForm = document.querySelector('#verifyForm');
  if (verifyForm) {
    verifyForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleVerify(verifyForm);
    });
  }

  const forgotInline = document.querySelector('#forgotInlineSubmit');
  if (forgotInline) {
    forgotInline.addEventListener('click', handleForgotInline);
  }

  const passwordFields = document.querySelectorAll('#signupPassword, #resetPassword');
  passwordFields.forEach((field) => {
    field.addEventListener('input', () => updateStrength(field));
  });

  const confirmFields = [
    { original: '#signupPassword', confirm: '#signupConfirm' },
    { original: '#resetPassword', confirm: '#resetConfirm' }
  ];
  confirmFields.forEach(({ original, confirm }) => {
    const originalEl = document.querySelector(original);
    const confirmEl = document.querySelector(confirm);
    if (originalEl && confirmEl) {
      const validateMatch = () => validateConfirmation(originalEl, confirmEl);
      confirmEl.addEventListener('input', validateMatch);
      originalEl.addEventListener('input', validateMatch);
    }
  });
}

function bindPasswordToggles() {
  document.querySelectorAll('.toggle-password').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = btn.previousElementSibling;
      const isPassword = input.getAttribute('type') === 'password';
      input.setAttribute('type', isPassword ? 'text' : 'password');
      btn.innerHTML = `<i class="bi-${isPassword ? 'eye-slash' : 'eye'}"></i>`;
      btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
    });
  });
}

function setAlert(form, type, message) {
  const alert = form.querySelector('.alert');
  if (!alert) return;
  alert.classList.remove('visually-hidden', 'alert-success', 'alert-danger', 'alert-info');
  alert.classList.add(`alert-${type}`, 'alert-placeholder-show');
  alert.textContent = message;
}

function clearAlert(form) {
  const alert = form.querySelector('.alert');
  if (!alert) return;
  alert.classList.add('visually-hidden');
  alert.textContent = '';
}

function toggleButtonLoading(button, isLoading) {
  const spinner = button.querySelector('.spinner-border');
  const originalText = button.dataset.originalText || button.textContent.trim();
  if (!button.dataset.originalText) {
    button.dataset.originalText = originalText;
  }
  const loadingText = button.getAttribute('data-loading-text') || originalText;
  if (isLoading) {
    spinner?.classList.remove('d-none');
    button.setAttribute('disabled', 'true');
    button.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>${loadingText}`;
  } else {
    button.innerHTML = originalText;
    spinner?.classList.add('d-none');
    button.removeAttribute('disabled');
  }
}

function validateEmail(input) {
  const { pattern, message } = validationRules.email;
  if (!pattern.test(input.value.trim())) {
    return message;
  }
  return '';
}

function validatePassword(input) {
  const { minLength, requiresUpper, requiresNumber, requiresSpecial, message } = validationRules.password;
  const value = input.value;
  if (value.length < minLength) return message;
  if (requiresUpper && !/[A-Z]/.test(value)) return message;
  if (requiresNumber && !/[0-9]/.test(value)) return message;
  if (requiresSpecial && !/[!@#$%^&*(),.?":{}|<>]/.test(value)) return message;
  return '';
}

function applyFieldError(input, message) {
  const feedback = input.closest('.mb-3, .col-12, .col-md-6')?.querySelector('.invalid-feedback');
  input.classList.add('is-invalid');
  if (feedback) feedback.textContent = message;
}

function clearFieldError(input) {
  input.classList.remove('is-invalid');
  const feedback = input.closest('.mb-3, .col-12, .col-md-6')?.querySelector('.invalid-feedback');
  if (feedback) feedback.textContent = '';
}

function validateConfirmation(original, confirm) {
  if (confirm.value && confirm.value !== original.value) {
    applyFieldError(confirm, 'Passwords do not match.');
    return false;
  }
  clearFieldError(confirm);
  return true;
}

async function handleLogin(form) {
  clearAlert(form);
  const email = form.email;
  const password = form.password;
  let valid = true;

  clearFieldError(email);
  clearFieldError(password);

  const emailMsg = validateEmail(email);
  if (emailMsg) {
    applyFieldError(email, emailMsg);
    valid = false;
  }

  const passMsg = validatePassword(password);
  if (passMsg) {
    applyFieldError(password, passMsg);
    valid = false;
  }

  if (!valid) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  toggleButtonLoading(submitBtn, true);

  try {
    const res = await simulateRequest('login', { email: email.value });
    setAlert(form, 'success', 'Signed in! Replace simulateLogin with your API.');
    form.classList.remove('was-validated');
    console.info('login success', res);
  } catch (err) {
    setAlert(form, 'danger', err.message || 'Unable to sign in.');
  } finally {
    toggleButtonLoading(submitBtn, false);
  }
}

async function handleSignup(form) {
  clearAlert(form);
  const name = form.name;
  const email = form.email;
  const password = form.password;
  const confirm = form.confirm;
  const terms = document.querySelector('#termsCheck');
  let valid = true;

  [name, email, password, confirm].forEach(clearFieldError);

  if (!name.value.trim()) {
    applyFieldError(name, 'Name is required.');
    valid = false;
  }

  const emailMsg = validateEmail(email);
  if (emailMsg) {
    applyFieldError(email, emailMsg);
    valid = false;
  }

  const passMsg = validatePassword(password);
  if (passMsg) {
    applyFieldError(password, passMsg);
    valid = false;
  }

  if (!validateConfirmation(password, confirm)) {
    valid = false;
  }

  if (!terms.checked) {
    terms.classList.add('is-invalid');
    valid = false;
  } else {
    terms.classList.remove('is-invalid');
  }

  if (!valid) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  toggleButtonLoading(submitBtn, true);

  try {
    const res = await simulateRequest('signup', { email: email.value });
    setAlert(form, 'success', 'Account created! Replace simulateSignup with your API.');
    console.info('signup success', res);
  } catch (err) {
    setAlert(form, 'danger', err.message || 'Unable to sign up.');
  } finally {
    toggleButtonLoading(submitBtn, false);
  }
}

async function handleForgot(form) {
  clearAlert(form);
  const email = form.email;
  clearFieldError(email);
  const emailMsg = validateEmail(email);
  if (emailMsg) {
    applyFieldError(email, emailMsg);
    return;
  }

  const submitBtn = form.querySelector('button[type="submit"]');
  toggleButtonLoading(submitBtn, true);
  try {
    await simulateRequest('forgot', { email: email.value });
    setAlert(form, 'success', 'If this email exists, a reset link was sent.');
  } catch (err) {
    setAlert(form, 'danger', err.message || 'Unable to send email.');
  } finally {
    toggleButtonLoading(submitBtn, false);
  }
}

async function handleForgotInline() {
  const form = document.querySelector('#forgotInlineForm');
  if (!form) return;
  clearAlert(form);
  const email = form.email;
  clearFieldError(email);
  const emailMsg = validateEmail(email);
  if (emailMsg) {
    applyFieldError(email, emailMsg);
    return;
  }

  const submitBtn = document.querySelector('#forgotInlineSubmit');
  toggleButtonLoading(submitBtn, true);
  const alertBox = document.querySelector('#forgotModal .alert');
  alertBox.classList.add('visually-hidden');

  try {
    await simulateRequest('forgot', { email: email.value });
    alertBox.textContent = 'Email sent. Check your inbox.';
    alertBox.classList.remove('visually-hidden');
    alertBox.classList.add('alert-success');
  } catch (err) {
    alertBox.textContent = err.message || 'Unable to send email.';
    alertBox.classList.remove('visually-hidden');
    alertBox.classList.add('alert-danger');
  } finally {
    toggleButtonLoading(submitBtn, false);
  }
}

async function handleReset(form) {
  clearAlert(form);
  const password = form.password;
  const confirm = form.confirm;
  [password, confirm].forEach(clearFieldError);

  const passMsg = validatePassword(password);
  if (passMsg) {
    applyFieldError(password, passMsg);
    return;
  }

  if (!validateConfirmation(password, confirm)) {
    return;
  }

  const submitBtn = form.querySelector('button[type="submit"]');
  toggleButtonLoading(submitBtn, true);
  try {
    await simulateRequest('reset', { password: password.value });
    setAlert(form, 'success', 'Password updated. You can now log in.');
  } catch (err) {
    setAlert(form, 'danger', err.message || 'Unable to reset password.');
  } finally {
    toggleButtonLoading(submitBtn, false);
  }
}

async function handleVerify(form) {
  clearAlert(form);
  const inputs = form.querySelectorAll('.otp-input');
  const code = Array.from(inputs).map((i) => i.value).join('');
  inputs.forEach(clearFieldError);

  if (code.length < inputs.length) {
    const feedback = form.querySelector('.invalid-feedback');
    feedback.textContent = 'Enter the full 6-digit code.';
    inputs.forEach((input) => input.classList.add('is-invalid'));
    return;
  }

  const submitBtn = form.querySelector('button[type="submit"]');
  toggleButtonLoading(submitBtn, true);
  try {
    await simulateRequest('verify', { code });
    setAlert(form, 'success', 'Email verified! Replace simulateVerifyCode with your API.');
  } catch (err) {
    const feedback = form.querySelector('.invalid-feedback');
    feedback.textContent = err.message || 'Verification failed.';
    inputs.forEach((input) => input.classList.add('is-invalid'));
    setAlert(form, 'danger', feedback.textContent);
  } finally {
    toggleButtonLoading(submitBtn, false);
  }
}

function updateStrength(input) {
  const meter = input.closest('.mb-3')?.querySelector('.strength-meter');
  if (!meter) return;
  const label = meter.querySelector('.strength-label');
  const bar = meter.querySelector('.progress-bar');

  const value = input.value;
  let score = 0;
  if (value.length >= validationRules.password.minLength) score += 1;
  if (/[A-Z]/.test(value)) score += 1;
  if (/[0-9]/.test(value)) score += 1;
  if (/[!@#$%^&*(),.?":{}|<>]/.test(value)) score += 1;

  const percentage = (score / 4) * 100;
  bar.style.width = `${percentage}%`;

  let strength = 'Weak';
  let color = '#ef4444';
  if (score === 2) {
    strength = 'Medium';
    color = '#f59e0b';
  } else if (score >= 3) {
    strength = 'Strong';
    color = '#22c55e';
  }

  bar.style.backgroundColor = color;
  label.textContent = `Strength: ${strength}`;
}

function bindOtpInputs() {
  const otpInputs = document.querySelectorAll('.otp-input');
  if (!otpInputs.length) return;
  otpInputs.forEach((input, index) => {
    input.addEventListener('input', (e) => {
      const value = e.target.value.replace(/\\D/g, '');
      e.target.value = value;
      if (value && index < otpInputs.length - 1) {
        otpInputs[index + 1].focus();
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !e.target.value && index > 0) {
        otpInputs[index - 1].focus();
      }
    });
  });
}

function bindResendCountdown() {
  const resendBtn = document.querySelector('#resendCodeBtn');
  if (!resendBtn) return;

  let remaining = parseInt(resendBtn.dataset.countdown, 10) || 30;
  const countdownEl = resendBtn.querySelector('.countdown');

  const timer = setInterval(() => {
    remaining -= 1;
    countdownEl.textContent = `${remaining}s`;
    if (remaining <= 0) {
      clearInterval(timer);
      resendBtn.disabled = false;
      countdownEl.textContent = '';
      resendBtn.textContent = 'Resend code';
      resendBtn.addEventListener('click', async () => {
        resendBtn.disabled = true;
        resendBtn.textContent = 'Sending...';
        await simulateRequest('verify', { code: '000000' }).catch(() => {});
        resendBtn.textContent = 'Code resent';
      }, { once: true });
    }
  }, 1000);
}

function bindKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    // Ctrl+Shift+S focuses password on login page
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 's') {
      const pass = document.querySelector('#loginPassword');
      if (pass) {
        e.preventDefault();
        pass.focus();
      }
    }
    // ESC closes modals
    if (e.key === 'Escape') {
      const modals = document.querySelectorAll('.modal.show');
      modals.forEach((modalEl) => {
        const modal = bootstrap.Modal.getInstance(modalEl);
        modal?.hide();
      });
    }
  });
}

