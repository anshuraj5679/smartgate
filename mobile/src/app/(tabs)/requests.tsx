import React, { useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { Check, X, Clock, Radio } from 'lucide-react-native';
import { AccessRequest } from '../../types';
import { useAuthStore } from '../../store/auth-store';

export default function RequestsScreen() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const { data: requests, isLoading, error } = useQuery({
    queryKey: ['access-requests'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('access_requests')
        .select('*')
        .order('requested_at', { ascending: false });
      if (error) throw error;
      return (data as AccessRequest[]) || [];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel('access_requests_changes')
      .on(
        'postgres_changes',
        { event: '*', table: 'access_requests', schema: 'public' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['access-requests'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'approved' | 'denied' }) => {
      const { error } = await supabase
        .from('access_requests')
        .update({ status, approved_by: user?.id })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['access-requests'] });
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message);
    },
  });

  const renderItem = ({ item }: { item: AccessRequest }) => {
    if (!item) return null;

    let formattedDate = 'Unknown Time';
    try {
      if (item.requested_at) {
        formattedDate = new Date(item.requested_at).toLocaleString();
      }
    } catch (e) {}

    return (
      <View className="bg-slate-900 p-4 rounded-2xl border border-slate-800 mb-4">
        <View className="flex flex-row justify-between items-start mb-4">
          <View className="flex-1">
            <Text className="text-white font-bold text-lg">Access Request</Text>
            <Text className="text-slate-400 text-xs mt-1">UID: {item.uid || 'N/A'}</Text>
            <View className="flex flex-row items-center mt-2">
              <Clock size={12} color="#64748b" />
              <Text className="text-slate-400 text-xs ml-1">
                {formattedDate}
              </Text>
            </View>
          </View>
          <View className={`px-3 py-1 rounded-full ${
            item.status === 'pending' ? 'bg-blue-900/30' : 
            item.status === 'approved' ? 'bg-green-900/30' : 'bg-red-900/30'
          }`}>
            <Text className={`text-xs font-bold uppercase ${
              item.status === 'pending' ? 'text-blue-400' : 
              item.status === 'approved' ? 'text-green-400' : 'text-red-400'
            }`}>
              {item.status || 'pending'}
            </Text>
          </View>
        </View>

        {item.status === 'pending' && (
          <View className="flex flex-row gap-3">
            <TouchableOpacity 
              className="flex-1 bg-green-600 p-3 rounded-xl flex-row justify-center items-center"
              onPress={() => updateStatusMutation.mutate({ id: item.id, status: 'approved' })}
              disabled={updateStatusMutation.isPending}
            >
              <Check size={20} color="white" />
              <Text className="text-white font-bold ml-2">Approve</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              className="flex-1 bg-red-600 p-3 rounded-xl flex-row justify-center items-center"
              onPress={() => updateStatusMutation.mutate({ id: item.id, status: 'denied' })}
              disabled={updateStatusMutation.isPending}
            >
              <X size={20} color="white" />
              <Text className="text-white font-bold ml-2">Deny</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-slate-950 justify-center items-center">
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  if (error) {
    return (
      <View className="flex-1 bg-slate-950 justify-center items-center p-6">
        <Radio size={48} color="#ef4444" />
        <Text className="text-white text-lg font-bold mt-4 text-center">Connection Error</Text>
        <Text className="text-slate-400 text-center mt-2">Could not load access requests.</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-950 p-4">
      <FlatList
        data={requests}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        refreshing={isLoading}
        onRefresh={() => queryClient.invalidateQueries({ queryKey: ['access-requests'] })}
        ListEmptyComponent={
          <View className="flex-1 justify-center items-center mt-20">
            <Radio size={48} color="#1e293b" />
            <Text className="text-slate-500 mt-4 text-lg">No pending requests</Text>
          </View>
        }
      />
    </View>
  );
}
