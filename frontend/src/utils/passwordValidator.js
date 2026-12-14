export const PASSWORD_RULE_HINT =
  "Min 8 characters, at least 1 alphabet (A-Z/a-z), 1 digit (0-9), and 1 special character (@, #, $, !, etc.)";

export const validateStrongPassword = (password) => {
  const pwd = String(password || "");
  const checks = {
    minLength: pwd.length >= 8,
    hasLetter: /[A-Za-z]/.test(pwd),
    hasDigit: /[0-9]/.test(pwd),
    hasSpecial: /[^A-Za-z0-9\s]/.test(pwd),
  };

  if (!pwd) {
    return { valid: false, message: "Password is required.", checks };
  }
  if (!checks.minLength) {
    return { valid: false, message: "Password must be at least 8 characters long.", checks };
  }
  if (!checks.hasLetter) {
    return { valid: false, message: "Password must contain at least 1 alphabet letter (A-Z / a-z).", checks };
  }
  if (!checks.hasDigit) {
    return { valid: false, message: "Password must contain at least 1 digit (0-9).", checks };
  }
  if (!checks.hasSpecial) {
    return { valid: false, message: "Password must contain at least 1 special character (@, #, $, !, %, &).", checks };
  }

  return { valid: true, message: "", checks };
};
