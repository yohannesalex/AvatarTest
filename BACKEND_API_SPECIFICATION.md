# Brian's Bank Avatar API Specification

This document outlines all the API endpoints needed for the Brian's Bank Avatar backend implementation with Akool integration.

## Authentication & Headers

All Akool API requests require:
```
Authorization: Bearer t6+MMoGxvI1fgatBXIAoUmsSxRrzVi/z
Content-Type: application/json
X-Client-ID: P2oSphpxl0dUUuatzxarhg==
```

## Core API Endpoints

### 1. Avatar Management

#### Create Avatar Session
```http
POST /api/avatar/create-session
```

**Response:**
```json
{
  "success": true,
  "akoolSessionId": "avatar_session_123",
  "streamUrl": "wss://stream.akool.com/...",
  "status": "ready"
}
```

### 2. Verification Workflow

#### Start Verification
```http
POST /api/verification/start
Content-Type: application/json

{
  "olb_id": "12345678"
}
```

**Response:**
```json
{
  "sessionId": "verification_session_456",
  "sessionType": "first_visit" | "returning_visit",
  "currentStep": "name" | "face_verification",
  "requiresFaceRecognition": true
}
```

#### Submit Name (First Visit)
```http
POST /api/verification/name
Content-Type: application/json

{
  "sessionId": "verification_session_456",
  "name": "John Smith"
}
```

#### Submit OLB ID
```http
POST /api/verification/olb-id
Content-Type: application/json

{
  "sessionId": "verification_session_456",
  "olb_id": "12345678",
  "name": "John Smith" // Optional, for first visit
}
```

#### Send OTP
```http
POST /api/verification/send-otp
Content-Type: application/json

{
  "sessionId": "verification_session_456"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "otp": "123456" // Only in development
}
```

#### Verify OTP
```http
POST /api/verification/verify-otp
Content-Type: application/json

{
  "sessionId": "verification_session_456",
  "otp": "123456"
}
```

#### Enroll Face (First Visit)
```http
POST /api/verification/enroll-face
Content-Type: application/json

{
  "sessionId": "verification_session_456",
  "faceData": {
    "image": "data:image/jpeg;base64,...",
    "features": "encoded_face_vector"
  }
}
```

#### Match Face (Returning Visit)
```http
POST /api/verification/match-face
Content-Type: application/json

{
  "sessionId": "verification_session_456",
  "faceData": {
    "image": "data:image/jpeg;base64,...",
    "features": "encoded_face_vector"
  }
}
```

**Response:**
```json
{
  "success": true,
  "confidence": 0.92,
  "nextStep": "olb_confirmation"
}
```

### 3. Account Management

#### Get Balance
```http
GET /api/account/balance/{sessionId}
```

**Response:**
```json
{
  "balance": "2847.92",
  "currency": "GBP",
  "userName": "John Smith"
}
```

### 4. Conversation Management

#### Get Messages
```http
GET /api/conversation/{sessionId}
```

**Response:**
```json
[
  {
    "id": "msg_123",
    "sender": "assistant",
    "message": "Hello and welcome to Brian's Bank...",
    "timestamp": "2024-01-01T10:00:00Z"
  }
]
```

## WebSocket Events

### Connection
```javascript
const ws = new WebSocket('ws://localhost:5000/ws');
```

### Send Message
```json
{
  "type": "conversation_message",
  "sessionId": "verification_session_456",
  "message": "My name is John Smith"
}
```

### Receive Response
```json
{
  "type": "avatar_response",
  "message": "Thanks, John. Now, what's your 8-digit Online Banking ID?",
  "action": null
}
```

## Akool Integration Endpoints

### Create Avatar Session (Akool API)
```http
POST https://api.akool.com/v1/avatar/session/create
Authorization: Bearer t6+MMoGxvI1fgatBXIAoUmsSxRrzVi/z
X-Client-ID: P2oSphpxl0dUUuatzxarhg==

{
  "avatar_id": "default_british_assistant",
  "voice_config": {
    "voice_type": "british-male",
    "speaking_rate": 1.0,
    "pitch": 0.0
  },
  "video_config": {
    "resolution": "720p",
    "background": "banking_professional"
  },
  "session_timeout": 3600
}
```

