import { queryAll, queryOne, queryRun } from "../infrastructure/database/database.connection.js";

export class UserRepository {
  async findById(id) {
    return queryOne("SELECT id, name, email, role FROM users WHERE id = ?", [id]);
  }

  async findByEmail(email) {
    return queryOne("SELECT * FROM users WHERE email = ?", [email]);
  }

  async findByEmailAndRole(email, role) {
    return queryOne("SELECT * FROM users WHERE email = ? AND role = ?", [email, role]);
  }

  async findPasswordHashByAdminId(adminId) {
    return queryOne("SELECT password_hash FROM users WHERE id = ? AND role = 'admin'", [adminId]);
  }

  async findInstructors() {
    return queryAll("SELECT id, name, email, created_at FROM users WHERE role = 'instructor'");
  }

  async createStudent({ name, email, passwordHash }) {
    const result = await queryRun(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'student') RETURNING id",
      [name, email, passwordHash]
    );
    return this.findById(result.insertId);
  }

  async createInstructor({ name, email, passwordHash, createdBy }) {
    const result = await queryRun(
      "INSERT INTO users (name, email, password_hash, role, created_by) VALUES (?, ?, ?, 'instructor', ?) RETURNING id",
      [name, email, passwordHash, createdBy]
    );
    return result.insertId;
  }

  async deleteInstructor(id) {
    return queryRun("DELETE FROM users WHERE id = ? AND role = 'instructor'", [id]);
  }
}

export const userRepository = new UserRepository();
