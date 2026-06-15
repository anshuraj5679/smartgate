import React from 'react';
import { View, Text, TouchableOpacity, Alert, Image } from 'react-native';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/auth-store';
import { LogOut, User, Mail, ShieldCheck, ChevronRight } from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';

export default function ProfileScreen() {
  const { user, signOut } = useAuthStore();

  const { data: profile } = useQuery({
    queryKey: ['user-profile', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id)
        .single();
      return data;
    },
    enabled: !!user?.id,
  });

  const { data: cardsCount } = useQuery({
    queryKey: ['user-cards-count', user?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from('rfid_cards')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user?.id);
      return count || 0;
    },
    enabled: !!user?.id,
  });

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      signOut();
    }
  };

  return (
    <View className="flex-1 bg-slate-950 p-6">
      <View className="items-center mb-10">
        <View className="bg-slate-900 w-24 h-24 rounded-full justify-center items-center border-4 border-slate-800 mb-4">
          <User size={48} color="#64748b" />
        </View>
        <Text className="text-white text-2xl font-bold">{profile?.full_name || 'User Name'}</Text>
        <Text className="text-slate-400">{user?.email}</Text>
      </View>

      <View className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden mb-8">
        <ProfileMenuItem 
          icon={<Mail size={20} color="#3b82f6" />} 
          title="Email" 
          value={user?.email || ''} 
        />
        <ProfileMenuItem 
          icon={<ShieldCheck size={20} color="#10b981" />} 
          title="Role" 
          value="Administrator" 
        />
        <ProfileMenuItem 
          icon={<ChevronRight size={20} color="#64748b" />} 
          title="Registered Cards" 
          value={`${cardsCount} Cards`} 
          last
        />
      </View>

      <TouchableOpacity 
        className="bg-red-900/20 p-4 rounded-2xl border border-red-900/50 flex-row justify-center items-center"
        onPress={handleLogout}
      >
        <LogOut size={20} color="#ef4444" />
        <Text className="text-red-500 font-bold ml-2 text-lg">Logout</Text>
      </TouchableOpacity>

      <View className="mt-auto items-center mb-6">
        <Text className="text-slate-600 text-xs">SecureGate v1.0.0</Text>
        <Text className="text-slate-700 text-[10px] mt-1">Production Ready IoT System</Text>
      </View>
    </View>
  );
}

function ProfileMenuItem({ icon, title, value, last }: { icon: React.ReactNode, title: string, value: string, last?: boolean }) {
  return (
    <View className={`p-4 flex-row items-center justify-between ${!last ? 'border-b border-slate-800' : ''}`}>
      <View className="flex-row items-center">
        <View className="mr-3">{icon}</View>
        <Text className="text-slate-300 font-medium">{title}</Text>
      </View>
      <Text className="text-white font-bold">{value}</Text>
    </View>
  );
}
