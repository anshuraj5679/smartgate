import React from 'react';
import { View, Text, ScrollView, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { Users, CreditCard, History, Radio } from 'lucide-react-native';

export default function DashboardScreen() {
  const { data: stats, isLoading, refetch } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const [usersCount, cardsCount, logsCount, pendingCount] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('rfid_cards').select('*', { count: 'exact', head: true }),
        supabase.from('access_logs').select('*', { count: 'exact', head: true }),
        supabase.from('access_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);

      return {
        users: usersCount.count || 0,
        cards: cardsCount.count || 0,
        logs: logsCount.count || 0,
        pending: pendingCount.count || 0,
      };
    },
  });

  const { data: recentLogs } = useQuery({
    queryKey: ['recent-logs'],
    queryFn: async () => {
      const { data } = await supabase
        .from('access_logs')
        .select(`
          *,
          profiles (
            full_name
          )
        `)
        .order('created_at', { ascending: false })
        .limit(5);
      return data || [];
    },
  });

  return (
    <ScrollView 
      className="flex-1 bg-slate-950 p-4"
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#fff" />}
    >
      <Text className="text-white text-2xl font-bold mb-6">Overview</Text>

      <View className="flex-row flex-wrap justify-between">
        <StatCard title="Total Users" value={stats?.users || 0} icon={<Users size={20} color="#3b82f6" />} />
        <StatCard title="RFID Cards" value={stats?.cards || 0} icon={<CreditCard size={20} color="#10b981" />} />
        <StatCard title="Access Logs" value={stats?.logs || 0} icon={<History size={20} color="#f59e0b" />} />
        <StatCard title="Pending" value={stats?.pending || 0} icon={<Radio size={20} color="#ef4444" />} />
      </View>

      <Text className="text-white text-xl font-bold mt-8 mb-4">Recent Activity</Text>
      <View className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
        {recentLogs?.map((log, index) => (
          <View key={log.id} className={`p-4 flex-row items-center ${index !== recentLogs.length - 1 ? 'border-b border-slate-800' : ''}`}>
            <View className={`w-2 h-2 rounded-full mr-4 ${log.action === 'granted' ? 'bg-green-500' : 'bg-red-500'}`} />
            <View className="flex-1">
              <Text className="text-white font-medium">{log.profiles?.full_name || 'Unknown User'}</Text>
              <Text className="text-slate-400 text-xs">{new Date(log.created_at).toLocaleString()}</Text>
            </View>
            <Text className={`text-xs font-bold uppercase ${log.action === 'granted' ? 'text-green-500' : 'text-red-500'}`}>
              {log.action}
            </Text>
          </View>
        ))}
        {recentLogs?.length === 0 && (
          <View className="p-8 items-center">
            <Text className="text-slate-500">No recent activity</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function StatCard({ title, value, icon }: { title: string, value: number | string, icon: React.ReactNode }) {
  return (
    <View className="bg-slate-900 w-[48%] p-4 rounded-2xl border border-slate-800 mb-4">
      <View className="flex-row justify-between items-center mb-2">
        <Text className="text-slate-400 text-xs font-medium">{title}</Text>
        {icon}
      </View>
      <Text className="text-white text-2xl font-bold">{value}</Text>
    </View>
  );
}
