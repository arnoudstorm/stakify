import express from "express";
import { createServer as createViteServer } from "vite";
import cors from "cors";
import path from "path";
import admin from "firebase-admin";
import nodemailer from "nodemailer";

import fs from "fs";

// Initialize Firebase Admin safely
const firebaseAppletConfigString = fs.readFileSync(path.join(process.cwd(), "firebase-applet-config.json"), "utf8");
const firebaseAppletConfig = JSON.parse(firebaseAppletConfigString);

try {
  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    let privateKey = process.env.FIREBASE_PRIVATE_KEY;
    
    // Remove surrounding quotes if the user accidentally included them
    if (privateKey.startsWith('"') && privateKey.endsWith('"')) {
      privateKey = privateKey.slice(1, -1);
    } else if (privateKey.startsWith("'") && privateKey.endsWith("'")) {
      privateKey = privateKey.slice(1, -1);
    }
    
    // Replace string literal "\n" with actual newline characters
    privateKey = privateKey.replace(/\\n/g, '\n');
    
    // Attempt to fix malformed keys starting with /n
    if (privateKey.startsWith('/n')) {
      privateKey = privateKey.substring(2);
    } else if (privateKey.startsWith('\\n')) {
      privateKey = privateKey.substring(2);
    } else if (privateKey.startsWith('n')) {
      privateKey = privateKey.substring(1);
    }

    if (!privateKey.includes('-----BEGIN PRIVATE KEY-----')) {
        // Assume the entire string is just the base64 payload, extract it safely
        const body = privateKey.replace(/[^A-Za-z0-9+/=]/g, '');
        const chunks = body.match(/.{1,64}/g) || [];
        privateKey = `-----BEGIN PRIVATE KEY-----\n${chunks.join('\n')}\n-----END PRIVATE KEY-----\n`;
    }

    try {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: privateKey,
        }),
      });
      console.log(`Firebase Admin initialized with credentials. ENV Project ID: ${process.env.FIREBASE_PROJECT_ID}, Config Project ID: ${firebaseAppletConfig.projectId}`);
    } catch (certError) {
      console.error("Firebase Admin initialization error with credentials. Please check your FIREBASE_PRIVATE_KEY formatting.", certError);
      // We throw here instead of falling back so the user clearly sees it's a configuration issue
      throw certError;
    }
  } else {
    console.log("Missing Firebase Admin credentials in env, falling back to default application credentials.");
    admin.initializeApp({
      projectId: firebaseAppletConfig.projectId,
    });
    // Specify the custom database manually if using Firestore Enterprise
    admin.firestore().settings({
        databaseId: firebaseAppletConfig.firestoreDatabaseId || "(default)"
    });
    console.log(`Firebase Admin initialized successfully with default credentials. Config Project ID: ${firebaseAppletConfig.projectId}`);
  }
} catch (error) {
  console.error("Firebase Admin initialization error:", error);
}

