import { useRouter } from 'expo-router';
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    increment,
    limit,
    orderBy,
    query,
    serverTimestamp,
    setDoc,
    updateDoc,
    where
} from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';
import {
    addComment,
    addVibe,
    createPost,
    createRipple,
    createStory,
    listenToPosts,
    Post,
} from '../firebaseServices';
import { pickImage, uploadToCloudinary } from '../imageUpload';

// ─── Constants ────────────────────────────────────────────────────────────────

const VIBE_REACTIONS = [
  { emoji: '🔥', label: 'Fire', color: '#FF4458' },
  { emoji: '💫', label: 'Vibe', color: '#FF8C00' },
  { emoji: '🎯', label: 'Goals', color: '#1877F2' },
  { emoji: '💪', label: 'Strong', color: '#00cc44' },
  { emoji: '🌟', label: 'Star', color: '#FFD700' },
  { emoji: '😍', label: 'Love', color: '#FF4458' },
];

const FEATURE_CARDS = [
  { id: 'presence', title: 'Presence Rooms', subtitle: 'Silent social rooms for vibes and focus', emoji: '✨', color: '#8B5CF6', badge: 'Live', action: 'Join' },
  { id: 'mood', title: 'Mood Matching', subtitle: 'Find people by mood energy', emoji: '🎭', color: '#F97316', badge: 'Match', action: 'Match' },
  { id: 'viberooms', title: 'Vibe Rooms', subtitle: 'Jump into themed live rooms', emoji: '🎧', color: '#0EA5E9', badge: 'Rooms', action: 'Join' },
  { id: 'chemistry', title: 'Chemistry Pulse', subtitle: 'Match on soul and style', emoji: '🧪', color: '#EC4899', badge: 'Spark', action: 'Spark' },
  { id: 'personalities', title: 'Identity Play', subtitle: 'Try temporary personas', emoji: '🦸', color: '#22C55E', badge: 'Play', action: 'Play' },
  { id: 'voice', title: 'Voice Notes', subtitle: 'Send emotive audio snaps', emoji: '🎙️', color: '#F43F5E', badge: 'Talk', action: 'Record' },
];

const ALL_ZONES = [
  { id: 'nairobi-tech', name: 'Nairobi Tech', emoji: '💻' },
  { id: 'food-lifestyle', name: 'Food & Lifestyle', emoji: '🍽️' },
  { id: 'fitness-kenya', name: 'Fitness Kenya', emoji: '💪' },
  { id: 'music-254', name: 'Music 254', emoji: '🎵' },
  { id: 'photography-ke', name: 'Photography Ke', emoji: '📸' },
  { id: 'nairobi-nightlife', name: 'Nairobi Nightlife', emoji: '🌙' },
  { id: 'campus-life', name: 'Campus Life', emoji: '🎓' },
  { id: 'business-kenya', name: 'Business Kenya', emoji: '💼' },
  { id: 'art-culture', name: 'Art & Culture', emoji: '🎨' },
  { id: 'sports-254', name: 'Sports 254', emoji: '⚽' },
];

const POST_ZONES = [
  'Life Moments', 'Milestones', 'Fitness', 'Food & Lifestyle',
  'Tech', 'Music', 'Travel',
];

const MARKET_CATEGORIES = [
  { emoji: '👗', label: 'Fashion', id: 'fashion' },
  { emoji: '📱', label: 'Electronics', id: 'electronics' },
  { emoji: '🏠', label: 'Home', id: 'home' },
  { emoji: '🎵', label: 'Music & Arts', id: 'music' },
  { emoji: '🚗', label: 'Vehicles', id: 'vehicles' },
];

