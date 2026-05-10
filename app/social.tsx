import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebaseConfig';

const DUMMY_POSTS = [
  {
    id: '1',
    username: 'Amara Osei',
    avatar: 'A',
    time: '2 hours ago',
    privacy: '🌍',
    content: 'Nairobi sunsets never get old. There\'s a stillness in the sky that reminds you to breathe. 🌅',
    hasImage: true,
    reactions: 142,
    comments: [
      { id: '1', username: 'Kemi', text: 'So beautiful!! 😍', time: '1h' },
      { id: '2', username: 'Brian', text: 'Nairobi never misses!!', time: '45m' },
    ],
    vibed: false,
    showComments: false,
  },
  {
    id: '2',
    username: 'David Kimani',
    avatar: 'D',
    time: '5 hours ago',
    privacy: '🔒',
    content: 'Slowed down and shot an entire series on film. Some things just feel different without a screen between you and the moment. 📸',
    hasImage: true,
    reactions: 89,
    comments: [
      { id: '1', username: 'Amara', text: 'This is art!! 📸', time: '3h' },
    ],
    vibed: false,
    showComments: false,
  },
  {
    id: '3',
    username: 'Brian Otieno',
    avatar: 'B',
    time: '8 hours ago',
    privacy: '🌍',
    content: 'Just finished building something I\'m really proud of!! The grind is real but so is the reward!! 🚀',
    hasImage: false,
    reactions: 203,
    comments: [],
    vibed: false,
    showComments: false,
  },
  {
    id: '4',
    username: 'Grace Wanjiru',
    avatar: 'G',
    time: '12 hours ago',
    privacy: '🌍',
    content: 'Dancing through life one step at a time!! 💃 Nothing beats a good Saturday morning!!',
    hasImage: false,
    reactions: 67,
    comments: [],
    vibed: false,
    showComments: false,
  },
];

const SUGGESTIONS = [
  { id: '1', name: 'Kemi Adeyemi', connections: 5, connected: false },
  { id: '2', name: 'Grace Wanjiru', connections: 3, connected: false },
  { id: '3', name: 'James Mwangi', connections: 7, connected: false },
];

const STORIES = [
  { id: '1', name: 'Your Story', avatar: '+', isYou: true },
  { id: '2', name: 'Amara', avatar: 'A' },
  { id: '3', name: 'David', avatar: 'D' },
  { id: '4', name: 'Kemi', avatar: 'K' },
  { id: '5', name: 'Grace', avatar: 'G' },
  { id: '6', name: 'James', avatar: 'J' },
];

