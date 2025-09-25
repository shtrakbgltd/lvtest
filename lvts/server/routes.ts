import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCandidateSchema, insertTestSessionSchema, updateTestSessionSchema } from "@shared/schema";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { nanoid } from "nanoid";
import rateLimit from "express-rate-limit";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

// Rate limiter for login attempts
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window per IP
  skipSuccessfulRequests: true, // Don't count successful logins
  skipFailedRequests: false, // Count failed attempts
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false, // Disable X-RateLimit-* headers
  message: {
    error: "Too many login attempts from this IP. Please try again in 15 minutes.",
    retryAfter: "15 minutes"
  },
  // Handler for when rate limit is exceeded
  handler: (req, res) => {
    console.log(`Rate limit exceeded for IP: ${req.ip} at ${new Date().toISOString()}`);
    res.status(429).json({
      error: "Too many login attempts from this IP. Please try again in 15 minutes.",
      retryAfter: "15 minutes"
    });
  }
});

// Middleware to verify admin JWT token
function verifyAdmin(req: any, res: any, next: any) {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid token" });
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Admin login
  app.post("/api/admin/login", loginLimiter, async (req, res) => {
    try {
      const { username, password } = req.body;
      
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
      
      res.json({ token, user: { id: user.id, username: user.username } });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get dashboard stats
  app.get("/api/admin/stats", verifyAdmin, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Stats error:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Add new candidate
  app.post("/api/admin/candidates", verifyAdmin, async (req, res) => {
    try {
      const candidateData = insertCandidateSchema.parse(req.body);
      
      // Generate unique test token
      const testToken = nanoid(32);
      
      // Set expiration to 24 hours from now
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);
      
      const candidate = await storage.createCandidate({
        ...candidateData,
        testToken,
        expiresAt
      });
      
      res.json({ 
        candidate,
        testLink: `${req.protocol}://${req.get('host')}/lvts/test/${testToken}`
      });
    } catch (error) {
      console.error("Create candidate error:", error);
      res.status(500).json({ message: "Failed to create candidate" });
    }
  });

  // Get candidates list
  app.get("/api/admin/candidates", verifyAdmin, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 10;
      const statusFilter = req.query.status as string;
      
      const result = await storage.getCandidatesWithTestResultsPaginated(page, pageSize, statusFilter);
      
      res.json({
        candidates: result.candidates,
        pagination: {
          page,
          pageSize,
          total: result.total,
          totalPages: Math.ceil(result.total / pageSize)
        }
      });
    } catch (error) {
      console.error("Get candidates error:", error);
      res.status(500).json({ message: "Failed to fetch candidates" });
    }
  });

  // Get test results for a candidate
  app.get("/api/admin/candidates/:id/results", verifyAdmin, async (req, res) => {
    try {
      const candidateId = parseInt(req.params.id);
      const results = await storage.getTestResults(candidateId);
      
      if (!results) {
        return res.status(404).json({ message: "Results not found" });
      }
      
      res.json(results);
    } catch (error) {
      console.error("Get results error:", error);
      res.status(500).json({ message: "Failed to fetch results" });
    }
  });

  // Delete a candidate and their test results
  app.delete("/api/admin/candidates/:id", verifyAdmin, async (req, res) => {
    try {
      const candidateId = parseInt(req.params.id);
      
      // Check if candidate exists
      const candidate = await storage.getCandidateById(candidateId);
      if (!candidate) {
        return res.status(404).json({ message: "Candidate not found" });
      }
      
      await storage.deleteCandidate(candidateId);
      res.json({ message: "Candidate and test results deleted successfully" });
    } catch (error) {
      console.error("Delete candidate error:", error);
      res.status(500).json({ message: "Failed to delete candidate" });
    }
  });

  // Change admin password
  app.post("/api/admin/change-password", verifyAdmin, async (req: any, res) => {
    try {
      const { currentPassword, newPassword, confirmPassword } = req.body;
      const userId = req.user.id;
      
      // Validate input
      if (!currentPassword || !newPassword || !confirmPassword) {
        return res.status(400).json({ message: "All fields are required" });
      }
      
      if (newPassword !== confirmPassword) {
        return res.status(400).json({ message: "New passwords do not match" });
      }
      
      if (newPassword.length < 6) {
        return res.status(400).json({ message: "New password must be at least 6 characters long" });
      }
      
      // Get current user
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Verify current password
      const isValidCurrentPassword = await bcrypt.compare(currentPassword, user.password);
      if (!isValidCurrentPassword) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }
      
      // Hash new password
      const hashedNewPassword = await bcrypt.hash(newPassword, 10);
      
      // Update password
      await storage.updateUserPassword(userId, hashedNewPassword);
      
      res.json({ message: "Password changed successfully" });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  // Start test session (candidate endpoint)
  app.get("/api/test/:token/start", async (req, res) => {
    try {
      const { token } = req.params;
      console.log(`[DEBUG] API /api/test/${token}/start - Starting test session lookup`);
      
      const candidate = await storage.getCandidateByToken(token);
      console.log(`[DEBUG] API /api/test/${token}/start - Candidate lookup result:`, candidate ? `Found candidate ${candidate.firstName} ${candidate.lastName} (ID: ${candidate.id})` : 'No candidate found');
      if (!candidate) {
        console.log(`[DEBUG] API /api/test/${token}/start - Returning 404: Invalid test link`);
        return res.status(404).json({ message: "Invalid test link" });
      }
      
      // Check if token is expired
      console.log(`[DEBUG] API /api/test/${token}/start - Checking expiration: expires at ${candidate.expiresAt}, now is ${new Date()}`);
      if (new Date() > candidate.expiresAt) {
        console.log(`[DEBUG] API /api/test/${token}/start - Token expired, updating status`);
        await storage.updateCandidateStatus(candidate.id, 'expired');
        return res.status(410).json({ message: "Test link has expired" });
      }
      
      // Check if test is already completed
      console.log(`[DEBUG] API /api/test/${token}/start - Current candidate status: ${candidate.status}`);
      if (candidate.status === 'completed') {
        console.log(`[DEBUG] API /api/test/${token}/start - Test already completed`);
        return res.status(410).json({ message: "Test has already been completed" });
      }
      
      // Create or get existing test session
      let testSession = await storage.getTestSessionByCandidate(candidate.id);
      
      if (!testSession) {
        testSession = await storage.createTestSession({
          candidateId: candidate.id,
          responses: {},
          latencies: {},
          currentPage: 0,
          timeRemaining: 600 // 10 minutes
        });
        
        // Update candidate status to in_progress
        await storage.updateCandidateStatus(candidate.id, 'in_progress');
      }
      
      console.log(`[DEBUG] API /api/test/${token}/start - Returning successful response with session ID: ${testSession.id}`);
      res.json({
        candidate: {
          firstName: candidate.firstName,
          lastName: candidate.lastName
        },
        session: testSession
      });
    } catch (error) {
      console.log(`[DEBUG] API /api/test/${req.params.token}/start - Error occurred:`, error);
      console.error("Start test error:", error);
      res.status(500).json({ message: "Failed to start test" });
    }
  });

  // Update test session (save progress)
  app.post("/api/test/:token/session", async (req, res) => {
    try {
      const { token } = req.params;
      console.log(`[DEBUG] API /api/test/${token}/session - Updating session with data:`, req.body);
      const updateData = updateTestSessionSchema.parse(req.body);
      
      const candidate = await storage.getCandidateByToken(token);
      console.log(`[DEBUG] API /api/test/${token}/session - Candidate lookup result:`, candidate ? `Found candidate ${candidate.firstName} ${candidate.lastName} (ID: ${candidate.id})` : 'No candidate found');
      if (!candidate) {
        console.log(`[DEBUG] API /api/test/${token}/session - Returning 404: Invalid test link`);
        return res.status(404).json({ message: "Invalid test link" });
      }
      
      const testSession = await storage.getTestSessionByCandidate(candidate.id);
      if (!testSession) {
        return res.status(404).json({ message: "Test session not found" });
      }
      
      const updatedSession = await storage.updateTestSession(testSession.id, updateData);
      res.json(updatedSession);
    } catch (error) {
      console.error("Update session error:", error);
      res.status(500).json({ message: "Failed to update session" });
    }
  });

  // Complete test (calculate scores)
  app.post("/api/test/:token/complete", async (req, res) => {
    try {
      const { token } = req.params;
      console.log(`[DEBUG] API /api/test/${token}/complete - Starting test completion`);
      
      const candidate = await storage.getCandidateByToken(token);
      console.log(`[DEBUG] API /api/test/${token}/complete - Candidate lookup result:`, candidate ? `Found candidate ${candidate.firstName} ${candidate.lastName} (ID: ${candidate.id})` : 'No candidate found');
      if (!candidate) {
        console.log(`[DEBUG] API /api/test/${token}/complete - Returning 404: Invalid test link`);
        return res.status(404).json({ message: "Invalid test link" });
      }
      
      const testSession = await storage.getTestSessionByCandidate(candidate.id);
      if (!testSession) {
        return res.status(404).json({ message: "Test session not found" });
      }
      
      // Calculate scores
      const scores = calculateLSRPScores(testSession.responses as Record<string, number>);
      
      // Update test session with completion data
      await storage.updateTestSession(testSession.id, {
        completedAt: new Date(),
        primaryPsychopathyScore: scores.primaryPsychopathy,
        secondaryPsychopathyScore: scores.secondaryPsychopathy,
        totalScore: scores.total,
        timeRemaining: 0
      });
      
      // Update candidate status
      await storage.updateCandidateStatus(candidate.id, 'completed');
      
      res.json({ message: "Test completed successfully" });
    } catch (error) {
      console.error("Complete test error:", error);
      res.status(500).json({ message: "Failed to complete test" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Self-Assessment Scoring Algorithm
function calculateLSRPScores(responses: Record<string, number>) {
  const questions = [
    // Primary Psychopathy questions with reverse scoring indicators
    { id: "q1PP", reverse: false, subscale: "PP" },
    { id: "q2PP", reverse: false, subscale: "PP" },
    { id: "q3PP", reverse: false, subscale: "PP" },
    { id: "q4PP", reverse: false, subscale: "PP" },
    { id: "q5PP", reverse: false, subscale: "PP" },
    { id: "q6PP", reverse: false, subscale: "PP" },
    { id: "q7PP", reverse: false, subscale: "PP" },
    { id: "q8PP", reverse: false, subscale: "PP" },
    { id: "q9PP", reverse: false, subscale: "PP" },
    { id: "q10RPP", reverse: true, subscale: "PP" },
    { id: "q11PP", reverse: false, subscale: "PP" },
    { id: "q12RPP", reverse: true, subscale: "PP" },
    { id: "q13PP", reverse: false, subscale: "PP" },
    { id: "q14RPP", reverse: true, subscale: "PP" },
    { id: "q15RPP", reverse: true, subscale: "PP" },
    { id: "q16RPP", reverse: true, subscale: "PP" },
    // Secondary Psychopathy questions
    { id: "q17SP", reverse: false, subscale: "SP" },
    { id: "q18SP", reverse: false, subscale: "SP" },
    { id: "q19RSP", reverse: true, subscale: "SP" },
    { id: "q20SP", reverse: false, subscale: "SP" },
    { id: "q21SP", reverse: false, subscale: "SP" },
    { id: "q22SP", reverse: false, subscale: "SP" },
    { id: "q23RSP", reverse: true, subscale: "SP" },
    { id: "q24SP", reverse: false, subscale: "SP" },
    { id: "q25SP", reverse: false, subscale: "SP" },
    { id: "q26SP", reverse: false, subscale: "SP" },
  ];
  
  let primaryPsychopathy = 0;
  let secondaryPsychopathy = 0;
  
  questions.forEach(question => {
    const response = responses[question.id];
    if (response !== undefined) {
      const score = question.reverse ? (5 - response) : response;
      
      if (question.subscale === "PP") {
        primaryPsychopathy += score;
      } else {
        secondaryPsychopathy += score;
      }
    }
  });
  
  return {
    primaryPsychopathy,
    secondaryPsychopathy,
    total: primaryPsychopathy + secondaryPsychopathy
  };
}
