import { type User, type InsertUser, type VerificationSession, type InsertVerificationSession, type ConversationMessage, type InsertConversationMessage, type AccountBalance } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByOlbId(olbId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  
  // Verification session operations
  getVerificationSession(id: string): Promise<VerificationSession | undefined>;
  createVerificationSession(session: InsertVerificationSession): Promise<VerificationSession>;
  updateVerificationSession(id: string, updates: Partial<VerificationSession>): Promise<VerificationSession | undefined>;
  getActiveSessionForUser(userId: string): Promise<VerificationSession | undefined>;
  
  // Conversation operations
  addConversationMessage(message: InsertConversationMessage): Promise<ConversationMessage>;
  getConversationMessages(sessionId: string): Promise<ConversationMessage[]>;
  
  // Account operations
  getAccountBalance(userId: string): Promise<AccountBalance | undefined>;
  createAccountBalance(userId: string, balance: string): Promise<AccountBalance>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private verificationSessions: Map<string, VerificationSession>;
  private conversationMessages: Map<string, ConversationMessage>;
  private accountBalances: Map<string, AccountBalance>;

  constructor() {
    this.users = new Map();
    this.verificationSessions = new Map();
    this.conversationMessages = new Map();
    this.accountBalances = new Map();
    
    // Initialize with some test data
    this.initializeTestData();
  }

  private initializeTestData() {
    // Create a test user with balance
    const testUser: User = {
      id: "test-user-1",
      name: "John Smith",
      olb_id: "12345678",
      phone: "+447700900123",
      face_id: "face_vec_test123",
      is_verified: false,
      created_at: new Date(),
    };
    this.users.set(testUser.id, testUser);
    
    const testBalance: AccountBalance = {
      id: "balance-1",
      user_id: testUser.id,
      balance: "2847.92",
      currency: "GBP",
      updated_at: new Date(),
    };
    this.accountBalances.set(testUser.id, testBalance);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByOlbId(olbId: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.olb_id === olbId);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      face_id: null,
      is_verified: false,
      created_at: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updates };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async getVerificationSession(id: string): Promise<VerificationSession | undefined> {
    return this.verificationSessions.get(id);
  }

  async createVerificationSession(insertSession: InsertVerificationSession): Promise<VerificationSession> {
    const id = randomUUID();
    const session: VerificationSession = {
      ...insertSession,
      id,
      otp_code: null,
      otp_attempts: 0,
      otp_expires_at: null,
      face_confidence: null,
      is_complete: false,
      created_at: new Date(),
      updated_at: new Date(),
    };
    this.verificationSessions.set(id, session);
    return session;
  }

  async updateVerificationSession(id: string, updates: Partial<VerificationSession>): Promise<VerificationSession | undefined> {
    const session = this.verificationSessions.get(id);
    if (!session) return undefined;
    
    const updatedSession = { ...session, ...updates, updated_at: new Date() };
    this.verificationSessions.set(id, updatedSession);
    return updatedSession;
  }

  async getActiveSessionForUser(userId: string): Promise<VerificationSession | undefined> {
    return Array.from(this.verificationSessions.values()).find(
      session => session.user_id === userId && !session.is_complete
    );
  }

  async addConversationMessage(insertMessage: InsertConversationMessage): Promise<ConversationMessage> {
    const id = randomUUID();
    const message: ConversationMessage = {
      ...insertMessage,
      id,
      timestamp: new Date(),
    };
    this.conversationMessages.set(id, message);
    return message;
  }

  async getConversationMessages(sessionId: string): Promise<ConversationMessage[]> {
    return Array.from(this.conversationMessages.values())
      .filter(message => message.session_id === sessionId)
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  async getAccountBalance(userId: string): Promise<AccountBalance | undefined> {
    return this.accountBalances.get(userId);
  }

  async createAccountBalance(userId: string, balance: string): Promise<AccountBalance> {
    const id = randomUUID();
    const accountBalance: AccountBalance = {
      id,
      user_id: userId,
      balance,
      currency: "GBP",
      updated_at: new Date(),
    };
    this.accountBalances.set(userId, accountBalance);
    return accountBalance;
  }
}

export const storage = new MemStorage();
