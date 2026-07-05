import { comparePassword, hashPassword } from "../../infrastructure/auth/password.provider.js";
import { userRepository } from "../../repositories/user.repository.js";
import { quizRepository } from "../../repositories/quiz.repository.js";
import { auditService } from "./audit.service.js";
import { validateQuizEmail, validateRequiredFields } from "../validators/email.validator.js";

export class AdminService {
  async verifyAdminPassword(adminId, providedPassword) {
    if (!providedPassword) return false;
    const admin = await userRepository.findPasswordHashByAdminId(adminId);
    if (!admin) return false;
    return comparePassword(providedPassword, admin.password_hash);
  }

  async createInstructor(adminUser, payload) {
    const { name, email, password, adminPassword } = payload;
    const requiredError = validateRequiredFields([name, email, password]);
    if (requiredError) throw Object.assign(new Error(requiredError), { status: 400 });

    const emailError = validateQuizEmail(email);
    if (emailError) throw Object.assign(new Error(emailError), { status: 400 });

    if (!(await this.verifyAdminPassword(adminUser.id, adminPassword))) {
      throw Object.assign(new Error("Admin password confirmation failed."), { status: 401 });
    }

    const existing = await userRepository.findByEmail(email);
    if (existing) throw Object.assign(new Error("Email already exists."), { status: 400 });

    const instructorId = await userRepository.createInstructor({
      name,
      email,
      passwordHash: hashPassword(password),
      createdBy: adminUser.id,
    });

    await auditService.write(
      adminUser.id,
      adminUser.role,
      "CREATE_INSTRUCTOR",
      String(instructorId),
      `Instructor email: ${email}`
    );
    return { message: "Instructor created." };
  }

  async deleteInstructor(adminUser, instructorId, adminPassword) {
    if (!(await this.verifyAdminPassword(adminUser.id, adminPassword))) {
      throw Object.assign(new Error("Admin password confirmation failed."), { status: 401 });
    }
    await userRepository.deleteInstructor(instructorId);
    await auditService.write(adminUser.id, adminUser.role, "DELETE_INSTRUCTOR", String(instructorId), "");
    return { message: "Instructor deleted." };
  }

  async listInstructors() {
    const instructors = await userRepository.findInstructors();
    return { instructors };
  }

  async listQuizzes() {
    const quizzes = await quizRepository.findAllWithInstructor();
    return { quizzes };
  }
}

export const adminService = new AdminService();