const MOOD_COLORS: Record<string, string> = {
  red: '#FFF0F0', blue: '#F0F8FF', yellow: '#FFFBF0', green: '#F0FFF4',
};
const MOOD_ACCENTS: Record<string, string> = {
  red: '#FF4458', blue: '#1877F2', yellow: '#FF8C00', green: '#00cc44',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getTotalVibes = (vibes: Record<string, number> = {}) =>
  Object.values(vibes).reduce((a, b) => a + b, 0);

const getTopVibes = (vibes: Record<string, number> = {}) =>
  Object.entries(vibes)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
    .map(([e]) => e)
    .join('');

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Social() {
  const router = useRouter();
  const user = auth.currentUser;

  // ── State ──────────────────────────────────────────────────────────────────

  // Feed
  const [feed, setFeed] = useState<any[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('PULSE');

  // Post creation
  const [showPostBox, setShowPostBox] = useState(false);
  const [newPost, setNewPost] = useState('');
  const [selectedMood, setSelectedMood] = useState('blue');
  const [selectedZone, setSelectedZone] = useState('Life Moments');
  const [selectedMedia, setSelectedMedia] = useState<any>(null);
  const [mediaUploading, setMediaUploading] = useState(false);
  const [posting, setPosting] = useState(false);

  // Comments / vibes / ripples
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [showVibePanel, setShowVibePanel] = useState('');

  // Stories
  const [stories, setStories] = useState<any[]>([]);
  const [activeStory, setActiveStory] = useState<any>(null);
  const [showStoryBox, setShowStoryBox] = useState(false);
  const [storyText, setStoryText] = useState('');
  const [storyMedia, setStoryMedia] = useState<any>(null);
  const [storyPosting, setStoryPosting] = useState(false);

  // Post detail modal
  const [selectedPost, setSelectedPost] = useState<any>(null);

  // Zones
  const [joinedZones, setJoinedZones] = useState<string[]>([]);
  const [activeZoneId, setActiveZoneId] = useState<string | null>(null);
  const [zonePosts, setZonePosts] = useState<any[]>([]);
  const [zoneLoading, setZoneLoading] = useState(false);

  // Market
  const [marketListings, setMarketListings] = useState<any[]>([]);
  const [marketCategory, setMarketCategory] = useState<string | null>(null);
  const [marketLoading, setMarketLoading] = useState(false);
  const [showListingBox, setShowListingBox] = useState(false);
  const [listingTitle, setListingTitle] = useState('');
  const [listingPrice, setListingPrice] = useState('');
  const [listingDesc, setListingDesc] = useState('');
  const [listingCat, setListingCat] = useState('fashion');
  const [listingMedia, setListingMedia] = useState<any>(null);
  const [listingPosting, setListingPosting] = useState(false);

  // Explore / Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ users: any[]; posts: any[] }>({ users: [], posts: [] });
  const [searching, setSearching] = useState(false);
  const [trendingTags, setTrendingTags] = useState<{ tag: string; count: number }[]>([]);
  const [suggestedUsers, setSuggestedUsers] = useState<any[]>([]);

  // Orbit map: userId -> boolean
  const [orbitMap, setOrbitMap] = useState<Record<string, boolean>>({});

  // Notifications
  const [notifCount, setNotifCount] = useState(0);

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  useEffect(() => {
    const unsub = listenToPosts((posts) => {
      setFeed(posts);
      setFeedLoading(false);
    });

    return unsub;
  }, []);

  // ── Firebase Fetchers ──────────────────────────────────────────────────────

  const fetchOrbitMap = useCallback(async () => {
    if (!user) return;
    try {
      const snap = await getDocs(
        query(collection(firestore, 'orbits'), where('followerId', '==', user.uid))
      );
      const map: Record<string, boolean> = {};
      snap.docs.forEach(d => { map[d.data().followingId] = true; });
      setOrbitMap(map);
    } catch (e) { console.error('fetchOrbitMap:', e); }
  }, [user]);

  const fetchJoinedZones = useCallback(async () => {
    if (!user) return;
    try {
      const snap = await getDocs(
        query(collection(firestore, 'zoneMembers'), where('userId', '==', user.uid))
      );
      setJoinedZones(snap.docs.map(d => d.data().zoneId));
    } catch (e) { console.error('fetchJoinedZones:', e); }
  }, [user]);

  // ── Spark 24hr expiry: filter out sparks older than 24 hours ──────────────
  const fetchStories = useCallback(async () => {
    try {
      const snap = await getDocs(
        query(
          collection(firestore, 'stories'),
          orderBy('timestamp', 'desc'),
          limit(20)
        )
      );
      const now = Date.now();
      const twentyFourHours = 24 * 60 * 60 * 1000;
      const validStories = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((s: any) => {
          const ts = s.timestamp?.toMillis?.() || s.timestamp?.seconds * 1000 || 0;
          return now - ts < twentyFourHours;
        });
      setStories(validStories);
    } catch (e) { console.error('fetchStories:', e); }
  }, []);

  const fetchSuggestedUsers = useCallback(async () => {
    if (!user) return;
    try {
      const snap = await getDocs(query(collection(firestore, 'users'), limit(10)));
      setSuggestedUsers(
        snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter((u: any) => u.id !== user.uid)
      );
    } catch (e) { console.error('fetchSuggestedUsers:', e); }
  }, [user]);

  const fetchTrendingTags = useCallback(async () => {
    try {
      const snap = await getDocs(
        query(collection(firestore, 'hashtags'), orderBy('count', 'desc'), limit(5))
      );
      if (snap.docs.length > 0) {
        setTrendingTags(snap.docs.map(d => ({ tag: d.id, count: d.data().count })));
      } else {
        setTrendingTags([
          { tag: '#NairobiSunsets', count: 842 },
          { tag: '#KenyanBuilders', count: 631 },
          { tag: '#Pivvo254', count: 519 },
          { tag: '#AfricanTech', count: 407 },
          { tag: '#NairobiEats', count: 388 },
        ]);
      }
    } catch {
      setTrendingTags([
        { tag: '#NairobiSunsets', count: 842 },
        { tag: '#KenyanBuilders', count: 631 },
        { tag: '#Pivvo254', count: 519 },
        { tag: '#AfricanTech', count: 407 },
        { tag: '#NairobiEats', count: 388 },
      ]);
    }
  }, []);

  const fetchNotifCount = useCallback(async () => {
    if (!user) return;
    try {
      const snap = await getDocs(
        query(
          collection(firestore, 'notifications'),
          where('recipientId', '==', user.uid),
          where('read', '==', false)
        )
      );
      setNotifCount(snap.size);
    } catch (e) { console.error('fetchNotifCount:', e); }
  }, [user]);

  const fetchMarketListings = useCallback(async (category: string | null) => {
    setMarketLoading(true);
    try {
      const q = category
        ? query(collection(firestore, 'marketListings'), where('category', '==', category), orderBy('timestamp', 'desc'), limit(30))
        : query(collection(firestore, 'marketListings'), orderBy('timestamp', 'desc'), limit(30));
      const snap = await getDocs(q);
      setMarketListings(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error('fetchMarketListings:', e); }
    finally { setMarketLoading(false); }
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchJoinedZones();
    fetchStories();
    fetchSuggestedUsers();
    fetchTrendingTags();
    fetchNotifCount();
    fetchMarketListings(null);
    fetchOrbitMap();
  }, [user, user?.uid, fetchJoinedZones, fetchStories, fetchSuggestedUsers, fetchTrendingTags, fetchNotifCount, fetchMarketListings, fetchOrbitMap]);

  // ── Notifications ──────────────────────────────────────────────────────────

  const sendNotification = async (recipientId: string, type: string, message: string) => {
    if (!user || recipientId === user.uid) return;
    try {
      await addDoc(collection(firestore, 'notifications'), {
        recipientId,
        senderId: user.uid,
        senderName: user.displayName || 'Someone',
        type,
        message,
        read: false,
        timestamp: serverTimestamp(),
      });
    } catch (e) { console.error('sendNotification:', e); }
  };

  const handleOpenNotifications = async () => {
    if (!user) return;
    try {
      const snap = await getDocs(collection(firestore, 'notifications'));
      const myNotifs = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((n: any) => n.recipientId === user.uid)
        .sort((a: any, b: any) => b.timestamp?.seconds - a.timestamp?.seconds)
        .slice(0, 5);

      const message = myNotifs.length === 0
        ? 'No notifications yet!'
        : myNotifs.map((n: any) => `• ${n.message}`).join('\n\n');

      if (typeof window !== 'undefined' && window.alert) {
        window.alert('🔔 Notifications\n\n' + message);
      } else {
        Alert.alert('🔔 Notifications', message);
      }
    } catch (e) {
      console.error('notifications error:', e);
      if (typeof window !== 'undefined' && window.alert) {
        window.alert('🔔 Notifications\n\nNo notifications yet!');
      } else {
        Alert.alert('🔔 Notifications', 'No notifications yet!');
      }
    }
  };

  // ── Orbit / Follow ─────────────────────────────────────────────────────────

  const handleOrbit = async (targetUserId: string, targetName: string) => {
    if (!user) { Alert.alert('Sign In Required', 'You need to be signed in to orbit someone!'); return; }
    if (targetUserId === user.uid) { Alert.alert('Hey!', 'You can\'t orbit yourself 😄'); return; }

    const orbitId = `${user.uid}_${targetUserId}`;
    const orbitRef = doc(firestore, 'orbits', orbitId);
    const isOrbiting = orbitMap[targetUserId];

    try {
      if (isOrbiting) {
        await deleteDoc(orbitRef);
        setOrbitMap(prev => { const n = { ...prev }; delete n[targetUserId]; return n; });
        setFeed(prev => prev.map(p => p.userId === targetUserId ? { ...p, orbiting: false } : p));
      } else {
        await setDoc(orbitRef, {
          followerId: user.uid,
          followerName: user.displayName || 'You',
          followingId: targetUserId,
          followingName: targetName,
          timestamp: serverTimestamp(),
        });
        setOrbitMap(prev => ({ ...prev, [targetUserId]: true }));
        setFeed(prev => prev.map(p => p.userId === targetUserId ? { ...p, orbiting: true } : p));
        await sendNotification(targetUserId, 'orbit', `${user.displayName || 'Someone'} started orbiting you! 🌍`);
        const convoId = [user.uid, targetUserId].sort().join('_');
        const convoRef = doc(firestore, 'conversations', convoId);
        const convoSnap = await getDoc(convoRef);
        if (!convoSnap.exists()) {
          await setDoc(convoRef, {
            participants: [user.uid, targetUserId],
            participantNames: {
              [user.uid]: user.displayName || 'You',
              [targetUserId]: targetName,
            },
            type: 'social',
            lastMessage: `${user.displayName || 'Someone'} started orbiting you! Say hello 👋`,
            lastMessageTime: serverTimestamp(),
            unreadCount: { [user.uid]: 0, [targetUserId]: 1 },
            createdAt: serverTimestamp(),
          });
        }
        Alert.alert('🌍 Orbiting!', `You are now orbiting ${targetName}!`);
      }
    } catch (e) {
      console.error('handleOrbit:', e);
      Alert.alert('Error', 'Could not update orbit. Please try again.');
    }
  };

  // ── Vibes ──────────────────────────────────────────────────────────────────

  const handleVibe = async (postId: string, vibe: string, postOwnerId: string) => {
    setFeed(prev => prev.map(post => {
      if (post.id !== postId) return post;
      const newVibes = { ...(post.vibes || {}) };
      if (post.myVibe === vibe) {
        newVibes[vibe] = Math.max((newVibes[vibe] || 1) - 1, 0);
        return { ...post, vibes: newVibes, myVibe: '' };
      }
      if (post.myVibe) newVibes[post.myVibe] = Math.max((newVibes[post.myVibe] || 1) - 1, 0);
      newVibes[vibe] = (newVibes[vibe] || 0) + 1;
      return { ...post, vibes: newVibes, myVibe: vibe };
    }));
    setShowVibePanel('');
    try {
      await addVibe(postId, vibe);
      await sendNotification(postOwnerId, 'vibe', `${user?.displayName || 'Someone'} reacted ${vibe} to your post!`);
    } catch (e) { console.error('handleVibe:', e); }
  };

  // ── Comments ───────────────────────────────────────────────────────────────

  const toggleComments = (postId: string) => {
    setFeed(prev => prev.map(p =>
      p.id === postId ? { ...p, showComments: !p.showComments } : p
    ));
  };

  const handleAddComment = async (postId: string, postOwnerId: string) => {
    const text = commentInputs[postId]?.trim();
    if (!text) return;
    const comment = {
      id: Date.now().toString(),
      username: user?.displayName?.toLowerCase().replace(/ /g, '_') || 'you',
      text,
      time: 'now',
    };
    setFeed(prev => prev.map(p =>
      p.id === postId ? { ...p, comments: [...(p.comments || []), comment] } : p
    ));
    setCommentInputs(prev => ({ ...prev, [postId]: '' }));
    try {
      await addComment(postId, comment);
      await sendNotification(postOwnerId, 'comment', `${user?.displayName || 'Someone'} commented: "${text.slice(0, 40)}"`);
    } catch (e) {
      console.error('handleAddComment:', e);
      Alert.alert('Error', 'Could not save comment.');
    }
  };

  // ── Ripple ─────────────────────────────────────────────────────────────────

  const handleRipple = async (post: any) => {
    if (!user) { Alert.alert('Sign In Required', 'Sign in to ripple posts!'); return; }
    try {
      const rippleData: Omit<Post, 'id' | 'timestamp'> = {
        username: user.displayName?.toLowerCase().replace(/ /g, '_') || 'you',
        displayName: user.displayName || 'You',
        avatar: user.displayName?.[0]?.toUpperCase() || 'Y',
        content: `🔁 Rippling from @${post.username}:\n\n"${post.content}"`,
        zone: post.zone,
        mood: post.mood,
        pulseScore: 0,
        vibes: {},
        ripples: 0,
        comments: [],
        orbiting: false,
        showComments: false,
        myVibe: '',
        mediaUrl: post.mediaUrl || '',
        mediaType: post.mediaType || '',
        userId: user.uid,
      };
      await createRipple(post.id, rippleData);
      await updateDoc(doc(firestore, 'posts', post.id), { ripples: increment(1) });
      await sendNotification(post.userId, 'ripple', `${user.displayName || 'Someone'} rippled your post! 🔁`);
      Alert.alert('🔁 Rippled!', 'Post rippled to your world!');
    } catch (e) {
      console.error('handleRipple:', e);
      Alert.alert('Error', 'Could not ripple. Please try again.');
    }
  };

  // ── Post Creation ──────────────────────────────────────────────────────────

  const handlePickMedia = async (setter: (m: any) => void) => {
    try {
      const media = await pickImage();
      if (media) setter(media);
    } catch {
      Alert.alert('Error', 'Could not pick media. Please try again.');
    }
  };

  const handlePost = async () => {
    if (!newPost.trim() && !selectedMedia) {
      Alert.alert('Empty Post', 'Write something or add a photo/video!');
      return;
    }
    if (!user) { Alert.alert('Sign In Required', 'You need to be signed in to post!'); return; }
    setPosting(true);
    try {
      let mediaUrl = '';
      let mediaType = '';

      if (selectedMedia) {
        setMediaUploading(true);
        mediaUrl = await uploadToCloudinary(
          selectedMedia.uri,
          selectedMedia.type === 'video' ? 'video' : 'image'
        );
        mediaType = selectedMedia.type === 'video' ? 'video' : 'image';
        setMediaUploading(false);
      }

      const postData: Omit<Post, 'id' | 'timestamp'> = {
        username: user.displayName?.toLowerCase().replace(/ /g, '_') || 'you',
        displayName: user.displayName || 'You',
        avatar: user.displayName?.[0]?.toUpperCase() || 'Y',
        content: newPost,
        zone: selectedZone,
        mood: selectedMood,
        pulseScore: 100,
        vibes: {},
        ripples: 0,
        comments: [],
        orbiting: false,
        showComments: false,
        myVibe: '',
        mediaUrl,
        mediaType,
        userId: user.uid,
      };

      await createPost(postData);

      const tags = (newPost.match(/#\w+/g) || []).map(t => t.toLowerCase());
      for (const tag of tags) {
        const tagRef = doc(firestore, 'hashtags', tag);
        const tagSnap = await getDoc(tagRef);
        if (tagSnap.exists()) {
          await updateDoc(tagRef, { count: increment(1) });
        } else {
          await setDoc(tagRef, { tag, count: 1 });
        }
      }

      setNewPost('');
      setSelectedMedia(null);
      setShowPostBox(false);
      Alert.alert('🌊 Post Live!', 'Your post is now live on the Pulse feed!');
    } catch (e) {
      console.error('handlePost:', e);
      Alert.alert('Error', 'Could not post. Please try again.');
    } finally {
      setPosting(false);
      setMediaUploading(false);
    }
  };

  // ── Delete Post ────────────────────────────────────────────────────────────

  const handleDeletePost = (postId: string) => {
    Alert.alert('Delete Post', 'Are you sure you want to delete this post?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteDoc(doc(firestore, 'posts', postId));
            setFeed(prev => prev.filter(p => p.id !== postId));
          } catch {
              Alert.alert('Error', 'Could not delete post.');
            }
        }
      }
    ]);
  };

  // ── Delete Spark / Story ───────────────────────────────────────────────────

  const handleDeleteStory = (storyId: string) => {
    Alert.alert('Delete Spark', 'Are you sure you want to delete this Spark?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteDoc(doc(firestore, 'stories', storyId));
            setStories(prev => prev.filter(s => s.id !== storyId));
            if (activeStory?.id === storyId) setActiveStory(null);
          } catch {
              Alert.alert('Error', 'Could not delete Spark.');
            }
        }
      }
    ]);
  };

  // ── Stories ────────────────────────────────────────────────────────────────

  const handleCreateStory = async () => {
    if (!storyText.trim() && !storyMedia) {
      Alert.alert('Empty Story', 'Write something or add a photo/video!');
      return;
    }
    if (!user) { Alert.alert('Sign In Required', 'Sign in to post a story!'); return; }
    setStoryPosting(true);
    try {
      let mediaUrl = '';
      let mediaType = '';
      if (storyMedia) {
        mediaUrl = await uploadToCloudinary(
          storyMedia.uri,
          storyMedia.type === 'video' ? 'video' : 'image'
        );
        mediaType = storyMedia.type === 'video' ? 'video' : 'image';
      }
      await createStory({
        userId: user.uid,
        username: user.displayName?.toLowerCase().replace(/ /g, '_') || 'you',
        displayName: user.displayName || 'You',
        avatar: user.displayName?.[0]?.toUpperCase() || 'Y',
        content: storyText || '✨ Shared a new Spark Story!',
        mediaUrl,
        mediaType,
      });
      await fetchStories();
      setShowStoryBox(false);
      setStoryText('');
      setStoryMedia(null);
      Alert.alert('✨ Spark Posted!', 'Your Spark Story is live for 24 hours!');
    } catch (e) {
      console.error('handleCreateStory:', e);
      Alert.alert('Error', 'Could not post your story. Please try again.');
    } finally {
      setStoryPosting(false);
    }
  };

  const handleStoryPress = (story: any) => {
    if (story.isYou) {
      setShowStoryBox(true);
      return;
    }
    setActiveStory(story);
  };

  // ── Zones ──────────────────────────────────────────────────────────────────

  const handleJoinLeaveZone = async (zoneId: string, zoneName: string) => {
    if (!user) { Alert.alert('Sign In Required', 'Sign in to join zones!'); return; }
    const memberRef = doc(firestore, 'zoneMembers', `${user.uid}_${zoneId}`);
    const isJoined = joinedZones.includes(zoneId);
    try {
      if (isJoined) {
        await deleteDoc(memberRef);
        setJoinedZones(prev => prev.filter(z => z !== zoneId));
        if (activeZoneId === zoneId) { setActiveZoneId(null); setZonePosts([]); }
      } else {
        await setDoc(memberRef, {
          userId: user.uid,
          zoneId,
          zoneName,
          timestamp: serverTimestamp(),
        });
        setJoinedZones(prev => [...prev, zoneId]);
        Alert.alert('🎉 Joined!', `You joined ${zoneName}!`);
      }
    } catch (e) {
      console.error('handleJoinLeaveZone:', e);
      Alert.alert('Error', 'Could not update zone membership.');
    }
  };

  const handleOpenZone = async (zoneId: string, zoneName: string) => {
    setActiveZoneId(zoneId);
    setZoneLoading(true);
    setZonePosts([]);
    try {
      const snap = await getDocs(
        query(
          collection(firestore, 'posts'),
          where('zone', '==', zoneName),
          orderBy('timestamp', 'desc'),
          limit(20)
        )
      );
      setZonePosts(snap.docs.map(d => ({
        id: d.id,
        ...d.data(),
        time: d.data().timestamp?.toDate?.()?.toLocaleString() || 'now',
      })));
    } catch (e) {
      console.error('handleOpenZone:', e);
      setZonePosts([]);
    } finally {
      setZoneLoading(false);
    }
  };

  // ── Market ─────────────────────────────────────────────────────────────────

  const handleCreateListing = async () => {
    if (!listingTitle.trim() || !listingPrice.trim()) {
      Alert.alert('Missing Info', 'Please add a title and price.');
      return;
    }
    if (!user) { Alert.alert('Sign In Required', 'Sign in to list items!'); return; }
    setListingPosting(true);
    try {
      let mediaUrl = '';
      if (listingMedia) {
        mediaUrl = await uploadToCloudinary(listingMedia.uri, 'image');
      }
      await addDoc(collection(firestore, 'marketListings'), {
        title: listingTitle,
        price: listingPrice,
        description: listingDesc,
        category: listingCat,
        mediaUrl,
        sellerId: user.uid,
        sellerName: user.displayName || 'Seller',
        sellerAvatar: user.displayName?.[0]?.toUpperCase() || 'S',
        status: 'available',
        timestamp: serverTimestamp(),
      });
      await fetchMarketListings(marketCategory);
      setShowListingBox(false);
      setListingTitle('');
      setListingPrice('');
      setListingDesc('');
      setListingMedia(null);
      Alert.alert('🛍️ Listed!', 'Your item is now live in Pivvo Market!');
    } catch (e) {
      console.error('handleCreateListing:', e);
      Alert.alert('Error', 'Could not create listing. Please try again.');
    } finally {
      setListingPosting(false);
    }
  };

  const handleContactSeller = async (listing: any) => {
    if (!user) { Alert.alert('Sign In Required', 'Sign in to contact sellers!'); return; }
    if (listing.sellerId === user.uid) { Alert.alert('Your Listing', 'This is your own listing!'); return; }
    try {
      const convoId = [user.uid, listing.sellerId].sort().join('_');
      const convoRef = doc(firestore, 'conversations', convoId);
      const convoSnap = await getDoc(convoRef);
      const initMessage = `Hi! I'm interested in your listing: "${listing.title}" (${listing.price})`;
      if (!convoSnap.exists()) {
        await setDoc(convoRef, {
          participants: [user.uid, listing.sellerId],
          participantNames: {
            [user.uid]: user.displayName || 'You',
            [listing.sellerId]: listing.sellerName,
          },
          lastMessage: initMessage,
          lastMessageTime: serverTimestamp(),
          createdAt: serverTimestamp(),
        });
        await addDoc(collection(firestore, 'messages'), {
          conversationId: convoId,
          senderId: user.uid,
          senderName: user.displayName || 'You',
          text: initMessage,
          timestamp: serverTimestamp(),
          read: false,
        });
        await sendNotification(listing.sellerId, 'market_inquiry', `${user.displayName || 'Someone'} is interested in your listing: "${listing.title}"`);
      }
      router.push('/messages' as any);
    } catch (e) {
      console.error('handleContactSeller:', e);
      Alert.alert('Error', 'Could not open chat with seller.');
    }
  };

  const handleDeleteListing = async (listingId: string) => {
    Alert.alert('Delete Listing', 'Are you sure you want to delete this listing?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteDoc(doc(firestore, 'marketListings', listingId));
            setMarketListings(prev => prev.filter(l => l.id !== listingId));
          } catch {
              Alert.alert('Error', 'Could not delete listing.');
            }
        }
      }
    ]);
  };

  // ── Explore / Search ───────────────────────────────────────────────────────

  const handleSearch = async (text: string) => {
    setSearchQuery(text);
    if (!text.trim()) { setSearchResults({ users: [], posts: [] }); return; }
    setSearching(true);
    try {
      const lower = text.toLowerCase();
      let users: any[] = [];
      try {
        const usersSnap = await getDocs(
          query(
            collection(firestore, 'users'),
            where('displayNameLower', '>=', lower),
            where('displayNameLower', '<=', lower + '\uf8ff'),
            limit(5)
          )
        );
        users = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch {
        // ignore user search errors
      }

      const postsSnap = await getDocs(
        query(collection(firestore, 'posts'), orderBy('timestamp', 'desc'), limit(50))
      );
      const posts = postsSnap.docs
        .map(d => ({ id: d.id, ...d.data(), time: d.data().timestamp?.toDate?.()?.toLocaleString() || 'now' }))
        .filter((p: any) => p.content?.toLowerCase().includes(lower));

      setSearchResults({ users, posts: posts.slice(0, 10) });
    } catch (e) {
      console.error('handleSearch:', e);
    } finally {
      setSearching(false);
    }
  };

  const handleTagPress = (tag: string) => {
    setActiveTab('EXPLORE');
    handleSearch(tag);
  };

  // ─── Story list with "You" first ──────────────────────────────────────────

  const storyList = [
    {
      id: 'you',
      username: 'You',
      displayName: user?.displayName || 'You',
      avatar: user?.displayName?.[0]?.toUpperCase() || '+',
      isYou: true,
      hasNew: false,
    },
    ...stories.map(s => ({ ...s, hasNew: true })),
  ];

  const activeZoneData = ALL_ZONES.find(z => z.id === activeZoneId);

  // ─── Render ───────────────────────────────────────────────────────────────

  // ── Full post detail modal ─────────────────────────────────────────────────
  if (selectedPost) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <TouchableOpacity
          style={{ position: 'absolute', top: 50, right: 20, zIndex: 10 }}
          onPress={() => setSelectedPost(null)}>
          <Text style={{ color: '#fff', fontSize: 30 }}>✕</Text>
        </TouchableOpacity>
        <ScrollView contentContainerStyle={{ paddingTop: 80, paddingBottom: 40, paddingHorizontal: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <View style={styles.cardAvatar}>
              <Text style={styles.cardAvatarText}>{selectedPost.avatar}</Text>
            </View>
            <View>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>{selectedPost.displayName}</Text>
              <Text style={{ color: '#aaa', fontSize: 12 }}>@{selectedPost.username} · {selectedPost.time}</Text>
            </View>
          </View>
          {selectedPost.content ? (
            <Text style={{ color: '#fff', fontSize: 16, lineHeight: 26, marginBottom: 20 }}>
              {selectedPost.content}
            </Text>
          ) : null}
          {selectedPost.mediaUrl && selectedPost.mediaType !== 'video' ? (
            <Image
              source={{ uri: selectedPost.mediaUrl }}
              style={{ width: '100%', height: 420, borderRadius: 16 }}
              resizeMode="contain"
            />
          ) : null}
          {selectedPost.mediaUrl && selectedPost.mediaType === 'video' ? (
            <View style={styles.videoPlaceholder}>
              <Text style={styles.videoPlayIcon}>▶️</Text>
              <Text style={styles.videoPlayText}>Tap to play video</Text>
            </View>
          ) : null}
          <View style={{ marginTop: 20, flexDirection: 'row', gap: 12 }}>
            <Text style={{ color: '#aaa', fontSize: 14 }}>{getTopVibes(selectedPost.vibes)} {getTotalVibes(selectedPost.vibes)} vibes</Text>
            <Text style={{ color: '#aaa', fontSize: 14 }}>💬 {(selectedPost.comments || []).length} echoes</Text>
            <Text style={{ color: '#aaa', fontSize: 14 }}>🔁 {selectedPost.ripples || 0} ripples</Text>
          </View>
          {(selectedPost.comments || []).length > 0 && (
            <View style={{ marginTop: 20 }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15, marginBottom: 12 }}>Echoes</Text>
              {selectedPost.comments.map((comment: any) => (
                <View key={comment.id} style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                  <View style={[styles.commentAvatar, { backgroundColor: '#FF4458' }]}>
                    <Text style={styles.commentAvatarText}>{comment.username[0].toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1, backgroundColor: '#1a1a1a', borderRadius: 12, padding: 10 }}>
                    <Text style={{ color: '#FF4458', fontWeight: '700', fontSize: 12, marginBottom: 2 }}>@{comment.username}</Text>
                    <Text style={{ color: '#eee', fontSize: 14 }}>{comment.text}</Text>
                    <Text style={{ color: '#666', fontSize: 11, marginTop: 4 }}>{comment.time}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    );
  }

  // ── Active story viewer ────────────────────────────────────────────────────
  if (activeStory) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
        <TouchableOpacity style={{ position: 'absolute', top: 50, right: 20 }} onPress={() => setActiveStory(null)}>
          <Text style={{ color: '#fff', fontSize: 30 }}>✕</Text>
        </TouchableOpacity>
        {/* Delete button for owner */}
        {activeStory.userId === user?.uid && (
          <TouchableOpacity
            style={{ position: 'absolute', top: 50, left: 20 }}
            onPress={() => handleDeleteStory(activeStory.id)}>
            <Text style={{ color: '#FF4458', fontSize: 16, fontWeight: '700' }}>🗑️ Delete</Text>
          </TouchableOpacity>
        )}
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 16 }}>{`✨ ${activeStory.displayName}'s Spark`}</Text>
        {activeStory.mediaUrl ? <Image source={{ uri: activeStory.mediaUrl }} style={{ width: 350, height: 500, borderRadius: 16 }} resizeMode="cover" /> : null}
        {activeStory.content ? <Text style={{ color: '#fff', fontSize: 16, textAlign: 'center', padding: 24 }}>{activeStory.content}</Text> : null}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >

      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.headerBtn} onPress={handleOpenNotifications}>
            <Text style={styles.headerBtnText}>🔔</Text>
            {notifCount > 0 && (
              <View style={styles.headerBadge}>
                <Text style={styles.headerBadgeText}>{notifCount > 9 ? '9+' : notifCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={() => router.push('/messages' as any)}>
            <Text style={styles.headerBtnText}>💬</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.headerCenter}>
          <Text style={styles.logo}>Pivvo</Text>
          <View style={styles.pulseIndicator}>
            <Text style={styles.pulseText}>● LIVE</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerBtn}
            onPress={() => Alert.alert('👤 Invite', 'Share your invite link:\npivvo.app/invite/jeff123')}>
            <Text style={styles.headerBtnText}>👤+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Tab Bar ── */}
      <View style={styles.tabBar}>
        {[
          { key: 'PULSE', icon: '⚡', label: 'Pulse' },
          { key: 'ZONES', icon: '⭕', label: 'Zones' },
          { key: 'MARKET', icon: '🛍️', label: 'Market' },
          { key: 'EXPLORE', icon: '🔍', label: 'Explore' },
        ].map(tab => (
          <TouchableOpacity key={tab.key}
            style={[styles.tabItem, activeTab === tab.key && styles.tabItemActive]}
            onPress={() => setActiveTab(tab.key)}>
            <Text style={styles.tabIcon}>{tab.icon}</Text>
            <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* ═══════════════ PULSE TAB ═══════════════ */}
        {activeTab === 'PULSE' && (
          <>
            {/* Create Post Bar — moved above stories */}
            <View style={styles.createBar}>
              <View style={styles.createAvatar}>
                <Text style={styles.createAvatarText}>
                  {user?.displayName?.[0]?.toUpperCase() || 'Y'}
                </Text>
              </View>
              <TouchableOpacity style={styles.createInput} onPress={() => setShowPostBox(true)}>
                <Text style={styles.createPlaceholder}>{`What's your vibe today?`}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.sparkBtn} onPress={() => setShowStoryBox(true)}>
                <Text style={styles.sparkBtnText}>✨ Spark</Text>
              </TouchableOpacity>
            </View>

            {/* Stories Row — below create bar */}
            <View style={styles.storiesSection}>
              <Text style={styles.storiesSectionLabel}>✨ Sparks</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {storyList.map(story => (
                  <TouchableOpacity key={story.id} style={styles.storyItem}
                    onPress={() => handleStoryPress(story)}>
                    <View style={[styles.storyRing, story.hasNew && styles.storyRingNew]}>
                      <View style={styles.storyAvatar}>
                        <Text style={styles.storyAvatarText}>{story.avatar}</Text>
                      </View>
                    </View>
                    <Text style={styles.storyUsername} numberOfLines={1}>{story.username}</Text>
                    {/* Delete button on spark thumbnail for owner */}
                    {!story.isYou && story.userId === user?.uid && (
                      <TouchableOpacity
                        onPress={() => handleDeleteStory(story.id)}
                        style={styles.storyDeleteBtn}>
                        <Text style={styles.storyDeleteBtnText}>🗑️</Text>
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.featureSection}>
              <Text style={styles.featureTitle}>Social Features</Text>
              <Text style={styles.featureSubtitle}>Discover new ways to connect in social mode.</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14 }}>
                {FEATURE_CARDS.map((feature) => (
                  <TouchableOpacity
                    key={feature.id}
                    activeOpacity={0.85}
                    style={[styles.featureCard, { backgroundColor: feature.color + '12' }]}
                    onPress={() => router.push(`/${feature.id}` as any)}>
                    <View style={[styles.featureCardIcon, { backgroundColor: feature.color + '20' }]}> 
                      <Text style={[styles.featureEmoji, { color: feature.color }]}>{feature.emoji}</Text>
                    </View>
                    <Text style={styles.featureCardTitle}>{feature.title}</Text>
                    <Text style={styles.featureCardSubtitle}>{feature.subtitle}</Text>
                    <View style={[styles.featureCardFooter, { borderColor: feature.color }]}> 
                      <Text style={[styles.featureCardActionText, { color: feature.color }]}>{feature.action}</Text>
                      <Text style={[styles.featureCardActionIcon, { color: feature.color }]}>→</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Story Creation Box */}
            {showStoryBox && (
              <View style={styles.storyBox}>
                <View style={styles.postBoxHeader}>
                  <Text style={styles.postBoxTitle}>✨ Share a Spark Story</Text>
                  <TouchableOpacity onPress={() => { setShowStoryBox(false); setStoryText(''); setStoryMedia(null); }}>
                    <Text style={styles.postBoxClose}>✕</Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  style={styles.storyInput}
                  placeholder="What are you sharing in your Spark?"
                  placeholderTextColor="#999"
                  value={storyText}
                  onChangeText={setStoryText}
                  multiline
                  maxLength={280}
                />
                {storyMedia && (
                  <View style={styles.mediaPreview}>
                    <Image source={{ uri: storyMedia.uri }} style={styles.mediaPreviewImage} resizeMode="cover" />
                    <TouchableOpacity style={styles.mediaPreviewRemove} onPress={() => setStoryMedia(null)}>
                      <Text style={styles.mediaPreviewRemoveText}>✕</Text>
                    </TouchableOpacity>
                    <View style={styles.mediaPreviewBadge}>
                      <Text style={styles.mediaPreviewBadgeText}>
                        {storyMedia.type === 'video' ? '🎬 Video' : '📷 Photo'}
                      </Text>
                    </View>
                  </View>
                )}
                <View style={styles.mediaRow}>
                  <TouchableOpacity style={styles.mediaBtn}
                    onPress={() => handlePickMedia(setStoryMedia)}>
                    <Text style={styles.mediaBtnIcon}>📷</Text>
                    <Text style={styles.mediaBtnText}>Photo/Video</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.pulseBtn, { flex: 1, marginLeft: 8, backgroundColor: '#FF4458' },
                      storyPosting && { opacity: 0.7 }]}
                    onPress={handleCreateStory}
                    disabled={storyPosting}>
                    {storyPosting
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <Text style={styles.pulseBtnText}>✨ Publish Spark</Text>}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Post Creation Box */}
            {showPostBox && (
              <View style={[styles.postBox, { backgroundColor: MOOD_COLORS[selectedMood] }]}>
                <View style={styles.postBoxHeader}>
                  <Text style={styles.postBoxTitle}>Create a Pulse Post</Text>
                  <TouchableOpacity onPress={() => { setShowPostBox(false); setSelectedMedia(null); setNewPost(''); }}>
                    <Text style={styles.postBoxClose}>✕</Text>
                  </TouchableOpacity>
                </View>

                <TextInput
                  style={styles.postInput}
                  placeholder="What's on your mind? Share your vibe! Use #hashtags"
                  placeholderTextColor="#999"
                  value={newPost}
                  onChangeText={setNewPost}
                  multiline
                  maxLength={500}
                />

                {selectedMedia && (
                  <View style={styles.mediaPreview}>
                    <Image source={{ uri: selectedMedia.uri }} style={styles.mediaPreviewImage} resizeMode="cover" />
                    <TouchableOpacity style={styles.mediaPreviewRemove} onPress={() => setSelectedMedia(null)}>
                      <Text style={styles.mediaPreviewRemoveText}>✕</Text>
                    </TouchableOpacity>
                    <View style={styles.mediaPreviewBadge}>
                      <Text style={styles.mediaPreviewBadgeText}>
                        {selectedMedia.type === 'video' ? '🎬 Video (Cloudinary)' : '📷 Photo (Cloudinary)'}
                      </Text>
                    </View>
                  </View>
                )}

                <Text style={styles.moodLabel}>Add Media:</Text>
                <View style={styles.mediaRow}>
                  <TouchableOpacity
                    style={[styles.mediaBtn, selectedMedia && styles.mediaBtnSelected]}
                    onPress={() => handlePickMedia(setSelectedMedia)}>
                    <Text style={styles.mediaBtnIcon}>{selectedMedia ? '✅' : '📷'}</Text>
                    <Text style={styles.mediaBtnText}>{selectedMedia ? 'Selected' : 'Photo/Video'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.mediaBtn}
                    onPress={() => Alert.alert('📍 Location', 'Nairobi, Kenya 📍')}>
                    <Text style={styles.mediaBtnIcon}>📍</Text>
                    <Text style={styles.mediaBtnText}>Place</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.moodLabel}>Post Mood:</Text>
                <View style={styles.moodRow}>
                  {[
                    { key: 'red', emoji: '❤️', label: 'Passionate' },
                    { key: 'blue', emoji: '💙', label: 'Calm' },
                    { key: 'yellow', emoji: '💛', label: 'Excited' },
                    { key: 'green', emoji: '💚', label: 'Energized' },
                  ].map(mood => (
                    <TouchableOpacity key={mood.key}
                      style={[styles.moodBtn,
                        selectedMood === mood.key && { backgroundColor: MOOD_ACCENTS[mood.key] }]}
                      onPress={() => setSelectedMood(mood.key)}>
                      <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                      <Text style={[styles.moodBtnLabel,
                        selectedMood === mood.key && { color: '#fff' }]}>
                        {mood.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.moodLabel}>Zone:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.zoneRow}>
                    {POST_ZONES.map(zone => (
                      <TouchableOpacity key={zone}
                        style={[styles.zoneChip, selectedZone === zone && styles.zoneChipActive]}
                        onPress={() => setSelectedZone(zone)}>
                        <Text style={[styles.zoneChipText,
                          selectedZone === zone && styles.zoneChipTextActive]}>
                          {zone}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>

                <View style={styles.postBoxActions}>
                  <TouchableOpacity style={styles.cancelBtn}
                    onPress={() => { setShowPostBox(false); setSelectedMedia(null); setNewPost(''); }}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.pulseBtn,
                      { backgroundColor: MOOD_ACCENTS[selectedMood] },
                      (posting || mediaUploading) && { opacity: 0.7 }]}
                    onPress={handlePost}
                    disabled={posting || mediaUploading}>
                    {posting
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <Text style={styles.pulseBtnText}>
                          {mediaUploading ? '☁️ Uploading...' : '⚡ Send Pulse'}
                        </Text>}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Feed */}
            {feedLoading
              ? <ActivityIndicator color="#FF4458" size="large" style={{ marginTop: 40 }} />
              : feed.length === 0
                ? <Text style={styles.emptyText}>No posts yet. Be the first to post!</Text>
                : feed.map(post => (
                  <View key={post.id}
                    style={[styles.pulseCard,
                      { borderLeftColor: MOOD_ACCENTS[post.mood] || '#FF4458' }]}>

                    {/* Card Header */}
                    <View style={styles.cardHeader}>
                      <View style={styles.cardAvatar}>
                        <Text style={styles.cardAvatarText}>{post.avatar}</Text>
                      </View>
                      <View style={styles.cardMeta}>
                        <View style={styles.cardNameRow}>
                          <Text style={styles.cardName}>{post.displayName}</Text>
                          <View style={[styles.pulseScoreBadge,
                            { backgroundColor: (MOOD_ACCENTS[post.mood] || '#FF4458') + '22' }]}>
                            <Text style={[styles.pulseScoreText,
                              { color: MOOD_ACCENTS[post.mood] || '#FF4458' }]}>
                              ⚡{post.pulseScore}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.cardSubRow}>
                          <Text style={styles.cardUsername}>@{post.username}</Text>
                          <Text style={styles.cardDot}>·</Text>
                          <Text style={styles.cardTime}>{post.time}</Text>
                          <Text style={styles.cardDot}>·</Text>
                          <Text style={[styles.cardZone,
                            { color: MOOD_ACCENTS[post.mood] || '#FF4458' }]}>
                            {post.zone}
                          </Text>
                        </View>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        {post.userId !== user?.uid && (
                          <TouchableOpacity
                            style={[styles.orbitBtn,
                              (orbitMap[post.userId]) && styles.orbitBtnActive]}
                            onPress={() => handleOrbit(post.userId, post.displayName)}>
                            <Text style={styles.orbitBtnText}>
                              {orbitMap[post.userId] ? '🌍 Orbiting' : '＋ Orbit'}
                            </Text>
                          </TouchableOpacity>
                        )}
                        {/* Delete button for post owner */}
                        {post.userId === user?.uid && (
                          <TouchableOpacity
                            style={styles.deletePostBtn}
                            onPress={() => handleDeletePost(post.id)}>
                            <Text style={styles.deletePostBtnText}>🗑️</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>

                    {/* Content */}
                    <Text style={styles.cardContent}>{post.content}</Text>

                    {/* Media — tap to open full detail */}
                    {post.mediaUrl ? (
                      <TouchableOpacity
                        style={styles.postMediaContainer}
                        onPress={() => setSelectedPost(post)}
                        activeOpacity={0.92}>
                        {post.mediaType === 'video' ? (
                          <View style={styles.videoPlaceholder}>
                            <Text style={styles.videoPlayIcon}>▶️</Text>
                            <Text style={styles.videoPlayText}>Tap to play video</Text>
                          </View>
                        ) : (
                          <Image
                            source={{ uri: post.mediaUrl }}
                            style={styles.postMediaImage}
                            resizeMode="cover"
                          />
                        )}
                        <View style={styles.expandHint}>
                          <Text style={styles.expandHintText}>⛶ View full</Text>
                        </View>
                      </TouchableOpacity>
                    ) : null}

                    {/* Vibe Summary */}
                    {getTotalVibes(post.vibes) > 0 && (
                      <View style={styles.vibeSummary}>
                        <Text style={styles.vibeEmojis}>{getTopVibes(post.vibes)}</Text>
                        <Text style={styles.vibeSummaryText}>
                          {getTotalVibes(post.vibes)} vibes
                        </Text>
                        <Text style={styles.vibeSummaryDot}>·</Text>
                        <TouchableOpacity onPress={() => toggleComments(post.id)}>
                          <Text style={styles.vibeSummaryText}>
                            {(post.comments || []).length} comments
                          </Text>
                        </TouchableOpacity>
                        <Text style={styles.vibeSummaryDot}>·</Text>
                        <Text style={styles.vibeSummaryText}>{post.ripples || 0} ripples</Text>
                      </View>
                    )}

                    {/* Actions */}
                    <View style={styles.cardActions}>
                      <TouchableOpacity
                        style={[styles.actionBtn, post.myVibe && styles.actionBtnActive]}
                        onPress={() => setShowVibePanel(showVibePanel === post.id ? '' : post.id)}>
                        <Text style={styles.actionBtnText}>{post.myVibe || '🤍'} Vibe</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.actionBtn}
                        onPress={() => toggleComments(post.id)}>
                        <Text style={styles.actionBtnText}>💬 Echo</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.actionBtn}
                        onPress={() => handleRipple(post)}>
                        <Text style={styles.actionBtnText}>🔁 Ripple</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.actionBtn}
                        onPress={() => setSelectedPost(post)}>
                        <Text style={styles.actionBtnText}>👁️ View</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Vibe Panel */}
                    {showVibePanel === post.id && (
                      <View style={styles.vibePanel}>
                        {VIBE_REACTIONS.map(vibe => (
                          <TouchableOpacity key={vibe.emoji}
                            style={[styles.vibePanelBtn,
                              post.myVibe === vibe.emoji && {
                                backgroundColor: vibe.color + '22',
                                borderColor: vibe.color,
                              }]}
                            onPress={() => handleVibe(post.id, vibe.emoji, post.userId)}>
                            <Text style={styles.vibePanelEmoji}>{vibe.emoji}</Text>
                            <Text style={styles.vibePanelLabel}>{vibe.label}</Text>
                            <Text style={[styles.vibePanelCount, { color: vibe.color }]}>
                              {(post.vibes || {})[vibe.emoji] || 0}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}

                    {/* Comments */}
                    {post.showComments && (
                      <View style={styles.commentsSection}>
                        {(post.comments || []).length === 0 && (
                          <Text style={styles.noComments}>
                            No echoes yet — be the first! 😄
                          </Text>
                        )}
                        {(post.comments || []).map((comment: any) => (
                          <View key={comment.id} style={styles.commentRow}>
                            <View style={styles.commentAvatar}>
                              <Text style={styles.commentAvatarText}>
                                {comment.username[0].toUpperCase()}
                              </Text>
                            </View>
                            <View style={styles.commentBubble}>
                              <Text style={styles.commentUsername}>@{comment.username}</Text>
                              <Text style={styles.commentText}>{comment.text}</Text>
                              <Text style={styles.commentTime}>{comment.time}</Text>
                            </View>
                          </View>
                        ))}
                        <View style={styles.commentInputRow}>
                          <View style={styles.commentAvatar}>
                            <Text style={styles.commentAvatarText}>
                              {user?.displayName?.[0]?.toUpperCase() || 'Y'}
                            </Text>
                          </View>
                          <TextInput
                            style={styles.commentInput}
                            placeholder="Add your echo..."
                            placeholderTextColor="#999"
                            value={commentInputs[post.id] || ''}
                            onChangeText={text =>
                              setCommentInputs(prev => ({ ...prev, [post.id]: text }))}
                          />
                          <TouchableOpacity
                            style={[styles.commentSendBtn,
                              { backgroundColor: MOOD_ACCENTS[post.mood] || '#FF4458' }]}
                            onPress={() => handleAddComment(post.id, post.userId)}>
                            <Text style={styles.commentSendBtnText}>↗</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                ))
            }
          </>
        )}

        {/* ═══════════════ ZONES TAB ═══════════════ */}
        {activeTab === 'ZONES' && (
          <View style={styles.tabContent}>
            {activeZoneId && activeZoneData ? (
              <>
                <TouchableOpacity style={styles.backBtn}
                  onPress={() => { setActiveZoneId(null); setZonePosts([]); }}>
                  <Text style={styles.backBtnText}>← Back to Zones</Text>
                </TouchableOpacity>
                <Text style={styles.tabTitle}>
                  {activeZoneData.emoji} {activeZoneData.name}
                </Text>
                {zoneLoading
                  ? <ActivityIndicator color="#FF4458" size="large" style={{ marginTop: 20 }} />
                  : zonePosts.length === 0
                    ? <Text style={styles.emptyText}>No posts in this zone yet. Post with #{activeZoneData.name} to be first!</Text>
                    : zonePosts.map(post => (
                      <View key={post.id}
                        style={[styles.pulseCard,
                          { borderLeftColor: MOOD_ACCENTS[post.mood] || '#FF4458' }]}>
                        <View style={styles.cardHeader}>
                          <View style={styles.cardAvatar}>
                            <Text style={styles.cardAvatarText}>{post.avatar}</Text>
                          </View>
                          <View style={styles.cardMeta}>
                            <Text style={styles.cardName}>{post.displayName}</Text>
                            <Text style={styles.cardUsername}>@{post.username} · {post.time}</Text>
                          </View>
                          {post.userId !== user?.uid && (
                            <TouchableOpacity
                              style={[styles.orbitBtn, orbitMap[post.userId] && styles.orbitBtnActive]}
                              onPress={() => handleOrbit(post.userId, post.displayName)}>
                              <Text style={styles.orbitBtnText}>
                                {orbitMap[post.userId] ? '🌍 Orbiting' : '＋ Orbit'}
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                        <Text style={styles.cardContent}>{post.content}</Text>
                        {post.mediaUrl ? (
                          post.mediaType === 'video'
                            ? (
                              <TouchableOpacity style={styles.videoPlaceholder}
                                onPress={() => Alert.alert('🎬 Video', 'Video player coming soon!')}>
                                <Text style={styles.videoPlayIcon}>▶️</Text>
                                <Text style={styles.videoPlayText}>Tap to play video</Text>
                              </TouchableOpacity>
                            ) : (
                              <TouchableOpacity onPress={() => setSelectedPost(post)}>
                                <Image source={{ uri: post.mediaUrl }}
                                  style={styles.postMediaImage} resizeMode="cover" />
                              </TouchableOpacity>
                            )
                        ) : null}
                      </View>
                    ))
                }
              </>
            ) : (
              <>
                <Text style={styles.tabTitle}>⭕ Your Zones</Text>
                <Text style={styles.tabSubtitle}>
                  Join zones to see posts from your community!
                </Text>
                {ALL_ZONES.map(zone => {
                  const isJoined = joinedZones.includes(zone.id);
                  return (
                    <View key={zone.id}
                      style={[styles.zoneCard, isJoined && styles.zoneCardActive]}>
                      <TouchableOpacity
                        style={styles.zoneCardLeft}
                        onPress={() => handleOpenZone(zone.id, zone.name)}>
                        <View style={styles.zoneCardIcon}>
                          <Text style={styles.zoneCardEmoji}>{zone.emoji}</Text>
                        </View>
                        <View style={styles.zoneCardInfo}>
                          <Text style={styles.zoneCardName}>{zone.name}</Text>
                          <Text style={styles.zoneCardMembers}>
                            {isJoined ? '✓ Member · Tap to view posts' : 'Tap to view posts'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.zoneCardStatus, isJoined && styles.zoneCardStatusActive]}
                        onPress={() => handleJoinLeaveZone(zone.id, zone.name)}>
                        <Text style={[styles.zoneCardStatusText,
                          isJoined && styles.zoneCardStatusTextActive]}>
                          {isJoined ? '✓ Joined' : 'Join'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </>
            )}
          </View>
        )}

        {/* ═══════════════ MARKET TAB ═══════════════ */}
        {activeTab === 'MARKET' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>🛍️ Pivvo Market</Text>
            <Text style={styles.tabSubtitle}>
              Buy and sell within the Pivvo community!
            </Text>

            <TouchableOpacity style={styles.listItemBtn}
              onPress={() => setShowListingBox(!showListingBox)}>
              <Text style={styles.listItemBtnText}>
                {showListingBox ? '✕ Cancel Listing' : '+ List Something for Sale'}
              </Text>
            </TouchableOpacity>

            {showListingBox && (
              <View style={styles.listingBox}>
                <Text style={styles.postBoxTitle}>📦 Create a Listing</Text>

                <TextInput style={styles.listingInput}
                  placeholder="Title (e.g. iPhone 13 Pro 256GB)"
                  placeholderTextColor="#999"
                  value={listingTitle}
                  onChangeText={setListingTitle} />

                <TextInput style={styles.listingInput}
                  placeholder="Price (e.g. KSh 45,000)"
                  placeholderTextColor="#999"
                  value={listingPrice}
                  onChangeText={setListingPrice}
                  keyboardType="default" />

                <TextInput style={[styles.listingInput, { minHeight: 70 }]}
                  placeholder="Description — condition, details, contact preference..."
                  placeholderTextColor="#999"
                  value={listingDesc}
                  onChangeText={setListingDesc}
                  multiline />

                <Text style={styles.moodLabel}>Category:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.zoneRow}>
                    {MARKET_CATEGORIES.map(cat => (
                      <TouchableOpacity key={cat.id}
                        style={[styles.zoneChip, listingCat === cat.id && styles.zoneChipActive]}
                        onPress={() => setListingCat(cat.id)}>
                        <Text style={[styles.zoneChipText,
                          listingCat === cat.id && styles.zoneChipTextActive]}>
                          {cat.emoji} {cat.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>

                <TouchableOpacity
                  style={[styles.mediaBtn, listingMedia && styles.mediaBtnSelected]}
                  onPress={() => handlePickMedia(setListingMedia)}>
                  <Text style={styles.mediaBtnIcon}>{listingMedia ? '✅' : '📷'}</Text>
                  <Text style={styles.mediaBtnText}>
                    {listingMedia ? 'Photo Selected (Cloudinary)' : 'Add Product Photo'}
                  </Text>
                </TouchableOpacity>

                {listingMedia && (
                  <View style={[styles.mediaPreview, { marginTop: 10 }]}>
                    <Image source={{ uri: listingMedia.uri }}
                      style={styles.mediaPreviewImage} resizeMode="cover" />
                    <TouchableOpacity style={styles.mediaPreviewRemove}
                      onPress={() => setListingMedia(null)}>
                      <Text style={styles.mediaPreviewRemoveText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                )}

                <View style={styles.postBoxActions}>
                  <TouchableOpacity style={styles.cancelBtn}
                    onPress={() => setShowListingBox(false)}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.pulseBtn, { backgroundColor: '#FF4458' },
                      listingPosting && { opacity: 0.7 }]}
                    onPress={handleCreateListing}
                    disabled={listingPosting}>
                    {listingPosting
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <Text style={styles.pulseBtnText}>🛍️ List Item</Text>}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 12 }}>
              <View style={styles.zoneRow}>
                <TouchableOpacity
                  style={[styles.zoneChip, marketCategory === null && styles.zoneChipActive]}
                  onPress={() => { setMarketCategory(null); fetchMarketListings(null); }}>
                  <Text style={[styles.zoneChipText,
                    marketCategory === null && styles.zoneChipTextActive]}>
                    All
                  </Text>
                </TouchableOpacity>
                {MARKET_CATEGORIES.map(cat => (
                  <TouchableOpacity key={cat.id}
                    style={[styles.zoneChip, marketCategory === cat.id && styles.zoneChipActive]}
                    onPress={() => { setMarketCategory(cat.id); fetchMarketListings(cat.id); }}>
                    <Text style={[styles.zoneChipText,
                      marketCategory === cat.id && styles.zoneChipTextActive]}>
                      {cat.emoji} {cat.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {marketLoading
              ? <ActivityIndicator color="#FF4458" size="large" />
              : marketListings.length === 0
                ? <Text style={styles.emptyText}>No listings yet. Be the first to sell!</Text>
                : marketListings.map(listing => (
                  <View key={listing.id} style={styles.marketCard}>
                    {listing.mediaUrl ? (
                      <Image source={{ uri: listing.mediaUrl }}
                        style={styles.marketCardImage} resizeMode="cover" />
                    ) : (
                      <View style={styles.marketCardImagePlaceholder}>
                        <Text style={{ fontSize: 48 }}>
                          {MARKET_CATEGORIES.find(c => c.id === listing.category)?.emoji || '🛍️'}
                        </Text>
                      </View>
                    )}
                    <View style={styles.marketCardInfo}>
                      <Text style={styles.marketCardTitle}>{listing.title}</Text>
                      <Text style={styles.marketCardPrice}>{listing.price}</Text>
                      {listing.description
                        ? <Text style={styles.marketCardDesc} numberOfLines={2}>
                            {listing.description}
                          </Text>
                        : null}
                      <View style={styles.marketCardFooter}>
                        <Text style={styles.marketCardSeller}>By {listing.sellerName}</Text>
                        {listing.sellerId === user?.uid ? (
                          <TouchableOpacity style={styles.deleteListingBtn}
                            onPress={() => handleDeleteListing(listing.id)}>
                            <Text style={styles.deleteListingBtnText}>🗑️ Delete</Text>
                          </TouchableOpacity>
                        ) : (
                          <TouchableOpacity style={styles.contactBtn}
                            onPress={() => handleContactSeller(listing)}>
                            <Text style={styles.contactBtnText}>💬 Contact</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  </View>
                ))
            }
          </View>
        )}

        {/* ═══════════════ EXPLORE TAB ═══════════════ */}
        {activeTab === 'EXPLORE' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>🔍 Explore Pivvo</Text>

            <View style={styles.searchBarContainer}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search people, posts, #hashtags..."
                placeholderTextColor="#999"
                value={searchQuery}
                onChangeText={handleSearch}
                returnKeyType="search"
                clearButtonMode="while-editing"
              />
              {searching && (
                <ActivityIndicator color="#FF4458" size="small" style={{ marginRight: 12 }} />
              )}
            </View>

            <View style={styles.featureSection}>
              <Text style={styles.featureTitle}>Feature Highlights</Text>
              <Text style={styles.featureSubtitle}>Jump directly into the latest Pivvo experiences.</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14 }}>
                {FEATURE_CARDS.map((feature) => (
                  <TouchableOpacity
                    key={feature.id}
                    activeOpacity={0.85}
                    style={[styles.featureCard, { backgroundColor: feature.color + '12' }]}
                    onPress={() => router.push(`/${feature.id}` as any)}>
                    <View style={styles.featureCardHeader}>
                      <View style={[styles.featureCardIcon, { backgroundColor: feature.color + '20' }]}> 
                        <Text style={[styles.featureEmoji, { color: feature.color }]}>{feature.emoji}</Text>
                      </View>
                      <View style={styles.featureCardBadge}>
                        <Text style={styles.featureCardBadgeText}>{feature.badge}</Text>
                      </View>
                    </View>
                    <Text style={styles.featureCardTitle}>{feature.title}</Text>
                    <Text style={styles.featureCardSubtitle}>{feature.subtitle}</Text>
                    <View style={styles.featureCardFooter}>
                      <Text style={[styles.featureCardActionText, { color: feature.color }]}>{feature.action}</Text>
                      <Text style={[styles.featureCardActionIcon, { color: feature.color }]}>→</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {searchQuery.length > 0 ? (
              <>
                {searchResults.users.length > 0 && (
                  <>
                    <Text style={styles.discoverTitle}>👤 People</Text>
                    {searchResults.users.map((u: any) => (
                      <View key={u.id} style={styles.creatorCard}>
                        <View style={styles.creatorAvatar}>
                          <Text style={styles.creatorAvatarText}>
                            {(u.displayName || u.username || '?')[0].toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.creatorInfo}>
                          <Text style={styles.creatorName}>{u.displayName || u.username}</Text>
                          <Text style={styles.creatorFollowers}>@{u.username || u.id}</Text>
                        </View>
                        <TouchableOpacity style={styles.orbitCreatorBtn}
                          onPress={() => handleOrbit(u.id, u.displayName || u.username)}>
                          <Text style={styles.orbitCreatorBtnText}>
                            {orbitMap[u.id] ? '🌍 Orbiting' : '+ Orbit'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </>
                )}

                {searchResults.posts.length > 0 && (
                  <>
                    <Text style={styles.discoverTitle}>⚡ Posts</Text>
                    {searchResults.posts.map((post: any) => (
                      <View key={post.id}
                        style={[styles.pulseCard, { borderLeftColor: '#FF4458' }]}>
                        <View style={styles.cardHeader}>
                          <View style={styles.cardAvatar}>
                            <Text style={styles.cardAvatarText}>{post.avatar || '?'}</Text>
                          </View>
                          <View style={styles.cardMeta}>
                            <Text style={styles.cardName}>{post.displayName}</Text>
                            <Text style={styles.cardUsername}>@{post.username} · {post.time}</Text>
                          </View>
                        </View>
                        <Text style={styles.cardContent}>{post.content}</Text>
                        {post.mediaUrl && post.mediaType === 'image' && (
                          <TouchableOpacity onPress={() => setSelectedPost(post)}>
                            <Image source={{ uri: post.mediaUrl }}
                              style={styles.postMediaImage} resizeMode="cover" />
                          </TouchableOpacity>
                        )}
                      </View>
                    ))}
                  </>
                )}

                {searchResults.users.length === 0 && searchResults.posts.length === 0 && !searching && (
                  <Text style={styles.emptyText}>{`No results for "${searchQuery}"`}</Text>
                )}
              </>
            ) : (
              <>
                <Text style={styles.discoverTitle}>⚡ Trending</Text>
                {trendingTags.map(({ tag, count }) => (
                  <TouchableOpacity key={tag} style={styles.trendingItem}
                    onPress={() => handleTagPress(tag)}>
                    <Text style={styles.trendingTag}>{tag}</Text>
                    <Text style={styles.trendingCount}>{count} pulses</Text>
                  </TouchableOpacity>
                ))}

                <Text style={styles.discoverTitle}>🌟 People to Orbit</Text>
                {suggestedUsers.length === 0
                  ? <Text style={styles.emptyText}>No suggested users yet.</Text>
                  : suggestedUsers.map((u: any) => (
                    <View key={u.id} style={styles.creatorCard}>
                      <View style={styles.creatorAvatar}>
                        <Text style={styles.creatorAvatarText}>
                          {(u.displayName || u.username || '?')[0].toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.creatorInfo}>
                        <Text style={styles.creatorName}>{u.displayName || u.username || 'User'}</Text>
                        <Text style={styles.creatorFollowers}>@{u.username || u.id}</Text>
                      </View>
                      <TouchableOpacity style={styles.orbitCreatorBtn}
                        onPress={() => handleOrbit(u.id, u.displayName || u.username)}>
                        <Text style={styles.orbitCreatorBtnText}>
                          {orbitMap[u.id] ? '🌍 Orbiting' : '+ Orbit'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ))
                }
              </>
            )}
          </View>
        )}

      </ScrollView>

      {/* ── Bottom Nav ── */}
      <View style={styles.bottomNav}>
        {[
          { icon: '⚡', label: 'Pulse', tab: 'PULSE' },
          { icon: '⭕', label: 'Zones', tab: 'ZONES' },
          { icon: '🛍️', label: 'Market', tab: 'MARKET' },
          { icon: '🔍', label: 'Explore', tab: 'EXPLORE' },
          { icon: '👤', label: 'Profile', tab: 'PROFILE' },
        ].map(item => (
          <TouchableOpacity key={item.label} style={styles.bottomNavItem}
            onPress={() => {
              if (item.tab === 'PROFILE') { router.push('/social-profile' as any); }
              else { setActiveTab(item.tab); }
            }}>
            <Text style={[styles.bottomNavIcon,
              activeTab === item.tab && styles.bottomNavIconActive]}>
              {item.icon}
            </Text>
            <Text style={[styles.bottomNavLabel,
              activeTab === item.tab && styles.bottomNavLabelActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 40, fontSize: 15, paddingHorizontal: 20 },
  backBtn: { marginBottom: 12 },
  backBtnText: { color: '#FF4458', fontSize: 15, fontWeight: '600' },

  // Header — rearranged: notifications+messages on left, logo centered, invite on right
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { fontSize: 26, fontWeight: 'bold', color: '#FF4458' },
  pulseIndicator: { backgroundColor: '#FF4458', borderRadius: 10, paddingVertical: 2, paddingHorizontal: 8 },
  pulseText: { color: '#fff', fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  headerRight: { flexDirection: 'row', gap: 4 },
  headerBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  headerBtnText: { fontSize: 20 },
  headerBadge: { position: 'absolute', top: 2, right: 2, backgroundColor: '#FF4458', borderRadius: 8, width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  headerBadgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },

  // Tabs
  tabBar: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  tabItemActive: { borderBottomWidth: 3, borderBottomColor: '#FF4458' },
  tabIcon: { fontSize: 18 },
  tabLabel: { fontSize: 10, color: '#888', fontWeight: '600', marginTop: 2 },
  tabLabelActive: { color: '#FF4458' },

  // Stories — below create bar, with label
  storiesSection: { backgroundColor: '#fff', paddingTop: 10, paddingBottom: 12, paddingLeft: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', marginBottom: 8 },
  storiesSectionLabel: { fontSize: 13, fontWeight: '700', color: '#FF4458', marginBottom: 8 },
  storyItem: { alignItems: 'center', marginRight: 16, width: 68 },
  storyRing: { width: 64, height: 64, borderRadius: 32, borderWidth: 3, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  storyRingNew: { borderColor: '#FF4458' },
  storyAvatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  storyAvatarText: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  storyUsername: { fontSize: 10, color: '#333', fontWeight: '500', textAlign: 'center' },
  storyDeleteBtn: { marginTop: 2 },
  storyDeleteBtnText: { fontSize: 13 },

  // Create Bar — Spark button instead of separate Post button
  createBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 12, gap: 10, marginBottom: 0, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  createAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  createAvatarText: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  createInput: { flex: 1, height: 40, borderRadius: 20, backgroundColor: '#f5f5f5', paddingHorizontal: 14, justifyContent: 'center' },
  createPlaceholder: { fontSize: 14, color: '#999' },
  sparkBtn: { backgroundColor: '#FF8C00', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14 },
  sparkBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  // Post / Story Box
  postBox: { padding: 16, marginHorizontal: 12, marginBottom: 12, borderRadius: 20, borderWidth: 1, borderColor: '#FFD0D0' },
  storyBox: { padding: 16, marginHorizontal: 12, marginBottom: 12, borderRadius: 20, borderWidth: 1, borderColor: '#FFD0D0', backgroundColor: '#fff' },
  postBoxHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  postBoxTitle: { fontSize: 16, fontWeight: '700', color: '#333' },
  postBoxClose: { fontSize: 18, color: '#888' },
  postInput: { fontSize: 15, color: '#333', minHeight: 80, textAlignVertical: 'top', marginBottom: 16, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)', borderRadius: 12, padding: 12, backgroundColor: 'rgba(255,255,255,0.8)' },
  storyInput: { fontSize: 15, color: '#333', minHeight: 70, textAlignVertical: 'top', marginBottom: 16, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)', borderRadius: 12, padding: 12, backgroundColor: '#F7F7F7' },

  // Media
  mediaPreview: { position: 'relative', marginBottom: 16, borderRadius: 12, overflow: 'hidden' },
  mediaPreviewImage: { width: '100%', height: 200, borderRadius: 12 },
  mediaPreviewRemove: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 16, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  mediaPreviewRemoveText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  mediaPreviewBadge: { position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 10, paddingVertical: 4, paddingHorizontal: 10 },
  mediaPreviewBadgeText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  mediaRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  mediaBtn: { flex: 1, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 12, paddingVertical: 10, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)' },
  mediaBtnSelected: { borderColor: '#FF4458', backgroundColor: '#FFF0F0' },
  mediaBtnIcon: { fontSize: 22, marginBottom: 4 },
  mediaBtnText: { fontSize: 11, color: '#555', fontWeight: '600', textAlign: 'center' },

  // Mood / Zone selectors
  moodLabel: { fontSize: 13, fontWeight: '700', color: '#333', marginBottom: 8 },
  moodRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  moodBtn: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)' },
  moodEmoji: { fontSize: 20, marginBottom: 2 },
  moodBtnLabel: { fontSize: 10, color: '#555', fontWeight: '600' },
  zoneRow: { flexDirection: 'row', gap: 8, paddingBottom: 16 },
  zoneChip: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)' },
  zoneChipActive: { backgroundColor: '#FF4458', borderColor: '#FF4458' },
  zoneChipText: { fontSize: 13, color: '#555', fontWeight: '500' },
  zoneChipTextActive: { color: '#fff' },
  postBoxActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 },
  cancelBtn: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', backgroundColor: 'rgba(255,255,255,0.8)' },
  cancelBtnText: { fontSize: 14, color: '#666', fontWeight: '600' },
  pulseBtn: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20, minWidth: 120, alignItems: 'center', justifyContent: 'center' },
  pulseBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  // Feed Card
  pulseCard: { backgroundColor: '#fff', marginHorizontal: 12, marginBottom: 10, borderRadius: 16, padding: 16, borderLeftWidth: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12 },
  cardAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  cardAvatarText: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  cardMeta: { flex: 1 },
  cardNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  cardName: { fontSize: 15, fontWeight: '700', color: '#333' },
  pulseScoreBadge: { borderRadius: 10, paddingVertical: 2, paddingHorizontal: 8 },
  pulseScoreText: { fontSize: 11, fontWeight: '700' },
  cardSubRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  cardUsername: { fontSize: 12, color: '#888' },
  cardDot: { fontSize: 12, color: '#ccc' },
  cardTime: { fontSize: 12, color: '#888' },
  cardZone: { fontSize: 12, fontWeight: '600' },
  orbitBtn: { borderWidth: 1, borderColor: '#FF4458', borderRadius: 20, paddingVertical: 4, paddingHorizontal: 10 },
  orbitBtnActive: { backgroundColor: '#FFF0F0' },
  orbitBtnText: { fontSize: 11, color: '#FF4458', fontWeight: '700' },
  deletePostBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  deletePostBtnText: { fontSize: 18 },
  cardContent: { fontSize: 15, color: '#333', lineHeight: 24, marginBottom: 12 },
  postMediaContainer: { marginBottom: 12, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  postMediaImage: { width: '100%', height: 220, borderRadius: 12 },
  expandHint: { position: 'absolute', bottom: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 10, paddingVertical: 3, paddingHorizontal: 8 },
  expandHintText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  videoPlaceholder: { height: 180, backgroundColor: '#1a1a2e', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  videoPlayIcon: { fontSize: 48, marginBottom: 8 },
  videoPlayText: { color: '#fff', fontSize: 14, fontWeight: '600' },

  // Vibe Summary
  vibeSummary: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  vibeEmojis: { fontSize: 16 },
  vibeSummaryText: { fontSize: 13, color: '#888' },
  vibeSummaryDot: { fontSize: 13, color: '#ccc' },
  cardActions: { flexDirection: 'row', justifyContent: 'space-between' },
  actionBtn: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8 },
  actionBtnActive: { backgroundColor: '#FFF0F0' },
  actionBtnText: { fontSize: 12, color: '#555', fontWeight: '600' },
  vibePanel: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f5f5f5' },
  vibePanelBtn: { alignItems: 'center', backgroundColor: '#f5f5f5', borderRadius: 12, padding: 10, width: '30%', borderWidth: 1, borderColor: '#eee' },
  vibePanelEmoji: { fontSize: 26, marginBottom: 4 },
  vibePanelLabel: { fontSize: 11, color: '#555', fontWeight: '600', marginBottom: 2 },
  vibePanelCount: { fontSize: 12, fontWeight: '700' },

  // Comments
  commentsSection: { marginTop: 12, borderTopWidth: 1, borderTopColor: '#f5f5f5', paddingTop: 12 },
  noComments: { fontSize: 13, color: '#999', textAlign: 'center', marginBottom: 12 },
  commentRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  commentAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  commentAvatarText: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
  commentBubble: { flex: 1, backgroundColor: '#f5f5f5', borderRadius: 12, padding: 10 },
  commentUsername: { fontSize: 12, fontWeight: '700', color: '#FF4458', marginBottom: 2 },
  commentText: { fontSize: 14, color: '#333' },
  commentTime: { fontSize: 11, color: '#999', marginTop: 4 },
  commentInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  commentInput: { flex: 1, height: 36, borderWidth: 1, borderColor: '#eee', borderRadius: 18, paddingHorizontal: 14, fontSize: 14, backgroundColor: '#f5f5f5', color: '#333' },
  commentSendBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  commentSendBtnText: { fontSize: 16, color: '#fff', fontWeight: '700' },

  // Tab content
  tabContent: { padding: 16, paddingBottom: 40 },
  tabTitle: { fontSize: 22, fontWeight: 'bold', color: '#333', marginBottom: 6 },
  tabSubtitle: { fontSize: 14, color: '#666', marginBottom: 20, lineHeight: 22 },

  // Zones
  zoneCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#f0f0f0' },
  zoneCardActive: { borderColor: '#FF4458', backgroundColor: '#FFF8F8' },
  zoneCardLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  zoneCardIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },
  zoneCardEmoji: { fontSize: 24 },
  zoneCardInfo: { flex: 1 },
  zoneCardName: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 2 },
  zoneCardMembers: { fontSize: 12, color: '#888' },
  zoneCardStatus: { borderWidth: 1, borderColor: '#FF4458', borderRadius: 20, paddingVertical: 4, paddingHorizontal: 12, marginLeft: 8 },
  zoneCardStatusActive: { backgroundColor: '#FF4458' },
  zoneCardStatusText: { fontSize: 12, color: '#FF4458', fontWeight: '700' },
  zoneCardStatusTextActive: { color: '#fff' },

  // Market
  listItemBtn: { backgroundColor: '#FF4458', borderRadius: 12, height: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  listItemBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  listingBox: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#f0f0f0' },
  listingInput: { borderWidth: 1, borderColor: '#eee', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: '#333', marginBottom: 12, backgroundColor: '#fafafa', textAlignVertical: 'top' },
  marketCard: { backgroundColor: '#fff', borderRadius: 16, marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#f0f0f0' },
  marketCardImage: { width: '100%', height: 200 },
  marketCardImagePlaceholder: { width: '100%', height: 120, backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center' },
  marketCardInfo: { padding: 14 },
  marketCardTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 4 },
  marketCardPrice: { fontSize: 18, fontWeight: 'bold', color: '#FF4458', marginBottom: 6 },
  marketCardDesc: { fontSize: 13, color: '#666', marginBottom: 10, lineHeight: 20 },
  marketCardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  marketCardSeller: { fontSize: 13, color: '#888' },
  contactBtn: { backgroundColor: '#FF4458', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 14 },
  contactBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  deleteListingBtn: { backgroundColor: '#f5f5f5', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 14, borderWidth: 1, borderColor: '#eee' },
  deleteListingBtnText: { color: '#888', fontSize: 13, fontWeight: '600' },

  // Explore
  searchBarContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 24, borderWidth: 1, borderColor: '#eee', marginBottom: 16 },
  searchInput: { flex: 1, height: 48, paddingHorizontal: 20, fontSize: 15, color: '#333' },
  discoverTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginTop: 8, marginBottom: 12 },
  trendingItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: '#f0f0f0' },
  trendingTag: { fontSize: 15, fontWeight: '700', color: '#FF4458' },
  trendingCount: { fontSize: 13, color: '#888' },
  creatorCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 10, gap: 12, borderWidth: 1, borderColor: '#f0f0f0' },
  creatorAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  creatorAvatarText: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  creatorInfo: { flex: 1 },
  creatorName: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 2 },
  creatorFollowers: { fontSize: 13, color: '#888' },
  orbitCreatorBtn: { borderWidth: 1, borderColor: '#FF4458', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 14 },
  orbitCreatorBtnText: { fontSize: 13, color: '#FF4458', fontWeight: '700' },

  // Feature cards in social mode
  featureSection: { marginTop: 16, paddingHorizontal: 16 },
  featureTitle: { fontSize: 18, fontWeight: '800', color: '#111' },
  featureSubtitle: { fontSize: 13, color: '#666', marginTop: 4, lineHeight: 20 },
  featureCard: { width: 230, marginRight: 16, borderRadius: 24, padding: 18, shadowColor: '#000', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.08, shadowRadius: 22, elevation: 6, borderWidth: 1, borderColor: 'rgba(0,0,0,0.04)' },
  featureCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  featureCardIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 0 },
  featureEmoji: { fontSize: 28, marginBottom: 0 },
  featureCardBadge: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)' },
  featureCardBadgeText: { fontSize: 11, fontWeight: '700', color: '#333', letterSpacing: 0.3 },
  featureCardTitle: { fontSize: 16, fontWeight: '800', color: '#111', marginBottom: 8 },
  featureCardSubtitle: { fontSize: 13, color: '#555', lineHeight: 20, marginBottom: 18 },
  featureCardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  featureCardActionText: { fontSize: 12, fontWeight: '800' },
  featureCardActionIcon: { fontSize: 14, fontWeight: '800' },

  // Bottom Nav
  bottomNav: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#f0f0f0', paddingVertical: 8, paddingBottom: 20 },
  bottomNavItem: { flex: 1, alignItems: 'center', gap: 2 },
  bottomNavIcon: { fontSize: 22 },
  bottomNavIconActive: { transform: [{ scale: 1.1 }] },
  bottomNavLabel: { fontSize: 10, color: '#888', fontWeight: '600' },
  bottomNavLabelActive: { color: '#FF4458', fontWeight: '700' },
});