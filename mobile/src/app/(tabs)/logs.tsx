import React from 'react';
import { View, Text, FlatList } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { History, ShieldCheck, ShieldAlert, Radio } from 'lucide-react-native';
import { AccessLog } from '../../types';

export default function LogsScreen() {
  const queryClient = useQueryClient();

  const { data: logs, isLoading } = useQuery({
    queryKey: ['access-logs'],
    queryFn: async () => {
      const { data } = await supabase
        .from('access_logs')
        .select(`
          *,
          profiles (
            full_name
          )
        `)
        .order('created_at', { ascending: false });
      return (data as AccessLog[]) || [];
    },
  });

  const renderItem = ({ item }: { item: AccessLog }) => {
    const isGranted = item.action === 'granted';
    const isRequested = item.action === 'requested';

    return (
      <View className="bg-slate-900 p-4 rounded-2xl border border-slate-800 mb-4 flex-row items-center">
        <View className={`p-3 rounded-xl mr-4 ${
          isGranted ? 'bg-green-600/20' : isRequested ? 'bg-blue-600/20' : 'bg-red-600/20'
        }`}>
          {isGranted ? (
            <ShieldCheck size={24} color="#10b981" />
          ) : isRequested ? (
            <Radio size={24} color="#3b82f6" />
          ) : (
            <ShieldAlert size={24} color="#ef4444" />
          )}
        </View>
        <View className="flex-1">
          <View className="flex-row justify-between items-center mb-1">
            <Text className="text-white font-bold text-lg">
              {item.profiles?.full_name || 'Unknown User'}
            </Text>
            <Text className={`text-xs font-bold uppercase ${
              isGranted ? 'text-green-500' : isRequested ? 'text-blue-500' : 'text-red-500'
            }`}>
              {item.action}
            </Text>
          </View>
          <Text className="text-slate-400 text-xs">UID: {item.uid}</Text>
          <Text className="text-slate-500 text-[10px] mt-1">
            {new Date(item.created_at).toLocaleString()}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-slate-950 p-4">
      <FlatList
        data={logs}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        refreshing={isLoading}
        onRefresh={() => queryClient.invalidateQueries({ queryKey: ['access-logs'] })}
        ListEmptyComponent={
          <View className="flex-1 justify-center items-center mt-20">
            <History size={48} color="#1e293b" />
            <Text className="text-slate-500 mt-4 text-lg">No access logs found</Text>
          </View>
        }
      />
    </View>
  );
}
