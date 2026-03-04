import { randomBytes } from 'crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { getDatabase } from '../database/connection';
import { Pool } from 'pg';
import { User, Company } from '../types';
import { ApiKeyService } from './apiKeyService';
import env from '../config/env';

export class AuthService {
  private db: Pool;
  private apiKeyService: ApiKeyService;

  constructor() {
    this.db = getDatabase();
    this.apiKeyService = new ApiKeyService();
  }

  async register(
    email: string,
    password: string,
    companyName: string,
    _useCase?: string
  ): Promise<{ user: User; company: Company; apiKey: string; token: string }> {
    // Check if user already exists
    const existingUser = await this.getUserByEmail(email);
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create company
    const company = await this.apiKeyService.createCompany(companyName, email, 'free');

    // Create user
    const userId = randomBytes(16).toString('hex');
    const now = Date.now();

    await this.db.query(
      `INSERT INTO users (id, email, password_hash, company_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, email, passwordHash, company.id, now, now]
    );

    // Create API key for the company
    const { key } = await this.apiKeyService.createApiKey(company.id, 'Default Key');

    // Generate JWT token
    const token = this.generateToken(userId, company.id);

    const user: User = {
      id: userId,
      email,
      passwordHash,
      companyId: company.id,
      createdAt: now,
      updatedAt: now,
    };

    return { user, company, apiKey: key, token };
  }

  async login(email: string, password: string): Promise<{ user: User; company: Company; token: string }> {
    const user = await this.getUserByEmail(email);
    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new Error('Invalid email or password');
    }

    // Get company
    const company = await this.apiKeyService.getCompany(user.companyId);
    if (!company || !company.isActive) {
      throw new Error('Company account is inactive');
    }

    // Update last login
    const now = Date.now();
    await this.db.query('UPDATE users SET last_login_at = $1, updated_at = $2 WHERE id = $3', [
      now,
      now,
      user.id,
    ]);

    user.lastLoginAt = now;
    user.updatedAt = now;

    // Generate JWT token
    const token = this.generateToken(user.id, user.companyId);

    return { user, company, token };
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const result = await this.db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) return null;
    return this.mapRowToUser(result.rows[0]);
  }

  async getUserById(id: string): Promise<User | null> {
    const result = await this.db.query('SELECT * FROM users WHERE id = $1', [id]);
    if (result.rows.length === 0) return null;
    return this.mapRowToUser(result.rows[0]);
  }

  generateToken(userId: string, companyId: string): string {
    return jwt.sign({ userId, companyId }, env.JWT_SECRET, { expiresIn: '7d' });
  }

  verifyToken(token: string): { userId: string; companyId: string } | null {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string; companyId: string };
      return decoded;
    } catch (error) {
      return null;
    }
  }

  private mapRowToUser(row: any): User {
    return {
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      companyId: row.company_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      lastLoginAt: row.last_login_at,
    };
  }
}
