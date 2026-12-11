import {
    addDoc,
    collection,
    doc,
    getDoc,
    getDocs,
    increment,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    updateDoc,
    where,
} from 'firebase/firestore';
import { firestore } from './firebaseConfig';

export interface Post {
  id?: string;
  username: string;
  displayName: string;
  avatar: string;
  content: string;
  zone: string;
  mood: string;
  pulseScore: number;
  vibes: Record<string, number>;
  ripples: number;
  comments: any[];
  orbiting: boolean;
  showComments: boolean;
  myVibe: string;
  mediaUrl: string;
  mediaType: string;
  userId: string;
  timestamp: any;
  time?: string;
}

export interface Story {
  id?: string;
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  content: string;
  mediaUrl: string;
  mediaType: string;
  timestamp: any;
  time?: string;
}

export interface SparkConnection {
  id?: string;
  senderId: string;
  receiverId: string;
  senderName: string;
  receiverName: string;
  receiverImage?: string;
  receiverCompatibility?: number;
  status: 'sent' | 'connected' | 'rejected';
  timestamp: any;
}

// ========== POSTS / SOCIAL FUNCTIONS ==========

export const createPost = async (postData: Omit<Post, 'id' | 'timestamp'>) => {
  try {
    const docRef = await addDoc(collection(firestore, 'posts'), {
      ...postData,
      timestamp: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating post:', error);
    throw error;
  }
};

export const getPosts = async (limit: number = 50): Promise<Post[]> => {
  try {
    const q = query(
      collection(firestore, 'posts'),
      orderBy('timestamp', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      time: doc.data().timestamp?.toDate?.()?.toLocaleString() || 'now',
    } as Post));
  } catch (error) {
    console.error('Error getting posts:', error);
    return [];
  }
};

export const listenToPosts = (callback: (posts: Post[]) => void) => {
  try {
    const q = query(
      collection(firestore, 'posts'),
      orderBy('timestamp', 'desc')
    );
    const unsubscribe = onSnapshot(q, snapshot => {
      const posts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        time: doc.data().timestamp?.toDate?.()?.toLocaleString() || 'now',
      } as Post));
      callback(posts);
    });
    return unsubscribe;
  } catch (error) {
    console.error('Error listening to posts:', error);
    return () => {};
  }
};

export const listenToUserPosts = (userId: string, callback: (posts: Post[]) => void) => {
  try {
    const q = query(
      collection(firestore, 'posts'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc')
    );
    const unsubscribe = onSnapshot(q, snapshot => {
      const posts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        time: doc.data().timestamp?.toDate?.()?.toLocaleString() || 'now',
      } as Post));
      callback(posts);
    });
    return unsubscribe;
  } catch (error) {
    console.error('Error listening to user posts:', error);
    return () => {};
  }
};

export const addVibe = async (postId: string, vibe: string) => {
  try {
    const postRef = doc(firestore, 'posts', postId);
    const postSnap = await getDoc(postRef);
    if (!postSnap.exists()) return;
    // Use Firestore increment to safely update counts
    await updateDoc(postRef, {
      [`vibes.${vibe}`]: increment(1),
    });
  } catch (error) {
    console.error('Error adding vibe:', error);
  }
};

export const addComment = async (postId: string, comment: any) => {
  try {
    const postRef = doc(firestore, 'posts', postId);
    const postSnap = await getDoc(postRef);
    const currentComments = postSnap.exists() ? (postSnap.data()?.comments || []) : [];

    await updateDoc(postRef, {
      comments: [...currentComments, comment],
    });
  } catch (error) {
    console.error('Error adding comment:', error);
  }
};

// ========== SPARK CONNECTIONS ==========

export const createSparkConnection = async (connectionData: Omit<SparkConnection, 'id' | 'timestamp'>) => {
  try {
    const docRef = await addDoc(collection(firestore, 'sparkConnections'), {
      ...connectionData,
      timestamp: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating spark connection:', error);
    throw error;
  }
};

export const getSparkConnections = async (userId: string): Promise<SparkConnection[]> => {
  try {
    const q = query(
      collection(firestore, 'sparkConnections'),
      where('senderId', '==', userId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    } as SparkConnection));
  } catch (error) {
    console.error('Error getting spark connections:', error);
    return [];
  }
};

export const updateConnectionStatus = async (connectionId: string, status: 'connected' | 'rejected') => {
  try {
    const connectionRef = doc(firestore, 'sparkConnections', connectionId);
    await updateDoc(connectionRef, { status });
  } catch (error) {
    console.error('Error updating connection status:', error);
  }
};

// ========== RIPPLE (SHARE/REPOST) ==========

export const createRipple = async (originalPostId: string, rippleData: Omit<Post, 'id' | 'timestamp'>) => {
  try {
    const docRef = await addDoc(collection(firestore, 'ripples'), {
      ...rippleData,
      originalPostId,
      timestamp: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating ripple:', error);
    throw error;
  }
};

export const createStory = async (storyData: Omit<Story, 'id' | 'timestamp'>) => {
  try {
    const docRef = await addDoc(collection(firestore, 'stories'), {
      ...storyData,
      timestamp: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating story:', error);
    throw error;
  }
};

// ========== USER PROFILE UPDATES ==========

export const updateUserProfile = async (userId: string, updates: any) => {
  try {
    const userRef = doc(firestore, 'users', userId);
    await updateDoc(userRef, updates);
  } catch (error) {
    console.error('Error updating user profile:', error);
  }
};

export const getUserProfile = async (userId: string) => {
  try {
    const snapshot = await getDocs(query(collection(firestore, 'publicProfiles'), where('__name__', '==', userId)));
    return snapshot.docs[0]?.data?.();
  } catch (error) {
    console.error('Error getting user profile:', error);
    return null;
  }
};
