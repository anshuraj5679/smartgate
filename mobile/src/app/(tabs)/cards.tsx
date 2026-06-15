import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, Modal, TextInput } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { Plus, Trash2, Edit2, CreditCard } from 'lucide-react-native';
import { RFIDCard } from '../../types';
import { useAuthStore } from '../../store/auth-store';

export default function CardsScreen() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCard, setEditingCard] = useState<RFIDCard | null>(null);
  const [cardName, setCardName] = useState('');
  const [cardUid, setCardUid] = useState('');

  const { data: cards, isLoading } = useQuery({
    queryKey: ['rfid-cards'],
    queryFn: async () => {
      const { data } = await supabase
        .from('rfid_cards')
        .select('*')
        .order('created_at', { ascending: false });
      return (data as RFIDCard[]) || [];
    },
  });

  const upsertCardMutation = useMutation({
    mutationFn: async () => {
      if (!cardName || !cardUid) {
        throw new Error('Please fill in all fields');
      }
      if (editingCard) {
        const { error } = await supabase
          .from('rfid_cards')
          .update({ card_name: cardName, uid: cardUid })
          .eq('id', editingCard.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('rfid_cards')
          .insert({ card_name: cardName, uid: cardUid, user_id: user?.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rfid-cards'] });
      closeModal();
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message);
    },
  });

  const deleteCardMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('rfid_cards').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rfid-cards'] });
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message);
    },
  });

  const closeModal = () => {
    setModalVisible(false);
    setEditingCard(null);
    setCardName('');
    setCardUid('');
  };

  const openEditModal = (card: RFIDCard) => {
    setEditingCard(card);
    setCardName(card.card_name);
    setCardUid(card.uid);
    setModalVisible(true);
  };

  const renderItem = ({ item }: { item: RFIDCard }) => (
    <View className="bg-slate-900 p-4 rounded-2xl border border-slate-800 mb-4 flex-row justify-between items-center">
      <View className="flex-row items-center flex-1">
        <View className="bg-blue-600/20 p-3 rounded-xl mr-4">
          <CreditCard size={24} color="#3b82f6" />
        </View>
        <View className="flex-1">
          <Text className="text-white font-bold text-lg">{item.card_name}</Text>
          <Text className="text-slate-400 text-xs">UID: {item.uid}</Text>
        </View>
      </View>
      <View className="flex-row gap-2">
        <TouchableOpacity className="p-2" onPress={() => openEditModal(item)}>
          <Edit2 size={20} color="#64748b" />
        </TouchableOpacity>
        <TouchableOpacity className="p-2" onPress={() => {
          Alert.alert('Delete Card', 'Are you sure you want to delete this card?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => deleteCardMutation.mutate(item.id) }
          ]);
        }}>
          <Trash2 size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-slate-950 p-4">
      <FlatList
        data={cards}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        refreshing={isLoading}
        onRefresh={() => queryClient.invalidateQueries({ queryKey: ['rfid-cards'] })}
        ListEmptyComponent={
          <View className="flex-1 justify-center items-center mt-20">
            <CreditCard size={48} color="#1e293b" />
            <Text className="text-slate-500 mt-4 text-lg">No RFID cards registered</Text>
          </View>
        }
      />

      <TouchableOpacity 
        className="absolute bottom-6 right-6 bg-blue-600 w-14 h-14 rounded-full justify-center items-center shadow-lg"
        onPress={() => setModalVisible(true)}
      >
        <Plus size={30} color="white" />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-slate-900 p-6 rounded-t-3xl border-t border-slate-800">
            <Text className="text-white text-xl font-bold mb-6">
              {editingCard ? 'Edit RFID Card' : 'Add New RFID Card'}
            </Text>

            <View className="mb-4">
              <Text className="text-slate-400 mb-2">Card Name</Text>
              <TextInput
                className="bg-slate-950 text-white p-4 rounded-xl border border-slate-800"
                placeholder="e.g. My Keycard"
                placeholderTextColor="#64748b"
                value={cardName}
                onChangeText={setCardName}
              />
            </View>

            <View className="mb-8">
              <Text className="text-slate-400 mb-2">RFID UID</Text>
              <TextInput
                className="bg-slate-950 text-white p-4 rounded-xl border border-slate-800"
                placeholder="e.g. 1A 2B 3C 4D"
                placeholderTextColor="#64748b"
                value={cardUid}
                onChangeText={setCardUid}
              />
            </View>

            <View className="flex-row gap-3">
              <TouchableOpacity className="flex-1 bg-slate-800 p-4 rounded-xl items-center" onPress={closeModal}>
                <Text className="text-white font-bold">Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                className="flex-1 bg-blue-600 p-4 rounded-xl items-center" 
                onPress={() => upsertCardMutation.mutate()}
              >
                <Text className="text-white font-bold">Save Card</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