export default function Social() {
  const [posts, setPosts] = useState(DUMMY_POSTS);
  const [suggestions, setSuggestions] = useState(SUGGESTIONS);
  const [activeTab, setActiveTab] = useState('HOME');
  const [showPostBox, setShowPostBox] = useState(false);
  const [newPost, setNewPost] = useState('');
  const [postType, setPostType] = useState('');
  const [commentInputs, setCommentInputs] = useState<{ [key: string]: string }>({});
  const router = useRouter();
  const user = auth.currentUser;

  const handleVibe = (id: string) => {
    setPosts(posts.map(post =>
      post.id === id
        ? { ...post, vibed: !post.vibed, reactions: post.vibed ? post.reactions - 1 : post.reactions + 1 }
        : post
    ));
  };

  const handleConnect = (id: string) => {
    setSuggestions(suggestions.map(s =>
      s.id === id ? { ...s, connected: !s.connected } : s
    ));
  };

  const handlePassOn = (post: any) => {
    const shared = {
      id: Date.now().toString(),
      username: user?.displayName || 'Pivvo User',
      avatar: (user?.displayName?.[0] || 'P').toUpperCase(),
      time: 'Just now',
      privacy: '🌍',
      content: `↗️ Passing on from ${post.username}: "${post.content}"`,
      hasImage: false,
      reactions: 0,
      comments: [],
      vibed: false,
      showComments: false,
    };
    setPosts([shared, ...posts]);
    Alert.alert('Passed On!!', 'Post shared to your feed!! ↗️');
  };

  const toggleComments = (id: string) => {
    setPosts(posts.map(post =>
      post.id === id
        ? { ...post, showComments: !post.showComments }
        : post
    ));
  };

  const handleAddComment = (postId: string) => {
    const text = commentInputs[postId];
    if (!text?.trim()) return;
    setPosts(posts.map(post =>
      post.id === postId
        ? {
          ...post,
          comments: [...post.comments, {
            id: Date.now().toString(),
            username: user?.displayName || 'You',
            text,
            time: 'now',
          }],
        }
        : post
    ));
    setCommentInputs({ ...commentInputs, [postId]: '' });
  };

  const handlePost = () => {
    if (!newPost.trim()) return;
    const post = {
      id: Date.now().toString(),
      username: user?.displayName || 'Pivvo User',
      avatar: (user?.displayName?.[0] || 'P').toUpperCase(),
      time: 'Just now',
      privacy: '🌍',
      content: newPost,
      hasImage: false,
      reactions: 0,
      comments: [],
      vibed: false,
      showComments: false,
    };
    setPosts([post, ...posts]);
    setNewPost('');
    setShowPostBox(false);
    setPostType('');
    Alert.alert('Posted!!', 'Your post is live!! 🎉');
  };

  const renderTabContent = () => {
    if (activeTab === 'CIRCLES') {
      return (
        <View style={styles.tabContent}>
          <Text style={styles.tabContentTitle}>👥 Your Circles</Text>
          {['Nairobi Tech 🖥️', 'Photography Ke 📸', 'Music Lovers 254 🎵', 'Foodies Kenya 🍽️'].map(group => (
            <View key={group} style={styles.groupCard}>
              <View style={styles.groupAvatar}>
                <Text style={styles.groupAvatarText}>{group[0]}</Text>
              </View>
              <View style={styles.groupInfo}>
                <Text style={styles.groupName}>{group}</Text>
                <Text style={styles.groupMembers}>
                  {Math.floor(Math.random() * 500 + 100)} members
                </Text>
              </View>
              <TouchableOpacity
                style={styles.joinBtn}
                onPress={() => Alert.alert('Joined!!', `Welcome to ${group}!! 🎉`)}>
                <Text style={styles.joinBtnText}>Join</Text>
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity
            style={styles.createGroupBtn}
            onPress={() => Alert.alert('Create Circle', 'Circle creation coming soon!! 🔥')}>
            <Text style={styles.createGroupBtnText}>+ Create Circle</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (activeTab === 'EXPLORE') {
      return (
        <View style={styles.tabContent}>
          <Text style={styles.tabContentTitle}>🔍 Explore</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search people, posts, circles..."
            placeholderTextColor="#999"
          />
          <Text style={styles.trendingTitle}>🔥 Trending in Kenya</Text>
          {['#NairobiSunsets', '#KenyanBuilders', '#Pivvo254', '#AfricanTech', '#Nairobi'].map(tag => (
            <TouchableOpacity key={tag} style={styles.trendingTag}>
              <Text style={styles.trendingTagText}>{tag}</Text>
              <Text style={styles.trendingTagCount}>
                {Math.floor(Math.random() * 1000 + 100)} posts
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    if (activeTab === 'REELS') {
      return (
        <View style={styles.tabContent}>
          <Text style={styles.tabContentTitle}>🎬 Reels</Text>
          {['Amara Osei', 'David Kimani', 'Grace Wanjiru'].map((name, i) => (
            <View key={i} style={styles.reelCard}>
              <View style={styles.reelPlaceholder}>
                <TouchableOpacity
                  onPress={() => Alert.alert('Reels', 'Video playback coming soon!! 🎬')}>
                  <Text style={styles.reelIcon}>▶️</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.reelInfo}>
                <Text style={styles.reelUsername}>@{name.toLowerCase().replace(' ', '_')}</Text>
                <Text style={styles.reelViews}>{Math.floor(Math.random() * 10000 + 1000)} views</Text>
              </View>
            </View>
          ))}
        </View>
      );
    }

    return (
      <>
        {/* Stories */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.storiesRow}>
          {STORIES.map(story => (
            <TouchableOpacity
              key={story.id}
              style={styles.storyItem}
              onPress={() => Alert.alert(
                story.isYou ? 'Add Story' : `${story.name}'s Story`,
                story.isYou ? 'Story creation coming soon!!' : `Viewing ${story.name}'s story!!`
              )}>
              <View style={[styles.storyAvatar, story.isYou && styles.storyAvatarYou]}>
                <Text style={styles.storyAvatarText}>{story.avatar}</Text>
              </View>
              <Text style={styles.storyName}>{story.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Create Post Bar */}
        <View style={styles.createPostBar}>
          <View style={styles.createPostAvatar}>
            <Text style={styles.createPostAvatarText}>
              {user?.displayName?.[0]?.toUpperCase() || 'P'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.createPostInput}
            onPress={() => {
              setPostType('Text');
              setShowPostBox(true);
            }}>
            <Text style={styles.createPostPlaceholder}>
              What's on your mind, {user?.displayName?.split(' ')[0] || 'friend'}?
            </Text>
          </TouchableOpacity>
        </View>

        {/* Post Type Buttons */}
        <View style={styles.postTypes}>
          {[
            { icon: '📡', label: 'Live' },
            { icon: '📷', label: 'Photo' },
            { icon: '😊', label: 'Mood' },
            { icon: '📍', label: 'Place' },
          ].map(type => (
            <TouchableOpacity
              key={type.label}
              style={[styles.postTypeBtn,
                postType === type.label && styles.postTypeBtnActive]}
              onPress={() => {
                setPostType(type.label);
                setShowPostBox(true);
              }}>
              <Text style={styles.postTypeIcon}>{type.icon}</Text>
              <Text style={styles.postTypeLabel}>{type.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Post Box */}
        {showPostBox && (
          <View style={styles.postBox}>
            <Text style={styles.postBoxTitle}>
              {postType === 'Photo' ? '📷 Share a Photo' :
               postType === 'Mood' ? '😊 Share your Mood' :
               postType === 'Place' ? '📍 Tag a Place' :
               postType === 'Live' ? '📡 Go Live' :
               '✏️ Create Post'}
            </Text>
            <TextInput
              style={styles.postInput}
              placeholder="What's on your mind?"
              placeholderTextColor="#999"
              value={newPost}
              onChangeText={setNewPost}
              multiline
              maxLength={500}
            />
            {postType === 'Photo' && (
              <TouchableOpacity
                style={styles.addMediaBtn}
                onPress={() => Alert.alert('Photo', 'Photo upload coming in next update!! 📷')}>
                <Text style={styles.addMediaBtnText}>📷 Add Photo / Video</Text>
              </TouchableOpacity>
            )}
            {postType === 'Place' && (
              <TouchableOpacity
                style={styles.addMediaBtn}
                onPress={() => Alert.alert('Location', 'Nairobi, Kenya 📍')}>
                <Text style={styles.addMediaBtnText}>📍 Tag Location</Text>
              </TouchableOpacity>
            )}
            {postType === 'Mood' && (
              <View style={styles.moodRow}>
                {['😊', '😍', '🔥', '😢', '😡', '🎉', '💪', '🙏'].map(mood => (
                  <TouchableOpacity
                    key={mood}
                    style={styles.moodBtn}
                    onPress={() => setNewPost(prev => prev + ' ' + mood)}>
                    <Text style={styles.moodEmoji}>{mood}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <View style={styles.postBoxActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setShowPostBox(false);
                  setPostType('');
                  setNewPost('');
                }}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.shareBtnBox}
                onPress={handlePost}>
                <Text style={styles.shareBtnText}>Share ↗</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* People in Your World */}
        <View style={styles.suggestionsCard}>
          <Text style={styles.suggestionsTitle}>PEOPLE IN YOUR WORLD</Text>
          {suggestions.map(s => (
            <View key={s.id} style={styles.suggestionRow}>
              <View style={styles.suggestionAvatar}>
                <Text style={styles.suggestionAvatarText}>{s.name[0]}</Text>
              </View>
              <View style={styles.suggestionInfo}>
                <Text style={styles.suggestionName}>{s.name}</Text>
                <Text style={styles.suggestionConnections}>
                  {s.connections} shared connections
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.connectBtn, s.connected && styles.connectedBtn]}
                onPress={() => handleConnect(s.id)}>
                <Text style={[styles.connectBtnText,
                  s.connected && styles.connectedBtnText]}>
                  {s.connected ? '✓ Connected' : 'Connect'}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Posts Feed */}
        {posts.map(post => (
          <View key={post.id} style={styles.postCard}>

            <View style={styles.postHeader}>
              <View style={styles.postAvatar}>
                <Text style={styles.postAvatarText}>{post.avatar}</Text>
              </View>
              <View style={styles.postMeta}>
                <Text style={styles.postUsername}>{post.username}</Text>
                <Text style={styles.postTime}>{post.time} · {post.privacy}</Text>
              </View>
              <TouchableOpacity
                onPress={() => Alert.alert(
                  'Post Options',
                  'What would you like to do?',
                  [
                    { text: '🔖 Save Post', onPress: () => Alert.alert('Saved!!', 'Post saved successfully!!') },
                    { text: '🚫 Report', onPress: () => router.push('/report' as any) },
                    { text: '🔕 Mute', onPress: () => Alert.alert('Muted!!', 'You won\'t see posts from this user!!') },
                    { text: 'Cancel', style: 'cancel' },
                  ]
                )}>
                <Text style={styles.postMore}>⋮</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.postContent}>{post.content}</Text>

            {post.hasImage && (
              <View style={styles.postImagePlaceholder}>
                <Text style={styles.postImageIcon}>🖼️</Text>
                <Text style={styles.postImageText}>Tap to view photo</Text>
              </View>
            )}

            <View style={styles.postStats}>
              <Text style={styles.postStatsText}>
                ❤️ {post.reactions} vibes
              </Text>
              <TouchableOpacity onPress={() => toggleComments(post.id)}>
                <Text style={styles.postStatsText}>
                  💬 {post.comments.length} comments
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.postActions}>
              <TouchableOpacity
                style={[styles.actionBtn, post.vibed && styles.actionBtnVibed]}
                onPress={() => handleVibe(post.id)}>
                <Text style={[styles.actionBtnText,
                  post.vibed && styles.actionBtnTextVibed]}>
                  {post.vibed ? '❤️ Vibed' : '🤍 Vibe'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => toggleComments(post.id)}>
                <Text style={styles.actionBtnText}>💬 Comment</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => handlePassOn(post)}>
                <Text style={styles.actionBtnText}>↗️ Pass on</Text>
              </TouchableOpacity>
            </View>

            {post.showComments && (
              <View style={styles.commentsSection}>
                {post.comments.length === 0 && (
                  <Text style={styles.noComments}>
                    No comments yet — be the first!! 😄
                  </Text>
                )}
                {post.comments.map(comment => (
                  <View key={comment.id} style={styles.commentRow}>
                    <View style={styles.commentAvatar}>
                      <Text style={styles.commentAvatarText}>
                        {comment.username[0]}
                      </Text>
                    </View>
                    <View style={styles.commentBubble}>
                      <Text style={styles.commentUsername}>{comment.username}</Text>
                      <Text style={styles.commentText}>{comment.text}</Text>
                      <Text style={styles.commentTime}>{comment.time}</Text>
                    </View>
                  </View>
                ))}
                <View style={styles.commentInputRow}>
                  <View style={styles.commentAvatar}>
                    <Text style={styles.commentAvatarText}>
                      {user?.displayName?.[0]?.toUpperCase() || 'P'}
                    </Text>
                  </View>
                  <TextInput
                    style={styles.commentInput}
                    placeholder="Write a comment..."
                    placeholderTextColor="#999"
                    value={commentInputs[post.id] || ''}
                    onChangeText={text =>
                      setCommentInputs({ ...commentInputs, [post.id]: text })}
                  />
                  <TouchableOpacity
                    style={styles.commentSendBtn}
                    onPress={() => handleAddComment(post.id)}>
                    <Text style={styles.commentSendBtnText}>↗</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

          </View>
        ))}
      </>
    );
  };

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.topHeader}>
        <Text style={styles.logo}>Pivvo</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => Alert.alert('Invite Friends', 'Copy your invite link and share with friends!! 🎉\npivvo.app/invite/jeff123')}>
            <Text style={styles.headerIconText}>👤+</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => router.push('/messages' as any)}>
            <Text style={styles.headerIconText}>💬</Text>
            <View style={styles.badge}><Text style={styles.badgeText}>2</Text></View>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => Alert.alert('Notifications', 'You have 5 new notifications!! 🔔')}>
            <Text style={styles.headerIconText}>🔔</Text>
            <View style={styles.badge}><Text style={styles.badgeText}>5</Text></View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {[
          { key: 'HOME', icon: '🏠' },
          { key: 'REELS', icon: '🎬' },
          { key: 'CIRCLES', icon: '👥' },
          { key: 'EXPLORE', icon: '🔍' },
        ].map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}>
            <Text style={styles.tabIcon}>{tab.icon}</Text>
            <Text style={[styles.tabLabel,
              activeTab === tab.key && styles.tabLabelActive]}>
              {tab.key}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {renderTabContent()}
      </ScrollView>

      {/* Bottom Nav */}
      <View style={styles.bottomNav}>
        {[
          { icon: '🏠', label: 'Home', route: '/social' },
          { icon: '▦', label: 'Feed', route: '/social' },
          { icon: '🎬', label: 'Reels', route: '/social' },
          { icon: '🛍️', label: 'Market', route: '/social' },
          { icon: '👤', label: 'Profile', route: '/social-profile' },
        ].map(item => (
          <TouchableOpacity
            key={item.label}
            style={styles.bottomNavItem}
            onPress={() => router.push(item.route as any)}>
            <Text style={styles.bottomNavIcon}>{item.icon}</Text>
            <Text style={styles.bottomNavLabel}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF0F0',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
  },
  logo: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF4458',
  },
  headerIcons: {
    flexDirection: 'row',
    gap: 16,
  },
  headerIcon: {
    position: 'relative',
  },
  headerIconText: {
    fontSize: 24,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#FF4458',
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
  },
  tabActive: {
    borderBottomWidth: 3,
    borderBottomColor: '#FF4458',
  },
  tabIcon: {
    fontSize: 20,
  },
  tabLabel: {
    fontSize: 10,
    color: '#888',
    fontWeight: '600',
    marginTop: 2,
  },
  tabLabelActive: {
    color: '#FF4458',
  },
  storiesRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  storyItem: {
    alignItems: 'center',
    marginRight: 16,
  },
  storyAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FF4458',
    marginBottom: 4,
  },
  storyAvatarYou: {
    backgroundColor: '#FFF0F0',
    borderColor: '#FF4458',
    borderStyle: 'dashed',
  },
  storyAvatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  storyName: {
    fontSize: 11,
    color: '#333',
    fontWeight: '500',
  },
  createPostBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    gap: 12,
    marginBottom: 4,
  },
  createPostAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  createPostAvatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  createPostInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#FFD0D0',
    borderRadius: 22,
    paddingHorizontal: 16,
    justifyContent: 'center',
    backgroundColor: '#FFF8F8',
  },
  createPostPlaceholder: {
    color: '#999',
    fontSize: 15,
  },
  postTypes: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 8,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
  },
  postTypeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF0F0',
    borderRadius: 20,
    paddingVertical: 8,
    gap: 4,
  },
  postTypeBtnActive: {
    backgroundColor: '#FFD0D0',
    borderWidth: 1,
    borderColor: '#FF4458',
  },
  postTypeIcon: {
    fontSize: 14,
  },
  postTypeLabel: {
    fontSize: 12,
    color: '#555',
    fontWeight: '600',
  },
  postBox: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 8,
    borderRadius: 16,
    marginHorizontal: 12,
    shadowColor: '#FF4458',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  postBoxTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FF4458',
    marginBottom: 12,
  },
  postInput: {
    fontSize: 15,
    color: '#333',
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FFD0D0',
    borderRadius: 12,
    padding: 12,
  },
  addMediaBtn: {
    borderWidth: 1,
    borderColor: '#FF4458',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
    marginBottom: 12,
    borderStyle: 'dashed',
  },
  addMediaBtnText: {
    color: '#FF4458',
    fontSize: 14,
    fontWeight: '600',
  },
  moodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  moodBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodEmoji: {
    fontSize: 24,
  },
  postBoxActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelBtnText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  shareBtnBox: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#FF4458',
  },
  shareBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  suggestionsCard: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#FFE0E0',
  },
  suggestionsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FF4458',
    letterSpacing: 1,
    marginBottom: 12,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  suggestionAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionAvatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  suggestionInfo: {
    flex: 1,
  },
  suggestionName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
  },
  suggestionConnections: {
    fontSize: 12,
    color: '#888',
  },
  connectBtn: {
    borderWidth: 1,
    borderColor: '#FF4458',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  connectBtnText: {
    color: '#FF4458',
    fontSize: 12,
    fontWeight: '700',
  },
  connectedBtn: {
    backgroundColor: '#FFF0F0',
  },
  connectedBtnText: {
    color: '#FF4458',
  },
  postCard: {
    backgroundColor: '#fff',
    marginBottom: 8,
    padding: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#FFE0E0',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  postAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  postAvatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  postMeta: {
    flex: 1,
  },
  postUsername: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
  },
  postTime: {
    fontSize: 12,
    color: '#888',
  },
  postMore: {
    fontSize: 22,
    color: '#888',
  },
  postContent: {
    fontSize: 15,
    color: '#333',
    lineHeight: 24,
    marginBottom: 12,
  },
  postImagePlaceholder: {
    height: 200,
    backgroundColor: '#FFF0F0',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FFD0D0',
  },
  postImageIcon: {
    fontSize: 48,
    opacity: 0.5,
  },
  postImageText: {
    fontSize: 14,
    color: '#FF4458',
    marginTop: 8,
    fontWeight: '500',
  },
  postStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
  },
  postStatsText: {
    fontSize: 13,
    color: '#888',
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  actionBtnVibed: {
    backgroundColor: 'rgba(255,68,88,0.08)',
  },
  actionBtnText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  actionBtnTextVibed: {
    color: '#FF4458',
  },
  commentsSection: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#FFE0E0',
    paddingTop: 12,
  },
  noComments: {
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
    marginBottom: 12,
  },
  commentRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentAvatarText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  commentBubble: {
    flex: 1,
    backgroundColor: '#FFF0F0',
    borderRadius: 12,
    padding: 10,
  },
  commentUsername: {
    fontSize: 13,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },
  commentText: {
    fontSize: 14,
    color: '#333',
  },
  commentTime: {
    fontSize: 11,
    color: '#999',
    marginTop: 4,
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  commentInput: {
    flex: 1,
    height: 36,
    borderWidth: 1,
    borderColor: '#FFD0D0',
    borderRadius: 18,
    paddingHorizontal: 12,
    fontSize: 14,
    backgroundColor: '#FFF8F8',
  },
  commentSendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentSendBtnText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '700',
  },
  tabContent: {
    padding: 16,
  },
  tabContentTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  groupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: '#FFE0E0',
  },
  groupAvatar: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupAvatarText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  groupInfo: {
    flex: 1,
  },
  groupName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
  },
  groupMembers: {
    fontSize: 12,
    color: '#888',
  },
  joinBtn: {
    borderWidth: 1,
    borderColor: '#FF4458',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  joinBtnText: {
    color: '#FF4458',
    fontSize: 13,
    fontWeight: '700',
  },
  createGroupBtn: {
    backgroundColor: '#FF4458',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  createGroupBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#FFD0D0',
    borderRadius: 22,
    paddingHorizontal: 16,
    fontSize: 15,
    backgroundColor: '#fff',
    marginBottom: 20,
    color: '#333',
  },
  trendingTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
  },
  trendingTag: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#FFE0E0',
  },
  trendingTagText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FF4458',
  },
  trendingTagCount: {
    fontSize: 13,
    color: '#888',
  },
  reelCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#FFE0E0',
  },
  reelPlaceholder: {
    height: 200,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reelIcon: {
    fontSize: 48,
  },
  reelInfo: {
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reelUsername: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  reelViews: {
    fontSize: 13,
    color: '#888',
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#FFE0E0',
    paddingVertical: 8,
    paddingBottom: 20,
  },
  bottomNavItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  bottomNavIcon: {
    fontSize: 22,
  },
  bottomNavLabel: {
    fontSize: 10,
    color: '#888',
    fontWeight: '600',
  },
});