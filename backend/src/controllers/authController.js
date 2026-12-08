import {
  bootstrapAdmin as bootstrapAdminService,
  loginWithUsername,
  logoutToken,
} from '../services/authService.js';
import { serializeUser } from '../utils/serializers.js';

export async function login(req, res, next) {
  try {
    const { username, password } = req.validatedBody;
    const result = await loginWithUsername(username, password);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function logout(req, res, next) {
  try {
    await logoutToken(req.authToken);
    return res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    return next(err);
  }
}

export async function me(req, res, next) {
  try {
    return res.status(200).json({ profile: serializeUser(req.user) });
  } catch (err) {
    return next(err);
  }
}

export async function bootstrapAdmin(req, res, next) {
  try {
    const providedSecret = req.headers['x-bootstrap-secret'] || '';
    const result = await bootstrapAdminService({
      providedSecret,
      ...req.validatedBody,
    });
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}
