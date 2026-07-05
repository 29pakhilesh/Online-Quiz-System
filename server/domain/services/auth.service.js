import { nanoid } from "nanoid";
import { hashPassword, comparePassword } from "../../infrastructure/auth/password.provider.js";
import { createToken } from "../../infrastructure/auth/jwt.provider.js";
import { userRepository } from "../../repositories/user.repository.js";
import { validateQuizEmail, validateRequiredFields } from "../validators/email.validator.js";

export class AuthService {
  async registerStudent({ name, email, password }) {
    const requiredError = validateRequiredFields([name, email, password]);
    if (requiredError) throw Object.assign(new Error(requiredError), { status: 400 });

    const emailError = validateQuizEmail(email);
    if (emailError) throw Object.assign(new Error(emailError), { status: 400 });

    const existing = await userRepository.findByEmail(email);
    if (existing) throw Object.assign(new Error("Email already exists."), { status: 400 });

    const user = await userRepository.createStudent({
      name,
      email,
      passwordHash: hashPassword(password),
    });
    return { token: createToken(user), user };
  }

  async login({ email, password, role }) {
    const user = await userRepository.findByEmailAndRole(email, role);
    if (!user || !comparePassword(password, user.password_hash)) {
      throw Object.assign(new Error("Invalid credentials."), { status: 401 });
    }
    const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    return { token: createToken(safeUser), user: safeUser };
  }

  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    return { user };
  }
}

export const authService = new AuthService();
