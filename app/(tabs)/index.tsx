import React, { useEffect, useState } from 'react';
import { Alert, FlatList, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import VisitorForm from '../../components/VisitorForm';
import { db, initDB } from '../../db';

export default function App() {
  const [visitors, setVisitors] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, activeDays: 0, popular: '-' });
  const [currentScreen, setCurrentScreen] = useState<'list' | 'form'>('list');
  const [editingVisitor, setEditingVisitor] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    initDB();
    refreshData();
  }, []);

  const refreshData = (search = searchQuery) => {
    const term = `%${search}%`;
    const listRows = db.getAllSync(`
      SELECT visitors.*, memberships.name as membershipName,
      CAST(julianday(visitors.expiryDate) - julianday('now') + 1 AS INTEGER) as daysLeft
      FROM visitors
      JOIN memberships ON visitors.membershipId = memberships.id
      WHERE visitors.fullName LIKE ? OR visitors.phone LIKE ?
    `, [term, term]);
    setVisitors(listRows);

    const allRows: any[] = db.getAllSync(`
      SELECT memberships.name as membershipName,
      CAST(julianday(visitors.expiryDate) - julianday('now') + 1 AS INTEGER) as daysLeft
      FROM visitors
      JOIN memberships ON visitors.membershipId = memberships.id
    `);

    if (allRows.length === 0) {
      setStats({ total: 0, activeDays: 0, popular: '-' });
      return;
    }

    const total = allRows.length;
    const activeDays = allRows.reduce((sum, v) => sum + (v.daysLeft > 0 ? v.daysLeft : 0), 0);
    
    const counts: any = {};
    let maxCount = 0;
    let popular = '-';
    allRows.forEach(v => {
      counts[v.membershipName] = (counts[v.membershipName] || 0) + 1;
      if (counts[v.membershipName] > maxCount) {
        maxCount = counts[v.membershipName];
        popular = v.membershipName;
      }
    });
    setStats({ total, activeDays, popular });
  };

  const handleDelete = (id: number) => {
    Alert.alert("Видалення", "Видалити клієнта?", [
      { text: "Скасувати" },
      { text: "Видалити", style: "destructive", onPress: () => {
          db.runSync('DELETE FROM visitors WHERE id = ?', [id]);
          refreshData(); 
        }
      }
    ]);
  };

  if (currentScreen === 'form') {
    return <VisitorForm visitor={editingVisitor} onClose={() => { setCurrentScreen('list'); refreshData(); }} />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.mainTitle}>🏋️‍♂️ Мій Спортзал</Text>

      {/* Дашборд із глобальною аналітикою */}
      <View style={styles.dashboardCard}>
        <Text style={styles.dashboardTitle}>📊 Загальна статистика</Text>
        <View style={styles.dashboardRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Клієнтів</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{stats.activeDays}</Text>
            <Text style={styles.statLabel}>Активних днів</Text>
          </View>
        </View>
        <Text style={styles.popularText}>🏆 Популярний: <Text style={{fontWeight: 'bold'}}>{stats.popular}</Text></Text>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍 Пошук за ім'ям або телефоном..."
          value={searchQuery}
          onChangeText={(text) => {
            setSearchQuery(text);
            refreshData(text); 
          }}
        />
      </View>

      <FlatList
        data={visitors}
        keyExtractor={(item: any) => item.id.toString()}
        contentContainerStyle={{ paddingBottom: 100, paddingHorizontal: 15 }}
        renderItem={({ item }: any) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardName} numberOfLines={1}>{item.fullName}</Text>
              <Text style={styles.badge}>{item.membershipName}</Text>
            </View>
            <Text style={styles.cardInfo}>📞 {item.phone}</Text>
            <Text style={[styles.cardInfo, { color: item.daysLeft <= 3 ? '#FF3B30' : '#34C759', fontWeight: 'bold' }]}>
              ⏳ {item.daysLeft > 0 ? `Лишилося днів: ${item.daysLeft}` : "Термін вичерпано"}
            </Text>

            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => { setEditingVisitor(item); setCurrentScreen('form'); }}>
                <Text style={styles.editText}>✏️ Редагувати</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item.id)}>
                <Text style={styles.deleteText}>🗑 Видалити</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={() => { setEditingVisitor(null); setCurrentScreen('form'); }}>
        <Text style={styles.fabText}>+ Додати клієнта</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  mainTitle: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginVertical: 10, color: '#1C1C1E' },
  dashboardCard: { backgroundColor: '#1C1C1E', marginHorizontal: 15, marginBottom: 15, padding: 15, borderRadius: 16 },
  dashboardTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 10 },
  dashboardRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  statBox: { backgroundColor: '#2C2C2E', padding: 10, borderRadius: 10, flex: 1, marginHorizontal: 5, alignItems: 'center' },
  statValue: { color: '#32D74B', fontSize: 24, fontWeight: '800' },
  statLabel: { color: '#8E8E93', fontSize: 12, marginTop: 4 },
  popularText: { color: '#E5E5EA', fontSize: 14, textAlign: 'center', marginTop: 5 },
  searchContainer: { paddingHorizontal: 15, marginBottom: 15 },
  searchInput: { backgroundColor: '#E5E5EA', padding: 12, borderRadius: 10, fontSize: 16 },
  card: { backgroundColor: '#fff', marginBottom: 15, padding: 15, borderRadius: 16, elevation: 3 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardName: { fontSize: 18, fontWeight: 'bold', color: '#1C1C1E', flex: 1 },
  badge: { backgroundColor: '#E5E5EA', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, fontSize: 12 },
  cardInfo: { fontSize: 15, color: '#3A3A3C', marginBottom: 6 },
  actionsRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10, borderTopWidth: 1, borderColor: '#F2F2F7', paddingTop: 12 },
  actionBtn: { marginLeft: 20 },
  editText: { color: '#007AFF', fontSize: 15, fontWeight: '600' },
  deleteText: { color: '#FF3B30', fontSize: 15, fontWeight: '600' },
  fab: { position: 'absolute', bottom: 40, alignSelf: 'center', backgroundColor: '#007AFF', paddingVertical: 15, paddingHorizontal: 30, borderRadius: 30 },
  fabText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});