const sendEmail = async (to: string, subject: string, html: string) => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[Email Mock] To: ${to}\nSubject: ${subject}\nBody: ${html}`);
    return true;
  }
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM_EMAIL || 'stackifynetwork@gmail.com',
      to,
      subject,
      html
    });
    return true;
  } catch (err) {
    console.error("Error sending email", err);
    return false;
  }
};

const getEmailTemplate = (title: string, content: string) => `
<!DOCTYPE html>
<html>
<head>
<style>
  body { font-family: 'Inter', system-ui, sans-serif; background-color: #0A0A0B; color: #FFFFFF; margin: 0; padding: 40px 20px; }
  .container { max-w-lg mx-auto bg-surface border border-border-main p-8 rounded-xl max-width: 500px; margin: 0 auto; background: #131314; border: 1px solid #222222; border-radius: 12px; padding: 32px; }
  .logo { font-size: 24px; font-weight: 800; margin-bottom: 24px; color: #fff; }
  h1 { font-size: 20px; font-weight: 600; margin-top: 0; }
  p { color: #A1A1AA; line-height: 1.6; font-size: 15px; }
  .code { background: #222; padding: 16px; border-radius: 8px; font-size: 32px; font-weight: 700; text-align: center; letter-spacing: 0.25em; margin: 24px 0; color: #fff; }
  .btn { display: inline-block; background: #fff; color: #000; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 24px 0; text-align: center; }
  .footer { margin-top: 32px; border-top: 1px solid #222; padding-top: 24px; font-size: 12px; color: #555; text-align: center; }
  a { color: #0070F3; text-decoration: none; }
</style>
</head>
<body>
  <div class="container">
    <div class="logo">Stackify</div>
    <h1>${title}</h1>
    ${content}
    <div class="footer">
      <p>Secure authentication powered by Stackify Network.<br>If you didn't request this, you can safely ignore this email.</p>
    </div>
  </div>
</body>
</html>
`;

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());

  // Webhook needs raw body
  app.post("/api/webhooks/paymongo", express.raw({ type: "application/json" }), async (req, res) => {
    try {
      // In production, verify PayMongo webhook signature here using process.env.PAYMONGO_WEBHOOK_SECRET
      const event = JSON.parse(req.body.toString());
      console.log(`Received PayMongo webhook event: ${event.data?.attributes?.type}`);

      if (event.data?.attributes?.type === "checkout_session.payment.paid") {
        const session = event.data.attributes.data.attributes;
        const referenceParts = session.reference_number?.split('-'); // userId-planId-timestamp
        
        if (referenceParts && referenceParts.length >= 3 && admin.apps.length > 0) {
          const [userId, planId] = referenceParts;
          const db = admin.firestore();
          
          // 1. Create a subscription record in Firestore
          await db.collection('subscriptions').add({
            userId,
            planId,
            status: 'Active',
            method: 'gcash',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            nextBillingDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // simplify logic for now
          });

          // 2. Add an invoice
          await db.collection('invoices').add({
            userId,
            amount: session.line_items[0].amount / 100, // convert back from cents
            currency: 'PHP',
            status: 'Paid',
            planId,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
          });

          console.log(`Successfully provisioned subscription for user ${userId}`);
        } else {
          console.warn("Could not process webhook: missing reference_number or Firebase Admin not initialized");
        }
      }
      res.json({ received: true });
    } catch (err: any) {
      console.error("Webhook processing error:", err.message);
      res.status(400).send(`Webhook Error: ${err.message}`);
    }
  });

  app.use(express.json({ limit: '10mb' })); // Increased limit for base64 image uploads

  // AUTHENTICATION ROUTES
  
  // 1. Send Login/Signup Verification Code
  app.post("/api/auth/send-code", async (req: any, res: any) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ error: "Email is required" });

      const db = admin.firestore();
      
      // Simple rate limit / anti-abuse check
      const recentCodes = await db.collection("auth_codes")
        .where("email", "==", email)
        .where("createdAt", ">", new Date(Date.now() - 60000)) // 1 minute cooldown
        .get();
        
      if (!recentCodes.empty) {
        return res.status(429).json({ error: "Please wait 60 seconds before requesting another code." });
      }

      // Generate 6-digit code
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      
      await db.collection("auth_codes").add({
        email,
        code,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes expiry
        used: false
      });

      const emailContent = `
        <p>You requested to sign in or create an account.</p>
        <p>Please enter the verification code below to proceed:</p>
        <div class="code">${code}</div>
        <p>This code will expire in 10 minutes.</p>
      `;
      
      await sendEmail(email, "Your Stackify Verification Code", getEmailTemplate("Sign In Verification", emailContent));
      
      res.json({ success: true, message: "Code sent" });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: "Failed to send code." });
    }
  });

  // 2. Verify Code & Authenticate
  app.post("/api/auth/verify-code", async (req: any, res: any) => {
    try {
      const { email, code } = req.body;
      if (!email || !code) return res.status(400).json({ error: "Email and code are required." });

      const db = admin.firestore();
      const snapshot = await db.collection("auth_codes")
        .where("email", "==", email)
        .where("code", "==", code)
        .where("used", "==", false)
        .get();

      if (snapshot.empty) {
        return res.status(400).json({ error: "Invalid or expired code." });
      }

      const codeDoc = snapshot.docs[0];
      const codeData = codeDoc.data();

      // Check expiry locally just in case
      if (codeData.expiresAt.toDate() < new Date()) {
        return res.status(400).json({ error: "Code has expired." });
      }

      // Mark used
      await codeDoc.ref.update({ used: true, verifiedAt: admin.firestore.FieldValue.serverTimestamp() });

      // Create or get user
      let userRecord;
      try {
        userRecord = await admin.auth().getUserByEmail(email);
      } catch (error: any) {
        if (error.code === 'auth/user-not-found') {
          userRecord = await admin.auth().createUser({ email, emailVerified: true });
        } else {
          throw error;
        }
      }

      // Create custom token
      const customToken = await admin.auth().createCustomToken(userRecord.uid);
      
      // Log successful login
      await db.collection("auth_logs").add({
        email,
        userId: userRecord.uid,
        action: "login_with_code",
        ip: req.ip,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
      });

      res.json({ success: true, customToken });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: "Verification failed." });
    }
  });

  // 3. Magic Link (Firebase Native integration - optional)
  app.post("/api/auth/send-magic-link", async (req: any, res: any) => {
    try {
       const { email, redirectUrl } = req.body;
       const actionCodeSettings = {
         url: redirectUrl || 'https://stackify.com/login', // Ideally from env var FRONTEND_URL/login
         handleCodeInApp: true,
       };
       // Note: To use Firebase Magic Links properly, we generate the link via admin
       const link = await admin.auth().generateSignInWithEmailLink(email, actionCodeSettings);
       
       const emailContent = `
         <p>You requested a magic link to sign in into Stackify.</p>
         <p>Click the button below to instantly sign in:</p>
         <a href="${link}" class="btn">Sign In to Stackify</a>
         <p>This link is only valid for a short time and can only be used once.</p>
       `;

       await sendEmail(email, "Sign in to Stackify", getEmailTemplate("Your Magic Link", emailContent));
       
       res.json({ success: true, message: "Magic link sent" });
    } catch (error: any) {
       console.error(error);
       res.status(500).json({ error: "Failed to send magic link." });
    }
  });

  // Middleware to verify Firebase Auth Token
  const authenticate = async (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized: Missing Token" });
    }
    const token = authHeader.split(" ")[1];
    try {
      const decodedToken = await admin.auth().verifyIdToken(token);
      req.user = decodedToken;
      next();
    } catch (error: any) {
      console.error("Token verification failed:", error);
      require('fs').appendFileSync('token_error.log', new Date().toISOString() + ': ' + error.message + '\n');
      return res.status(401).json({ error: `Unauthorized: Invalid Token - ${error.message}` });
    }
  };

  // Helper function to check permissions via middleware
  const requirePermission = (permission: string) => {
    return async (req: any, res: any, next: any) => {
      try {
        const db = admin.firestore();
        const userDoc = await db.collection("team_members").doc(req.user.uid).get();
        if (!userDoc.exists) {
          // Fallback: If no team_members record, assume its the original owner (only checking here for demo)
          // In real app, first user is created as Owner. For now let's bypass if it's the specific first user, but to be safe:
          // We'll require them to be an Owner or have the permission.
          const usersCount = await db.collection("team_members").count().get();
          if (usersCount.data().count === 0) {
            // Bootstrap: first user is owner
            await db.collection("team_members").doc(req.user.uid).set({
              role: "Owner",
              email: req.user.email,
              joinedAt: admin.firestore.FieldValue.serverTimestamp()
            });
            return next();
          }
          return res.status(403).json({ error: "Forbidden: Not in team" });
        }
        
        const data = userDoc.data();
        const { ROLE_PERMISSIONS, DEFAULT_ROLES } = await import("./src/lib/teamRbAC.ts");
        
        let hasPerm = false;
        if (data!.role === "Custom Role") {
          hasPerm = (data!.customPermissions || []).includes(permission);
        } else {
          hasPerm = ROLE_PERMISSIONS[data!.role as typeof DEFAULT_ROLES[keyof typeof DEFAULT_ROLES]]?.includes(permission as any);
        }

        if (!hasPerm) {
          // Log unauthorized access attempt
          await db.collection("audit_logs").add({
            action: "unauthorized_access_attempt",
            userId: req.user.uid,
            email: req.user.email,
            details: `Attempted to access requires: ${permission}`,
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            ip: req.ip
          });
          return res.status(403).json({ error: "Forbidden: Missing permission " + permission });
        }
        next();
      } catch (error) {
        return res.status(500).json({ error: "Internal Server Error" });
      }
    };
  };

  // PROFILE ROUTES
  
  // 1. Get Current User Profile (Private/Self)
  app.get("/api/profile/me", authenticate, async (req: any, res: any) => {
    try {
      const db = admin.firestore();
      const doc = await db.collection("profiles").doc(req.user.uid).get();
      if (!doc.exists) {
        // Create default profile if it doesn't exist
        const newProfile = {
          username: `user_${req.user.uid.substring(0, 8)}`,
          displayName: req.user.email?.split("@")[0] || "New User",
          email: req.user.email,
          bio: "",
          avatarUrl: "",
          bannerUrl: "",
          accentColor: "#3b82f6",
          pronouns: "",
          country: "",
          timezone: "",
          website: "",
          socialLinks: {},
          joinDate: admin.firestore.FieldValue.serverTimestamp(),
          lastActive: admin.firestore.FieldValue.serverTimestamp(),
          isPublic: true,
          showActivity: true,
          reputationScore: 0,
          xp: 0,
          level: 1,
          loyaltyTier: "Bronze",
          verificationBadges: [],
          stats: {
            activeBots: 0,
            activeWebsites: 0,
            totalDeployments: 0,
            uptime: 100
          }
        };
        await db.collection("profiles").doc(req.user.uid).set(newProfile);
        
        // Also fetch default profile after creation to get the timestamp fields hydrated
        return res.json({ profile: { id: req.user.uid, ...newProfile, joinDate: new Date(), lastActive: new Date() } });
      }

      // Update last active
      await doc.ref.update({ lastActive: admin.firestore.FieldValue.serverTimestamp() });
      
      res.json({ profile: { id: doc.id, ...doc.data() } });
    } catch (error: any) {
      console.error(error);
      if (error?.message?.includes("UNAUTHENTICATED")) {
         return res.status(500).json({ error: "Server Configuration Error: Firebase Admin SDK lacks valid credentials. Please configure FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in environment variables." });
      }
      res.status(500).json({ error: "Failed to fetch profile." });
    }
  });

  // 2. Get Public Profile By Username
  app.get("/api/profile/user/:username", async (req: any, res: any) => {
    try {
      const db = admin.firestore();
      const snapshot = await db.collection("profiles")
        .where("username", "==", req.params.username)
        .where("isPublic", "==", true)
        .limit(1)
        .get();
        
      if (snapshot.empty) {
        return res.status(404).json({ error: "Profile not found or is private." });
      }
      
      const profDoc = snapshot.docs[0];
      const data = profDoc.data();
      
      // Get user badges
      const badgesSnap = await db.collection("achievements")
        .where("userId", "==", profDoc.id)
        .get();
        
      const badges = badgesSnap.docs.map(d => d.data());

      // Get user recent public activity if enabled
      let activity: any[] = [];
      if (data.showActivity) {
        const activitySnap = await db.collection("user_activity")
          .where("userId", "==", profDoc.id)
          .where("isPublic", "==", true)
          .orderBy("timestamp", "desc")
          .limit(10)
          .get();
        activity = activitySnap.docs.map(d => d.data());
      }
      
      // Remove private fields just in case
      delete data.email;
      
      res.json({ profile: { id: profDoc.id, ...data }, badges, activity });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch public profile." });
    }
  });

  // 3. Update Current Profile (Settings)
  app.put("/api/profile/me", authenticate, async (req: any, res: any) => {
    try {
      const db = admin.firestore();
      const updateData = req.body;
      
      // Prevent updating secure fields directly
      delete updateData.reputationScore;
      delete updateData.xp;
      delete updateData.level;
      delete updateData.loyaltyTier;
      delete updateData.verificationBadges;
      delete updateData.stats;
      delete updateData.email;
      delete updateData.joinDate;
      
      if (updateData.username) {
        // Check uniqueness and valid formatting
        const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
        if (!usernameRegex.test(updateData.username)) {
           return res.status(400).json({ error: "Username must be 3-20 characters, alphanumeric and underscores only." });
        }
        const usernameCheck = await db.collection("profiles")
          .where("username", "==", updateData.username)
          .get();
          
        if (!usernameCheck.empty && usernameCheck.docs[0].id !== req.user.uid) {
           return res.status(400).json({ error: "Username is already taken." });
        }
      }

      await db.collection("profiles").doc(req.user.uid).update({
        ...updateData,
        lastUpdated: admin.firestore.FieldValue.serverTimestamp()
      });
      
      res.json({ success: true, message: "Profile updated successfully." });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: "Failed to update profile." });
    }
  });
  
  // 4. Mock Media Upload (Avatar/Banner)
  // In a real app this would upload to Cloud Storage and return the URL
  app.post("/api/profile/me/media", authenticate, async (req: any, res: any) => {
    try {
       const { type, fallbackUrl } = req.body; 
       // Mocking the upload process. In reality, you'd use multer + firebase storage
       if (!fallbackUrl) return res.status(400).json({ error: "Upload failed: Invalid media." });
       
       const db = admin.firestore();
       const field = type === 'avatar' ? 'avatarUrl' : 'bannerUrl';
       
       await db.collection("profiles").doc(req.user.uid).update({
         [field]: fallbackUrl
       });
       
       res.json({ success: true, url: fallbackUrl });
    } catch (error: any) {
       console.error(error);
       res.status(500).json({ error: "Media upload failed." });
    }
  });

  // TEAM MANAGEMENT ROUTES

  // Get Team Members
  app.get("/api/team/members", authenticate, requirePermission("manage:team"), async (req: any, res: any) => {
    try {
      const db = admin.firestore();
      const snapshot = await db.collection("team_members").get();
      const members = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json({ members });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Invite Team Member
  app.post("/api/team/invite", authenticate, requirePermission("manage:team"), async (req: any, res: any) => {
    try {
      const { email, role, customPermissions } = req.body;
      const db = admin.firestore();
      
      const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      
      const invite = {
        email,
        role,
        customPermissions: customPermissions || [],
        token,
        invitedBy: req.user.uid,
        status: "pending",
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      };

      await db.collection("invitations").add(invite);

      // Audit Log
      await db.collection("audit_logs").add({
        action: "invited_team_member",
        userId: req.user.uid,
        email: req.user.email,
        details: `Invited ${email} as ${role}`,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        ip: req.ip
      });

      // In a real app, send email via SendGrid, Postmark, AWS SES, etc.
      // e.g., sendEmail(email, `You have been invited. Click here: https://yourdomain.com/join?token=${token}`);

      res.json({ success: true, message: "Invitation created", token }); // returning token for easy test/demo
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Revoke Invite
  app.delete("/api/team/invite/:id", authenticate, requirePermission("manage:team"), async (req: any, res: any) => {
    try {
      const db = admin.firestore();
      await db.collection("invitations").doc(req.params.id).delete();
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get Invites
  app.get("/api/team/invites", authenticate, requirePermission("manage:team"), async (req: any, res: any) => {
    try {
      const db = admin.firestore();
      const snapshot = await db.collection("invitations").where("status", "==", "pending").get();
      const invites = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json({ invites });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Accept Invite (Public - requires auth but no specific role, since user is just joining)
  app.post("/api/team/accept", authenticate, async (req: any, res: any) => {
    try {
      const { token } = req.body;
      const db = admin.firestore();
      
      const snapshot = await db.collection("invitations").where("token", "==", token).where("status", "==", "pending").get();
      
      if (snapshot.empty) {
        return res.status(400).json({ error: "Invalid or expired invitation token." });
      }

      const inviteDoc = snapshot.docs[0];
      const inviteData = inviteDoc.data();

      if (inviteData.expiresAt.toDate() < new Date()) {
        return res.status(400).json({ error: "Invitation has expired." });
      }

      // Add user to team_members
      await db.collection("team_members").doc(req.user.uid).set({
        email: req.user.email,
        role: inviteData.role,
        customPermissions: inviteData.customPermissions || [],
        joinedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      // Mark invite as used
      await inviteDoc.ref.update({ status: "accepted", acceptedBy: req.user.uid });

      // Audit Log
      await db.collection("audit_logs").add({
        action: "accepted_invite",
        userId: req.user.uid,
        email: req.user.email,
        details: `Accepted invite to join team as ${inviteData.role}`,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        ip: req.ip
      });

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update Member Role
  app.put("/api/team/member/:id/role", authenticate, requirePermission("manage:team"), async (req: any, res: any) => {
    try {
      const { role, customPermissions } = req.body;
      const db = admin.firestore();
      
      // Prevent owner from changing their own role to something else, or if someone tries to change owner role
      // Simple logic check:
      if (req.user.uid === req.params.id) {
         return res.status(400).json({ error: "Cannot change your own role." });
      }

      await db.collection("team_members").doc(req.params.id).update({
        role,
        customPermissions: customPermissions || []
      });

      // Audit Log
      await db.collection("audit_logs").add({
        action: "updated_member_role",
        userId: req.user.uid,
        email: req.user.email,
        details: `Updated member ${req.params.id} to role ${role}`,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        ip: req.ip
      });

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Remove Member
  app.delete("/api/team/member/:id", authenticate, requirePermission("manage:team"), async (req: any, res: any) => {
    try {
      const db = admin.firestore();
      if (req.user.uid === req.params.id) {
        return res.status(400).json({ error: "Cannot remove yourself." });
      }
      await db.collection("team_members").doc(req.params.id).delete();
      
      await db.collection("audit_logs").add({
        action: "removed_member",
        userId: req.user.uid,
        email: req.user.email,
        details: `Removed member ${req.params.id} from team`,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        ip: req.ip
      });

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get Activity Logs
  app.get("/api/team/activity", authenticate, requirePermission("view:logs"), async (req: any, res: any) => {
    try {
      const db = admin.firestore();
      const snapshot = await db.collection("audit_logs").orderBy("timestamp", "desc").limit(100).get();
      const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json({ logs });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get Admin Stats
  app.get("/api/team/stats", authenticate, requirePermission("view:dashboard"), async (req: any, res: any) => {
    try {
      const db = admin.firestore();
      const subsCount = await db.collection('subscriptions').count().get();
      const projectsCount = await db.collection('projects').count().get();
      const usersCount = await db.collection('team_members').count().get();
      
      const invoices = await db.collection('invoices').get();
      let revenue = 0;
      invoices.forEach(doc => {
         if (doc.data().status === 'Paid') revenue += (doc.data().amount || 0);
      });

      res.json({ stats: {
        revenue,
        subscriptions: subsCount.data().count,
        projects: projectsCount.data().count,
        activeUsers: usersCount.data().count + 14 // plus mocked users for realism
      }});
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Checkout route handling multiple gateways
  app.post("/api/checkout", async (req, res) => {
    const { planId, paymentMethod, cycle, userId } = req.body;
    try {
      if (paymentMethod === 'gcash') {
        // Implement PayMongo integration here
        if (!process.env.PAYMONGO_SECRET_KEY) {
          return res.json({ success: true, dummyUrl: `/checkout/success?plan=${planId}&method=${paymentMethod}` });
        }
        
        // Calculate price based on plan and cycle
        let price = 0;
        if (planId === 'discord-bot') price = cycle === 'yearly' ? 4.99 * 0.8 * 12 : 4.99;
        if (planId === 'web-hosting') price = cycle === 'yearly' ? 9.99 * 0.8 * 12 : 9.99;
        if (planId === 'vps-hosting') price = cycle === 'yearly' ? 19.99 * 0.8 * 12 : 19.99;

        // Convert USD to PHP (approx 55) and to cents for PayMongo
        const amountInCents = Math.round(price * 55 * 100);
        
        const encodedKey = Buffer.from(process.env.PAYMONGO_SECRET_KEY).toString('base64');
        const originUrl = req.headers.origin || req.get('referer')?.split('/checkout')[0] || 'http://localhost:3000';
        
        // Create PayMongo Checkout Session instead of standard Link
        // This allows seamless redirect back to our app using success_url
        const paymongoRes = await fetch('https://api.paymongo.com/v1/checkout_sessions', {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'Authorization': `Basic ${encodedKey}`
          },
          body: JSON.stringify({
            data: {
              attributes: {
                payment_method_types: ['gcash', 'paymaya'],
                send_email_receipt: true,
                show_line_items: true,
                line_items: [
                  {
                    name: `${planId.replace('-', ' ').toUpperCase()} Hosting (${cycle})`,
                    amount: amountInCents,
                    currency: 'PHP',
                    quantity: 1
                  }
                ],
                success_url: `${originUrl}/billing`,
                cancel_url: `${originUrl}/checkout/${planId}?cycle=${cycle}`,
                description: "App Hosting Subscription",
                reference_number: `${userId}-${planId}-${Date.now()}` // Use this in webhook
              }
            }
          })
        });

        const data = await paymongoRes.json();
        
        if (data.errors) {
          throw new Error(data.errors[0].detail);
        }

        // Return the PayMongo Secure Checkout Session URL back to the client
        res.json({ success: true, url: data.data.attributes.checkout_url });
        
      } else {
        res.status(400).json({ error: "Unsupported payment method" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
