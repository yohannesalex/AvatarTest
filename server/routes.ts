import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertUserSchema, insertVerificationSessionSchema, insertConversationMessageSchema } from "@shared/schema";
import { akoolService } from "./akoolService";
import { z } from "zod";
import { randomInt } from "crypto";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Store active Akool sessions
  const akoolSessions = new Map<string, string>(); // verification sessionId -> akool sessionId

  // WebSocket server for real-time communication
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws) => {
    console.log('Client connected to avatar WebSocket');
    
    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        if (data.type === 'conversation_message' && data.sessionId && data.message) {
          // Store user message
          await storage.addConversationMessage({
            session_id: data.sessionId,
            sender: 'user',
            message: data.message,
          });
          
          // Get current session to determine response
          const session = await storage.getVerificationSession(data.sessionId);
          if (session) {
            const response = await generateAvatarResponse(session, data.message);
            
            // Send speech to Akool avatar if session exists
            const akoolSessionId = akoolSessions.get(data.sessionId);
            if (akoolSessionId) {
              try {
                await akoolService.sendSpeechToAvatar({
                  sessionId: akoolSessionId,
                  text: response.message,
                  voice: 'british-male',
                  emotion: 'professional',
                });
              } catch (error) {
                console.error('Failed to send speech to Akool avatar:', error);
              }
            }
            
            // Store avatar response
            await storage.addConversationMessage({
              session_id: data.sessionId,
              sender: 'assistant',
              message: response.message,
            });
            
            // Send response back to client
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({
                type: 'avatar_response',
                message: response.message,
                action: response.action,
              }));
            }
          }
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', () => {
      console.log('Client disconnected from avatar WebSocket');
    });
  });

  // API Routes
  
  // Create Akool avatar session
  app.post('/api/avatar/create-session', async (req, res) => {
    try {
      const avatarSession = await akoolService.createAvatarSession();
      const streamStarted = await akoolService.startStream(avatarSession.sessionId);
      
      if (streamStarted.success) {
        res.json({
          success: true,
          akoolSessionId: avatarSession.sessionId,
          streamUrl: streamStarted.streamUrl || avatarSession.streamUrl,
          status: avatarSession.status,
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'Failed to start avatar stream',
        });
      }
    } catch (error) {
      console.error('Avatar session creation error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create avatar session',
      });
    }
  });

  // Start verification session
  app.post('/api/verification/start', async (req, res) => {
    try {
      const { olb_id } = req.body;
      
      if (!olb_id || olb_id.length !== 8) {
        return res.status(400).json({ message: 'Valid 8-digit OLB ID required' });
      }
      
      // Check if user exists
      let user = await storage.getUserByOlbId(olb_id);
      let sessionType = 'first_visit';
      
      if (user && user.face_id) {
        sessionType = 'returning_visit';
      }
      
      // Create verification session
      const session = await storage.createVerificationSession({
        user_id: user?.id || null,
        session_type: sessionType,
        current_step: sessionType === 'returning_visit' ? 'face_verification' : 'name',
      });

      // Create Akool avatar session for this verification
      try {
        const avatarSession = await akoolService.createAvatarSession();
        await akoolService.startStream(avatarSession.sessionId);
        akoolSessions.set(session.id, avatarSession.sessionId);
        console.log(`Created Akool session ${avatarSession.sessionId} for verification ${session.id}`);
      } catch (error) {
        console.error('Failed to create Akool avatar session:', error);
        // Continue without avatar - fallback to text-only
      }
      
      res.json({
        sessionId: session.id,
        sessionType,
        currentStep: session.current_step,
        requiresFaceRecognition: sessionType === 'returning_visit',
      });
    } catch (error) {
      console.error('Start verification error:', error);
      res.status(500).json({ message: 'Failed to start verification' });
    }
  });

  // Submit name (first visit)
  app.post('/api/verification/name', async (req, res) => {
    try {
      const { sessionId, name } = req.body;
      
      if (!sessionId || !name) {
        return res.status(400).json({ message: 'Session ID and name required' });
      }
      
      const session = await storage.getVerificationSession(sessionId);
      if (!session || session.current_step !== 'name') {
        return res.status(400).json({ message: 'Invalid session or step' });
      }
      
      // Update session to next step
      await storage.updateVerificationSession(sessionId, {
        current_step: 'olb_id',
      });
      
      res.json({ success: true, nextStep: 'olb_id' });
    } catch (error) {
      console.error('Name submission error:', error);
      res.status(500).json({ message: 'Failed to submit name' });
    }
  });

  // Submit OLB ID
  app.post('/api/verification/olb-id', async (req, res) => {
    try {
      const { sessionId, olb_id, name } = req.body;
      
      if (!sessionId || !olb_id) {
        return res.status(400).json({ message: 'Session ID and OLB ID required' });
      }
      
      const session = await storage.getVerificationSession(sessionId);
      if (!session) {
        return res.status(400).json({ message: 'Invalid session' });
      }
      
      let user = await storage.getUserByOlbId(olb_id);
      
      // For first visit, create user
      if (session.session_type === 'first_visit' && !user && name) {
        user = await storage.createUser({
          name,
          olb_id,
          phone: `+44770090${olb_id.slice(-4)}`, // Generate mock phone
        });
        
        // Update session with user ID
        await storage.updateVerificationSession(sessionId, {
          user_id: user.id,
        });
      }
      
      if (!user) {
        return res.status(400).json({ message: 'Invalid OLB ID' });
      }
      
      // Determine next step
      const nextStep = session.session_type === 'first_visit' ? 'otp' : 'face_verification';
      
      await storage.updateVerificationSession(sessionId, {
        current_step: nextStep,
        user_id: user.id,
      });
      
      res.json({ 
        success: true, 
        nextStep,
        userId: user.id,
      });
    } catch (error) {
      console.error('OLB ID submission error:', error);
      res.status(500).json({ message: 'Failed to submit OLB ID' });
    }
  });

  // Send SMS OTP
  app.post('/api/verification/send-otp', async (req, res) => {
    try {
      const { sessionId } = req.body;
      
      const session = await storage.getVerificationSession(sessionId);
      if (!session || session.current_step !== 'otp') {
        return res.status(400).json({ message: 'Invalid session or step' });
      }
      
      // Generate 6-digit OTP
      const otp = String(randomInt(100000, 999999));
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
      
      await storage.updateVerificationSession(sessionId, {
        otp_code: otp,
        otp_expires_at: expiresAt,
        otp_attempts: 0,
      });
      
      // In production, this would send via SMS service
      console.log(`OTP for session ${sessionId}: ${otp}`);
      
      res.json({ 
        success: true,
        message: 'OTP sent successfully',
        // For testing only - remove in production
        otp: process.env.NODE_ENV === 'development' ? otp : undefined,
      });
    } catch (error) {
      console.error('Send OTP error:', error);
      res.status(500).json({ message: 'Failed to send OTP' });
    }
  });

  // Verify OTP
  app.post('/api/verification/verify-otp', async (req, res) => {
    try {
      const { sessionId, otp } = req.body;
      
      const session = await storage.getVerificationSession(sessionId);
      if (!session || session.current_step !== 'otp') {
        return res.status(400).json({ message: 'Invalid session or step' });
      }
      
      if (!session.otp_code || !session.otp_expires_at) {
        return res.status(400).json({ message: 'No OTP found for session' });
      }
      
      if (new Date() > session.otp_expires_at) {
        return res.status(400).json({ message: 'OTP has expired' });
      }
      
      if ((session.otp_attempts || 0) >= 3) {
        return res.status(400).json({ message: 'Maximum OTP attempts exceeded' });
      }
      
      if (otp !== session.otp_code) {
        await storage.updateVerificationSession(sessionId, {
          otp_attempts: (session.otp_attempts || 0) + 1,
        });
        
        const attemptsRemaining = 3 - ((session.otp_attempts || 0) + 1);
        return res.status(400).json({ 
          message: 'Invalid OTP',
          attemptsRemaining,
        });
      }
      
      // OTP verified - move to face enrollment
      await storage.updateVerificationSession(sessionId, {
        current_step: 'face_enrollment',
      });
      
      res.json({ 
        success: true,
        nextStep: 'face_enrollment',
      });
    } catch (error) {
      console.error('Verify OTP error:', error);
      res.status(500).json({ message: 'Failed to verify OTP' });
    }
  });

  // Enroll face (first visit)
  app.post('/api/verification/enroll-face', async (req, res) => {
    try {
      const { sessionId, faceData } = req.body;
      
      const session = await storage.getVerificationSession(sessionId);
      if (!session || session.current_step !== 'face_enrollment' || !session.user_id) {
        return res.status(400).json({ message: 'Invalid session or step' });
      }
      
      // In production, this would process face data with YuNet/RetinaFace
      const faceId = `face_vec_${session.user_id}_${Date.now()}`;
      
      // Update user with face ID
      await storage.updateUser(session.user_id, {
        face_id: faceId,
        is_verified: true,
      });
      
      // Complete verification session
      await storage.updateVerificationSession(sessionId, {
        current_step: 'complete',
        is_complete: true,
      });
      
      res.json({
        success: true,
        faceId,
        message: 'Face enrolled successfully',
      });
    } catch (error) {
      console.error('Face enrollment error:', error);
      res.status(500).json({ message: 'Failed to enroll face' });
    }
  });

  // Match face (returning visit)
  app.post('/api/verification/match-face', async (req, res) => {
    try {
      const { sessionId, faceData } = req.body;
      
      const session = await storage.getVerificationSession(sessionId);
      if (!session || session.current_step !== 'face_verification' || !session.user_id) {
        return res.status(400).json({ message: 'Invalid session or step' });
      }
      
      const user = await storage.getUser(session.user_id);
      if (!user || !user.face_id) {
        return res.status(400).json({ message: 'No face data found for user' });
      }
      
      // In production, this would use YuNet/RetinaFace for comparison
      const confidence = 0.92; // Mock confidence score
      const threshold = 0.85;
      
      await storage.updateVerificationSession(sessionId, {
        face_confidence: confidence.toString(),
      });
      
      if (confidence >= threshold) {
        // Face matched - move to OLB confirmation
        await storage.updateVerificationSession(sessionId, {
          current_step: 'olb_confirmation',
        });
        
        await storage.updateUser(user.id, {
          is_verified: true,
        });
        
        res.json({
          success: true,
          confidence,
          nextStep: 'olb_confirmation',
        });
      } else {
        // Face match failed - end session
        await storage.updateVerificationSession(sessionId, {
          current_step: 'failed',
          is_complete: true,
        });
        
        res.status(403).json({
          success: false,
          confidence,
          message: 'Face verification failed',
        });
      }
    } catch (error) {
      console.error('Face matching error:', error);
      res.status(500).json({ message: 'Failed to match face' });
    }
  });

  // Get balance (after verification)
  app.get('/api/account/balance/:sessionId', async (req, res) => {
    try {
      const { sessionId } = req.params;
      
      const session = await storage.getVerificationSession(sessionId);
      if (!session || !session.is_complete || !session.user_id) {
        return res.status(403).json({ message: 'Verification not complete' });
      }
      
      const user = await storage.getUser(session.user_id);
      if (!user || !user.is_verified) {
        return res.status(403).json({ message: 'User not verified' });
      }
      
      const balance = await storage.getAccountBalance(session.user_id);
      if (!balance) {
        return res.status(404).json({ message: 'Balance not found' });
      }
      
      res.json({
        balance: balance.balance,
        currency: balance.currency,
        userName: user.name,
      });
    } catch (error) {
      console.error('Get balance error:', error);
      res.status(500).json({ message: 'Failed to get balance' });
    }
  });

  // Get conversation messages
  app.get('/api/conversation/:sessionId', async (req, res) => {
    try {
      const { sessionId } = req.params;
      const messages = await storage.getConversationMessages(sessionId);
      res.json(messages);
    } catch (error) {
      console.error('Get conversation error:', error);
      res.status(500).json({ message: 'Failed to get conversation' });
    }
  });

  return httpServer;
}

// Helper function to generate avatar responses based on verification step
async function generateAvatarResponse(session: any, userMessage: string) {
  const responses: Record<string, string> = {
    name: "Thanks! Now, what's your 8-digit Online Banking ID?",
    olb_id: "Great. I'm sending a 6-digit security code to your registered mobile. Please read it out or type it in when you receive it.",
    otp: "Perfect, I've confirmed your identity. To make future sign-ins faster and more secure, I'll take a quick facial snapshot. Please look at the camera.",
    face_enrollment: "Face enrolled successfully. Next time, I'll use this to recognise you. You're verified and can now ask for your balance.",
    face_verification: "Thanks. Your identity is verified by facial recognition. Please confirm your 8-digit Online Banking ID.",
    olb_confirmation: "You're verified. You can ask for your balance now.",
    complete: "Your current account balance is available. Is there anything else I can help you with today?",
  };

  return {
    message: responses[session.current_step] || "I'm here to help with your verification process.",
    action: null,
  };
}
