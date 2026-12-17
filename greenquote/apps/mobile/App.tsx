import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { apiRequest, setAccessToken, type SessionUser } from "./src/api/client";
import { LoginScreen } from "./src/screens/LoginScreen";
import { InstallerScreen } from "./src/screens/InstallerScreen";
import { HomeownerScreen } from "./src/screens/HomeownerScreen";
import { OperationsLenderScreen } from "./src/screens/OperationsLenderScreen";
import { COLORS } from "./src/theme";

export default function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [homeownerToken, setHomeownerToken] = useState<string | null>(null);

  async function handleSignOut() {
    try {
      await apiRequest("/v1/auth/logout", { method: "POST", body: "{}" });
    } catch {
      // Ignore network errors on sign out
    } finally {
      setAccessToken(null);
      setUser(null);
      setHomeownerToken(null);
    }
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
        <StatusBar style="dark" />
        {user ? (
          <View style={styles.shell}>
            <View style={styles.topBar}>
              <View>
                <Text style={styles.brandText}>GreenQuote</Text>
                <Text style={styles.roleText}>
                  {user.fullName || user.email} · {user.role.replace("_", " ")}
                </Text>
              </View>
              <Pressable onPress={() => void handleSignOut()} style={styles.signOutBtn}>
                <Text style={styles.signOutText}>Sign out</Text>
              </Pressable>
            </View>
            {user.role === "operations" || user.role === "lender_user" ? (
              <OperationsLenderScreen role={user.role} />
            ) : (
              <InstallerScreen />
            )}
          </View>
        ) : homeownerToken ? (
          <HomeownerScreen
            initialToken={homeownerToken}
            onBack={() => {
              setAccessToken(null);
              setHomeownerToken(null);
            }}
          />
        ) : (
          <LoginScreen
            onAuthenticated={(nextUser) => setUser(nextUser)}
            onOpenHomeownerQuote={(token) => setHomeownerToken(token)}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.mist,
  },
  shell: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  brandText: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.ink,
  },
  roleText: {
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  signOutBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  signOutText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.inkSoft,
  },
});