### Start Stream (Akool API)
```http
POST https://api.akool.com/v1/avatar/stream/start
Authorization: Bearer t6+MMoGxvI1fgatBXIAoUmsSxRrzVi/z
X-Client-ID: P2oSphpxl0dUUuatzxarhg==

{
  "session_id": "avatar_session_123",
  "stream_type": "webrtc"
}
```

### Send Speech to Avatar (Akool API)
```http
POST https://api.akool.com/v1/avatar/speak
Authorization: Bearer t6+MMoGxvI1fgatBXIAoUmsSxRrzVi/z
X-Client-ID: P2oSphpxl0dUUuatzxarhg==

{
  "session_id": "avatar_session_123",
  "text": "Thanks, John. Now, what's your 8-digit Online Banking ID?",
  "voice_config": {
    "voice_type": "british-male",
    "emotion": "professional",
    "speaking_rate": 1.0
  },
  "animation_config": {
    "gesture_enabled": true,
    "lip_sync_enabled": true
  }
}
```

## Database Schema

### Users Table
```sql
CREATE TABLE users (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  olb_id VARCHAR(8) UNIQUE NOT NULL,
  phone TEXT,
  face_id TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Verification Sessions Table
```sql
CREATE TABLE verification_sessions (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR REFERENCES users(id),
  session_type TEXT NOT NULL, -- 'first_visit' | 'returning_visit'
  current_step TEXT NOT NULL, -- 'name' | 'olb_id' | 'otp' | etc.
  otp_code VARCHAR(6),
  otp_attempts INTEGER DEFAULT 0,
  otp_expires_at TIMESTAMP,
  face_confidence DECIMAL(3,2),
  is_complete BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Conversation Messages Table
```sql
CREATE TABLE conversation_messages (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id VARCHAR REFERENCES verification_sessions(id),
  sender TEXT NOT NULL, -- 'assistant' | 'user'
  message TEXT NOT NULL,
  timestamp TIMESTAMP DEFAULT NOW()
);
```

### Account Balances Table
```sql
CREATE TABLE account_balances (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR REFERENCES users(id),
  balance DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'GBP',
  updated_at TIMESTAMP DEFAULT NOW()
);
```

## Environment Variables

Required environment variables for your backend:

```bash
# Akool API Configuration
AKOOL_CLIENT_ID=P2oSphpxl0dUUuatzxarhg==
AKOOL_SECRET=t6+MMoGxvI1fgatBXIAoUmsSxRrzVi/z
AKOOL_BASE_URL=https://api.akool.com

# Database Configuration
DATABASE_URL=postgresql://username:password@host:port/database

# Application Configuration
NODE_ENV=production
PORT=5000
SESSION_SECRET=your_session_secret_here
```

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "code": "ERROR_CODE",
  "details": {}
}
```

Common error codes:
- `INVALID_OLB_ID`: OLB ID format is incorrect
- `OTP_EXPIRED`: OTP has expired
- `MAX_ATTEMPTS_EXCEEDED`: Too many failed attempts
- `FACE_MATCH_FAILED`: Face verification failed
- `SESSION_NOT_FOUND`: Invalid session ID
- `AVATAR_CONNECTION_FAILED`: Akool avatar unavailable

## Security Requirements

1. **SSL/TLS**: All endpoints must use HTTPS in production
2. **Rate Limiting**: Implement rate limiting on OTP endpoints
3. **Session Management**: Sessions expire after 1 hour
4. **Data Encryption**: Face vectors encrypted at rest
5. **GDPR Compliance**: Support data deletion requests
6. **Audit Logging**: Log all verification attempts

## Testing

Test credentials for development:
- OLB ID: `12345678`
- Expected User: John Smith
- Expected Balance: £2,847.92
- Test Phone: +447700900123

The frontend is fully implemented and ready to connect to your backend implementation using these specifications.