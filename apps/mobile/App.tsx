import React from "react";
import { SafeAreaView, StatusBar, Text, View, StyleSheet } from "react-native";

export default function App() {
  return <SafeAreaView style={styles.page}>
    <StatusBar barStyle="light-content"/>
    <View style={styles.header}><Text style={styles.brand}>ZEMBORA <Text style={styles.gold}>LIVE TV</Text></Text><Text style={styles.sub}>YOUR CHANNEL. YOUR WORLD.</Text></View>
    <View style={styles.hero}><Text style={styles.live}>●  BROADCAST CHANNEL</Text><Text style={styles.title}>Stories worth{"\n"}watching.</Text><Text style={styles.copy}>Live broadcasts, original programs and entertainment — all in one place.</Text></View>
    <Text style={styles.heading}>ON THE SCHEDULE</Text>
    <View style={styles.card}><Text style={styles.cardTitle}>Zembora News</Text><Text style={styles.cardSub}>Today · 18:00</Text></View>
    <View style={styles.card}><Text style={styles.cardTitle}>Music Spotlight</Text><Text style={styles.cardSub}>Today · 19:30</Text></View>
    <Text style={styles.footer}>Sign in to watch, like and comment.</Text>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:"#080d16",padding:24,paddingTop:54},
  header:{marginBottom:58},brand:{fontSize:19,fontWeight:"900",color:"#f4f5f7",letterSpacing:1},gold:{color:"#e7b95b"},sub:{color:"#8795a8",fontSize:9,letterSpacing:2,marginTop:7},
  hero:{backgroundColor:"#142337",borderRadius:16,padding:24,marginBottom:38},live:{color:"#ef7b81",fontSize:10,letterSpacing:1},title:{color:"#fff",fontSize:39,fontWeight:"900",marginTop:20},copy:{color:"#aab6c7",fontSize:13,lineHeight:21,marginTop:13},
  heading:{color:"#e7b95b",fontSize:10,letterSpacing:2,marginBottom:14},card:{backgroundColor:"#101a28",padding:17,borderRadius:10,marginBottom:10},cardTitle:{color:"#f4f5f7",fontWeight:"700",fontSize:14},cardSub:{color:"#91a0b5",fontSize:11,marginTop:7},footer:{color:"#7f8ca0",fontSize:11,marginTop:28}
});