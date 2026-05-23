import React, { useEffect, useState } from 'react';
import { Alert, Button, FlatList, Modal, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { db } from '../db';

export default function VisitorForm({ visitor, onClose }: any) {
  const [fullName, setFullName] = useState(visitor?.fullName || '');
  const [phone, setPhone] = useState(visitor?.phone || '+380');
  const [membershipId, setMembershipId] = useState<number | null>(visitor?.membershipId || null);
  const [days, setDays] = useState<number>(0);

  const [errors, setErrors] = useState({ fullName: false, phone: false, membershipId: false });
  const [memberships, setMemberships] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    const mems: any[] = db.getAllSync('SELECT * FROM memberships');
    setMemberships(mems);
    
    if (visitor) {
      const current = mems.find((m: any) => m.id === visitor.membershipId);
      if (current) setDays((current as any).days);
    }
  }, []);

  const handleSave = () => {
    const nameWords = fullName.trim().split(/\s+/);
    const isPhoneValid = /^\+380\d{9}$/.test(phone);
    
    const newErrors = {
      fullName: nameWords.length < 2,
      phone: !isPhoneValid,
      membershipId: !membershipId
    };

    setErrors(newErrors);

    if (newErrors.fullName || newErrors.phone || newErrors.membershipId) {
      Alert.alert("Перевірте дані", "ПІБ має містити щонайменше 2 слова. Телефон: +380...");
      return;
    }

    try {
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + days);
      const expiryStr = expiry.toISOString();

      if (visitor?.id) {
        db.runSync(
          'UPDATE visitors SET fullName = ?, phone = ?, membershipId = ?, expiryDate = ? WHERE id = ?',
          [fullName.trim(), phone, membershipId, expiryStr, visitor.id]
        );
      } else {
        db.runSync(
          'INSERT INTO visitors (fullName, phone, membershipId, expiryDate) VALUES (?, ?, ?, ?)',
          [fullName.trim(), phone, membershipId, expiryStr]
        );
      }
      onClose();
    } catch (e) {
      Alert.alert("Помилка", "Не вдалося зберегти запис.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={onClose}><Text style={styles.backBtn}>{"< Назад"}</Text></TouchableOpacity>
        <Text style={styles.title}>{visitor ? "Редагування" : "Новий клієнт"}</Text>
        <View style={{ width: 60 }} />
      </View>

      <View style={styles.form}>
        <TextInput 
          maxLength={40} 
          style={[styles.input, errors.fullName && styles.error]} 
          placeholder="Прізвище та Ім'я" 
          value={fullName} 
          onChangeText={setFullName} 
        />
        <TextInput 
          maxLength={13} 
          style={[styles.input, errors.phone && styles.error]} 
          placeholder="Телефон +380..." 
          value={phone} 
          keyboardType="phone-pad"
          onChangeText={setPhone} 
        />
        <TouchableOpacity 
          style={[styles.input, errors.membershipId && styles.error]} 
          onPress={() => setModalVisible(true)}
        >
          <Text style={{ color: membershipId ? '#000' : '#999', fontSize: 16 }}>
            {membershipId ? memberships.find(m => m.id === membershipId)?.name : "Оберіть абонемент"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Зберегти</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modal}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Оберіть абонемент</Text>
            <FlatList
              data={memberships}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.item} onPress={() => {
                  setMembershipId(item.id);
                  setDays(item.days);
                  setModalVisible(false);
                }}>
                  <Text style={styles.itemText}>{item.name}</Text>
                </TouchableOpacity>
              )}
            />
            <Button title="Закрити" onPress={() => setModalVisible(false)} color="red" />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  headerRow: { flexDirection: 'row', padding: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: '#E5E5EA' },
  backBtn: { color: '#007AFF', fontSize: 17 },
  title: { fontSize: 18, fontWeight: 'bold' },
  form: { padding: 20 },
  input: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#E5E5EA', fontSize: 16 },
  error: { borderColor: '#FF3B30', borderWidth: 2, backgroundColor: '#ffebe9' },
  saveBtn: { backgroundColor: '#34C759', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  modal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '50%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 15 },
  item: { padding: 20, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  itemText: { fontSize: 16, textAlign: 'center' }
});