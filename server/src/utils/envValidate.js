/**
 * Environment Variables Validator
 * Validates the presence and format of required environment variables,
 * providing safe fallbacks and warnings without exposing sensitive data.
 */
export const validateEnv = () => {
  const warnings = [];
  const missingRequired = [];
  const validNodeEnvs = ['development', 'test', 'production'];

  const nodeEnv = process.env.NODE_ENV || 'development';
  if (!validNodeEnvs.includes(nodeEnv)) {
    warnings.push(`NODE_ENV "${nodeEnv}" is unconventional. Expected one of: ${validNodeEnvs.join(', ')}.`);
  }

  const port = process.env.PORT;
  if (port && (isNaN(Number(port)) || Number(port) <= 0 || Number(port) > 65535)) {
    warnings.push(`PORT "${port}" is invalid. Must be an integer between 1 and 65535.`);
  }

  const clientUrl = process.env.CLIENT_URL;
  if (!clientUrl) {
    warnings.push('CLIENT_URL is not set. Defaulting to http://localhost:5173 for CORS.');
  }

  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!mongoUri) {
    warnings.push('MONGO_URI is not set. Database operations will be disabled.');
  }

  if (!process.env.JWT_SECRET) {
    missingRequired.push('JWT_SECRET');
    warnings.push('JWT_SECRET is required for signing and verifying authentication tokens.');
  }

  if (!process.env.JWT_EXPIRES_IN) {
    missingRequired.push('JWT_EXPIRES_IN');
    warnings.push('JWT_EXPIRES_IN is required (e.g., "7d").');
  }

  if (warnings.length > 0 && nodeEnv !== 'test') {
    console.log('[Env Validation] Notice:');
    warnings.forEach((w) => console.warn(`  - ${w}`));
  }

  if (nodeEnv === 'production' && missingRequired.length > 0) {
    throw new Error(`Missing required environment variables: ${missingRequired.join(', ')}`);
  }

  return {
    isValid: nodeEnv !== 'production' || missingRequired.length === 0,
    warnings,
    missingRequired,
  };
};

export default validateEnv;
