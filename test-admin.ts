import admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';

const firebaseAppletConfig = JSON.parse(fs.readFileSync(path.join(process.cwd(), "firebase-applet-config.json"), "utf8"));
admin.initializeApp({
  projectId: firebaseAppletConfig.projectId,
});

admin.auth().verifyIdToken("abc").then(console.log).catch(e => console.error(e.message));
