import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { Link } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { Shield } from 'lucide-react-native';

export default function RegisterScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function signUpWithEmail() {
    if (!fullName || !email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Success', 'Check your email for the confirmation link!');
    }
    setLoading(false);
  }

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="bg-slate-950">
      <View className="flex-1 p-6 justify-center">
        <View className="items-center mb-10">
          <View className="bg-blue-600 p-4 rounded-full mb-4">
            <Shield size={48} color="white" />
          </View>
          <Text className="text-white text-3xl font-bold">Create Account</Text>
          <Text className="text-slate-400 text-lg mt-2">Join the secure network</Text>
        </View>

        <View className="flex flex-col gap-4">
          <View>
            <Text className="text-slate-300 mb-2">Full Name</Text>
            <TextInput
              className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800"
              placeholder="John Doe"
              placeholderTextColor="#64748b"
              value={fullName}
              onChangeText={setFullName}
            />
          </View>

          <View className="mt-4">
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
            onPress={signUpWithEmail}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-bold text-lg">Register</Text>
            )}
          </TouchableOpacity>

          <View className="flex-row justify-center mt-6">
            <Text className="text-slate-400">Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity>
                <Text className="text-blue-500 font-bold">Login</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
