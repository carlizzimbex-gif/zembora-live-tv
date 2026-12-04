import React, { useEffect, useState } from "react";
import { SafeAreaView, StatusBar, Text, View, StyleSheet, TextInput, Pressable, ScrollView, ActivityIndicator } from "react-native";
import * as SecureStore from "expo-secure-store";
import { createClient, User } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL || "";
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
const secureStorage = { getItem: SecureStore.getItemAsync, setItem: SecureStore.setItemAsync, removeItem: SecureStore.deleteItemAsync };\nconst supabase = url && key ? createClient(url, key, { auth: { storage: secureStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } }) : null;
type Program = { id: string; title: string; description: string | null; starts_at: string };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [programs, setPrograms] = useState<Program[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !user) return;
    void supabase.from("programs").select("id,title,description,starts_at").eq("status", "published").gte("starts_at", new Date().toISOString()).order("starts_at").limit(20)
      .then(({ data, error }) => { if (error) setMessage(error.message); else setPrograms((data || []) as Program[]); });
  }, [user]);

  async function authenticate() {
    if (!supabase) { setMessage("Configure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY."); return; }
    setBusy(true); setMessage("");
    const result = mode === "signin" ? await supabase.auth.signInWithPassword({ email, password }) : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else if (mode === "signup") setMessage("Account created. Confirm your email if confirmation is enabled.");
  }

  return <SafeAreaView style={styles.page}>
    <StatusBar barStyle="light-content"/>
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.header}><Text style={styles.brand}>ZEMBORA <Text style={styles.gold}>LIVE TV</Text></Text><Text style={styles.sub}>YOUR CHANNEL. YOUR WORLD.</Text></View>
      <View style={styles.hero}><Text style={styles.live}>● BROADCAST CHANNEL</Text><Text style={styles.title}>Stories worth{"\n"}watching.</Text><Text style={styles.copy}>Live broadcasts, original programs and entertainment — all in one place.</Text></View>
      {!user ? <View style={styles.auth}>
        <Text style={styles.heading}>{mode === "signin" ? "VIEWER SIGN IN" : "CREATE VIEWER ACCOUNT"}</Text>
        <TextInput style={styles.input} placeholder="Email address" placeholderTextColor="#7d8ba0" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail}/>
        <TextInput style={styles.input} placeholder="Password" placeholderTextColor="#7d8ba0" secureTextEntry value={password} onChangeText={setPassword}/>
        <Pressable style={styles.button} onPress={authenticate} disabled={busy}><Text style={styles.buttonText}>{busy ? "Please wait..." : mode === "signin" ? "Sign in" : "Register"}</Text></Pressable>
        <Pressable onPress={() => setMode(mode === "signin" ? "signup" : "signin")}><Text style={styles.switch}>{mode === "signin" ? "Create an account" : "Already registered? Sign in"}</Text></Pressable>
        <Text style={styles.small}>Viewer accounts can watch, like and comment. Broadcasting and media publishing are administrator-only.</Text>
      </View> : <>
        <View style={styles.userRow}><Text style={styles.userText}>{user.email}</Text><Pressable onPress={() => supabase?.auth.signOut()}><Text style={styles.switch}>Sign out</Text></Pressable></View>
        <Text style={styles.heading}>ON THE SCHEDULE</Text>
        {programs.length ? programs.map(p => <View style={styles.card} key={p.id}><Text style={styles.cardTitle}>{p.title}</Text><Text style={styles.cardSub}>{new Date(p.starts_at).toLocaleString()}</Text>{!!p.description && <Text style={styles.copy}>{p.description}</Text>}</View>) : <View style={styles.card}><Text style={styles.cardTitle}>No published programmes yet</Text><Text style={styles.cardSub}>The confirmed schedule will appear here.</Text></View>}
      </>}
      {!!message && <Text style={styles.message}>{message}</Text>}
      <Text style={styles.footer}>Watch. Enjoy. Share your thoughts.</Text>
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:"#080d16"},scroll:{padding:24,paddingTop:54,paddingBottom:50},
  header:{marginBottom:42},brand:{fontSize:19,fontWeight:"900",color:"#f4f5f7",letterSpacing:1},gold:{color:"#e7b95b"},sub:{color:"#8795a8",fontSize:9,letterSpacing:2,marginTop:7},
  hero:{backgroundColor:"#142337",borderRadius:16,padding:24,marginBottom:30},live:{color:"#ef7b81",fontSize:10,letterSpacing:1},title:{color:"#fff",fontSize:39,fontWeight:"900",marginTop:20},copy:{color:"#aab6c7",fontSize:13,lineHeight:21,marginTop:13},
  heading:{color:"#e7b95b",fontSize:10,letterSpacing:2,marginBottom:14},card:{backgroundColor:"#101a28",padding:17,borderRadius:10,marginBottom:10},cardTitle:{color:"#f4f5f7",fontWeight:"700",fontSize:14},cardSub:{color:"#91a0b5",fontSize:11,marginTop:7},footer:{color:"#7f8ca0",fontSize:11,marginTop:28},
  auth:{backgroundColor:"#101a28",padding:18,borderRadius:12,gap:11},input:{backgroundColor:"#091321",borderWidth:1,borderColor:"#26364b",padding:12,borderRadius:7,color:"#fff"},button:{backgroundColor:"#e7b95b",padding:13,borderRadius:7,alignItems:"center"},buttonText:{color:"#121722",fontWeight:"800"},switch:{color:"#e7b95b",fontSize:12,textAlign:"center",padding:8},small:{color:"#8290a3",fontSize:10,lineHeight:16},message:{color:"#e9c98c",fontSize:11,marginTop:12},userRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:24},userText:{color:"#c8d3e1",fontSize:12}
});
