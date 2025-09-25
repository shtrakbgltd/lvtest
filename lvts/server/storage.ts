import { users, candidates, testSessions, type User, type InsertUser, type Candidate, type InsertCandidate, type TestSession, type InsertTestSession, type UpdateTestSession } from "@shared/schema";
import { db } from "./db";
import { eq, desc, count, sql } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(insertUser: InsertUser): Promise<User>;
  
  // Candidate operations
  createCandidate(insertCandidate: InsertCandidate & { testToken: string; expiresAt: Date }): Promise<Candidate>;
  getCandidateById(candidateId: number): Promise<Candidate | undefined>;
  getCandidateByToken(token: string): Promise<Candidate | undefined>;
  getCandidatesWithTestResults(): Promise<any[]>;
  getCandidatesWithTestResultsPaginated(page: number, pageSize: number, statusFilter?: string): Promise<{ candidates: any[], total: number }>;
  updateCandidateStatus(candidateId: number, status: string): Promise<void>;
  
  // Test session operations
  createTestSession(insertTestSession: InsertTestSession): Promise<TestSession>;
  getTestSessionByCandidate(candidateId: number): Promise<TestSession | undefined>;
  updateTestSession(sessionId: number, updateData: Partial<UpdateTestSession>): Promise<TestSession>;
  getTestResults(candidateId: number): Promise<any>;
  
  // Delete operations
  deleteCandidate(candidateId: number): Promise<void>;
  
  // Password operations
  updateUserPassword(userId: number, hashedPassword: string): Promise<void>;
  
  // Dashboard stats
  getDashboardStats(): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createCandidate(insertCandidate: InsertCandidate & { testToken: string; expiresAt: Date }): Promise<Candidate> {
    const [candidate] = await db
      .insert(candidates)
      .values(insertCandidate)
      .returning();
    return candidate;
  }

  async getCandidateById(candidateId: number): Promise<Candidate | undefined> {
    const [candidate] = await db
      .select()
      .from(candidates)
      .where(eq(candidates.id, candidateId));
    return candidate || undefined;
  }

  async getCandidateByToken(token: string): Promise<Candidate | undefined> {
    const [candidate] = await db
      .select()
      .from(candidates)
      .where(eq(candidates.testToken, token));
    return candidate || undefined;
  }

  async getCandidatesWithTestResults(): Promise<any[]> {
    const result = await db
      .select({
        id: candidates.id,
        firstName: candidates.firstName,
        lastName: candidates.lastName,
        email: candidates.email,
        status: candidates.status,
        createdAt: candidates.createdAt,
        testToken: candidates.testToken,
        expiresAt: candidates.expiresAt
      })
      .from(candidates)
      .orderBy(desc(candidates.createdAt));
    
    return result;
  }

  async getCandidatesWithTestResultsPaginated(page: number, pageSize: number, statusFilter?: string): Promise<{ candidates: any[], total: number }> {
    const offsetValue = (page - 1) * pageSize;
    
    // Get total count
    const totalQuery = statusFilter && statusFilter !== 'all'
      ? db.select({ count: count() }).from(candidates).where(eq(candidates.status, statusFilter))
      : db.select({ count: count() }).from(candidates);

    const [totalResult] = await totalQuery;
    const total = totalResult.count;

    // Get paginated results  
    const dataQuery = statusFilter && statusFilter !== 'all'
      ? db.select({
          id: candidates.id,
          firstName: candidates.firstName,
          lastName: candidates.lastName,
          email: candidates.email,
          status: candidates.status,
          createdAt: candidates.createdAt,
          testToken: candidates.testToken,
          expiresAt: candidates.expiresAt
        })
        .from(candidates)
        .where(eq(candidates.status, statusFilter))
        .orderBy(desc(candidates.createdAt))
        .limit(pageSize)
        .offset(offsetValue)
      : db.select({
          id: candidates.id,
          firstName: candidates.firstName,
          lastName: candidates.lastName,
          email: candidates.email,
          status: candidates.status,
          createdAt: candidates.createdAt,
          testToken: candidates.testToken,
          expiresAt: candidates.expiresAt
        })
        .from(candidates)
        .orderBy(desc(candidates.createdAt))
        .limit(pageSize)
        .offset(offsetValue);

    const result = await dataQuery;
    
    return { candidates: result, total };
  }

  async updateCandidateStatus(candidateId: number, status: string): Promise<void> {
    await db
      .update(candidates)
      .set({ status })
      .where(eq(candidates.id, candidateId));
  }

  async createTestSession(insertTestSession: InsertTestSession): Promise<TestSession> {
    const [session] = await db
      .insert(testSessions)
      .values(insertTestSession)
      .returning();
    return session;
  }

  async getTestSessionByCandidate(candidateId: number): Promise<TestSession | undefined> {
    const [session] = await db
      .select()
      .from(testSessions)
      .where(eq(testSessions.candidateId, candidateId));
    return session || undefined;
  }

  async updateTestSession(sessionId: number, updateData: Partial<UpdateTestSession>): Promise<TestSession> {
    const [session] = await db
      .update(testSessions)
      .set(updateData)
      .where(eq(testSessions.id, sessionId))
      .returning();
    return session;
  }

  async getTestResults(candidateId: number): Promise<any> {
    const [candidate] = await db
      .select()
      .from(candidates)
      .where(eq(candidates.id, candidateId));

    if (!candidate) return null;

    const [testSession] = await db
      .select()
      .from(testSessions)
      .where(eq(testSessions.candidateId, candidateId));

    if (!testSession) return null;

    return {
      candidate,
      testSession
    };
  }

  async deleteCandidate(candidateId: number): Promise<void> {
    // First delete any associated test sessions
    await db
      .delete(testSessions)
      .where(eq(testSessions.candidateId, candidateId));
    
    // Then delete the candidate
    await db
      .delete(candidates)
      .where(eq(candidates.id, candidateId));
  }

  async updateUserPassword(userId: number, hashedPassword: string): Promise<void> {
    await db
      .update(users)
      .set({ password: hashedPassword })
      .where(eq(users.id, userId));
  }

  async getDashboardStats(): Promise<any> {
    const [totalCandidatesResult] = await db
      .select({ count: count() })
      .from(candidates);

    const [completedTestsResult] = await db
      .select({ count: count() })
      .from(candidates)
      .where(eq(candidates.status, 'completed'));

    const [inProgressResult] = await db
      .select({ count: count() })
      .from(candidates)
      .where(eq(candidates.status, 'in_progress'));

    const [pendingResult] = await db
      .select({ count: count() })
      .from(candidates)
      .where(eq(candidates.status, 'pending'));

    const [expiredResult] = await db
      .select({ count: count() })
      .from(candidates)
      .where(eq(candidates.status, 'expired'));

    return {
      totalCandidates: totalCandidatesResult.count,
      completedTests: completedTestsResult.count,
      inProgress: inProgressResult.count,
      incomplete: pendingResult.count + expiredResult.count
    };
  }
}

export const storage = new DatabaseStorage();