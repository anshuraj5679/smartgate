import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Link } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { Shield } from 'lucide-react-native';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function signInWithEmail() {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (error) Alert.alert('Error', error.message);
    setLoading(false);
  }

  return (
    <View className="flex-1 bg-slate-950 p-6 justify-center">
      <View className="items-center mb-10">
        <View className="bg-blue-600 p-4 rounded-full mb-4">
          <Shield size={48} color="white" />
        </View>
        <Text className="text-white text-3xl font-bold">SecureGate</Text>
        <Text className="text-slate-400 text-lg mt-2">IoT RFID Access System</Text>
      </View>

      <View className="flex flex-col gap-4">
        <View>
          <Text className="text-slate-300 mb-2">Email Address</Text>
          <TextInput
            className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800"
            placeholder="name@example.com"
            placeholderTextColor="#64748b"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View className="mt-4">
          <Text className="text-slate-300 mb-2">Password</Text>
          <TextInput
            className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800"
            placeholder="••••••••"
            placeholderTextColor="#64748b"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>

        <TouchableOpacity
          className="bg-blue-600 p-4 rounded-xl mt-6 items-center"
          onPress={signInWithEmail}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-bold text-lg">Login</Text>
          )}
        </TouchableOpacity>

        <View className="flex-row justify-center mt-6">
          <Text className="text-slate-400">Don't have an account? </Text>
          <Link href="/(auth)/register" asChild>
            <TouchableOpacity>
              <Text className="text-blue-500 font-bold">Register</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
    </View>
  );
}
