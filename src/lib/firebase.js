import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  getFirestore,
  collection,
  addDoc,
  query,
  orderBy,
  getDocs,
  serverTimestamp,
  doc,
  setDoc,
  updateDoc,
  getDoc,
  limit
} from "firebase/firestore";
import { v4 as uuidv4 } from 'uuid';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCriIVQpZD09faMmEF49o4rqI0Y3lFydpE",
  authDomain: "cerena-5d1d6.firebaseapp.com",
  projectId: "cerena-5d1d6",
  storageBucket: "cerena-5d1d6.firebasestorage.app",
  messagingSenderId: "30755830450",
  appId: "1:30755830450:web:d2a8928d8f1632148927ab",
  measurementId: "G-1FSZPL97S7"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

// -----------------------------------------------------------------------------
// EXISTING CHAT FUNCTIONS
// -----------------------------------------------------------------------------

export const createNewChatSession = async (userId, firstMessage) => {
  if (!userId) {
    console.warn("createNewChatSession: userId is missing.");
    return null;
  }
  try {
    const uniqueCode = uuidv4().split('-')[0];
    const customChatId = `c_${uniqueCode}`;
    const chatDocRef = doc(db, "users", userId, "chats", customChatId);

    await setDoc(chatDocRef, {
      title: firstMessage.substring(0, 40) + (firstMessage.length > 40 ? '...' : ''),
      createdAt: serverTimestamp(),
      userId: userId
    });

    console.log(`New chat session created for user ${userId} with ID: ${customChatId}`);
    return customChatId;
  } catch (error) {
    console.error("Error creating new chat session:", error);
    return null;
  }
}

export const saveChatMessage = async (userId, chatId, message) => {
  if (!userId || !chatId || !message) {
    console.warn("saveChatMessage: Missing userId, chatId, or message data.");
    return;
  }
  try {
    const messagesCollectionRef = collection(db, "users", userId, "chats", chatId, "messages");
    await addDoc(messagesCollectionRef, {
      ...message,
      timestamp: serverTimestamp()
    });
    console.log(`Message saved to chat ${chatId} for user ${userId}.`);
  } catch (error) {
    console.error("Error saving chat message: ", error);
  }
};

export const getChatHistory = async (userId, chatId) => {
  if (!userId || !chatId) {
    console.warn("getChatHistory: Missing userId or chatId.");
    return [];
  }
  try {
    const messagesCollectionRef = collection(db, "users", userId, "chats", chatId, "messages");
    const q = query(messagesCollectionRef, orderBy("timestamp", "asc"));
    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        sender: data.sender,
        content: data.content,
        timestamp: data.timestamp?.toDate() || new Date()
      };
    });
  } catch (error) {
    console.error("Error getting chat history: ", error);
    return [];
  }
};

export const getChatSessions = async (userId) => {
  if (!userId) {
    console.warn("getChatSessions: userId is missing.");
    return [];
  }
  try {
    const chatsCollectionRef = collection(db, "users", userId, "chats");
    const q = query(chatsCollectionRef, orderBy("createdAt", "desc"), limit(25));
    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      title: doc.data().title || 'Untitled Chat',
    }));
  } catch (error) {
    console.error("Error getting chat sessions:", error);
    return [];
  }
};

// -----------------------------------------------------------------------------
// NEW FUNCTIONS FOR PROFILE DATA MANAGEMENT
// -----------------------------------------------------------------------------

/**
 * Updates specific fields in a user's main profile document.
 * Creates the document if it doesn't exist (AuthContext's handleUserDoc also does this on first login).
 * @param userId The UID of the user.
 * @param data An object containing the fields to update (e.g., { studyStreak: 5, totalSessions: 10 }).
 */
export const updateUserProfile = async (userId, data) => {
  if (!userId || !data) {
    console.warn("Attempted to update user profile with missing userId or data.");
    return;
  }
  try {
    const userDocRef = doc(db, "users", userId);
    // setDoc with { merge: true } updates fields without overwriting the entire document
    await setDoc(userDocRef, data, { merge: true });
    console.log(`User profile for ${userId} updated successfully.`);
  } catch (error) {
    console.error("Error updating user profile:", error);
  }
};

/**
 * Saves a new quiz result for a user.
 * @param userId The UID of the user.
 * @param quizResult Data about the completed quiz (score, subject, difficulty, etc.).
 */
export const saveQuizResult = async (userId, quizResult) => {
  if (!userId || !quizResult) {
    console.warn("Attempted to save quiz result with missing userId or quizResult data.");
    return null;
  }
  try {
    const quizResultsCollectionRef = collection(db, "users", userId, "quizResults");
    const docRef = await addDoc(quizResultsCollectionRef, {
      ...quizResult,
      timestamp: serverTimestamp(),
    });
    console.log(`Quiz result for ${userId} saved with ID: ${docRef.id}`);
    return docRef.id;
  } catch (error) {
    console.error("Error saving quiz result:", error);
    return null;
  }
};

/**
 * Fetches recent quiz results for a user.
 * @param userId The UID of the user.
 * @param limitCount The maximum number of results to fetch (default: 5).
 */
export const getRecentQuizResults = async (userId, limitCount = 5) => {
  if (!userId) {
    console.warn("getRecentQuizResults: userId is missing.");
    return [];
  }
  try {
    const quizResultsCollectionRef = collection(db, "users", userId, "quizResults");
    const q = query(quizResultsCollectionRef, orderBy("timestamp", "desc"), limit(limitCount));
    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        score: data.score,
        totalQuestions: data.totalQuestions,
        subject: data.subject,
        difficulty: data.difficulty,
        timeTakenSeconds: data.timeTakenSeconds,
        timestamp: data.timestamp?.toDate() || new Date()
      };
    });
  } catch (error) {
    console.error("Error getting recent quiz results:", error);
    return [];
  }
};

/**
 * Fetches aggregated usage statistics for a user.
 * Assumes a single 'usageSummary' document within the user's root.
 * @param userId The UID of the user.
 */
export const getUsageSummary = async (userId) => {
  if (!userId) {
    console.warn("getUsageSummary: userId is missing.");
    return null;
  }
  try {
    const usageDocRef = doc(db, "users", userId, "usageSummary");
    const docSnap = await getDoc(usageDocRef);

    if (docSnap.exists()) {
      return docSnap.data();
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching usage summary:", error);
    return null;
  }
};

/**
 * Updates aggregated usage statistics for a user.
 * Creates the document if it doesn't exist.
 * @param userId The UID of the user.
 * @param data An object containing usage fields to update (e.g., { todayUsedMinutes: 60 }).
 */
export const updateUsageSummary = async (userId, data) => {
  if (!userId || !data) {
    console.warn("Attempted to update usage summary with missing userId or data.");
    return;
  }
  try {
    const usageDocRef = doc(db, "users", userId, "usageSummary");
    await setDoc(usageDocRef, data, { merge: true });
    console.log(`Usage summary for ${userId} updated successfully.`);
  } catch (error) {
    console.error("Error updating usage summary:", error);
  }
};

// Export Firebase app, auth, and db instances
export { app, auth, db };