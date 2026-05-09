import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebaseConfig';

const DUMMY_POSTS = [
  {
    id: '1',
    username: 'sarah_k',
    time: '2 mins ago',
    content: 'Just had the best coffee in Nairobi!! ☕🇰🇪',
    likes: 24,
    comments: 5,
    liked: false,
  },
  {
    id: '2',
    username: 'tech_jeff',
    time: '15 mins ago',
    content: 'Building something amazing today 🚀 Stay tuned!!',
    likes: 47,
    comments: 12,
    liked: false,
  },
  {
    id: '3',
    username: 'amara_254',
    time: '1 hour ago',
    content: 'Sunset views from Westlands 🌅 Nothing beats this!!',
    likes: 89,
    comments: 23,
    liked: false,
  },
  {
    id: '4',
    username: 'grace_photos',
    time: '2 hours ago',
    content: 'Photography walk around the city today 📸 So much beauty everywhere!!',
    likes: 156,
    comments: 34,
    liked: false,
  },
  {
    id: '5',
    username: 'nairobi_eats',
    time: '3 hours ago',
    content: 'Trying out this new restaurant in Westlands 🍽️ The nyama choma is absolutely fire!!',
    likes: 203,
    comments: 67,
    liked: false,
  },
];

export default function Social() {
  const [posts, setPosts] = useState(DUMMY_POSTS);
  const [newPost, setNewPost] = useState('');
  const [showPostBox, setShowPostBox] = useState(false);
  const router = useRouter();
  const user = auth.currentUser;

  const handleLike = (id: string) => {
    setPosts(posts.map(post =>
      post.id === id
        ? { ...post, liked: !post.liked, likes: post.liked ? post.likes - 1 : post.likes + 1 }
        : post
    ));
  };

  const handlePost = () => {
    if (!newPost.trim()) return;
    const post = {
      id: Date.now().toString(),
      username: user?.displayName || 'Pivvo User',
      time: 'Just now',
      content: newPost,
      likes: 0,
      comments: 0,
      liked: false,
    };
    setPosts([post, ...posts]);
    setNewPost('');
    setShowPostBox(false);
  };

  return (
    <View style={styles.container}>

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>👥 Social Mode</Text>
        <TouchableOpacity onPress={() => setShowPostBox(!showPostBox)}>
          <Text style={styles.postBtn}>+ Post</Text>
        </TouchableOpacity>
      </View>

      {showPostBox && (
        <View style={styles.postBox}>
          <TextInput
            style={styles.postInput}
            placeholder="What's on your mind?"
            value={newPost}
            onChangeText={setNewPost}
            multiline
            maxLength={280}
          />
          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handlePost}>
            <Text style={styles.submitBtnText}>Share</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView showsVerticalScrollIndicator={false}>
        {posts.map(post => (
          <View key={post.id} style={styles.postCard}>

            <View style={styles.postHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {post.username[0].toUpperCase()}
                </Text>
              </View>
              <View>
                <Text style={styles.postUsername}>{post.username}</Text>
                <Text style={styles.postTime}>{post.time}</Text>
              </View>
            </View>

            <Text style={styles.postContent}>{post.content}</Text>

            <View style={styles.postActions}>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => handleLike(post.id)}>
                <Text style={[styles.actionIcon, post.liked && styles.liked]}>
                  {post.liked ? '❤️' : '🤍'}
                </Text>
                <Text style={[styles.actionCount, post.liked && styles.liked]}>
                  {post.likes}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionBtn}>
                <Text style={styles.actionIcon}>💬</Text>
                <Text style={styles.actionCount}>{post.comments}</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionBtn}>
                <Text style={styles.actionIcon}>↗️</Text>
                <Text style={styles.actionCount}>Share</Text>
              </TouchableOpacity>
            </View>

          </View>
        ))}
      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4FF',
    padding: 20,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  backText: {
    fontSize: 16,
    color: '#1877F2',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  postBtn: {
    fontSize: 16,
    color: '#1877F2',
    fontWeight: '700',
  },
  postBox: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  postInput: {
    fontSize: 16,
    color: '#333',
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  submitBtn: {
    backgroundColor: '#1877F2',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  postCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1877F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  postUsername: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
  },
  postTime: {
    fontSize: 13,
    color: '#999',
  },
  postContent: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    marginBottom: 16,
  },
  postActions: {
    flexDirection: 'row',
    gap: 24,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionIcon: {
    fontSize: 20,
  },
  actionCount: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  liked: {
    color: '#FF4458',
  },
});