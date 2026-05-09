import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const MOMENTS = [
  {
    id: '1',
    title: 'One Year Ago Today 🎉',
    date: 'May 9, 2025',
    content: 'You joined Pivvo and started your journey!! Look how far you have come!!',
    type: 'milestone',
  },
  {
    id: '2',
    title: 'Your First Match!! 💘',
    date: 'May 15, 2025',
    content: 'You matched with Sarah for the first time!! That was a special day!!',
    type: 'match',
  },
  {
    id: '3',
    title: 'First Post 📱',
    date: 'May 20, 2025',
    content: 'You shared your first post on Pivvo Social and got 12 likes!!',
    type: 'social',
  },
];

export default function Moments() {
  const router = useRouter();

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'milestone': return '#FFD700';
      case 'match': return '#FF4458';
      case 'social': return '#1877F2';
      default: return '#FF4458';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'milestone': return '🏆';
      case 'match': return '💘';
      case 'social': return '👥';
      default: return '⭐';
    }
  };

  return (
    <View style={styles.container}>

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>✨ Pivvo Moments</Text>
        <View style={{ width: 60 }} />
      </View>

      <Text style={styles.subtitle}>
        Relive your best memories on Pivvo!!
      </Text>

      <ScrollView showsVerticalScrollIndicator={false}>
        {MOMENTS.map(moment => (
          <View key={moment.id}
            style={[styles.momentCard,
              { borderLeftColor: getTypeColor(moment.type) }]}>
            <View style={styles.momentHeader}>
              <Text style={styles.momentIcon}>
                {getTypeIcon(moment.type)}
              </Text>
              <View>
                <Text style={styles.momentTitle}>{moment.title}</Text>
                <Text style={styles.momentDate}>{moment.date}</Text>
              </View>
            </View>
            <Text style={styles.momentContent}>{moment.content}</Text>
            <TouchableOpacity style={[styles.shareBtn,
              { borderColor: getTypeColor(moment.type) }]}>
              <Text style={[styles.shareBtnText,
                { color: getTypeColor(moment.type) }]}>
                Share Memory ↗
              </Text>
            </TouchableOpacity>
          </View>
        ))}

        <View style={styles.emptyFuture}>
          <Text style={styles.emptyIcon}>📅</Text>
          <Text style={styles.emptyTitle}>More moments coming!!</Text>
          <Text style={styles.emptyText}>
            Keep using Pivvo and your best memories will appear here!!
          </Text>
        </View>
      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backText: {
    fontSize: 16,
    color: '#FF4458',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
    marginBottom: 24,
    textAlign: 'center',
  },
  momentCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderLeftWidth: 4,
  },
  momentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  momentIcon: {
    fontSize: 32,
  },
  momentTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },
  momentDate: {
    fontSize: 13,
    color: '#999',
  },
  momentContent: {
    fontSize: 15,
    color: '#555',
    lineHeight: 22,
    marginBottom: 16,
  },
  shareBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignSelf: 'flex-start',
  },
  shareBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyFuture: {
    alignItems: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
});