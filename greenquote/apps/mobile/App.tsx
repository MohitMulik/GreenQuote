import React, { useState, type ReactNode } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest, setAccessToken, type SessionUser } from "./src/api/client";
import { LoginScreen } from "./src/screens/LoginScreen";
import { OnboardingScreen } from "./src/screens/OnboardingScreen";
import { InstallerScreen } from "./src/screens/InstallerScreen";
import { HomeownerScreen } from "./src/screens/HomeownerScreen";
import { OperationsLenderScreen } from "./src/screens/OperationsLenderScreen";
import { PrimaryButton } from "./src/components/ui";
import { COLORS } from "./src/theme";

class MobileErrorBoundary extends React.Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || "Unexpected error" };
  }

  componentDidCatch(error: Error) {
    console.error("GreenQuote Mobile error boundary:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorWrap}>
          <Ionicons name="warning-outline" size={36} color={COLORS.sunDark} />
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorSub}>{this.state.message}</Text>
          <PrimaryButton
            title="Reload screen"
            onPress={() => this.setState({ hasError: false, message: "" })}
          />
        </View>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [homeownerToken, setHomeownerToken] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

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
        <MobileErrorBoundary>
          <View style={styles.responsiveFrame}>
            {user ? (
              <View style={styles.shell}>
                <View style={styles.topBar}>
                  <View style={styles.brandRow}>
                    <Image source={require("./assets/icon.png")} style={styles.brandIcon} />
                    <View>
                      <Text style={styles.brandText}>GreenQuote</Text>
                      <Text style={styles.roleText}>
                        {user.fullName || user.email} · {user.role.replace("_", " ")}
                      </Text>
                    </View>
                  </View>
                  <Pressable onPress={() => void handleSignOut()} style={styles.signOutBtn}>
                    <Ionicons name="log-out-outline" size={16} color={COLORS.inkSoft} />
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
            ) : showOnboarding ? (
              <OnboardingScreen onBack={() => setShowOnboarding(false)} />
            ) : (
              <LoginScreen
                onAuthenticated={(nextUser) => setUser(nextUser)}
                onOpenHomeownerQuote={(token) => setHomeownerToken(token)}
                onOpenOnboarding={() => setShowOnboarding(true)}
              />
            )}
          </View>
        </MobileErrorBoundary>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.mist,
  },
  responsiveFrame: {
    flex: 1,
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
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
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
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
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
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
  errorWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 12,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.ink,
  },
  errorSub: {
    fontSize: 14,
    color: COLORS.inkSoft,
    textAlign: "center",
  },
});
